import * as THREE from 'three';
import { group, seededRandom, standard } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { Shell, REEF, TAU, TILE, alive, atlasU, cells, clamp01, coralMaterial, curve, jitter, lin, living, mix, mix3, mul3, noise, pixels, sharedTexture, sstep, stand, tileNoise } from './kit.js';

// What lives on the bottom: sea stars, anemones, clams, urchins, cucumbers and the seagrass.

const between = (rng, a, b) => a + rng() * (b - a);

/** Pale beads on a darker skin, wrapping both ways. */
function beads() {
  return sharedTexture('sea-beads', 256, 256, (ctx, w, h) => {
    const n = tileNoise(191);
    pixels(ctx, w, h, (x, y, out) => {
      const u = x / w; const v = y / h; const c = cells(u * 13, v * 13, 13, 13, 193, 0.5); const f = cells(u * 31, v * 31, 31, 31, 197, 0.8);
      const k = 0.68 + 0.36 * (1 - sstep(c.d1, 0.14, 0.34)) + 0.1 * (1 - sstep(f.d1, 0.1, 0.4)) + (n(u * 8, v * 8, 8, 8) - 0.5) * 0.14;
      out[0] = out[1] = out[2] = 255 * clamp01(k);
    });
  });
}

export function starfish({ size = 2, color = 0xd4392c, seed = 23, arms = 5 } = {}) {
  const rng = seededRandom(seed); const tone = lin(color); const pale = mix3(tone, [1, 0.92, 0.76], 0.5); const sh = new Shell();
  const R = size * 0.52; const cols = arms * 14; const p = rng() * 9; const top = 11;
  const bendOf = Array.from({ length: arms }, () => (rng() - 0.5) * 0.5); const long = Array.from({ length: arms }, () => between(rng, 0.9, 1.08));
  const at = (r, c) => {
    const a = (c / cols) * TAU; const k = a / TAU * arms; const i = Math.round(k) % arms; const off = (k - Math.round(k)) * 2; // -1..1 across an arm
    // The rim: long arms with a proper web between them, never a cut-out star.
    const rim = R * mix(0.3, 1 * long[i], Math.pow(1 - Math.abs(off), 1.75)); const t = r <= top ? r / top : 1 - (r - top) / 3;
    const d = rim * t; const swing = bendOf[i] * (d / R) ** 2 * (1 - Math.abs(off)); const arch = Math.pow(Math.max(0, 1 - t ** 2.2), 0.62);
    const y = r <= top ? 0.02 * size + size * (0.045 + 0.085 * (1 - d / R * 0.72)) * arch : 0.01 * size * (r === top ? 1 : 0);
    return [Math.sin(a + swing) * d, y, Math.cos(a + swing) * d];
  };
  sh.grid(top + 3, cols, at, {
    wrap: true, flip: 'auto', uv: (r, c) => { const q = at(r, c % cols); return [q[0] / (size * 0.5), q[2] / (size * 0.5)]; },
    color: (r, c, x, y, z) => { if (r > top) return mul3(pale, 0.8); const k = (c / cols) * arms; const off = Math.abs(k - Math.round(k)) * 2; return mul3(mix3(tone, pale, Math.max(1 - sstep(off, 0.04, 0.2), sstep(r / top, 0.86, 1)) * 0.6), 0.92 + 0.16 * noise(x * 5 + p, 2, z * 5)); },
  });
  // The ridge of knobs down every arm, and the small round plate it drinks sea water through.
  for (let i = 0; i < arms; i++) for (let k = 1; k < 9; k++) for (const side of k < 7 ? [-1, 0, 1] : [0]) {
    const a = (i / arms) * TAU; const d = (k / 9) * R * long[i]; const t = d / (R * long[i]); const off = side * 0.13 * size * (1 - t * 0.8); const swing = bendOf[i] * (d / R) ** 2;
    const s = size * 0.017 * (1.25 - 0.6 * t) * (side ? 0.8 : 1.15); const x = Math.sin(a + swing) * d + Math.cos(a) * off * 0.62; const z = Math.cos(a + swing) * d - Math.sin(a) * off * 0.62;
    const y = 0.02 * size + size * (0.045 + 0.085 * (1 - (d / R) * 0.72)) * Math.pow(Math.max(0, 1 - (t * (side ? 1.18 : 1)) ** 2.2), 0.62); if (y > 0.03 * size) sh.ball(x, y, z, s, s * 0.9, s, { segments: 6, rows: 3, color: () => mul3(pale, 1.05) });
  }
  sh.ball(R * 0.14, size * 0.145, R * 0.1, size * 0.022, size * 0.012, size * 0.022, { segments: 9, rows: 4, color: () => [0.95, 0.9, 0.75] });
  const map = beads(); return group(sh.mesh(standard({ vertexColors: true, map, bumpMap: map, bumpScale: 2.2, roughness: 0.7, metalness: 0 })));
}

