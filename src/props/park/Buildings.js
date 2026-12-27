// The Park's buildings: bandstand, overlook shelter, nature centre and the bear dens.
import * as THREE from 'three';
import { mesh, standard, group, canvasTexture, signPanel, seededRandom, randomIn } from '../../PropKit.js';
import { extrudeOutline } from '../LoftKit.js';
import { tube, outward } from '../../models/ModelKit.js';
import {
  Batch, Faces, rubbleMaps, stoneMaps, woodMaps, shingleMaps, dressed, timber, board, archedWall, voussoirs, turned,
} from './ParkKit.js';
import { IRON_PAINT } from './Furniture.js';
import { leafyMass } from './Foliage.js';

const GRANITE = 0xd3cab8, RUBBLE_TONE = 0xd9cdb9, IRON = 0x34433d, GILT = 0xc79a45;
const RUBBLE = () => ({ roughness: 0.96, ...rubbleMaps() });
const STONE = () => ({ roughness: 0.92, ...stoneMaps() });
const WOOD = () => ({ roughness: 0.75, ...woodMaps() });
const SHINGLE = () => ({ roughness: 0.93, ...shingleMaps() });
const PAINT = () => ({ roughness: 0.6 });
const hue = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const TAU = Math.PI * 2;

// One flat roof plane with thickness: eave a-b, ridge d-c, UVs in feet up the slope.
function slope(f, a, b, c, d) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c), D = new THREE.Vector3(...d);
  const along = B.clone().sub(A).normalize();
  const n = new THREE.Vector3().crossVectors(along, D.clone().sub(A)).normalize();
  if (n.y < 0) n.negate();
  const up = new THREE.Vector3().crossVectors(n, along).normalize();
  const uv = (p) => { const q = p.clone().sub(A); return [q.dot(along), Math.abs(q.dot(up))]; };
  f.quad([a, b, c, d], n.toArray(), [uv(A), uv(B), uv(C), uv(D)]);
}

