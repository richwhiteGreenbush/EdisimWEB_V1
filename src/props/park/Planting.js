// Beds and meadows: `flower-bed`, `wildflowers`, and the water's-edge plants the pond uses.
//
// One painted sheet carries every flower face and every tuft of green, near white, so a vertex colour owns
// the hue and a whole bed is two meshes at most. Heads are shallow cups of alpha-tested petal.
import * as THREE from 'three';
import { mesh, standard, group, seededRandom, randomIn } from '../../PropKit.js';
import { Batch, sharedTexture, tileNoise, stoneMaps, dressed, drapeOf } from './ParkKit.js';

export const FLOWER_PALETTE = [0x7a63d8, 0x5f4fc4, 0x9a86e8, 0x4560c8, 0xdcd6f0, 0xe2aede, 0xd76aa6, 0xf0e4a0];

const CELL = 256, COLS = 4, ROWS = 2;
const TAU = Math.PI * 2;

// Row 0: bellflower, daisy, rose, poppy. Row 1: grass tuft, leafy tuft, lavender spike, solid.
function flowerSheet(ctx, alpha) {
  const rng = seededRandom(301);
  ctx.fillStyle = alpha ? '#000' : '#c9cdb8';
  ctx.fillRect(0, 0, CELL * COLS, CELL * ROWS);
  const cell = (i, fn) => {
    ctx.save();
    ctx.beginPath(); ctx.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL); ctx.clip();
    ctx.translate((i % COLS) * CELL + CELL / 2, Math.floor(i / COLS) * CELL + CELL / 2);
    fn();
    ctx.restore();
  };
  const petal = (a, len, wide, inner, paint) => {
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(inner, 0);
    ctx.bezierCurveTo(len * 0.35, -wide, len * 0.85, -wide * 1.05, len, 0);
    ctx.bezierCurveTo(len * 0.85, wide * 1.05, len * 0.35, wide, inner, 0);
    ctx.fillStyle = alpha ? '#fff' : paint(len);
    ctx.fill();
    if (!alpha) {
      ctx.strokeStyle = 'rgba(90,70,110,.28)'; ctx.lineWidth = 3;
      for (const k of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.moveTo(len * 0.18, 0); ctx.quadraticCurveTo(len * 0.5, k * wide, len * 0.86, k * wide * 1.1); ctx.stroke(); }
    }
    ctx.restore();
  };
  const shade = (dark, light) => (len) => { const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, dark); g.addColorStop(0.45, light); g.addColorStop(1, '#ffffff'); return g; };
  cell(0, () => { for (let i = 0; i < 5; i++) petal((i / 5) * TAU, 122, 52, 0, shade('#8d84b8', '#efeaf8')); if (!alpha) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.6; ctx.strokeStyle = '#fffbe6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); ctx.stroke(); } });
  cell(1, () => {
    for (let i = 0; i < 13; i++) petal((i / 13) * TAU + (i % 2) * 0.06, 122 - (i % 3) * 5, 25, 10, shade('#cfc8b8', '#fbf8f0'));
    if (!alpha) for (let i = 0; i < 90; i++) { const r = Math.sqrt(i / 90) * 33, a = i * 2.4; ctx.fillStyle = `hsl(${40 + rng() * 8},92%,${44 + rng() * 22}%)`; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 4.4, 0, 7); ctx.fill(); } else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 35, 0, 7); ctx.fill(); }
  });
  cell(2, () => {
    for (let ring = 0; ring < 5; ring++) {
      const r = 118 - ring * 23, n = 9 - ring;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + ring * 0.7, x = Math.cos(a) * r * 0.52, y = Math.sin(a) * r * 0.52, q = r * 0.5;
        ctx.beginPath(); ctx.arc(x, y, q, 0, 7);
        if (alpha) ctx.fillStyle = '#fff';
        else { const g = ctx.createRadialGradient(x - Math.cos(a) * q * 0.7, y - Math.sin(a) * q * 0.7, q * 0.1, x, y, q); const d = 150 - ring * 8; g.addColorStop(0, `rgb(${d},${d * 0.92},${d * 0.94})`); g.addColorStop(0.72, '#e9e2e4'); g.addColorStop(1, '#ffffff'); ctx.fillStyle = g; }
        ctx.fill();
      }
    }
    if (!alpha) { ctx.fillStyle = 'rgba(80,40,50,.35)'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill(); }
  });
  cell(3, () => { for (let i = 0; i < 4; i++) petal((i / 4) * TAU + 0.3, 120, 74, 0, shade('#4a4048', '#f3ece6')); if (!alpha) { ctx.fillStyle = '#3a3436'; ctx.beginPath(); ctx.arc(0, 0, 21, 0, 7); ctx.fill(); ctx.fillStyle = '#cfe08a'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); } });
  const blade = (x, h, lean, w, v) => {
    ctx.beginPath(); ctx.moveTo(x - w, 128); ctx.quadraticCurveTo(x - w * 0.6 + lean * 0.25, 128 - h * 0.6, x + lean, 128 - h);
    ctx.quadraticCurveTo(x + w * 0.9 + lean * 0.25, 128 - h * 0.6, x + w, 128); ctx.closePath();
    if (alpha) ctx.fillStyle = '#fff';
    else { const g = ctx.createLinearGradient(0, 128, 0, 128 - h); g.addColorStop(0, `rgb(${v * 0.45},${v * 0.5},${v * 0.4})`); g.addColorStop(1, `rgb(${v * 1.02},${v},${v * 0.72})`); ctx.fillStyle = g; }
    ctx.fill();
  };
  cell(4, () => { for (let i = 0; i < 26; i++) { const x = randomIn(rng, -78, 78); blade(x, randomIn(rng, 120, 246) * (1 - Math.abs(x) / 210), x * 0.42 + randomIn(rng, -26, 26), randomIn(rng, 4.5, 8), randomIn(rng, 165, 250)); } });
  cell(5, () => {
    for (let s = 0; s < 6; s++) {
      const x0 = (s - 2.5) * 17, lean = (s - 2.5) * 22 + randomIn(rng, -10, 10), h = randomIn(rng, 170, 236);
      ctx.strokeStyle = alpha ? '#fff' : '#8f9a74'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(x0, 128); ctx.quadraticCurveTo(x0, 128 - h * 0.5, x0 + lean, 128 - h); ctx.stroke();
      for (let i = 1; i < 8; i++) for (const side of [-1, 1]) {
        const t = i / 8, x = x0 + lean * t * t, y = 128 - h * t, a = -Math.PI / 2 + side * randomIn(rng, 0.7, 1.2), L = 46 * (1.15 - t * 0.6), v = randomIn(rng, 150, 250);
        ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.5, -L * 0.34, L, 0); ctx.quadraticCurveTo(L * 0.5, L * 0.34, 0, 0);
        ctx.fillStyle = alpha ? '#fff' : `rgb(${v * 0.95},${v},${v * 0.75})`; ctx.fill(); ctx.restore();
      }
    }
  });
  cell(6, () => {
    ctx.strokeStyle = alpha ? '#fff' : '#8ea27c'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(0, -60); ctx.stroke();
    for (let y = 40; y > -122; y -= 13) for (let k = 0; k < 6; k++) {
      const w = 34 * Math.min(1, (y + 140) / 90), x = randomIn(rng, -w, w), v = randomIn(rng, 170, 255);
      ctx.fillStyle = alpha ? '#fff' : `rgb(${v},${v * 0.97},${v})`; ctx.beginPath(); ctx.ellipse(x, y + randomIn(rng, -5, 5), 11, 8, rng() * 3, 0, 7); ctx.fill();
    }
  });
  cell(7, () => { if (alpha) ctx.fillStyle = '#fff'; else ctx.fillStyle = '#dfe6cc'; ctx.fillRect(-128, -128, 256, 256); });
}

