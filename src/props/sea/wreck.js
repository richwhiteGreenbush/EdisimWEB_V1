import * as THREE from 'three';
import { group, seededRandom, standard } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { cauliflower, chimneys, dome, domeMaterial, fan, paint, softTree, staghorn, table, whips } from './coral.js';
import { Shell, REEF, TAU, TILE, alive, atlasU, cells, clamp01, coralMaterial, lin, mix, mix3, mul3, noise, pixels, sharedTexture, sstep, stand, tileNoise } from './kit.js';

// Things people left on the bottom: the wreck, its chest and its gun, and the divers' own platform and sub.

const between = (rng, a, b) => a + rng() * (b - a);

function oldWood() {
  return sharedTexture('sea-old-wood', 512, 512, (ctx, w, h) => {
    const n = tileNoise(211); const m = tileNoise(223);
    pixels(ctx, w, h, (x, y, out) => {
      const u = x / w; const v = y / h; // grain runs along u
      const wob = (n(u * 4, v * 6, 4, 6) - 0.5) * 1.6; const grain = m(u * 5, v * 96 + wob * 6, 5, 96); const broad = n(u * 6, v * 9, 6, 9);
      const crack = 1 - sstep(Math.abs(n(u * 3, v * 26 + wob, 3, 26) - 0.5), 0.0, 0.035); const worm = cells(u * 40, v * 40, 40, 40, 227, 0.95);
      let k = 0.62 + grain * 0.42 + (broad - 0.5) * 0.3 - crack * 0.4 - (worm.id > 0.5 ? (1 - sstep(worm.d1, 0.06, 0.16)) * 0.5 : 0);
      const turf = sstep(m(u * 7, v * 7, 7, 7) + (n(u * 30, v * 30, 30, 30) - 0.5) * 0.3, 0.6, 0.85) * 0.6; const crust = sstep(n(u * 11, v * 11, 11, 11) + (m(u * 40, v * 40, 40, 40) - 0.5) * 0.3, 0.76, 0.84) * 0.75;
      out[0] = mix(mix(196, 128, turf), 226, crust); out[1] = mix(mix(166, 140, turf), 170, crust); out[2] = mix(mix(132, 84, turf), 172, crust); k = mix(k, 0.84 + (grain - 0.5) * 0.3, Math.max(turf, crust) * 0.7);
      for (let i = 0; i < 3; i++) out[i] = 255 * clamp01((out[i] / 255) * k);
    });
  });
}
const woodMaterial = () => { const map = oldWood(); return standard({ vertexColors: true, map, bumpMap: map, bumpScale: 4, roughness: 0.94, metalness: 0 }); };

// A timber with crisp edges along any path: every corner of its section is two points a hair apart.
const SECTION = [[1, 0.94], [0.94, 1], [-0.94, 1], [-1, 0.94], [-1, -0.94], [-0.94, -1], [0.94, -1], [1, -0.94]];
/** at(t) gives { p, side, up } for the timber's middle, w and h are half-sizes (numbers or functions of t). */
function timber(sh, rows, at, w, h, { matrix = null, color = [1, 1, 1], grain = 9, plain = false } = {}) {
  const W = (t) => (typeof w === 'function' ? w(t) : w); const H = (t) => (typeof h === 'function' ? h(t) : h); const frames = Array.from({ length: rows + 1 }, (_, i) => at(i / rows)); let run = 0; const runs = [0];
  for (let i = 1; i <= rows; i++) { const a = frames[i - 1].p; const b = frames[i].p; run += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); runs.push(run); }
  // Round the section the picture is laid by how wide each face really is, or a plank's grain is stretched to swirls.
  const ww = W(0.5) * 2; const hh = H(0.5) * 2; const V = [0, 0.02, ww, ww + 0.02, ww + hh, ww + hh + 0.02, ww * 2 + hh, ww * 2 + hh + 0.02, (ww + hh) * 2]; const reach = V[8] || 1; const fit = Math.max(1, Math.round((reach / grain) * 96)) / 96 / reach;
  const R = rows + 2; const off = (color[0] * 7.3 + runs[rows] * 1.7 + frames[0].p[1]) % 1;
  sh.grid(R, 8, (r, c) => {
    const i = Math.min(rows, Math.max(0, r - 1)); const f = frames[i]; const k = r === 0 || r === R ? 0 : 1; const s = SECTION[c % 8]; const a = s[0] * W(i / rows) * k; const b = s[1] * H(i / rows) * k;
    return [0, 1, 2].map((j) => f.p[j] + f.side[j] * a + f.up[j] * b);
  }, { wrap: true, flip: 'auto', matrix, uv: (r, c, f) => (plain ? [atlasU(TILE.plain, 0.5), 0.3] : [runs[Math.min(rows, Math.max(0, r - 1))] / grain + off, off * 3 + V[Math.round(f * 8)] * fit]), color: (r, c, x, y, z, nx, ny) => mul3(color, 0.72 + 0.3 * clamp01(ny * 0.5 + 0.5)) });
}
const beam = (a, b, up = [0, 1, 0]) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); const s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(...up)).normalize(); const u = new THREE.Vector3().crossVectors(s, d);
  return (t) => ({ p: [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], side: s.toArray(), up: u.toArray() });
};

// ---------------------------------------------------------------------------
// The wreck
// ---------------------------------------------------------------------------

