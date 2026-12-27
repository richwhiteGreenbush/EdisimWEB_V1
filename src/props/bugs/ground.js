import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom, relief } from '../../PropKit.js';
import { mergeParts, smoothed } from '../LoftKit.js';
import { Sculpt, polygonize, ellipsoidP, curveP, tube, lathe, tintVertices } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { marchers, posedAnt } from './ants.js';
import { Soup, at, Nearby, TAU, clamp, lerp, smooth, rgb, blend, scaled, soilTile, fbm } from './kit.js';

// What is underfoot, sixty times life size: the ant hill, the nest cut open, stones, twigs and water.

export const EARTH = { crust: rgb(0xb08a5c), mid: rgb(0x86643f), damp: rgb(0x5a4029), dark: rgb(0x2c1d12), hole: rgb(0x0d0805), sand: rgb(0xc9a878), stone: rgb(0x9b9186) };

// Four crumbs of soil. Displaced by DIRECTION, so corners that share a place move together.
export function crumbShapes(detail = 1, count = 4, rough = 0.24) {
  return Array.from({ length: count }, (_, k) => {
    const g = new THREE.IcosahedronGeometry(1, detail);
    const p = g.attributes.position; const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const r = 1 + rough * Math.sin(v.x * 3.1 + k * 1.7) * Math.cos(v.z * 2.7 + k) + rough * 0.55 * Math.sin(v.y * 5.3 + v.x * 4.1 + k * 2.3);
      p.setXYZ(i, v.x * r, v.y * r * 0.82, v.z * r);
    }
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    return smoothed(g, 1e-3);
  });
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const xf = (geometry, pos, rot = [0, 0, 0], size = [1, 1, 1]) => {
  _m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), typeof size === 'number' ? _s.setScalar(size) : _s.set(...size));
  return geometry.clone().applyMatrix4(_m);
};
const tone = (geometry, c) => tintVertices(geometry, (x, y, z, out) => { out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; });
// A crumb samples a patch of the soil tile rather than one texel of it.
const patchUV = (geometry, k, rng) => {
  const p = geometry.attributes.position, uv = new Float32Array(p.count * 2), u = rng(), v = rng();
  for (let i = 0; i < p.count; i++) { uv[i * 2] = u + p.getX(i) * k + p.getZ(i) * k * 0.6; uv[i * 2 + 1] = v + p.getY(i) * k + p.getZ(i) * k * 0.4; }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
};

// Lays a tile straight onto a surface along two of the axes, so its grains are round rather than combed.
const flatUV = (geometry, fn) => {
  const p = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) { const [a, b] = fn(p.getX(i), p.getY(i), p.getZ(i)); uv.setXY(i, a, b); }
  return geometry;
};

export const soilMaterial = (seed, extra = {}) => {
  const tile = soilTile(seed);
  return standard({ vertexColors: true, map: tile, bumpMap: tile, bumpScale: 2.2, roughness: 0.97, ...extra });
};

// ---------------------------------------------------------------------------
// The mound
// ---------------------------------------------------------------------------

/**
 * One solid mound of carried soil: a crater at the top, and a doorway at the foot of its +Z side big enough
 * to look into. `ramp` below is where that doorway's floor is, for whoever walks in and out of it.
 */