export function seaAnemone({ radius = 2.6, tentacles = 130, color = REEF.orange, tip = 0xf0d8c0, seed = 61 } = {}) {
  const rng = seededRandom(seed); const tone = lin(color); const end = lin(tip); const S = radius / 2.6; const flesh = mix3(tone, lin(REEF.violet), 0.25);
  const list = Array.from({ length: tentacles }, (_, i) => {
    const f = Math.sqrt((i + 0.5) / tentacles); const a = i * 2.39996 + (rng() - 0.5) * 0.25; const lean = Math.pow(f, 1.3) * 1.42 + (rng() - 0.5) * 0.22; const len = between(rng, 1.7, 2.45) * (1 - 0.12 * f);
    const base = [Math.sin(a) * f * 1.95, 1.72 - 0.42 * f * f, Math.cos(a) * f * 1.95]; const dir = [Math.sin(a) * Math.sin(lean), Math.cos(lean), Math.cos(a) * Math.sin(lean)];
    return { base, dir, len, p: rng() * TAU, a, light: between(rng, 0.85, 1.1) };
  });
  const build = (phase) => {
    const sh = new Shell();
    sh.lathe([[0, 1.62], [1.0, 1.66], [1.86, 1.42], [2.06, 1.2], [1.9, 0.92], [1.5, 0.5], [1.52, 0.18], [1.95, -0.06]].map(([r, y]) => [r, y]), 30, { tile: TILE.velvet, reps: 5, perTile: 1.4, radial: (a, t, r) => 1 + 0.05 * Math.sin(a * 9) * sstep(r, 1, 1.8), color: (r) => (r < 2 ? mul3(tone, 0.45) : mul3(flesh, r === 3 ? 1.1 : 0.85)) });
    for (const t of list) {
      const P = []; const n = 6;
      for (let k = 0; k <= n; k++) {
        const s = k / n; const w = s * s * 0.34; const wave = phase + t.p * 0.35 + t.base[0] * 0.5 - s * 1.5; const droop = 0.42 * s * s * Math.hypot(t.dir[0], t.dir[2]);
        P.push([t.base[0] + t.dir[0] * t.len * s + Math.sin(wave) * w, t.base[1] + t.dir[1] * t.len * s - droop + 0.3 * s * Math.sin(s * 3), t.base[2] + t.dir[2] * t.len * s + Math.cos(wave * 1 + 1) * w * 0.7]);
      }
      // Bulb-tipped, the way a clownfish's own anemone is.
      sh.tube(P, [0.115, 0.105, 0.098, 0.092, 0.088, 0.108, 0.1], { sides: 6, tile: TILE.plain, perTile: 2, tip: 0.9, color: (q, f, x, y, z, nx, ny) => mul3(mix3(mul3(tone, 0.5 + 0.5 * sstep(q, 0, 0.55)), end, sstep(q, 0.76, 0.93)), t.light) });
    }
    return sh;
  };
  const m = living(build, coralMaterial({ bumpScale: 0.3, roughness: 0.4 }), { freq: 0.95, harmonics: 1, samples: 6, phase: seed, every: 2 });
  m.scale.setScalar(S);
  return alive(group(m), (dt, time) => m.userData.pose(time), { still: reducedMotion, far: 95 });
}