// The hull's shape, in ship feet: x from the stem (-40) to the stern (+34), y up from the keel, z out to either side.
const breadth = (x) => (x < -20 ? 9 * Math.pow(clamp01((x + 40.5) / 20), 0.6) : x > 20 ? mix(9, 6.6, ((x - 20) / 14) ** 1.4) : 9);
const rail = (x) => 11.5 + 3.4 * ((x + 4) / 34) ** 2 + 4.6 * sstep(x, 16.5, 17.5) + 1.6 * sstep(-x, 27, 28);
const keelUp = (x) => (x < -32 ? 5.5 * ((-32 - x) / 8.5) ** 2 : x > 30 ? 0.9 * ((x - 30) / 4) ** 2 : 0);
function hullAt(x, g, s, lift = 0) {
  const n = 2.9 - 1.35 * sstep(-x, 16, 38) - 0.9 * sstep(x, 16, 33); const th = clamp01(g) * Math.PI / 2; const B = breadth(x); const H = rail(x) - keelUp(x);
  const at = (q) => [B * Math.pow(Math.sin(q), 2 / n), keelUp(x) + H * (1 - Math.pow(Math.max(0, Math.cos(q)), 2 / n))];
  const a = at(th); const b = at(Math.min(Math.PI / 2, th + 0.03)); const c = at(Math.max(0, th - 0.03)); let ny = -(b[0] - c[0]); let nz = b[1] - c[1]; const l = Math.hypot(ny, nz) || 1; ny /= l; nz /= l;
  return { p: [x, a[1] + ny * lift, s * (a[0] + nz * lift)], n: [0, ny, s * nz], t: [0, nz, -s * ny] };
}

/**
 * An old wooden ship that broke her back and settled in two pieces, about 78 feet from end to end along X,
 * heeled away from whoever stands at +Z. The gap amidships is open: a student can walk in among the ribs.
 */