export function antHill({ radius = 34, height = 15, seed = 11, door = true } = {}) {
  const R = radius, H = height;
  const rng = seededRandom(seed);
  const cell = Math.max(0.55, R * 0.0235);
  const dr = clamp(R * 0.105, 2.6, 5); // the doorway's half width
  const surf = (x, z) => {
    const a = Math.atan2(x, z), r = Math.hypot(x, z);
    const edge = R * (1 + 0.05 * Math.sin(a * 3 + seed) + 0.035 * Math.sin(a * 5 + seed * 2));
    const q = Math.min(1, r / edge);
    const dome = H * Math.max(0, 1 - q ** 1.75) ** 1.55;
    const k = Math.min(1, dome / 3);
    return dome + k * ((fbm(x * 0.13 + seed, 1, z * 0.13) - 0.5) * H * 0.2 + (fbm(x * 0.42, 5, z * 0.42 + seed) - 0.5) * R * 0.045) - 0.35 * (1 - k);
  };
  const s = new Sculpt(cell);
  s.add({ f: (x, y, z) => Math.max((y - surf(x, z)) * 0.8, -1.6 - y), box: [-R * 1.1, -1.6, -R * 1.1, R * 1.1, H * 1.25, R * 1.1] }, EARTH.mid);
  s.sub(ellipsoidP([R * 0.03, H * 1.08, 0], [R * 0.13, H * 0.42, R * 0.13]), EARTH.hole, { k: R * 0.05, ck: R * 0.03 });
  const mouthZ = R * 0.9;
  if (door) {
    // Spoil banked round the doorway, then the tunnel bored through it.
    s.add(curveP([[-dr * 1.5, 0, mouthZ * 0.93], [-dr * 1.0, dr * 1.55, mouthZ * 0.86], [dr * 0.9, dr * 1.6, mouthZ * 0.86], [dr * 1.55, 0, mouthZ * 0.93]], [dr * 0.55, dr * 0.5, dr * 0.5, dr * 0.55]), EARTH.crust, { k: R * 0.06 });
    s.sub(curveP([[0, dr * 0.72, R * 1.12], [0, dr * 0.74, mouthZ * 0.9], [-dr * 0.5, dr * 0.9, R * 0.5], [-dr * 1.8, dr * 1.1, R * 0.26]], [dr * 1.02, dr * 0.94, dr * 0.9, dr * 0.8]), EARTH.dark, { k: 0.9, ck: 0.5 });
  }
  const parts = [];
  const body = polygonize(s, {
    uvScale: 0.085, normalH: 0.55, extraReach: cell * 2,
    tint: (x, y, z, nx, ny, nz, c) => {
      const n = fbm(x * 0.2, y * 0.2, z * 0.2 + seed), inTunnel = door && Math.abs(x + (z < R * 0.6 ? dr : 0)) < dr * 1.6 && y < dr * 2 && z < surfaceFront(x, y);
      if (inTunnel) {
        // Daylight gives out a few feet in.
        const depth = clamp((surfaceFront(x, y) - z) / (dr * 2.4), 0, 1);
        const k = blend(EARTH.damp, EARTH.hole, depth); c[0] = k[0]; c[1] = k[1]; c[2] = k[2]; return;
      }
      const rim = Math.hypot(x - R * 0.03, z);
      if (rim < R * 0.115 && y > H * 0.5) { const k = blend(EARTH.damp, EARTH.hole, clamp((R * 0.115 - rim) / (R * 0.06), 0, 1)); c[0] = k[0]; c[1] = k[1]; c[2] = k[2]; return; }
      let k = blend(EARTH.damp, EARTH.mid, smooth(n, 0.25, 0.6));
      k = blend(k, EARTH.crust, smooth(ny, 0.55, 0.95) * 0.55 * smooth(n, 0.35, 0.75));
      k = scaled(k, 0.86 + 0.22 * smooth(y, 0, H * 0.7));
      c[0] = k[0]; c[1] = k[1]; c[2] = k[2];
    },
  });
  function surfaceFront(x, y) { // where the flank is at this height, on the doorway's side
    let z = mouthZ * 1.02; for (let i = 0; i < 8 && surf(x, z) < y + 0.4; i++) z -= R * 0.03; return Math.min(z, mouthZ * 0.98);
  }
  const grain = 1 / 14;
  // Nobody sees the underside.
  const keep = [], index = body.index.array, py = body.attributes.position; for (let i = 0; i < index.length; i += 3) if (Math.max(py.getY(index[i]), py.getY(index[i + 1]), py.getY(index[i + 2])) > -0.9) keep.push(index[i], index[i + 1], index[i + 2]);
  body.setIndex(keep);
  parts.push({ geometry: flatUV(body, (x, y, z) => [(x + y * 0.25) * grain, (z + y * 0.25) * grain]), keepColor: true });

  // The crumbs it is made of, sitting on it. Thickest round the two openings, where they were put down last.
  const big = crumbShapes(1), small = crumbShapes(0, 5, 0.2);
  const n = Math.round(R * 11);
  for (let i = 0; i < n; i++) {
    let x, z;
    const pick = rng();
    if (pick < 0.16) { const a = rng() * TAU, q = R * (0.13 + rng() * 0.07); x = R * 0.03 + Math.cos(a) * q; z = Math.sin(a) * q; } else if (pick < 0.3 && door) { const a = -1.9 + rng() * 3.8, q = dr * (1.45 + rng() ** 2 * 1.5); x = Math.sin(a) * q; z = mouthZ + Math.cos(a) * q * 0.9; } else { const a = rng() * TAU, q = R * Math.sqrt(0.03 + rng() * 1.12); x = Math.cos(a) * q; z = Math.sin(a) * q; }
    if (door && Math.abs(x) < dr * 1.25 && z > R * 0.3) continue; // the way in stays clear
    const large = rng() < 0.22, r = large ? R * (0.014 + rng() * 0.014) : R * (0.006 + rng() * 0.009);
    const y = Math.max(0, surf(x, z)) + r * 0.32;
    const g = patchUV(xf((large ? big : small)[Math.floor(rng() * 4)], [x, y, z], [rng() * 3, rng() * 6, rng() * 3], r), 0.11, rng);
    const c = blend(rng() < 0.12 ? EARTH.stone : EARTH.mid, rng() < 0.5 ? EARTH.crust : EARTH.damp, rng() * 0.7);
    parts.push({ geometry: tone(g, scaled(c, 0.85 + rng() * 0.4)), keepColor: true });
  }
  // Bits of straw and dead grass, carried up with the rest.
  for (let i = 0; i < R * 2.6; i++) {
    const a = rng() * TAU, q = R * Math.sqrt(rng()) * 0.96, x = Math.cos(a) * q, z = Math.sin(a) * q;
    if (door && Math.abs(x) < dr * 1.5 && z > R * 0.3) continue;
    if (Math.hypot(x, z) < R * 0.17) continue;
    const l = R * (0.03 + rng() * 0.05), b = rng() * TAU, dx = Math.cos(b) * l, dz = Math.sin(b) * l;
    parts.push({ geometry: tube([[x - dx, Math.max(0, surf(x - dx, z - dz)) + 0.22, z - dz], [x + dx, Math.max(0, surf(x + dx, z + dz)) + 0.3, z + dz]], [R * 0.0045, R * 0.003], { sides: 4, steps: 1, round: 0, straight: true }), color: [0xc9ad6c, 0xa98c50, 0x8f7443][i % 3] });
  }
  return group(mesh(mergeParts(parts), soilMaterial(seed)));
}

// ---------------------------------------------------------------------------
// The nest, cut open
// ---------------------------------------------------------------------------

const ROOMS = [
  { x: -0.27, y: 0.7, w: 0.17, h: 0.085, label: 'NURSERY' },
  { x: 0.28, y: 0.66, w: 0.155, h: 0.08, label: 'GRANARY' },
  { x: -0.31, y: 0.34, w: 0.13, h: 0.07, label: 'MIDDEN' },
  { x: 0.07, y: 0.17, w: 0.225, h: 0.1, label: 'QUEEN’S CHAMBER' },
  { x: 0.36, y: 0.38, w: 0.1, h: 0.06, label: '' },
];

