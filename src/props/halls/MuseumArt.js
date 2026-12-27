// What the museum shows that is made here: the ring of dancers, the great mobile over them, the glazed
// cases, and the easels and pots of the studio.
//
// THE DANCERS ARE ONE FIGURE CARVED AS A DISTANCE FIELD, so a shoulder runs into an arm and a fold into a
// hip with no seam to hide, and turned round the drum three times. Her hands stop on the plane half way to
// the next figure, which is where the next figure's hands stop too: that is what joins the ring.
import * as THREE from 'three';
import { standard, mesh, group } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { mergeParts } from '../LoftKit.js';
import { Sculpt, ellipsoidP, curveP, segsP, polygonize, tintVertices, tube, lathe, outward, clamp01, sstep } from '../../models/ModelKit.js';
import { TAU, grainTexture, marbleTexture } from './HallKit.js';

// Arms up and out to the neighbours' hands.
function danceArms(s, HAND, z0, torso) {
  for (const q of [-1, 1]) {
    const sh = [q * 0.5, 4.74, z0 - 0.06], el = [q * 1.34, 4.5 + (q > 0 ? 0.16 : -0.06), z0 - 0.5], hand = [q * HAND[0], HAND[1], HAND[2]];
    s.add(curveP([sh, [q * 0.92, 4.7, z0 - 0.26], el, [q * 1.86, 4.52, z0 - 0.84], hand], [0.215, 0.17, 0.14, 0.12, 0.085]), torso, { k: 0.12 });
    s.add(ellipsoidP([hand[0], hand[1] + 0.02, hand[2]], [0.13, 0.12, 0.15]), torso, { k: 0.05 });
    for (let f = 0; f < 4; f++) s.add(segsP([[hand[0] - q * 0.02, hand[1] + 0.1 - f * 0.055, hand[2] + 0.05], [hand[0], hand[1] + 0.07 - f * 0.055, hand[2] + 0.17]], [0.036, 0.03]), torso, { k: 0.02 });
  }
}

// One arm down, gathering the dress; the other held forward with a shallow bowl on the palm.
function standArms(s, z0, torso) {
  const fingers = (h, d, spread) => { for (let f = 0; f < 4; f++) { const o = spread.map((v) => v * (f - 1.5)); s.add(segsP([h.map((v, i) => v + o[i]), h.map((v, i) => v + o[i] * 1.1 + d[i])], [0.037, 0.028]), torso, { k: 0.02 }); } };
  const right = [-0.92, 3.02, z0 + 0.32], left = [0.86, 3.86, z0 + 0.98];
  s.add(curveP([[-0.5, 4.72, z0 - 0.06], [-0.78, 4.3, z0 - 0.14], [-0.92, 3.8, z0 - 0.08], [-0.95, 3.4, z0 + 0.12], right], [0.215, 0.175, 0.145, 0.12, 0.085]), torso, { k: 0.1 });
  s.add(ellipsoidP([right[0], right[1] - 0.06, right[2] + 0.03], [0.085, 0.14, 0.11]), torso, { k: 0.05 });
  fingers([right[0], right[1] - 0.12, right[2] + 0.05], [0.05, -0.16, 0.03], [0, 0, 0.052]);
  s.add(curveP([[0.5, 4.72, z0 - 0.06], [0.76, 4.26, z0 - 0.08], [0.82, 3.86, z0 + 0.06], [0.84, 3.8, z0 + 0.5], left], [0.215, 0.175, 0.145, 0.12, 0.08]), torso, { k: 0.1 });
  s.add(ellipsoidP([left[0], left[1], left[2] + 0.08], [0.12, 0.06, 0.15]), torso, { k: 0.05 });
  fingers([left[0], left[1], left[2] + 0.16], [0, 0.07, 0.14], [0.05, 0, 0]);
  s.add({ f: (x, y, z) => { const dx = x - left[0], dz = z - left[2] - 0.12, r = Math.hypot(dx, dz), yy = y - left[1] - 0.09 - r * r * 0.45; return Math.max(Math.abs(yy - 0.03) - 0.035, r - 0.36) * 0.85; }, box: [0.3, 3.8, z0 + 0.6, 1.4, 4.2, z0 + 1.6] }, torso, { k: 0.015 });
  // A shawl over the bent arm, falling to the knee.
  for (const [d, r] of [[0, 0.085], [0.13, 0.095], [0.25, 0.08]]) s.add(curveP([[0.98, 4.02, z0 + 0.12 + d], [1.04, 3.7, z0 + 0.14 + d], [1.06, 2.8, z0 + 0.1 + d * 1.3], [1.0, 1.7, z0 + 0.08 + d * 1.2]], [r * 0.7, r, r * 1.2, r * 0.7]), torso, { k: 0.06 });
}

