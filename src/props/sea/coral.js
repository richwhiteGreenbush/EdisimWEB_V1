import * as THREE from 'three';
import { group, mesh, seededRandom, standard } from '../../PropKit.js';
import {
  Shell, REEF, TAU, TILE, atlasU, cells, clamp01, coralMaterial, curve, fbm, jitter, lin, mix, mix3, mul3, noise,
  pixels, sharedTexture, sstep, stand, tileNoise,
} from './kit.js';

// Everything on a reef that does not swim: the colonies, the rock they have built, and the gardens and
// single corals a layout asks for. Each colony is one function that writes itself into a Shell at a
// transform, so the same staghorn serves a hero reef and a far garden, and a garden is one or two meshes.

const pick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];
const between = (rng, a, b) => a + rng() * (b - a);

// ---------------------------------------------------------------------------
// Textures too big for the atlas
// ---------------------------------------------------------------------------

/** Living rock: pink crust, turf, sponge and sheets of polyps over one another, and no bare stone. */
export function livingRock() {
  return sharedTexture('sea-living-rock', 512, 512, (ctx, w, h) => {
    const n = tileNoise(31); const m = tileNoise(37);
    // Each layer grows where its own noise is high, over whatever is under it.
    const layers = [
      { c: [182, 128, 128], f: 5, s: 2, at: 0.4, look: 'wart' }, { c: [150, 138, 94], f: 7, s: 7, at: 0.55, look: 'turf' },
      { c: [160, 120, 158], f: 8, s: 13, at: 0.6, look: 'wart' }, { c: [204, 184, 140], f: 9, s: 19, at: 0.64, look: 'star' },
      { c: [128, 140, 92], f: 9, s: 41, at: 0.66, look: 'star' }, { c: [212, 160, 166], f: 11, s: 53, at: 0.67, look: 'plain' },
      { c: [222, 122, 72], f: 11, s: 29, at: 0.76, look: 'pore' },
    ].map((q) => ({ ...q, n: tileNoise(q.s) }));
    pixels(ctx, w, h, (x, y, out) => {
      const u = x / w; const v = y / h;
      const fine = (n(u * 44, v * 44, 44, 44) - 0.5) * 0.26 + (m(u * 110, v * 110, 110, 110) - 0.5) * 0.18;
      const broad = m(u * 7, v * 7, 7, 7);
      let r = 146; let g = 118; let b = 104; let k = 0.82 + fine;
      const wob = (n(u * 24, v * 24, 24, 24) - 0.5) * 0.24;
      for (const q of layers) {
        const d = q.n(u * q.f, v * q.f, q.f, q.f) + wob - q.at;
        const on = sstep(d, 0, 0.035);
        // A growing edge throws a little shade on what it is growing over.
        k *= 1 - 0.2 * sstep(d, -0.06, -0.005) * (1 - on);
        if (!on) continue;
        let look = 1 + fine * 0.7;
        if (q.look === 'star') { const c = cells(u * 54, v * 54, 54, 54, q.s, 0.6); look = 1.06 - (1 - sstep(c.d1, 0.1, 0.3)) * 0.42; } else if (q.look === 'pore') { const c = cells(u * 26, v * 26, 26, 26, q.s, 0.95); look = 1.08 - (1 - sstep(c.d1, 0.08, 0.2)) * 0.6; } else if (q.look === 'wart') { const c = cells(u * 38, v * 38, 38, 38, q.s, 0.9); look = 0.86 + (1 - sstep(c.d1, 0.1, 0.5)) * 0.3; } else if (q.look === 'turf') look = 0.8 + n(u * 90, v * 60, 90, 60) * 0.4;
        r = mix(r, q.c[0], on); g = mix(g, q.c[1], on); b = mix(b, q.c[2], on); k = mix(k, look, on);
      }
      k *= 0.82 + broad * 0.36;
      // Held back toward one mauve brown, so the colonies standing on it are what the eye finds.
      r = mix(r, 158, 0.42); g = mix(g, 126, 0.42); b = mix(b, 116, 0.42);
      out[0] = 255 * clamp01((r / 255) * k * 1.1); out[1] = 255 * clamp01((g / 255) * k * 1.1); out[2] = 255 * clamp01((b / 255) * k * 1.1);
    });
  });
}
const rockMaterial = () => { const map = livingRock(); return standard({ vertexColors: true, map, bumpMap: map, bumpScale: 3.2, roughness: 0.92, metalness: 0 }); };

/** The two dome corals, wrapping both ways: `brain` for the wandering valleys, `star` for packed polyps. */
export function domeTexture(kind) {
  return sharedTexture(`sea-dome-${kind}`, 512, 512, (ctx, w, h) => {
    // Waves of one length running every way at once: cut at zero they make a maze, which is what a brain
    // coral's valleys are. Whole numbers of waves each way, so it tiles.
    const rng = seededRandom(53); const waves = [];
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI + rng() * 0.1; waves.push([Math.round(Math.cos(a) * 11), Math.round(Math.sin(a) * 11), rng() * TAU]); }
    const n = tileNoise(59);
    pixels(ctx, w, h, (x, y, out) => {
      const u = x / w; const v = y / h;
      let k;
      if (kind === 'brain') {
        let f = 0;
        for (const q of waves) f += Math.cos((q[0] * u + q[1] * v) * TAU + q[2]);
        f /= 3.6;
        const groove = sstep(f, 0.12, -0.5);
        k = 0.98 - groove * 0.58 + sstep(f, -0.75, -1.3) * 0.12 - (1 - sstep(Math.abs(f - 0.95), 0, 0.3)) * 0.1 + (n(u * 90, v * 90, 90, 90) - 0.5) * 0.12;
      } else {
        const c = cells(u * 16, v * 16, 16, 16, 61, 0.5);
        const a = Math.atan2(c.dy, c.dx);
        k = 0.84 + Math.cos(a * 14) * 0.06 * sstep(c.d1, 0.12, 0.3) + (1 - sstep(c.d2 - c.d1, 0.02, 0.16)) * 0.16 - (1 - sstep(c.d1, 0.12, 0.24)) * 0.42;
      }
      const g = 255 * clamp01(k);
      out[0] = g; out[1] = g; out[2] = g;
    });
  });
}
export const domeMaterial = (kind) => { const map = domeTexture(kind); return standard({ vertexColors: true, map, bumpMap: map, bumpScale: 3, roughness: 0.66, metalness: 0 }); };

// How far a fan reaches at angle `a` from straight up, on a sheet one unit square with its foot at the bottom.
const fanRim = (a) => Math.pow(Math.pow(Math.abs(Math.sin(a)) / 0.49, 3.2) + Math.pow(Math.abs(Math.cos(a)) / 0.96, 3.2), -1 / 3.2);