export function nestCutaway({ width = 46, height = 30, depth = 4, seed = 13 } = {}) {
  const W = width, H = height, D = Math.max(depth, 4) * 1.5, F = D / 2;
  const u = W / 46; // everything inside is drawn for a 46ft face
  const rng = seededRandom(seed);
  const g = group();
  const top = (x, z) => H * 0.93 + 1.5 * u * Math.exp(-((x + 0.01 * W) ** 2) / (30 * u * u)) * 1.6 + (fbm(x * 0.12 + seed, 2, z * 0.2) - 0.5) * 2.2 * u;
  const s = new Sculpt(0.72 * u);
  const side = (y, k) => W / 2 + (fbm(y * 0.16, k, seed) - 0.5) * 3.4 * u;
  s.add({
    f: (x, y, z) => {
      const face = F + (fbm(x * 0.2, y * 0.2, 3 + seed) - 0.5) * 0.7 * u;
      const back = F + (fbm(x * 0.1, y * 0.1, 9) - 0.5) * 2 * u;
      return Math.max((y - top(x, z)) * 0.9, -0.8 - y, (x - side(y, 1)) * 0.92, (-x - side(y, 7)) * 0.92, z - face, -z - back);
    },
    box: [-W * 0.56, -0.8, -F - 1.4, W * 0.56, H * 1.12, F + 0.6],
  }, EARTH.mid);
  const zc = F + 0.5 * u, rz = D * 0.86;
  const holeFloor = [];
  // The shaft from the surface, and the galleries off it. Each is [x, y] in fractions of the face.
  const GALLERIES = [
    [[-0.01, 1.06], [-0.005, 0.9], [0.02, 0.76], [-0.02, 0.6], [0.03, 0.44], [0.0, 0.28], [0.05, 0.19]],
    [[0.01, 0.8], [-0.08, 0.755], [-0.2, 0.69]],
    [[0.005, 0.72], [0.1, 0.7], [0.2, 0.655]],
    [[0.02, 0.45], [-0.1, 0.42], [-0.24, 0.335]],
    [[0.33, 0.63], [0.41, 0.52], [0.37, 0.4]],
    [[0.36, 0.37], [0.29, 0.27], [0.2, 0.18]],
  ];
  for (const line of GALLERIES) s.sub(curveP(line.map(([x, y]) => [x * W, y * H, zc - 0.4 * u]), 1.42 * u), EARTH.dark, { k: 0.5 * u, ck: 0.35 * u });
  for (const r of ROOMS) {
    const cx = r.x * W, cy = r.y * H, hw = r.w * W * 0.92, hh = r.h * H * 1.15, floor = cy - hh * 0.62;
    holeFloor.push(floor);
    const e = ellipsoidP([cx, cy, zc], [hw, hh, rz]);
    s.sub({ f: (x, y, z) => Math.max(e.f(x, y, z), floor + (fbm(x * 0.4, 1, z * 0.4) - 0.5) * 0.3 - y), box: e.box }, EARTH.dark, { k: 0.5 * u, ck: 0.35 * u });
  }
  const strata = (x, y, n) => {
    const t = y / H + (fbm(x * 0.07, 4, seed) - 0.5) * 0.12;
    let c = blend(rgb(0xd0ab78), rgb(0xb98a55), smooth(t, 0.12, 0.26));
    c = blend(c, rgb(0x9c6c3f), smooth(t, 0.42, 0.52));
    c = blend(c, rgb(0x66472c), smooth(t, 0.76, 0.86));
    return scaled(c, 0.78 + n * 0.5);
  };
  const block = polygonize(s, {
    uvScale: 0.1 / u, normalH: 0.5,
    tint: (x, y, z, nx, ny, nz, c) => {
      const n = fbm(x * 0.3, y * 0.3, z * 0.3);
      const inside = clamp((F - 0.4 * u - z) / (D * 0.62), 0, 1);
      const cut = Math.abs(x) < W * 0.47 && y < H * 0.93 && z > -F + 0.6 * u;
      let k = strata(x, y, n);
      if (cut && inside > 0) k = blend(scaled(k, 0.8), scaled(EARTH.dark, 1.1), smooth(inside, 0, 1) * 0.85);
      if (y > H * 0.86 && ny > 0.4) k = blend(k, rgb(0x6d7a34), smooth(n, 0.42, 0.62) * 0.8);
      c[0] = k[0]; c[1] = k[1]; c[2] = k[2];
    },
  });
  const earth = [{ geometry: flatUV(block, (x, y, z) => [(x + z * 0.8) * 0.085 / u, (y + z * 0.5) * 0.085 / u]), keepColor: true }];
  const inRoom = (x, y, pad) => ROOMS.some((r) => Math.hypot((x - r.x * W) / (r.w * W + pad), (y - r.y * H) / (r.h * H * 1.2 + pad)) < 1)
    || GALLERIES.some((line) => line.some(([gx, gy], i) => { if (!i) return false; const [ax, ay] = line[i - 1]; const bx = (gx - ax) * W, by = (gy - ay) * H; const t = clamp(((x - ax * W) * bx + (y - ay * H) * by) / (bx * bx + by * by), 0, 1); return Math.hypot(x - ax * W - bx * t, y - ay * H - by * t) < 1.5 * u + pad; }));
  // Stones in the subsoil, set into the face, more of them the deeper it goes.
  const stones = crumbShapes(2, 4, 0.16);
  for (let i = 0; i < 90; i++) {
    const y = H * (rng() ** 1.7) * 0.86, x = (rng() - 0.5) * W * 0.95, r = u * (0.25 + rng() ** 2 * 1.15);
    if (inRoom(x, y, r + 0.3 * u)) continue;
    const c = blend(EARTH.stone, rng() < 0.4 ? rgb(0xc7b59c) : rgb(0x77706a), rng());
    earth.push({ geometry: tone(patchUV(xf(stones[i % 4], [x, y, F - r * 0.42], [rng(), rng() * 6, rng()], [r * 1.25, r * 0.9, r * 0.8]), 0.03, rng), c), keepColor: true });
  }
  // Roots coming down through the topsoil.
  for (let i = 0; i < 15; i++) {
    let x = (rng() - 0.5) * W * 0.92; if (Math.abs(x) < 3 * u) x += 5 * u;
    const l = H * (0.1 + rng() * 0.24), drift = (rng() - 0.5) * 5 * u, y0 = H * 0.95, r = u * (0.12 + rng() * 0.2), z = F + 0.16 * u;
    earth.push({ geometry: tube([[x, y0, z - 0.5], [x + drift * 0.3, y0 - l * 0.35, z], [x + drift * 0.5, y0 - l * 0.7, z], [x + drift, y0 - l, z - 0.1]], [r, r * 0.8, r * 0.5, 0.01], { sides: 5, steps: 9 }), color: [0xcdb48a, 0xb2966a, 0xd8c6a2][i % 3] });
    for (let k = 0; k < 3; k++) { const t = 0.25 + k * 0.22, sx = k % 2 ? 1 : -1; earth.push({ geometry: tube([[x + drift * t * 0.7, y0 - l * t, z], [x + drift * t * 0.7 + sx * u * (0.6 + rng()), y0 - l * t - u * 0.7, z]], [r * 0.4, 0.01], { sides: 4, steps: 2, straight: true }), color: 0xcdb48a }); }
  }
  g.add(mesh(mergeParts(earth), soilMaterial(seed, { roughness: 1 })));

  // --- what is in the rooms ------------------------------------------------------------------------
  const floorOf = (i) => holeFloor[i] + 0.12 * u;
  const stuff = [];
  const add = (geometry, color) => stuff.push(Array.isArray(color) ? { geometry: tone(geometry, color), keepColor: true } : { geometry, color });
  const front = F - 1.1 * u;
  // Eggs, grubs and cocoons, sorted by age, as the nurses keep them.
  const egg = new THREE.SphereGeometry(0.3 * u, 7, 5); egg.scale(1.35, 0.9, 0.9);
  const cocoon = new THREE.SphereGeometry(0.62 * u, 12, 8); cocoon.scale(1.55, 0.86, 0.86);
  const grub = tube([[-0.8 * u, 0.36 * u, 0], [-0.35 * u, 0.52 * u, 0.1], [0.3 * u, 0.48 * u, 0.1], [0.78 * u, 0.62 * u, 0]], [0.22 * u, 0.42 * u, 0.4 * u, 0.16 * u], { sides: 9, steps: 14, section: (t) => { const k = 1 + 0.07 * Math.cos(t * 56); return [k, k]; } });
  const N = ROOMS[0], nx = N.x * W, ny = floorOf(0);
  for (let i = 0; i < 34; i++) { const row = i % 3, lay = Math.floor(i / 12); add(xf(egg, [nx - 5.6 * u + (i % 12) * 0.36 * u, ny + (0.28 + lay * 0.42) * u, front + (row - 1) * 0.5 * u], [0, rng() * 3, rng() * 0.5]), [0.93, 0.88, 0.76]); }
  for (let i = 0; i < 9; i++) add(xf(grub, [nx - 0.2 * u + (i % 3) * 1.7 * u, ny + (i > 5 ? 0.7 : 0) * u, front - 0.9 * u + Math.floor(i / 3) % 2 * 0.95 * u], [0, (rng() - 0.5) * 0.7, 0]), blend([0.9, 0.82, 0.66], [0.8, 0.68, 0.48], rng() * 0.6));
  for (let i = 0; i < 5; i++) add(xf(cocoon, [nx + 4.6 * u + (i % 2) * 0.9 * u, ny + (0.5 + Math.floor(i / 2) * 0.8) * u, front - 0.4 * u + (i % 2) * 0.5 * u], [0, 0.3 * (rng() - 0.5), 0.1]), blend([0.72, 0.52, 0.3], [0.82, 0.66, 0.42], rng()));
  // Seeds in the store, heaped.
  const G = ROOMS[1], gx = G.x * W, gy = floorOf(1);
  const seedShape = new THREE.SphereGeometry(0.62 * u, 8, 6); seedShape.scale(1.2, 0.86, 0.9);
  for (let i = 0; i < 44; i++) { const a = rng() * TAU, q = Math.sqrt(rng()) * 4.4 * u, hh = Math.max(0, 1 - q / (4.6 * u)); add(xf(seedShape, [gx + Math.cos(a) * q, gy + (0.4 + rng() * hh * 2.1) * u, front - 0.4 * u + Math.sin(a) * q * 0.24], [rng() * 3, rng() * 3, rng() * 3], 0.8 + rng() * 0.4), [rgb(0xc9974a), rgb(0xe0bd78), rgb(0x9a5f2c), rgb(0xd9a95c)][i % 4]); }
  // Husks and rubbish, a long way from both.
  const M = ROOMS[2], mx = M.x * W, my = floorOf(2);
  const bits = crumbShapes(0, 4, 0.3);
  for (let i = 0; i < 46; i++) { const a = rng() * TAU, q = Math.sqrt(rng()) * 3.8 * u; add(xf(bits[i % 4], [mx + Math.cos(a) * q, my + rng() * (1 - q / (4.2 * u)) * 1.7 * u + 0.15 * u, front - 0.3 * u + Math.sin(a) * q * 0.25], [rng() * 3, rng() * 3, 0], [u * (0.2 + rng() * 0.45), u * 0.18, u * (0.2 + rng() * 0.3)]), [rgb(0x6d5a44), rgb(0x3f342a), rgb(0x9b8564), rgb(0x54402c)][i % 4]); }
  // The queen, her newest eggs, and the workers who never leave her.
  const Q = ROOMS[3], qx = Q.x * W, qy = floorOf(3);
  const color = 0x8a4a24;
  stuff.push({ geometry: xf(posedAnt({ S: 1.35 * u, queen: true, color, cell: 0.1 }), [qx + 0.6 * u, qy, front - 0.3 * u], [0, Math.PI / 2 - 0.12, 0]), keepColor: true });
  for (let i = 0; i < 12; i++) add(xf(egg, [qx - 5.6 * u - (i % 5) * 0.42 * u, qy + (0.25 + Math.floor(i / 5) * 0.4) * u, front - 0.2 * u + (i % 3) * 0.4 * u], [0, rng() * 3, 0]), [0.93, 0.88, 0.76]);
  const still = [
    [0, 2.9, 0.3, -1.3, 1], [0, -7, 0.2, 1.2, 4], [1, -4.9, 0.1, 1.5, 2], [2, 3.6, 0.1, -1.5, 6], [3, 6.9, 0.4, -1.75, 3], [3, 2.6, 1.3, -2.6, 5], [4, 0.4, 0, -1.4, 8],
  ];
  for (const [room, dx, dz, yaw, wave] of still) stuff.push({ geometry: xf(posedAnt({ S: 0.62 * u, color, wave, phase: wave * 0.17, cell: 0.18 }), [ROOMS[room].x * W + dx * u, floorOf(room), front + (dz - 0.3) * u], [0, yaw, 0]), keepColor: true });
  const inside = standard({ vertexColors: true, roughness: 0.5 });
  const contents = mesh(mergeParts(stuff), inside); contents.castShadow = false;

  // Traffic on the main stair, down one side and up the other.
  const stair = [[-0.012, 0.99], [0.0, 0.865], [0.012, 0.735], [-0.022, 0.575], [0.022, 0.415], [0.0, 0.262]];
  const path = [...stair.map(([x, y]) => [x * W - 0.4 * u, front + 0.7 * u, y * H - 1.0 * u]), ...stair.slice().reverse().map(([x, y]) => [x * W + 0.4 * u, front - 0.7 * u, y * H - 1.0 * u])];
  const busy = marchers({ points: path, count: 7, S: 0.52 * u, speed: 1.9 * u, color, seed, cell: 0.18, material: inside });
  busy.object3D.traverse((n) => { n.castShadow = false; });
  const rooms = new Nearby(125, contents, busy.object3D); g.add(rooms);

  // Labels: one sheet of plates.
  const named = ROOMS.map((r, i) => ({ ...r, floor: holeFloor[i] })).filter((r) => r.label);
  const sheet = canvasTexture(640, 128 * named.length, (ctx, w) => {
    named.forEach((r, i) => {
      const y = i * 128;
      ctx.fillStyle = '#f6ecd6'; ctx.fillRect(0, y, w, 128); ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 8; ctx.strokeRect(7, y + 7, w - 14, 114);
      ctx.fillStyle = '#3a2918'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let px = 66; do { ctx.font = `600 ${px}px "Trebuchet MS", "Helvetica Neue", sans-serif`; px -= 2; } while (ctx.measureText(r.label).width > w - 60);
      ctx.fillText(r.label, w / 2, y + 68);
    });
  });
  const plates = named.map((r, i) => {
    const b = new THREE.BoxGeometry(8.2 * u, 1.64 * u, 0.16 * u), uv = b.attributes.uv;
    const lo = 1 - (i + 1) / named.length, hi = 1 - i / named.length;
    for (let k = 0; k < uv.count; k++) { const face = Math.floor(k / 4) === 4; uv.setXY(k, face ? uv.getX(k) : 0.01, face ? lerp(lo, hi, uv.getY(k)) : hi - 0.02); }
    return { geometry: b, color: 0xffffff, position: [r.x * W, r.floor - 1.35 * u, F + 0.42 * u] };
  });
  const labels = mesh(mergeParts(plates), standard({ map: sheet, emissiveMap: sheet, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.8 }));
  labels.castShadow = false;
  g.add(labels);
  g.userData.tick = { update(dt, camera) {
    if (rooms.look(camera) && !reducedMotion()) busy.update(Math.min(dt, 0.1));
  } };
  return g;
}