// One dancer, facing +Z on the rim of a drum of radius RIM, 6ft tall, arms out to the 60 degree planes.
const RIM = 2.45;
function dancer(cell, { z0 = RIM, pose = 'dance' } = {}) {
  const s = new Sculpt(cell);
  const HAND = [2.32, 4.55, 1.34 - 0.0]; // on the plane x = z * tan(60) about the drum's axis, less RIM
  HAND[2] = HAND[0] / Math.tan(Math.PI / 3);
  // The body: a slow S from the standing foot to the crown, in a bodice whose folds run to the belt.
  const torso = 0xffffff;
  s.add(ellipsoidP([0.02, 3.42, z0], [0.52, 0.42, 0.4]), torso);
  s.add(curveP([[0.02, 3.4, z0], [-0.03, 3.95, z0 + 0.02], [0.0, 4.5, z0 - 0.02], [0.02, 4.8, z0 - 0.05]], [0.44, 0.33, 0.38, 0.3]), torso, { k: 0.2 });
  s.add(ellipsoidP([0, 4.6, z0 - 0.04], [0.56, 0.3, 0.33]), torso, { k: 0.18 });
  for (const q of [-1, 1]) s.add(ellipsoidP([q * 0.19, 4.4, z0 + 0.22], [0.2, 0.2, 0.16]), torso, { k: 0.2 });
  s.map((d, x, y, z) => {
    const on = sstep(y, 3.98, 4.12) * (1 - sstep(y, 4.62 + 0.5 * Math.abs(x), 4.7 + 0.5 * Math.abs(x)));
    return d - on * (0.035 + 0.02 * Math.sin((Math.abs(x) * 1.25 + (y - 4) * (z > z0 ? 0.9 : 0.2)) * 21));
  });
  s.add(curveP([[0.02, 4.76, z0 - 0.06], [0.05, 5.1, z0 - 0.01], [0.075, 5.36, z0 + 0.02]], [0.2, 0.155, 0.15]), torso, { k: 0.16 });
  if (pose === 'dance') danceArms(s, HAND, z0, torso); else standArms(s, z0, torso);
  // The dress: a bell from the high belt to the drum, blown back on one side, with the forward leg in it.
  const folds = (x, y, z) => {
    const dy = clamp01((3.95 - y) / 3.95);
    const lean = 0.34 * dy * dy;
    const cx = x + lean, cz = z - z0 + 0.1 * dy;
    const a = Math.atan2(cx, cz), r = Math.hypot(cx / (1 + 0.16 * dy), cz);
    const R = 0.38 + 0.18 * sstep(dy, 0, 0.2) + 0.62 * dy ** 1.5;
    const w = 0.12 * sstep(dy, 0.08, 0.75);
    const f = w * Math.sin(a * 9 + 1.6 * Math.sin(y * 0.8 + a)) + w * 0.45 * Math.sin(a * 17 + y * 1.1);
    return (r - R - f) * 0.72;
  };
  s.add({ f: (x, y, z) => Math.max(folds(x, y, z), y - 4.0, 0.02 - y), box: [-2.2, 0, z0 - 1.6, 1.8, 4.05, z0 + 1.6] }, torso, { k: 0.12 });
  s.add(curveP([[0.2, 3.2, z0 + 0.1], [0.34, 1.95, z0 + 0.72], [0.24, 0.5, z0 + 0.62]], [0.42, 0.33, 0.27]), torso, { k: 0.26 });
  s.add(ellipsoidP([0.27, 0.13, z0 + 1.05], [0.16, 0.12, 0.36]), torso, { k: 0.06 });
  // The belt, the loose upper dress over it, and a scarf flying behind.
  s.add({ f: (x, y, z) => { const q = Math.hypot(x / 1.18, z - z0) - 0.375; return Math.hypot(Math.max(q, 0), y - 4.02) - 0.055; }, box: [-0.6, 3.9, z0 - 0.6, 0.6, 4.14, z0 + 0.6] }, torso, { k: 0.03 });
  s.add({ f: (x, y, z) => {
    const t = clamp01((4.04 - y) / 0.75), a = Math.atan2(x, z - z0);
    const R = 0.33 + 0.33 * t ** 0.7 + 0.05 * Math.sin(a * 11) * t, hem = 3.34 + 0.12 * Math.sin(a * 3 + 1);
    return Math.max((Math.hypot(x / 1.12, z - z0) - R) * 0.8, y - 4.04, hem - y);
  }, box: [-1, 3.2, z0 - 0.9, 1, 4.06, z0 + 0.9] }, torso, { k: 0.05 });
  for (const [d, r] of [[0, 0.1], [0.16, 0.075], [0.3, 0.06]]) s.add(curveP([[-0.42 - d * 0.3, 4.78, z0 - 0.16], [-0.72 - d, 4.2, z0 - 0.62 - d * 0.4], [-0.98 - d, 3.3, z0 - 0.62 - d], [-1.5 - d * 0.6, 2.5, z0 - 0.42 - d]], [r, r * 1.25, r * 1.5, r * 0.5]), torso, { k: 0.09 });
  return s;
}