// A sea fan's own net, drawn as a real one grows: branches that fork, and side twigs that find the next
// branch and join it. White on clear; the colour is the vertex's.
function fanTexture() {
  return sharedTexture('sea-fan-net', 1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    const rng = seededRandom(977);
    const n = tileNoise(67);
    // The lace first, inside the fan's outline, then the ribs over it.
    pixels(ctx, w, h, (x, y, out) => {
      const px = x / w - 0.5; const py = 1 - y / h;
      const a = Math.atan2(px, py); const r = Math.hypot(px, py);
      const rim = fanRim(a) * Math.sqrt(Math.max(0, 1 - (Math.abs(a) / 1.5) ** 6)) * (1 + 0.025 * Math.sin(a * 9) + 0.02 * Math.sin(a * 17 + 1));
      const c = cells(a * 30 + 60 + (n(r * 12, a * 4 + 9, 64, 64) - 0.5) * 1.6, r * 46 + (n(a * 7 + 20, r * 9, 64, 64) - 0.5) * 2.4, 4096, 4096, 71, 0.9);
      const inside = r < rim - Math.max(0, n(a * 9 + 40, 3, 512, 64) - 0.45) * 0.3 && Math.abs(a) < 1.42;
      const line = c.d2 - c.d1;
      const on = inside && line < mix(0.42, 0.3, r);
      const k = 205 + 50 * (1 - sstep(line, 0, 0.3));
      out[0] = k; out[1] = k; out[2] = k; out[3] = on ? 255 : 7;
    });
    const rib = (x, y, a, len, width, depth) => {
      let px = x; let py = y;
      for (let i = 0; i < 9; i++) {
        const nx = px + Math.sin(a) * len / 9; const ny = py - Math.cos(a) * len / 9;
        ctx.strokeStyle = 'rgb(236,236,236)'; ctx.lineWidth = Math.max(4, width * (1 - i * 0.05));
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
        px = nx; py = ny; a += (rng() - 0.5) * 0.12 + Math.sin(a) * 0.012;
        if (depth < 4 && i > 1 && rng() < 0.4) rib(px, py, a + (rng() < 0.5 ? -1 : 1) * between(rng, 0.3, 0.6), len * between(rng, 0.45, 0.7), width * 0.55, depth + 1);
      }
    };
    for (let i = 0; i < 9; i++) rib(w / 2, h - 6, mix(-1.18, 1.18, i / 8) + (rng() - 0.5) * 0.1, h * between(rng, 0.66, 0.78) * fanRim(mix(-1.18, 1.18, i / 8)), 18, 1);
  }, { wrap: false });
}

// ---------------------------------------------------------------------------
// Colonies. (sh, m, size, rng, colours, detail): `size` is the colony's own scale in feet, `m` stands it up
// ---------------------------------------------------------------------------

const shaded = (base, tip, low, high) => (t, f, x, y, z, nx, ny) => mul3(mix3(base, tip, sstep(t, low, high)), 0.66 + 0.34 * clamp01(ny * 0.5 + 0.5) + 0.06);

/** Staghorn: long antlers that throw off side branches, each one pale at its growing tip. */
export function staghorn(sh, m, size, rng, { color, tip }, detail = 1) {
  const grow = (p, yaw, pitch, len, r, level) => {
    const P = []; let [x, y, z] = p; let a = yaw; let b = pitch;
    const n = level ? 3 : 4;
    const bendA = (rng() - 0.5) * 0.5; const bendB = between(rng, 0.02, 0.24);
    for (let i = 0; i <= n; i++) {
      P.push([x, y, z]);
      const s = len / n;
      x += Math.cos(a) * Math.cos(b) * s; y += Math.sin(b) * s; z += Math.sin(a) * Math.cos(b) * s;
      a += bendA / n; b = Math.min(1.5, b + bendB / 1);
    }
    const from = level ? 0.35 : 0;
    sh.tube(P, P.map((_, i) => r * (1 - 0.34 * i / n)), {
      sides: level > 1 ? 4 : 5, tile: TILE.branch, perTile: r * 5.5, tip: 1.3, matrix: m,
      color: (t, f, X, Y, Z, nx, ny) => mul3(mix3(color, tip, sstep(t, 0.72, 1)), (0.5 + 0.5 * clamp01((p[1] / size + t * 0.5 + from) * 1.6)) * (0.8 + 0.24 * ny)),
    });
    if (level >= 2) return;
    const kids = level ? Math.round(1 + rng() * detail) : Math.round(2 + rng() * 1.4 * detail);
    for (let i = 0; i < kids; i++) {
      const at = P[Math.min(n, 1 + Math.floor(((i + 0.4 + rng() * 0.5) / kids) * n))];
      grow(at, yaw + (i % 2 ? 1 : -1) * between(rng, 0.5, 1.25), Math.min(1.35, pitch + between(rng, -0.1, 0.4)), len * between(rng, 0.42, 0.66), r * 0.76, level + 1);
    }
  };
  const mains = Math.max(3, Math.round(6 * detail));
  for (let i = 0; i < mains; i++) {
    const yaw = (i / mains) * TAU + (rng() - 0.5) * 0.6;
    grow([Math.cos(yaw) * size * 0.1, -0.1, Math.sin(yaw) * size * 0.1], yaw, between(rng, 0.42, 1.2), size * between(rng, 0.66, 0.95), size * 0.052, 0);
  }
}

/** Cauliflower coral: a tight bouquet of stubby clubs. The pink one everybody photographs. */
export function cauliflower(sh, m, size, rng, { color, tip }, detail = 1) {
  const n = Math.round(15 * detail) + 3;
  for (let i = 0; i < n; i++) {
    const f = Math.sqrt((i + 0.5) / n); const a = i * 2.39996; const lean = f * 1.15;
    const len = size * (0.62 - 0.12 * f) * between(rng, 0.85, 1.12); const r = size * 0.1;
    const dx = Math.cos(a) * Math.sin(lean); const dz = Math.sin(a) * Math.sin(lean); const dy = Math.cos(lean);
    const P = [0.05, 0.6, 1].map((t) => [dx * len * t, dy * len * t + size * 0.04, dz * len * t]);
    sh.tube(P, [r * 0.7, r * 0.95, r * 1.2], { sides: 7, tile: TILE.wart, perTile: size * 0.55, tip: 0.75, matrix: m, color: shaded(mul3(color, 0.5), mix3(color, tip, 0.6), 0.1, 1) });
  }
}