export function giantClam({ size = 2.6, seed = 71, mantle = 0x2fa0a8 } = {}) {
  const rng = seededRandom(seed); const shell = lin(0xe9dfca); const inside = lin(0xf6f1e6); const tone = lin(mantle); const deep = mix3(mul3(tone, 0.28), lin(0x20308a), 0.35); const bright = mix3(tone, [0.35, 1, 0.92], 0.45); const p = rng() * 9;
  // One unit long: two fans of deep folds hinged at the bottom, meeting at both ends, gaping between, and the
  // coloured flesh rolled out over their lips. u runs end to end along a lip, v from the hinge up to it.
  const valve = (s, u, v, thick, open) => {
    const q = u * 1.5; const round = Math.sqrt(Math.max(0, Math.cos(q))); const fold = Math.cos(u * Math.PI * 5); const R = 0.6 * (1 + 0.1 * fold * v * v * round); const deep2 = v * v * round;
    const gape = 0.02 + (0.27 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.55) * (1 + 0.24 * fold * v) - 0.05 * deep2) * round * open;
    return [Math.sin(q) * R * v * 1.06, 0.03 + (0.1 + Math.cos(q) * 0.9) * R * v, s * Math.max(0.004, gape - thick)];
  };
  const C = 50;
  const build = (phase) => {
    const sh = new Shell(); const open = 1 + 0.06 * Math.sin(phase); const un = (c, n = C) => (c / n) * 2 - 1;
    for (const s of [-1, 1]) {
      const ridge = (r, c) => { const k = 0.7 + 0.22 * Math.cos(un(c) * Math.PI * 5) + (r % 3 === 0 ? 0.1 : -0.04); return mul3(mix3(shell, lin(0x9a9272), sstep(1 - r / 12, 0.45, 1) * 0.7), k * 1.05); };
      sh.grid(12, C, (r, c) => valve(s, un(c), r / 12, 0, open), { flip: s > 0, tile: TILE.crust, reps: 3, vAt: (r) => r * 0.07, color: ridge });
      sh.grid(12, C, (r, c) => valve(s, un(c), r / 12, 0.035, open), { flip: s < 0, tile: TILE.plain, color: (r) => mul3(inside, 0.4 + 0.6 * (r / 12)) });
      sh.grid(1, C, (r, c) => { const q = valve(s, un(c), 1, r ? 0.035 : 0, open); return [q[0], q[1] + 0.004, q[2]]; }, { both: true, color: () => inside });
      const M = 60;
      sh.grid(8, M, (r, c) => {
        const u = un(c, M) * 0.94; const v = r / 8; const lip = valve(s, u, 1, 0.01, open); const round = Math.sqrt(Math.max(0, Math.cos(u * 1.5)));
        const roll = sstep(v, 0.55, 1); const wave = 0.016 * Math.sin(u * 27 + p + s) + 0.009 * Math.sin(phase + u * 9);
        return [lip[0] * (1 + 0.05 * roll), lip[1] - 0.1 * round * (1 - sstep(v, 0, 0.6)) + 0.045 * Math.sin(v * Math.PI) * round - 0.05 * roll * round + wave * v, mix(s * 0.01, lip[2], sstep(v, 0, 0.72)) + s * roll * (0.055 + wave * 1.6) * (0.3 + 0.7 * round)];
      }, { both: true, uv: (r, c) => [atlasU(TILE.velvet, Math.abs(((c / 15) % 2) - 1)), r * 0.1 + (s > 0 ? 0.5 : 0)], color: (r, c, x, y, z) => { const v = r / 8; const spot = sstep(noise(x * 30, 3, z * 30 + s), 0.12, 0.4); return mix3(mix3(mix3(deep, tone, sstep(v, 0.05, 0.6)), bright, sstep(v, 0.7, 1)), [0.95, 0.85, 0.35], spot * 0.55 * (1 - sstep(v, 0.75, 0.95))); } });
    }
    sh.lathe([[0.02, 0.5], [0.04, 0.62], [0.058, 0.6], [0.066, 0.46], [0, 0.44]], 12, { matrix: new THREE.Matrix4().makeTranslation(0.14, 0.03, 0), color: (r) => (r === 0 ? mul3(deep, 0.2) : bright) });
    return sh;
  };
  const m = living(build, coralMaterial({ bumpScale: 0.9, roughness: 0.42 }), { freq: 0.7, harmonics: 1, samples: 6, phase: seed, every: 2 });
  m.scale.setScalar(size); m.position.y = -0.05 * size;
  return alive(group(m), (dt, time) => m.userData.pose(time), { still: reducedMotion, far: 80 });
}