// A head about 0.75ft high in its own frame: `at` places it. Skull, jaw, eyes with lids, nose and lips.
function carveFace(s, at, c) {
  s.add(ellipsoidP(at(0, 0.03, -0.02), [0.265, 0.33, 0.31]), c);
  s.add(ellipsoidP(at(0, -0.15, 0.1), [0.19, 0.2, 0.19]), c, { k: 0.12 });
  s.add(ellipsoidP(at(0, -0.29, 0.2), [0.075, 0.06, 0.07]), c, { k: 0.08 });
  s.add(curveP([at(0.02, -0.12, -0.05), at(-0.02, -0.45, -0.07)], [0.155, 0.15]), c, { k: 0.06 });
  for (const q of [-1, 1]) {
    s.add(ellipsoidP(at(q * 0.13, -0.09, 0.19), [0.08, 0.08, 0.07]), c, { k: 0.08 });
    s.sub(ellipsoidP(at(q * 0.108, 0.035, 0.3), [0.075, 0.045, 0.05]), { k: 0.05 });
    s.add(ellipsoidP(at(q * 0.104, 0.025, 0.232), [0.052, 0.036, 0.045]), c, { k: 0.012 });
    s.add(segsP([at(q * 0.055, 0.045, 0.278), at(q * 0.105, 0.068, 0.274), at(q * 0.158, 0.035, 0.235)], [0.012, 0.014, 0.01]), c, { k: 0.012 });
    s.add(segsP([at(q * 0.04, 0.11, 0.29), at(q * 0.11, 0.135, 0.27), at(q * 0.18, 0.09, 0.215)], [0.02, 0.022, 0.015]), c, { k: 0.04 });
    s.add(ellipsoidP(at(q * 0.27, -0.02, 0), [0.035, 0.075, 0.05]), c, { k: 0.02 });
  }
  s.add(segsP([at(0, 0.1, 0.285), at(0, 0, 0.32), at(0, -0.055, 0.345)], [0.03, 0.03, 0.04]), c, { k: 0.05 });
  s.add(ellipsoidP(at(0, -0.075, 0.31), [0.055, 0.025, 0.04]), c, { k: 0.02 });
  s.add(segsP([at(-0.065, -0.152, 0.262), at(-0.018, -0.138, 0.296), at(0, -0.143, 0.298), at(0.018, -0.138, 0.296), at(0.065, -0.152, 0.262)], [0.012, 0.022, 0.018, 0.022, 0.012]), c, { k: 0.012 });
  s.add(segsP([at(-0.055, -0.168, 0.262), at(0, -0.182, 0.29), at(0.055, -0.168, 0.262)], [0.012, 0.024, 0.012]), c, { k: 0.012 });
}