// ---------------------------------------------------------------------------
// Stones, twigs, water and what lies about
// ---------------------------------------------------------------------------

const PEBBLE = [0x9d9488, 0xb8a78c, 0x85807a, 0xc9bca6, 0x8e7262, 0xa8a49e].map(rgb);

export function pebbleField({ spread = 16, count = 7, size = 6, seed = 47 } = {}) {
  const rng = seededRandom(seed), shapes = crumbShapes(size > 7 ? 3 : 2, 4, 0.13), grit = crumbShapes(0, 4, 0.18), parts = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU, r = Math.sqrt(rng()) * spread, s = size * (0.5 + rng() * 0.8) * 0.52, c = PEBBLE[Math.floor(rng() * PEBBLE.length)], sx = 0.85 + rng() * 0.5, sy = 0.62 + rng() * 0.25, sz = 0.85 + rng() * 0.4;
    const g = patchUV(xf(shapes[i % 4], [Math.cos(a) * r, s * sy * 0.55, Math.sin(a) * r], [rng() * 0.4, rng() * 6, rng() * 0.4], [s * sx, s * sy, s * sz]), 0.05, rng);
    const band = 0.7 + rng() * 1.4, on = rng() < 0.45;
    tintVertices(g, (x, y, z, out) => { const n = fbm(x * 0.35 + seed, y * 0.35, z * 0.35), q = on && Math.abs(Math.sin(y * band + x * 0.4 + n * 3)) > 0.93 ? 1.35 : 1, k = (0.72 + n * 0.55) * q * (0.75 + 0.25 * smooth(y, 0, s)); out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k; });
    parts.push({ geometry: g, keepColor: true });
    // Grit gathered round each one.
    for (let j = 0; j < 7; j++) { const b = rng() * TAU, d = s * (1.1 + rng() * 0.6), k = size * (0.03 + rng() * 0.05); parts.push({ geometry: tone(patchUV(xf(grit[j % 4], [Math.cos(a) * r + Math.cos(b) * d, k * 0.4, Math.sin(a) * r + Math.sin(b) * d], [rng() * 3, rng() * 3, 0], k), 0.1, rng), scaled(PEBBLE[j % 6], 0.9)), keepColor: true }); }
  }
  return group(mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.78, ...relief('stone', { seed, repeat: 2, strength: 0.7 }) })));
}

