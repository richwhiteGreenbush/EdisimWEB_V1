import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seededRandom, lin, TAU, V } from './SpaceKit.js';

// Food plants, for the greenhouse and the dome. Every leaf is a real curved leaf, so a row reads as a crop from
// the aisle; `quality` drops the leaf's own mesh for rows nobody can get near.

// One leaf rising from the origin along +Z, arching over. Two sided by its material.
function leafGeometry(length, width, { arch = 0.6, cup = 0.25, ruffle = 0, rise = 1.25, round = false, nu = 4, nv = 2, color, tip = null, vein = 0.18 }) {
  const pos = [], col = [], idx = [], a = Array.isArray(color) ? color : lin(color), b = tip == null ? a : lin(tip);
  for (let i = 0; i <= nu; i++) {
    const t = i / nu, w = width * 0.5 * (round ? Math.min(1, 0.2 + t * 1.25) * Math.sqrt(Math.max(0.1, 1 - Math.max(0, (t - 0.62) / 0.4) ** 2)) : Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92) ** 0.8));
    const ang = rise - arch * 2.1 * t, y = (Math.sin(rise) * t - arch * 0.95 * t * t) * length, z = (Math.cos(ang) * 0.4 + 0.6) * t * length;
    for (let j = -nv; j <= nv; j++) {
      const s = j / nv, r = ruffle * Math.sin(i * 2.4 + j * 2.1) * Math.abs(s);
      pos.push(s * w, y + cup * w * s * s + r, z);
      const k = 1 - vein * (1 - Math.abs(s)) + 0.1 * t;
      for (let c = 0; c < 3; c++) col.push((a[c] + (b[c] - a[c]) * Math.max(Math.abs(s), t) ** 2) * k);
    }
  }
  const n = nv * 2 + 1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j; idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

