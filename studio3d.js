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
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const DIR = "assets/studio3d/";

const U = 1 / 37.1;                                   // millimetres -> scene units for a size M collar
const SMALL = 0.62;                                   // leash and holder are drawn a bit smaller, so the whole set fits the stage
const SIZE_SCALE = { XS: 0.86, S: 0.93, M: 1, L: 1.07, XL: 1.14 };
const LETTER = 0.86, LIFT = 0.8;                      // charm size on the strap (about 26 mm tall on a 20 mm strap), and a touch up so they sit centred to the eye
const GAP = 1.1, MAXC = 12, LONG_NAME = 158;         // mm between charms; names wider than this use the longer collar
const CLIP_DROP = (65.5 + 36) * U * SMALL;            // from the D-ring down to where the plain leash strap starts
const LEASH_W = 20 * U * SMALL, LEASH_T = 2.6 * U * SMALL, LEASH_MIN = 0.7;
const HARN_K = 0.0125, HARN_TOP = -0.85, HARN_Z = 0.45, HARN_DROP = 244 * HARN_K;
const TURN = 0.8, SLIDE = 26;                         // with something on the D-ring: turn the collar, and slide the name back towards the front (mm)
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

  const collar = new THREE.Group(); scene.add(collar);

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
  const body = new THREE.Group(); collar.add(body);       // everything that turns and scales with the collar, in millimetres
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
  function poseCollar(s, total) {
    const out = s.leash || s.holder, c = ringAt(model.head.cen), k = U * (SIZE_SCALE[s.size] || 1);
    body.scale.setScalar(k);
    body.rotation.y = Math.atan2(c.tz, c.tx) - (out ? TURN : 0);     // name to the front, or the D-ring to the side when something hangs from it
    body.position.set(0, 0, 0);
    nameAt = model.head.cen + (out ? Math.max(0, Math.min(SLIDE, model.head.hinge - 15 - model.head.cen - total / 2)) : 0);
    const h = ringAt(model.head.hinge), a = out ? 1.2 : 0.07;        // the ring lies on the strap, and swings out when a hook holds it
    const dx = -h.tx * Math.cos(a) + h.nx * Math.sin(a), dz = -h.tz * Math.cos(a) + h.nz * Math.sin(a);
    hinge.position.set(h.x + h.nx * 0.55, 0, h.z + h.nz * 0.55); hinge.rotation.y = Math.atan2(-dz, dx);
    body.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(gear), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    body.position.set(-mid.x, 0, -mid.z); body.updateMatrixWorld(true);
    halfX = size.x / 2; halfZ = size.z / 2; floorY = -15.4 * k;
    leash.position.copy(hinge.localToWorld(new THREE.Vector3(20.6, 0, 0)));
  }

  /* ---------- flat coated strap swept along a curve (leash) ---------- */
  function strapAlong(pts, closed, w, th, segs) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0)), closed, "centripetal");
    const prof = [], r = th * 0.42, hw = w / 2;
    const arc = (cx, cy, a0) => { for (let i = 0; i <= 5; i++) { const a = a0 + Math.PI / 2 * i / 5; prof.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
    arc(hw - r, -th / 2 + r, -Math.PI / 2); arc(hw - r, th / 2 - r, 0); arc(-hw + r, th / 2 - r, Math.PI / 2); arc(-hw + r, -th / 2 + r, Math.PI);
    const n = prof.length, rows = closed ? segs : segs + 1, pos = new Float32Array(rows * n * 3), nor = new Float32Array(rows * n * 3), idx = [];
    const Z = new THREE.Vector3(0, 0, 1), T = new THREE.Vector3(), D = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Vector3();
    for (let i = 0, k = 0; i < rows; i++) {
      const u = closed ? (i / segs) % 1 : Math.min(i / segs, 1); curve.getPointAt(u, Q); curve.getTangentAt(u, T);
      D.copy(Z).addScaledVector(T, -T.dot(Z)).normalize(); W.crossVectors(T, D).normalize();
      for (let j = 0; j < n; j++, k += 3) {
        const a = prof[j], b = Math.PI / 2 * (Math.floor(j / 6) - 1) + Math.PI / 2 * (j % 6) / 5, c = Math.cos(b), s = Math.sin(b);
        pos[k] = Q.x + W.x * a[0] + D.x * a[1]; pos[k + 1] = Q.y + W.y * a[0] + D.y * a[1]; pos[k + 2] = Q.z + W.z * a[0] + D.z * a[1];
        nor[k] = W.x * c + D.x * s; nor[k + 1] = W.y * c + D.y * s; nor[k + 2] = W.z * c + D.z * s;
      }
    }
    for (let i = 0; i < (closed ? rows : rows - 1); i++) for (let j = 0; j < n; j++) {
      const i2 = (i + 1) % rows, j2 = (j + 1) % n, a = i * n + j, b = i2 * n + j, c = i * n + j2, d = i2 * n + j2; idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    return g;
  }

  /* ---------- leash: snap hook on the D-ring, stitched fold, plain strap, handle loop closed by its own small buckle ---------- */
  const leash = new THREE.Group(); leash.visible = false; collar.add(leash);
  const leashEnd = new THREE.Group(), leashClip = new THREE.Group(); leashEnd.scale.setScalar(U * SMALL); leashClip.scale.setScalar(U * SMALL); leash.add(leashEnd, leashClip);
  const leashStrap = mesh(new THREE.BufferGeometry(), strapMat), leashHandle = mesh(new THREE.BufferGeometry(), strapMat); leash.add(leashStrap, leashHandle);
  let leashL = LEASH_MIN, leashDir = -1, leashKey = "", leashBottom = -3, wide = false;     // wide: on a low, wide stage (phones) the set is laid out side by side
  function setLeashLength(L, d) {
    const k = L.toFixed(3) + d; if (k === leashKey) return;
    leashKey = k; leashL = L; leashDir = d;
    const y0 = -CLIP_DROP, yS = y0 - L, z = 0.0;
    const pts = [[0, y0, z], [0, yS, z], [0.04 * d, yS - 0.45, 0.04], [0.45 * d, yS - 0.82, 0.1], [1.15 * d, yS - 0.95, 0.12], [1.9 * d, yS - 0.86, 0.08], [2.32 * d, yS - 0.76, 0.05]];
    leashStrap.geometry.dispose(); leashStrap.geometry = strapAlong(pts, false, LEASH_W, LEASH_T, 120);
    const hx = 2.45 * d, hy = yS - 0.74;
    const loop = [[0.12, 0.02], [0.4, 0.26], [0.9, 0.34], [1.27, 0.15], [1.27, -0.15], [0.9, -0.34], [0.4, -0.26], [0.12, -0.04]].map(p => [hx + p[0] * d, hy + p[1], 0.05]);
    leashHandle.geometry.dispose(); leashHandle.geometry = strapAlong(loop, true, LEASH_W * 0.94, LEASH_T, 100);
    leashClip.position.set(hx - 0.02 * d, hy, 0.06); leashClip.rotation.z = -0.12 * d;
    leashBottom = yS - 1.35;
  }

  const harness = new THREE.Group(); harness.visible = false; collar.add(harness);
  const harnessBody = new THREE.Group(); harnessBody.scale.setScalar(HARN_K); harnessBody.rotation.y = -0.66; harnessBody.position.y = -17 * HARN_K; harness.add(harnessBody);

  /* ---------- poop bag holder on its silver carabiner, clipped to the leash handle or, with no leash, to the D-ring ---------- */
  const holder = new THREE.Group(); holder.visible = false; collar.add(holder);
  const HOLD_S = 0.78, HOLD_DROP = 1.36; let holderBorn = -1e9;
  const holderBody = new THREE.Group(), holderClip = new THREE.Group(), bone = new THREE.Group(); holder.add(holderBody); holderBody.add(holderClip, bone); holder.scale.setScalar(HOLD_S);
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
    let L = wide ? 0.25 : LEASH_MIN; const ls = U * SMALL;
    const lt = on("leash").length ? rowOf(seq).total * ls : 0, sc = lt > 2.8 ? 2.8 / lt : 1; if (lt) L = Math.max(L, lt * sc + 0.24);
    fillSet(sets.leash, on("leash"), now, (m, at, c) => {          // letters turned a quarter, shapes upright, as on the real leash
      m.geometry = charmFlat(c); m.userData.s = ls * sc * LETTER; m.position.set(0, -CLIP_DROP - 0.1 - lt * sc / 2 - at * ls * sc, 0); m.rotation.z = c.shape ? 0 : Math.PI / 2;
    });
    setLeashLength(L, s.harness || wide ? 1 : -1);
    fillSet(sets.harness, on("harness"), now, (m, at, c, i, total) => {   // only for old order links that put the name on the harness
      const q = Math.min(HARN_K, 1.5 / total); m.geometry = charmFlat(c); m.userData.s = q * LETTER; m.position.set(at * q, -HARN_DROP * 0.9, 0.75);
    });
  }

  /* ---------- framing: the camera eases out / down when the leash, harness or holder joins the picture ---------- */
  const holderAt = { x: 0, y: 0 };
  function placeHolder(s) {
    if (s.leash) {
      const yS = -CLIP_DROP - leashL;                                // lower strand of the handle loop, where a hanging clip settles
      holder.position.set(leash.position.x + (2.45 + 0.8) * leashDir, leash.position.y + yS - 0.74 - 0.33, leash.position.z + 0.05);
      holderBody.position.set(-0.1, 0.23 - 1.16, 0.02); holderClip.rotation.set(0, 1.05, 0);
    } else {
      holder.position.copy(leash.position); holderBody.position.set(-0.1, 0.07 - 1.16, 0); holderClip.rotation.set(0, 0.55, 0);
    }
    holderAt.x = holder.position.x; holderAt.y = holder.position.y;
  }
  const tanF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  let midX = 0;                                          // middle of everything on show; the set is moved so this sits in the middle of the stage
  function extent(s) {
    const e = { x0: -halfX, x1: halfX, y0: -0.6 };
    const add = (x0, x1, y) => { e.x0 = Math.min(e.x0, x0); e.x1 = Math.max(e.x1, x1); e.y0 = Math.min(e.y0, y); };
    if (s.leash) { const x = leash.position.x, h = x + 3.75 * leashDir; add(Math.min(x - 0.2, h), Math.max(x + 0.2, h), leash.position.y + leashBottom); }
    if (s.harness) add(harness.position.x - 1.05, harness.position.x + 1.05, harness.position.y - HARN_DROP);
    if (s.holder) add(holderAt.x - 0.75, holderAt.x + 0.75, holderAt.y - HOLD_DROP);
    return e;
  }
  function frameGoal(s, aspect) {
    let halfW = halfX + 0.22, ty = -0.13, halfH = 0.62, near = halfZ * 0.8;
    if (s.leash || s.harness || s.holder) {
      const e = extent(s), yMax = 0.62, yMin = e.y0 - (s.leash ? (s.holder ? 0.8 : 0.45) : 0.3);           // a little room for the labels at the bottom of the stage
      near = 0.5; halfW = (e.x1 - e.x0) / 2 + 0.25; ty = (yMin + yMax) / 2; halfH = (yMax - yMin) / 2 + 0.06;
    }
    return { ty, dist: Math.max(halfW / (tanF * aspect), halfH / tanF) + near };
  }
  const view = { ty: -0.03, dist: 7, goal: null };
  function applyView(ty, dist) {
    const dy = ty - controls.target.y; controls.target.y = ty; camera.position.y += dy;
    controls.minDistance = controls.maxDistance = dist; view.ty = ty; view.dist = dist;
  }
  function placeShadow(s) {
    const solo = !s.leash && !s.harness && !s.holder, r = solo ? halfX * 1.35 : 5.4, y = solo ? 0 : -1.8;
    floor.visible = solo; floor.position.y = floorY;
    key.target.position.set(0, y, 0); key.position.set(-3.8, 7 + y, 3.5);
    Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 18 }); key.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }

  /* ---------- keep the scene in step with the page. Models load when they are first needed; the last good view stays up meanwhile ---------- */
  let curKey = null, ticket = 0, started = false;
  function add(group, name) { if (!group.children.length) Object.keys(got(name).parts).forEach(n => { group.add(mesh(partGeo(got(name).parts[n]), matFor(n))); }); }
  function sync(s) {
    const my = ++ticket, seq = P.charmSeq(s), need = Array.from(new Set(seq.map(charmFile)));
    if (s.leash) need.push("leash"); if (s.harness) need.push("harness"); if (s.holder) need.push("holder");
    paint(s);
    const wait = () => {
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
    stage.classList.toggle("set", !!(s.leash || s.harness || s.holder));      // the page gives a set a little more height
    leash.visible = !!s.leash; harness.visible = !!s.harness;
    if (!!s.holder !== holder.visible) { holder.visible = !!s.holder; if (holder.visible) holderBorn = now; }
    if (wide) harness.position.set(-(1.7 * (SIZE_SCALE[s.size] || 1) + 1.35), 0.5, 0); else harness.position.set(s.leash ? -0.75 : 0.35, HARN_TOP, HARN_Z);
    const seq = P.charmSeq(s); poseCollar(s, seq.length ? rowOf(seq).total : 0);
    const k = [s.name, s.letters.join(","), s.sStart, s.sStartCol, s.sEnd, s.sEndCol, P.placeItems(s).join("+"), s.leash, s.harness].join("|");
    if (k !== curKey) { if (curKey !== null && !dragging) { returning = true; holdUntil = now + 4200; } curKey = k; }   // bring the name back to the front while editing
    layoutCharms(s, now); placeHolder(s); placeShadow(s);
    const ext = extent(s); midX = s.leash || s.harness || s.holder ? (ext.x0 + ext.x1) / 2 : 0; collar.position.x = -midX; settleUntil = now + 700;
    view.goal = frameGoal(s, camera.aspect);
    if (!started) {
      started = true; applyView(view.goal.ty, view.goal.dist); homePose(view.goal.dist, view.goal.ty);
      allCharms.forEach(m => { m.userData.born = -1e9; });
      requestAnimationFrame(frame); stage.classList.add("is3d"); api.ready = true; P.scene = api;
    }
  }

  /* ---------- camera + controls ---------- */
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.enableZoom = false; controls.rotateSpeed = 0.8;
  controls.minPolarAngle = Math.PI * 0.2; controls.maxPolarAngle = Math.PI * 0.55;
  canvas.style.touchAction = "pan-y";                 // horizontal drag spins the gear, vertical swipe still scrolls the page
  controls.autoRotateSpeed = 1.6;                     // slow and gentle: about 37 s per turn
  let dragging = false, holdUntil = 0, returning = false, settleUntil = 0;
  controls.addEventListener("start", () => { dragging = true; returning = false; document.getElementById("hint").classList.add("gone"); });
  controls.addEventListener("end", () => { dragging = false; holdUntil = performance.now() + 2200; });
  function homePose(dist, ty) {
    camera.position.set(Math.sin(HOME.az) * Math.cos(HOME.el), Math.sin(HOME.el), Math.cos(HOME.az) * Math.cos(HOME.el)).multiplyScalar(dist);
    camera.position.y += ty; camera.lookAt(0, ty, 0);
  }
  function resize() {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); if (wide !== (camera.aspect > 1.82)) { wide = !wide; if (started) sync(P.state); }
    view.goal = frameGoal(P.state, camera.aspect);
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
    const set = leash.visible || harness.visible || holder.visible, sway = set && !still && !returning && now > holdUntil;
    if (holder.visible) {
      const kh = still ? 1 : Math.min(1, (now - holderBorn) / 460), tt = now / 1000; holder.scale.setScalar(HOLD_S * (kh >= 1 ? 1 : 0.5 + 0.5 * easeOutBack(kh)));
      holder.rotation.set(0, 0.12, still ? 0.05 : 0.05 + 0.07 * Math.sin(tt * 1.3) + 0.025 * Math.sin(tt * 2.9));   // slight dangle about the clip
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
    controls.autoRotate = !set && !still && !dragging && !returning && now > holdUntil;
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
    if (holder.visible) { holder.scale.setScalar(HOLD_S); holder.rotation.set(0, 0.12, 0.05); }
    allCharms.forEach(m => { if (m.visible) { if (m.userData.t) m.material.color.copy(m.userData.t); m.scale.setScalar(m.userData.s); } });
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.shadowMap.needsUpdate = true;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const g = frameGoal(P.state, camera.aspect); homePose(g.dist, g.ty); renderer.render(scene, camera);
    const out = document.createElement("canvas"); out.width = w; out.height = h; out.getContext("2d").drawImage(renderer.domElement, 0, 0);
    renderer.setPixelRatio(keep.pr); renderer.setSize(size.x, size.y, false);
    camera.aspect = keep.aspect; camera.updateProjectionMatrix(); camera.position.copy(keep.pos); camera.quaternion.copy(keep.quat);
    renderer.render(scene, camera);
    return out;
  }
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); stage.classList.remove("is3d"); P.scene = null; });
  canvas.addEventListener("webglcontextrestored", () => { renderer.shadowMap.needsUpdate = true; stage.classList.add("is3d"); P.scene = api; });

  const api = { snapshot, camera, collar, letters: sets.collar, sets, leash, harness, holder, renderer, scene, ready: false };
  setLeashLength(LEASH_MIN, -1);
  P.subscribe(sync);
}