/** A Victorian bandstand: eight posts, fretwork, a bell roof and strings of bunting. The way up is on the bay at +x+z. */
export function bandstand({ radius = 9, postHeight = 9 } = {}) {
  const b = new Batch();
  const R = radius, deck = 1.6, n = 8, entry = 1;
  const white = 0xf6f0e2, trim = 0x2f6b5c, red = 0xb9403a;
  const at = (r, i, y) => { const a = (i / n) * TAU + Math.PI / n; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  const top = deck + postHeight;
  const ring = (r) => Array.from({ length: n }, (_, i) => { const p = at(r, i, 0); return [p[0], -p[2]]; });
  const slab = (r, y, h, name, color) => { const g = outward(extrudeOutline(ring(r), h)); g.rotateX(-Math.PI / 2); b.add(name, g, color, [0, y + h / 2, 0]); };
  slab(R + 0.5, -1.4, deck + 1.05, 'rubble', RUBBLE_TONE);
  slab(R + 0.95, deck - 0.38, 0.22, 'stone', GRANITE);
  slab(R + 0.72, deck - 0.18, 0.18, 'stone', hue(GRANITE, 1.03));
  // Deck boards, clipped to the octagon.
  const apothem = (R + 0.5) * Math.cos(Math.PI / n);
  const rng = seededRandom(9);
  for (let i = 0; i < 24; i++) {
    const w = (apothem * 2) / 24, z = -apothem + (i + 0.5) * w, side = (R + 0.5) * Math.sin(Math.PI / n);
    const half = Math.abs(z) <= side ? apothem : apothem - (Math.abs(z) + w * 0.4 - side);
    b.add('wood', board(half * 2, w - 0.03, 0.12, 'x', 0.02), hue(0xc79a68, randomIn(rng, 0.88, 1.15)), [0, deck + 0.02, z]);
  }
  // Steps up to the entry bay.
  const mid = (entry / n) * TAU + TAU / n, ux = Math.cos(mid), uz = Math.sin(mid), yaw = Math.PI / 2 - mid;
  const bay = 2 * R * Math.sin(Math.PI / n), edge = R * Math.cos(Math.PI / n);
  for (let i = 0; i < 3; i++) b.add('stone', dressed(bay * 0.8, deck * (1 - i / 3) - 0.18 + 0.6, 1.1, { bevel: 0.05 }), hue(GRANITE, 0.95), [ux * (edge + 1.1 + i * 1.02), -0.6, uz * (edge + 1.1 + i * 1.02)], [0, yaw, 0]);
  for (const s of [-1, 1]) { const ox = ux * (edge + 2.1) - uz * s * bay * 0.46, oz = uz * (edge + 2.1) + ux * s * bay * 0.46; b.add('rubble', dressed(0.9, 2.5, 3.2), RUBBLE_TONE, [ox, -0.7, oz], [0, yaw, 0]); b.add('stone', dressed(1.2, 0.25, 3.5, { bevel: 0.08 }), GRANITE, [ox, 1.78, oz], [0, yaw, 0]); }

  for (let i = 0; i < n; i++) {
    const p = at(R, i, 0), q = at(R, i + 1, 0);
    // Turned posts with a painted collar and capital.
    b.add('paint', turned([[0, deck], [0.42, deck], [0.42, deck + 0.35], [0.3, deck + 0.5], [0.24, deck + 0.9], [0.27, deck + 2.7], [0.36, deck + 2.85], [0.36, deck + 3.0], [0.22, deck + 3.15], [0.17, top - 1.5], [0.27, top - 1.36], [0.27, top - 1.24], [0.18, top - 1.12], [0.34, top - 0.72], [0.4, top - 0.62], [0.4, top - 0.4], [0, top - 0.4]], 14), white, [p[0], 0, p[2]]);
    b.add('paint', new THREE.CylinderGeometry(0.375, 0.375, 0.1, 14), red, [p[0], deck + 2.93, p[2]]);
    const lerp = (t, y, r = 1) => [(p[0] + (q[0] - p[0]) * t) * r, y, (p[2] + (q[2] - p[2]) * t) * r];
    b.add('paint', timber(lerp(0, top - 0.3), lerp(1, top - 0.3), 0.4, 0.55, { over: 0.1 }), white);
    b.add('paint', timber(lerp(0.03, top - 1.42), lerp(0.97, top - 1.42), 0.14, 0.12), trim);
    // A spindle frieze, then a fretted arch in each corner.
    for (let k = 1; k < 13; k++) { const c = lerp(k / 13, 0); b.add('paint', new THREE.CylinderGeometry(0.045, 0.045, 0.86, 5), k % 2 ? white : trim, [c[0], top - 1.0, c[2]]); }
    for (const e of [0, 1]) {
      const g = (t) => (e ? 1 - t : t);
      const arc = Array.from({ length: 6 }, (_, k) => { const a = (k / 5) * (Math.PI / 2); return lerp(g(0.03 + 0.26 * (1 - Math.cos(a))), top - 3.5 + 2.05 * Math.sin(a)); });
      b.add('paint', tube(arc, 0.07, { sides: 5, steps: 8, round: 1 }), trim);
      b.add('paint', tube([lerp(g(0.05), top - 1.5), lerp(g(0.14), top - 1.95), lerp(g(0.08), top - 2.35), lerp(g(0.05), top - 2.0)], 0.05, { sides: 5, steps: 8, round: 1 }), red);
    }
    if (i !== entry) {
      for (const [y, h] of [[deck + 2.72, 0.2], [deck + 0.5, 0.14]]) b.add('paint', timber(lerp(0.03, y), lerp(0.97, y), y > deck + 1 ? 0.3 : 0.16, h), y > deck + 1 ? trim : white);
      for (let k = 1; k < 12; k++) { const c = lerp(k / 12, 0); b.add('paint', turned([[0, 0], [0.05, 0], [0.05, 0.3], [0.1, 0.8], [0.045, 1.2], [0.08, 1.7], [0.05, 2.1], [0, 2.1]], 7), white, [c[0], deck + 0.55, c[2]]); }
    }
  }

  // Bell roof: eight curved gores, a cupola and a weathervane.
  const prof = [[R + 1.7, top - 0.25], [R + 0.5, top + 0.42], [R * 0.76, top + 1.55], [R * 0.52, top + 2.95], [R * 0.33, top + 4.1], [1.55, top + 4.85]];
  const gores = new Faces(), ceiling = new Faces();
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU + Math.PI / n, a1 = a0 + TAU / n, m = (a0 + a1) / 2;
    let run = 0;
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], len = Math.hypot(r1 - r0, y1 - y0);
      const slopeN = (j) => { const u = prof[Math.max(0, j - 1)], v = prof[Math.min(prof.length - 1, j + 1)]; const dr = u[0] - v[0], dy = v[1] - u[1], l = Math.hypot(dr, dy); return [Math.cos(m) * (dy / l), dr / l, Math.sin(m) * (dy / l)]; };
      const N0 = slopeN(k), N1 = slopeN(k + 1), h0 = r0 * Math.sin(TAU / n / 2), h1 = r1 * Math.sin(TAU / n / 2);
      gores.quad([[Math.cos(a0) * r0, y0, Math.sin(a0) * r0], [Math.cos(a1) * r0, y0, Math.sin(a1) * r0], [Math.cos(a1) * r1, y1, Math.sin(a1) * r1], [Math.cos(a0) * r1, y1, Math.sin(a0) * r1]], [N0, N0, N1, N1], [[-h0, run], [h0, run], [h1, run + len], [-h1, run + len]]);
      run += len;
    }
    // Ceiling: pale boards, so a child on the stage looks up at something bright.
    ceiling.quad([[Math.cos(a0) * (R + 1.65), top - 0.32, Math.sin(a0) * (R + 1.65)], [Math.cos(a1) * (R + 1.65), top - 0.32, Math.sin(a1) * (R + 1.65)], [0, top + 1.0, 0], [0, top + 1.0, 0]], [0, -1, 0], [[0, 0], [7, 0], [3.5, 9], [3.5, 9]]);
    b.add('paint', timber([Math.cos(a0) * (R + 1.75), top - 0.24, Math.sin(a0) * (R + 1.75)], [Math.cos(a1) * (R + 1.75), top - 0.24, Math.sin(a1) * (R + 1.75)], 0.2, 0.42, { over: 0.06 }), trim);
    b.add('paint', tube(prof.map(([r, y]) => [Math.cos(a0) * r, y + 0.06, Math.sin(a0) * r]), 0.12, { sides: 5, steps: 14, round: 1 }), trim);
    // Scalloped valance.
    for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9, a = [Math.cos(a0) * (R + 1.75), Math.sin(a0) * (R + 1.75)], c = [Math.cos(a1) * (R + 1.75), Math.sin(a1) * (R + 1.75)]; const g = new THREE.CylinderGeometry(0.4, 0.4, 0.07, 10, 1, false, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); b.add('paint', g, k % 2 ? white : red, [a[0] + (c[0] - a[0]) * t, top - 0.4, a[1] + (c[1] - a[1]) * t], [0, Math.PI / 2 - m, 0]); }
  }
  b.add('shingle', gores.geometry(), 0x6d8f84);
  b.add('ceiling', ceiling.geometry(), 0xffffff);
  const c0 = top + 4.7;
  b.add('paint', turned([[0, c0], [1.75, c0], [1.75, c0 + 0.3], [1.3, c0 + 0.4], [1.3, c0 + 1.6], [1.7, c0 + 1.75], [1.75, c0 + 1.95], [1.2, c0 + 2.3], [0.6, c0 + 2.95], [0.2, c0 + 3.7], [0, c0 + 3.7]], 8), trim);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + Math.PI / 8 + Math.PI / 8; b.add('paint', new THREE.BoxGeometry(0.62, 0.9, 0.08), white, [Math.cos(a) * 1.24, c0 + 1.0, Math.sin(a) * 1.24], [0, Math.PI / 2 - a, 0]); }
  b.add('iron', turned([[0, c0 + 3.6], [0.16, c0 + 3.6], [0.3, c0 + 3.95], [0.14, c0 + 4.25], [0.05, c0 + 4.4], [0.04, c0 + 5.9], [0, c0 + 5.9]], 10), GILT);
  b.add('iron', new THREE.BoxGeometry(1.7, 0.08, 0.06), GILT, [0, c0 + 5.2, 0]);
  b.add('iron', new THREE.ConeGeometry(0.2, 0.5, 4), GILT, [1.0, c0 + 5.2, 0], [0, 0, -Math.PI / 2]);
  b.add('iron', new THREE.BoxGeometry(0.5, 0.5, 0.04), GILT, [-0.75, c0 + 5.2, 0]);

  // Bunting from post to post, and one long string across the front.
  const flags = [0xe34b4b, 0xf5c542, 0x3f8fd2, 0x4fae62, 0xf6f0e2, 0xe07cb0];
  const bunt = (p, q, sag, count) => {
    const cord = Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]; });
    b.add('paint', tube(cord, 0.025, { sides: 4, steps: 12, round: 0 }), white);
    const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx);
    for (let k = 0; k < count; k++) { const t = (k + 0.5) / count; const g = outward(extrudeOutline([[-0.3, 0], [0, -0.75], [0.3, 0]], 0.03)); b.add('paint', g, flags[k % flags.length], [p[0] + dx * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + dz * t], [randomIn(rng, -0.2, 0.2), ry, -(q[1] - p[1]) / l * 0]); }
  };
  for (let i = 0; i < n; i++) bunt(at(R + 0.42, i, top - 1.55), at(R + 0.42, i + 1, top - 1.55), 0.7, 9);
  return group(...b.meshes({ ceiling: { ...WOOD(), color: 0xc4e3ea, emissive: 0x9cc4cf, emissiveIntensity: 0.42 }, rubble: RUBBLE(), stone: STONE(), wood: WOOD(), paint: { ...PAINT(), side: THREE.FrontSide }, shingle: { ...SHINGLE(), side: THREE.DoubleSide }, iron: { roughness: 0.4, metalness: 0.45 } }));
}