export const flowerMaterial = () => standard({
  vertexColors: true, roughness: 0.75, alphaTest: 0.4,
  map: sharedTexture('park-flowers', CELL * COLS, CELL * ROWS, (ctx) => flowerSheet(ctx, false), { wrap: false }),
  alphaMap: sharedTexture('park-flowers-cut', CELL * COLS, CELL * ROWS, (ctx) => flowerSheet(ctx, true), { wrap: false, data: true }),
});

// Everything that grows here, written straight into flat arrays.
export class Plants {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }

  uvAt(cell, x, y) { const e = 0.006; return [(cell % COLS + e + x * (1 - 2 * e)) / COLS, 1 - (Math.floor(cell / COLS) + 1 - e - y * (1 - 2 * e)) / ROWS]; }

  vertex(x, y, z, nx, ny, nz, uv, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(uv[0], uv[1]); this.c.push(c[0], c[1], c[2]); return this.p.length / 3 - 1; }

  tri(a, b, c) { this.i.push(a, b, c, a, c, b); }

  // An upright card, its normals mostly up so a tuft is lit like the ground it stands in.
  card(cell, x, y, z, yaw, wide, high, color, { lean = 0, dark = 0.62 } = {}) {
    const cx = Math.cos(yaw) * wide / 2, cz = Math.sin(yaw) * wide / 2;
    const lx = -Math.sin(yaw) * lean, lz = Math.cos(yaw) * lean;
    const lo = [color.r * dark, color.g * dark, color.b * dark], hi = [color.r, color.g, color.b];
    const nx = -Math.sin(yaw) * 0.35, nz = Math.cos(yaw) * 0.35;
    const a = this.vertex(x - cx, y, z - cz, nx, 0.94, nz, this.uvAt(cell, 0, 0), lo);
    const b = this.vertex(x + cx, y, z + cz, nx, 0.94, nz, this.uvAt(cell, 1, 0), lo);
    const c = this.vertex(x + cx + lx, y + high, z + cz + lz, nx, 0.94, nz, this.uvAt(cell, 1, 1), hi);
    const d = this.vertex(x - cx + lx, y + high, z - cz + lz, nx, 0.94, nz, this.uvAt(cell, 0, 1), hi);
    this.tri(a, b, c); this.tri(a, c, d);
  }

  tuft(cell, x, y, z, wide, high, color, rng, cards = 2) {
    const yaw = rng() * Math.PI;
    for (let k = 0; k < cards; k++) this.card(cell, x, y, z, yaw + (k / cards) * Math.PI, wide * randomIn(rng, 0.85, 1.15), high * randomIn(rng, 0.85, 1.12), color, { lean: randomIn(rng, -0.12, 0.12) * high });
  }

  // A shallow cup facing (tilt, yaw), on a thin stem.
  head(cell, x, y, z, r, color, rng, { tilt = randomIn(rng, 0.15, 0.85), stem = 0, green = null, cup = 0.28, sides = 6 } = {}) {
    const yaw = rng() * TAU, spin = rng() * TAU;
    const nx = Math.sin(tilt) * Math.sin(yaw), ny = Math.cos(tilt), nz = Math.sin(tilt) * Math.cos(yaw);
    const N = new THREE.Vector3(nx, ny, nz);
    const A = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), B = new THREE.Vector3().crossVectors(N, A);
    const c = [color.r, color.g, color.b];
    const o = this.vertex(x - nx * r * cup, y - ny * r * cup, z - nz * r * cup, nx, ny, nz, this.uvAt(cell, 0.5, 0.5), c);
    let first = 0, last = 0;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * TAU + spin, k = 1 / Math.cos(Math.PI / sides);
      const u = Math.cos(a) * k, v = Math.sin(a) * k;
      const px = x + (A.x * u + B.x * v) * r, py = y + (A.y * u + B.y * v) * r, pz = z + (A.z * u + B.z * v) * r;
      const q = this.vertex(px, py, pz, nx * 0.8 + (A.x * u + B.x * v) * 0.35, ny * 0.8 + (A.y * u + B.y * v) * 0.35 + 0.2, nz * 0.8 + (A.z * u + B.z * v) * 0.35, this.uvAt(cell, Math.min(1, Math.max(0, 0.5 + Math.cos((i / sides) * TAU) * 0.5 * k)), Math.min(1, Math.max(0, 0.5 + Math.sin((i / sides) * TAU) * 0.5 * k))), c);
      if (i === 0) first = q; else this.tri(o, last, q);
      last = q;
    }
    if (stem > 0) {
      const g = green ?? new THREE.Color(0x4f8040), w = 0.022, sy = Math.cos(yaw) * w, sz = Math.sin(yaw) * w;
      const col = [g.r, g.g, g.b], uv = this.uvAt(7, 0.5, 0.5);
      const a = this.vertex(x - sy, y - stem, z - sz, 0, 0.9, 0.4, uv, col), b = this.vertex(x + sy, y - stem, z + sz, 0, 0.9, 0.4, uv, col), d = this.vertex(x + sy * 0.6 - nx * r * cup, y - ny * r * cup, z + sz * 0.6 - nz * r * cup, 0, 0.9, 0.4, uv, col);
      this.tri(a, b, d);
    }
    return first;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }

  mesh({ cast = true } = {}) { const m = mesh(this.geometry(), flowerMaterial()); m.receiveShadow = true; m.castShadow = cast; return m; }
}