/** Table coral: a wide thin shelf on a foot, pale round the growing rim, bristling on top. */
export function table(sh, m, size, rng, { color, tip }, detail = 1) {
  const p = rng() * 9; const seg = Math.round(20 * Math.max(0.7, detail));
  const wob = (a) => 1 + 0.09 * Math.sin(a * 2 + p) + 0.07 * Math.sin(a * 3 - p) + 0.05 * Math.sin(a * 7 + p * 2);
  const h = size * 0.42; const R = size;
  sh.lathe([[0, h + size * 0.03], [R * 0.4, h + size * 0.02], [R * 0.8, h + size * 0.05], [R * 0.98, h + size * 0.09], [R, h + size * 0.075], [R * 0.93, h + size * 0.02], [R * 0.55, h - size * 0.07], [R * 0.2, h * 0.55], [R * 0.13, h * 0.2], [R * 0.2, -size * 0.08]], seg, {
    matrix: m, tile: TILE.branch, reps: 5, perTile: size * 0.42, radial: (a, t, r) => (r > R * 0.3 ? wob(a) : 1),
    color: (r, c, x, y, z, nx, ny) => mul3(mix3(color, tip, r === 3 || r === 4 ? 0.85 : r === 2 ? 0.25 : 0), r > 5 ? 0.42 : 0.92),
  });
  const spikes = Math.round(30 * detail);
  for (let i = 0; i < spikes; i++) {
    const f = Math.sqrt((i + 0.5) / spikes) * 0.93; const a = i * 2.39996;
    const x = Math.cos(a) * f * R * wob(a); const z = Math.sin(a) * f * R * wob(a); const y = h + size * (0.01 + 0.05 * f * f);
    sh.tube([[x, y, z], [x * 1.03, y + size * between(rng, 0.05, 0.09), z * 1.03]], [size * 0.026, size * 0.017], { sides: 4, tile: TILE.branch, perTile: size * 0.2, tip: 1, matrix: m, color: shaded(color, mix3(color, tip, 0.6), 0.2, 1) });
  }
}

/** A dome's surface, for the brain and star corals: lumpy, wider than tall, and rooted under the sand. */
export function dome(sh, m, size, rng, { color, tip }, { segments = 20, rows = 8, pattern = 1.5, flat = 0.8 } = {}) {
  const s = rng() * 40;
  const at = (r, c) => {
    const p = (r / rows) * 1.86; const a = (c / segments) * TAU;
    const x = Math.cos(a) * Math.sin(p); const z = Math.sin(a) * Math.sin(p); const y = Math.cos(p);
    const k = size * (1 + 0.13 * noise(x * 1.6 + s, y * 1.6, z * 1.6) + 0.07 * noise(x * 3.7, y * 3.7 + s, z * 3.7));
    return [x * k, y * k * flat, z * k];
  };
  sh.grid(rows, segments, at, {
    wrap: true, matrix: m,
    // Laid out from the crown like a map from the pole, so nothing pinches where everybody looks.
    uv: (r, c, f) => { const p = ((r / rows) * 1.86 * size) / pattern; const a = f * TAU; return [0.5 + Math.cos(a) * p, 0.5 + Math.sin(a) * p]; },
    color: (r, c, x, y, z, nx, ny) => mul3(mix3(color, tip, clamp01(ny) * 0.55), 0.46 + 0.54 * sstep(ny, -0.5, 0.6)),
  });
}

/** Plate or lettuce coral: thin ruffled shelves climbing over one another. */
export function plates(sh, m, size, rng, { color, tip }, detail = 1) {
  const n = Math.max(3, Math.round(5.4 * detail));
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU * 1.6 + rng(); const y0 = size * (0.08 + 0.62 * (i / n)); const R = size * (1 - 0.42 * (i / n)) * between(rng, 0.85, 1.1);
    const p = rng() * 9; const T = size * 0.04; const C = detail < 0.9 ? 9 : 14; const Q = detail < 0.9 ? 3 : 5;
    const at = (r, c, lift) => {
      const f = r / Q; const s = c / C; const a = a0 + (s - 0.5) * 2.7; const rr = R * f * (1 + 0.07 * Math.sin(a * 3 + p)) * (0.55 + 0.45 * Math.sin(s * Math.PI) ** 0.5);
      return [Math.cos(a) * rr, y0 + size * 0.2 * f * f + Math.sin(a * 4 + p) * size * 0.045 * f * f + lift * T * (1 - f * 0.85) * Math.sin(s * Math.PI) ** 0.4, Math.sin(a) * rr];
    };
    const opts = { matrix: m, tile: TILE.wart, vAt: (r) => r * 0.12, color: (r, c, x, y, z, nx, ny) => mul3(mix3(color, tip, r === Q ? 0.95 : r === Q - 1 ? 0.25 : 0), ny > 0 ? 1 : 0.45) };
    sh.grid(Q, C, (r, c) => at(r, c, 1), { ...opts, flip: true });
    sh.grid(Q, C, (r, c) => at(r, c, -1), opts);
  }
}

/** Tube sponges: a cluster of tall open chimneys, dark down inside. */
export function chimneys(sh, m, size, rng, { color, tip }, count = 4, segments = 9) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + rng() * 0.6; const d = i ? size * between(rng, 0.17, 0.3) : 0;
    const h = size * (i ? between(rng, 0.5, 0.95) : 1); const r = size * between(rng, 0.09, 0.125); const lean = i ? between(rng, 0.08, 0.26) : 0.04;
    const m2 = m.clone().multiply(stand([Math.cos(a) * d, -size * 0.05, Math.sin(a) * d], [Math.cos(a), 0, Math.sin(a)], lean));
    const p = rng() * 9;
    sh.lathe([[0, h * 0.62], [r * 0.6, h * 0.62], [r * 0.72, h * 0.86], [r * 0.86, h * 0.99], [r * 1.02, h * 1.01], [r * 1.16, h * 0.96], [r * 1.05, h * 0.7], [r * 1.12, h * 0.4], [r * 0.8, h * 0.06], [r * 0.9, -size * 0.06]], segments, {
      matrix: m2, tile: TILE.sponge, perTile: r * 6, radial: (b, t, R, y) => 1 + 0.07 * Math.sin(b * 2 + p + y * 2 / size) + 0.05 * Math.sin(y * 7 / size + p),
      color: (row, c, x, y, z, nx, ny) => (row < 2 ? mul3(color, 0.05) : row === 2 ? mul3(color, 0.3) : mul3(mix3(color, tip, row === 3 || row === 4 ? 0.7 : 0), row > 7 ? 0.6 : 0.95)),
    });
  }
}

/** A barrel sponge: one great ribbed tub. */
export function barrel(sh, m, size, rng, { color, tip }) {
  const p = rng() * 9;
  sh.lathe([[0, size * 0.5], [0.34, 0.52], [0.42, 0.95], [0.47, 1.22], [0.53, 1.25], [0.6, 1.18], [0.68, 0.85], [0.66, 0.5], [0.52, 0.15], [0.5, -0.1]].map(([r, y], i) => (i ? [r * size, y * size] : [r, y])), 32, {
    matrix: m, tile: TILE.sponge, reps: 4, perTile: size * 0.7, radial: (a, t, r) => 1 + (r > size * 0.45 ? 0.055 * Math.sin(a * 16 + p) : 0) + 0.05 * Math.sin(a * 2 + p),
    color: (row, c) => (row < 2 ? mul3(color, 0.05) : mul3(mix3(color, tip, row === 3 || row === 4 ? 0.6 : 0), (row > 7 ? 0.6 : 0.8) + (c % 2 ? 0.16 : -0.14))),
  });
}