const barkTile = (seed) => { const t = canvasTexture(256, 512, (ctx, W, H) => {
  const rng = seededRandom(seed); ctx.fillStyle = '#c9b8a2'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) { const x = rng() * W, y = rng() * H, l = 20 + rng() * 110, w = 1.5 + rng() * 5; ctx.strokeStyle = rng() < 0.6 ? `rgba(62,44,28,${0.2 + rng() * 0.45})` : `rgba(255,246,228,${0.1 + rng() * 0.3})`; ctx.lineWidth = w; for (const o of [0, -H, H]) { ctx.beginPath(); ctx.moveTo(x, y + o); ctx.quadraticCurveTo(x + (rng() - 0.5) * 18, y + l / 2 + o, x + (rng() - 0.5) * 12, y + l + o); ctx.stroke(); } }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** A fallen twig. A felled tree, from down here, and the obvious thing to build a bridge out of. */
export function twig({ length = 54, thickness = 2.6, seed = 43 } = {}) {
  const rng = seededRandom(seed), s = new Soup(), L = length, T = thickness, bark = rgb(0x8a6c4c), dark = rgb(0x5c4530), lichen = rgb(0xa9b87c);
  const hue = (o) => (t) => { const n = fbm(t * 9 + o, 2, seed); return blend(blend(dark, bark, n * 1.4), lichen, smooth(n, 0.62, 0.7) * 0.8); };
  const pts = [], radii = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([(rng() - 0.5) * L * 0.05, T * (0.92 + 0.12 * Math.sin(i * 2)), (t - 0.5) * L]); radii.push(T * (1 - t * 0.5) * (0.92 + rng() * 0.16)); }
  s.stalk(pts, radii, { sides: 16, steps: 40, color: hue(0), uv: (q, t) => [q * 2, t * 4] });
  for (const [k, f] of [[0, -1], [6, 1]]) { const [x, y, z] = pts[k], r = radii[k]; const disc = new THREE.CircleGeometry(1, 20); s.add(disc, rgb(0xd9bd8c), at(x, y, z + f * 0.03, 0, f > 0 ? 0 : Math.PI, 0, r * 0.98)); s.add(disc, rgb(0xa8834e), at(x, y, z + f * 0.05, 0, f > 0 ? 0 : Math.PI, 0, r * 0.3)); }
  for (let i = 0; i < 3; i++) { const t = 0.24 + i * 0.24, a = 0.5 + i * 2.3 + rng() * 0.5, l = L * (0.17 + rng() * 0.09), x = pts[Math.round(t * 6)][0], cs = Math.cos(a), up = 0.4 + Math.abs(Math.sin(a)) * 0.6, z = (t - 0.5) * L; s.stalk([[x, T, z], [x + cs * l * 0.4, T * 1.1 + l * 0.28 * up, z + l * 0.32], [x + cs * l * 0.7, T + l * 0.6 * up, z + l * 0.75]], [T * 0.46, T * 0.3, T * 0.14], { sides: 9, steps: 12, color: hue(i + 3), uv: (q, u) => [q, u * 2] }); const tip = [x + cs * l * 0.7, T + l * 0.6 * up, z + l * 0.75]; s.add(new THREE.SphereGeometry(1, 9, 7), rgb(0x9a4a34), at(tip[0], tip[1], tip[2], 0.6, 0, 0, [T * 0.24, T * 0.42, T * 0.24])); }
  const map = barkTile(seed);
  return group(mesh(s.geometry(), standard({ vertexColors: true, map, bumpMap: map, bumpScale: 1.8, roughness: 0.95 })));
}

/**
 * A bead of water sitting on the soil in a dome. What you see in it is the meadow upside down, as in any real
 * drop: bright sky along the bottom, dark grass hanging from the top.
 */
export function waterDrop({ radius = 13, seed = 59 } = {}) {
  const R = radius, g = group(), rng = seededRandom(seed);
  // Heavier than its own skin can hold round, so it is wider than it is tall, and tucks in at the foot.
  const prof = [[R * 0.86, 0.03], [R * 0.95, R * 0.09], [R, R * 0.22], [R * 0.985, R * 0.36], [R * 0.92, R * 0.52], [R * 0.79, R * 0.67], [R * 0.6, R * 0.785], [R * 0.36, R * 0.86], [R * 0.16, R * 0.885], [0.001, R * 0.89]];
  const dome = lathe(prof, 64); dome.computeVertexNormals();
  const p = dome.attributes.position, uv = dome.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) / (R * 0.89));
  const map = canvasTexture(1024, 512, (ctx, W, H) => {
    const sky = ctx.createLinearGradient(0, H, 0, 0); sky.addColorStop(0, '#5d7a86'); sky.addColorStop(0.05, '#e8f8ff'); sky.addColorStop(0.2, '#bfe6f6'); sky.addColorStop(0.45, '#86c4dc'); sky.addColorStop(0.7, '#5e9ea8'); sky.addColorStop(1, '#a8dcea'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 150; i++) { const x = rng() * W, w = 7 + rng() * 18, l = H * (0.14 + rng() * 0.36), bend = (rng() - 0.5) * 60; for (const o of [-W, 0, W]) { ctx.fillStyle = `rgba(${40 + rng() * 40},${92 + rng() * 60},${46 + rng() * 20},0.34)`; ctx.beginPath(); ctx.moveTo(x - w + o, H * 0.2); ctx.quadraticCurveTo(x + o, H * 0.2 + l * 0.6, x + bend + o, H * 0.2 + l); ctx.quadraticCurveTo(x + w * 0.4 + o, H * 0.2 + l * 0.6, x + w + o, H * 0.2); ctx.fill(); } }
    const lid = ctx.createLinearGradient(0, 0, 0, H * 0.26); lid.addColorStop(0, 'rgba(214,244,252,1)'); lid.addColorStop(0.5, 'rgba(150,212,226,0.9)'); lid.addColorStop(1, 'rgba(120,190,200,0)'); ctx.fillStyle = lid; ctx.fillRect(0, 0, W, H * 0.26);
  });
  const water = mesh(dome, standard({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.32, roughness: 0.03, metalness: 0.08, transparent: true, opacity: 0.86 })); water.castShadow = false; g.add(water);
  // A window of light on its shoulder, and the bright pool it focuses on the ground on the far side from the sun.
  const spark = canvasTexture(128, 128, (ctx) => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 128, 128); const k = ctx.createRadialGradient(64, 64, 2, 64, 64, 62); k.addColorStop(0, '#fff'); k.addColorStop(0.45, '#cfe9f4'); k.addColorStop(0.62, '#31505c'); k.addColorStop(1, '#000'); ctx.fillStyle = k; ctx.fillRect(0, 0, 128, 128); });
  const lit = [], sun = Math.atan2(45, 125); // where the theme's sun stands
  const patch = (a, y0, y1, half) => { const n = 8, m = 6, P = [], U = [], I = []; const rAt = (y) => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][1]) return lerp(prof[i][0], prof[i + 1][0], (y - prof[i][1]) / (prof[i + 1][1] - prof[i][1])); return 0; }; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, j / m), b = a + (i / n - 0.5) * 2 * half, r = rAt(y) * 1.006 + 0.03; P.push(Math.sin(b) * r, y + 0.02, Math.cos(b) * r); U.push(i / n, j / m); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; I.push(o, o + 1, o + n + 2, o, o + n + 2, o + n + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); return q; };
  lit.push({ geometry: patch(sun, R * 0.5, R * 0.76, 0.34), color: 0xffffff }, { geometry: patch(sun + 0.62, R * 0.56, R * 0.66, 0.1), color: 0xbfd8e4 }, { geometry: patch(sun + Math.PI, R * 0.06, R * 0.3, 0.8), color: 0x8fb8c4 });
  const pool = new THREE.CircleGeometry(R * 0.62, 24); pool.rotateX(-Math.PI / 2); pool.scale(1, 1, 1.5); pool.rotateY(sun); lit.push({ geometry: pool, color: 0xb8a878, position: [-Math.sin(sun) * R * 1.25, 0.12, -Math.cos(sun) * R * 1.25] });
  const light = new THREE.Mesh(mergeParts(lit), new THREE.MeshBasicMaterial({ map: spark, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); light.raycast = () => {}; g.add(light);
  const wet = new Soup(); wet.sheet({ nu: 60, nv: 2, thick: 0, at: (u, v, out) => { const a = u * TAU, r = R * (0.8 + v * 0.34) * (1 + v * 0.05 * Math.sin(a * 7 + seed)); out.set(Math.cos(a) * r, 0.1 - v * 0.05, Math.sin(a) * r); }, color: (u, v) => blend(EARTH.dark, EARTH.damp, v) });
  const ring = mesh(wet.geometry(), standard({ vertexColors: true, roughness: 0.4 })); ring.castShadow = false; g.add(ring);
  // It trembles.
  let t = rng() * 9; g.userData.tick = { update(dt) { if (reducedMotion()) return; t += dt; const k = Math.sin(t * 2.3) * 0.006 + Math.sin(t * 5.1) * 0.003; water.scale.set(1 + k, 1 - k * 1.6, 1 - k * 0.4); light.scale.copy(water.scale); } };
  return g;
}

/**
 * The floor of the meadow: moss, seedlings, dry straw, seed husks and grit, so that no stretch of ground is bare.
 * `clear` is [x, z, r] circles to leave open: the path, the exhibits and the places people build.
 */
export function meadowFloor({ radius = 150, seed = 83, clear = [], tufts = 260, sprouts = 110, litter = 620 } = {}) {
  const rng = seededRandom(seed), R = radius, SECTORS = 6;
  // One soup per slice of the circle, so that what is behind you is not drawn.
  const slice = (x, z) => Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * SECTORS) % SECTORS;
  const greens = Array.from({ length: SECTORS }, () => new Soup()), dries = Array.from({ length: SECTORS }, () => []);
  const free = (x, z, pad = 0) => clear.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r + pad);
  const spot = (pad) => { for (let i = 0; i < 30; i++) { const a = rng() * TAU, q = R * Math.sqrt(rng()), x = Math.cos(a) * q, z = Math.sin(a) * q; if (free(x, z, pad)) return [x, z]; } return null; };
  const moss = [rgb(0x6f9a2c), rgb(0x8cb53a), rgb(0x557f28), rgb(0xa8b84a)];
  const beds = Array.from({ length: 34 }, () => spot(6)).filter(Boolean);
  for (let i = 0; i < tufts; i++) {
    // Most of it grows in beds; the rest is on its own.
    let x, z; if (i % 5 && beds.length) { const b = beds[i % beds.length]; x = b[0] + (rng() - 0.5) * 17; z = b[1] + (rng() - 0.5) * 17; if (!free(x, z, 1)) continue; } else { const p = spot(1); if (!p) continue; [x, z] = p; }
    const n = 6, h = 1.6 + rng() * 3.4, c = moss[Math.floor(rng() * 4)], green = greens[slice(x, z)];
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU + rng(), cs = Math.cos(a), sn = Math.sin(a), l = h * (0.6 + rng() * 0.6), w = 0.2 + rng() * 0.16, bow = l * (0.3 + rng() * 0.5); green.sheet({ nu: 2, nv: 3, thick: 0.03, at: (u, v, out) => { const e = (u - 0.5) * 2, q = w * (1 - v ** 1.6), r = 0.12 + bow * v * v; out.set(x + r * cs - e * q * sn, -0.1 + l * v * (1 - v * 0.18) + Math.abs(e) * q * 0.4, z + r * sn + e * q * cs); }, color: (u, v) => scaled(c, 0.6 + v * 0.7) }); }
  }
  for (let i = 0; i < sprouts; i++) {
    const p = spot(1.5); if (!p) continue; const [x, z] = p, h = 2.4 + rng() * 5, a = rng() * TAU, pairs = rng() < 0.5 ? 1 : 2, c = blend(rgb(0x5f9a34), rgb(0x9ac44e), rng()), lx = Math.cos(a) * h * 0.12, lz = Math.sin(a) * h * 0.12, green = greens[slice(x, z)];
    green.stalk([[x, -0.1, z], [x + lx, h, z + lz]], [0.12 + h * 0.012, 0.1], { sides: 4, steps: 1, color: blend(c, rgb(0xb0705a), 0.4) });
    for (let k = 0; k < pairs * 2; k++) { const b = a + k * Math.PI + (k > 1 ? Math.PI / 2 : 0), l = h * (k > 1 ? 0.3 : 0.42), cs = Math.cos(b), sn = Math.sin(b); green.sheet({ nu: 2, nv: 5, thick: 0.05, at: (u, v, out) => { const e = (u - 0.5) * 2, w = l * 0.32 * Math.sin(Math.PI * clamp(0.1 + v * 0.88, 0, 1)); out.set(x + lx + v * l * cs - e * w * sn, h + Math.sin(v * 2.2) * l * 0.22 + Math.abs(e) * w * 0.35 + (k > 1 ? 0.5 : 0), z + lz + v * l * sn + e * w * cs); }, color: () => c }); }
  }
  const grit = crumbShapes(0, 4, 0.22);
  for (let i = 0; i < litter; i++) {
    const p = spot(0.6); if (!p) continue; const [x, z] = p, kind = rng(), dry = dries[slice(x, z)];
    if (kind < 0.62) { const r = 0.14 + rng() ** 3 * 1.1; dry.push({ geometry: tone(xf(grit[i % 4], [x, r * 0.45, z], [rng() * 3, rng() * 6, 0], r), scaled(blend(PEBBLE[i % 6], EARTH.mid, rng() * 0.8), 0.8 + rng() * 0.3)), keepColor: true }); } else {
      const l = 1.6 + rng() * 6, a = rng() * TAU, c = [rgb(0xcdb274), rgb(0xa98a50), rgb(0x8a6a3c), rgb(0xd9c690)][i % 4], s = new Soup(); s.stalk([[x, 0.12, z], [x + Math.cos(a) * l * 0.5, 0.2 + rng() * 0.4, z + Math.sin(a) * l * 0.5], [x + Math.cos(a + 0.15) * l, 0.1, z + Math.sin(a + 0.15) * l]], [0.07, 0.13, 0.05], { sides: 4, steps: 3, color: c }); dry.push({ geometry: s.geometry(), keepColor: true });
    }
  }
  const g = group();
  const leafy = standard({ vertexColors: true, roughness: 0.6, emissive: 0x2a480c, emissiveIntensity: 0.6 }), gritty = standard({ vertexColors: true, roughness: 0.95 });
  // Moss stains under the beds, soft at the edge.
  const S = 1024, stain = canvasTexture(S, S, (ctx) => {
    ctx.clearRect(0, 0, S, S); const px = (v) => (v / (2 * R) + 0.5) * S;
    const blob = (x, z, r, c, a) => { for (let i = 0; i < 26; i++) { const b = rng() * TAU, q = Math.sqrt(rng()) * r, k = r * (0.16 + rng() * 0.32), cx = px(x + Math.cos(b) * q), cy = px(z + Math.sin(b) * q), w = (k / (2 * R)) * S, h = ctx.createRadialGradient(cx, cy, 0, cx, cy, w); h.addColorStop(0, `rgba(${c},${a})`); h.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = h; ctx.fillRect(cx - w, cy - w, w * 2, w * 2); } };
    for (const [x, z] of beds) blob(x, z, 13 + rng() * 9, `${84 + rng() * 26},${112 + rng() * 24},36`, 0.3);
    for (let i = 0; i < 60; i++) { const a = rng() * TAU, q = R * Math.sqrt(rng()); blob(Math.cos(a) * q, Math.sin(a) * q, 8 + rng() * 15, i % 2 ? '58,40,22' : '205,176,120', 0.12); }
  });
  const flat = new THREE.CircleGeometry(R, 40); flat.rotateX(-Math.PI / 2);
  const uv = flat.attributes.uv, q = flat.attributes.position; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / (2 * R) + 0.5, 0.5 - q.getZ(i) / (2 * R));
  const carpet = new THREE.Mesh(flat, standard({ map: stain, transparent: true, depthWrite: false, roughness: 1 })); carpet.receiveShadow = true; carpet.position.y = 0.03; carpet.renderOrder = -2;
  g.add(carpet);
  // Crumbs of soil too small to model, laid over everything at the scale of a step.
  const G = 512, crumbs = canvasTexture(G, G, (ctx) => {
    ctx.clearRect(0, 0, G, G);
    for (let i = 0; i < 2300; i++) {
      const x = rng() * G, y = rng() * G, r = 0.7 + rng() ** 5 * 6, sq = 0.6 + rng() * 0.4, tilt = rng() * 3, v = rng(), c = v < 0.45 ? `106,80,50` : v < 0.8 ? `178,148,102` : v < 0.93 ? `150,142,130` : `120,134,58`;
      for (const ox of [-G, 0, G]) for (const oy of [-G, 0, G]) { if (x + ox < -9 || x + ox > G + 9 || y + oy < -9 || y + oy > G + 9) continue; ctx.fillStyle = 'rgba(52,38,22,0.3)'; ctx.beginPath(); ctx.ellipse(x + ox + r * 0.3, y + oy + r * 0.35, r * 1.1, r * sq * 1.1, tilt, 0, TAU); ctx.fill(); ctx.fillStyle = `rgba(${c},0.7)`; ctx.beginPath(); ctx.ellipse(x + ox, y + oy, r, r * sq, tilt, 0, TAU); ctx.fill(); }
    }
  });
  crumbs.wrapS = crumbs.wrapT = THREE.RepeatWrapping;
  const layer = flat.clone(), w = layer.attributes.uv; for (let i = 0; i < w.count; i++) w.setXY(i, q.getX(i) / 21, q.getZ(i) / 21);
  const scatter = new THREE.Mesh(layer, standard({ map: crumbs, transparent: true, depthWrite: false, roughness: 1 })); scatter.receiveShadow = true; scatter.position.y = 0.045; scatter.renderOrder = -1; g.add(scatter);
  const slices = [];
  for (let i = 0; i < SECTORS; i++) {
    // Hung from the middle of its slice, which is what its distance is measured from.
    const a = ((i + 0.5) / SECTORS) * TAU - Math.PI, cx = Math.sin(a) * R * 0.6, cz = Math.cos(a) * R * 0.6, part = new Nearby(165); part.position.set(cx, 0, cz);
    for (const m of [greens[i].P.length && mesh(greens[i].geometry(), leafy), dries[i].length && mesh(mergeParts(dries[i]), gritty)]) if (m) { m.geometry.translate(-cx, 0, -cz); part.inside.add(m); }
    slices.push(part); g.add(part);
  }
  g.traverse((m) => { m.raycast = () => {}; m.castShadow = false; });
  g.userData.tick = { update(dt, camera) { for (const part of slices) part.look(camera); } };
  return g;
}

