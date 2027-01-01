/* Pawstel 3D Studio, live preview (loaded by designer.html).
   It only subscribes to the page's state, so if WebGL, the CDN or a model file is unavailable the page still designs,
   prices and orders with the 2D preview.
   The models in assets/studio3d/ were built from Pawstel's own product photos. Units are millimetres, z up: small binary
   files holding a JSON header, then positions (uint16), normals (int8), contact shading (uint8) and triangles. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const P = window.Pawstel;
const stage = document.getElementById("stage");
const canvas = document.getElementById("gl");
const hint = document.getElementById("hint");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const DIR = "assets/studio3d/";

const U = 1 / 37.1;                                   // millimetres -> scene units for a size M collar
const HOLD_K = 0.74;                                   // the holder is drawn a bit smaller, so the whole set fits the stage
const SIZE_SCALE = { XS: 0.86, S: 0.93, M: 1, L: 1.07, XL: 1.14 };
const LETTER = 0.86, LIFT = 0.8;                      // charm size on the strap (about 26 mm tall on a 20 mm strap), and a touch up so they sit centred to the eye
const GAP = 1.1, MAXC = 12, LONG_NAME = 158;         // mm between charms; names wider than this use the longer collar
/* leash, in millimetres, measured on Pawstel's photo of the MAX, MOCHI and TEDY leashes */
const CLIP_DROP = 65.5 + 36;                          // from the tip of the snap hook up to where the plain strap starts
const STRAP_W = 20, STRAP_T = 2.6, STRAP_Z = -1.4;    // the strap, in line with the folded end that holds the hook
const TAIL = 36, LEAD = 5, NO_NAME = 92;              // plain strap under the name, strap between the buckle and the first letter, and the whole strap when there is no name on it
const TIGHT = 0.35, BUCKLE = 44;                      // the letters sit side by side on the leash, right after the buckle of the handle
const TURN = 0.8, SLIDE = 26;                         // with something on the D-ring: turn the collar so the ring comes to the side, and slide the name back towards the front (mm)
const HARN_K = 0.0125;
/* matte silicone colours, matched to the product photos under the studio lights below */
const GEAR = { "Lilac Dream": "#d0a9de", "Yellow": "#ffdb2e", "Blue": "#6c9be2" };
const THREAD = { "Lilac Dream": "#a67fb8", "Yellow": "#d9ae12", "Blue": "#4a76bd" };
const CHARM = { "Lilac": "#d2c0f2", "Baby blue": "#b2dbf6", "Butter": "#fbe672", "Blush": "#fabcd2" };
const FLAT = { black: "#17171a", red: "#d8231f", cream: "#f2d9b4", white: "#f6f4ef", yellow: "#f6cf1d" };

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
} catch (e) { renderer = null; }

/* ---------- model files ---------- */
const files = {};
function load(name) {
  if (!files[name]) {
    files[name] = fetch(DIR + name + ".bin").then(r => { if (!r.ok) throw new Error(name + " " + r.status); return r.arrayBuffer(); }).then(unpack);
    files[name].then(d => { files[name].data = d; }, () => { delete files[name]; });
  }
  return files[name];
}
const got = name => files[name] && files[name].data;
function unpack(buf) {
  const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at = 4 + hl, parts = {};
  head.parts.forEach(p => {
    const q = new Uint16Array(buf.slice(at + p.p, at + p.p + p.nv * 6)), m = new Int8Array(buf.slice(at + p.n, at + p.n + p.nv * 4)), a = new Uint8Array(buf, at + p.a, p.nv);
    const pos = new Float32Array(p.nv * 3), nor = new Float32Array(p.nv * 3), col = new Float32Array(p.nv * 3);
    for (let i = 0; i < p.nv; i++) {
      for (let j = 0; j < 3; j++) { pos[i * 3 + j] = q[i * 3 + j] * p.sc + p.lo[j]; nor[i * 3 + j] = m[i * 4 + j] / 127; }
      col.fill(0.1 + 0.9 * Math.pow(a[i] / 255, 0.8), i * 3, i * 3 + 3);
    }
    const idx = p.big ? new Uint32Array(buf.slice(at + p.i, at + p.i + p.nt * 12)) : new Uint16Array(buf.slice(at + p.i, at + p.i + p.nt * 6));
    parts[p.name] = { pos, nor, col, idx };
  });
  return { head, parts };
}
function toGeo(pos, nor, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
function partGeo(p) {                                 // z up -> y up
  const sw = a => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { o[i] = a[i]; o[i + 1] = a[i + 2]; o[i + 2] = -a[i + 1]; } return o; };
  return toGeo(sw(p.pos), sw(p.nor), p.col, p.idx);
}

if (renderer) init();

