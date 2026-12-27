// The Park's masonry: gate, arch bridge, fountain, steps, paving, bear dens and the puddingstone itself.
import * as THREE from 'three';
import { mesh, standard, group, canvasTexture, signPanel, seededRandom, randomIn } from '../../PropKit.js';
import { mergeParts, smoothNoise3 } from '../LoftKit.js';
import { tube } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import {
  Batch, Faces, rubbleMaps, stoneMaps, sharedTexture, tileNoise, paintTexels, dressed, timber, archedWall, voussoirs, turned as lathe,
} from './ParkKit.js';
import { IRON_PAINT } from './Furniture.js';
import { leafyMass } from './Foliage.js';
import { Plants } from './Planting.js';

const GRANITE = 0xd3cab8, WARM = 0xc9b79c, IRON = 0x34433d, GILT = 0xc79a45;
const RUBBLE = () => ({ roughness: 0.96, ...rubbleMaps() });
const STONE = () => ({ roughness: 0.92, ...stoneMaps() });
const hue = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

/** A run of worn paving, laid in courses. The slabs go deep enough to stay down where the ground rolls. */
export function pathStones({ length = 14, width = 5, seed = 17 } = {}) {
  const rng = seededRandom(seed);
  const b = new Batch();
  const tones = [0xb9ab95, 0xa99c88, 0xc7baa3, 0x9d907e, 0xb59f86];
  let z = -length / 2;
  while (z < length / 2 - 0.2) {
    const d = Math.min(randomIn(rng, 1.4, 2.2), length / 2 - z);
    let x = -width / 2;
    while (x < width / 2 - 0.1) {
      let w = randomIn(rng, 1.3, 2.4);
      if (width / 2 - x - w < 0.9) w = width / 2 - x;
      b.add('stone', dressed(w - 0.07, 0.75, d - 0.07, { chamfer: 0.12, bevel: 0.035 }), hue(tones[Math.floor(rng() * tones.length)], randomIn(rng, 0.92, 1.08)), [x + w / 2, -0.55 + randomIn(rng, -0.02, 0.03), z + d / 2], [0, randomIn(rng, -0.012, 0.012), 0]);
      x += w;
    }
    z += d;
  }
  const g = group(...b.meshes({ stone: STONE() }));
  g.children[0].castShadow = false;
  return g;
}

/** A flight of granite treads between rubble cheek walls. */
export function stoneSteps({ steps = 9, width = 8, rise = 0.6, tread = 1.3 } = {}) {
  const b = new Batch();
  for (let i = 0; i < steps; i++) {
    b.add('stone', dressed(width + 0.1, rise + 0.02, tread + 0.26, { chamfer: 0.03, bevel: 0.05 }), hue(WARM, 0.92 + (i % 3) * 0.05), [0, rise * i, -tread * i]);
    b.add('rubble', new THREE.BoxGeometry(width, rise * i + 0.6, tread), 0xb8ac98, [0, (rise * i - 0.6) / 2, -tread * i - 0.1]);
  }
  const run = tread * (steps - 1), top = rise * steps;
  for (const s of [-1, 1]) {
    const f = new Faces(), x0 = s * (width / 2), x1 = s * (width / 2 + 0.8);
    const y = (z) => 1.1 + (-(z - tread * 0.5) / (run + tread)) * top;
    const z0 = tread * 0.5 + 0.3, z1 = -run - tread * 0.5;
    for (const [x, n] of [[x0, -s], [x1, s]]) f.quad([[x, -0.8, z0], [x, -0.8, z1], [x, y(z1), z1], [x, y(z0), z0]], [n, 0, 0], [[z0, -0.8], [z1, -0.8], [z1, y(z1)], [z0, y(z0)]]);
    for (const [z, n] of [[z0, 1], [z1, -1]]) f.quad([[x0, -0.8, z], [x1, -0.8, z], [x1, y(z), z], [x0, y(z), z]], [0, 0, n], [[0, -0.8], [0.8, -0.8], [0.8, y(z)], [0, y(z)]]);
    b.add('rubble', f.geometry(), 0xcfc3ae);
    b.add('stone', timber([s * (width / 2 + 0.4), y(z0) + 0.1, z0 + 0.1], [s * (width / 2 + 0.4), y(z1) + 0.1, z1 - 0.1], 1.1, 0.24, { round: 0.06 }), GRANITE);
    b.add('rubble', dressed(1.3, 2.3, 1.3), 0xcfc3ae, [s * (width / 2 + 0.4), -0.6, z0 + 0.4]);
    b.add('stone', lathe([[0, 1.6], [0.85, 1.6], [0.85, 1.8], [0.4, 1.95], [0.55, 2.2], [0.4, 2.55], [0, 2.65]], 14), GRANITE, [s * (width / 2 + 0.4), 0, z0 + 0.4]);
  }
  return group(...b.meshes({ stone: STONE(), rubble: RUBBLE() }));
}