// ---------------------------------------------------------------------------
// The scent trail
// ---------------------------------------------------------------------------

// Dots of light that brighten one after another, so the line has a direction. It is a smell, so it casts nothing.
function scentDots(spots, color, seed) {
  const rng = seededRandom(seed), s = new Soup(), c = rgb(color), dot = new THREE.SphereGeometry(1, 10, 6), n = spots.length;
  for (const [x, z] of spots) { const r = 0.42 + rng() * 0.22; s.add(dot, c, at(x + (rng() - 0.5) * 0.6, 0.14, z + (rng() - 0.5) * 0.6, 0, 0, 0, [r * 1.4, r * 0.3, r * 1.4])); }
  const geometry = s.geometry(), glow = geometry.attributes.color, per = dot.attributes.position.count;
  glow.setUsage(THREE.DynamicDrawUsage);
  const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
  let t = 0;
  const light = () => {
    for (let i = 0; i < n; i++) { const k = 0.45 + 0.8 * Math.max(0, Math.sin(t * 1.6 - i * 0.42)) ** 3; for (let j = 0; j < per; j++) glow.setXYZ(i * per + j, c[0] * k, c[1] * k, c[2] * k); }
    glow.needsUpdate = true;
  };
  light();
  const g = group(m);
  g.userData.tick = { update(dt) { if (reducedMotion()) return; t += dt; light(); } };
  return g;
}

