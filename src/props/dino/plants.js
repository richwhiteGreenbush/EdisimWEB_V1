// The green half of the island: tree ferns, cycads, ferns, horsetails, monkey-puzzle conifers, ginkgos and
// the first magnolias.
//
// Every one is multiplied by its count, so none is allowed to be dear. A frond is a few quads bent along a
// real curve and cut out by one painted sheet (map for the leaf, alphaMap for its edge), wound both ways
// rather than drawn DoubleSide, because three flips a back face's normal and half of every plant would go
// black. Trunks are tubes with a painted bark. Two meshes a plant, whatever it is.
import * as THREE from 'three';
import { mesh, standard, canvasTexture, seededRandom, randomIn } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { tube, lathe, mix, clamp01 } from '../../models/ModelKit.js';
import { lin, smoothNoise3 } from './kit.js';

const TAU = Math.PI * 2;
const W = 256; const H = 512;
const FERN = 0; const SWORD = 1; const CYCAD = 2; const CONIFER = 3; const HORSETAIL = 4; const BROAD = 5; const FAN = 6; const SOLID = 7;

// ---------------------------------------------------------------------------------------------
// The one sheet: eight cells, root at the bottom, tip at the top. Grey, so vertex colour is the colour.
// ---------------------------------------------------------------------------------------------
const grey = (v, warm = 0) => `rgb(${Math.min(255, v + warm) | 0},${Math.min(255, v) | 0},${Math.max(0, v - warm * 1.5) | 0})`;