export function shipwreck({ seed = 229, growth = 1 } = {}) {
  const rng = seededRandom(seed); const wood = new Shell(); const sh = new Shell(); const domes = new Shell();
  const tone = () => { const k = between(rng, 0.6, 1.0); return [k * between(rng, 0.94, 1.06), k, k * between(rng, 0.9, 1.02)]; };
  const pose = (x, y, z, roll, pitch, yaw) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, yaw, pitch, 'YZX')), new THREE.Vector3(1, 1, 1));
  const fore = pose(-2.5, -1.2, 0, -0.24, -0.075, 0.1); const aft = pose(4.5, -1.7, -1.5, -0.13, 0.05, -0.16);
  const STRAKES = 13;
  for (const half of [0, 1]) {
    const m = half ? aft : fore; const x0 = half ? 3 : -39.6; const x1 = half ? 33.5 : -4;
    timber(wood, 12, (t) => { const x = mix(x0, x1, t); return { p: [x, keelUp(x) - 0.35, 0], side: [0, 0, 1], up: [0, 1, 0] }; }, 0.5, 0.6, { matrix: m, color: tone() });
    for (const s of [-1, 1]) {
      // Ribs first, standing up bare where the planks have gone and broken off at all heights near the break.
      for (let x = half ? 2.6 : -36; x <= (half ? 33 : -3.4); x += 2.35) {
        const torn = half ? sstep(-x, -11, -2) : sstep(x, -12, -3); const top = 1.0 - torn * between(rng, 0.05, 0.5); const c = tone();
        timber(wood, 9, (t) => { const q = hullAt(x, mix(0.02, top, t), s, -0.34); return { p: q.p, side: [1, 0, 0], up: q.n }; }, 0.3, (t) => 0.3 - 0.08 * t, { matrix: m, color: mul3(c, 0.85) });
      }
      // Planks, each run starting and stopping where it rotted through.
      for (let i = 0; i < STRAKES; i++) {
        const g0 = 0.05 + (i / STRAKES) * 0.95; const g = g0 + 0.95 / STRAKES / 2; const inner = half ? between(rng, 2.5, 9.5) : between(rng, -11, -3); let a = half ? inner : -39.4 + (1 - g) * 3.4; const end = half ? 33.6 : inner;
        while (a < end - 2) {
          const run = Math.min(end - a, between(rng, 9, 24)); const b = a + run; const c = tone(); const sag = rng() < 0.16 ? between(rng, 0.3, 0.9) : 0; const n = Math.max(3, Math.round(run / 2.6));
          timber(wood, n, (t) => { const x = mix(a, b, t); const q = hullAt(x, g, s, 0.06 + sag * t * t); return { p: q.p, side: q.t, up: q.n }; }, (t) => { const x = mix(a, b, t); const q = hullAt(x, g0 + 0.004, s).p; const r = hullAt(x, g0 + 0.95 / STRAKES - 0.004, s).p; return Math.hypot(q[1] - r[1], q[2] - r[2]) / 2 - 0.015; }, 0.13, { matrix: m, color: c });
          a = b + (rng() < 0.3 ? between(rng, 2.2, 6) : 0.05);
        }
      }
      // The rail and the wale: two long heavy timbers that draw the ship's sheer.
      for (const [g, w] of [[0.995, 0.34], [0.72, 0.24]]) timber(wood, 12, (t) => { const x = half ? mix(6 + 3 * (g > 0.9 ? 1 : 0), 33.4, t) : mix(-38.4, -9, t); const q = hullAt(x, g, s, 0.22); return { p: q.p, side: q.t, up: q.n }; }, w, 0.2, { matrix: m, color: mul3(tone(), 0.8) });
    }
    // Deck beams across, and some of the deck still on them.
    const deck = (x) => rail(x) - 3.6 - (x > 17 ? 0.6 : 0);
    for (let x = half ? 9 : -33; x <= (half ? 32 : -9); x += 4.7) timber(wood, 3, beam([x, deck(x), -breadth(x) * 0.93], [x, deck(x) + 0.12, breadth(x) * 0.93]), 0.26, 0.24, { matrix: m, color: tone() });
    for (let i = 0; i < 11; i++) { const z = -7.5 + i * 1.5; const a = half ? between(rng, 9, 14) : between(rng, -32, -28); const b = half ? 32 : between(rng, -18, -9); if (Math.abs(z) > breadth(a) * 0.9 || rng() < 0.18) continue; timber(wood, 4, (t) => { const x = mix(a, b, t); return { p: [x, deck(x) + 0.36, z * Math.min(1, breadth(x) / 9)], side: [0, 0, 1], up: [0, 1, 0] }; }, 0.68, 0.1, { matrix: m, color: tone() }); }
  }
  // Stem and bowsprit.
  timber(wood, 8, (t) => ({ p: [mix(-34, -41.6, Math.sin(t * Math.PI / 2)), mix(0.4, 17.5, t ** 1.25), 0], side: [0, 0, 1], up: [Math.cos(t * 1.2), Math.sin(t * 1.2) * 0.5, 0] }), 0.46, 0.62, { matrix: fore, color: [0.72, 0.7, 0.66] });
  const spar = (a, b, r0, r1, m, c = [0.82, 0.76, 0.68]) => wood.grid(8, 10, (r, k) => { const t = r < 1 ? 0 : r > 7 ? 1 : (r - 1) / 6; const q = (r === 0 || r === 8 ? 0 : 1) * mix(r0, r1, t); const f = beam(a, b)(t); const an = (k / 10) * TAU; return [0, 1, 2].map((j) => f.p[j] + f.side[j] * Math.cos(an) * q + f.up[j] * Math.sin(an) * q); }, { wrap: true, flip: 'auto', matrix: m, uv: (r, k) => [r * 0.35, k * 0.12], color: () => c });
  spar([-34, 13.4, 0], [-53, 19.6, 0], 0.62, 0.3, fore);
  // The transom: a carved stern wall with a row of dark windows.
  const T = (y, z) => [33.7 + (y - 6) * 0.13, y, z]; const wide = (y) => hullAt(33.4, clamp01((y - 0.9) / (rail(33.4) - 0.9)) ** 0.62, 1).p[2];
  for (let i = 0; i < 12; i++) { const y = 3 + i * 1.34; if (y > 19.2) break; const w = Math.max(1.6, wide(y)); const window = y > 12.4 && y < 15.6; const parts = window ? [[-w, -w + 1.0], [w - 1.0, w]] : [[-w, w]]; for (const [a, b] of parts) timber(wood, 3, beam(T(y, a), T(y, b)), 0.13, 0.66, { matrix: aft, color: tone() }); }
  for (let i = 0; i <= 5; i++) { const z = mix(-1, 1, i / 5) * 5.2; timber(wood, 2, beam(T(11.8, z), T(16.2, z), [1, 0, 0]), 0.24, 0.3, { matrix: aft, color: [0.9, 0.8, 0.62] }); }
  for (const y of [11.7, 14.0, 16.3]) timber(wood, 3, beam(T(y, -6.2), T(y, 6.2)), 0.34, y === 14 ? 0.1 : 0.26, { matrix: aft, color: [0.86, 0.76, 0.58] });
  wood.grid(1, 1, (r, c) => { const q = T(11.8 + r * 4.4, (c - 0.5) * 10.6); return [q[0] - 0.4, q[1], q[2]]; }, { both: true, matrix: aft, uv: () => [0.1, 0.1], color: () => [0.02, 0.035, 0.045] });
  timber(wood, 4, beam([35.4, 1.2, 0], [36.6, 10.5, 0], [1, 0, 0]), 0.28, (t) => mix(1.7, 0.7, t), { matrix: aft, color: tone() }); // the rudder
  // The mast went over the side when she struck: a stump aboard, and the rest lying out across the sand.
  spar([-19, 1.4, 0], [-19.6, 17, 0], 1.0, 0.86, fore); spar([-11, 7.6, 5.5], [19, 0.7, 25], 0.86, 0.42, null); spar([3.5, 1.7, 9.5], [9.5, 4.6, 24.5], 0.34, 0.24, null);
  const rope = (a, b, drop, r = 0.075) => sh.tube([0, 0.25, 0.5, 0.75, 1].map((t) => [mix(a[0], b[0], t), Math.max(0.08, mix(a[1], b[1], t) - drop * Math.sin(t * Math.PI)), mix(a[2], b[2], t)]), r, { sides: 5, tile: TILE.sponge, perTile: 0.6, color: () => [0.34, 0.3, 0.2] });
  rope([-24, 13.4, 8], [-9, 6.7, 8.2], 2.6); rope([-46, 17.6, 4.8], [-28, 0.1, 13], 1.4); rope([14, 3, 21.5], [22, 0.1, 13], 0.6); rope([19, 15.5, 6.8], [9, 0.1, 13.5], 1.2);
  // What has moved in. Colonies stand on the planks themselves, so each one asks the hull where it is.
  const grow = (half, x, g, s, kind, size) => {
    const q = hullAt(x, g, s, 0.18); const m = half ? aft : fore; const p = new THREE.Vector3(...q.p).applyMatrix4(m); const n = new THREE.Vector3(...q.n).transformDirection(m);
    const mm = stand([p.x, p.y, p.z], [n.x, n.y, n.z], kind === 'table' ? 0.1 : 0.55, rng() * TAU); const c = paint(rng, kind);
    if (kind === 'soft') softTree(sh, mm, size, rng, c, 0.7); else if (kind === 'fan') fan(sh, stand([p.x, p.y, p.z], [n.x, n.y, n.z], 0.4, (rng() - 0.5) * 0.7), size * 1.25, rng, c); else if (kind === 'tubes') chimneys(sh, mm, size, rng, c, 4, 8); else if (kind === 'table') table(sh, mm, size, rng, c, 0.6); else if (kind === 'cauliflower') cauliflower(sh, mm, size, rng, c, 0.7); else if (kind === 'whips') whips(sh, mm, size, rng, c, 5); else if (kind === 'staghorn') staghorn(sh, mm, size, rng, c, 0.5); else dome(domes, mm, size, rng, c, { segments: 14, rows: 6 });
  };
  const kinds = ['soft', 'cauliflower', 'tubes', 'dome', 'fan', 'soft', 'whips', 'cauliflower', 'table', 'dome', 'staghorn'];
  const n = Math.round(46 * growth);
  for (let i = 0; i < n; i++) { const half = i % 2; const x = half ? between(rng, 9, 33) : between(rng, -36, -10); const s = rng() < 0.78 ? 1 : -1; const g = i % 3 === 0 ? 0.98 : between(rng, 0.42, 0.96); const kind = kinds[i % kinds.length]; grow(half, x, g, s, kind, between(rng, 1.3, 2.7) * (kind === 'dome' ? 0.55 : kind === 'cauliflower' ? 0.75 : 1)); }
  const ground = (x, z, kind, s) => { const mm = stand([x, -0.05, z], null, 0, rng() * TAU); const c = paint(rng, kind); if (kind === 'dome') dome(domes, mm, s, rng, c, { segments: 16, rows: 7 }); else if (kind === 'staghorn') staghorn(sh, mm, s, rng, c, 0.6); else if (kind === 'table') table(sh, mm, s, rng, c, 0.7); else if (kind === 'soft') softTree(sh, mm, s, rng, c, 0.8); else cauliflower(sh, mm, s, rng, c, 0.8); };
  [[-30, 8.5, 'dome', 1.8], [-22, 10, 'staghorn', 2.6], [-13, 10.4, 'cauliflower', 1.7], [18, 10, 'dome', 1.6], [26, 9, 'table', 2.2], [31, 7, 'soft', 2.4], [16, 24, 'dome', 1.1], [0, 15, 'soft', 1.8], [35, -4, 'staghorn', 2.4], [-37, 5, 'cauliflower', 1.6]].forEach((q) => ground(...q));
  return group(wood.mesh(woodMaterial()), sh.mesh(), domes.mesh(domeMaterial('star')));
}