/** The Overlook shelter: rubble piers, oak posts with braces, and a deep hipped roof you can see up into. */
export function parkPavilion({ width = 22, depth = 14, postHeight = 9 } = {}) {
  const b = new Batch();
  const W = width, D = depth, oak = 0xa8794c, floor = 0.8;
  b.add('stone', dressed(W + 3, 1.6, D + 3, { chamfer: 0.4, bevel: 0.08 }), hue(GRANITE, 0.88), [0, -1.2, 0]);
  b.add('stone', dressed(W + 1.2, 0.46, D + 1.2, { chamfer: 0.3, bevel: 0.07 }), GRANITE, [0, 0.36, 0]);
  const xs = [-1, 0, 1].map((k) => (k * (W - 2)) / 2), zs = [-1, 1].map((k) => (k * (D - 2)) / 2);
  const top = floor + postHeight;
  for (const x of xs) for (const z of zs) {
    b.add('rubble', dressed(2.1, 3.9, 2.1), RUBBLE_TONE, [x, floor - 0.1, z]);
    b.add('stone', dressed(2.5, 0.32, 2.5, { bevel: 0.1 }), GRANITE, [x, floor + 3.75, z]);
    b.add('wood', dressed(0.95, top - floor - 4.0, 0.95, { chamfer: 0.14, bevel: 0.02 }), oak, [x, floor + 4.02, z]);
    for (const [dx, dz] of [[x < xs[2] ? 1 : 0, 0], [x > xs[0] ? -1 : 0, 0], [0, -Math.sign(z)]]) if (dx || dz) {
      const pts = [0, 0.25, 0.5, 0.75, 1].map((t) => [x + dx * (0.35 + 2.1 * t), top - 2.7 + 2.55 * Math.pow(t, 0.62), z + dz * (0.35 + 2.1 * t)]);
      b.add('wood', tube(pts, 0.2, { sides: 6, steps: 7, round: 0 }), oak);
    }
  }
  for (const z of zs) b.add('wood', timber([xs[0] - 1, top + 0.18, z], [xs[2] + 1, top + 0.18, z], 0.6, 0.8), oak);
  for (const x of xs) b.add('wood', timber([x, top + 0.18, zs[0] - 1], [x, top + 0.18, zs[1] + 1], 0.55, 0.72), oak);
  // Low back wall with a bench along it, open to the view on three sides.
  b.add('rubble', dressed(W - 4, 3.3, 1.2), RUBBLE_TONE, [0, floor - 0.1, zs[0]]);
  b.add('stone', dressed(W - 4, 0.28, 1.5, { bevel: 0.08 }), GRANITE, [0, floor + 3.15, zs[0]]);
  b.add('wood', board(W - 5, 1.5, 0.2, 'x', 0.05), hue(oak, 1.15), [0, floor + 1.55, zs[0] + 1.35]);
  for (let i = 0; i < 4; i++) b.add('stone', dressed(0.5, 1.5, 1.2), GRANITE, [-(W - 7) / 2 + (i * (W - 7)) / 3, floor, zs[0] + 1.3]);
  // Hipped roof with sprocketed eaves.
  const e = 2.6, hx = W / 2 + e - 1, hz = D / 2 + e - 1, ridge = (W - D) / 2 + 1.2, y0 = top + 0.35, y1 = top + 4.6;
  const f = new Faces();
  for (const s of [-1, 1]) {
    slope(f, [-hx, y0, s * hz], [hx, y0, s * hz], [ridge, y1, 0], [-ridge, y1, 0]);
    f.quad([[s * hx, y0, -hz], [s * hx, y0, hz], [s * ridge, y1, 0], [s * ridge, y1, 0]], new THREE.Vector3(s * (y1 - y0), hx - ridge, 0).normalize().toArray(), [[-hz, 0], [hz, 0], [0, 7], [0, 7]]);
    b.add('wood', timber([-hx, y0 - 0.12, s * hz], [hx, y0 - 0.12, s * hz], 0.2, 0.42, { over: 0.08 }), hue(oak, 0.8));
    b.add('wood', timber([s * hx, y0 - 0.12, -hz], [s * hx, y0 - 0.12, hz], 0.2, 0.42), hue(oak, 0.8));
  }
  b.add('shingle', f.geometry(), 0x9c8468);
  b.add('wood', timber([-ridge - 0.3, y1 + 0.06, 0], [ridge + 0.3, y1 + 0.06, 0], 0.5, 0.3), hue(oak, 0.75));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('wood', timber([sx * hx, y0 + 0.03, sz * hz], [sx * ridge, y1 + 0.05, 0], 0.34, 0.16), hue(oak, 0.75));
  for (let i = 0; i < 15; i++) { const x = -hx + 0.8 + (i / 14) * (hx * 2 - 1.6); const t = Math.max(0, (Math.abs(x) - ridge) / (hx - ridge)); for (const s of [-1, 1]) b.add('wood', timber([x, y0 - 0.2, s * (hz - 0.1)], [x, y0 - 0.2 + (y1 - y0) * (1 - t), s * hz * t], 0.18, 0.3), hue(oak, 0.95)); }
  return group(...b.meshes({ stone: STONE(), rubble: RUBBLE(), wood: WOOD(), shingle: { ...SHINGLE(), side: THREE.DoubleSide } }));
}