function sheet(ctx, cut) {
  const rng = seededRandom(907);
  ctx.fillStyle = cut ? '#000' : '#8b9072'; ctx.fillRect(0, 0, W * 4, H * 2);
  const ink = (v, warm = 6) => (cut ? '#fff' : grey(v, warm));
  const cell = (i, draw) => { ctx.save(); ctx.beginPath(); ctx.rect((i % 4) * W, Math.floor(i / 4) * H, W, H); ctx.clip(); ctx.translate((i % 4) * W, Math.floor(i / 4) * H); draw(); ctx.restore(); };
  const blade = (x, y, a, len, wide, v) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(len * 0.3, -wide, len * 0.75, -wide * 0.8, len, 0); ctx.bezierCurveTo(len * 0.75, wide * 0.8, len * 0.3, wide, 0, 0); ctx.closePath();
    ctx.fillStyle = ink(v); ctx.fill();
    if (!cut && wide > 3) { ctx.strokeStyle = grey(Math.min(255, v + 46), 12); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.94, 0); ctx.stroke(); }
    ctx.restore();
  };
  const stem = (pts, w, v) => { ctx.strokeStyle = cut ? '#fff' : grey(v, 24); ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); };

  cell(FERN, () => {
    // Twice divided: each side branch is a little frond of its own.
    const rows = [];
    for (let i = 0; i < 27; i++) for (const side of [-1, 1]) rows.push([i / 26, side, rng()]);
    rows.sort((a, b) => a[2] - b[2]);
    for (const [t, side, d] of rows) {
      const y = H * (0.9 - t * 0.84); const L = W * 0.49 * Math.sin(Math.PI * (0.1 + 0.88 * (1 - t) ** 0.8)) * randomIn(rng, 0.9, 1.03); const a = side > 0 ? -0.34 - t * 0.42 : Math.PI + 0.34 + t * 0.42;
      for (let s = 0.08; s < 1; s += 0.075) for (const q of [-1, 1]) {
        const x0 = W / 2 + Math.cos(a) * L * s; const y0 = y + Math.sin(a) * L * s; const l = 19 * (1 - s * 0.72) * (0.55 + 0.45 * (L / (W * 0.49)));
        blade(x0, y0, a + q * 1.05, l, l * 0.27, 132 + d * 74 + rng() * 34);
      }
      stem([[W / 2, y], [W / 2 + Math.cos(a) * L * 0.96, y + Math.sin(a) * L * 0.96]], 1.8, 170);
    }
    stem([[W / 2, H], [W / 2, H * 0.05]], 5, 150);
  });
  cell(SWORD, () => {
    for (let i = 0; i < 40; i++) for (const side of [-1, 1]) {
      const t = i / 39; const L = W * 0.47 * Math.sin(Math.PI * (0.14 + 0.83 * (1 - t) ** 0.75)); const y = H * (0.95 - t * 0.89);
      blade(W / 2, y, side > 0 ? -0.2 - t * 0.6 : Math.PI + 0.2 + t * 0.6, L, 7.5, 140 + rng() * 78);
    }
    stem([[W / 2, H], [W / 2, H * 0.05]], 5, 150);
  });
  cell(CYCAD, () => {
    for (let i = 0; i < 46; i++) for (const side of [-1, 1]) {
      const t = i / 45; const L = W * 0.5 * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.8 * (1 - t)))); const y = H * (0.97 - t * 0.88);
      blade(W / 2, y, side > 0 ? -0.62 - t * 0.45 : Math.PI + 0.62 + t * 0.45, L, 4.6, 128 + rng() * 96);
    }
    stem([[W / 2, H], [W / 2, H * 0.06]], 7, 178);
  });
  cell(CONIFER, () => {
    // Rope-like shoots clothed in overlapping scale leaves.
    const rope = (x0, y0, x1, y1, fat, v) => {
      const L = Math.hypot(x1 - x0, y1 - y0); const a = Math.atan2(y1 - y0, x1 - x0);
      for (let s = 0; s < L; s += 3.4) for (const q of [-1, 1]) { const f = fat * (1 - 0.5 * (s / L)); blade(x0 + Math.cos(a) * s, y0 + Math.sin(a) * s, a + q * 0.52, f, f * 0.3, v * (0.72 + rng() * 0.5)); }
    };
    const twigs = [];
    for (let i = 0; i < 21; i++) for (const side of [-1, 1]) { const t = i / 20; const y = H * (0.94 - t * 0.82); const L = W * 0.46 * Math.sin(Math.PI * (0.2 + 0.74 * (1 - t) ** 0.9)) * randomIn(rng, 0.8, 1.02); twigs.push([W / 2, y, W / 2 + side * L * 0.86, y - L * randomIn(rng, 0.45, 0.75), rng()]); }
    twigs.sort((a, b) => a[4] - b[4]);
    for (const [x0, y0, x1, y1, d] of twigs) rope(x0, y0, x1, y1, 19, 130 + d * 88);
    rope(W / 2, H, W / 2, H * 0.03, 20, 190);
  });
  cell(HORSETAIL, () => {
    for (let k = 0; k < 11; k++) {
      const y = H * (0.94 - k * 0.083); const L = W * 0.46 * Math.sin(Math.PI * (0.16 + 0.8 * (1 - k / 11)));
      for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (i / 25 - 0.5) * 2.7; const l = L * (0.75 + rng() * 0.3); blade(W / 2, y, a, l, 2.6, 140 + rng() * 90); }
    }
    stem([[W / 2, H], [W / 2, H * 0.05]], 12, 168);
    if (!cut) for (let k = 0; k < 11; k++) { ctx.fillStyle = grey(70, 20); ctx.fillRect(W / 2 - 7, H * (0.94 - k * 0.083) - 3, 14, 6); }
  });
  const spray = (leaf, n, twigs) => {
    const plan = [];
    for (let t = 0; t < twigs; t++) { const a0 = -Math.PI / 2 + (t / (twigs - 1) - 0.5) * 1.9; for (let i = 0; i < n; i++) { const s = 0.16 + (i / (n - 1)) * 0.84; const R = H * 0.46 * (1 - Math.abs(t / (twigs - 1) - 0.5) * 0.7); plan.push([W / 2 + Math.cos(a0) * R * s * 0.62, H * 0.93 + Math.sin(a0) * R * s * 1.8, a0 + (i % 2 ? 1 : -1) * randomIn(rng, 0.4, 1), rng()]); } stem([[W / 2, H], [W / 2 + Math.cos(a0) * H * 0.25, H * 0.93 + Math.sin(a0) * H * 0.7 * (1 - Math.abs(t / (twigs - 1) - 0.5) * 0.7)]], 4, 110); }
    plan.sort((a, b) => a[3] - b[3]).forEach(([x, y, a, d]) => leaf(x, y, a, d));
  };
  cell(BROAD, () => spray((x, y, a, d) => blade(x, y, a, 62, 17, 120 + d * 110), 12, 5));
  cell(FAN, () => spray((x, y, a, d) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); const r = 34; const v = 140 + d * 100;
    ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 0; i <= 14; i++) { const q = -0.95 + (i / 14) * 1.9; const R = r * (1 - 0.32 * Math.exp(-((q / 0.13) ** 2)) + 0.05 * Math.sin(i * 2.1)); ctx.lineTo(9 + Math.cos(q) * R, Math.sin(q) * R); } ctx.closePath(); ctx.fillStyle = ink(v, 14); ctx.fill();
    if (!cut) { ctx.strokeStyle = grey(v - 34, 10); ctx.lineWidth = 1; for (let i = 1; i < 9; i++) { const q = -0.95 + (i / 9) * 1.9; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(9 + Math.cos(q) * r * 0.92, Math.sin(q) * r * 0.92); ctx.stroke(); } }
    ctx.restore();
  }, 13, 5));
  cell(SOLID, () => { if (cut) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); } else for (let i = 0; i < 900; i++) blade(rng() * W, rng() * H, rng() * TAU, 34, 8, 70 + rng() * 120); });
}