// The head is its own finer carving, let into the neck.
function dancerHead(z0 = RIM) {
  const s = new Sculpt(0.033), c = 0xffffff, at = (x, y, z) => [0.09 + x, 5.5 + y, z0 + 0.06 + z];
  carveFace(s, at, c);
  // Hair parted in the middle, waved back under a band to a knot, with a curl loose at each ear.
  s.add({ f: (x, y, z) => {
    const p = at(0, 0.07, -0.05), dx = x - p[0], dy = y - p[1], dz = z - p[2];
    const wave = 0.018 * Math.sin(Math.atan2(dy, dz) * 13 + Math.abs(dx) * 14);
    const shell = (Math.hypot(dx / 0.325, dy / 0.335, dz / 0.335) - 1) * 0.3 - wave;
    const line = 0.05 + Math.abs(dx) * 0.55 - dy * 0.9; // the hairline, from the parting down to the ears
    return Math.max(shell, (dz + 0.0 - (0.16 - line * 0.42)) * 0.8);
  }, box: [-0.4, 5.1, z0 - 0.5, 0.55, 6.05, z0 + 0.5] }, c, { k: 0.02 });
  s.add({ f: (x, y, z) => { const p = at(0, 0.1, -0.06); const dx = (x - p[0]) / 0.345, dy = (y - p[1]) / 0.345, dz = (z - p[2]) / 0.345; const ring = Math.abs(dz * 0.82 - dy * 0.35 - 0.18) * 0.345; return Math.max((Math.hypot(dx, dy, dz) - 1) * 0.3 - 0.01, ring - 0.032); }, box: [-0.4, 5.1, z0 - 0.5, 0.55, 6.05, z0 + 0.5] }, c, { k: 0.01 });
  s.add({ f: (x, y, z) => { const p = at(-0.01, 0.1, -0.46); const dx = x - p[0], dy = y - p[1], dz = z - p[2]; return Math.hypot(dx, dy, dz * 0.9) - 0.17 - 0.016 * Math.sin(Math.atan2(dy, dx) * 5 + dz * 26); }, box: [-0.4, 5.2, z0 - 0.75, 0.5, 6, z0 - 0.1] }, c, { k: 0.05 });
  for (const q of [-1, 1]) s.add(curveP([at(q * 0.27, 0.04, 0.04), at(q * 0.3, -0.14, 0.05), at(q * 0.25, -0.27, 0.02), at(q * 0.29, -0.36, 0.05)], [0.05, 0.045, 0.035, 0.02]), c, { k: 0.02 });
  return s;
}

// Weather settles where the sky does not reach: folds and undersides go warm and darker.
const weathered = (geo, z0 = RIM, tone = [0.9, 0.86, 0.76]) => tintVertices(geo, (x, y, z, out, i) => {
  const nn = geo.attributes.normal, up = nn.getY(i);
  const dx = x + 0.34 * clamp01((3.95 - y) / 3.95) ** 2, dz = z - z0, r = Math.hypot(dx, dz) || 1;
  const facing = (nn.getX(i) * dx + nn.getZ(i) * dz) / r; // 1 on the crown of a fold, less in its sides
  const k = 0.72 + 0.18 * up + (y < 3.9 ? 0.16 * facing : 0.14);
  for (let j = 0; j < 3; j++) out[j] = tone[j] * k;
});