/** The dotted line an ant lays on its way home from food, which every ant that crosses it follows and adds to. */
export function pheromoneTrail({ length = 60, curve = 12, dots = 26, color = 0x9be8c8, seed = 17 } = {}) {
  return scentDots(Array.from({ length: dots }, (_, i) => { const t = i / (dots - 1); return [Math.sin(t * Math.PI) * curve, (t - 0.5) * length]; }), color, seed);
}

/** The same scent laid along part of a circle, for an ant whose program walks one. Angles are bearings from +Z toward +X. */
export function scentCircle({ radius = 68.8, start = -60, sweep = 110, dots = 34, color = 0x9be8c8, seed = 17 } = {}) {
  const spots = Array.from({ length: dots }, (_, i) => { const a = ((start + (sweep * i) / (dots - 1)) * Math.PI) / 180; return [Math.sin(a) * radius, Math.cos(a) * radius]; });
  return scentDots(spots, color, seed);
}

/** The hidden part of a fungus, laid bare: a net of white threads running through the soil between the caps. */
export function myceliumNet({ radius = 15, seed = 91 } = {}) {
  const rng = seededRandom(seed), s = new Soup(), R = radius, white = rgb(0xfaf4e4), cream = rgb(0xd8c69c);
  s.sheet({ nu: 40, nv: 4, thick: 0, outer: [0, -9, 0], at: (u, v, out) => { const a = u * TAU, r = R * v * (1 + 0.1 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 11)); out.set(Math.cos(a) * r, 0.16 - v * v * 0.13, Math.sin(a) * r); }, color: (u, v) => blend(EARTH.dark, EARTH.damp, v) });
  const grow = (x, z, a, len, r, depth) => {
    const pts = [[x, 0.2 + r * 0.4, z]]; let px = x, pz = z, b = a;
    for (let i = 0; i < 4; i++) { b += (rng() - 0.5) * 0.8; px += Math.cos(b) * len / 4; pz += Math.sin(b) * len / 4; pts.push([px, 0.18 + r * 0.4 + rng() * 0.12, pz]); }
    if (Math.hypot(px, pz) > R * 0.97) return;
    s.stalk(pts, [r, r * 0.8, r * 0.7], { sides: 4, steps: 6, color: (t) => blend(white, cream, t * 0.5) });
    if (depth) for (let k = 0; k < 3; k++) { const q = pts[1 + Math.floor(rng() * 4)]; grow(q[0], q[2], b + (k - 1) * 0.75 + (rng() - 0.5) * 0.4, len * 0.74, r * 0.64, depth - 1); }
  };
  for (let i = 0; i < 8; i++) grow(0, 0, (i / 8) * TAU + rng() * 0.4, R * 0.42, 0.24, 3);
  const net = mesh(s.geometry(), standard({ vertexColors: true, roughness: 0.8, emissive: 0x2a241a, emissiveIntensity: 0.6 })); net.castShadow = false;
  return group(net);
}