// ---------------------------------------------------------------------------
// Off the wreck
// ---------------------------------------------------------------------------

/** A sea chest, full, whose lid lifts and lets go a burst of bubbles every so often. */
export function treasureChest({ width = 3, seed = 233 } = {}) {
  const rng = seededRandom(seed); const box = new Shell(); const gold = new Shell(); const w = 1; const d = 0.62; const h = 0.5; const oak = [0.72, 0.5, 0.34]; const iron = [0.085, 0.09, 0.092];
  const board = (sh, a, b, ww, hh, c, up) => timber(sh, 2, beam(a, b, up), ww, hh, { color: c, grain: 2.4 }); const metal = new Shell(); const strap = (a, b, ww, hh, up) => timber(metal, 2, beam(a, b, up), ww, hh, { color: iron, plain: true });
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { board(box, [-w / 2, 0.09 + i * 0.165, s * d / 2], [w / 2, 0.09 + i * 0.165, s * d / 2], 0.03, 0.079, mul3(oak, between(rng, 0.8, 1.05))); board(box, [s * w / 2, 0.09 + i * 0.165, -d / 2], [s * w / 2, 0.09 + i * 0.165, d / 2], 0.03, 0.079, mul3(oak, between(rng, 0.8, 1.05))); } }
  board(box, [-w / 2, 0.03, 0], [w / 2, 0.03, 0], d / 2, 0.03, oak);
  for (const x of [-0.36, 0.36]) for (const s of [-1, 1]) strap([x, 0, s * (d / 2 + 0.035)], [x, h + 0.02, s * (d / 2 + 0.035)], 0.05, 0.014, [0, 0, 1]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) strap([x * (w / 2 + 0.01), 0, z * (d / 2 + 0.01)], [x * (w / 2 + 0.01), h + 0.02, z * (d / 2 + 0.01)], 0.05, 0.05, [0, 0, 1]);
  // The hoard: a heap with real coins lying on it at all angles.
  const G = [1.0, 0.62, 0.1]; const top = (x, z) => h - 0.06 + 0.17 * Math.max(0, 1 - (x / 0.48) ** 2) * Math.max(0, 1 - (z / 0.29) ** 2);
  gold.grid(8, 12, (r, c) => { const x = (c / 12 - 0.5) * 0.94; const z = (r / 8 - 0.5) * 0.56; return [x, top(x, z) - 0.015 + 0.012 * noise(x * 30, 1, z * 30), z]; }, { flip: true, tile: TILE.wart, color: () => mul3(G, 0.72) });
  const coin = (x, y, z, tx, tz) => gold.lathe([[0, 0.006], [0.031, 0.006], [0.035, 0.008], [0.038, 0.004], [0.038, -0.004], [0.035, -0.008], [0, -0.006]], 9, { matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tx, rng() * 6, tz)), new THREE.Vector3(1, 1, 1)), color: (r) => mul3(G, r === 2 ? 1.25 : 0.95) });
  for (let i = 0; i < 62; i++) { const x = (rng() - 0.5) * 0.88; const z = (rng() - 0.5) * 0.5; coin(x, top(x, z) + 0.004, z, (rng() - 0.5) * 1.1, (rng() - 0.5) * 1.1); }
  for (let i = 0; i < 15; i++) coin((rng() - 0.5) * 1.5, 0.012, d / 2 + 0.08 + rng() * 0.42, (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.3);
  for (const [x, z, c] of [[-0.26, 0.06, 0xd01838], [0.2, 0.13, 0x18a058], [0.05, -0.08, 0x2858e0], [0.33, -0.04, 0xf2f2f2], [-0.1, 0.16, 0x9a38d8]]) gold.lathe([[0, 0.04], [0.026, 0.036], [0.044, 0.014], [0, -0.04]], 8, { matrix: new THREE.Matrix4().makeTranslation(x, top(x, z) + 0.03, z), color: (r) => mul3(lin(c), r < 2 ? 1.7 : 1) });
  gold.lathe([[0.0, 0.2], [0.05, 0.2], [0.075, 0.24], [0.085, 0.24], [0.06, 0.12], [0.018, 0.08], [0.018, 0.04], [0.055, 0]], 16, { matrix: stand([-0.02, h + 0.06, 0.06], [0.7, 0, 0.5], 0.5), color: (r) => (r < 2 ? mul3(G, 0.3) : G) });
  const lid = new Shell(); const N = 9; // a coopered lid on its hinge
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * Math.PI; const y = Math.sin(a) * 0.2; const z = -Math.cos(a) * d / 2 + d / 2; const up = [0, Math.sin(a), -Math.cos(a) * 0.6]; board(lid, [-w / 2 - 0.02, y, z], [w / 2 + 0.02, y, z], 0.062, 0.024, mul3(oak, between(rng, 0.8, 1.05)), up); }
  for (const x of [-0.36, 0.36, -0.505, 0.505]) timber(lid, 10, (t) => { const a = t * Math.PI; return { p: [x, Math.sin(a) * 0.226, -Math.cos(a) * (d / 2 + 0.025) + d / 2], side: [1, 0, 0], up: [0, Math.sin(a), -Math.cos(a)] }; }, 0.045, 0.012, { color: iron });
  for (const x of [-1, 1]) lid.grid(1, 12, (r, c) => { const a = (c / 12) * Math.PI; return r ? [x * w / 2, Math.sin(a) * 0.2, -Math.cos(a) * d / 2 + d / 2] : [x * w / 2, 0, d / 2]; }, { both: true, uv: (r, c) => [c * 0.1, r * 0.3], color: () => mul3(oak, 0.7) });
  board(lid, [0, -0.09, d + 0.03], [0, 0.08, d + 0.03], 0.07, 0.02, [1.3, 0.95, 0.3], [0, 0, 1]);
  const body = box.mesh(woodMaterial()); const hoard = gold.mesh(coralMaterial({ roughness: 0.24, metalness: 0.45, bumpScale: 0.2, emissive: 0x7a4a08, emissiveIntensity: 0.55 })); const cover = lid.mesh(woodMaterial());
  const hinge = group(cover); hinge.position.set(0, h + 0.02, -d / 2);
  // A handful of bubbles in one small mesh, let go when the lid lifts.
  const ball = new Shell(); const puffs = Array.from({ length: 11 }, () => ({ x: (rng() - 0.5) * 0.7, z: (rng() - 0.5) * 0.2, r: between(rng, 0.018, 0.05), v: between(rng, 0.85, 1.25), p: rng() * TAU })); puffs.forEach((q) => ball.ball(0, 0, 0, q.r, q.r * 0.8, q.r, { segments: 7, rows: 5, color: (r) => (r < 2 ? [1, 1.15, 1.2] : [0.5, 0.8, 0.95]) }));
  const air = ball.mesh(standard({ vertexColors: true, roughness: 0.2, emissive: 0x2a5a70, emissiveIntensity: 0.5 })); air.castShadow = false; air.visible = false; const rest = Float32Array.from(air.geometry.attributes.position.array); const each = rest.length / 3 / puffs.length;
  const inner = group(body, metal.mesh(coralMaterial({ roughness: 0.6, bumpScale: 0.1 })), hoard, hinge, air); inner.scale.setScalar(width);
  const pose = (t) => {
    const u = (t % 9) / 9; const open = sstep(u, 0.1, 0.16) * (1 - sstep(u, 0.5, 0.86)); hinge.rotation.x = -(0.5 + 0.62 * open);
    const rise = (u - 0.12) / 0.34; air.visible = rise > 0 && rise < 1; if (!air.visible) return; const P = air.geometry.attributes.position;
    puffs.forEach((q, i) => { const y = 0.55 + rise * q.v * 4.6; const grow = 1 + rise * 1.4; for (let k = i * each * 3; k < (i + 1) * each * 3; k += 3) { P.array[k] = q.x * (1 + rise) + rest[k] * grow + 0.04 * Math.sin(t * 6 + q.p); P.array[k + 1] = y + rest[k + 1] * grow; P.array[k + 2] = q.z + rest[k + 2] * grow; } }); P.needsUpdate = true;
  };
  air.frustumCulled = false; pose(3.4); air.visible = false;
  return alive(group(inner), (dt, time) => pose(time + (seed % 5)), { still: reducedMotion, far: 90 });
}