/** The park gate: two rubble piers and an iron overthrow with the name in it. */
export function parkGate({ name = 'FRANKLIN PARK', opening = 16, pierHeight = 11 } = {}) {
  const b = new Batch();
  const H = pierHeight, px = (opening + 3.6) / 2;
  const tone = 0xd9cdb9;
  for (const s of [-1, 1]) {
    const x = s * px;
    b.add('rubble', dressed(4.3, 1.9, 4.3, { chamfer: 0.12 }), tone, [x, -0.6, 0]);
    b.add('stone', dressed(4.4, 0.32, 4.4, { bevel: 0.16 }), GRANITE, [x, 1.25, 0]);
    b.add('rubble', dressed(3.6, H - 1.5, 3.6, { chamfer: 0.12 }), tone, [x, 1.4, 0]);
    // Granite quoins, long and short.
    for (let i = 0; i < 6; i++) for (const cx of [-1, 1]) for (const cz of [-1, 1]) {
      const h = (H - 2.6) / 6, long = i % 2 === 0;
      b.add('stone', dressed(long ? 0.95 : 0.6, h - 0.05, long ? 0.6 : 0.95, { chamfer: 0.04, bevel: 0.04 }), hue(GRANITE, 0.94 + ((i + cx) % 3) * 0.04), [x + cx * (1.86 - (long ? 0.475 : 0.3)), 1.6 + i * h, cz * (1.86 - (long ? 0.3 : 0.475))]);
    }
    b.add('stone', dressed(3.9, 0.35, 3.9, { bevel: 0.05 }), GRANITE, [x, H - 0.95, 0]);
    b.add('stone', dressed(4.6, 0.42, 4.6, { bevel: 0.1 }), GRANITE, [x, H - 0.6, 0]);
    b.add('stone', dressed(3.7, 0.5, 3.7, { bevel: 0.4, chamfer: 0.2 }), hue(GRANITE, 0.96), [x, H - 0.18, 0]);
    b.add('stone', lathe([[0, H + 0.2], [0.9, H + 0.2], [0.9, H + 0.42], [0.5, H + 0.6], [0.44, H + 0.85], [0.8, H + 1.15], [1.12, H + 1.7], [1.2, H + 2.25], [1.08, H + 2.4], [1.24, H + 2.52], [1.2, H + 2.68], [0, H + 2.62]], 20), GRANITE, [x, 0, 0]);
    // Low wing walls, sweeping out and down.
    const wing = [];
    for (let i = 0; i < 6; i++) {
      const w = 1.5, wx = s * (px + 1.8 + w * (i + 0.5)), h = 3.6 - Math.sin((i / 5) * Math.PI / 2) * 1.3;
      wing.push(1);
      b.add('rubble', dressed(w + 0.02, h + 0.8, 1.3, { chamfer: 0.02, bevel: 0.01 }), tone, [wx, -0.8, 0]);
      b.add('stone', dressed(w - 0.02, 0.28, 1.6, { chamfer: 0.04, bevel: 0.07 }), GRANITE, [wx, h, 0]);
    }
    const ex = s * (px + 1.8 + 9.8);
    b.add('rubble', dressed(1.9, 4.2, 1.9), tone, [ex, -0.8, 0]);
    b.add('stone', dressed(2.3, 0.34, 2.3, { bevel: 0.1 }), GRANITE, [ex, 3.4, 0]);
    b.add('stone', new THREE.SphereGeometry(0.7, 16, 12), GRANITE, [ex, 4.25, 0]);
  }

  // Overthrow: two arched bars with scrolls between, springing from the piers.
  const half = opening / 2 + 0.05, foot = H - 1.9;
  const bow = (rise, inset) => (t) => { const a = Math.PI * t; return [-Math.cos(a) * (half - inset * 0), foot + Math.sin(a) * rise, 0]; };
  const hi = bow(6.4, 0), lo = bow(4.6, 0);
  const curve = (fn, n = 14) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  for (const z of [-0.22, 0.22]) for (const fn of [hi, lo]) b.add('iron', tube(curve(fn), 0.095, { sides: 6, steps: 36, round: 1 }).translate(0, 0, z), IRON);
  for (let i = 1; i < 16; i++) {
    const t = i / 16, p = lo(t), q = hi(t);
    if (Math.abs(p[0]) < 5.2 && i !== 8) continue;
    b.add('iron', tube([[p[0], p[1], 0], [q[0], q[1], 0]], 0.05, { sides: 5, steps: 1, round: 0, straight: true }), IRON);
  }
  const scroll = (cx, cy, r, dir, turn) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = turn + dir * t * 7.2; pts.push([cx + Math.cos(a) * r * (1 - t * 0.78), cy + Math.sin(a) * r * (1 - t * 0.78), 0]); } return tube(pts, [0.06, 0.055, 0.05, 0.045], { sides: 5, steps: 26, round: 1 }); };
  for (const s of [-1, 1]) {
    b.add('iron', scroll(s * 6.6, foot + 4.05, 0.62, s, Math.PI / 2 - s * 0.6), IRON);
    b.add('iron', scroll(s * 5.75, foot + 4.95, 0.55, -s, -Math.PI / 2 + s * 0.4), IRON);
    b.add('iron', scroll(s * 1.0, foot + 7.0, 0.52, -s, Math.PI / 2), GILT);
  }
  b.add('iron', lathe([[0, foot + 6.35], [0.2, foot + 6.35], [0.2, foot + 6.5], [0.1, foot + 6.7], [0.12, foot + 7.4], [0.36, foot + 7.7], [0.36, foot + 7.95], [0.1, foot + 8.25], [0.03, foot + 8.8], [0, foot + 8.8]], 12), GILT);

  // The leaves, standing open against the piers.
  for (const s of [-1, 1]) {
    const hinge = s * (opening / 2 - 0.12);
    const lean = -s * 0.2;
    const at = (d, y) => [hinge + Math.sin(lean) * d, y, 0.4 + Math.cos(lean) * d];
    const L = opening / 2 - 1.2;
    for (const y of [0.45, 1.5, 5.6]) b.add('iron', timber(at(0, y), at(L, y + (y > 5 ? 0.7 : 0)), 0.1, 0.16, { round: 0.02 }), IRON);
    for (const d of [0, L]) b.add('iron', timber(at(d, 0.2), at(d, d ? 6.7 : 6.1), 0.18, 0.18, { up: [0, 0, 1], round: 0.03 }), IRON);
    for (let i = 1; i < 13; i++) { const d = (i / 13) * L, y = 6.1 + (d / L) * 0.75; b.add('iron', new THREE.CylinderGeometry(0.036, 0.036, y - 0.45, 5), IRON, [at(d, 0)[0], (y + 0.45) / 2, at(d, 0)[2]]); b.add('iron', new THREE.ConeGeometry(0.085, 0.34, 5), GILT, [at(d, 0)[0], y + 0.15, at(d, 0)[2]]); }
  }

  const g = group(...b.meshes({ rubble: RUBBLE(), stone: STONE(), iron: IRON_PAINT() }));
  const rng = seededRandom(44), tops = [], blooms = [];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI * 2, q = i === 8 ? 0 : 0.85;
    tops.push({ at: [s * px + Math.cos(a) * q, H + 2.85 + (q ? 0 : 0.6) - (i % 2) * 0.12, Math.sin(a) * q], r: q ? 0.55 : 0.8 });
    blooms.push({ at: [s * px + Math.cos(a + 0.3) * q * 1.15, H + 3.15 + (q ? 0 : 0.75), Math.sin(a + 0.3) * q * 1.15], r: 0.3, color: [0xe8477a, 0xf7f0e6, 0xf0a03c][Math.floor(rng() * 3)] });
  }
  g.add(leafyMass(tops, { color: 0x4f7f3a, cards: 170, size: 0.8, seed: 3 }), leafyMass(blooms, { color: 0xffffff, kind: 'blossom', cards: 130, size: 0.6, seed: 4 }));
  const sign = canvasTexture(1024, 230, (ctx, w, h) => {
    ctx.fillStyle = '#173a2c'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d8ae55'; ctx.lineWidth = 8; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 2; ctx.strokeRect(27, 27, w - 54, h - 54);
    ctx.fillStyle = '#f3dfa6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let s = 132;
    for (; s > 30; s -= 4) { ctx.font = `bold ${s}px Georgia, "Times New Roman", serif`; if (ctx.measureText(name).width < w - 110) break; }
    ctx.fillText(name, w / 2, h / 2 + 6);
  });
  const plate = mesh(new THREE.BoxGeometry(9.4, 2.1, 0.2), standard({ color: 0x173a2c, roughness: 0.5 }), 0, foot + 5.2, 0);
  g.add(plate);
  for (const s of [1, -1]) {
    const face = signPanel(9.2, 2.05, sign.clone(), { emissive: '#ffffff', emissiveIntensity: 0.3 });
    face.material.side = THREE.FrontSide;
    face.position.set(0, foot + 5.2, s * 0.115);
    if (s < 0) face.rotation.y = Math.PI;
    g.add(face);
  }
  sign.dispose();
  return g;
}