/** A small gorgonian for a garden: wedges of net between ribs, all in the atlas. */
export function fan(sh, m, size, rng, { color, tip }) {
  const wedges = 5; const spread = 2.1; const bow = between(rng, 0.1, 0.25) * (rng() < 0.5 ? -1 : 1);
  const at = (a, r) => { const rr = r * size * (1 - 0.1 * Math.abs(a)); return [Math.sin(a) * rr, Math.cos(a) * rr, bow * size * Math.sin(a * 1.3) * Math.sin(a * 1.3) * r]; };
  for (let i = 0; i < wedges; i++) {
    const a0 = (i / wedges - 0.5) * spread; const a1 = ((i + 1) / wedges - 0.5) * spread; const flipU = i % 2;
    const reach = 1 - 0.12 * rng();
    sh.grid(5, 2, (r, c) => at(mix(a0, a1, c / 2), 0.1 + (0.9 * reach * r) / 5), {
      matrix: m, both: true, uv: (r, c) => [atlasU(TILE.net, flipU ? 1 - c / 2 : c / 2), (r / 5) * 0.75 + i * 0.13], color: (r) => mul3(mix3(color, tip, r / 5), 0.9),
    });
  }
  for (let i = 0; i <= wedges; i++) {
    const a = (i / wedges - 0.5) * spread; const n = 4;
    sh.tube(Array.from({ length: n + 1 }, (_, k) => at(a, (k / n) * 0.9)), [0.05, 0.034, 0.025, 0.017, 0.01].map((r) => r * size), { sides: 4, tile: TILE.velvet, perTile: 1, tip: 1, matrix: m, color: () => mul3(color, 0.72) });
  }
}

/** Soft coral: a pale swollen trunk all but lost under bunches of bright polyps. */
export function softTree(sh, m, size, rng, { color, tip }, detail = 1) {
  const pale = mix3(color, lin(0xf6e6e2), 0.62);
  const arms = Math.max(5, Math.round(9 * detail));
  sh.tube([[0, -0.1, 0], [0.04, 0.22, 0], [-0.03, 0.5, 0.03], [0.01, 0.78, 0]].map((p) => p.map((v) => v * size)), [0.16, 0.12, 0.1, 0.05].map((r) => r * size), { sides: 7, tile: TILE.plain, tip: 1, matrix: m, color: shaded(mul3(pale, 0.7), pale, 0, 0.6) });
  const puff = (x, y, z, r) => { const q = between(rng, 0.8, 1.2) * r; sh.ball(x, y, z, q, q * 0.84, q, { segments: 7, rows: 4, tile: TILE.velvet, matrix: m, color: (row, c, X, Y, Z, nx, ny) => mul3(mix3(color, tip, clamp01(ny) * 0.65), 0.6 + 0.42 * clamp01(ny + 0.5)) }); };
  puff(0, size * 0.88, 0, size * 0.17);
  for (let i = 0; i < arms; i++) {
    const f = (i + 0.5) / arms; const a = i * 2.39996 + rng() * 0.4; const y0 = size * mix(0.2, 0.72, f); const out = size * mix(0.42, 0.16, f) * between(rng, 0.8, 1.15);
    const e = [Math.cos(a) * out, y0 + out * 0.5, Math.sin(a) * out];
    sh.tube([[0, y0 - size * 0.05, 0], [e[0] * 0.55, y0 + out * 0.16, e[2] * 0.55], e], [0.055, 0.045, 0.03].map((r) => r * size), { sides: 4, tile: TILE.plain, tip: 0, matrix: m, color: () => mul3(pale, 0.86) });
    puff(e[0], e[1], e[2], size * 0.14);
    puff(e[0] * 1.32 + (rng() - 0.5) * size * 0.12, e[1] - size * 0.07, e[2] * 1.32 + (rng() - 0.5) * size * 0.12, size * 0.1);
    if (detail > 0.7) puff(e[0] * 0.75 + (rng() - 0.5) * size * 0.16, e[1] + size * 0.12, e[2] * 0.75 + (rng() - 0.5) * size * 0.16, size * 0.11);
  }
}

/** Toadstool leather coral: a stalk under a folded cap furred with polyps. */
export function toadstool(sh, m, size, rng, { color, tip }) {
  const p = rng() * 9;
  sh.lathe([[0, 0.72], [0.3, 0.74], [0.62, 0.8], [0.8, 0.74], [0.78, 0.64], [0.5, 0.6], [0.2, 0.46], [0.17, 0.2], [0.24, -0.08]].map(([r, y]) => [r * size, y * size]), 20, {
    matrix: m, tile: TILE.velvet, reps: 4, perTile: size * 0.5, radial: (a, t, r) => (r > size * 0.4 ? 1 + 0.12 * Math.sin(a * 5 + p) + 0.07 * Math.sin(a * 8 - p) : 1),
    color: (row) => (row < 5 ? mix3(color, tip, row / 6) : mul3(color, 0.55)),
  });
}

/** Sea whips: tall rods that bend with the swell. */
export function whips(sh, m, size, rng, { color, tip }, count = 7) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4; const d = size * 0.05 * Math.sqrt(i); const lean = between(rng, 0.05, 0.34); const h = size * between(rng, 0.7, 1.05);
    const P = [0, 0.33, 0.66, 1].map((t) => [Math.cos(a) * (d + lean * h * t * t), h * t - 0.05, Math.sin(a) * (d + lean * h * t * t)]);
    sh.tube(P, [0.026, 0.026, 0.024, 0.016].map((r) => r * size), { sides: 5, tile: TILE.velvet, perTile: size * 0.3, tip: 1, matrix: m, color: shaded(mul3(color, 0.75), tip, 0.4, 1) });
  }
}

/** Short fat tentacles with bright ends: a bubble-tip anemone or a torch coral, by its colours. */
export function tentacles(sh, m, size, rng, { color, tip }, count = 34) {
  for (let i = 0; i < count; i++) {
    const f = Math.sqrt((i + 0.5) / count); const a = i * 2.39996; const lean = f * 1.25 + (rng() - 0.5) * 0.3; const len = size * between(rng, 0.42, 0.62);
    const b = [Math.cos(a) * f * size * 0.34, 0.05 * size, Math.sin(a) * f * size * 0.34];
    const e = [Math.cos(a) * Math.sin(lean) * len, Math.cos(lean) * len, Math.sin(a) * Math.sin(lean) * len];
    sh.tube([b, [b[0] + e[0] * 0.5, b[1] + e[1] * 0.62, b[2] + e[2] * 0.5], [b[0] + e[0], b[1] + e[1], b[2] + e[2]]], [0.032, 0.028, 0.034].map((r) => r * size), { sides: 5, tile: TILE.plain, tip: 1.1, matrix: m, color: shaded(mul3(color, 0.6), tip, 0.72, 0.98) });
  }
}