/** A ship's iron gun half sunk in the sand, with a few of its shot. */
export function sunkenCannon({ length = 7, seed = 239 } = {}) {
  const rng = seededRandom(seed); const sh = new Shell(); const iron = lin(0x5a5f58); const rust = lin(0x8a5a3a); const L = length; const m = new THREE.Matrix4().compose(new THREE.Vector3(0, 0.62, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 + 0.09)), new THREE.Vector3(1, 1, 1));
  sh.lathe([[0.001, 0.47], [0.2, 0.475], [0.22, 0.5], [0.4, 0.5], [0.46, 0.47], [0.4, 0.44], [0.36, 0.36], [0.44, 0.34], [0.44, 0.32], [0.41, 0.3], [0.5, 0.02], [0.57, 0], [0.57, -0.03], [0.55, -0.05], [0.62, -0.34], [0.68, -0.36], [0.68, -0.39], [0.62, -0.41], [0.3, -0.45], [0.12, -0.47], [0.19, -0.5], [0.12, -0.53], [0, -0.535]].map(([r, y]) => [r, y * L]), 22, { matrix: m, tile: TILE.crust, reps: 3, perTile: 1.1, color: (r, c, x, y, z) => (r < 2 ? [0.01, 0.012, 0.014] : mix3(iron, rust, sstep(noise(x * 2.2, y * 2.2, z * 2.2 + seed), -0.05, 0.4) * 0.8)) });
  for (const s of [-1, 1]) sh.tube([[0.3, 0.62, s * 0.4], [0.3, 0.62, s * 0.95]], 0.17, { sides: 10, tile: TILE.crust, tip: 0.2, color: () => iron });
  for (const [x, z, r] of [[-L * 0.42, 1.5, 0.3], [-L * 0.34, 2.05, 0.3], [-L * 0.5, 2.1, 0.3], [L * 0.2, 1.9, 0.3]]) sh.ball(x, r * 0.62, z, r, r, r, { segments: 12, rows: 9, tile: TILE.crust, color: () => mix3(iron, rust, rng() * 0.6) });
  cauliflower(sh, stand([L * 0.22, 1.02, 0.1], null, 0), 0.75, rng, paint(rng, 'cauliflower'), 0.8); softTree(sh, stand([-L * 0.2, 1.08, 0], null, 0), 1.1, rng, paint(rng, 'soft'), 0.7);
  return group(sh.mesh());
}