/** A segmental stone bridge carrying one path over another: you walk UNDER this one, along z. */
// The grassed ramp that carries the road up to one end of the bridge. A height field, so the slope wraps
// round the end piers by itself; it is steep toward the arch so that it never closes the way under.
function roadBank(side, end, width, high, length) {
  const half = width / 2, along = [], across = [];
  for (let i = 0; i <= 26; i++) along.push(end - 4.6 + (i / 26) * (length + 4.6));
  for (const e of [-1, 1]) for (let i = 0; i <= 9; i++) across.push(e * (half + (i / 9) ** 1.2 * 10.5));
  across.push(-half + 1.2, -half + 1.21, 0, half - 1.21, half - 1.2); across.sort((a, b) => a - b);
  const p = [], c = [], idx = [], n = across.length;
  const grass = new THREE.Color(0x6f9c43), road = new THREE.Color(0xc9b48c), q = new THREE.Color();
  for (const x of along) for (const z of across) {
    const t = Math.min(1, Math.max(0, (x - end) / length)), top = high - (high + 2.4) * t * t * (3 - 2 * t);
    const y = Math.max(-2.6, top - Math.hypot(Math.max(0, end - x) * 2.5, Math.max(0, Math.abs(z) - half) * 1.2) + (Math.abs(z) > half ? (smoothNoise3(x * 0.4, 2, z * 0.4 + side * 9) - 0.5) * 0.5 : 0));
    p.push(side * x, y, z);
    q.copy(Math.abs(z) < half - 1.205 ? road : grass).multiplyScalar(0.9 + 0.2 * smoothNoise3(x * 0.7, 5, z * 0.7 + side * 9)); c.push(q.r, q.g, q.b);
  }
  for (let i = 0; i < along.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    const a = i * n + j, b = a + 1, d = a + n, e = d + 1;
    if (Math.max(p[a * 3 + 1], p[b * 3 + 1], p[d * 3 + 1], p[e * 3 + 1]) <= -2.59) continue;
    idx.push(...(side > 0 ? [a, b, e, a, e, d] : [a, e, b, a, d, e]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** `banks`: feet of grassed ramp carrying the road up to each end. */
export function stoneArchBridge({ span = 14, width = 7, banks = 0 } = {}) {
  const b = new Batch();
  const r = span / 2, spring = 1.4, crown = spring + r, end = r + 4.25;
  const road = (x) => crown + 1.5 - 0.7 * (x / end) ** 2, wall = (x) => road(x) + 2.3;
  const T = 1.25, zf = width / 2 - T / 2 + 0.25;
  for (const s of [-1, 1]) {
    const face = archedWall({ from: -end, to: end, top: wall, openings: [{ x: 0, r, spring }], thick: T, arc: 22 });
    face.translate(0, 0, s * zf);
    b.add('rubble', face, 0xd9cdb9);
    for (const v of voussoirs({ r, spring, depth: 1.25, thick: 0.34, count: 21, key: 1.45, jambs: 3 })) { v.translate(0, 0, s * (width / 2 + 0.3)); b.add('stone', v, hue(GRANITE, 0.93 + Math.abs(Math.sin(b.lists.get('stone')?.length ?? 1)) * 0.12)); }
    // String course and coping follow the hump of the road.
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = -end - 0.1 + (i / n) * (end * 2 + 0.2), c = -end - 0.1 + ((i + 1) / n) * (end * 2 + 0.2);
      b.add('stone', timber([a + 0.012, wall(a) + 0.14, s * zf], [c - 0.012, wall(c) + 0.14, s * zf], T + 0.42, 0.34, { round: 0.07 }), hue(GRANITE, 0.95 + (i % 3) * 0.04));
      b.add('stone', timber([a, road(a) - 0.2, s * (width / 2 + 0.24)], [c, road(c) - 0.2, s * (width / 2 + 0.24)], 0.34, 0.3, { round: 0.04 }), GRANITE);
    }
    for (const e of [-1, 1]) {
      b.add('rubble', dressed(1.9, wall(end) + 2.1, 1.9), 0xd2c5b0, [e * (end + 0.5), -1.5, s * zf]);
      b.add('stone', dressed(2.3, 0.42, 2.3, { bevel: 0.12 }), GRANITE, [e * (end + 0.5), wall(end) + 0.6, s * zf]);
      b.add('stone', dressed(1.6, 0.4, 1.6, { bevel: 0.36 }), GRANITE, [e * (end + 0.5), wall(end) + 1.0, s * zf]);
    }
  }
  // The barrel, the deck over it, and the abutments between the faces.
  const f = new Faces(), z = width / 2 - T + 0.3, arc = 22;
  for (let i = 0; i < arc; i++) {
    const p = (k) => { const a = (k / arc) * Math.PI; return { x: -Math.cos(a) * r, y: spring + Math.sin(a) * r, n: [Math.cos(a), -Math.sin(a), 0], u: a * r }; };
    const A = p(i), B = p(i + 1);
    f.quad([[A.x, A.y, -z], [A.x, A.y, z], [B.x, B.y, z], [B.x, B.y, -z]], [A.n, A.n, B.n, B.n], [[-z, A.u], [z, A.u], [z, B.u], [-z, B.u]]);
  }
  for (const s of [-1, 1]) {
    f.quad([[s * r, -1.5, -z], [s * r, -1.5, z], [s * r, spring, z], [s * r, spring, -z]], [-s, 0, 0], [[-z, -1.5], [z, -1.5], [z, spring], [-z, spring]]);
    f.quad([[s * end, -1.5, -z], [s * end, -1.5, z], [s * end, road(end), z], [s * end, road(end), -z]], [s, 0, 0], [[-z, -1.5], [z, -1.5], [z, road(end)], [-z, road(end)]]);
  }
  b.add('rubble', f.geometry(), 0xbcb09c);
  const deck = new Faces();
  for (let i = 0; i < 14; i++) { const a = -end + (i / 14) * end * 2, c = -end + ((i + 1) / 14) * end * 2; deck.quad([[a, road(a), -z], [a, road(a), z], [c, road(c), z], [c, road(c), -z]], [0, 1, 0], [[a, -z], [a, z], [c, z], [c, -z]]); }
  b.add('stone', deck.geometry(), 0xb7a684);
  const g = group(...b.meshes({ rubble: RUBBLE(), stone: STONE() }));
  if (banks) {
    const tufts = new Plants(), pick = seededRandom(span + 41);
    for (const s of [-1, 1]) {
      const bank = roadBank(s, end, width, road(end) - 0.05, banks), at = bank.attributes.position;
      g.add(mesh(bank, standard({ vertexColors: true, roughness: 1 })));
      for (let i = 0; i < at.count; i++) if (pick() < 0.13 && Math.abs(at.getZ(i)) > width / 2 + 0.3 && at.getY(i) > -0.6) tufts.tuft(4, at.getX(i), at.getY(i) - 0.15, at.getZ(i), randomIn(pick, 0.7, 1.3), randomIn(pick, 0.6, 1.2), hue(0xa8cc5c, randomIn(pick, 0.75, 1)), pick, 2);
    }
    g.add(tufts.mesh({ cast: false }));
  }
  // Ivy on the haunches, both sides.
  const rng = seededRandom(span * 7 + 3);
  const ivy = [];
  for (const s of [-1, 1]) for (const e of [-1, 1]) for (let i = 0; i < 17; i++) {
    const h = Math.pow(rng(), 1.25) * 9.6, x = e * (end - 0.4 - rng() * (1.4 + (9.6 - h) * 0.22));
    ivy.push({ at: [x, h + 0.3, s * (width / 2 + 0.22)], r: randomIn(rng, 0.5, 0.95), color: rng() < 0.3 ? 0x5f8a3c : 0x3f6d33 });
  }
  g.add(leafyMass(ivy, { color: 0x3f6d33, cards: 620, size: 0.95, seed: 9, core: 0.55 }));
  return g;
}

// ---------------------------------------------------------------------------
// Water
// ---------------------------------------------------------------------------

/** Water seen from above: soft crossing ripples with sky in them. Opaque, and drifting a little. */
export function waterMaterial({ color = 0x9fd3dc, repeat = [1, 1], roughness = 0.12 } = {}) {
  const field = () => { const a = tileNoise(71, 8), b = tileNoise(72, 16), c = tileNoise(73, 32); return (u, v) => { const w = (a(u * 8, v * 8) - 0.5) * 1.6; const r1 = Math.abs(Math.sin((u * 5 + v * 3 + w * 0.7) * Math.PI * 2)), r2 = Math.abs(Math.sin((u * 3 - v * 6 + w * 0.9) * Math.PI * 2)); return Math.min(r1, r2) * 0.62 + b(u * 16, v * 16) * 0.26 + c(u * 32, v * 32) * 0.12; }; };
  return standard({
    color, roughness, metalness: 0.1, emissive: color, emissiveIntensity: 0.12,
    map: sharedTexture('park-water', 256, 256, (ctx, w, h) => { const f = field(); paintTexels(ctx, w, h, (u, v) => { const q = f(u, v), hi = Math.pow(1 - Math.min(1, q * 1.9), 3); return [122 + q * 52 + hi * 66, 156 + q * 44 + hi * 54, 168 + q * 42 + hi * 48]; }); }, { repeat }),
    bumpMap: sharedTexture('park-water-bump', 256, 256, (ctx, w, h) => { const f = field(); paintTexels(ctx, w, h, (u, v) => { const k = f(u, v) * 255; return [k, k, k]; }); }, { data: true, repeat }),
    bumpScale: 1.4,
  });
}

/** A disc of water with its UVs in feet over `tile`. */
export function waterDisc(radius, tile, segments = 40, shape = null) {
  const g = new THREE.CircleGeometry(1, segments);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = i === 0 ? 0 : Math.atan2(p.getY(i), p.getX(i));
    const r = i === 0 ? 0 : shape ? shape(a) : radius;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    p.setXYZ(i, x, 0, z);
    uv.setXY(i, x / tile, z / tile);
  }
  g.computeVertexNormals();
  const out = outwardUp(g);
  return out;
}
function outwardUp(g) {
  if (g.attributes.normal.getY(0) < 0) { const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.computeVertexNormals(); }
  return g;
}

// A bowl's thin curtain: strings of water that break up as they fall.
function curtainTexture(alpha) {
  return sharedTexture(`park-curtain${alpha ? '-a' : ''}`, 512, 256, (ctx, w, h) => {
    const rng = seededRandom(83);
    ctx.fillStyle = alpha ? '#000' : '#dff2f7'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 230; i++) {
      const x = rng() * w, y = rng() * h, len = randomIn(rng, 24, 120), ww = randomIn(rng, 1.5, 5.5);
      for (const dy of [0, -h]) {
        const g = ctx.createLinearGradient(0, y + dy, 0, y + dy + len);
        const v = Math.floor(randomIn(rng, 130, 255));
        g.addColorStop(0, alpha ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,0)'); g.addColorStop(0.5, alpha ? `rgba(${v},${v},${v},.95)` : 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(x, y + dy, ww, len);
      }
    }
  }, { data: alpha });
}

function curtain(r0, y0, r1, y1, seg = 48, rows = 7) {
  const p = [], uv = [], n = [], idx = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, r = r0 + (r1 - r0) * Math.sqrt(t), y = y0 + (y1 - y0) * t;
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2; p.push(Math.cos(a) * r, y, Math.sin(a) * r); n.push(Math.cos(a), 0.4, Math.sin(a)); uv.push((j / seg) * Math.round(r0 * 1.6), 1 - t * (y0 - y1) * 0.32); }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 2, d = a + seg + 1; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/** A two-tiered stone fountain, running. */
export function stoneFountain({ radius = 7 } = {}) {
  const b = new Batch(), R = radius, k = R / 7;
  const L = (pts, seg, color = GRANITE) => b.add('stone', lathe(pts.map(([r, y]) => [r * k, y * k]), seg), color);
  L([[0, -0.6], [7.45, -0.6], [7.45, 0.12], [7.2, 0.3], [6.95, 0.4], [6.9, 1.2], [7.02, 1.42], [7.35, 1.55], [7.42, 1.8], [7.3, 1.98], [6.35, 1.98], [6.25, 1.86], [6.25, 0.5], [0, 0.5]], 48);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b.add('stone', dressed(0.62 * k, 1.12 * k, 0.24 * k, { chamfer: 0.04, bevel: 0.05 }), hue(GRANITE, 0.9), [Math.sin(a) * 6.98 * k, 0.34 * k, Math.cos(a) * 6.98 * k], [0, a, 0]); }
  L([[0, 0.4], [2.3, 0.4], [2.3, 0.9], [1.9, 1.1], [1.5, 1.35], [1.05, 1.9], [0.86, 2.7], [0.92, 3.3], [1.25, 3.65], [1.9, 3.95], [2.9, 4.25], [3.5, 4.6], [3.72, 4.95], [3.62, 5.06], [3.35, 4.9], [2.6, 4.6], [0.7, 4.42], [0.62, 4.8], [0.78, 5.05], [0.55, 5.35], [0.46, 6.0], [0.52, 6.45], [0.85, 6.7], [1.5, 6.95], [1.86, 7.25], [1.9, 7.42], [1.78, 7.46], [1.4, 7.22], [0.4, 7.08], [0.32, 7.5], [0.5, 7.78], [0.52, 8.1], [0.3, 8.5], [0.18, 8.95], [0, 9.0]], 36);
  // Gadroons under each bowl, and acanthus-ish brackets on the stem.
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; b.add('stone', new THREE.SphereGeometry(0.3 * k, 6, 5), hue(GRANITE, 1.02), [Math.sin(a) * 2.95 * k, 4.24 * k, Math.cos(a) * 2.95 * k], [0.9, a, 0], { scale: [0.8, 0.5, 1.7] }); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; b.add('stone', new THREE.SphereGeometry(0.2 * k, 6, 4), hue(GRANITE, 1.02), [Math.sin(a) * 1.5 * k, 6.94 * k, Math.cos(a) * 1.5 * k], [0.9, a, 0], { scale: [0.8, 0.5, 1.6] }); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4, s = Math.sin(a), c = Math.cos(a); b.add('stone', tube([[2.0, 1.05], [1.75, 1.7], [1.2, 2.3], [1.15, 3.0], [1.7, 3.5]].map(([r, y]) => [s * r * k, y * k, c * r * k]), [0.32 * k, 0.24 * k, 0.2 * k, 0.17 * k, 0.12 * k], { sides: 7, steps: 12 }), hue(GRANITE, 0.96)); }
  const g = group(...b.meshes({ stone: STONE() }));

  const pool = [waterDisc(6.3 * k, 5, 44), waterDisc(3.4 * k, 5, 28), waterDisc(1.76 * k, 5, 18)];
  const water = mesh(mergeParts([{ geometry: pool[0], position: [0, 1.62 * k, 0] }, { geometry: pool[1], position: [0, 4.94 * k, 0] }, { geometry: pool[2], position: [0, 7.4 * k, 0] }]), waterMaterial({ color: 0xa6dbe6 }));
  water.castShadow = false;
  g.add(water);

  const fall = mesh(mergeParts([{ geometry: curtain(3.7 * k, 4.98 * k, 4.35 * k, 1.6 * k) }, { geometry: curtain(1.88 * k, 7.42 * k, 2.35 * k, 4.95 * k, 30) }]), standard({
    color: 0xe8f7fb, emissive: 0xbfe3ee, emissiveIntensity: 0.35, roughness: 0.2, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.9,
    map: curtainTexture(false), alphaMap: curtainTexture(true),
  }));
  fall.castShadow = false; fall.receiveShadow = false;
  g.add(fall);

  // Droplets: a plume off the top and jets from the rim, each a bead on its own arc.
  const rng = seededRandom(19), DROPS = 150, bead = new THREE.OctahedronGeometry(1, 0), bp = bead.attributes.position;
  const V = bp.count, pos = new Float32Array(DROPS * V * 3), nor = new Float32Array(DROPS * V * 3), drops = [];
  for (let i = 0; i < DROPS; i++) {
    const plume = i < 54, jet = (i % 12) / 12 * Math.PI * 2;
    const a = plume ? rng() * Math.PI * 2 : jet, out = plume ? randomIn(rng, 0.35, 0.95) : -randomIn(rng, 2.45, 2.62);
    drops.push({ x: plume ? 0 : Math.sin(jet) * 5.9, y: plume ? 8.95 : 1.8, z: plume ? 0 : Math.cos(jet) * 5.9, vx: Math.sin(a) * out, vz: Math.cos(a) * out, vy: plume ? randomIn(rng, 5.6, 8.2) : 11.2, life: plume ? 1.05 : 1.0, phase: rng(), r: randomIn(rng, 0.045, 0.085) });
    for (let v = 0; v < V; v++) { const o = (i * V + v) * 3; nor[o] = bp.getX(v); nor[o + 1] = bp.getY(v); nor[o + 2] = bp.getZ(v); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6 * k, 0), 9 * k);
  const spray = mesh(geo, standard({ color: 0xf4fbfd, emissive: 0xcfe9f2, emissiveIntensity: 0.4, roughness: 0.25 }));
  spray.castShadow = false;
  g.add(spray);
  const place = (time) => {
    for (let i = 0; i < DROPS; i++) {
      const d = drops[i], t = ((time / d.life + d.phase) % 1) * d.life;
      const x = (d.x + d.vx * t) * k, y = (d.y + d.vy * t - 11 * t * t) * k, z = (d.z + d.vz * t) * k, r = d.r * k * (1 + t * 0.4);
      for (let v = 0; v < V; v++) { const o = (i * V + v) * 3; pos[o] = x + bp.getX(v) * r; pos[o + 1] = y + bp.getY(v) * r * 1.25; pos[o + 2] = z + bp.getZ(v) * r; }
    }
    geo.attributes.position.needsUpdate = true;
  };
  place(0.4);
  let time = 0.4;
  const slide = [water.material.map, water.material.bumpMap], drop = [fall.material.map, fall.material.alphaMap];
  g.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    time += dt;
    place(time);
    for (const t of slide) { t.offset.x = (time * 0.03) % 1; t.offset.y = (time * 0.021) % 1; }
    for (const t of drop) t.offset.y = (time * 0.85) % 1;
  } };
  return g;
}

