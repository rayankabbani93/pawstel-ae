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
const SMALL = 0.62;                                   // leash and holder are drawn a bit smaller, so the whole set fits the stage
const SIZE_SCALE = { XS: 0.86, S: 0.93, M: 1, L: 1.07, XL: 1.14 };
const LETTER = 0.86, LIFT = 0.8;                      // charm size on the strap (about 26 mm tall on a 20 mm strap), and a touch up so they sit centred to the eye
const GAP = 1.1, MAXC = 12, LONG_NAME = 158;         // mm between charms; names wider than this use the longer collar
const CLIP_DROP = (65.5 + 36) * U * SMALL;            // from the D-ring down to where the plain leash strap starts
const LEASH_W = 20 * U * SMALL, LEASH_T = 2.6 * U * SMALL, LEASH_FLAT = 1.1, LEASH_R = 0.5;
const HARN_K = 0.0125;
/* matte silicone colours, matched to the product photos under the studio lights below */
const GEAR = { "Lilac Dream": "#c4acd6", "Yellow": "#f9c21e", "Blue": "#7f92da" };
const THREAD = { "Lilac Dream": "#8e6cae", "Yellow": "#c98f08", "Blue": "#5468b8" };
const CHARM = { "Lilac": "#d2c0f2", "Baby blue": "#b2dbf6", "Butter": "#fae69c", "Blush": "#f7bac9" };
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
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.96;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false;              // the lights and the gear stand still while the camera turns

  const scene = new THREE.Scene();
  const FOV = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1.3, 0.1, 60);
  const HOME = { az: 0.1, el: 0.24 };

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
  function poseCollar(s) {
    const c = ringAt(model.head.cen), k = U * (SIZE_SCALE[s.size] || 1);
    body.scale.setScalar(k);
    body.rotation.y = Math.atan2(c.tz, c.tx);                         // name to the front
    body.position.set(0, 0, 0);
    nameAt = model.head.cen;
    const h = ringAt(model.head.hinge), a = 0.07;                     // the ring lies on the strap
    const dx = -h.tx * Math.cos(a) + h.nx * Math.sin(a), dz = -h.tz * Math.cos(a) + h.nz * Math.sin(a);
    hinge.position.set(h.x + h.nx * 0.55, 0, h.z + h.nz * 0.55); hinge.rotation.y = Math.atan2(-dz, dx);
    const at = ring.position.clone(); ring.position.set(0, 0, 0); ring.updateMatrixWorld(true); collar.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(gear), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    body.position.set(-mid.x, 0, -mid.z); ring.position.copy(at);
    halfX = size.x / 2; halfZ = size.z / 2; floorY = -15.4 * k;
  }

  /* ---------- flat coated strap swept along a curve (leash) ---------- */
  function strapAlong(pts, closed, w, th, segs, onEdge) {      // onEdge: the strap bends over its flat side, like the handle loop
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0)), closed, "centripetal");
    const prof = [], r = th * 0.42, hw = w / 2;
    const arc = (cx, cy, a0) => { for (let i = 0; i <= 5; i++) { const a = a0 + Math.PI / 2 * i / 5; prof.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
    arc(hw - r, -th / 2 + r, -Math.PI / 2); arc(hw - r, th / 2 - r, 0); arc(-hw + r, th / 2 - r, Math.PI / 2); arc(-hw + r, -th / 2 + r, Math.PI);
    const n = prof.length, rows = closed ? segs : segs + 1, pos = new Float32Array(rows * n * 3), nor = new Float32Array(rows * n * 3), idx = [];
    const Z = new THREE.Vector3(0, 0, 1), T = new THREE.Vector3(), D = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Vector3();
    for (let i = 0, k = 0; i < rows; i++) {
      const u = closed ? (i / segs) % 1 : Math.min(i / segs, 1), e = closed ? 0 : Math.max(0, Math.min(1, (u - 0.93) / 0.05)), slim = 1 - 0.36 * e * e * (3 - 2 * e);      // the far end narrows into the small buckle
      curve.getPointAt(u, Q); curve.getTangentAt(u, T);
      if (onEdge) D.crossVectors(Z, T).normalize(); else D.copy(Z).addScaledVector(T, -T.dot(Z)).normalize(); W.crossVectors(T, D).normalize();
      for (let j = 0; j < n; j++, k += 3) {
        const a = prof[j], b = Math.PI / 2 * (Math.floor(j / 6) - 1) + Math.PI / 2 * (j % 6) / 5, c = Math.cos(b), s = Math.sin(b);
        pos[k] = Q.x + W.x * a[0] * slim + D.x * a[1]; pos[k + 1] = Q.y + W.y * a[0] * slim + D.y * a[1]; pos[k + 2] = Q.z + W.z * a[0] * slim + D.z * a[1];
        nor[k] = W.x * c + D.x * s; nor[k + 1] = W.y * c + D.y * s; nor[k + 2] = W.z * c + D.z * s;
      }
    }
    for (let i = 0; i < (closed ? rows : rows - 1); i++) for (let j = 0; j < n; j++) {
      const i2 = (i + 1) % rows, j2 = (j + 1) % n, a = i * n + j, b = i2 * n + j, c = i * n + j2, d = i2 * n + j2; idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    return g;
  }

  /* ---------- leash: laid out like an arch, so the name reads left to right from the handle to the snap hook, as on the real leash ---------- */
  const leash = new THREE.Group(); leash.visible = false; collar.add(leash);
  const leashEnd = new THREE.Group(), leashClip = new THREE.Group(); leashEnd.scale.setScalar(U * SMALL); leashClip.scale.setScalar(U * SMALL); leash.add(leashEnd, leashClip);
  const leashStrap = mesh(new THREE.BufferGeometry(), strapMat), leashHandle = mesh(new THREE.BufferGeometry(), strapMat); leash.add(leashStrap, leashHandle);
  let leashKey = "";
  function shapeLeash(flat) {                            // flat = length of the straight piece that carries the name
    const k = flat.toFixed(3); if (k === leashKey) return;
    leashKey = k;
    const h = flat / 2, x = h + LEASH_R, yR = -LEASH_R - 0.15, yL = -LEASH_R - 0.3, bend = [];
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 * i / 6; bend.push([h + LEASH_R * Math.cos(a), -LEASH_R + LEASH_R * Math.sin(a)]); }
    const pts = [[x, yR]].concat(bend, [[h * 0.5, 0], [0, 0], [-h * 0.5, 0]], bend.slice().reverse().map(p => [-p[0], p[1]]), [[-x, yL]]);
    leashStrap.geometry.dispose(); leashStrap.geometry = strapAlong(pts, false, LEASH_W, LEASH_T, 160);
    leashEnd.position.set(x, yR - CLIP_DROP, 0); leashEnd.rotation.z = Math.PI;
    const loop = [[0.14, 0.05], [0.5, 0.3], [1.05, 0.42], [1.5, 0.27], [1.62, 0], [1.5, -0.27], [1.05, -0.42], [0.5, -0.3], [0.14, -0.05]].map(p => [-x + p[1], yL - 0.13 - p[0], 0.05]);
    leashHandle.geometry.dispose(); leashHandle.geometry = strapAlong(loop, true, LEASH_W * 0.94, LEASH_T, 120, true);
    leashClip.position.set(-x, yL - 0.13, 0.06); leashClip.rotation.z = -Math.PI / 2;
  }

  const harness = new THREE.Group(); harness.visible = false; collar.add(harness);
  const harnessBody = new THREE.Group(); harnessBody.scale.setScalar(HARN_K); harnessBody.rotation.y = -0.66; harness.add(harnessBody);

  /* ---------- poop bag holder on its silver carabiner ---------- */
  const holder = new THREE.Group(); holder.visible = false; collar.add(holder);
  const HOLD_S = 0.78; let holderBorn = -1e9;
  const holderBody = new THREE.Group(), holderClip = new THREE.Group(), bone = new THREE.Group(); holder.add(holderBody); holderBody.add(holderClip, bone); holderBody.position.set(-0.1, -1.09, 0); holderClip.rotation.y = 0.55; holder.scale.setScalar(HOLD_S);
  bone.scale.setScalar(U * SMALL / HOLD_S); bone.position.set(0.1, 0.5 - 24.6 * U * SMALL / HOLD_S, 0); holderClip.position.set(0.1, 0.56, 0);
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
  const rowOf = seq => { const w = seq.map(c => span(charmPart(c))); return { w, total: w.reduce((a, q) => a + q[1] - q[0], 0) + GAP * Math.max(0, seq.length - 1) }; };

  let charmKey = "";
  function fillSet(set, seq, now, put) {
    const row = seq.length ? rowOf(seq) : null; let x = row ? -row.total / 2 : 0;
    for (let i = 0; i < MAXC; i++) {
      const m = set[i];
      if (i >= seq.length) { m.visible = false; m.userData.id = ""; continue; }
      const c = seq[i], id = charmId(c), w = row.w[i], at = x - w[0]; x += w[1] - w[0] + GAP;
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
    const ls = U * SMALL, lt = on("leash").length ? rowOf(seq).total * ls : 0;
    fillSet(sets.leash, on("leash"), now, (m, at, c) => { m.geometry = charmFlat(c); m.userData.s = ls * LETTER; m.position.set(at * ls, 0, 0); m.rotation.z = 0; });
    shapeLeash(Math.max(LEASH_FLAT, lt + 0.16));
    fillSet(sets.harness, on("harness"), now, (m, at, c, i, total) => {   // only for old order links that put the name on the harness
      const q = Math.min(HARN_K, 1.5 / total); m.geometry = charmFlat(c); m.userData.s = q * LETTER; m.position.set(at * q, -2.7, 0.75);
    });
  }

  /* ---------- framing: lay the pieces out next to or under each other, whichever shows them largest on this stage, then fit the camera around them ---------- */
  const tanF = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), SPACE = 0.34;
  let setR = 2;
  const box = new THREE.Box3();
  function pieces() {
    const list = [];
    if (ring.visible) list.push({ g: ring, k: 1, w: halfX * 2, h: 0.66 + 2 * halfZ * Math.sin(HOME.el), x: 0, y: 0, round: true });
    const flat = (g, k, parts) => {                        // parts: what to measure. The letters are left out, as they are still popping in
      g.position.set(0, 0, 0); g.scale.setScalar(k); const keep = parts.map(o => o.scale.x); if (g === holder) holderBody.scale.setScalar(1);
      collar.updateMatrixWorld(true); g.updateMatrixWorld(true); box.makeEmpty(); parts.forEach(o => box.expandByObject(o)); if (g === holder) holderBody.scale.setScalar(keep[0]);
      if (g === leash) box.max.y = Math.max(box.max.y, 0.27 * k);
      list.push({ g, k, w: box.max.x - box.min.x, h: box.max.y - box.min.y, x: (box.min.x + box.max.x) / 2, y: (box.min.y + box.max.y) / 2, z: [box.min.z, box.max.z] });
    };
    if (leash.visible) flat(leash, ring.visible ? 1.15 : 1, [leashStrap, leashHandle, leashEnd, leashClip]);
    if (harness.visible) flat(harness, 0.8, [harnessBody]);
    if (holder.visible) flat(holder, HOLD_S, [holderBody]);
    return list;
  }
  function arrange(aspect) {                             // returns where the camera should be
    if (!model) return view;
    const list = pieces(), n = list.length; let best = null;
    for (let cuts = 0; cuts < 1 << (n - 1); cuts++) for (let dir = 0; dir < 2; dir++) {       // every way to break the list into rows (or columns)
      const rows = [[]]; list.forEach((p, i) => { rows[rows.length - 1].push(p); if (i < n - 1 && cuts >> i & 1) rows.push([]); });
      const A = dir ? "h" : "w", B = dir ? "w" : "h";
      const along = rows.map(r => r.reduce((a, p) => a + p[A], 0) + SPACE * (r.length - 1)), across = rows.map(r => Math.max.apply(null, r.map(p => p[B])));
      const a = Math.max.apply(null, along), b = across.reduce((x, y) => x + y, 0) + SPACE * (rows.length - 1);
      const w = dir ? b : a, h = dir ? a : b, need = Math.max(w / aspect, h);
      if (!best || need < best.need - 1e-3) best = { need, rows, along, across, b, dir };
    }
    let q = best.b / 2;                                  // rows run from the top, columns from the left
    best.rows.forEach((r, i) => {
      const mid = q - best.across[i] / 2; q -= best.across[i] + SPACE;
      let t = best.along[i] / 2;
      r.forEach(p => { const L = best.dir ? p.h : p.w, c = t - L / 2; t -= L + SPACE; p.cx = best.dir ? -mid : -c; p.cy = best.dir ? c : mid; });
    });
    const pts = []; setR = 0;
    list.forEach(p => {
      p.g.position.set(p.cx - p.x, p.cy - p.y, 0);
      if (p.round) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = n > 1 ? [halfX, halfZ] : [halfX * 1.02, halfX * 0.9]; [-0.33, 0.33].forEach(y => pts.push([p.cx + r[0] * Math.cos(a), p.cy + y, r[1] * Math.sin(a)])); }
      else [-1, 1].forEach(x => [-1, 1].forEach(y => p.z.forEach(z => pts.push([p.cx + x * p.w / 2, p.cy + y * p.h / 2, z]))));
      setR = Math.max(setR, Math.abs(p.cx) + p.w / 2, Math.abs(p.cy) + p.h / 2);
    });
    return fit(pts, aspect, !(n === 1 && list[0].round));
  }
  function fit(pts, aspect, flat) {                            // the closest camera that still shows every point, with room for the buttons at the top
    const H = Math.max(1, stage.clientHeight), top = Math.min(0.22, (P.insetTop || 14) / H), low = Math.min(0.14, (flat && hint.offsetParent && !hint.classList.contains("gone") ? 38 : 12) / H), side = Math.min(0.09, (flat ? 34 : 12) / Math.max(1, stage.clientWidth));      // a flat set also keeps clear of the zoom buttons, see shiftX
    const se = Math.sin(HOME.el), ce = Math.cos(HOME.el), sa = Math.sin(HOME.az), ca = Math.cos(HOME.az);
    const tx = tanF * aspect * (1 - 2 * side), up = tanF * (1 - 2 * top), dn = tanF * (1 - 2 * low); let ty = 0, dist = 5;
    for (let k = 0; k < 14; k++) {
      let d = 1, hi = -1e9, lo = 1e9;
      const P3 = pts.map(p => { const x = p[0], y = p[1] - ty, z = p[2], f0 = x * sa + z * ca; return [x * ca - z * sa, y * ce - f0 * se, y * se + f0 * ce]; });
      P3.forEach(p => { d = Math.max(d, Math.abs(p[0]) / tx + p[2]); });
      let dv = d; P3.forEach(a => P3.forEach(b => { dv = Math.max(dv, (a[1] + up * a[2] - b[1] + dn * b[2]) / (up + dn)); }));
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
  let retry = 0;
  function failed(e) { console.warn("Pawstel 3D:", e && e.message); if (retry++ < 2) setTimeout(() => sync(P.state), 1500); }
  function paint(s) {
    tint(gearMat, GEAR[s.collar] || P.HEX[s.collar]); tint(strapMat, GEAR[s.collar] || P.HEX[s.collar]); tint(threadMat, THREAD[s.collar] || "#777777");
    tint(holderMat, P.HOLDER_HEX[s.holderCol]);
  }
  function apply(s, c) {
    const now = performance.now(); retry = 0;
    if (c !== modelName) buildCollar(c);
    if (s.leash && !leashEnd.children.length) { const p = got("leash").parts; Object.keys(p).forEach(n => { (n === "clip" ? leashClip : leashEnd).add(mesh(partGeo(p[n]), matFor(n))); }); }
    if (s.harness) add(harnessBody, "harness");
    if (s.holder) add(bone, "holder");
    ring.visible = P.hasCollar(s); leash.visible = !!s.leash; harness.visible = !!s.harness;
    if (!!s.holder !== holder.visible) { holder.visible = !!s.holder; if (holder.visible) holderBorn = now; }
    const seq = P.charmSeq(s); poseCollar(s);
    const k = [s.name, s.letters.join(","), s.sStart, s.sStartCol, s.sEnd, s.sEndCol, P.placeItems(s).join("+"), ring.visible, s.leash, s.harness, s.holder].join("|");
    const pcs = [ring, leash, harness, holder].map(g => g.visible).join(); if (pcs !== shown) { shown = pcs; Z.k = 1; applyZoom(); }   // a new piece: show the whole set again
    if (k !== curKey) { if (curKey !== null && !dragging) { returning = true; holdUntil = now + 4200; } curKey = k; }   // bring the name back to the front while editing
    layoutCharms(s, now); view.goal = arrange(camera.aspect); placeShadow(s); settleUntil = now + 700;
    if (!started) {
      started = true; applyView(view.goal.ty, view.goal.dist); homePose(view.goal.dist, view.goal.ty);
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
  const hintGone = () => hint.classList.add("gone");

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
    camera.position.set(Math.sin(HOME.az) * Math.cos(HOME.el), Math.sin(HOME.el), Math.cos(HOME.az) * Math.cos(HOME.el)).multiplyScalar(dist);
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
      const want = HOME.az + (sway ? 0.36 * Math.sin(now / 1000 * 0.55) : 0);
      let d = want - controls.getAzimuthalAngle(); d = Math.atan2(Math.sin(d), Math.cos(d));
      if (!sway && Math.abs(d) < 0.004) returning = false;
      else camera.position.sub(controls.target).applyAxisAngle(UP, still ? d : d * Math.min(1, dt * (sway ? 2.5 : 6))).add(controls.target);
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
    const inset = P.insetTop; P.insetTop = 14; const g = arrange(camera.aspect); P.insetTop = inset; homePose(g.dist, g.ty); renderer.render(scene, camera);
    const out = document.createElement("canvas"); out.width = w; out.height = h; out.getContext("2d").drawImage(renderer.domElement, 0, 0);
    renderer.setPixelRatio(keep.pr); renderer.setSize(size.x, size.y, false);
    camera.aspect = keep.aspect; camera.updateProjectionMatrix(); applyZoom(); arrange(camera.aspect); camera.position.copy(keep.pos); camera.quaternion.copy(keep.quat);
    renderer.render(scene, camera);
    return out;
  }
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); stage.classList.remove("is3d"); P.scene = null; });
  canvas.addEventListener("webglcontextrestored", () => { renderer.shadowMap.needsUpdate = true; stage.classList.add("is3d"); P.scene = api; });

  const api = { snapshot, camera, collar, letters: sets.collar, sets, leash, harness, holder, renderer, scene, ready: false, zoom: Z, refit() { if (started) view.goal = arrange(camera.aspect); } };
  shapeLeash(LEASH_FLAT);
  P.subscribe(sync);
}