const sheets = new Map();
function painted(key, w, h, draw, data = false, wrap = false) {
  if (!sheets.has(key)) { const t = canvasTexture(w, h, draw); if (data) t.colorSpace = THREE.NoColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; sheets.set(key, t); }
  return sheets.get(key).clone();
}
const leafMaterial = () => standard({ vertexColors: true, roughness: 1, map: painted('leaf', W * 4, H * 2, (c) => sheet(c, false)), alphaMap: painted('leaf-cut', W * 4, H * 2, (c) => sheet(c, true), true), alphaTest: 0.4 });

function barkMaterial() {
  const draw = (ctx, w, h) => {
    const image = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w; const v = y / h; const T = TAU;
      const n = smoothNoise3(Math.cos(u * T) * 6 + 9, Math.sin(u * T) * 6, v * 5) * (1 - v) + smoothNoise3(Math.cos(u * T) * 6 + 9, Math.sin(u * T) * 6, v * 5 - 5) * v;
      const fine = smoothNoise3(u * 40, v * 24, 3); const ring = Math.abs(Math.sin((v * 7 + n * 0.5) * Math.PI)) ** 0.5;
      const k = 255 * clamp01(0.42 + 0.34 * ring + 0.26 * n + 0.2 * (fine - 0.5)); const o = (y * w + x) * 4;
      image.data[o] = k; image.data[o + 1] = k * 0.98; image.data[o + 2] = k * 0.95; image.data[o + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  };
  const map = painted('bark', 192, 192, draw, false, true);
  return standard({ vertexColors: true, roughness: 0.95, map, bumpMap: map, bumpScale: 1.8 });
}

// ---------------------------------------------------------------------------------------------
// Fronds
// ---------------------------------------------------------------------------------------------
class Leaves {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }

  // A bent strip: out along `turn` from `at`, starting at `rise` above level and falling by `droop`.
  frond(at, turn, { rise = 0.7, droop = 1.6, long = 4, wide = 1.2, cell = FERN, color, segs = 5, fold = 0.18, dark = 0.5, roll = 0 }) {
    const dx = Math.sin(turn); const dz = Math.cos(turn); const base = this.p.length / 3;
    const u0 = ((cell % 4) * W + 3) / (W * 4); const u1 = ((cell % 4) * W + W - 3) / (W * 4); const vb = 1 - (Math.floor(cell / 4) + 1) / 2 + 0.003; const vt = vb + 0.494;
    let r = 0; let y = 0; const cr = Math.cos(roll); const sr = Math.sin(roll);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; const pitch = rise - droop * t ** 1.25;
      if (i) { const q = rise - droop * ((i - 0.5) / segs) ** 1.25; r += (Math.cos(q) * long) / segs; y += (Math.sin(q) * long) / segs; }
      const nx = -Math.sin(pitch); const ny = Math.cos(pitch); // the frond's own upper side
      for (const s of [-1, 0, 1]) {
        const w = s * wide * 0.5; const lift = (s ? fold : 0) * wide * 0.5;
        const a = w * cr; const b = w * sr + lift;
        this.p.push(at[0] + dx * (r + nx * b) + dz * a, at[1] + y + ny * b, at[2] + dz * (r + nx * b) - dx * a);
        const N = [dx * nx * 0.6 + dz * s * -0.25, ny * 0.6 + 0.55, dz * nx * 0.6 - dx * s * -0.25]; const l = Math.hypot(...N);
        this.n.push(N[0] / l, N[1] / l, N[2] / l);
        this.uv.push(mix(u0, u1, (s + 1) / 2), mix(vb, vt, t));
        const k = mix(dark, 1.12, t ** 0.7); this.c.push(color[0] * k, color[1] * k, color[2] * k);
      }
    }
    for (let i = 0; i < segs; i++) for (const s of [0, 1]) { const a = base + i * 3 + s; this.i.push(a, a + 1, a + 4, a, a + 4, a + 3, a, a + 4, a + 1, a, a + 3, a + 4); }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    return g;
  }

  mesh() {
    const m = mesh(this.geometry(), leafMaterial());
    m.receiveShadow = false; // it shades itself through its tint; the shadow map would blacken it an inch in
    return m;
  }
}