const marbleSkin = (seed, color = 0xffffff) => standard({ vertexColors: true, color, map: marbleTexture(seed, { feet: 1 }), bumpMap: grainTexture(seed + 1, { feet: 0.5 }), bumpScale: 0.25, roughness: 0.42 });

// The standing figure and the portrait bust, for a plinth.
export function standingFigure({ height = 4.6, color = 0xf1ece0 } = {}) {
  const g = group(), k = height / 5.9;
  const parts = [polygonize(dancer(0.066, { z0: 0, pose: 'stand' }), { uvScale: 0.35 }), polygonize(dancerHead(0), { uvScale: 0.35 })];
  g.add(mesh(mergeParts([
    ...parts.map((q) => ({ geometry: weathered(q, 0).scale(k, k, k), keepColor: true, position: [0, 0.16, 0] })),
    { geometry: lathe([[0, 0], [1.02, 0], [1.02, 0.14], [0.96, 0.2], [0, 0.2]], 40), color: 0xdcd6c8 },
  ]), marbleSkin(34, new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.6))));
  return g;
}

export function portraitBust({ height = 3.2, color = 0xeee9dd } = {}) {
  const s = new Sculpt(0.034), c = 0xffffff, at = (x, y, z) => [x, y, z];
  s.add(ellipsoidP([0, -0.98, -0.05], [0.6, 0.44, 0.33]), c);
  s.add(curveP([[-0.56, -0.86, -0.06], [0, -0.7, -0.08], [0.56, -0.86, -0.06]], [0.2, 0.2, 0.2]), c, { k: 0.18 });
  for (const q of [-1, 1]) s.add(ellipsoidP([q * 0.22, -0.98, 0.17], [0.24, 0.17, 0.12]), c, { k: 0.12 });
  // A cloak over one shoulder and across.
  s.map((d, x, y, z) => {
    const line = y + 0.98 - x * 0.62 + (z < 0 ? 0.12 : 0), on = sstep(line, -0.13, -0.05) * (1 - sstep(line, 0.33, 0.42));
    const all = x > 0.18 ? sstep(x, 0.18, 0.3) : 0;
    const m = Math.max(on, all * (1 - sstep(y, -0.72, -0.62)));
    return d - m * (0.05 + 0.024 * Math.sin((y - x * 0.62) * 48 + 2 * Math.sin(x * 5)));
  });
  s.add(curveP([[0, -0.72, -0.09], [0, -0.3, -0.06]], [0.21, 0.185]), c, { k: 0.1 });
  s.sub({ f: (x, y) => y + 1.24 + 0.32 * x * x, box: [-2, -3, -2, 2, 0, 2] }, { k: 0.02 });
  carveFace(s, at, c);
  const curl = (x, y, z, k) => Math.cos(x * k + 2 * Math.sin(y * 9)) * Math.cos(y * k * 0.9 + z * 8) + 0.5 * Math.cos(z * k + x * 11);
  s.add({ f: (x, y, z) => {
    const shell = (Math.hypot(x / 0.31, (y - 0.08) / 0.33, (z + 0.05) / 0.335) - 1) * 0.29 - 0.026 * curl(x, y, z, 38) - 0.012;
    return Math.max(shell, z - (0.13 + Math.max(0, y - 0.12) * 0.75 - Math.max(0, -y) * 0.5));
  }, box: [-0.45, -0.45, -0.5, 0.45, 0.55, 0.45] }, c, { k: 0.02 });
  s.add({ f: (x, y, z) => { // a full beard, leaving the lips clear
    const b = (Math.hypot(x / 0.235, (y + 0.25) / 0.225, (z - 0.13) / 0.215) - 1) * 0.2 - 0.02 * curl(x, y * 0.8, z, 42);
    const lips = 0.075 - Math.hypot(x * 0.85, (y + 0.158) * 1.5, (z - 0.31) * 0.8);
    return Math.max(b, lips, y + 0.075 - Math.abs(x) * 0.42);
  }, box: [-0.4, -0.6, -0.2, 0.4, 0.1, 0.5] }, c, { k: 0.015 });
  s.add(segsP([[-0.1, -0.135, 0.268], [-0.03, -0.112, 0.306], [0.03, -0.112, 0.306], [0.1, -0.135, 0.268]], [0.02, 0.026, 0.026, 0.02]), c, { k: 0.015 });
  const geo = polygonize(s, { uvScale: 0.6 });
  tintVertices(geo, (x, y, z, out, i) => { const k = 0.8 + 0.2 * geo.attributes.normal.getY(i); out[0] = 0.92 * k; out[1] = 0.885 * k; out[2] = 0.79 * k; });
  const g = group(), S = height / 3.2;
  g.add(mesh(mergeParts([
    { geometry: geo.scale(1.42 * S, 1.42 * S, 1.42 * S), keepColor: true, position: [0, 2.58 * S, 0] },
    { geometry: lathe([[0, 0], [0.62, 0], [0.64, 0.1], [0.56, 0.2], [0.5, 0.24], [0.34, 0.4], [0.3, 0.6], [0.36, 0.74], [0.46, 0.8], [0.46, 0.9], [0.3, 1.0], [0, 1.0]].map(([r, y]) => [r * S, y * S]), 36), color: 0x8d8478 },
  ]), marbleSkin(36, new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.6))));
  return g;
}

