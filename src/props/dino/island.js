// The island itself: its floor and shore, the sea round it, the volcano, the lagoon, the rock the
// Tyrannosaurus stands on, and what flies over it.
import * as THREE from 'three';
import { mesh, standard, canvasTexture, seededRandom, randomIn } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { tube, mix, clamp01, tintVertices } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { sstep, lin, mixInto, smoothNoise3 } from './kit.js';
import { quetzalcoatlus } from './quetzalcoatlus.js';

const TAU = Math.PI * 2;
const still = (m) => { m.castShadow = false; return m; };
const scenery = (o) => { o.traverse((n) => { n.raycast = () => {}; }); return o; }; // a click goes through it, to what stands on it

const kept = new Map();
function sheet(key, w, h, draw, { data = false, wrap = true } = {}) {
  if (!kept.has(key)) { const t = canvasTexture(w, h, draw); if (data) t.colorSpace = THREE.NoColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; kept.set(key, t); }
  return kept.get(key).clone();
}
// Tiling noise: the pattern is walked round two circles, so its edges meet.
const tiled = (u, v, f, s = 0) => smoothNoise3(Math.cos(u * TAU) * f + s, Math.sin(u * TAU) * f + Math.cos(v * TAU) * f, Math.sin(v * TAU) * f + s * 3);
function texels(ctx, w, h, fn) {
  const im = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x / w, y / h); const o = (y * w + x) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255; }
  ctx.putImageData(im, 0, 0);
}
function geometryOf(pos, col, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------------------------
// Floor and sea
// ---------------------------------------------------------------------------------------------
export const ISLAND_FLOOR = 0.14;

// Where the land stops, as a distance from the middle on each bearing: a bay to the south.
function shore(x, z) {
  const a = Math.atan2(x, z); // 0 is south
  return 214 - 58 * Math.exp(-((a / 0.62) ** 2)) + 7 * (smoothNoise3(Math.cos(a) * 5 + 3, Math.sin(a) * 5, 2) - 0.5) * 2;
}

function litter(ctx, w, h) {
  // Moss, small leaves, twigs and grit, near white so the ground's own colour comes through it.
  texels(ctx, w, h, (u, v) => { const n = tiled(u, v, 2.4) * 0.5 + tiled(u, v, 7, 4) * 0.5; const k = 150 + n * 105; return [k, k, k * 0.98]; });
  const rng = seededRandom(5);
  const each = (n, fn) => { for (let i = 0; i < n; i++) { const x = rng() * w; const y = rng() * h; const s = rng(); const a = rng() * TAU; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx > -30 && x + dx < w + 30 && y + dy > -30 && y + dy < h + 30) { ctx.save(); ctx.translate(x + dx, y + dy); ctx.rotate(a); fn(s, i); ctx.restore(); } } };
  each(900, (s) => { const k = 120 + s * 135; ctx.fillStyle = `rgba(${k},${k},${k * 0.9},.55)`; ctx.beginPath(); ctx.ellipse(0, 0, 2 + s * 5, 1 + s * 1.8, 0, 0, TAU); ctx.fill(); });
  each(210, (s, i) => { const k = 96 + s * 150; ctx.fillStyle = `rgb(${k},${k * (i % 4 ? 0.98 : 0.86)},${k * (i % 4 ? 0.8 : 0.66)})`; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(0, -5 - s * 3, 11, 0); ctx.quadraticCurveTo(0, 5 + s * 3, -10, 0); ctx.fill(); ctx.strokeStyle = 'rgba(60,50,30,.4)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke(); });
  each(46, (s) => { ctx.strokeStyle = `rgba(${86 + s * 50},${72 + s * 40},50,.75)`; ctx.lineWidth = 1.5 + s; ctx.beginPath(); ctx.moveTo(-14 - s * 10, 0); ctx.quadraticCurveTo(0, 4, 14 + s * 10, -2); ctx.stroke(); });
  each(120, (s) => { const k = 130 + s * 110; ctx.fillStyle = `rgb(${k},${k * 0.97},${k * 0.9})`; ctx.beginPath(); ctx.ellipse(0, 0, 2 + s * 3, 1.6 + s * 2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0.8, 1.4, 2 + s * 3, 1, 0, 0, TAU); ctx.fill(); });
}

export const litterMap = () => sheet('litter', 512, 512, litter);

// The ground: one sheet from the middle out to the beach, coloured by what is there. `patches` are
// { x, z, r, kind: 'mud' | 'dirt' | 'moss' | 'rock' }, worn into it with ragged edges. `open` lists bearings
// (0 is south) where the hills round the rim drop away to the sea.
export function islandFloor({ patches = [], open = [], seed = 1 } = {}) {
  const pos = []; const col = []; const uv = []; const idx = [];
  const rings = 66; const spokes = 132;
  const MOSS = lin(0x5c8a35); const DEEP = lin(0x2f5a26); const GOLD = lin(0x8f9c45); const SAND = lin(0xe2cd98); const WET = lin(0xa98f62); const kinds = { mud: lin(0x5f4a30), dirt: lin(0xa58a5a), moss: lin(0x6fa03a), rock: lin(0x8d8878) };
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= spokes; i++) {
    const a = (i / spokes) * TAU; const dx = Math.sin(a); const dz = Math.cos(a); const edge = shore(dx, dz) + 12; const f = j / rings; const r = f ** 0.8 * edge; const x = dx * r; const z = dz * r;
    const land = edge - 12 - r; // feet to the water's edge
    const n = smoothNoise3(x * 0.03 + 9, 1, z * 0.03 + seed); const m = smoothNoise3(x * 0.11, 5, z * 0.11); const fine = smoothNoise3(x * 0.4, 8, z * 0.4);
    // The valley's rim: low hills under the jungle, and none on the beach.
    const bearing = Math.atan2(x, z); let rim = sstep(r, 172, 206) * (1 - Math.exp(-((bearing / 0.95) ** 4))); for (const q of open) rim *= 1 - Math.exp(-((Math.atan2(Math.sin(bearing - q), Math.cos(bearing - q)) / 0.4) ** 4));
    pos.push(x, ISLAND_FLOOR + rim * (7 + 9 * n) - 0.5 * sstep(-land, 0, 12), z); uv.push(x / 8.5, z / 8.5);
    const c = [0, 0, 0]; for (let k = 0; k < 3; k++) c[k] = mix(mix(MOSS[k], DEEP[k], sstep(n, 0.42, 0.72)), GOLD[k], sstep(m, 0.55, 0.85) * 0.6);
    for (const p of patches) { const d = Math.hypot(x - p.x, z - p.z) / p.r + (m - 0.5) * 0.5 + (fine - 0.5) * 0.25; mixInto(c, kinds[p.kind] ?? kinds.dirt, (1 - sstep(d, 0.62, 1.05)) * (p.k ?? 0.9)); }
    const beach = Math.exp(-((Math.atan2(x, z) / 0.72) ** 4));
    mixInto(c, SAND, beach * (1 - sstep(land + (m - 0.5) * 16, 14, 34))); mixInto(c, WET, (1 - sstep(land + (fine - 0.5) * 3, 0, 7)) * 0.85);
    const k = 1.75 * (0.86 + 0.28 * fine); col.push(c[0] * k, c[1] * k, c[2] * k);
    if (j < rings && i < spokes) { const A = j * (spokes + 1) + i; const B = A + spokes + 1; idx.push(A, B, A + 1, A + 1, B, B + 1); }
  }
  const map = sheet('litter', 512, 512, litter);
  const g = new THREE.Group(); g.name = 'island-floor';
  g.add(still(mesh(geometryOf(pos, col, uv, idx), standard({ vertexColors: true, map, bumpMap: map, bumpScale: 1.5, roughness: 0.97 }))));
  return scenery(g);
}

const waves = () => sheet('waves', 256, 256, (ctx, w, h) => texels(ctx, w, h, (u, v) => { const n = 1 - Math.abs(tiled(u, v, 3.2) * 2 - 1); const q = 1 - Math.abs(tiled(u, v, 6.5, 7) * 2 - 1); const k = 160 + 80 * n * q + 30 * n; return [k, k, Math.min(255, k + 6)]; }));

export function islandSea({ far = 900 } = {}) {
  const pos = []; const col = []; const uv = []; const idx = []; const spokes = 96;
  const FOAM = lin(0xf2f6ee); const SHALLOW = lin(0x4fc0b4); const REEF = lin(0x2a93a4); const OPEN = lin(0x1f6485);
  const bands = [[-5, FOAM], [0.5, FOAM], [2.5, SHALLOW], [14, SHALLOW], [46, REEF], [130, OPEN], [330, OPEN], [far - 200, OPEN]];
  bands.forEach(([d, c], j) => { for (let i = 0; i <= spokes; i++) { const a = (i / spokes) * TAU; const dx = Math.sin(a); const dz = Math.cos(a); const w = j < 3 ? 1.6 * Math.sin(a * 41) + 1.1 * Math.sin(a * 23 + 1) : 0; const r = shore(dx, dz) + d + w; pos.push(dx * r, 0.3 - (j === 0 ? 0.34 : 0), dz * r); uv.push((dx * r) / 40, (dz * r) / 40); col.push(c[0] * 1.35, c[1] * 1.35, c[2] * 1.35); if (j < bands.length - 1 && i < spokes) { const A = j * (spokes + 1) + i; const B = A + spokes + 1; idx.push(A, B, A + 1, A + 1, B, B + 1); } } });
  const map = waves();
  const g = new THREE.Group(); g.name = 'island-sea';
  g.add(still(mesh(geometryOf(pos, col, uv, idx), standard({ vertexColors: true, map, bumpMap: map, bumpScale: 2.4, roughness: 0.22, metalness: 0 }))));
  return scenery(g);
}

// ---------------------------------------------------------------------------------------------
// Rock
// ---------------------------------------------------------------------------------------------
const stone = () => { const map = sheet('rock', 256, 256, (ctx, w, h) => texels(ctx, w, h, (u, v) => { const n = tiled(u, v, 3.4, 2); const crack = 1 - Math.exp(-(((tiled(u, v, 4.6, 9) - 0.5) / 0.035) ** 2)) * 0.55; const k = (130 + 90 * n + 44 * tiled(u, v, 12, 5)) * crack; return [k, k * 0.985, k * 0.95]; })); return standard({ vertexColors: true, map, bumpMap: map, bumpScale: 2.2, roughness: 0.94 }); };

// A low shelf of layered rock with moss on its top: a stage for the biggest animal on the island.
export function rockShelf({ width = 46, depth = 26, height = 2.4, seed = 1 } = {}) {
  const pos = []; const col = []; const uv = []; const idx = []; const spokes = 84;
  const profile = [[0, 1], [0.35, 1], [0.66, 1], [0.8, 0.99], [0.86, 0.9], [0.86, 0.9], [0.875, 0.66], [0.92, 0.62], [0.94, 0.36], [0.985, 0.32], [1.0, 0.02], [1.05, -0.16]];
  const PALE = lin(0xb9ab8c); const DARK = lin(0x6f6553); const MOSS = lin(0x6f9a3c); const DUST = lin(0xa8976c);
  profile.forEach(([f, y], j) => { for (let i = 0; i <= spokes; i++) {
    const a = (i / spokes) * TAU; const c = Math.cos(a); const s = Math.sin(a); const sq = (Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6) ** (-1 / 2.6);
    const wob = 1 + (smoothNoise3(c * 3 + seed, s * 3, j * 0.22) - 0.5) * 0.2 * sstep(f, 0.4, 0.8) + (smoothNoise3(c * 11, s * 11 + seed, j * 0.5) - 0.5) * 0.07 * sstep(f, 0.8, 0.9);
    const x = c * sq * f * (width / 2) * wob; const z = s * sq * f * (depth / 2) * wob; const n = smoothNoise3(x * 0.3, y * 3, z * 0.3 + seed);
    pos.push(x, y * height + (j > 1 && j < 5 ? (n - 0.5) * 0.16 : 0), z); if (j > 4) uv.push((i / spokes) * Math.round((width + depth) * 0.28), (y * height - f * 9) / 5); else uv.push(x / 6, z / 6); // the edge row is there twice, once for each
    const k3 = [0, 0, 0]; const top = j < 5; const e = smoothNoise3(x * 0.16 + 4, 3, z * 0.16); for (let k = 0; k < 3; k++) k3[k] = top ? mix(DUST[k], MOSS[k], sstep(e, 0.4, 0.62)) : mix(DARK[k], PALE[k], clamp01(0.25 + n * 0.8 - (j % 2) * 0.2));
    if (y < 0.2) mixInto(k3, MOSS, 0.45); col.push(k3[0] * 1.9, k3[1] * 1.9, k3[2] * 1.9);
    if (j < profile.length - 1 && i < spokes) { const A = j * (spokes + 1) + i; const B = A + spokes + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
  } });
  const g = new THREE.Group(); g.name = 'rock-shelf'; g.add(mesh(geometryOf(pos, col, uv, idx), stone())); return g;
}

// Boulders, split along flat planes and mossed on top. Radial, so shared corners stay together.
export function jungleRocks({ count = 6, spread = 9, scale = 1, seed = 23 } = {}) {
  const rng = seededRandom(seed * 131 + 7); const parts = []; const GREY = lin(0x8f8a7a); const DARK = lin(0x57544a); const MOSS = lin(0x6f9a3c);
  for (let i = 0; i < count; i++) {
    const size = (i ? randomIn(rng, 0.5, 1.7) : 2.6) * scale; const a = i * 2.4 + rng(); const d = i ? Math.sqrt((i + 0.6) / count) * spread : 0; const g = new THREE.SphereGeometry(1, 20, 13); const p = g.attributes.position; const uv = g.attributes.uv; const col = [];
    const cuts = []; for (let k = 0; k < 11; k++) { const y = 1 - (2 * (k + 0.5)) / 11; const q = k * 2.39996 + rng() * 0.9; const r = Math.sqrt(1 - y * y); cuts.push([Math.cos(q) * r, y, Math.sin(q) * r, randomIn(rng, 0.68, 0.92)]); }
    const sx = randomIn(rng, 0.95, 1.4); const sy = randomIn(rng, 0.6, 0.85); const sz = randomIn(rng, 0.75, 1.05);
    for (let v = 0; v < p.count; v++) { const x = p.getX(v); const y = p.getY(v); const z = p.getZ(v); let r = 1; for (const c of cuts) { const f = x * c[0] + y * c[1] + z * c[2]; if (f > 0.05) r = Math.min(r, c[3] / f); } r *= 1 + 0.07 * (smoothNoise3(x * 3 + i * 7, y * 3, z * 3) - 0.5); p.setXYZ(v, x * r * sx * size, y * r * sy * size, z * r * sz * size); uv.setXY(v, (x * r * sx * size + z * size) / 4, (y * r * size) / 4 + z * 0.1); }
    g.computeVertexNormals(); const N = g.attributes.normal; for (let v = 0; v < 13 + 1; v++) { const A = v * 21; const B = A + 20; const nx = N.getX(A) + N.getX(B); const ny = N.getY(A) + N.getY(B); const nz = N.getZ(A) + N.getZ(B); const l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(A, nx / l, ny / l, nz / l); N.setXYZ(B, nx / l, ny / l, nz / l); }
    for (let v = 0; v < p.count; v++) { const n = smoothNoise3(p.getX(v) * 0.9 + i, p.getY(v) * 0.9, p.getZ(v) * 0.9); const c = [0, 0, 0]; const m = sstep(N.getY(v) + (n - 0.5) * 1.1, 0.5, 0.85); for (let k = 0; k < 3; k++) c[k] = mix(mix(DARK[k], GREY[k], clamp01(0.2 + n)), MOSS[k], m) * 1.8; col.push(...c); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); parts.push({ geometry: g, keepColor: true, rotation: [0, rng() * TAU, 0], position: [Math.sin(a) * d, size * sy * 0.42, Math.cos(a) * d] });
  }
  const g = new THREE.Group(); g.name = 'jungle-rocks'; g.add(mesh(mergeParts(parts), stone())); return g;
}

// ---------------------------------------------------------------------------------------------
// The volcano, a few hundred feet out to sea behind the valley
// ---------------------------------------------------------------------------------------------
export function islandVolcano({ height = 170, radius = 210, seed = 4 } = {}) {
  const g = new THREE.Group(); g.name = 'island-volcano';
  const pos = []; const col = []; const uv = []; const idx = []; const spokes = 120; const rows = 44; const glow = [];
  const JUNGLE = lin(0x35602c); const GRASS = lin(0x6f8a3c); const ASH = lin(0x6b5a50); const CINDER = lin(0x3d3230); const RED = lin(0x8a4632);
  const crater = 0.105; // of the radius
  const flows = [[0.5, 0.085, 0.95], [1.35, 0.05, 0.62], [5.5, 0.05, 0.5]]; // bearing (0 is +Z), width, how far down
  const surf = (a, f) => {
    const t = clamp01((f - crater) / (1 - crater)); const c = Math.cos(a); const s = Math.sin(a);
    let y = (1 - t) ** 1.95 * 0.86 + (1 - t) * 0.14; const gully = Math.abs(Math.sin(a * 13 + 3 * smoothNoise3(c * 3, s * 3, f * 4)));
    y -= (0.055 * gully + 0.05 * smoothNoise3(c * 6 + 2, s * 6, f * 7)) * Math.sin(Math.min(1, t * 1.6) * Math.PI) ** 0.7;
    if (f < crater) y = 1 - 0.09 * (1 - (f / crater) ** 2) - 0.02;
    y += 0.03 * (smoothNoise3(c * 2.4, s * 2.4, 7) - 0.5) * (1 - t); return y;
  };
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= spokes; i++) {
    const a = (i / spokes) * TAU; const f = (j / rows) ** 1.35; const wob = 1 + 0.12 * (smoothNoise3(Math.cos(a) * 2 + seed, Math.sin(a) * 2, 1) - 0.5) * 2 * f; const y = surf(a, f); const x = Math.sin(a) * f * radius * wob; const z = Math.cos(a) * f * radius * wob;
    pos.push(x, y * height - (f === 1 ? 6 : 0), z); uv.push((i / spokes) * 26, f * 16);
    const n = smoothNoise3(x * 0.05, y * 9, z * 0.05); const k3 = [0, 0, 0]; const up = y + (n - 0.5) * 0.24;
    for (let k = 0; k < 3; k++) k3[k] = mix(mix(JUNGLE[k], GRASS[k], sstep(up, 0.14, 0.34)), ASH[k], sstep(up, 0.3, 0.52));
    mixInto(k3, CINDER, sstep(up, 0.56, 0.8)); mixInto(k3, RED, sstep(up, 0.8, 0.98) * 0.55);
    const q = 1.9 * (0.8 + 0.4 * n); col.push(k3[0] * q, k3[1] * q, k3[2] * q);
    if (j < rows && i < spokes) { const A = j * (spokes + 1) + i; const B = A + spokes + 1; idx.push(A, B, A + 1, A + 1, B, B + 1); }
  }
  g.add(still(mesh(geometryOf(pos, col, uv, idx), stone())));
  // Lava: bright ribbons laid on the cone's own surface, orange at the vent and crusting to red.
  const HOT = lin(0xffd23c); const FIRE = lin(0xff6a12); const CRUST = lin(0x8c1a08);
  for (const [a0, wide, down] of flows) {
    const P = []; const C = []; const U = []; const I = []; const n = 34;
    for (let j = 0; j <= n; j++) { const t = j / n; const f = mix(crater * 0.7, crater + (1 - crater) * down * 0.62, t); const a = a0 + 0.12 * Math.sin(t * 7 + a0 * 3) * t; const w = (wide * (0.55 + 0.5 * Math.sin(t * 19 + a0) ** 2) * (1 - t * 0.55) * crater * 3.2) / Math.max(f * 2.2, crater); const wob = (q) => 1 + 0.12 * (smoothNoise3(Math.cos(q) * 2 + seed, Math.sin(q) * 2, 1) - 0.5) * 2 * f;
      for (const s of [-1, 0, 1]) { const q = a + s * w; P.push(Math.sin(q) * f * radius * wob(q), (surf(q, f) + (s ? 0.004 : 0.011)) * height, Math.cos(q) * f * radius * wob(q)); const c = [0, 0, 0]; for (let k = 0; k < 3; k++) c[k] = mix(mix(HOT[k], FIRE[k], sstep(t, 0, 0.35)), CRUST[k], clamp01(sstep(t, 0.45, 1) + (s ? 0.35 : 0))); C.push(...c); U.push((s + 1) / 2, t * 9); }
      if (j < n) for (const s of [0, 1]) { const A = j * 3 + s; I.push(A, A + 3, A + 1, A + 1, A + 3, A + 4); } }
    glow.push({ geometry: geometryOf(P, C, U, I), keepColor: true });
  }
  const pool = new THREE.CircleGeometry(radius * crater * 0.86, 24); pool.rotateX(-Math.PI / 2); pool.translate(0, height * 0.925, 0); glow.push({ geometry: pool, color: 0xff8a1e });
  const fire = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); g.add(still(mesh(mergeParts(glow), fire)));

  // Smoke: soft puffs that climb, spread and lean on the wind. Each fades by turning the sky's own colour.
  const N = 48; const at = new Float32Array(N * 12); const hue = new Float32Array(N * 12); const suv = []; const sidx = [];
  for (let i = 0; i < N; i++) { const u = (i % 2) * 0.5; suv.push(u, 0, u + 0.5, 0, u + 0.5, 1, u, 1); sidx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const sg = new THREE.BufferGeometry(); const sp = new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage); const sc = new THREE.BufferAttribute(hue, 3).setUsage(THREE.DynamicDrawUsage);
  sg.setAttribute('position', sp); sg.setAttribute('color', sc); sg.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(N * 12).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2)); sg.setIndex(sidx);
  sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(-height * 0.4, height * 1.7, 0), height * 2);
  const puff = sheet('puff', 512, 256, (ctx) => { ctx.clearRect(0, 0, 512, 256); const rng = seededRandom(9); for (let c = 0; c < 2; c++) for (let i = 0; i < 70; i++) { const a = rng() * TAU; const d = rng() ** 0.7 * 66; const x = c * 256 + 128 + Math.cos(a) * d; const y = 128 + Math.sin(a) * d; const r = 26 + rng() * 34; const q = ctx.createRadialGradient(x, y, 0, x, y, r); const v = 200 + rng() * 55; q.addColorStop(0, `rgba(${v},${v},${v},.24)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); ctx.fillStyle = q; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } }, { wrap: false });
  const smoke = still(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: puff, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.92 }))); g.add(smoke);
  const DARK = lin(0x5d5350); const LIT = lin(0xd9cbc0); const SKY = lin(0xbfd9e0); const WARM = lin(0xd06a34);
  let t = 40; let rx = 1; let rz = 0;
  const drift = () => {
    for (let i = 0; i < N; i++) {
      const life = (t * 0.022 + i / N) % 1; const e = i * 2.4; const up = life ** 0.72; const size = height * (0.13 + 0.5 * life) * (0.85 + 0.3 * Math.sin(e * 3)) * sstep(life, 0, 0.05);
      const cx = -height * 1.25 * life ** 1.5 + Math.sin(e + life * 5) * height * 0.09 * (0.3 + life); const cy = height * 0.93 + up * height * 1.05; const cz = Math.cos(e * 1.7 + life * 4) * height * 0.09 * (0.3 + life);
      const w = size; const fade = sstep(life, 0.45, 1); const lit = 0.35 + 0.4 * Math.sin(e * 5) ** 2;
      for (let q = 0; q < 4; q++) { const sx = q === 1 || q === 2 ? w : -w; const sy = q > 1 ? w : -w; const o = (i * 4 + q) * 3; at[o] = cx + rx * sx; at[o + 1] = cy + sy; at[o + 2] = cz + rz * sx; const top = q > 1 ? 0.35 : 0; for (let k = 0; k < 3; k++) { const base = mix(mix(DARK[k], LIT[k], clamp01(lit + top)), WARM[k], (1 - sstep(life, 0, 0.13)) * (q > 1 ? 0.3 : 0.8)); hue[o + k] = mix(base, SKY[k], fade * 0.92); } }
    }
    sp.needsUpdate = true; sc.needsUpdate = true;
  };
  drift(); let beat = 0;
  g.userData.tick = { update(dt, camera) { if (camera) { const e = smoke.matrixWorld.elements; const x = camera.position.x - e[12]; const z = camera.position.z - e[14]; const l = Math.hypot(x, z) || 1; const a = z / l; const b = -x / l; const c = Math.cos(g.rotation.y); const s = Math.sin(g.rotation.y); rx = a * c - b * s; rz = a * s + b * c; } if (reducedMotion()) return; t += Math.min(dt, 0.1); if (beat++ % 2 === 0) drift(); } };
  return scenery(g);
}

// ---------------------------------------------------------------------------------------------
// The lagoon
// ---------------------------------------------------------------------------------------------
export function dinoLagoon({ width = 96, depth = 74, seed = 2 } = {}) {
  const g = new THREE.Group(); g.name = 'dino-lagoon'; const spokes = 96; const rng = seededRandom(seed * 77);
  const rim = (a) => 1 + 0.1 * Math.sin(a * 2 + seed) + 0.07 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7);
  const at = (a, f) => [Math.cos(a) * (width / 2) * f * rim(a), Math.sin(a) * (depth / 2) * f * rim(a)];
  // Banks: mud up out of the water, over a lip, and down into the ground.
  const pos = []; const col = []; const uv = []; const idx = []; const MUD = lin(0x4a3a26); const WETMUD = lin(0x2f261a); const EARTH = lin(0x7a6440); const FLOOR = lin(0x5f4a30);
  const rows = [[0.9, 0.04, WETMUD], [0.965, 0.3, WETMUD], [0.99, 0.5, MUD], [1.04, 0.74, EARTH], [1.09, 0.6, MUD], [1.18, 0.12, FLOOR]];
  rows.forEach(([f, y, c], j) => { for (let i = 0; i <= spokes; i++) { const a = (i / spokes) * TAU; const [x, z] = at(a, f); const n = smoothNoise3(x * 0.3, j, z * 0.3); pos.push(x, y + (n - 0.5) * 0.3 * (j > 1 && j < 5 ? 1 : 0), z); uv.push(x / 7, z / 7); const k = 1.8 * (0.75 + 0.5 * n); col.push(c[0] * k, c[1] * k, c[2] * k); if (j < rows.length - 1 && i < spokes) { const A = j * (spokes + 1) + i; const B = A + spokes + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); } } });
  const map = sheet('litter', 512, 512, litter); const bank = mesh(geometryOf(pos, col, uv, idx), standard({ vertexColors: true, map, bumpMap: map, bumpScale: 1.4, roughness: 0.82 })); bank.castShadow = false; g.add(bank);
  // Water: the sky lies in it from a low eye, green shallows show through nearer.
  const wp = []; const wc = []; const wu = []; const wi = []; const DEEP = lin(0x1d5a5c); const MID = lin(0x3f8a7c); const EDGE = lin(0x8a9a5c); const bands = [0, 0.3, 0.6, 0.82, 0.93, 0.985];
  bands.forEach((f, j) => { for (let i = 0; i <= spokes; i++) { const a = (i / spokes) * TAU; const [x, z] = at(a, f); wp.push(x, 0.34, z); wu.push(x / 26, z / 26); const c = [0, 0, 0]; for (let k = 0; k < 3; k++) c[k] = mix(mix(DEEP[k], MID[k], sstep(f, 0.3, 0.82)), EDGE[k], sstep(f, 0.82, 1)) * 1.4; wc.push(...c); if (j < bands.length - 1 && i < spokes) { const A = j * (spokes + 1) + i; const B = A + spokes + 1; wi.push(A, A + 1, B, A + 1, B + 1, B); } } });
  const ripple = waves(); g.add(still(mesh(geometryOf(wp, wc, wu, wi), standard({ vertexColors: true, map: ripple, bumpMap: ripple, bumpScale: 1.1, roughness: 0.12 }))));
  // Lily pads and rings on the water where something has just come up for air.
  const pads = []; for (let i = 0; i < 46; i++) { const a = rng() * TAU; const f = randomIn(rng, 0.62, 0.9); const [x, z] = at(a, f); const r = randomIn(rng, 0.7, 1.7); const p = new THREE.CylinderGeometry(r, r * 0.9, 0.07, 14, 1, false, rng() * TAU, TAU * 0.93); p.translate(x, 0.39, z); pads.push({ geometry: p, color: [0x5a8a3a, 0x6f9a44, 0x47782f, 0x8a8a40][i % 4] }); if (i % 6 === 0) for (let k = 0; k < 9; k++) { const q = (k / 9) * TAU; const petal = new THREE.SphereGeometry(1, 6, 5); petal.scale(0.12, 0.05, 0.3); petal.translate(0, 0, 0.24); petal.rotateX(k % 2 ? -0.95 : -0.5); petal.rotateY(q); petal.translate(x, 0.5, z); pads.push({ geometry: petal, color: k % 2 ? 0xf6dfe6 : 0xeec4d2 }); } }
  g.add(mesh(mergeParts(pads), standard({ vertexColors: true, roughness: 0.55 })));
  const rings = []; const ringMat = new THREE.MeshBasicMaterial({ color: 0xd9efe8, transparent: true, opacity: 0.34, depthWrite: false });
  for (let i = 0; i < 3; i++) { const r = still(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2), ringMat)); const [x, z] = at(1.1 + i * 1.5, 0.35 + 0.15 * i); r.position.set(x, 0.42, z); rings.push(r); g.add(r); }
  let t = 0; const move = () => rings.forEach((r, i) => { const u = (t * 0.22 + i / 3) % 1; const k = 0.4 + u * 7; r.scale.set(k, 1, k); r.visible = u < 0.9; }); move();
  g.userData.tick = { update(dt) { if (reducedMotion()) return; t += Math.min(dt, 0.1); move(); } };
  return g;
}

// ---------------------------------------------------------------------------------------------
// In the air
// ---------------------------------------------------------------------------------------------
// Pterosaurs on slow rising circles, far up. One object, so it is scenery; the one to program is its own.
export function pterosaurFlock({ count = 3, radius = 46, height = 70, seed = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'pterosaur-flock'; const birds = [];
  for (let i = 0; i < count; i++) { const b = quetzalcoatlus({ scale: 0.8, seed: seed * 5 + i * 3.1, faces: 'z', detail: 'far' }); b.traverse((n) => { n.castShadow = false; }); const hub = new THREE.Group(); hub.add(b); g.add(hub); birds.push({ b, hub, r: radius * (1 - 0.2 * i), y: height + i * 9, w: (i % 2 ? -1 : 1) * (0.11 + 0.014 * i), a: i * 2.3 }); }
  let t = seed * 3; const move = () => birds.forEach(({ b, hub, r, y, w, a }) => { const q = a + t * w; hub.position.set(Math.cos(q) * r, y + 5 * Math.sin(t * 0.11 + a), Math.sin(q) * r * 0.8); const s = Math.sign(w); hub.rotation.y = Math.atan2(-Math.sin(q) * s, Math.cos(q) * s * 0.8); b.rotation.z = 0.3 * s; }); move();
  g.userData.tick = { update(dt, camera) { if (reducedMotion()) return; t += Math.min(dt, 0.1); move(); for (const { b } of birds) b.userData.tick.update(dt, camera); } };
  return scenery(g);
}

// Dragonflies over the water: long level dashes, a hover, a turn on the spot.
export function dragonflies({ count = 3, radius = 7, height = 3.2, seed = 1, size = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'dragonflies'; const HUE = [[0x1f8f9a, 0x0d3f58], [0xc0392b, 0x5a1a14], [0x4f9a3a, 0x1f4a24]]; const all = [];
  const film = sheet('fly-wing', 256, 64, (ctx, w, h) => { ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgb(206,226,226)'; ctx.beginPath(); ctx.moveTo(0, h * 0.42); ctx.bezierCurveTo(w * 0.3, 0, w * 0.9, 0, w, h * 0.36); ctx.bezierCurveTo(w * 0.95, h, w * 0.4, h, 0, h * 0.6); ctx.fill(); ctx.strokeStyle = 'rgba(40,46,40,.8)'; ctx.lineWidth = 1.3; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.quadraticCurveTo(w * 0.5, h * (0.04 + i * 0.13), w * (1 - i * 0.03), h * (0.3 + i * 0.09)); ctx.stroke(); } for (let i = 1; i < 26; i++) { ctx.beginPath(); ctx.moveTo((w * i) / 26, h * 0.1); ctx.lineTo((w * i) / 26 + 5, h * 0.9); ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1; } ctx.fillStyle = 'rgba(40,30,20,.9)'; ctx.fillRect(w * 0.87, h * 0.16, 12, 6); }, { wrap: false });
  const wingMat = standard({ map: film, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.35 }); const bodyMat = standard({ vertexColors: true, roughness: 0.3, metalness: 0.15 });
  for (let i = 0; i < count; i++) {
    const [A, B] = HUE[(i + seed) % 3]; const f = new THREE.Group(); g.add(f); const k = 0.55 * size;
    const parts = [{ geometry: tintVertices(tube([[0, 0, 0.1], [0, 0.02, -0.5], [0, 0, -1.25]], [0.05, 0.045, 0.03], { sides: 7, steps: 14, round: 1 }), (x, y, z, c) => { const q = lin(Math.sin(z * 26) > 0.4 ? B : A); c[0] = q[0]; c[1] = q[1]; c[2] = q[2]; }), keepColor: true }];
    const thorax = new THREE.SphereGeometry(0.13, 12, 9); thorax.scale(0.85, 0.95, 1.5); thorax.translate(0, 0.02, 0.15); parts.push({ geometry: thorax, color: A });
    for (const s of [1, -1]) { const eye = new THREE.SphereGeometry(0.1, 12, 9); eye.translate(s * 0.065, 0.05, 0.42); parts.push({ geometry: eye, color: 0x5a2a18 }); }
    const body = mesh(mergeParts(parts), bodyMat); body.scale.setScalar(k); f.add(body); const wings = [];
    for (const s of [1, -1]) { const pair = [0.24, 0.06].map((z) => { const w = new THREE.PlaneGeometry(1.05, 0.26).rotateX(-Math.PI / 2); w.translate(0.53, 0, 0); if (s < 0) w.rotateY(Math.PI); w.rotateY(s * (z > 0.1 ? 0.12 : -0.16)); w.translate(0, z > 0.1 ? 0.02 : 0, z); return { geometry: w }; }); const m = still(new THREE.Mesh(mergeParts(pair), wingMat)); m.position.set(0, 0.12, 0); body.add(m); wings.push([m, s]); }
    all.push({ f, wings, i });
  }
  let t = seed * 2; const P = (n, i) => { const q = Math.sin(n * 12.9898 + i * 78.233 + seed) * 43758.5453; return q - Math.floor(q); };
  const move = () => { for (const { f, wings, i } of all) { const T = 2.3 + i * 0.35; const n = Math.floor(t / T); const u = sstep((t / T) % 1, 0.25, 0.8); const spot = (m) => [Math.cos(P(m, i) * TAU) * radius * (0.3 + 0.7 * P(m + 0.5, i)), height + 1.8 * (P(m + 0.2, i) - 0.4), Math.sin(P(m, i) * TAU) * radius * (0.3 + 0.7 * P(m + 0.5, i))]; const a = spot(n); const b = spot(n + 1); f.position.set(mix(a[0], b[0], u), mix(a[1], b[1], u) + 0.06 * Math.sin(t * 5 + i), mix(a[2], b[2], u)); f.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]); f.rotation.x = 0.2 * Math.sin(u * Math.PI); for (const [m, s] of wings) m.rotation.z = s * 0.6 * Math.sin(t * 46 + i); } }; move();
  g.userData.tick = { update(dt) { if (reducedMotion()) return; t += Math.min(dt, 0.1); move(); } };
  return g;
}