// The sheet averages about 0.4 in linear light, so a tint is lifted to come out as the colour asked for.
const leafTint = (hex, rng, spread = 0.14) => { const c = new THREE.Color(hex); const h = c.getHSL({}); c.setHSL(h.h + (rng() - 0.5) * 0.05, h.s, clamp01(h.l * (1 + (rng() - 0.5) * spread * 2))); return [c.r * 2.3, c.g * 2.3, c.b * 2.3]; };

// A tube with bark on it: the map goes a whole number of times round and `tile` feet a repeat along.
function trunk(pts, radii, hex, { sides = 9, steps = 8, tile = 1.6 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); const c = lin(hex);
  const around = Math.max(1, Math.round((TAU * radii[0]) / tile)); const g = new THREE.BufferGeometry();
  const pos = []; const nor = []; const uv = []; const col = []; const idx = []; const X = new THREE.Vector3(); const Y = new THREE.Vector3(); let run = 0; let last = null;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; const o = curve.getPoint(t); const d = curve.getTangent(t); if (last) run += o.distanceTo(last); last = o;
    X.set(1, 0, 0.13).addScaledVector(d, -d.dot(X.set(1, 0, 0.13))).normalize(); Y.crossVectors(d, X);
    const f = t * (radii.length - 1); const j = Math.min(radii.length - 2, Math.floor(f)); const r = mix(radii[j], radii[j + 1], f - j);
    for (let q = 0; q <= sides; q++) {
      const a = (q / sides) * TAU; const nx = X.x * Math.cos(a) + Y.x * Math.sin(a); const ny = X.y * Math.cos(a) + Y.y * Math.sin(a); const nz = X.z * Math.cos(a) + Y.z * Math.sin(a);
      pos.push(o.x + nx * r, o.y + ny * r, o.z + nz * r); nor.push(nx, ny, nz); uv.push((q / sides) * around, run / tile);
      const k = 2.3 * (0.8 + 0.4 * smoothNoise3(o.x + nx * 2, o.y * 0.4, nz * 2)); col.push(c[0] * k, c[1] * k, c[2] * k);
      if (i < steps && q < sides) { const A = i * (sides + 1) + q; const B = A + sides + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return { geometry: g, keepColor: true };
}
// A flat colour under a map that averages 0.45 has to be lifted by the same amount.
const lifted = (hex) => new THREE.Color(hex).multiplyScalar(2);
const plant = (name, wood, leaves) => { const g = new THREE.Group(); g.name = name; if (wood.length) g.add(mesh(mergeParts(wood), barkMaterial())); if (leaves) g.add(leaves.mesh()); return g; };

export function treeFern({ height = 14, fronds = 11, seed = 3, leaf = 0x4f7f35, far = false } = {}) {
  const rng = seededRandom(seed * 131 + 7); const L = new Leaves(); const S = height / 14;
  const lean = randomIn(rng, -0.09, 0.09) * height; const lz = randomIn(rng, -0.09, 0.09) * height; const top = [lean, height * 0.8, lz];
  // A trunk of old roots, fatter at the foot, with the stubs of last year's fronds under the crown.
  const wood = [trunk([[0, -0.5, 0], [lean * 0.15, height * 0.25, lz * 0.15], [lean * 0.55, height * 0.55, lz * 0.55], [lean, height * 0.82, lz]], [0.95 * S, 0.62 * S, 0.5 * S, 0.62 * S], 0x4a3524, { sides: far ? 6 : 10, steps: far ? 4 : 8 })];
  const n = Math.round(fronds * (far ? 1.3 : 2)); const long = height * 0.5;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + rng() * 0.3; const k = i / n; // from the upright young ones out to the old hanging ones
    L.frond([top[0] + Math.sin(a) * 0.3 * S, top[1] - k * 0.5 * S, top[2] + Math.cos(a) * 0.3 * S], a, { rise: mix(1.15, 0.35, k), droop: mix(1.5, 1.75, k) * randomIn(rng, 0.9, 1.1), long: long * randomIn(rng, 0.9, 1.1) * mix(0.82, 1.06, k), wide: long * 0.42, cell: FERN, segs: far ? 3 : 6, color: leafTint(leaf, rng), dark: 0.45 });
  }
  for (let i = 0; i < (far ? 2 : 6); i++) { const a = rng() * TAU; L.frond([top[0] + Math.sin(a) * 0.4 * S, top[1] - 0.5 * S, top[2] + Math.cos(a) * 0.4 * S], a, { rise: -0.3, droop: 1.15, long: long * 0.62, wide: long * 0.24, cell: FERN, segs: 4, color: leafTint(0x6a5332, rng), dark: 0.5 }); }
  // Two new fronds still coiled like a violin's head.
  for (let i = 0; i < (far ? 0 : 2); i++) {
    const a = rng() * TAU; const pts = []; for (let q = 0; q <= 16; q++) { const t = q / 16; const w = Math.max(0, t - 0.5) * 2; const r = 0.42 * S * (1 - w * 0.75); const th = w * 7.4; const up = Math.min(t, 0.5) * 2 * 1.5 * S; const out = Math.sin(th) * r; pts.push([top[0] + Math.sin(a) * (0.2 * S + (w ? 0.42 * S - Math.cos(th) * r : 0)), top[1] + up + (w ? out : 0), top[2] + Math.cos(a) * (0.2 * S + (w ? 0.42 * S - Math.cos(th) * r : 0))]); }
    wood.push({ geometry: tube(pts, [0.1 * S, 0.09 * S, 0.075 * S, 0.05 * S], { sides: 6, steps: 26, round: 1 }), color: lifted(0x8a9a4a) });
  }
  return plant('tree-fern', wood, L);
}

export function cycad({ height = 6, seed = 5, leaf = 0x3f6f30 } = {}) {
  const rng = seededRandom(seed * 173 + 5); const L = new Leaves(); const S = height / 6; const T = height * 0.42;
  const wood = [];
  // The trunk is clad in the diamond stubs of every leaf it has dropped.
  const g = lathe([[0, -0.4], [0.78 * S, -0.4], [0.86 * S, T * 0.3], [0.8 * S, T * 0.75], [0.52 * S, T], [0, T * 1.05]], 14); wood.push({ geometry: g, color: lifted(0x57432c) });
  const rows = 7; for (let j = 0; j < rows; j++) for (let i = 0; i < 11; i++) { const a = ((i + (j % 2) / 2) / 11) * TAU; const y = T * (0.08 + (j / rows) * 0.92); const r = (0.84 - 0.24 * (j / rows) ** 3) * S; const k = new THREE.ConeGeometry(0.2 * S, 0.34 * S, 4); k.rotateX(Math.PI / 2 - 0.5); k.rotateY(a); k.translate(Math.sin(a) * r, y, Math.cos(a) * r); wood.push({ geometry: k, color: lifted(j > rows - 3 ? 0x7d6a3f : 0x5a452e) }); }
  // And a cone the size of a football sits in the middle.
  const cone = lathe([[0, T * 0.95], [0.3 * S, T * 1.0], [0.36 * S, T * 1.12], [0.26 * S, T * 1.34], [0, T * 1.48]], 12); wood.push({ geometry: cone, color: lifted(0xb08a44) });
  const n = 26; const long = height * 0.86;
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + rng() * 0.25; const k = i / n; L.frond([Math.sin(a) * 0.34 * S, T * 1.0, Math.cos(a) * 0.34 * S], a, { rise: mix(1.2, 0.2, k), droop: mix(0.75, 0.95, k), long: long * randomIn(rng, 0.88, 1.08), wide: long * 0.3, cell: CYCAD, segs: 4, fold: 0.42, color: leafTint(leaf, rng), dark: 0.42 }); }
  return plant('cycad', wood, L);
}