export function danceSculpture({ detail = 0.1 } = {}) {
  const g = group();
  const one = polygonize(dancer(detail), { uvScale: 0.35 });
  const head = polygonize(dancerHead(), { uvScale: 0.35 });
  weathered(one); weathered(head);
  const parts = [];
  const lift = 4.05;
  for (let i = 0; i < 3; i++) for (const q of [one, head]) parts.push({ geometry: q.clone(), keepColor: true, position: [0, lift, 0], rotation: [0, (i / 3) * TAU, 0] });
  g.add(mesh(mergeParts(parts), marbleSkin(31)));
  // The drum: a moulded green marble base with a frieze of waves in gilt.
  const base = lathe([[0, 0], [5.1, 0], [5.1, 0.45], [4.95, 0.55], [4.7, 0.6], [4.55, 0.85], [4.3, 1.0], [4.16, 1.1], [4.16, 3.15], [4.24, 3.25], [4.5, 3.4], [4.6, 3.6], [4.6, 3.85], [4.4, 4.0], [3.9, 4.06], [0, 4.06]], 72);
  g.add(mesh(base, standard({ map: marbleTexture(33, { feet: 1 / 6 }), color: 0x4f8a78, roughness: 0.3 })));
  const gilt = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, pts = [];
    for (let k = 0; k <= 14; k++) { const t = k / 14, q = t * 4.6, r = 0.4 * (1 - t * 0.8); pts.push([Math.cos(q + 2.6) * r, Math.sin(q + 2.6) * r]); }
    gilt.push({ geometry: outward(tube(pts.map(([x, y]) => [Math.sin(a + x / 4.2) * 4.2, 2.15 + y, Math.cos(a + x / 4.2) * 4.2]), pts.map((_, k) => 0.075 - k * 0.0025), { sides: 7, steps: 16 })), color: 0xd8a845 });
  }
  for (const y of [1.32, 2.98]) gilt.push({ geometry: new THREE.TorusGeometry(4.17, 0.055, 8, 72), color: 0xd8a845, position: [0, y, 0], rotation: [Math.PI / 2, 0, 0] });
  g.add(mesh(mergeParts(gilt), standard({ vertexColors: true, roughness: 0.35, metalness: 0.45 })));
  return g;
}

