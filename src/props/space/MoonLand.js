import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { relief } from '../../PropKit.js';
import { standard, mesh, regolithMaps, seededRandom, smoothNoise3, sstep, clamp01, lin, TAU } from './SpaceKit.js';
import { polarSheet, groundAt, groundColor } from './Ground.js';
import { brokenRock } from './MoonSite.js';

// The big shapes: mountains round the edge of the world, a crater deep enough to look down into, and the
// boulders that rolled off the hills.

// Ridges round a ring, as height by bearing: a few broad massifs with saddles between, never a level wall.
function massifs(a, seed) {
  const s = Math.sin(a), c = Math.cos(a);
  const broad = smoothNoise3(s * 1.6 + seed, 4, c * 1.6), mid = smoothNoise3(s * 4 + seed, 9, c * 4);
  return clamp01((broad - 0.18) * 1.35) * 0.75 + mid * 0.25;
}

/**
 * Lunar mountains, all the way round. Old, smooth and pale, because four billion years of small impacts have
 * worn every one of them down to a slope of rubble. Stands on the origin of the world.
 */
export function moonHighlands({ inner = 172, outer = 360, height = 58, seed = 5, ground = 'moon' } = {}) {
  const hi = lin(0xb4afa4), lo = lin(0x7c786f);
  const at = (a, t) => {
    const s = Math.sin(a), c = Math.cos(a);
    const r = inner + (outer - inner) * t ** 1.15;
    const x = s * r, z = c * r;
    const m = massifs(a, seed), peak = 0.5 + 0.12 * (smoothNoise3(s * 3, 2, c * 3 + seed) - 0.5);
    const rise = sstep(t, 0.02, peak) * (1 - 0.6 * sstep(t, peak, 1));
    const spurs = (smoothNoise3(s * 13 + seed, t * 2.2, c * 13) - 0.5) * 0.22 + (smoothNoise3(s * 34, t * 5 + seed, c * 34) - 0.5) * 0.08;
    const base = r < 200 ? groundAt(ground, x, z) : 0;
    const y = base * (1 - sstep(t, 0.05, 0.2)) - 2.2 * (1 - sstep(t, 0, 0.06)) + height * m * rise * (1 + spurs * 1.6) + spurs * 9 * sstep(t, 0.05, 0.3);
    const near = groundColor(ground, base), k = sstep(t, 0.03, 0.22);
    const shade = clamp01(0.42 + rise * m * 0.75 + spurs * 1.1);
    return { r, y, color: [0, 1, 2].map((i) => near[i] * (1 - k) + (lo[i] + (hi[i] - lo[i]) * shade) * k) };
  };
  const g = polarSheet({ rings: 30, spokes: 220, at, tile: 34 });
  const m = mesh(g, standard({ vertexColors: true, ...regolithMaps(), bumpScale: 1.4 }));
  m.castShadow = false;
  m.raycast = () => {};
  const root = new THREE.Group();
  root.add(m);
  return root;
}

/**
 * A crater you can look down into. The terrain cannot be dug, so this one stands in a natural hollow of it and
 * runs its rim up to `crest`; `x` and `z` say where it is, so the rim meets the real hills round it.
 */