export function fernPatch({ count = 14, radius = 5, seed = 13, leaf = 0x3e7331 } = {}) {
  const rng = seededRandom(seed * 211 + 3); const L = new Leaves();
  for (let i = 0; i < count; i++) {
    const r = radius * Math.sqrt((i + 0.4) / count); const a0 = i * 2.39996 + rng(); const x = Math.sin(a0) * r; const z = Math.cos(a0) * r; const size = randomIn(rng, 1.5, 2.7); const n = 7; const own = leafTint(leaf, rng, 0.2); const cell = rng() < 0.6 ? FERN : SWORD;
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU + rng() * 0.5; L.frond([x, 0.03, z], a, { rise: randomIn(rng, 0.8, 1.25), droop: randomIn(rng, 1.25, 1.7), long: size * randomIn(rng, 0.85, 1.12), wide: size * (cell === FERN ? 0.46 : 0.34), cell, segs: 2, color: own, dark: 0.4 }); }
  }
  const g = plant('fern-patch', [], L);
  g.children[0].castShadow = false; // knee high and by the hundred: not worth drawing twice
  return g;
}

export function horsetailPatch({ count = 26, radius = 5, height = 7, seed = 11 } = {}) {
  const rng = seededRandom(seed * 97 + 1); const L = new Leaves(); const wood = [];
  for (let i = 0; i < count; i++) {
    const r = radius * Math.sqrt((i + 0.3) / count); const a0 = i * 2.39996 + rng() * 0.6; const x = Math.sin(a0) * r; const z = Math.cos(a0) * r; const h = height * randomIn(rng, 0.6, 1.08); const lx = randomIn(rng, -0.05, 0.05) * h; const lz = randomIn(rng, -0.05, 0.05) * h;
    wood.push({ geometry: tube([[x, -0.2, z], [x + lx * 0.4, h * 0.5, z + lz * 0.4], [x + lx, h, z + lz]], [0.11, 0.09, 0.02], { sides: 6, steps: 4, round: 0 }), color: lifted(i % 3 ? 0x4e7a38 : 0x5f8a40) });
    const own = leafTint(0x5a9440, rng, 0.2); const turn = rng() * TAU;
    for (let k = 0; k < 3; k++) L.frond([x, h * 0.06, z], turn + (k * TAU) / 6, { rise: Math.PI / 2 - 0.02, droop: 0.05, long: h * 0.98, wide: h * 0.36, cell: HORSETAIL, segs: 2, fold: 0, color: own, dark: 0.55 });
  }
  return plant('horsetail-patch', wood, L);
}