function init() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.04;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false;              // the lights and the gear stand still while the camera turns

  const scene = new THREE.Scene();
  const FOV = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1.3, 0.1, 60);
  const HOME = { az: 0.1, el: 0.24 };                 // where the camera rests; a leash is looked at straight on, as in the photo (see restAt)

  /* ---------- studio: soft boxes for reflections, one key light for the shadow ---------- */
  (() => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0.62, 0.62, 0.63);
    const softbox = (x, y, z, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p, p, p), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    softbox(-8, 8, 4, 6, 6, 7); softbox(10, 4, 6, 5, 5, 2.2); softbox(1, 10, -8, 9, 5, 5); softbox(-3, 2, 13, 2.5, 8, 1.6); softbox(0, -8, 0, 20, 20, 0.85);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose();
  })();
  const key = new THREE.DirectionalLight(0xffffff, 1.15); key.position.set(-3.8, 7, 3.5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 22; key.shadow.blurSamples = 25; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.009;
  scene.add(key, key.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const collar = new THREE.Group(); scene.add(collar);       // everything on show
  const ring = new THREE.Group(); collar.add(ring);          // the collar itself

  /* ---------- materials ---------- */
  const matte = r => new THREE.MeshStandardMaterial({ roughness: r || 0.5, metalness: 0, envMapIntensity: 0.7, vertexColors: true });
  const gearMat = matte(), threadMat = matte(0.7), holderMat = matte();
  const strapMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, envMapIntensity: 0.7 });          // strap swept here in code (no baked shading)
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xbdbab4, metalness: 1, roughness: 0.28, vertexColors: true });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xbdbab4, metalness: 1, roughness: 0.28 });
  const flatMats = {}; Object.keys(FLAT).forEach(k => { flatMats[k] = matte(0.4); flatMats[k].color.set(FLAT[k]); });
  const matFor = n => n === "metal" ? metalMat : n === "stitch" ? threadMat : n === "holder" ? holderMat : flatMats[n] || gearMat;
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

  const tweens = [];                                  // smooth recolouring
  const tint = (mat, hex) => {
    let t = tweens.find(x => x.mat === mat); const col = new THREE.Color(hex);
    if (!t) { t = { mat, target: new THREE.Color() }; tweens.push(t); mat.color.copy(col); }
    t.target.copy(col);
  };
  const clear = g => { g.children.slice().forEach(m => { if (m.geometry) m.geometry.dispose(); g.remove(m); }); };

  /* ---------- collar: strap, buckle, slider and rivets in one model, the D-ring on its hinge ---------- */
  const body = new THREE.Group(); ring.add(body);       // everything that turns and scales with the collar, in millimetres
  const gear = new THREE.Group(); body.add(gear);
  const hinge = new THREE.Group(); body.add(hinge);
  let model = null, modelName = "", halfX = 1.7, halfZ = 0.9, floorY = -0.35;
  function ringAt(s) {                                   // point and direction on the strap's centre line, page axes
    const r = model.head.ring, L = model.head.L, n = r.length / 4, q = ((s % L) + L) % L / L * n, i = Math.floor(q) % n, j = (i + 1) % n, f = q - Math.floor(q);
    const v = k => r[i * 4 + k] * (1 - f) + r[j * 4 + k] * f, tx = v(2), ty = v(3), l = Math.hypot(tx, ty) || 1;
    return { x: v(0), z: -v(1), tx: tx / l, tz: -ty / l, nx: ty / l, nz: tx / l };
  }
  function buildCollar(name) {
    modelName = name; model = got(name);
    clear(gear); clear(hinge);
    Object.keys(model.parts).forEach(n => { (n === "dring" ? hinge : gear).add(mesh(partGeo(model.parts[n]), matFor(n))); });
    charmKey = "";
  }
  let nameAt = 0;                                        // where the middle of the name sits along the strap, in millimetres
  const ringHole = new THREE.Vector3();                  // where a hook sits in the D-ring, measured from the middle of the collar
  function poseCollar(s, total) {
    const out = s.leash || s.holder, c = ringAt(model.head.cen), k = U * (SIZE_SCALE[s.size] || 1);
    body.scale.setScalar(k);
    body.rotation.y = Math.atan2(c.tz, c.tx) - (out ? TURN - 0.35 * Math.min(1, Math.max(0, total - 150) / 110) : 0);     // name to the front, or the D-ring to the side when something hangs from it
    body.position.set(0, 0, 0);
    nameAt = model.head.cen + (out ? Math.max(0, Math.min(SLIDE, model.head.hinge - 15 - model.head.cen - total / 2)) : 0);
    const h = ringAt(model.head.hinge), a = out ? 1.2 : 0.07;        // the ring lies on the strap, and swings out when a hook holds it
    const dx = -h.tx * Math.cos(a) + h.nx * Math.sin(a), dz = -h.tz * Math.cos(a) + h.nz * Math.sin(a);
    hinge.position.set(h.x + h.nx * 0.55, 0, h.z + h.nz * 0.55); hinge.rotation.y = Math.atan2(-dz, dx);
    const at = ring.position.clone(); ring.position.set(0, 0, 0); ring.updateMatrixWorld(true); collar.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(gear), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    body.position.set(-mid.x, 0, -mid.z); body.updateMatrixWorld(true); ringHole.copy(hinge.localToWorld(new THREE.Vector3(20.6, 0, 0))); ring.position.copy(at);
    halfX = size.x / 2; halfZ = size.z / 2; floorY = -15.4 * k;
  }

  /* ---------- flat coated strap swept along a curve. across = the direction of its width at each point, so it always bends over its flat side ---------- */
  function strapAlong(pts, across, w, th, segs) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, "centripetal"); curve.arcLengthDivisions = 600;
    const prof = [], r = th * 0.46, hw = w / 2, m = 7;
    const arc = (cx, cy, a0) => { for (let i = 0; i <= m; i++) { const a = a0 + Math.PI / 2 * i / m; prof.push([cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } };
    arc(hw - r, -th / 2 + r, -Math.PI / 2); arc(hw - r, th / 2 - r, 0); arc(-hw + r, th / 2 - r, Math.PI / 2); arc(-hw + r, -th / 2 + r, Math.PI);
    const n = prof.length, pos = new Float32Array((segs + 1) * n * 3), nor = new Float32Array((segs + 1) * n * 3), idx = [];
    const T = new THREE.Vector3(), D = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Vector3();
    for (let i = 0, k = 0; i <= segs; i++) {
      const u = i / segs, f = curve.getUtoTmapping(u) * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(f)), q = f - a, A = across[a], B = across[a + 1];
      curve.getPointAt(u, Q); curve.getTangentAt(u, T);
      W.set(A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q); W.addScaledVector(T, -W.dot(T)).normalize(); D.crossVectors(W, T).normalize();
      for (const p of prof) {
        pos[k] = Q.x + W.x * p[0] + D.x * p[1]; pos[k + 1] = Q.y + W.y * p[0] + D.y * p[1]; pos[k + 2] = Q.z + W.z * p[0] + D.z * p[1];
        nor[k] = W.x * p[2] + D.x * p[3]; nor[k + 1] = W.y * p[2] + D.y * p[3]; nor[k + 2] = W.z * p[2] + D.z * p[3]; k += 3;
      }
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < n; j++) { const j2 = (j + 1) % n, a = i * n + j, b = a + n, c = i * n + j2, d = c + n; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    return { geo: g, curve };
  }

  /* ---------- leash: one straight line. From the top: the handle loop, its buckle, the name, the plain strap with the stitched patch, and the snap hook dangling at the end ---------- */
  const leash = new THREE.Group(); leash.visible = false; collar.add(leash);                                   // in millimetres
  const leashEnd = new THREE.Group(), leashClip = new THREE.Group(); leash.add(leashEnd, leashClip);
  leashEnd.position.y = -CLIP_DROP; leashEnd.rotation.z = Math.PI;
  leashClip.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));      // the buckle lies flat, in line with the strap
  const leashStrap = mesh(new THREE.BufferGeometry(), strapMat), leashLoop = mesh(new THREE.BufferGeometry(), strapMat); leash.add(leashStrap, leashLoop); let leashT = [0, 0];
  const LOOP = { turn: 1.15, mid: 45, r: 35, tall: 37 };                                                        // the handle stands above the buckle, turned a little so its opening shows
  const loopSide = new THREE.Vector3();                                                                         // where the holder hangs on the handle
  (() => {
    const c = Math.cos(LOOP.turn), n = Math.sin(LOOP.turn), pts = [], across = [], X = [1, 0, 0], W = [c, 0, -n];
    const put = (u, v, z, w) => { pts.push([u * n, v, u * c + z]); across.push(w); };
    put(0, 0, 1.5, X); put(1.5, 5, 1.3, X);
    for (let i = 0; i <= 24; i++) { const a = -1.12 + (Math.PI + 2.24) * i / 24; put(LOOP.r * Math.cos(a), LOOP.mid + LOOP.tall * Math.sin(a), 0, W); }
    put(-1.5, 5, -1.3, X); put(0, 0, -1.5, X);
    leashLoop.geometry = strapAlong(pts, across, STRAP_W, STRAP_T, 260).geo;
  })();
  const loopAlone = leashLoop.geometry, loopLow = new THREE.Vector3();
  const LYING = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0))), UPRIGHT = leashClip.quaternion.clone();
  const inPlane = pts => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l, 0]; });      // across the strap when it lies flat to the viewer
  let leashKey = "", leashPts = [], onCollar = false, leashDir = 1;
  /* On its own, or with a harness or holder, the leash is one straight line; T = where the strap goes into the buckle, measured up from the stitched patch.
     With a collar the hook holds the D-ring, the strap hangs from it and sweeps along to the handle on the side d, as the studio showed a set from the start; T = the straight part under the stitched patch */
  function shapeLeash(T, d) {
    const k = T.toFixed(1) + "|" + d; if (k === leashKey) return;
    leashKey = k; onCollar = d !== 0; const X = [1, 0, 0], sweep = P0 => { for (let i = 0; i < P0.count; i += 37) leashPts.push([P0.getX(i), P0.getY(i), P0.getZ(i)]); };
    leashStrap.geometry.dispose(); if (leashLoop.geometry !== loopAlone) leashLoop.geometry.dispose();
    leashEnd.position.y = onCollar ? 0 : -CLIP_DROP; leashEnd.rotation.z = onCollar ? 0 : Math.PI;
    if (!onCollar) {
      const top = T + BUCKLE - 6;
      leashStrap.geometry = strapAlong([[0, 1, STRAP_Z], [0, T / 2, STRAP_Z], [0, T + 6, STRAP_Z]], [X, X, X], STRAP_W, STRAP_T, 24).geo;
      leashClip.quaternion.copy(UPRIGHT); leashClip.position.set(0, T + BUCKLE / 2 - 3, STRAP_Z); leashLoop.geometry = loopAlone; leashLoop.position.set(0, top, STRAP_Z);
      loopSide.set(-LOOP.r * Math.sin(LOOP.turn) - 5.5, top + LOOP.mid + 4, -LOOP.r * Math.cos(LOOP.turn) + 20 * Math.sin(LOOP.turn) + STRAP_Z);      // on the front edge of the strap, clear of the buckle
      leashPts = [[-16, -CLIP_DROP - 1, 0], [16, -CLIP_DROP - 1, 0], [-16, 20, 6], [16, 20, 6], [-15, T, 6], [15, T, 6]];
      const n = leashPts.length; sweep(loopAlone.attributes.position); for (let i = n; i < leashPts.length; i++) { leashPts[i][1] += top; leashPts[i][2] += STRAP_Z; }
    } else {
      const y0 = -CLIP_DROP, yS = y0 - T, hx = 150, hy = yS - 45;
      const pts = [[0, y0 - 1, 0], [0, y0 - T / 2, 0], [0, yS, 0], [3, yS - 27, 1], [27, yS - 49, 3], [69, yS - 57, 4], [112, yS - 53, 3], [hx - 11, hy - 1, 2]].map(p => [p[0] * d, p[1], p[2] + STRAP_Z]);
      leashStrap.geometry = strapAlong(pts, inPlane(pts), STRAP_W, STRAP_T, 160).geo;
      const loop = [[14, 0.5], [34, 17], [62, 23], [87, 13], [92, 0], [87, -13], [62, -23], [34, -17], [14, -0.5]].map((p, i) => [(hx + p[0]) * d, hy + p[1], (i < 4 ? 2.6 : 1.4) + STRAP_Z]);
      leashLoop.geometry = strapAlong(loop, inPlane(loop), STRAP_W * 0.9, STRAP_T, 160).geo; leashLoop.position.set(0, 0, 0);
      leashClip.quaternion.copy(LYING); leashClip.position.set((hx + 4) * d, hy, 2 + STRAP_Z); loopLow.set((hx + 60) * d, hy - 23, 2);
      leashPts = [[-14, 0, 0], [14, 0, 0], [-16, yS, 6], [16, yS, 6]]; sweep(leashStrap.geometry.attributes.position); sweep(leashLoop.geometry.attributes.position);
    }
  }

  const harness = new THREE.Group(); harness.visible = false; collar.add(harness);
  const harnessBody = new THREE.Group(); harnessBody.scale.setScalar(HARN_K); harnessBody.rotation.y = -0.66; harness.add(harnessBody);

  /* ---------- poop bag holder on its silver carabiner ---------- */
  const holder = new THREE.Group(); holder.visible = false; collar.add(holder);
  const HOLD_S = 0.78; let holderBorn = -1e9;
  const holderBody = new THREE.Group(), holderClip = new THREE.Group(), bone = new THREE.Group(); holder.add(holderBody); holderBody.add(holderClip, bone); holderBody.position.set(-0.1, -1.09, 0); holderClip.rotation.y = 0.55; holder.scale.setScalar(HOLD_S);
  bone.scale.setScalar(U * HOLD_K / HOLD_S); bone.position.set(0.1, 0.5 - 24.6 * U * HOLD_K / HOLD_S, 0); holderClip.position.set(0.1, 0.56, 0);
  (() => {
    const oval = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); oval.push(new THREE.Vector3(0.125 * Math.sign(c) * Math.pow(Math.abs(c), 0.75), 0.3 + 0.3 * Math.sign(s) * Math.pow(Math.abs(s), 0.6), 0)); }
    holderClip.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(oval, true), 80, 0.024, 12, true), wireMat));
    const gate = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.36, 12), wireMat); gate.position.set(0.085, 0.3, 0); gate.rotation.z = 0.2; holderClip.add(gate);
  })();

  /* ---------- charms: one pool of 12 per item. On the collar each one is wrapped to the strap where it sits ---------- */
  const emptyGeo = new THREE.BufferGeometry();
  const makeSet = parent => Array.from({ length: MAXC }, () => {
    const m = mesh(emptyGeo, matte(0.52)); m.visible = false; m.userData = { id: "", born: -1e9, s: 1, t: null }; parent.add(m); return m;
  });
  const sets = { collar: makeSet(body), leash: makeSet(leash), harness: makeSet(harness) };
  const allCharms = sets.collar.concat(sets.leash, sets.harness);
  const charmId = c => c.shape || c.ch, charmFile = c => "charm-" + charmId(c);
  const charmPart = c => got(charmFile(c)).parts[charmId(c)];
  function span(p) { if (!p.span) { let a = 1e9, b = -1e9; for (let i = 0; i < p.pos.length; i += 3) { a = Math.min(a, p.pos[i]); b = Math.max(b, p.pos[i]); } p.span = [a * LETTER, b * LETTER]; } return p.span; }
  const flip = p => { if (!p.flip) { p.flip = p.idx.slice(); for (let i = 0; i < p.flip.length; i += 3) { p.flip[i] = p.idx[i + 2]; p.flip[i + 2] = p.idx[i]; } } return p.flip; };
  const flatGeo = {};
  function charmFlat(c) {                                // x along the strap, y up, z towards the viewer
    const id = charmId(c); if (flatGeo[id]) return flatGeo[id];
    const p = charmPart(c), sw = a => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { o[i] = a[i]; o[i + 1] = a[i + 2]; o[i + 2] = a[i + 1]; } return o; };
    return (flatGeo[id] = toGeo(sw(p.pos), sw(p.nor), p.col, flip(p)));
  }
  function charmBent(c, s0, k) {
    const p = charmPart(c), f = ringAt(s0), pos = new Float32Array(p.pos.length), nor = new Float32Array(p.nor.length);
    for (let i = 0; i < pos.length; i += 3) {
      const r = ringAt(s0 + p.pos[i] * LETTER * k), o = p.pos[i + 1], x = r.x + r.nx * o - f.x, z = r.z + r.nz * o - f.z;
      const a = p.nor[i], b = p.nor[i + 1], nx = r.tx * a + r.nx * b, nz = r.tz * a + r.nz * b;
      pos[i] = x * f.tx + z * f.tz; pos[i + 1] = p.pos[i + 2] * LETTER + LIFT; pos[i + 2] = x * f.nx + z * f.nz;
      nor[i] = nx * f.tx + nz * f.tz; nor[i + 1] = p.nor[i + 2]; nor[i + 2] = nx * f.nx + nz * f.nz;
    }
    const g = toGeo(pos, nor, p.col, flip(p)); g.userData.own = true; return g;
  }
  const rowOf = (seq, k = 1, gap = GAP) => { const w = seq.map(c => span(charmPart(c)).map(v => v * k)); return { w, total: w.reduce((a, q) => a + q[1] - q[0], 0) + gap * Math.max(0, seq.length - 1) }; };

  let charmKey = "";
  function fillSet(set, seq, now, put, k, gap = GAP) {
    const row = seq.length ? rowOf(seq, k, gap) : null; let x = row ? -row.total / 2 : 0;
    for (let i = 0; i < MAXC; i++) {
      const m = set[i];
      if (i >= seq.length) { m.visible = false; m.userData.id = ""; continue; }
      const c = seq[i], id = charmId(c), w = row.w[i], at = x - w[0]; x += w[1] - w[0] + gap;
      if (m.userData.id !== id) { m.userData.id = id; m.userData.born = now; }
      put(m, at, c, i, row.total); m.visible = true;
      const col = new THREE.Color(CHARM[c.col] || P.HEX[c.col] || "#ffffff");
      if (!m.userData.t) { m.userData.t = col.clone(); m.material.color.copy(col); } else m.userData.t.copy(col);
    }
  }
  function layoutCharms(s, now) {
    const seq = P.charmSeq(s), where = seq.length ? P.placeItems(s) : [], on = k => where.indexOf(k) >= 0 ? seq : [];
    const k = modelName + "|" + nameAt + "|" + on("collar").map(charmId).join("");
    const rebend = k !== charmKey; charmKey = k;
    fillSet(sets.collar, on("collar"), now, (m, at, c, i, total) => {
      const room = model.head.L === 450 ? 296 : 190, sq = Math.min(1, room / total);      // the very widest names are squeezed a touch so they still fit
      if (rebend) { if (m.geometry.userData.own) m.geometry.dispose(); m.geometry = charmBent(c, nameAt + at * sq, sq); }
      const f = ringAt(nameAt + at * sq); m.position.set(f.x, 0, f.z); m.rotation.y = Math.atan2(f.nx, f.nz); m.userData.s = 1;
    });
    const lt = on("leash").length ? rowOf(seq, 1 / LETTER, TIGHT).total : 0, hung = P.hasCollar(s), mid = hung ? -CLIP_DROP - 6 - lt / 2 : TAIL + lt / 2, way = hung ? 1 : -1;
    fillSet(sets.leash, on("leash"), now, (m, at, c) => { m.geometry = charmFlat(c); m.userData.s = 1; m.position.set(0, mid + at * way, STRAP_Z); m.rotation.z = way * Math.PI / 2; }, 1 / LETTER, TIGHT);      // each letter turned a quarter and the first one nearest the handle, as on the real leash
    leashT = [lt ? TAIL + lt + LEAD : NO_NAME, lt ? lt + 14 : 60];
    fillSet(sets.harness, on("harness"), now, (m, at, c, i, total) => {   // only for old order links that put the name on the harness
      const q = Math.min(HARN_K, 1.5 / total); m.geometry = charmFlat(c); m.userData.s = q * LETTER; m.position.set(at * q, -2.7, 0.75);
    });
  }

  /* ---------- framing: join the pieces as they are used, then fit the camera around them. The hook holds the collar's D-ring and the top of the harness, the holder hangs from the handle (or from the D-ring) ---------- */
  const tanF = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), SPACE = 0.3;
  let setR = 2;
  const box = new THREE.Box3(), V = new THREE.Vector3();
  const restAt = () => leash.visible && !ring.visible ? { az: 0.16, el: 0.05 } : HOME, PREFER = 0.97;
  let harnPts = [], harnTop = [0, 0, 0];
  function harnessPoints() {                             // a thin sample of the harness, and the middle of the loop at its top
    if (harnPts.length || !harnessBody.children.length) return;
    const pts = []; harnessBody.children.forEach(m => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 23) pts.push([p.getX(i), p.getY(i), p.getZ(i)]); });
    const hi = Math.max.apply(null, pts.map(p => p[1])), tip = pts.filter(p => p[1] > hi - 14), mid = k => tip.reduce((a, p) => a + p[k], 0) / tip.length;
    harnTop = [mid(0), hi - 5, mid(2)]; harnPts = pts;
  }
  const SMALL = 0.62;                                    // next to a collar the leash is drawn a bit smaller, so the whole set fits
  function join(d, under) {                              // puts every piece in its place and returns the points the camera has to show. d = side the leash sweeps to, under = harness below the collar or beside it
    const pts = [], add = (g, list) => { g.updateMatrixWorld(true); list.forEach(p => { V.set(p[0], p[1], p[2]).applyMatrix4(g.matrixWorld); collar.worldToLocal(V); pts.push([V.x, V.y, V.z]); }); };
    const hook = new THREE.Vector3(0, 0, 0), set = ring.visible && leash.visible;      // the point everything is joined at
    collar.updateMatrixWorld(true); ring.position.set(0, 0, 0);
    if (ring.visible) {
      hook.copy(ringHole); const solo = !leash.visible && !harness.visible && !holder.visible, r = solo ? [halfX * 1.02, halfX * 0.9] : [halfX, halfZ];
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; [-0.33, 0.33].forEach(y => pts.push([r[0] * Math.cos(a), y, r[1] * Math.sin(a)])); }
      if (!solo) pts.push([hook.x, -0.3, hook.z], [hook.x, 0.3, hook.z]);
    }
    if (leash.visible) {
      shapeLeash(leashT[set ? 1 : 0], set ? d : 0); leash.scale.setScalar(set ? U * SMALL : U);
      leash.position.set(hook.x, set ? hook.y : (CLIP_DROP - 6) * U, hook.z); add(leash, leashPts);
    }
    if (harness.visible) {
      harnessPoints(); V.set(harnTop[0], harnTop[1], harnTop[2]); harness.position.set(0, 0, 0); harness.updateMatrixWorld(true); harnessBody.localToWorld(V); collar.worldToLocal(V);
      if (!ring.visible) harness.position.set(hook.x - V.x, hook.y - V.y, hook.z - V.z);                                  // held by the hook
      else if (!leash.visible) harness.position.set(-V.x, -0.55 - V.y, 0);
      else harness.position.set((under ? -0.55 : -halfX - 1.25) - V.x, (under ? -0.7 : 0.3) - V.y, 0.3);               // below the collar, or next to it
      harness.updateMatrixWorld(true); add(harnessBody, harnPts);
    }
    if (holder.visible) {
      if (leash.visible) { V.copy(set ? loopLow : loopSide).multiplyScalar(leash.scale.x).add(leash.position); holder.position.copy(V); holder.position.y += set ? 0.12 : 0; holder.scale.setScalar(set ? HOLD_S : HOLD_S * 0.85); holderClip.rotation.y = set ? 0.55 : 1.95; holderClip.scale.set(set ? 1 : 1.7, 1, 1); } else { holder.position.copy(ring.visible ? hook : V.set(0, 0, 0)); holder.scale.setScalar(HOLD_S); holderClip.rotation.y = 0.55; holderClip.scale.set(1, 1, 1); }
      const x = holder.position.x, y = holder.position.y, z = holder.position.z; [-0.95, 0.95].forEach(a => [0.1, -1.55].forEach(b => pts.push([x + a, y + b, z + 0.2])));
    }
    let lo = 1e9, hi = -1e9; pts.forEach(p => { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }); const dx = -(lo + hi) / 2; setR = 0;
    [ring, leash, harness, holder].forEach(g => { g.position.x += dx; }); pts.forEach(p => { p[0] += dx; setR = Math.max(setR, Math.abs(p[0]), Math.abs(p[1])); });
    return pts;
  }
  function arrange(aspect) {                             // returns where the camera should be
    if (!model) return view;
    const solo = ring.visible && !leash.visible && !harness.visible && !holder.visible;
    if (!(ring.visible && leash.visible)) return fit(join(1, true), aspect, !solo);
    let best = null; (harness.visible ? [[1, true], [1, false]] : [[1, true], [-1, true]]).forEach(w => { const v = fit(join(w[0], w[1]), aspect, true); if (!best || v.dist < best.dist * PREFER) best = Object.assign(v, { w }); });
    join(best.w[0], best.w[1]); return best;
  }
  function fit(pts, aspect, flat) {                            // the closest camera that still shows every point
    const H = Math.max(1, stage.clientHeight), top = Math.min(0.22, (14) / H), low = Math.min(0.14, (flat && hint.offsetParent && !hint.classList.contains("gone") ? 38 : 12) / H), side = Math.min(0.09, (flat ? 34 : 12) / Math.max(1, stage.clientWidth));      // a flat set also keeps clear of the zoom buttons, see shiftX
    const R = restAt(), se = Math.sin(R.el), ce = Math.cos(R.el), sa = Math.sin(R.az), ca = Math.cos(R.az);
    const tx = tanF * aspect * (1 - 2 * side), up = tanF * (1 - 2 * top), dn = tanF * (1 - 2 * low); let ty = 0, dist = 5;
    for (let k = 0; k < 14; k++) {
      let d = 1, hi = -1e9, lo = 1e9;
      const P3 = pts.map(p => { const x = p[0], y = p[1] - ty, z = p[2], f0 = x * sa + z * ca; return [x * ca - z * sa, y * ce - f0 * se, y * se + f0 * ce]; });
      P3.forEach(p => { d = Math.max(d, Math.abs(p[0]) / tx + p[2]); });
      let u1 = -1e9, u2 = -1e9; P3.forEach(p => { u1 = Math.max(u1, p[1] + up * p[2]); u2 = Math.max(u2, dn * p[2] - p[1]); }); const dv = Math.max(d, (u1 + u2) / (up + dn));
      dist = dv; P3.forEach(p => { const t = p[1] / (dist - p[2]); hi = Math.max(hi, t); lo = Math.min(lo, t); });
      ty += ((hi + lo) / 2 - (up - dn) / 2) * dist / ce;
    }
    return { ty, dist };
  }
  const view = { ty: -0.03, dist: 7, goal: null };
  function applyView(ty, dist) {
    const dy = ty - controls.target.y; controls.target.y = ty; camera.position.y += dy;
    controls.minDistance = controls.maxDistance = dist; view.ty = ty; view.dist = dist;
  }
  function placeShadow(s) {
    const solo = ring.visible && !leash.visible && !harness.visible && !holder.visible, r = solo ? halfX * 1.35 : setR * 1.3;
    floor.visible = solo; floor.position.y = floorY + ring.position.y;
    key.target.position.set(0, 0, 0); key.position.set(-3.8, 7, 3.5).multiplyScalar(solo ? 1 : 1.3);
    Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 22 }); key.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }

  /* ---------- keep the scene in step with the page. Models load when they are first needed; the last good view stays up meanwhile ---------- */
  let shown = "", curKey = null, ticket = 0, started = false;
  function add(group, name) { if (!group.children.length) Object.keys(got(name).parts).forEach(n => { group.add(mesh(partGeo(got(name).parts[n]), matFor(n))); }); }
  function sync(s) {
    const my = ++ticket, seq = P.charmSeq(s), need = Array.from(new Set(seq.map(charmFile)));
    if (s.leash) need.push("leash"); if (s.harness) need.push("harness"); if (s.holder) need.push("holder");
    paint(s);
    const wait = () => {                                // a very long name needs the longer collar
      const long = P.placeItems(s).indexOf("collar") >= 0 && seq.length && rowOf(seq).total > LONG_NAME; return long ? "collar-l" : "collar-m";
    };
    const lay = () => { const c = wait(); if (got(c)) apply(s, c); else load(c).then(() => { if (my === ticket) apply(s, c); }).catch(failed); };
    if (need.every(got)) lay();
    else Promise.all(need.map(load)).then(() => { if (my === ticket) lay(); }).catch(failed);
  }
  function tidyEnd(m) {                                  // the hook's bar lies straight in the fold, and the baked shading of the patch stays light, as in the photo
    if (m.material === metalMat) {
      const p = m.geometry.attributes.position; let lo = 1e9, sxx = 0, szz = 0, sxz = 0; for (let i = 0; i < p.count; i++) lo = Math.min(lo, p.getY(i));
      for (let i = 0; i < p.count; i++) if (p.getY(i) < lo + 3) { const x = p.getX(i), z = p.getZ(i); sxx += x * x; szz += z * z; sxz += x * z; }
      m.geometry.rotateY(0.5 * Math.atan2(2 * sxz, sxx - szz));
    } else if (m.material === threadMat) m.castShadow = false;
    else { const c = m.geometry.attributes.color; for (let i = 0; i < c.count; i++) { const v = Math.max(0.84, c.getX(i)); c.setXYZ(i, v, v, v); } }
  }
  let retry = 0;
  function failed(e) { console.warn("Pawstel 3D:", e && e.message); if (retry++ < 2) setTimeout(() => sync(P.state), 1500); }
  function paint(s) {
    tint(gearMat, GEAR[s.collar] || P.HEX[s.collar]); tint(strapMat, GEAR[s.collar] || P.HEX[s.collar]); tint(threadMat, THREAD[s.collar] || "#777777");
    tint(holderMat, P.HOLDER_HEX[s.holderCol]);
  }
  function apply(s, c) {
    const now = performance.now(); retry = 0;
    if (c !== modelName) buildCollar(c);
    if (s.leash && !leashEnd.children.length) { const p = got("leash").parts; Object.keys(p).forEach(n => { (n === "clip" ? leashClip : leashEnd).add(mesh(partGeo(p[n]), matFor(n))); }); leashEnd.children.forEach(tidyEnd); }
    if (s.harness) add(harnessBody, "harness");
    if (s.holder) add(bone, "holder");
    ring.visible = P.hasCollar(s); leash.visible = !!s.leash; harness.visible = !!s.harness;
    if (!!s.holder !== holder.visible) { holder.visible = !!s.holder; if (holder.visible) holderBorn = now; }
    const seq = P.charmSeq(s); poseCollar(s, seq.length && P.placeItems(s).indexOf("collar") >= 0 ? rowOf(seq).total : 0);
    const k = [s.name, s.letters.join(","), s.sStart, s.sStartCol, s.sEnd, s.sEndCol, P.placeItems(s).join("+"), ring.visible, s.leash, s.harness, s.holder].join("|");
    const pcs = [ring, leash, harness, holder].map(g => g.visible).join(); if (pcs !== shown) { shown = pcs; Z.k = 1; applyZoom(); }   // a new piece: show the whole set again
    if (k !== curKey) { if (curKey !== null && !dragging) { returning = true; holdUntil = now + 4200; } curKey = k; }   // bring the name back to the front while editing
    layoutCharms(s, now); view.goal = arrange(camera.aspect); placeShadow(s); settleUntil = now + 700;
    if (!started) {
      started = true; setTimeout(hintGone, 6000); applyView(view.goal.ty, view.goal.dist); homePose(view.goal.dist, view.goal.ty);
      allCharms.forEach(m => { m.userData.born = -1e9; });
      requestAnimationFrame(frame); stage.classList.add("is3d"); api.ready = true; P.scene = api;
    }
  }

  /* ---------- camera + controls ---------- */
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.enableZoom = false; controls.rotateSpeed = 0.8;      // zoom is done below, on the picture itself
  controls.minPolarAngle = Math.PI * 0.2; controls.maxPolarAngle = Math.PI * 0.55;
  canvas.style.touchAction = "pan-y";                 // horizontal drag spins the gear, vertical swipe still scrolls the page
  controls.autoRotateSpeed = 1.6;                     // slow and gentle: about 37 s per turn
  let dragging = false, holdUntil = 0, returning = false, settleUntil = 0;
  controls.addEventListener("start", () => { dragging = true; returning = false; hintGone(); });
  controls.addEventListener("end", () => { dragging = false; holdUntil = performance.now() + 2200; });
  const hintGone = () => { if (hint.classList.contains("gone")) return; hint.classList.add("gone"); if (started) view.goal = arrange(camera.aspect); };

  /* ---------- zoom: two fingers, double tap, the + and - buttons, or a trackpad pinch. It enlarges the picture around the fingers (1 to 4 times) ---------- */
  const Z = { k: 1, x: 0, y: 0 }, MAXZ = 4, btnIn = document.getElementById("zoomIn"), btnOut = document.getElementById("zoomOut");
  const stageW = () => Math.max(1, stage.clientWidth), stageH = () => Math.max(1, stage.clientHeight);
  function applyZoom() {
    const w = stageW(), h = stageH();
    Z.x = Math.max(0, Math.min(w * (Z.k - 1), Z.x)); Z.y = Math.max(0, Math.min(h * (Z.k - 1), Z.y));
    const on = Z.k > 1, shiftX = flatSet() ? 20 : 0;
    if (on || shiftX) camera.setViewOffset(w * Z.k, h * Z.k, Z.x + shiftX * Z.k, Z.y, w, h); else camera.clearViewOffset();
    canvas.style.touchAction = on ? "none" : "pan-y";        // zoomed in, a finger moves the picture. Otherwise a swipe up or down still scrolls the page
    controls.enableRotate = !on || !flatSet();
    if (on) controls.minPolarAngle = controls.maxPolarAngle = controls.getPolarAngle(); else { controls.minPolarAngle = Math.PI * 0.2; controls.maxPolarAngle = Math.PI * 0.55; }
    btnIn.disabled = Z.k >= MAXZ; btnOut.disabled = !on;
  }
  const flatSet = () => leash.visible || harness.visible || holder.visible;      // these lie flat: zoomed in, one finger slides the picture. A collar on its own keeps turning
  function setZoom(k, fx, fy, tx, ty) {                                            // keep the point under fx, fy and bring it to tx, ty
    const w = stageW(), h = stageH(); if (fx == null) { fx = w / 2; fy = h / 2; } if (tx == null) { tx = fx; ty = fy; }
    k = Math.max(1, Math.min(MAXZ, k)); if (k < 1.03) k = 1;
    Z.x = (Z.x + fx) * k / Z.k - tx; Z.y = (Z.y + fy) * k / Z.k - ty; Z.k = k; applyZoom();
  }
  let glide = 0;
  function zoomTo(k, fx, fy) {                                                     // the buttons and the double tap move smoothly
    cancelAnimationFrame(glide); const k0 = Z.k, t0 = performance.now(); k = Math.max(1, Math.min(MAXZ, k));
    if (reduceMotion.matches) return setZoom(k, fx, fy);
    const go = t => { const u = Math.min(1, Math.max(0, (t - t0) / 220)); setZoom(u >= 1 ? k : k0 * Math.pow(k / k0, u), fx, fy); if (u < 1) glide = requestAnimationFrame(go); }; glide = requestAnimationFrame(go);
  }
  btnIn.addEventListener("click", () => { hintGone(); zoomTo(Z.k * 1.6); });
  btnOut.addEventListener("click", () => zoomTo(Z.k / 1.6 < 1.2 ? 1 : Z.k / 1.6));
  const fingers = new Map(); let pinch = null, lastTap = null;
  const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const two = () => { const [a, b] = Array.from(fingers.values()); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
  canvas.addEventListener("pointerdown", e => {
    const p = spot(e); cancelAnimationFrame(glide); fingers.set(e.pointerId, p);
    if (fingers.size === 2) { pinch = two(); controls.enabled = false; hintGone(); lastTap = null; }
    else if (fingers.size === 1) {
      const t = performance.now();
      if (lastTap && t - lastTap.t < 320 && Math.hypot(p[0] - lastTap.p[0], p[1] - lastTap.p[1]) < 28) { lastTap = null; if (Z.k > 1) zoomTo(1); else zoomTo(2.4, p[0], p[1]); }
      else lastTap = { t, p };
    }
  });
  window.addEventListener("pointermove", e => {
    const was = fingers.get(e.pointerId); if (!was) return;
    const p = spot(e); fingers.set(e.pointerId, p);
    if (fingers.size === 2 && pinch) { const n = two(); setZoom(Z.k * n.d / pinch.d, pinch.x, pinch.y, n.x, n.y); pinch = n; }
    else if (fingers.size === 1 && Z.k > 1) { Z.y -= p[1] - was[1]; if (!controls.enableRotate) Z.x -= p[0] - was[0]; applyZoom(); }
  });
  const lift = e => { if (!fingers.delete(e.pointerId)) return; if (fingers.size < 2) pinch = null; if (!fingers.size) { controls.enabled = true; dragging = false; holdUntil = performance.now() + 2200; } };
  window.addEventListener("pointerup", lift); window.addEventListener("pointercancel", lift);
  const stop = e => { if (e.cancelable && (e.type === "gesturestart" || e.type === "gesturechange" || e.touches.length > 1 || Z.k > 1)) e.preventDefault(); };      // two fingers zoom the picture, not the page
  ["touchstart", "touchmove", "gesturestart", "gesturechange"].forEach(t => canvas.addEventListener(t, t === "touchstart" ? e => { if (e.touches.length > 1) stop(e); } : stop, { passive: false }));
  canvas.addEventListener("wheel", e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const p = spot(e); setZoom(Z.k * Math.exp(-e.deltaY * 0.01), p[0], p[1]); }, { passive: false });

  function homePose(dist, ty) {
    const R = restAt(); camera.position.set(Math.sin(R.az) * Math.cos(R.el), Math.sin(R.el), Math.cos(R.az) * Math.cos(R.el)).multiplyScalar(dist);
    camera.position.y += ty; camera.lookAt(0, ty, 0);
  }
  function resize() {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); applyZoom();
    if (started) { view.goal = arrange(camera.aspect); placeShadow(); renderer.render(scene, camera); }      // drawn at once, so the picture never flashes empty while the card changes height
  }
  controls.target.set(0, view.ty, 0); homePose(view.dist, view.ty);
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage); else window.addEventListener("resize", resize);

  /* ---------- render loop: gentle auto-rotate, colour tweens, charm pops ---------- */
  let last = performance.now();
  const UP = new THREE.Vector3(0, 1, 0);
  const easeOutBack = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const still = reduceMotion.matches;
    /* with a leash / harness in the picture the set sways gently instead of turning right round, so it all stays readable */
    const set = leash.visible || harness.visible || holder.visible, sway = set && !still && !returning && Z.k === 1 && now > holdUntil;
    if (holder.visible) {
      const kh = still ? 1 : Math.min(1, (now - holderBorn) / 460), tt = now / 1000; holderBody.scale.setScalar(kh >= 1 ? 1 : 0.5 + 0.5 * easeOutBack(kh));
      holder.rotation.set(0, 0.12, still ? 0 : 0.07 * Math.sin(tt * 1.3) + 0.025 * Math.sin(tt * 2.9));   // slight dangle about the clip
    }
    if ((returning || sway) && !dragging) {                          // ease the camera round to the front view
      const R = restAt(), off = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)), want = R.az + (sway ? (leash.visible ? 0.24 : 0.36) * Math.sin(now / 1000 * 0.55) : 0);
      let d = want - off.theta; d = Math.atan2(Math.sin(d), Math.cos(d)); const e = Math.PI / 2 - R.el - off.phi, kk = still ? 1 : Math.min(1, dt * (sway ? 2.5 : 6));
      if (!sway && Math.abs(d) < 0.004 && Math.abs(e) < 0.004) returning = false;
      else { off.theta += d * kk; off.phi += e * kk; camera.position.setFromSpherical(off).add(controls.target); }
    }
    if (view.goal && (Math.abs(view.goal.ty - view.ty) > 1e-3 || Math.abs(view.goal.dist - view.dist) > 1e-3)) {
      const kv = still ? 1 : Math.min(1, dt * 5);
      applyView(view.ty + (view.goal.ty - view.ty) * kv, view.dist + (view.goal.dist - view.dist) * kv);
    }
    controls.autoRotate = !set && !still && Z.k === 1 && !dragging && !returning && now > holdUntil;
    controls.update();
    const kk = still ? 1 : Math.min(1, dt * 12);
    tweens.forEach(t => { t.mat.color.lerp(t.target, kk); });
    allCharms.forEach(m => {
      if (!m.visible) return;
      if (m.userData.t) m.material.color.lerp(m.userData.t, kk);
      const k = still ? 1 : Math.min(1, (now - m.userData.born) / 420); m.scale.setScalar(m.userData.s * (k >= 1 ? 1 : 0.55 + 0.45 * easeOutBack(k)));
    });
    if (now < settleUntil) renderer.shadowMap.needsUpdate = true;    // shadows follow the charms while they pop in
    renderer.render(scene, camera);
  }

  /* ---------- snapshot for the cards (fixed front pose, everything settled, transparent background) ---------- */
  function snapshot(w, h) {
    const keep = { pos: camera.position.clone(), quat: camera.quaternion.clone(), aspect: camera.aspect, pr: renderer.getPixelRatio() }, size = renderer.getSize(new THREE.Vector2());
    tweens.forEach(t => { t.mat.color.copy(t.target); });
    if (holder.visible) { holderBody.scale.setScalar(1); holder.rotation.set(0, 0.12, 0); }
    allCharms.forEach(m => { if (m.visible) { if (m.userData.t) m.material.color.copy(m.userData.t); m.scale.setScalar(m.userData.s); } });
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.shadowMap.needsUpdate = true;
    camera.clearViewOffset(); camera.aspect = w / h; camera.updateProjectionMatrix();
    const g = arrange(camera.aspect); homePose(g.dist, g.ty); renderer.render(scene, camera);
    const out = document.createElement("canvas"); out.width = w; out.height = h; out.getContext("2d").drawImage(renderer.domElement, 0, 0);
    renderer.setPixelRatio(keep.pr); renderer.setSize(size.x, size.y, false);
    camera.aspect = keep.aspect; camera.updateProjectionMatrix(); applyZoom(); arrange(camera.aspect); camera.position.copy(keep.pos); camera.quaternion.copy(keep.quat);
    renderer.render(scene, camera);
    return out;
  }
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); stage.classList.remove("is3d"); P.scene = null; });
  canvas.addEventListener("webglcontextrestored", () => { renderer.shadowMap.needsUpdate = true; stage.classList.add("is3d"); P.scene = api; });

  const api = { snapshot, camera, collar, letters: sets.collar, sets, leash, harness, holder, renderer, scene, view, ready: false, zoom: Z, refit() { if (started) view.goal = arrange(camera.aspect); } };
  shapeLeash(NO_NAME, 0);
  P.subscribe(sync);
}