const paint = (g, hex) => { const [r, gr, b] = lin(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = gr; a[i * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const put = (g, x, y, z, ry = 0, rx = 0, s = 1, rz = 0) => g.clone().applyMatrix4(M.compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V(s, s, s)));

/** Plant templates, each merged once and then stamped. `kind`: lettuce, redleaf, kale, tomato, strawberry, wheat, bean. */
export function plant(kind, seed = 1, quality = 1) {
  const rng = seededRandom(Math.round(seed * 31) + 7), parts = [];
  const nu = quality > 0.6 ? 5 : 3, nv = quality > 0.6 ? 2 : 1;
  const leaf = (o) => leafGeometry(o.l, o.w, { nu, nv, ...o });
  if (kind === 'lettuce' || kind === 'redleaf') {
    const red = kind === 'redleaf', rings = [[7, 0.5, 0.42, 0.55], [6, 0.42, 0.36, 0.36], [5, 0.3, 0.26, 0.12]];
    rings.forEach(([n, l, w, arch], k) => { for (let i = 0; i < n; i++) { const g = leaf({ l: l * (0.9 + rng() * 0.25), w: w * 1.15, arch: arch * 0.8, round: true, rise: 1.15, ruffle: 0.035, cup: 0.9, color: red ? [0x5c2438, 0x7a3044, 0x6d8a3c][k] : [0x4c8a2c, 0x68a838, 0x96c858][k], tip: red ? 0x8c2f4c : 0x7fbf45 }); parts.push(put(g, 0, 0.02 + k * 0.03, 0, (i / n) * TAU + k * 0.5 + rng() * 0.3, -k * 0.22)); } });
  } else if (kind === 'kale') {
    for (let i = 0; i < 10; i++) { const a = i * 2.4; const g = leaf({ l: 0.85 - i * 0.03, w: 0.32, arch: 0.42 - i * 0.02, ruffle: 0.05, round: true, cup: 0.6, color: 0x3f7f50, tip: 0x79ab72 }); parts.push(put(g, 0, 0.08 + i * 0.05, 0, a, -i * 0.05)); }
    parts.push(paint(new THREE.CylinderGeometry(0.035, 0.05, 0.6, 6).translate(0, 0.3, 0), 0x9ab57a));
  } else if (kind === 'strawberry') {
    for (let i = 0; i < 12; i++) { const a = i * 2.1, g = leaf({ l: 0.3, w: 0.27, arch: 0.25, rise: 0.35, round: true, cup: 0.35, color: 0x3c7a34, tip: 0x5a9a44 }); const r = 0.14 + (i % 3) * 0.09, y = 0.24 + (i % 4) * 0.06; parts.push(put(g, Math.sin(a) * r, y, Math.cos(a) * r, a), paint(new THREE.CylinderGeometry(0.01, 0.012, y, 4).translate(Math.sin(a) * r * 0.7, y / 2, Math.cos(a) * r * 0.7), 0x7aa050)); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; parts.push(paint(new THREE.ConeGeometry(0.055, 0.12, 8).rotateX(Math.PI).translate(Math.sin(a) * 0.34, 0.1 + (i % 2) * 0.05, Math.cos(a) * 0.34), i % 3 ? 0xd42a2c : 0xe8b8a0)); }
  } else if (kind === 'tomato' || kind === 'bean') {
    const H = 3.4, bean = kind === 'bean';
    const stem = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, (_, i) => V((rng() - 0.5) * 0.12, (i / 5) * H, (rng() - 0.5) * 0.12)));
    parts.push(paint(new THREE.TubeGeometry(stem, 10, 0.026, 5), 0x6f9444));
    parts.push(paint(new THREE.CylinderGeometry(0.012, 0.012, H + 0.8, 4).translate(0.05, (H + 0.8) / 2, 0), 0xe5e2d8));
    for (let i = 0; i < 13; i++) {
      const t = 0.12 + (i / 13) * 0.88, p = stem.getPoint(t), a = i * 2.4, big = (1 - t * 0.45);
      for (const s of bean ? [0, 0.6, -0.6] : [0, 0.75, -0.75, 1.4, -1.4]) { const g = leaf({ l: (bean ? 0.6 : 0.72) * big * (s ? 0.85 : 1.15), w: (bean ? 0.5 : 0.36) * big, arch: 0.72, cup: 0.35, round: bean, color: bean ? 0x3f8434 : 0x356f30, tip: 0x5a9a42 }); parts.push(put(g, p.x + Math.sin(a) * 0.12, p.y, p.z + Math.cos(a) * 0.12, a + s)); }
      if (i % 2 === 0 && t < 0.8) for (let k = 0; k < 3; k++) { const ax = a + 1.4 + k * 0.4, ripe = t < 0.5; const fruit = bean ? new THREE.CapsuleGeometry(0.022, 0.32, 3, 6) : new THREE.SphereGeometry(0.125 - k * 0.012, 9, 6); parts.push(paint(fruit.translate(p.x + Math.sin(ax) * 0.2, p.y - 0.14 - k * 0.12, p.z + Math.cos(ax) * 0.2), bean ? 0x6aa53c : ripe ? 0xd6321f : k % 2 ? 0xe08a2c : 0x86a83a)); }
    }
  } else if (kind === 'wheat') {
    for (let i = 0; i < 16; i++) { const a = rng() * TAU, r = Math.sqrt(rng()) * 0.24, h = 1.3 + rng() * 0.3, x = Math.cos(a) * r, z = Math.sin(a) * r, l = (rng() - 0.5) * 0.25; parts.push(paint(new THREE.CylinderGeometry(0.008, 0.012, h, 4).translate(0, h / 2, 0).rotateZ(l).translate(x, 0, z), 0xc7b25a)); const head = paint(new THREE.CapsuleGeometry(0.034, 0.2, 2, 6).translate(0, h + 0.1, 0).rotateZ(l).translate(x, 0, z), 0xd9b04c); parts.push(head); if (i % 2) parts.push(put(leaf({ l: 0.6, w: 0.045, arch: 0.7, color: 0x9aa84a }), x, h * 0.3, z, a)); }
  }
  const flat = parts.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; });
  return mergeGeometries(flat);
}

/** Stamps rows of a plant into a rig's batch. `spots`: [x, y, z, scale] */
export function sow(rig, batch, kind, spots, { seed = 1, quality = 1, kinds = 3 } = {}) {
  const rng = seededRandom(seed * 13 + 5), T = Array.from({ length: kinds }, (_, i) => plant(kind, seed + i, quality));
  for (const [x, y, z, s = 1] of spots) (rig.batches[batch] ||= []).push(put(T[Math.floor(rng() * kinds)], x, y, z, rng() * TAU, 0, s * (0.88 + rng() * 0.26)));
}
export const LEAF = { roughness: 0.62, side: THREE.DoubleSide };