/** A big old anchor leaning in the sand on its chain. */
export function sunkenAnchor({ height = 8, seed = 241 } = {}) {
  const rng = seededRandom(seed); const sh = new Shell(); const iron = lin(0x4f5650); const rust = lin(0x8a5a3a); const H = height; const col = (t, f, x, y, z) => mix3(iron, rust, sstep(noise(x * 1.8, y * 1.8, z * 1.8 + seed), 0, 0.4) * 0.8); const m = new THREE.Matrix4().compose(new THREE.Vector3(0, -0.4, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0, 0.16)), new THREE.Vector3(1, 1, 1));
  sh.tube([[0, 0.05 * H, 0], [0, 0.5 * H, 0], [0, 0.94 * H, 0]], [0.055 * H, 0.042 * H, 0.034 * H], { sides: 10, tile: TILE.crust, perTile: 1, tip: 0.6, matrix: m, color: col });
  const arc = Array.from({ length: 13 }, (_, i) => { const a = mix(-1.18, 1.18, i / 12); return [Math.sin(a) * 0.42 * H, 0.44 * H - Math.cos(a) * 0.42 * H, 0]; }); sh.tube(arc, arc.map((_, i) => H * (0.024 + 0.026 * Math.sin((i / 12) * Math.PI))), { sides: 10, tile: TILE.crust, perTile: 1, root: true, matrix: m, color: col });
  for (const s of [-1, 1]) sh.grid(4, 4, (r, c) => { const u = c / 4 - 0.5; const v = r / 4; return [s * (0.4 - v * 0.02) * H - s * v * 0.07 * H, (0.26 + v * 0.17) * H, u * 0.2 * H * (1 - v * 0.72)]; }, { both: true, matrix: m, tile: TILE.crust, color: () => iron });
  sh.tube([[0, 0.84 * H, -0.36 * H], [0, 0.85 * H, 0], [0, 0.84 * H, 0.36 * H]], [0.026 * H, 0.04 * H, 0.026 * H], { sides: 9, tile: TILE.crust, root: true, matrix: m, color: () => mul3(lin(0x7a6248), 0.9) });
  const link = (p, yaw, flat) => { const q = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(flat ? Math.PI / 2 : 0, yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)); const loop = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return [Math.sin(a) * 0.2, 0, Math.cos(a) * 0.34]; }); sh.tube(loop, 0.075, { sides: 6, tile: TILE.crust, tip: 0, matrix: q, up: [0, 1, 0], color: col }); };
  let x = 0.8; let z = 0.4; let yaw = 0.6; for (let i = 0; i < 13; i++) { link([x, 0.14 + (i % 2) * 0.03, z], yaw, i % 2); yaw += (rng() - 0.5) * 0.5; x += Math.sin(yaw) * 0.5; z += Math.cos(yaw) * 0.5; }
  cauliflower(sh, stand([0.33 * H, 0.04 * H, 0.1], null, 0), 0.9, rng, paint(rng, 'cauliflower'), 0.7); fan(sh, stand([-0.24 * H, 0.0, 0.3], null, 0, 0.3), 2.2, rng, paint(rng, 'fan'));
  return group(sh.mesh());
}

// ---------------------------------------------------------------------------
// The divers' own things
// ---------------------------------------------------------------------------