const jitter = (hex, rng, amount = 1) => new THREE.Color(hex).offsetHSL(randomIn(rng, -0.025, 0.025) * amount, randomIn(rng, -0.08, 0.05) * amount, randomIn(rng, -0.06, 0.06) * amount);
const green = (rng, hex = 0x6fa04a) => new THREE.Color(hex).offsetHSL(randomIn(rng, -0.03, 0.025), randomIn(rng, -0.08, 0.05), randomIn(rng, -0.06, 0.07));

/** A planted bed: a kerb of dressed stone round drifts of colour, tallest in the middle. */
export function flowerBed({ width = 10, depth = 6, seed = 7, palette } = {}) {
  const rng = seededRandom(seed);
  const colors = palette?.length ? palette : FLOWER_PALETTE;
  const b = new Batch();
  const kerb = 0.42;
  for (const s of [-1, 1]) {
    const nx = Math.max(2, Math.round(width / 1.5)), nz = Math.max(1, Math.round((depth - kerb) / 1.5));
    for (let i = 0; i < nx; i++) b.add('stone', dressed(width / nx - 0.03, 0.92, kerb, { chamfer: 0.05, bevel: 0.06 }), new THREE.Color(0xb7ab98).multiplyScalar(randomIn(rng, 0.85, 1.12)), [-width / 2 + (i + 0.5) * (width / nx), -0.3, s * (depth / 2)]);
    for (let i = 0; i < nz; i++) b.add('stone', dressed(kerb, 0.92, (depth - kerb) / nz - 0.03, { chamfer: 0.05, bevel: 0.06 }), new THREE.Color(0xb7ab98).multiplyScalar(randomIn(rng, 0.85, 1.12)), [s * (width / 2 - kerb / 2 + 0.03), -0.3, -(depth - kerb) / 2 + (i + 0.5) * ((depth - kerb) / nz)]);
  }
  const soil = new THREE.BoxGeometry(width - kerb, 0.5, depth - kerb * 0.6);
  b.add('stone', soil, 0x4a3524, [0, 0.27, 0]);
  const drift = tileNoise(seed + 5, 8);
  const plants = new Plants();
  const w = width - 1, d = depth - 0.9;
  const tallAt = (x, z) => { const e = Math.min(1, Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)) / (d * 0.42)); return 0.55 + 0.75 * Math.sqrt(Math.max(0, e)); };
  const tufts = Math.round(w * d * 1.5);
  for (let i = 0; i < tufts; i++) {
    const x = randomIn(rng, -w / 2, w / 2), z = randomIn(rng, -d / 2, d / 2);
    plants.tuft(rng() < 0.7 ? 5 : 4, x, 0.45, z, 1.0, tallAt(x, z) * 0.95 + 0.2, green(rng), rng, 2);
  }
  const blooms = Math.round(w * d * 3.6);
  for (let i = 0; i < blooms; i++) {
    const x = randomIn(rng, -w / 2, w / 2), z = randomIn(rng, -d / 2, d / 2);
    const pick = Math.floor(drift((x + 40) * 0.34, (z + 40) * 0.42) * 0.999 * colors.length * 1.6) % colors.length;
    const kind = pick % 4, tall = tallAt(x, z);
    const y = 0.5 + tall * randomIn(rng, 0.8, 1.12) + 0.2;
    if (kind === 3 && pick % 2) plants.tuft(6, x, 0.45, z, 0.5, tall + 0.55, jitter(colors[pick], rng), rng, 2);
    else plants.head([0, 1, 2, 3][kind], x, y, z, randomIn(rng, 0.17, 0.27), jitter(colors[pick], rng), rng, { stem: y - 0.5 });
  }
  return group(...b.meshes({ stone: { roughness: 0.95, ...stoneMaps() } }), plants.mesh());
}