/** Christmas-tree worms: pairs of little bright spirals, which vanish into the coral if a shadow falls on them. */
export function treeWorms(sh, m, rng, count, surface) {
  const tones = [REEF.blue, REEF.red, REEF.amber, REEF.white, REEF.violet, REEF.orange];
  for (let i = 0; i < count; i++) {
    const { p, n } = surface(rng); const c = lin(pick(rng, tones)); const m1 = m.clone().multiply(stand(p, n, 0.85, rng() * TAU));
    for (const s of [-1, 1]) {
      sh.lathe([[0, 0.34], [0.05, 0.28], [0.045, 0.25], [0.085, 0.19], [0.07, 0.165], [0.115, 0.1], [0.05, 0.07], [0.02, -0.04]], 7, { matrix: m1.clone().multiply(new THREE.Matrix4().makeTranslation(s * 0.09, 0, 0)), color: (r) => mul3(c, r % 2 ? 1.05 : 0.6) });
    }
  }
}

// ---------------------------------------------------------------------------
// The bommie: a coral head, its rock hidden under what lives on it
// ---------------------------------------------------------------------------

/** The outline of a mound at bearing `a`, as a fraction of its radius. */
function reach(a, p) {
  return 1 + 0.17 * Math.sin(a * 2 + p) + 0.11 * Math.cos(a * 3 - p * 1.3) + 0.06 * Math.sin(a * 5 + p * 2.1);
}
/**
 * How high the rock stands at (x, z). A garden draped over a bommie reads this same function, which is
 * what keeps every colony on its rock however craggy the rock is.
 */
export function moundHeight(x, z, radius, height, seed) {
  const a = Math.atan2(x, z); const p = (seed % 89) * 0.4157;
  const t = Math.hypot(x, z) / (radius * reach(a, p));
  if (t >= 1) return 0;
  // Steep flanks under a broad crown, in two or three steps, then boulder-sized lumps over all of it.
  const wall = Math.pow(1 - Math.pow(t, 2.6), 0.62);
  const step = wall + 0.055 * Math.sin(wall * 15 + a * 2 + p);
  const swell = 1 + 0.2 * Math.sin(a - p) * t + 0.12 * Math.sin(a * 2 + p * 1.7) * t;
  const s = 2.1 / Math.max(2.5, radius);
  const lump = fbm(x * s + p, height * 0.2, z * s - p) * 0.34 + noise(x * s * 2.6 - p, 3, z * s * 2.6) * 0.13;
  return Math.max(0, height * (step * swell + lump * sstep(1 - t, 0, 0.3)));
}
function moundNormal(x, z, radius, height, seed) {
  const e = 0.25; const y = moundHeight(x, z, radius, height, seed);
  const n = [-(moundHeight(x + e, z, radius, height, seed) - y) / e, 1, -(moundHeight(x, z + e, radius, height, seed) - y) / e];
  const l = Math.hypot(n[0], n[1], n[2]);
  return [n[0] / l, n[1] / l, n[2] / l];
}

const CRUST_TINTS = [0xffd4d8, 0xe4d4f4, 0xf6ecc8, 0xdfeac8, 0xffe2c4, 0xf4f0e6, 0xd6ece6].map(lin);
function rockTint(seed, height) {
  return (r, c, x, y, z, nx, ny) => {
    const a = noise(x * 0.24 + seed, y * 0.3, z * 0.24) * 3.5 + 3.5;
    const i = Math.min(CRUST_TINTS.length - 2, Math.max(0, Math.floor(a)));
    const hue = mix3(CRUST_TINTS[i], CRUST_TINTS[i + 1], clamp01(a - i));
    // Overhangs and the foot are in shade, and shade is what gives the rock its weight.
    const shade = (0.5 + 0.5 * sstep(y, 0, height * 0.5)) * (0.52 + 0.48 * sstep(ny, -0.1, 0.7)) * (0.86 + 0.24 * noise(x * 0.9, y * 0.9 + seed, z * 0.9));
    return mul3(hue, shade * 0.98);
  };
}

function moundShell(sh, radius, height, seed, { rows = 15, segments = 40 } = {}) {
  const p = (seed % 89) * 0.4157;
  // More rings near the rim, because that is where the wall is.
  const at = (r, c) => {
    if (r === rows) { const q = at(rows - 1, c); return [q[0] * 1.02, -1.6, q[2] * 1.02]; }
    const t = Math.min(0.999, 1 - Math.pow(1 - r / (rows - 1), 1.7)); const a = (c / segments) * TAU;
    const d = t * radius * reach(Math.PI / 2 - a, p); const x = Math.cos(a) * d; const z = Math.sin(a) * d;
    return [x, moundHeight(x, z, radius, height, seed), z];
  };
  // How far a string runs down the rock to each ring, so the growth on a wall is not stretched into stripes.
  const run = [0];
  for (let r = 1; r <= rows; r++) {
    let d = 0;
    for (let c = 0; c < segments; c += 4) { const q = at(r, c); const o = at(r - 1, c); d += Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]); }
    run.push(run[r - 1] + d / Math.ceil(segments / 4));
  }
  sh.grid(rows, segments, at, {
    wrap: true, color: rockTint(seed, height),
    uv: (r, c, f) => { const q = run[r] / 7.5; const a = f * TAU; return [0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q]; },
  });
}