/** The nature centre: a long shingled lodge under one deep roof, with a glazed porch you can see is the way in. */
export function natureCentre({ width = 30, depth = 18, wallHeight = 9 } = {}) {
  const b = new Batch();
  const W = width, D = depth, H = wallHeight, y0 = 1.1, top = y0 + H, zf = D / 2;
  const cedar = 0xb07c4d, dark = 0x6e4a2d, green = 0x3f6b52;
  b.add('rubble', dressed(W + 1.6, 2.5, D + 1.6), RUBBLE_TONE, [0, -1.5, 0]);
  b.add('stone', dressed(W + 2, 0.24, D + 2, { bevel: 0.07 }), GRANITE, [0, y0 - 0.2, 0]);
  // Walls: a rubble dado, then cedar shingle to the eaves.
  b.add('rubble', dressed(W, 2.7, D, { chamfer: 0.05 }), RUBBLE_TONE, [0, y0, 0]);
  b.add('stone', dressed(W + 0.35, 0.24, D + 0.35, { bevel: 0.07 }), GRANITE, [0, y0 + 2.66, 0]);
  b.add('siding', dressed(W - 0.35, H - 2.85, D - 0.35, { chamfer: 0.02, bevel: 0.01 }), cedar, [0, y0 + 2.86, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('wood', dressed(0.7, H - 2.8, 0.7, { chamfer: 0.06 }), dark, [sx * (W / 2 - 0.25), y0 + 2.86, sz * (D / 2 - 0.25)]);

  // Windows stand forward of a solid wall: reveal, glass, bars, frame, sill.
  const window3 = (x, y, w, h, side, lights) => {
    const m = new THREE.Matrix4().makeRotationY(side);
    const out = side === 0 || Math.abs(side) === Math.PI ? D / 2 : W / 2;
    const add = (name, g, color, px, py, pz) => { g.translate(px, py, pz); g.applyMatrix4(m); b.add(name, g, color); };
    const z = out - 0.17;
    add('glass', new THREE.BoxGeometry(w, h, 0.06), 0xffffff, x, y, z + 0.05);
    for (const s of [-1, 1]) { add('wood', new THREE.BoxGeometry(0.34, h + 0.6, 0.3), green, x + s * (w / 2 + 0.12), y, z + 0.13); }
    add('wood', new THREE.BoxGeometry(w + 0.75, 0.36, 0.34), green, x, y + h / 2 + 0.16, z + 0.14);
    add('stone', new THREE.BoxGeometry(w + 1, 0.24, 0.62), GRANITE, x, y - h / 2 - 0.16, z + 0.24);
    for (let i = 1; i < lights; i++) add('wood', new THREE.BoxGeometry(0.13, h, 0.14), green, x - w / 2 + (w * i) / lights, y, z + 0.1);
    add('wood', new THREE.BoxGeometry(w, 0.12, 0.13), green, x, y + h * 0.2, z + 0.1);
  };
  const wx = W * 0.33;
  for (const s of [-1, 1]) window3(s * wx, y0 + 5.1, 5.6, 3.9, 0, 4);
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) window3(k * D * 0.29, y0 + 5.1, 3.4, 3.7, (s * Math.PI) / 2, 2);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) window3(k * W * 0.225, y0 + 5.1, 4.2, 3.7, Math.PI, 3);

  // The doorway: a dark reveal, two glazed leaves, sidelights and a transom.
  const dz = D / 2 - 0.12;
  const glow = (w, h, x, y) => b.add('glass', new THREE.BoxGeometry(w, h, 0.06), 0xffffff, [x, y, dz + 0.12]);
  b.add('wood', new THREE.BoxGeometry(9.2, 8.2, 0.12), 0x33261b, [0, y0 + 4.0, dz + 0.02]);
  for (const x of [-1.05, 1.05]) { glow(1.6, 4.4, x, y0 + 3.95); b.add('wood', new THREE.BoxGeometry(2.0, 1.1, 0.1), green, [x, y0 + 0.95, dz + 0.1]); }
  for (const x of [-3.3, 3.3]) glow(1.5, 5.4, x, y0 + 3.45);
  for (const x of [-3.3, -1.05, 1.05, 3.3]) glow(x * x > 4 ? 1.5 : 1.7, 1.1, x, y0 + 7.2);
  for (const x of [-4.35, -2.2, 0, 2.2, 4.35]) b.add('wood', new THREE.BoxGeometry(x ? 0.36 : 0.26, 8.1, 0.24), green, [x, y0 + 4.05, dz + 0.16]);
  for (const y of [y0 + 0.2, y0 + 6.45, y0 + 8.0]) b.add('wood', new THREE.BoxGeometry(9.1, 0.32, 0.26), green, [0, y, dz + 0.16]);
  for (const s of [-1, 1]) b.add('iron', new THREE.CylinderGeometry(0.05, 0.05, 1.5, 7), GILT, [s * 0.32, y0 + 3.4, dz + 0.4]);

  // Porch: stone piers, paired log posts and an open gable with a carved sunburst.
  const pd = 6.4, pw = 14.5, pz = zf + pd;
  b.add('stone', dressed(pw + 1, y0 + 1.2, pd + 0.8, { bevel: 0.06 }), hue(GRANITE, 0.94), [0, -1.22, zf + pd / 2 + 0.3]);
  for (let i = 0; i < 2; i++) b.add('stone', dressed(9.5 + i * 1.2, y0 * (0.62 - i * 0.32) + 1, 1.25, { bevel: 0.05 }), hue(GRANITE, 0.98), [0, -1, pz + 1.1 + i * 1.1]);
  for (const s of [-1, 1]) {
    const x = s * (pw / 2 - 0.9);
    b.add('rubble', dressed(2.2, 3.5, 2.2), RUBBLE_TONE, [x, y0 - 0.1, pz - 0.7]);
    b.add('stone', dressed(2.55, 0.3, 2.55, { bevel: 0.1 }), GRANITE, [x, y0 + 3.35, pz - 0.7]);
    for (const k of [-0.5, 0.5]) b.add('wood', new THREE.CylinderGeometry(0.33, 0.38, H - 4.0, 12), cedar, [x + k, y0 + 3.6 + (H - 4.0) / 2, pz - 0.7]);
    b.add('wood', timber([x, top - 0.1, zf - 0.4], [x, top - 0.1, pz + 1.3], 0.6, 0.7), dark);
    b.add('wood', tube([0, 0.3, 0.65, 1].map((t) => [x - s * (0.7 + 2.3 * t), top - 2.8 + 2.4 * Math.pow(t, 0.6), pz - 0.7]), 0.22, { sides: 6, steps: 7, round: 0 }), dark);
  }
  b.add('wood', timber([-pw / 2 - 0.4, top + 0.05, pz - 0.7], [pw / 2 + 0.4, top + 0.05, pz - 0.7], 0.6, 0.8), dark);

  // Main gable roof, ridge along x, and the porch gable running into it.
  const ex = W / 2 + 2.4, ez = D / 2 + 2.7, pitch = 0.62, ye = top - 0.35, yr = ye + ez * pitch;
  const f = new Faces();
  for (const s of [-1, 1]) slope(f, [-ex, ye, s * ez], [ex, ye, s * ez], [ex, yr, 0], [-ex, yr, 0]);
  const gx = pw / 2 + 1.5, gzf = pz + 1.8, gy = top + 0.1, gr = gy + gx * 0.66;
  const back = (y) => (yr - y) / pitch;
  for (const s of [-1, 1]) slope(f, [s * gx, gy, gzf], [s * gx, gy, back(gy) - 1.2], [0, gr, back(gr) - 1.2], [0, gr, gzf]);
  b.add('shingle', f.geometry(), 0x7f8c74);
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) b.add('wood', timber([s * ex, ye - 0.1, z * ez], [s * ex, yr - 0.05, 0], 0.22, 0.6, { over: 0.1 }), dark);
    b.add('wood', timber([-ex, ye - 0.16, s * ez], [ex, ye - 0.16, s * ez], 0.2, 0.46), dark);
    b.add('wood', timber([s * gx, gy - 0.1, gzf], [0, gr - 0.02, gzf], 0.24, 0.62, { over: 0.08 }), green);
    b.add('wood', timber([s * gx, gy - 0.16, gzf], [s * gx, gy - 0.16, back(gy) - 1], 0.2, 0.4), dark);
    // Gable ends of the lodge.
    const g = outward(extrudeOutline([[-D / 2 + 0.1, 0], [D / 2 - 0.1, 0], [0, (D / 2) * pitch + 1.3]], 0.4));
    g.rotateY(Math.PI / 2); b.add('siding', g, hue(cedar, 0.94), [s * (W / 2 - 0.35), top - 0.35, 0]);
  }
  b.add('wood', timber([-ex - 0.1, yr + 0.05, 0], [ex + 0.1, yr + 0.05, 0], 0.55, 0.26), dark);
  b.add('siding', outward(extrudeOutline([[-gx + 1.6, 0], [gx - 1.6, 0], [0, (gx - 1.6) * 0.66]], 0.3)), hue(cedar, 1.08), [0, gy + 0.35, pz - 0.7]);
  for (let i = 1; i < 10; i++) { const a = (i / 10) * Math.PI; const L = 1 / Math.max(Math.abs(Math.cos(a)) / (gx - 2.2), Math.sin(a) / 4.0 + Math.abs(Math.cos(a)) / (gx - 2.2) * 0.35); b.add('wood', timber([Math.cos(a) * 1.1, gy + 0.55 + Math.sin(a) * 1.1, pz - 0.5], [Math.cos(a) * L, gy + 0.5 + Math.sin(a) * L * 0.92, pz - 0.5], 0.18, 0.14), 0xe0b35a); }
  b.add('wood', new THREE.CylinderGeometry(1.15, 1.15, 0.24, 20, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), 0xf0c763, [0, gy + 0.5, pz - 0.48]);

  // Field-stone chimney.
  b.add('rubble', dressed(3.2, yr + 4.6, 2.6), RUBBLE_TONE, [-W * 0.3, -1, -1.6]);
  b.add('stone', dressed(3.8, 0.4, 3.2, { bevel: 0.1 }), GRANITE, [-W * 0.3, yr + 3.6, -1.6]);
  for (const s of [-1, 1]) b.add('siding', new THREE.CylinderGeometry(0.42, 0.5, 1.1, 10), 0xb5633f, [-W * 0.3 + s * 0.8, yr + 4.4, -1.6]);

  const g = group(...b.meshes({
    rubble: RUBBLE(), stone: STONE(), wood: WOOD(), siding: { ...SHINGLE(), roughness: 0.9 }, shingle: { ...SHINGLE(), side: THREE.DoubleSide },
    glass: { roughness: 0.15, metalness: 0.1, color: 0xffe3ae, emissive: 0xc98a3c, emissiveIntensity: 0.42 }, iron: IRON_PAINT(),
  }));
  const sign = canvasTexture(1024, 200, (ctx, w, h) => {
    ctx.fillStyle = '#2f5a43'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8c56d'; ctx.lineWidth = 9; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#fbf1d3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 104px Georgia, "Times New Roman", serif'; ctx.fillText('NATURE CENTRE', w / 2, h / 2 + 6);
  });
  const face = signPanel(9.4, 1.84, sign, { emissive: '#ffffff', emissiveIntensity: 0.3 });
  face.position.set(0, top - 0.75, pz + 0.12);
  g.add(mesh(new THREE.BoxGeometry(9.7, 2.1, 0.2), standard({ color: dark, roughness: 0.8 }), 0, top - 0.75, pz), face);
  return g;
}