export function seaUrchin({ radius = 0.65, spines = 52, seed = 73, color = 0x2b2230 } = {}) {
  const rng = seededRandom(seed); const sh = new Shell(); const tone = lin(color); const glow = mix3(tone, lin(0x7a3fb8), 0.4);
  sh.ball(0, radius * 0.72, 0, radius, radius * 0.74, radius, { segments: 14, rows: 9, tile: TILE.wart, color: (r, c, x, y, z) => mix3(tone, lin(0x3a8cff), sstep(noise(x * 9, y * 9, z * 9 + seed), 0.5, 0.6) * 0.9) });
  const n = Math.round(spines * 1.7);
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 1.52; const r = Math.sqrt(Math.max(0, 1 - y * y)); const a = i * 2.39996; const d = [Math.cos(a) * r, y, Math.sin(a) * r]; const len = radius * between(rng, 1.7, 2.9) * (0.72 + 0.28 * clamp01(y + 0.4));
    const b = [d[0] * radius * 0.92, radius * 0.72 + d[1] * radius * 0.68, d[2] * radius * 0.92]; const e = [b[0] + d[0] * len, Math.max(0.03, b[1] + d[1] * len), b[2] + d[2] * len];
    sh.tube([b, [mix(b[0], e[0], 0.5), mix(b[1], e[1], 0.5), mix(b[2], e[2], 0.5)], e], [radius * 0.05, radius * 0.03, 0.002], { sides: 4, tile: TILE.plain, color: (t) => mix3(glow, tone, t) });
  }
  return group(sh.mesh(coralMaterial({ roughness: 0.35, bumpScale: 0.6 })));
}

export function seaCucumber({ length = 2.4, seed = 79, color = 0x7a5636 } = {}) {
  const rng = seededRandom(seed); const sh = new Shell(); const tone = lin(color); const pale = mix3(tone, [1, 0.88, 0.66], 0.5); const p = rng() * 9; const r = length * 0.125;
  const { P, R } = curve([[-0.08, r * 0.8, -0.5], [0.05, r * 0.88, -0.2], [-0.03, r * 0.9, 0.12], [0.06, r * 0.86, 0.5]].map((q) => [q[0] * length, q[1], q[2] * length]), [r * 0.55, r * 1.05, r * 1.08, r * 0.62], 26);
  sh.tube(P, R.map((v, i) => v * (1 + 0.05 * Math.sin(i * 1.9 + p))), { sides: 14, tile: TILE.wart, perTile: length * 0.3, root: true, tip: 0.8, squash: 0.94, color: (t, f, x, y, z, nx, ny) => mix3(mul3(tone, 0.85 + 0.35 * noise(x * 6, y * 6, z * 6 + p)), pale, clamp01(-ny) * 0.7) });
  for (let i = 2; i < 25; i += 2) for (const a of [-1.1, -0.45, 0.25, 0.9]) { const q = P[i]; const s = R[i]; const b = a + (rng() - 0.5) * 0.3; const x = q[0] + Math.sin(b) * s * 0.9; const y = q[1] + Math.cos(b) * s * 0.88; const h = s * between(rng, 0.24, 0.42); sh.tube([[x, y, q[2]], [x + Math.sin(b) * h, y + Math.cos(b) * h, q[2] + (rng() - 0.5) * 0.06]], [s * 0.17, s * 0.03], { sides: 5, tile: TILE.plain, tip: 0.6, color: (t) => mix3(tone, pale, t) }); }
  const e = P[P.length - 1]; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const d = [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.42]; sh.tube([[e[0] + d[0] * 0.5, e[1] + d[1] * 0.5, e[2] + r * 0.2], [e[0] + d[0] * 1.2, e[1] + d[1] * 1.1 - r * 0.1, e[2] + r * 0.62], [e[0] + d[0] * 1.9, Math.max(0.03, e[1] + d[1] * 1.5 - r * 0.3), e[2] + r * 0.72]], [r * 0.1, r * 0.09, r * 0.13], { sides: 5, tile: TILE.velvet, tip: 0.8, color: () => pale }); }
  return group(sh.mesh(coralMaterial({ roughness: 0.55 })));
}