// ---------------------------------------------------------------------------
// The great mobile
// ---------------------------------------------------------------------------

// Every arm is where it is because it BALANCES: a paddle's weight goes with its area, and each pivot is
// set at the balance point of the two things its arm carries. The arms turn at their own speeds.
const SHAPES = {
  leaf: (n = 26) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [Math.cos(a) * (1 + 0.25 * Math.cos(a)), Math.sin(a) * 0.5 * (1 + 0.3 * Math.cos(a - 0.5))]; }),
  moon: () => { const o = []; for (let i = 0; i <= 16; i++) { const a = -1.9 + (i / 16) * 3.8; o.push([Math.cos(a) * 0.95, Math.sin(a) * 0.95]); } for (let i = 16; i >= 0; i--) { const a = -1.62 + (i / 16) * 3.24; o.push([Math.cos(a) * 0.62 - 0.36, Math.sin(a) * 0.72]); } return o; },
  disc: () => Array.from({ length: 28 }, (_, i) => [Math.cos((i / 28) * TAU) * 0.8, Math.sin((i / 28) * TAU) * 0.8]),
  tri: () => { const o = []; for (let k = 0; k < 3; k++) for (let i = -2; i <= 2; i++) { const a = (k / 3) * TAU + i * 0.16; o.push([Math.cos(a) * 0.95, Math.sin(a) * 0.95]); } return o; },
  fish: () => Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU; const x = Math.cos(a); return [x * 1.15, Math.sin(a) * 0.48 * (1 - 0.35 * x) + (x < -0.75 ? Math.sign(Math.sin(a)) * 0.18 : 0)]; }),
};

function paddle(kind, size) {
  const s = new THREE.Shape(SHAPES[kind]().map(([x, y]) => new THREE.Vector2(x * size, y * size)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 1, curveSegments: 4 });
  geo.translate(0, 0, -0.025);
  // Bent a little along its length, so light slides across it as it turns.
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / size; p.setZ(i, p.getZ(i) + (x * x - 0.3) * 0.13 * size); }
  geo.computeVertexNormals();
  return { geo, weight: size * size };
}

const RED = 0xd8262c, YEL = 0xf6b81c, BLU = 0x1f5fbf, WHT = 0xf6f1e6, BLK = 0x23262b, TEA = 0x1c9c94, ORA = 0xf07a22;