/** A small research submersible: a yellow hull round a clear ball, thrusters, lamps and two arms. Faces +Z. */
export function submersible({ length = 13, color = 0xffc21a, seed = 251 } = {}) {
  const sh = new Shell(); const glass = new Shell(); const y = lin(color); const w = [0.92, 0.94, 0.95]; const k = [0.05, 0.055, 0.06]; const steel = [0.5, 0.53, 0.56]; const M = (x, yy, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, yy, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  // Lengths in feet for a 13ft boat. Ballast pontoons along each side, the crew's ball between them.
  for (const s of [-1, 1]) { sh.tube([[s * 2.15, 1.5, -4.4], [s * 2.3, 1.5, -2.6], [s * 2.3, 1.5, 1.2], [s * 2.1, 1.5, 2.9]], [0.45, 0.86, 0.86, 0.42], { sides: 18, tile: TILE.plain, root: true, tip: 0.8, color: (t) => (t > 0.86 || t < 0.1 ? w : y) }); sh.tube([[s * 1.7, 0.3, -3.6], [s * 1.7, 0.3, 2.6]], 0.17, { sides: 10, tile: TILE.plain, root: true, color: () => k }); for (const z of [-2.8, 1.6]) sh.tube([[s * 1.7, 0.3, z], [s * 2.2, 1.1, z]], 0.11, { sides: 8, tile: TILE.plain, color: () => steel }); }
  sh.grid(16, 28, (r, c) => { const s = r / 16; const a = (c / 28) * TAU; const z = mix(1.9, -5.3, s); const R = 1.86 * Math.pow(Math.max(0, 1 - Math.pow(s, 3.4)), 0.6) * (s < 0.03 ? 0.94 : 1); const x = Math.cos(a); const q = Math.sin(a); return [Math.sign(x) * Math.pow(Math.abs(x), 0.85) * R, 2.55 + Math.sign(q) * Math.pow(Math.abs(q), 0.85) * R * (q > 0 ? 1.02 : 0.86), z]; }, { wrap: true, flip: 'auto', tile: TILE.plain, color: (r, c, x, yy) => (r < 2 ? k : yy > 3.9 ? w : Math.abs(yy - 2.1) < 0.24 ? [0.05, 0.12, 0.3] : y) });
  sh.lathe([[0, 5.15], [0.72, 5.12], [0.82, 5.0], [0.82, 4.25], [1.0, 4.0]], 20, { matrix: M(0, 0, -1.4), color: (r) => (r < 2 ? w : y) }); sh.lathe([[0.1, 0.14], [0.6, 0.1], [0.6, 0]], 16, { matrix: M(0, 5.12, -1.4), color: () => k });
  // Inside the ball: two seats, a panel of lights, and nobody in it.
  for (const s of [-1, 1]) { sh.ball(s * 0.56, 1.75, 1.7, 0.42, 0.14, 0.42, { segments: 12, rows: 6, color: () => [0.6, 0.08, 0.06] }); sh.ball(s * 0.56, 2.35, 1.32, 0.4, 0.62, 0.14, { segments: 12, rows: 7, color: () => [0.6, 0.08, 0.06] }); }
  sh.grid(1, 8, (r, c) => { const a = mix(-0.9, 0.9, c / 8); return [Math.sin(a) * 1.35, 1.72 + r * 0.42, 1.7 + Math.cos(a) * 1.2 - r * 0.2]; }, { both: true, color: () => [0.1, 0.11, 0.13] }); for (let i = 0; i < 9; i++) { const a = mix(-0.8, 0.8, i / 8); sh.ball(Math.sin(a) * 1.24, 1.98, 1.55 + Math.cos(a) * 1.18, 0.05, 0.05, 0.05, { segments: 6, rows: 4, color: () => [[2, 0.3, 0.2], [0.3, 2, 0.5], [2, 1.6, 0.2], [0.3, 1.1, 2]][i % 4] }); }
  glass.ball(0, 2.55, 1.9, 1.72, 1.72, 1.72, { segments: 36, rows: 22, color: () => [0.75, 0.95, 1] }); sh.tube(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * TAU; return [Math.cos(a) * 1.82, 2.55 + Math.sin(a) * 1.82, 1.92]; }), 0.14, { sides: 8, tile: TILE.plain, tip: 0, up: [0, 0, 1], color: () => steel });
  for (const s of [-1, 1]) { const T = M(s * 1.75, 3.1, -4.3); sh.lathe([[0.5, 0.42], [0.62, 0.44], [0.7, 0], [0.62, -0.44], [0.5, -0.42], [0.55, 0], [0.5, 0.42]], 20, { matrix: T.clone().multiply(M(0, 0, 0, Math.PI / 2)), color: () => k }); sh.tube([[s * 1.2, 2.9, -4.1], [s * 1.75, 3.1, -4.3]], 0.12, { sides: 8, tile: TILE.plain, color: () => steel }); sh.ball(s * 1.75, 3.1, -4.3, 0.14, 0.14, 0.3, { segments: 10, rows: 6, color: () => w });
    sh.tube([[s * 1.3, 4.15, 0.9], [s * 1.36, 4.5, 1.3]], 0.07, { sides: 7, tile: TILE.plain, color: () => steel }); sh.lathe([[0, 0.02], [0.24, 0.02], [0.28, 0.06], [0.28, -0.2], [0.12, -0.36], [0, -0.36]], 16, { matrix: M(s * 1.36, 4.55, 1.5, Math.PI / 2 + 0.25), color: (r) => (r < 1 ? [3, 2.9, 2.3] : k) });
    const wrist = [s * 1.0, 0.95, 4.3]; sh.tube([[s * 1.35, 0.75, 2.2], [s * 1.75, 0.6, 3.3], wrist], [0.13, 0.12, 0.1], { sides: 9, tile: TILE.plain, color: () => steel }); for (const q of [-1, 1]) sh.tube([wrist, [wrist[0] + q * 0.2, wrist[1], 4.6], [wrist[0] + q * 0.06, wrist[1], 4.9]], [0.07, 0.065, 0.03], { sides: 7, tile: TILE.plain, color: () => k }); }
  const rot = new Shell(); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; rot.grid(1, 3, (r, c) => { const b = a + (c / 3 - 0.5) * 0.7; const R = 0.1 + r * 0.38; return [Math.cos(b) * R, Math.sin(b) * R, (c / 3 - 0.5) * 0.2]; }, { both: true, color: () => [0.85, 0.7, 0.2] }); }
  const body = sh.mesh(coralMaterial({ roughness: 0.32, bumpScale: 0.05 })); const props = [-1, 1].map((s) => { const m = rot.mesh(standard({ vertexColors: true, roughness: 0.4 })); m.position.set(s * 1.75, 3.1, -4.3); return m; });
  const ball = glass.mesh(standard({ vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.06, emissive: 0x2a6f8c, emissiveIntensity: 0.5, metalness: 0, depthWrite: false })); ball.castShadow = false;
  const inner = group(body, ...props, ball); inner.scale.setScalar(length / 13);
  return alive(group(inner), (dt, time) => { props.forEach((m, i) => { m.rotation.z = time * (i ? -2.6 : 2.6); }); inner.position.y = 0.25 + Math.sin(time * 0.6 + seed) * 0.12; inner.rotation.z = Math.sin(time * 0.43) * 0.012; }, { still: reducedMotion, far: 110 });
}