/** The old bear dens: three barred arches in a puddingstone cliff of a wall, going back to ivy. */
export function bearDens({ dens = 3, denWidth = 9, height = 14 } = {}) {
  const b = new Batch();
  const rng = seededRandom(1912);
  const W = dens * (denWidth + 1.3) + 1.1, r = denWidth / 2 - 1.1, spring = 4.6;
  const cx = (i) => (i - (dens - 1) / 2) * (denWidth + 1.3);
  // The top steps up to a pediment in the middle and has lost some stones.
  const chips = Array.from({ length: 24 }, () => (rng() < 0.3 ? rng() * 0.9 : 0));
  const top = (x) => height - 1.2 + 2.0 * Math.max(0, 1 - Math.pow(Math.abs(x) / (denWidth * 0.75), 2)) - (Math.abs(x) > denWidth * 0.8 ? chips[Math.floor(((x + W / 2) / W) * 23.9)] ?? 0 : 0);
  const T = 2.2;
  const openings = Array.from({ length: dens }, (_, i) => ({ x: cx(i), r, spring }));
  b.add('rubble', archedWall({ from: -W / 2, to: W / 2, top, openings, thick: T, arc: 14, step: 1.0 }), 0xcbbca6, [0, 0, 1.2]);
  for (const o of openings) {
    for (const v of voussoirs({ x: o.x, r, spring, depth: 1.05, thick: 0.4, count: 13, jambs: 4 })) { v.translate(0, 0, 1.2 + T / 2 + 0.06); b.add('stone', v, hue(GRANITE, randomIn(rng, 0.86, 1.02))); }
    b.add('stone', dressed(r * 2 + 1.8, 1.1, 1.1, { bevel: 0.08 }), GRANITE, [o.x, -0.7, 1.2 + T / 2 + 0.2]);
    // Bars.
    for (let k = 0; k < 13; k++) { const x = o.x - r + 0.35 + (k / 12) * (2 * r - 0.7), h = spring + Math.sqrt(Math.max(0, r * r - (x - o.x) ** 2)); b.add('iron', new THREE.CylinderGeometry(0.07, 0.07, h, 6), IRON, [x, h / 2, 1.3]); }
    for (const y of [0.9, 3.0, spring + 0.6]) b.add('iron', new THREE.BoxGeometry(2 * Math.sqrt(Math.max(0, r * r - Math.max(0, y - spring) ** 2)), 0.22, 0.12), IRON, [o.x, y, 1.3]);
    // The den behind: a barrel of dark rock with a stone shelf the bears slept on.
    const f = new Faces(), d = 7.2, R = r + 0.5;
    for (let i = 0; i < 12; i++) {
      const p = (q) => { const a = (q / 12) * Math.PI; return { x: o.x - Math.cos(a) * R, y: spring + Math.sin(a) * R, n: [Math.cos(a), -Math.sin(a), 0], u: a * R }; };
      const A = p(i), B = p(i + 1);
      f.quad([[A.x, A.y, 0.1], [A.x, A.y, -d], [B.x, B.y, -d], [B.x, B.y, 0.1]], [A.n, A.n, B.n, B.n], [[0, A.u], [d, A.u], [d, B.u], [0, B.u]]);
      f.quad([[A.x, spring, -d], [A.x, A.y, -d], [B.x, B.y, -d], [B.x, spring, -d]], [0, 0, 1], [[A.x, spring], [A.x, A.y], [B.x, B.y], [B.x, spring]]);
    }
    for (const s of [-1, 1]) f.quad([[o.x + s * R, -1, 0.1], [o.x + s * R, -1, -d], [o.x + s * R, spring, -d], [o.x + s * R, spring, 0.1]], [-s, 0, 0], [[0, -1], [d, -1], [d, spring], [0, spring]]);
    f.quad([[o.x - R, -1, -d], [o.x + R, -1, -d], [o.x + R, spring, -d], [o.x - R, spring, -d]], [0, 0, 1], [[-R, -1], [R, -1], [R, spring], [-R, spring]]);
    b.add('rubble', f.geometry(), 0x8b8072);
    b.add('stone', dressed(2 * R, 0.5, d, { bevel: 0.05 }), 0x9b8f7e, [o.x, -0.3, -d / 2]);
    b.add('rubble', dressed(R * 1.7, 1.9, 2.4), 0x9b8f7e, [o.x, 0, -d + 1.2]);
    b.add('stone', dressed(R * 1.75, 0.3, 2.7, { bevel: 0.1 }), 0xa99d8a, [o.x, 1.9, -d + 1.3]);
  }
  // The rock it is built against closes the back and top.
  b.add('rubble', dressed(W - 0.4, height + 0.3, 1.2), 0xa89b87, [0, -1.4, -7.8]);
  for (const s of [-1, 1]) b.add('rubble', dressed(1.2, height + 0.2, 9.2), 0xb3a590, [s * (W / 2 - 0.65), -1.4, -3.3]);
  b.add('stone', new THREE.BoxGeometry(W - 0.6, 0.5, 9), 0x8d8a70, [0, height - 1.7, -3.4]);
  // Buttresses, coping, and a carved stone with a bear on it.
  for (let i = 0; i <= dens; i++) {
    const x = (i - dens / 2) * (denWidth + 1.3);
    b.add('rubble', dressed(1.7, height - 2.6, 1.5), 0xd4c6b0, [x, -1.2, 1.2 + T / 2 + 0.35]);
    b.add('stone', dressed(2.0, 0.35, 1.8, { bevel: 0.12 }), GRANITE, [x, height - 3.85, 1.2 + T / 2 + 0.35]);
    b.add('stone', dressed(1.4, 0.7, 1.2, { bevel: 0.6, chamfer: 0.05 }), hue(GRANITE, 0.94), [x, height - 3.5, 1.2 + T / 2 + 0.3]);
  }
  const n = 22;
  for (let i = 0; i < n; i++) { const a = -W / 2 + (i / n) * W, c = a + W / n; if (chips[i] > 0.35) continue; b.add('stone', timber([a + 0.03, top(a + 0.05) + 0.12, 1.2], [c - 0.03, top(c - 0.05) + 0.12, 1.2], T + 0.5, 0.36, { round: 0.06 }), hue(GRANITE, randomIn(rng, 0.88, 1.02))); }
  for (let i = 0; i < 9; i++) b.add('stone', dressed(randomIn(rng, 0.7, 1.6), randomIn(rng, 0.4, 0.8), randomIn(rng, 0.6, 1.2), { bevel: 0.1 }), hue(0xb9ac98, randomIn(rng, 0.85, 1.05)), [randomIn(rng, -W / 2, W / 2), -0.12, randomIn(rng, 4.4, 6)], [randomIn(rng, -0.2, 0.2), rng() * 3, randomIn(rng, -0.2, 0.2)]);
  const g = group(...b.meshes({ rubble: RUBBLE(), stone: STONE(), iron: { ...IRON_PAINT(), metalness: 0.2 } }));

  const carving = canvasTexture(768, 384, (ctx, w, h) => {
    ctx.fillStyle = '#b9ad99'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { ctx.fillStyle = `rgba(${rng() < 0.5 ? '60,52,44' : '255,248,236'},.09)`; ctx.fillRect(rng() * w, rng() * h, 3, 3); }
    ctx.strokeStyle = 'rgba(74,64,52,.75)'; ctx.lineWidth = 12; ctx.strokeRect(22, 22, w - 44, h - 44);
    // Two bears rearing at a shield.
    const bear = (flip, ox) => {
      ctx.save(); ctx.translate(ox, 336); ctx.scale(flip, 1);
      const body = new Path2D('M-20,0 C-46,-40 -66,-100 -40,-160 C-30,-200 -10,-222 2,-236 C-6,-256 6,-270 18,-260 C34,-270 52,-262 60,-250 C80,-248 98,-238 100,-228 C98,-216 78,-214 64,-210 C60,-198 56,-190 52,-184 C74,-184 100,-196 112,-190 C118,-178 92,-164 62,-158 C64,-140 60,-120 56,-104 C80,-100 100,-108 108,-98 C108,-86 84,-80 58,-78 C54,-56 58,-30 74,-14 C84,-4 76,0 60,0 L30,0 C24,-16 18,-30 12,-36 C10,-20 14,-8 22,0 Z');
      ctx.fillStyle = 'rgba(70,58,46,.55)'; ctx.translate(5, 6); ctx.fill(body); ctx.translate(-5, -6);
      const gr = ctx.createLinearGradient(-60, -260, 90, 0); gr.addColorStop(0, '#e2d8c5'); gr.addColorStop(1, '#a89a84'); ctx.fillStyle = gr; ctx.fill(body);
      ctx.strokeStyle = 'rgba(80,68,54,.6)'; ctx.lineWidth = 3; ctx.stroke(body);
      ctx.fillStyle = '#5b4d3e'; ctx.beginPath(); ctx.arc(52, -238, 4.5, 0, 7); ctx.fill();
      ctx.restore();
    };
    bear(1, 210); bear(-1, w - 210);
    ctx.fillStyle = 'rgba(70,58,46,.5)'; ctx.beginPath(); ctx.arc(w / 2 + 4, 200, 74, 0, 7); ctx.fill();
    ctx.fillStyle = '#d9cebb'; ctx.beginPath(); ctx.arc(w / 2, 194, 74, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7d6f5c'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#6d5f4d'; ctx.textAlign = 'center'; ctx.font = 'bold 54px Georgia, serif'; ctx.fillText('1912', w / 2, 212);
  });
  const slab = mesh(new THREE.BoxGeometry(6.6, 3.4, 0.4), standard({ map: carving, bumpMap: carving, bumpScale: 2, roughness: 0.95 }), 0, height - 2.75, 1.2 + T / 2 + 0.1);
  g.add(slab);

  const ivy = [];
  for (let k = 0; k < 7; k++) {
    let x = randomIn(rng, -W / 2 + 1, W / 2 - 1), y = height - 0.6;
    if (Math.abs(x) < 4.4) x = Math.sign(x || 1) * randomIn(rng, 5, 7);
    const fall = randomIn(rng, 4, 9);
    for (let i = 0; i < 7; i++) { const t = i / 6, yy = y - fall * t; ivy.push({ at: [x + Math.sin(t * 5 + k) * 0.5, yy, 1.2 + T / 2 + 0.25], r: 0.95 * (1 - t * 0.55), color: rng() < 0.35 ? 0x5d8a3a : 0x3f6c33 }); }
  }
  for (let i = 0; i < 12; i++) ivy.push({ at: [randomIn(rng, -W / 2, W / 2), height - 0.4 + rng() * 0.5, randomIn(rng, -6, 0)], r: randomIn(rng, 1.1, 2.0) });
  g.add(leafyMass(ivy, { color: 0x47773a, cards: 760, size: 1.05, seed: 12, core: 0.6 }));
  return g;
}