export function greatMobile({ scale = 1, rod: rodLength = 6 } = {}) {
  const g = group();
  const inner = new THREE.Group();
  g.add(inner);
  const arms = [];
  const paint = standard({ vertexColors: true, roughness: 0.38 });
  const NARROW = 0.045;
  // node: { arm: [left, right], span, tilt } or { p: [kind, size, colour], drop }
  const build = (node, drop) => {
    if (node.p) { const { geo, weight } = paddle(node.p[0], node.p[1]); return { weight, parts: [{ geometry: tube([[0, 0, 0], [0, -drop, 0]], [NARROW * 0.7, NARROW * 0.7], { sides: 5, steps: 1 }), color: BLK }, { geometry: geo, color: node.p[2], position: [0, -drop - node.p[1] * 0.45, 0], rotation: [0, node.p[3] || 0, node.p[4] || 0] }] }; }
    const [A, B] = node.arm.map((n) => build(n, n.drop ?? 0.9));
    const total = A.weight + B.weight, span = node.span;
    const la = (B.weight / total) * span, lb = (A.weight / total) * span; // moments equal about the pivot
    const pivot = new THREE.Group();
    const bow = span * 0.09;
    const ya = -bow * (la / span) ** 1.2 * 1.6 + (node.tilt || 0), yb = -bow * (lb / span) ** 1.2 * 1.6 - (node.tilt || 0);
    const parts = [
      { geometry: tube([[0, 0, 0], [0, -drop, 0]], [NARROW * 0.8, NARROW * 0.8], { sides: 5, steps: 1 }), color: BLK },
      { geometry: tube([[-la, -drop + ya, 0], [-la * 0.5, -drop + ya * 0.3 + 0.05, 0], [0, -drop + 0.04, 0], [lb * 0.5, -drop + yb * 0.3 + 0.05, 0], [lb, -drop + yb, 0]], [NARROW, NARROW * 1.4, NARROW * 1.8, NARROW * 1.4, NARROW], { sides: 7, steps: 16 }), color: BLK },
      { geometry: new THREE.TorusGeometry(0.12, 0.035, 6, 12), color: BLK, position: [0, -drop + 0.1, 0] },
    ];
    for (const [c, x, y] of [[A, -la, ya], [B, lb, yb]]) {
      if (c.group) { c.group.position.set(x, -drop + y, 0); pivot.add(c.group); } else for (const q of c.parts) parts.push({ ...q, position: [(q.position?.[0] || 0) + x, (q.position?.[1] || 0) - drop + y, q.position?.[2] || 0] });
    }
    const m = mesh(mergeParts(parts), paint);
    pivot.add(m);
    arms.push({ pivot, w: node.w ?? 0.12, base: node.yaw || 0, ph: arms.length * 1.7 });
    return { weight: total * 1.05, group: pivot };
  };
  const tree = build({
    span: 17, yaw: 0.35, w: 0.1, arm: [
      { drop: 0.7, span: 9.5, yaw: 0.9, w: -0.17, arm: [
        { drop: 1.1, p: ['leaf', 2.1, RED, 0.3] },
        { drop: 1.0, span: 6.4, yaw: -0.8, w: 0.23, arm: [
          { drop: 0.9, p: ['disc', 1.7, YEL, 0.6] },
          { drop: 0.8, span: 4, yaw: 1.2, w: -0.3, arm: [{ drop: 0.7, p: ['tri', 1.05, WHT, 0.9] }, { drop: 0.9, p: ['leaf', 0.85, BLU, 0.5] }] },
        ] },
      ] },
      { drop: 1.2, span: 9, yaw: -0.6, w: 0.19, arm: [
        { drop: 0.9, p: ['moon', 2.1, BLU, 0.2, 0.4] },
        { drop: 1.1, span: 6, yaw: 1.4, w: -0.26, arm: [
          { drop: 1.0, p: ['fish', 1.4, ORA, 0.4] },
          { drop: 0.9, span: 3.8, yaw: 0.4, w: 0.34, arm: [{ drop: 0.6, p: ['disc', 1.05, TEA, 0.8] }, { drop: 0.8, p: ['leaf', 0.95, RED, 1.0] }] },
        ] },
      ] },
    ],
  }, 1.2);
  // The hanging rod, up to whatever it is hung from. The origin is the lowest point, like any other prop.
  inner.add(tree.group);
  tree.group.position.y = 9.6;
  const rod = mesh(mergeParts([
    { geometry: tube([[0, 9.6, 0], [0, 9.6 + rodLength, 0]], [0.06, 0.06], { sides: 8, steps: 1 }), color: BLK },
    { geometry: lathe([[0, 0], [0.24, 0.05], [0.3, 0.25], [0.12, 0.5], [0, 0.52]], 14), color: 0xc99a3c, position: [0, 9.4, 0] },
  ]), paint);
  inner.add(rod);
  g.scale.setScalar(1);
  inner.scale.setScalar(scale);
  let t = 0;
  const pose = () => { for (const a of arms) a.pivot.rotation.y = a.base + a.w * t + 0.22 * Math.sin(t * 0.31 + a.ph); };
  pose();
  g.userData.tick = { update: (dt) => { if (reducedMotion()) return; t = (t + dt) % 6000; pose(); } };
  return g;
}