// What each kind of colony is really coloured, base then growing edge.
const PAINTS = {
  staghorn: [[0xc98a3c, 0xf6e9c4], [0x5a78d8, 0xcfe2ff], [0xb9a23c, 0xf4efc0], [0x8a5fd0, 0xe6d2ff], [0x3fa88c, 0xd6fbe4]],
  cauliflower: [[0xe0568c, 0xffb6cc], [0xc24fb0, 0xf6b4ea], [0xd9b23c, 0xfbeeb0], [0x77b04a, 0xe2f6b2]],
  table: [[0xa8894a, 0xf0e2b4], [0x4f9c8a, 0xc8f4de], [0xb06a8c, 0xf4c6da], [0x6a7fc0, 0xd0def8]],
  plates: [[0xc05a7a, 0xf8c0cc], [0x6c9c48, 0xdcf0a4], [0x7a5cc0, 0xd6c4fa], [0xc87a34, 0xf6d49c]],
  tubes: [[0xf08a1e, 0xffc868], [0xe8c22c, 0xfff0a0], [0x9a5fd8, 0xdcbcff], [0xe0586a, 0xffb4b4]],
  barrel: [[0xb05a4a, 0xe8a88c], [0x9a6a94, 0xdcb4d4]],
  fan: [[0xd0389a, 0xf08ad0], [0xf07a28, 0xffb870], [0x8a4fd0, 0xc89cf8], [0xe0b030, 0xfae07c], [0xd8382c, 0xff8a70]],
  soft: [[0xe8487e, 0xffa0bc], [0xf0682c, 0xffb478], [0x9c4fd8, 0xd8a8ff], [0xd8324c, 0xff8c94], [0xf0c43c, 0xfff0a8]],
  toadstool: [[0xc8a878, 0xf6ecd0], [0x9cb878, 0xeaf8c8]],
  whips: [[0xe0402c, 0xff9a70], [0xf0a02c, 0xffdc88], [0xa45ce0, 0xdcb0ff]],
  tentacles: [[0x4fa850, 0xf08ad8], [0x3f9cb0, 0xc8fff0], [0xc89a50, 0xc890ff]],
  dome: [[0xb0a03c, 0xe4e08a], [0x6fa84c, 0xc4ec9c], [0xc48a4c, 0xf0d09c], [0x5c9c94, 0xb8ecdc], [0xb87088, 0xf0bccc]],
};
/** A colony's two colours: the kind's own, or two steps of a colour the record asked for. */
export function paint(rng, kind, palette) {
  if (palette?.length) {
    const c = jitter(rng, pick(rng, palette), 0.02, 0.06, 0.04);
    return { color: c, tip: mix3(c, [1, 0.96, 0.84], 0.45) };
  }
  const [a, b] = pick(rng, PAINTS[kind]);
  return { color: jitter(rng, a), tip: jitter(rng, b, 0.015, 0.05, 0.03) };
}

// A garden's mix on open sand, and draped over rock, where a flat shelf low on a flank reads as litter.
const ON_SAND = ['staghorn', 'staghorn', 'table', 'cauliflower', 'cauliflower', 'dome', 'dome', 'tubes', 'soft', 'plates', 'toadstool', 'whips', 'tentacles'];
const ON_ROCK = ['staghorn', 'staghorn', 'cauliflower', 'cauliflower', 'cauliflower', 'soft', 'soft', 'fan', 'fan', 'tubes', 'dome', 'whips', 'table', 'tentacles'];

function plant(sh, domes, kind, m, s, rng, palette, detail) {
  const c = paint(rng, kind, palette);
  if (kind === 'staghorn') staghorn(sh, m, s * 1.7, rng, c, detail * 0.62);
  else if (kind === 'cauliflower') cauliflower(sh, m, s * 1.25, rng, c, detail * 0.8);
  else if (kind === 'table') table(sh, m, s * 1.5, rng, c, detail * 0.7);
  else if (kind === 'plates') plates(sh, m, s * 1.25, rng, c, detail * 0.8);
  else if (kind === 'tubes') chimneys(sh, m, s * 1.9, rng, c, detail > 0.7 ? 4 : 3, 8);
  else if (kind === 'fan') fan(sh, m, s * 2.1, rng, c);
  else if (kind === 'soft') softTree(sh, m, s * 1.7, rng, c, detail * 0.8);
  else if (kind === 'toadstool') toadstool(sh, m, s * 1.05, rng, c);
  else if (kind === 'whips') whips(sh, m, s * 2.2, rng, c, 6);
  else if (kind === 'tentacles') tentacles(sh, m, s * 1.3, rng, c, Math.round(22 * detail));
  else dome(domes, m, s * 0.95, rng, c, { segments: detail > 0.7 ? 18 : 14, rows: 7 });
}

/** A coral-covered patch, on the sand or (`mound`, the bommie's height) over a bommie beside it. */
export function coralGarden({ radius = 7, count = 26, seed = 47, height = 1, palette, mound = 0, moundSeed = null, detail = 1, kinds = null } = {}) {
  const rng = seededRandom(seed);
  // The reef world says `mound: true` and leaves its rock at the bommie's own defaults, seeded 20 lower.
  const loose = mound === true;
  const rockRadius = loose ? 6 : radius; const rockHeight = loose ? 5 : mound; const rockSeed = moundSeed ?? seed - (loose ? 20 : 1);
  const y0 = (x, z) => (mound ? moundHeight(x, z, rockRadius, rockHeight, rockSeed) : 0);
  const sh = new Shell(); const domes = new Shell();
  const mixOf = kinds ?? (mound ? ON_ROCK : ON_SAND);
  let bag = [];
  for (let i = 0; i < count; i++) {
    if (!bag.length) bag = [...mixOf];
    const kind = bag.splice(Math.floor(rng() * bag.length), 1)[0];
    // A golden-angle spread, loosened: free draws leave bald patches beside heaps.
    const f = mound ? Math.pow((i + 0.4 + rng() * 0.5) / count, 0.4) * 0.95 : Math.sqrt((i + 0.4 + rng() * 0.5) / count); const a = i * 2.39996 + (rng() - 0.5) * 0.8;
    const d = f * (mound ? Math.min(radius, rockRadius) * reach(a, (rockSeed % 89) * 0.4157) : radius);
    const x = Math.sin(a) * d; const z = Math.cos(a) * d;
    const s = height * between(rng, 0.8, 1.5) * (mound ? 1.3 : 1.05);
    const n = mound ? moundNormal(x, z, rockRadius, rockHeight, rockSeed) : null;
    // Corals lean out from a wall but always turn back up toward the light.
    const flatKind = kind === 'table' || kind === 'plates';
    plant(sh, domes, kind, stand([x, y0(x, z) - (n ? 0.12 : 0.02), z], n, flatKind ? 0.1 : 0.55, kind === 'fan' ? Math.PI / 2 - a + (rng() - 0.5) : rng() * TAU), s, rng, palette, detail);
  }
  const g = group();
  if (sh.count) g.add(sh.mesh());
  if (domes.count) g.add(domes.mesh(domeMaterial(seed % 2 ? 'star' : 'brain')));
  return smallShadows(g, detail);
}

// A second drawing into the shadow map is worth it for colonies a student stands among, and not for a far ridge.
function smallShadows(g, detail, from = 0) { if (detail < 1) g.children.slice(from).forEach((m) => { m.castShadow = false; }); return g; }