/** The dive platform: a round grating a foot off the sand with a rail behind it, lamps, and lines up to a buoy. */
export function divePlatform({ radius = 14, depth = 40, seed = 257 } = {}) {
  const sh = new Shell(); const deck = new Shell(); const steel = [0.62, 0.66, 0.68]; const y = lin(0xffc21a); const k = [0.08, 0.09, 0.1]; const R = radius;
  const grate = sharedTexture('sea-grating', 256, 256, (ctx, w, h) => { pixels(ctx, w, h, (px, py, out) => { const a = Math.abs(((px / 16) % 1) - 0.5) > 0.34; const b = Math.abs(((py / 32) % 1) - 0.5) > 0.4; const g = a || b ? 196 + ((px * 7 + py * 13) % 17) : 40; out[0] = g * 0.94; out[1] = g; out[2] = g * 1.02 > 255 ? 255 : g * 1.02; }); });
  deck.grid(5, 48, (r, c) => { const a = (c / 48) * TAU; const q = r < 4 ? [0, 0.5, 0.92, 1][r] : 1; const Y = r === 4 ? 0.02 : r === 5 ? -0.3 : 0.12; return [Math.cos(a) * R * q, Y, Math.sin(a) * R * q]; }, { wrap: true, uv: (r, c, f) => { const a = f * TAU; const q = [0, 0.5, 0.92, 1, 1, 1.04][r] * R; return [Math.cos(a) * q / 2.6, Math.sin(a) * q / 2.6]; }, color: (r) => (r > 1 ? (r > 2 ? y : [1, 1, 1]) : [1, 1, 1]) });
  const posts = 15; const from = Math.PI * 1.08; const span = Math.PI * 0.84; const rim = (i, h) => { const a = from + (i / posts) * span; return [Math.cos(a) * (R - 0.4), h, Math.sin(a) * (R - 0.4)]; };
  for (let i = 0; i <= posts; i++) { sh.tube([rim(i, 0), rim(i, 3.4)], 0.09, { sides: 8, tile: TILE.plain, color: () => (i % 3 ? steel : y) }); if (i % 5 === 0) { const p = rim(i, 3.4); sh.tube([p, [p[0], 6.2, p[2]]], 0.08, { sides: 7, tile: TILE.plain, color: () => steel }); sh.ball(p[0], 6.4, p[2], 0.34, 0.34, 0.34, { segments: 14, rows: 9, color: () => [2.6, 2.3, 1.5] }); sh.lathe([[0, 0.5], [0.42, 0.3], [0.44, 0.22], [0, 0.26]], 14, { matrix: new THREE.Matrix4().makeTranslation(p[0], 6.4, p[2]), color: () => k }); } }
  for (const h of [1.8, 3.4]) sh.tube(Array.from({ length: posts * 2 + 1 }, (_, i) => rim(i / 2, h)), 0.085, { sides: 8, tile: TILE.plain, root: true, up: [0, 1, 0], color: () => steel });
  // The way up: a yellow line from the middle of the rail to a buoy on the surface.
  const b = rim(posts / 2, 0.1); sh.tube([b, [b[0] + 0.6, depth * 0.35, b[2] - 0.4], [b[0] + 0.3, depth * 0.7, b[2] + 0.4], [b[0], depth - 1.2, b[2]]], 0.08, { sides: 6, tile: TILE.sponge, perTile: 0.5, color: () => y }); sh.ball(b[0], depth, b[2], 1.5, 1.3, 1.5, { segments: 18, rows: 12, color: (r) => (r > 4 && r < 8 ? [0.95, 0.95, 0.95] : [0.95, 0.2, 0.08]) });
  for (let i = 1; i < 6; i++) sh.ball(b[0] + 0.45 * Math.sin(i), (depth * i) / 6.5, b[2], 0.32, 0.32, 0.32, { segments: 10, rows: 7, color: () => (i % 2 ? [0.95, 0.2, 0.08] : [0.95, 0.95, 0.95]) });
  const d = deck.mesh(standard({ map: grate, vertexColors: true, roughness: 0.6, metalness: 0.2 })); return group(d, sh.mesh(coralMaterial({ roughness: 0.4, bumpScale: 0.1 })));
}