export function araucariaTree({ height = 40, seed = 9, needle = 0x2f5b34, far = false } = {}) {
  const rng = seededRandom(seed * 59 + 17); const L = new Leaves(); const S = height / 40; const sway = randomIn(rng, -0.03, 0.03) * height;
  const wood = [trunk([[0, -0.6, 0], [sway * 0.2, height * 0.3, 0], [sway * 0.7, height * 0.7, sway * 0.3], [sway, height * 0.97, sway * 0.4]], [1.5 * S, 1.05 * S, 0.62 * S, 0.12 * S], 0x5c4a38, { sides: far ? 6 : 9, steps: far ? 4 : 7, tile: 2.4 })];
  // Whorls of branches that leave the trunk level, sag, and turn up again at the ends; bare below.
  const whorls = far ? 8 : 9;
  for (let j = 0; j < whorls; j++) {
    const t = j / (whorls - 1); const y = height * mix(0.42, 0.95, t ** 0.92); const reach = height * mix(0.27, 0.07, t ** 1.35) * randomIn(rng, 0.92, 1.08); const n = t > 0.8 ? 5 : 7; const cx = sway * (y / height) ** 1.5; const a0 = rng() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU + randomIn(rng, -0.16, 0.16); const own = leafTint(needle, rng, 0.2); const rise = mix(-0.12, 0.75, t ** 1.6);
      const o = { rise, droop: -0.5 + 0.35 * rng(), long: reach, wide: reach * 0.62, cell: CONIFER, segs: far ? 2 : 4, fold: -0.1, color: own, dark: 0.34, roll: far ? randomIn(rng, -0.75, 0.75) : 0 };
      L.frond([cx, y + randomIn(rng, -0.6, 0.6) * S, sway * 0.4 * (y / height)], a, o);
      if (!far) L.frond([cx, y + randomIn(rng, -0.3, 0.5) * S, sway * 0.4 * (y / height)], a, { ...o, roll: 1.15, wide: reach * 0.44, long: reach * 0.96 });
    }
  }
  for (let i = 0; i < 5; i++) L.frond([sway, height * 0.93, sway * 0.4], (i / 5) * TAU, { rise: 1.25, droop: 0.1, long: height * 0.085, wide: height * 0.05, cell: CONIFER, segs: 2, color: leafTint(needle, rng) });
  return plant('araucaria-tree', wood, L);
}