/** A drift of meadow flowers in long grass. `tall` scales the plants without spreading them; `drape` lays it on a slope. */
export function wildflowers({ radius = 7, count = 150, seed = 11, palette, drape = null, tall = 1 } = {}) {
  const rng = seededRandom(seed), ground = drapeOf(drape);
  const colors = palette?.length ? palette : FLOWER_PALETTE;
  const plants = new Plants();
  const drift = tileNoise(seed + 9, 8);
  // A ragged edge, not a disc.
  const edge = (a) => radius * (0.82 + 0.18 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 7 + seed * 2));
  const spot = (r = 1) => { const a = rng() * TAU, q = Math.sqrt(rng()) * edge(a) * r; return [Math.cos(a) * q, Math.sin(a) * q]; };
  for (let i = 0; i < count * 0.95; i++) {
    const [x, z] = spot(1.04);
    plants.tuft(4, x, ground(x, z) - 0.12, z, randomIn(rng, 0.8, 1.3) * Math.sqrt(tall), randomIn(rng, 0.75, 1.35) * tall, green(rng, 0xa8cc5c), rng, 2);
  }
  for (let i = 0; i < count; i++) {
    const [x, z] = spot();
    const pick = Math.floor(drift((x + 40) * 0.3, (z + 40) * 0.3) * 1.7 * colors.length + rng() * 1.4) % colors.length;
    const y = randomIn(rng, 0.75, 1.55) * tall;
    if (pick % 5 === 4) plants.tuft(6, x, ground(x, z) - 0.1, z, 0.42 + 0.3 * tall, y + 0.35, jitter([0x7a63d8, 0x9a7be0, 0xc77bd0][pick % 3], rng), rng, 3);
    else plants.head([1, 0, 3, 1, 1][pick % 5], x, y + ground(x, z), z, randomIn(rng, 0.13, 0.23) * Math.sqrt(tall) * (tall > 1 ? 1.15 : 1), jitter(colors[pick], rng), rng, { stem: y + 0.1 });
  }
  return group(plants.mesh({ cast: count <= 200 }));
}