/** A coral head: the rock, and the big old colonies that are part of it. */
export function coralBommie({ radius = 6, height = 5, seed = 41, color = null, detail = 1 } = {}) {
  const rng = seededRandom(seed);
  const rock = new Shell(); const sh = new Shell(); const domes = new Shell();
  moundShell(rock, radius, height, seed, { rows: detail < 0.7 ? 11 : 15, segments: detail < 0.7 ? 28 : 40 });
  if (color != null && color !== REEF.rock) { const k = lin(color); for (let i = 0; i < rock.c.length; i++) rock.c[i] *= 0.4 + k[i % 3]; }
  const p = (seed % 89) * 0.4157;
  // A skirt of low heads where the wall meets the sand, so no bommie ever stands on a clean line.
  const foot = Math.round(radius * (detail < 0.7 ? 0.8 : 1.15));
  for (let i = 0; i < foot; i++) {
    const a = ((i + rng() * 0.7) / foot) * TAU; const d = radius * reach(a, p) * between(rng, 0.92, 1.08); const s = between(rng, 0.7, 1.35);
    const m = stand([Math.sin(a) * d, -0.1, Math.cos(a) * d], null, 0, rng() * TAU);
    if (i % 3 === 2) plant(sh, domes, 'cauliflower', m, s * 0.8, rng, null, detail * 0.8);
    else dome(domes, m, s, rng, paint(rng, 'dome'), { segments: detail < 0.7 ? 10 : 14, rows: detail < 0.7 ? 4 : 6 });
  }
  // Shelves standing out of the steep flank: the overhang a height field cannot have.
  const ledges = Math.round(radius * (detail < 0.7 ? 0.5 : 0.75));
  for (let i = 0; i < ledges; i++) {
    const a = ((i + 0.5 + rng() * 0.5) / ledges) * TAU; const d = radius * reach(a, p) * between(rng, 0.76, 0.9);
    const x = Math.sin(a) * d; const z = Math.cos(a) * d;
    plant(sh, domes, i % 2 ? 'plates' : 'table', stand([x, moundHeight(x, z, radius, height, seed) - 0.25, z], null, 0, rng() * TAU), between(rng, 0.8, 1.15), rng, null, detail * 0.8);
  }
  return smallShadows(group(rock.mesh(rockMaterial()), sh.count ? sh.mesh() : null, domes.count ? domes.mesh(domeMaterial(seed % 2 ? 'brain' : 'star')) : null), detail, 1);
}

/** Loose living rock with a hole in it: `mouth` wide and `mouthHeight` tall, facing +Z, dark inside. */
export function reefCave({ width = 16, height = 10, mouth = 5.5, mouthHeight = 6.5, recess = 5, seed = 43 } = {}) {
  const rng = seededRandom(seed);
  const rock = new Shell(); const sh = new Shell(); const domes = new Shell();
  const W = width / 2; const depth = recess + 3.5; const mw = mouth / 2;
  const cols = 44; const rows = 22;
  // One hill of rock seen as a sheet over the ground plan (u across, v from the front lip to the back),
  // with the mouth pushed in as part of the same surface, so there is no seam round the hole to gape.
  const inMouth = (x, y) => { // 0 at the rim of the arch, 1 well inside it
    const ax = Math.abs(x + 0.35 * Math.sin(y * 1.3 + seed)) / mw; const top = mouthHeight * Math.sqrt(Math.max(0, 1 - Math.min(1, ax) ** 2.4)) * (1 + 0.05 * Math.sin(x * 3));
    return y < top ? sstep(Math.min((1 - ax) * mw, top - y), 0, 1.15) : 0;
  };
  const at = (r, c) => {
    const s = (c / cols) * 2 - 1; const t = r / rows; // t: 0 at the sand in front, up and over the crown, down to the sand behind
    const wall = 1 - Math.pow(Math.abs(s), 3.2); const top = height * (0.3 + 0.7 * wall) * (0.92 + 0.1 * Math.sin(s * 5 + seed));
    let x = s * W * (1 + 0.05 * Math.sin(t * 9 + seed)); let y; let z;
    if (t < 0.62) { const q = t / 0.62; y = top * Math.pow(q, 0.92); z = depth / 2 - depth * 0.24 * q * q - depth * 0.1 * s * s; } else { const q = (t - 0.62) / 0.38; y = top * Math.cos(q * Math.PI / 2); z = depth / 2 - depth * 0.24 - depth * 0.76 * Math.sin(q * Math.PI / 2) - depth * 0.1 * s * s; }
    const lump = fbm(x * 0.42 + seed, y * 0.42, z * 0.42) * 1.35 + noise(x * 1.1, y * 1.1 + seed, z * 1.1) * 0.35;
    const hole = t < 0.62 ? inMouth(x, y) : 0;
    z += lump * (1 - hole) * (y > 0.3 ? 1 : 0.4); y += lump * 0.3 * sstep(y, 0.4, 2) * (1 - hole); x += noise(y, z, x + seed) * 0.3 * (1 - hole);
    z -= hole * recess;
    if (r === 0 || r === rows) y = -1;
    return [x, y, z];
  };
  const tint = rockTint(seed, height);
  rock.grid(rows, cols, at, {
    uv: (r, c) => { const q = at(r, c); return [q[0] / 6.5, (q[1] - q[2] * 0.7) / 6.5]; },
    color: (r, c, x, y, z, nx, ny) => { const h = r / rows < 0.62 ? inMouth(x, y) : 0; const deep = h * sstep(depth / 2 - z, 1.6, recess * 0.8); return mul3(tint(r, c, x, y, z, nx, ny + 0.3), mix(1, 0.05, deep)); },
  });
  const perch = (x, t) => { const c = ((x / W + 1) / 2) * cols; return at(Math.round(t * rows), Math.round(c)); };
  // Growth round the brow and up the shoulders, never across the hole.
  const spots = [[-0.66, 0.2], [0.68, 0.24], [-0.82, 0.42], [0.84, 0.4], [-0.5, 0.56], [-0.16, 0.6], [0.2, 0.62], [0.52, 0.55], [-0.72, 0.64], [0.74, 0.66], [0, 0.72], [-0.36, 0.76], [0.4, 0.78], [-0.92, 0.12], [0.94, 0.14]];
  const kinds = ['soft', 'fan', 'cauliflower', 'tubes', 'staghorn', 'soft', 'cauliflower', 'fan', 'dome', 'staghorn', 'whips', 'cauliflower', 'tubes', 'dome', 'dome'];
  spots.forEach(([u, t], i) => {
    const q = perch(u * W, t); const a = Math.atan2(u, 0.5);
    plant(sh, domes, kinds[i], stand([q[0], q[1] - 0.15, q[2]], [Math.sin(a) * 0.8, 0.4, t < 0.6 ? 0.8 : -0.1], 0.34, rng() * 0.8), between(rng, 0.85, 1.25), rng, null, 0.9);
  });
  // The brow itself: small soft corals hanging over the dark.
  for (let i = 0; i < 7; i++) {
    const x = mix(-0.85, 0.85, i / 6) * mw; const y = mouthHeight * Math.sqrt(Math.max(0, 1 - Math.abs(x / mw) ** 2.4)) + 0.35;
    const z = depth / 2 - depth * 0.24 * (y / height) ** 2 + 0.1;
    plant(sh, domes, i % 2 ? 'soft' : 'cauliflower', stand([x, y, z], [x / mw * 0.5, 0.2, 1], 0.75, rng() * TAU), between(rng, 0.5, 0.75), rng, null, 0.7);
  }
  return group(rock.mesh(rockMaterial()), sh.mesh(), domes.count ? domes.mesh(domeMaterial('star')) : null);
}