function broad(name, { height, seed, leaf, cell, bark, limbs, clump, cards, flower = null }) {
  const rng = seededRandom(seed * 83 + 29); const L = new Leaves(); const S = height; const fork = 0.3;
  const wood = [trunk([[0, -0.4, 0], [S * 0.01, S * 0.16, 0], [0, S * fork, S * 0.01], [S * 0.02, S * 0.62, 0]], [S * 0.036, S * 0.026, S * 0.022, S * 0.008], bark, { sides: 8, steps: 6 })];
  const masses = [[0, S * 0.8, 0]];
  for (let i = 0; i < limbs; i++) { const a = i * 2.39996 + rng() * 0.4; const u = (i + 0.5) / limbs; const y = S * mix(0.42, 0.78, u); const r = S * mix(0.27, 0.13, u) * randomIn(rng, 0.88, 1.12); const e = [Math.sin(a) * r, y, Math.cos(a) * r]; masses.push(e); wood.push(trunk([[0, S * mix(0.2, 0.42, u), 0], [e[0] * 0.5, S * mix(0.32, 0.6, u), e[2] * 0.5], [e[0], e[1] - S * 0.02, e[2]]], [S * 0.016, S * 0.01, S * 0.004], bark, { sides: 6, steps: 4 })); }
  for (const m of masses) {
    const own = leafTint(leaf, rng, 0.18); const R = S * clump;
    for (let i = 0; i < cards; i++) { const y = 1 - (2 * (i + 0.5)) / cards; const a = i * 2.39996 + m[1]; const s = Math.sqrt(1 - y * y); const at = [m[0] + Math.sin(a) * s * R * 0.3, m[1] + y * R * 0.3, m[2] + Math.cos(a) * s * R * 0.3]; const deep = 0.62 + 0.3 * clamp01((at[1] / S - 0.3) * 2); L.frond(at, a, { rise: Math.asin(y) * 0.85 + 0.12, droop: 0.7, long: R * randomIn(rng, 0.8, 1.1), wide: R * 0.82, cell, segs: 2, roll: randomIn(rng, -0.7, 0.7), color: own.map((c) => c * deep), dark: 0.42 }); }
  }
  if (flower) for (let i = 0; i < flower.count; i++) {
    const m = masses[Math.floor(rng() * masses.length)]; const a = rng() * TAU; const e = randomIn(rng, 0.1, 1.2); const R = S * clump * 0.86; const c = [m[0] + Math.sin(a) * Math.cos(e) * R, m[1] + Math.sin(e) * R, m[2] + Math.cos(a) * Math.cos(e) * R];
    for (let k = 0; k < 8; k++) { const q = (k / 8) * TAU; const up = k % 2 ? 0.95 : 0.45; const g = new THREE.SphereGeometry(1, 7, 5); g.scale(0.16 * flower.size, 0.045 * flower.size, 0.32 * flower.size); g.translate(0, 0, 0.27 * flower.size); g.rotateX(-up); g.rotateY(q); g.translate(...c); wood.push({ geometry: flat(g), color: lifted(k % 2 ? flower.color : flower.shade) }); }
    const heart = new THREE.SphereGeometry(0.1 * flower.size, 7, 6); heart.scale(1, 1.6, 1); heart.translate(c[0], c[1] + 0.1 * flower.size, c[2]); wood.push({ geometry: flat(heart), color: lifted(0xd8b04a) });
  }
  return plant(name, wood, L);
}
// Petals share the bark's mesh from one bright texel of it.
const flat = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.07); return g; };