export function moonCraterBowl({ radius = 28, crest = 3, seed = 3, ground = 'moon', x = 0, z = 0 } = {}) {
  const h0 = groundAt(ground, x, z);
  const T = (px, pz) => groundAt(ground, x + px, z + pz);
  const pale = lin(0xb9b4a8), dark = lin(0x6b675f);
  const sheet = polarSheet({
    rings: 46, spokes: 132, ox: x, oz: z,
    at: (a, t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const wob = smoothNoise3(s * 1.9 + seed, 1, c * 1.9) - 0.5, fine = smoothNoise3(s * 7 + seed, t * 7, c * 7) - 0.5;
      const k = t * 1.62, R = radius * (1 + wob * 0.16);
      const px = s * k * R, pz = c * k * R, land = T(px, pz), rimLand = T(s * R, c * R);
      const top = Math.max(rimLand + 0.7, crest + wob * 2.2 + fine * 0.6);
      let y;
      if (k <= 1) {
        const slump = 0.05 * Math.sin(k * 19 + wob * 6) * sstep(k, 0.45, 0.6) * (1 - sstep(k, 0.85, 0.97)); // terraces, where the wall slid
        const wall = sstep(k, 0.24, 1.04) + slump;
        const floor = h0 + 0.7 + (smoothNoise3(px * 0.2 + seed, 0, pz * 0.2) - 0.5) * 0.7;
        y = Math.max(land + 0.4, floor + (top - floor) * wall + fine * 0.5 * wall);
      } else y = top - (k - 1) * R * 0.46 + fine * 0.35;
      if (k > 1 && y < land + 0.1) y = land - Math.min(1.4, (k - 1) * R * 0.12);
      const streak = smoothNoise3(s * 16 + seed, 5, c * 16), out = groundColor(ground, land);
      const inside = 1 - sstep(k, 0.98, 1.34), wallK = sstep(k, 0.2, 0.8);
      const fresh = [0, 1, 2].map((i) => dark[i] + (pale[i] - dark[i]) * clamp01(0.15 + wallK * (0.35 + streak * 0.75)));
      return { r: k * R, y: y - h0, color: [0, 1, 2].map((i) => out[i] + (fresh[i] - out[i]) * inside) };
    },
  });
  const root = new THREE.Group();
  root.add(mesh(sheet, standard({ vertexColors: true, ...regolithMaps() })));
  // Boulders thrown out by the impact, on the rim and down on the floor, each one seated on the crater.
  const p = sheet.attributes.position, rng = seededRandom(seed * 17 + 2), parts = [];
  for (let i = 0; i < 34; i++) {
    const row = i < 16 ? 2 + Math.floor(rng() * 9) : 25 + Math.floor(rng() * 9), at = row * 132 + Math.floor(rng() * 132);
    const size = i % 9 === 0 ? 1.7 + rng() * 1.3 : 0.35 + rng() * 0.8;
    const g = brokenRock(size, { seed: seed + i * 1.7, detail: size > 1.4 ? 8 : 4, flatten: 0.7 + rng() * 0.2, color: [0x88847a, 0x9a958a, 0x726e66][i % 3], dust: 0x9a958a });
    g.rotateY(rng() * TAU); g.translate(p.getX(at), p.getY(at) + size * 0.3, p.getZ(at));
    parts.push(g);
  }
  root.add(mesh(mergeGeometries(parts), standard({ vertexColors: true, roughness: 0.97, ...relief('stone', { seed, repeat: 1, strength: 0.5 }) })));
  return root;
}

/** A house-sized boulder that broke as it came to rest, with the pieces round it. */
export function splitBoulder({ size = 6, seed = 4, color = 0x8f8a7f, dust = 0x9a958a } = {}) {
  const rng = seededRandom(seed), parts = [];
  const put = (r, x, y, z, detail, tip = [0, 0, 0], k = 0) => { const g = brokenRock(r, { seed: seed + k, detail, planes: 11, flatten: 0.86, color, dust }); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tip)).setPosition(x, y, z)); parts.push(g); };
  put(size, -size * 0.5, size * 0.52, 0, 16, [0, 0.4, 0.12], 1);
  put(size * 0.72, size * 0.86, size * 0.38, size * 0.18, 13, [0.1, 1.9, -0.22], 2);
  put(size * 0.42, size * 0.55, size * 0.2, size * 0.98, 9, [0.2, 0.7, 0.1], 3);
  for (let i = 0; i < 9; i++) { const a = rng() * TAU, d = size * (1.1 + rng() * 0.7), r = size * (0.05 + rng() * 0.11); put(r, Math.sin(a) * d, r * 0.4, Math.cos(a) * d, 4, [rng(), rng() * 6, 0], 5 + i); }
  const root = new THREE.Group();
  root.add(mesh(mergeGeometries(parts), standard({ vertexColors: true, roughness: 0.97, ...relief('stone', { seed, repeat: 1, strength: 0.6 }) })));
  return root;
}