/** Ring paving round a centrepiece: `radius` to the edge, open inside `inner`. */
export function parkPlaza({ radius = 14, inner = 7, seed = 6 } = {}) {
  const rng = seededRandom(seed), f = [], rows = Math.max(1, Math.round((radius - inner) / 1.75)), d = (radius - inner) / rows;
  for (let r = 0; r < rows; r++) {
    const r0 = inner + r * d + 0.03, r1 = inner + (r + 1) * d - 0.03, n = Math.round(((r0 + r1) * Math.PI) / (r % 2 ? 2.4 : 1.9)), band = r === rows - 1 || r === 0;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + 0.03 / r1, a1 = ((i + 1) / n) * Math.PI * 2 - 0.03 / r1, y = 0.2 + randomIn(rng, -0.015, 0.02), g = new Faces();
      const P = (q, a, h) => [Math.cos(a) * q, h, Math.sin(a) * q], U = (q, a) => [Math.cos(a) * q, Math.sin(a) * q], m = (a0 + a1) / 2;
      const steps = 2;
      for (let k = 0; k < steps; k++) {
        const s0 = a0 + ((a1 - a0) * k) / steps, s1 = a0 + ((a1 - a0) * (k + 1)) / steps;
        g.quad([P(r0, s0, y), P(r0, s1, y), P(r1, s1, y), P(r1, s0, y)], [0, 1, 0], [U(r0, s0), U(r0, s1), U(r1, s1), U(r1, s0)]);
        g.quad([P(r1, s0, y), P(r1, s1, y), P(r1, s1, r === rows - 1 ? -1.4 : y - 0.12), P(r1, s0, r === rows - 1 ? -1.4 : y - 0.12)], [Math.cos(m), 0, Math.sin(m)], [[s0 * r1, y], [s1 * r1, y], [s1 * r1, -0.5], [s0 * r1, -0.5]]);
      }
      f.push({ geometry: g.geometry(), color: hue(band ? 0xa8927a : [0xcbbda3, 0xbbab92, 0xd4c7af][Math.floor(rng() * 3)], randomIn(rng, 0.92, 1.06)) });
    }
  }
  const bed = new THREE.RingGeometry(inner, radius - 0.05, 48, 1); bed.rotateX(-Math.PI / 2);
  f.push({ geometry: bed, color: 0x7d705f, position: [0, 0.09, 0] });
  const m = mesh(mergeParts(f), standard({ vertexColors: true, ...STONE() }));
  m.castShadow = false;
  return group(m);
}