export const ginkgoTree = ({ height = 26, seed = 7, leaf = 0x9cbb46 } = {}) => broad('ginkgo-tree', { height, seed, leaf, cell: FAN, bark: 0x6b5a48, limbs: 11, clump: 0.17, cards: 15 });

export const magnoliaShrub = ({ height = 9, seed = 17, leaf = 0x35662e, petal = 0xfff3ee } = {}) => {
  const c = new THREE.Color(petal); const shade = c.clone().multiplyScalar(0.82).getHex();
  return broad('magnolia-shrub', { height, seed, leaf, cell: BROAD, bark: 0x5e4c3c, limbs: 8, clump: 0.24, cards: 11, flower: { count: 17, size: height / 9 * 1.65, color: petal, shade } });
};

// The jungle's edge: tall conifers behind, tree ferns in front, ferns at their feet, merged into two meshes.
// It is `width` long, stands on its own +Z side, and is only ever seen from there.
export function jungleWall({ width = 60, depth = 22, height = 44, seed = 1, floor = 0 } = {}) {
  const rng = seededRandom(seed * 401 + 11); const wood = []; const L = new Leaves();
  const add = (tree, x, z, turn, k = 1) => {
    const [a, b] = tree.children; const m = new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(k, k, k)).setPosition(x, floor, z);
    wood.push({ geometry: a.geometry.applyMatrix4(m), keepColor: true }); extra.push({ geometry: b.geometry.applyMatrix4(m), keepColor: true });
    for (const o of tree.children) { o.material.dispose(); }
  };
  const extra = [];
  const n = Math.round(width / 11);
  for (let i = 0; i < n; i++) add(araucariaTree({ height: height * randomIn(rng, 0.74, 1.1), seed: seed * 13 + i, far: true }), -width / 2 + ((i + 0.5 + randomIn(rng, -0.3, 0.3)) / n) * width, randomIn(rng, -depth * 0.5, -depth * 0.12), rng() * TAU);
  const f = Math.round(width / 8);
  for (let i = 0; i < f; i++) add(treeFern({ height: randomIn(rng, 10, 23), fronds: 10, seed: seed * 17 + i, far: true }), -width / 2 + ((i + 0.5 + randomIn(rng, -0.35, 0.35)) / f) * width, randomIn(rng, depth * 0.05, depth * 0.42), rng() * TAU);
  // A hedge of big fronds in front, so that no trunk is seen to stand on bare lawn.
  for (let i = 0; i < width * 0.55; i++) { const x = randomIn(rng, -0.5, 0.5) * width; const z = randomIn(rng, -0.1, 0.5) * depth; const own = leafTint([0x3f7a34, 0x4c8a3c, 0x5d9340][i % 3], rng, 0.2); const size = randomIn(rng, 4.5, 9.5); const a0 = rng() * TAU; for (let k = 0; k < 6; k++) L.frond([x, floor + 0.05, z], a0 + (k / 6) * TAU, { rise: randomIn(rng, 0.85, 1.3), droop: 1.4, long: size, wide: size * 0.42, cell: k % 3 ? FERN : CYCAD, segs: 2, color: own, dark: 0.32 }); }
  const g = new THREE.Group(); g.name = 'jungle-wall';
  const w = mesh(mergeParts(wood), barkMaterial()); const l = mesh(mergeParts([...extra, { geometry: L.geometry(), keepColor: true }]), leafMaterial()); l.receiveShadow = false; w.castShadow = l.castShadow = false;
  g.add(w, l);
  return g;
}