export function seagrassPatch({ radius = 5, count = 60, height = 2.2, seed = 83, color = 0x4e7a3c, drift = 0.5 } = {}) {
  const rng = seededRandom(seed); const sh = new Shell(); const wind = rng() * TAU;
  for (let i = 0; i < count; i++) {
    const f = Math.sqrt((i + rng()) / count); const a = i * 2.39996 + rng() * 0.6; const cx = Math.sin(a) * f * radius; const cz = Math.cos(a) * f * radius; const blades = 3 + (i % 2);
    for (let k = 0; k < blades; k++) {
      const h = height * between(rng, 0.62, 1.3) * (1.1 - 0.35 * f); const yaw = rng() * TAU; const w = height * between(rng, 0.026, 0.04); const lean = drift * between(rng, 0.3, 0.85) * h * 0.6; const dir = wind + (rng() - 0.5) * 1.5; const x = cx + (rng() - 0.5) * 0.5; const z = cz + (rng() - 0.5) * 0.5;
      const base = jitter(rng, color, 0.03, 0.1, 0.05); const tip = mix3(base, lin(0xc8d46a), 0.55); const cs = Math.cos(yaw); const sn = Math.sin(yaw);
      sh.grid(4, 1, (r, c) => { const t = r / 4; const q = (c - 0.5) * 2 * w * (1 - 0.72 * t ** 3); return [x + cs * q + Math.sin(dir) * lean * t * t, h * t * (1 - 0.1 * t) - 0.06, z + sn * q + Math.cos(dir) * lean * t * t]; }, { both: true, tile: TILE.plain, color: (r) => mix3(mul3(base, 0.45 + 0.6 * (r / 4)), tip, sstep(r / 4, 0.5, 1)) });
    }
  }
  const m = sh.mesh(coralMaterial({ bumpScale: 0.2, roughness: 0.6 })); m.castShadow = false;
  return group(m);
}

/** Kelp-like tall weed for the edge of a slope: broad ribbons that stand up in the water. */
export function seaWeedTall({ radius = 4, count = 14, height = 12, seed = 89, color = 0x7a7a2c } = {}) {
  const rng = seededRandom(seed); const sh = new Shell();
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996; const d = radius * Math.sqrt((i + 0.4) / count); const h = height * between(rng, 0.6, 1.15); const x = Math.sin(a) * d; const z = Math.cos(a) * d; const p = rng() * TAU; const c = jitter(rng, color, 0.03, 0.08, 0.05);
    const at = (t) => [x + Math.sin(t * 3 + p) * 0.5 * t, h * t, z + Math.cos(t * 2.6 + p) * 0.5 * t];
    sh.tube([0, 0.25, 0.5, 0.75, 1].map(at), [0.07, 0.055, 0.045, 0.035, 0.02], { sides: 4, tile: TILE.plain, color: () => mul3(c, 0.7) });
    for (let k = 1; k < 11; k++) { const q = at(k / 11); const yaw = k * 2.4 + p; const L = 1.5 * (1.1 - k / 16); sh.grid(3, 2, (r, e) => { const t = r / 3; const w = (e - 1) * 0.2 * Math.sin(Math.PI * clamp01(t * 0.85 + 0.12)); return [q[0] + Math.sin(yaw) * L * t + Math.cos(yaw) * w, q[1] + L * (0.35 * t - 0.5 * t * t) + 0.06 * Math.sin(e * 2 + r * 2), q[2] + Math.cos(yaw) * L * t - Math.sin(yaw) * w]; }, { both: true, tile: TILE.plain, color: (r) => mul3(mix3(c, lin(0xc8b84a), r / 4), 0.95) }); }
  }
  const m = sh.mesh(coralMaterial({ bumpScale: 0.2, roughness: 0.6 })); return group(m);
}