// ---------------------------------------------------------------------------
// Single corals, at the size a student stands beside
// ---------------------------------------------------------------------------

export function brainCoral({ radius = 2.4, seed = 53, color = REEF.gold } = {}) {
  const rng = seededRandom(seed); const sh = new Shell(); const worms = new Shell();
  const c = lin(color); const id = new THREE.Matrix4(); const s = seed * 1.7;
  const K = (x, y, z) => 1 + 0.1 * noise(x * 1.5 + s, y * 1.5, z * 1.5) + 0.05 * noise(x * 3.3, y * 3.3 + s, z * 3.3);
  const rows = 22; const cols = 52; const flat = 0.84;
  const point = (p, a) => { const x = Math.cos(a) * Math.sin(p); const z = Math.sin(a) * Math.sin(p); const y = Math.cos(p); const k = K(x, y, z) * radius; return [x * k, y * k * flat + radius * 0.1, z * k]; };
  sh.grid(rows, cols, (r, k) => point((r / rows) * 1.95, (k / cols) * TAU), {
    wrap: true,
    uv: (r, k, f) => { const p = ((r / rows) * 1.95 * radius) / 1.75; const a = f * TAU; return [0.5 + Math.cos(a) * p, 0.5 + Math.sin(a) * p]; },
    color: (r, k, x, y, z, nx, ny) => mul3(mix3(mul3(c, 0.86), mix3(c, [0.9, 1, 0.6], 0.3), clamp01(ny)), 0.42 + 0.62 * sstep(ny, -0.6, 0.5)),
  });
  treeWorms(worms, id, rng, 7, (g) => { const p = 0.35 + g() * 0.95; const a = g() * TAU; const q = point(p, a); const l = Math.hypot(q[0], q[1], q[2]); return { p: q, n: [q[0] / l, q[1] / l, q[2] / l] }; });
  return group(sh.mesh(domeMaterial('brain')), worms.mesh());
}

export function seaFan({ width = 5, height = 6, color = REEF.magenta, seed = 59 } = {}) {
  const rng = seededRandom(seed); const c = lin(color); const tip = mix3(c, [1, 0.8, 0.86], 0.3); const g = group();
  const bow = 0.16 * width; const p = rng() * 6;
  const at = (u, v) => [(u - 0.5) * width, v * height, bow * Math.sin((u - 0.5) * 2.6 + p) * (0.3 + v) + 0.1 * width * Math.sin(v * 2.4 + p)];
  const sheet = new Shell();
  sheet.grid(10, 10, (r, k) => at(k / 10, r / 10), { both: true, flip: true, uv: (r, k) => [0.02 + 0.96 * k / 10, 0.005 + 0.99 * r / 10], color: (r, k) => mul3(mix3(c, tip, r / 10), 1.3 + 0.14 * Math.sin(k + r)) });
  const net = fanTexture();
  const lace = mesh(sheet.geometry(), standard({ vertexColors: true, map: net, alphaTest: 0.42, roughness: 0.8, metalness: 0 }));
  g.add(lace);
  // The ribs a hand could take hold of, over the same lines the net is painted with.
  const ribs = new Shell();
  for (let i = 0; i < 9; i++) {
    const a = mix(-1.18, 1.18, i / 8); const L = 0.74 * fanRim(a);
    const P = Array.from({ length: 7 }, (_, k) => { const r = (k / 6) * L; return at(0.5 + Math.sin(a) * r, Math.cos(a) * r); });
    ribs.tube(P, P.map((_, k) => width * mix(0.017, 0.004, k / 6)), { sides: 5, tile: TILE.velvet, perTile: 0.8, tip: 1, color: () => mul3(c, 0.7) });
  }
  ribs.tube([[0, -0.3, at(0.5, 0)[2]], at(0.5, 0), at(0.5, 0.08)], [width * 0.045, width * 0.034, width * 0.024], { sides: 8, tile: TILE.velvet, tip: 1, color: () => mul3(c, 0.6) });
  dome(ribs, stand([0, -0.1, at(0.5, 0)[2]]), width * 0.12, rng, { color: lin(REEF.rockPink), tip: lin(REEF.rockPink) }, { segments: 10, rows: 5, pattern: 40 });
  g.add(ribs.mesh());
  return g;
}

export function tubeSponge({ count = 4, height = 3, color = REEF.orange, seed = 67 } = {}) {
  const rng = seededRandom(seed); const sh = new Shell(); const c = lin(color);
  chimneys(sh, new THREE.Matrix4(), height * 1.04, rng, { color: c, tip: mix3(c, [1, 0.95, 0.7], 0.45) }, count, 18);
  return group(sh.mesh());
}

export function barrelSponge({ height = 4, color = 0xb05a4a, seed = 69 } = {}) {
  const sh = new Shell(); const c = lin(color);
  barrel(sh, new THREE.Matrix4(), height / 1.25, seededRandom(seed), { color: c, tip: mix3(c, [1, 0.8, 0.7], 0.5) });
  return group(sh.mesh());
}

/** One big colony on its own: `kind` any of the garden's, to `size` feet. */
export function coralColony({ kind = 'staghorn', size = 3, seed = 71, color = null, tip = null } = {}) {
  const rng = seededRandom(seed); const sh = new Shell(); const domes = new Shell(); const m = new THREE.Matrix4();
  const c = color != null ? { color: lin(color), tip: tip != null ? lin(tip) : mix3(lin(color), [1, 0.96, 0.84], 0.5) } : paint(rng, PAINTS[kind] ? kind : 'staghorn');
  if (kind === 'cauliflower') cauliflower(sh, m, size, rng, c, 1.6);
  else if (kind === 'table') table(sh, m, size, rng, c, 1.7);
  else if (kind === 'plates') plates(sh, m, size, rng, c, 1.5);
  else if (kind === 'soft') softTree(sh, m, size, rng, c, 1.5);
  else if (kind === 'toadstool') toadstool(sh, m, size, rng, c);
  else if (kind === 'whips') whips(sh, m, size, rng, c, 11);
  else if (kind === 'dome') dome(domes, m, size, rng, c, { segments: 36, rows: 14 });
  else staghorn(sh, m, size, rng, c, 1.5);
  return group(sh.count ? sh.mesh() : null, domes.count ? domes.mesh(domeMaterial('star')) : null);
}
