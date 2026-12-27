import * as THREE from 'three';
import { canvasTexture, group, seededRandom, standard } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { Shell, TAU, alive, cells, clamp01, fixBounds, lin, mix, pixels, sharedTexture, sstep, tileNoise } from './kit.js';

// Being under water: the bright moving lid of it, the light it throws on the sand, the beams, the drift and
// the bubbles. None of it teaches anything, and without it this is a blue field with fish standing in it.

const eye = new THREE.Vector3();
const dynamic = (array) => new THREE.BufferAttribute(array, 3).setUsage(THREE.DynamicDrawUsage);

// ---------------------------------------------------------------------------
// The surface, from below
// ---------------------------------------------------------------------------

// Straight up, a diver sees out: the whole sky squeezed into a bright round window, which ends where the
// view reaches about 49 degrees from vertical. Past that the surface is a mirror of the blue below. Waves
// tip it, so the rim of the window is never still. All of that depends on where the eye is, so it is worked
// out per vertex from the camera, on a sheet that travels with the student.
const WAVES = [[0.21, 0.07, 0.62, 0.9], [-0.12, 0.3, 0.42, 1.25], [0.36, -0.26, 0.24, 1.6], [0.1, 0.62, 0.15, 2.1], [-0.68, -0.2, 0.12, 2.3], [0.5, 0.72, 0.075, 2.9]];
const TILE_FT = 26;

export function waterSurface({ size = 360, height = 46, seed = 101, tint = 0x2f8fbe } = {}) {
  const rim = Math.max(250, size * 0.62); const rows = 34; const cols = 72;
  const ripple = sharedTexture('sea-ripple', 256, 256, (ctx, w, h) => {
    const n = tileNoise(83); const m = tileNoise(89);
    pixels(ctx, w, h, (x, y, out) => {
      const u = x / w; const v = y / h;
      const wu = u + (n(u * 5, v * 5, 5, 5) - 0.5) * 0.12; const wv = v + (m(u * 5, v * 5, 5, 5) - 0.5) * 0.12;
      const c = cells(wu * 7 + 7, wv * 7 + 7, 7, 7, 91, 0.9);
      const k = 0.9 + 0.09 * (1 - sstep(c.d2 - c.d1, 0, 0.8)) + (n(u * 16, v * 16, 16, 16) - 0.5) * 0.09;
      out[0] = out[1] = out[2] = 255 * clamp01(k);
    });
  });
  const count = (rows + 1) * (cols + 1);
  const P = new Float32Array(count * 3); const C = new Float32Array(count * 3); const N = new Float32Array(count * 3); const U = new Float32Array(count * 2);
  const X = new Float32Array(count); const Z = new Float32Array(count); const index = [];
  for (let r = 0, i = 0; r <= rows; r++) {
    const t = r / rows; const d = rim * (0.36 * t + 0.64 * t * t * t);
    for (let c = 0; c <= cols; c++, i++) {
      const a = (c / cols) * TAU; X[i] = Math.cos(a) * d; Z[i] = Math.sin(a) * d;
      U[i * 2] = X[i] / TILE_FT; U[i * 2 + 1] = Z[i] / TILE_FT; N[i * 3 + 1] = -1;
      if (r < rows && c < cols) index.push(i, i + cols + 2, i + 1, i, i + cols + 1, i + cols + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', dynamic(P)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', dynamic(C));
  g.setIndex(index);
  fixBounds(g, [-rim, -2, -rim], [rim, 2, rim]);
  const deep = lin(tint).map((v, i) => v * [0.8, 0.95, 1.05][i]); const sky = [0.36, 0.8, 1.02];
  const sun = new THREE.Vector3(45, 175, 60).normalize();
  const sheet = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: ripple, vertexColors: true }));
  sheet.position.y = height;
  const shift = (seed % 17) * 3;

  const write = (time, ex, ey, ez) => {
    const ox = sheet.position.x; const oz = sheet.position.z;
    for (let i = 0; i < count; i++) {
      const x = X[i] + ox + shift; const z = Z[i] + oz;
      let y = 0; let sx = 0; let sz = 0;
      for (const w of WAVES) { const p = x * w[0] + z * w[1] + time * w[3]; const c = Math.cos(p) * w[2]; y += Math.sin(p) * w[2]; sx += c * w[0]; sz += c * w[1]; }
      const dx = X[i] + ox - ex; const dy = height + y - ey; const dz = Z[i] + oz - ez; const l = Math.hypot(dx, dy, dz);
      const vx = dx / l; const vy = dy / l; const vz = dz / l;
      // How squarely this bit of water is seen: past the window it mirrors the deep.
      const facing = vy - (vx * sx + vz * sz) * 1.5;
      const out = sstep(facing, 0.3, 0.84);
      const glint = Math.max(0, (vx - sx * 0.9) * sun.x + vy * sun.y + (vz - sz * 0.9) * sun.z);
      const white = Math.pow(glint, 26) * 1.5 + Math.pow(clamp01(facing - 0.16 + (sx + sz) * 0.5), 5) * 0.4;
      const j = i * 3;
      P[j] = X[i]; P[j + 1] = y; P[j + 2] = Z[i];
      for (let k = 0; k < 3; k++) C[j + k] = mix(deep[k], sky[k], out) + white;
    }
  };
  write(0, 0, 5, 0);
  const root = group(sheet);
  let turn = 0;
  root.userData.tick = {
    update(dt, camera) {
      if (turn++ % 2) return;
      if (camera) root.worldToLocal(eye.copy(camera.position)); else eye.set(0, 5, 0);
      const time = reducedMotion() ? 0 : (root.userData.clock = (root.userData.clock ?? 0) + Math.min(0.2, (dt || 0) * 2));
      // It moves by whole tiles of its own ripple, so nobody can tell that it moves; the drift is inside that.
      const drift = (time * 0.7) % TILE_FT;
      sheet.position.x = Math.round((eye.x - drift) / TILE_FT) * TILE_FT + drift;
      sheet.position.z = Math.round(eye.z / TILE_FT) * TILE_FT;
      write(time, eye.x, eye.y, eye.z);
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    },
  };
  return root;
}

// ---------------------------------------------------------------------------
// Light on the sand
// ---------------------------------------------------------------------------

/**
 * The net of light a rippled surface throws on the bottom. An additive sheet a hand above FLAT sand, out to
 * `radius`, whose points wander, so the net stretches and closes the way the real one does.
 */
export function seaCaustics({ radius = 96, strength = 0.13, seed = 127, scale = 17 } = {}) {
  const net = sharedTexture('sea-caustics', 512, 512, (ctx, w, h) => {
    const n = tileNoise(97); const m = tileNoise(101);
    pixels(ctx, w, h, (x, y, out) => {
      const u = x / w; const v = y / h;
      const wu = u + (n(u * 4, v * 4, 4, 4) - 0.5) * 0.2 + (m(u * 11, v * 11, 11, 11) - 0.5) * 0.035; const wv = v + (m(u * 4, v * 4, 4, 4) - 0.5) * 0.2 + (n(u * 11, v * 11, 11, 11) - 0.5) * 0.035;
      const c = cells(wu * 5 + 5, wv * 5 + 5, 5, 5, 103, 0.95); const big = c.d2 - c.d1;
      const f = cells(wu * 9 + 9, wv * 9 + 9, 9, 9, 107, 0.95); const small = f.d2 - f.d1;
      // Bright where the folds of light meet, thinning away along the threads.
      const k = Math.pow(1 - sstep(big, 0, 0.34), 3) * 0.95 + Math.pow(1 - sstep(small, 0, 0.3), 3) * 0.4 + (1 - sstep(big, 0, 0.7)) * 0.1;
      const g = 255 * clamp01(k);
      out[0] = g * 0.94; out[1] = g; out[2] = g * 0.93;
    });
  });
  const half = 105; const N = 34; const step = (half * 2) / N; const count = (N + 1) ** 2;
  const layer = (s, k, dir, lift) => {
    const P = new Float32Array(count * 3); const C = new Float32Array(count * 3); const U = new Float32Array(count * 2); const Q = new Float32Array(count * 3); const index = [];
    for (let r = 0, i = 0; r <= N; r++) for (let c = 0; c <= N; c++, i++) {
      U[i * 2] = (c * step) / s; U[i * 2 + 1] = (r * step) / s; Q[i * 3 + 1] = 1;
      if (r < N && c < N) index.push(i, i + N + 1, i + 1, i + 1, i + N + 1, i + N + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', dynamic(P)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', dynamic(C));
    g.setIndex(index); fixBounds(g, [-half - 4, 0, -half - 4], [half + 4, 0.1, half + 4]);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: net, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.renderOrder = 1; m.raycast = () => {};
    const write = (time, ex, ez) => {
      const drift = (time * 0.55) % s;
      const ox = Math.round((ex - dir[0] * drift) / s) * s + dir[0] * drift; const oz = Math.round((ez - dir[1] * drift) / s) * s + dir[1] * drift;
      m.position.set(ox, lift, oz);
      for (let r = 0, i = 0; r <= N; r++) for (let c = 0; c <= N; c++, i++) {
        const x = c * step - half; const z = r * step - half; const wx = x + ox; const wz = z + oz;
        const a = Math.sin(wx * 0.23 + time * 0.9 + seed) + Math.sin(wz * 0.31 - time * 1.1); const b = Math.sin(wz * 0.27 + time * 0.8) + Math.sin(wx * 0.33 + time * 1.2 + 2);
        const j = i * 3; P[j] = x + a * s * 0.055; P[j + 1] = 0; P[j + 2] = z + b * s * 0.055;
        const near = Math.hypot(wx - ex, wz - ez); const from = Math.hypot(wx, wz);
        // The whole net brightens and dims a little as it crosses, as clouds of ripples pass over.
        const q = k * (1 - sstep(near, 45, half * 0.96)) * (1 - sstep(from, radius * 0.84, radius)) * (0.78 + 0.22 * Math.sin(wx * 0.05 + wz * 0.07 + time * 0.6));
        C[j] = q; C[j + 1] = q; C[j + 2] = q;
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    };
    return { m, write };
  };
  const layers = [layer(scale, strength, [1, 0.4], 0.17), layer(scale * 1.7, strength * 0.62, [-0.5, 0.8], 0.2)];
  const root = group(...layers.map((l) => l.m));
  layers.forEach((l) => l.write(0, 0, 0));
  let turn = 0; let time = 0;
  root.userData.tick = {
    update(dt, camera) {
      if (!reducedMotion()) time += Math.min(0.1, dt || 0);
      if (camera) root.worldToLocal(eye.copy(camera.position)); else eye.set(0, 5, 0);
      layers[turn++ % 2].write(time, eye.x, eye.z);
    },
  };
  return root;
}

// ---------------------------------------------------------------------------
// Beams
// ---------------------------------------------------------------------------

/** Sunbeams, all leaning the same way because there is one sun, each turning about its own length to face you. */
export function lightShafts({ count = 4, height = 44, spread = 22, width = 9, tilt = 0.36, seed = 103, opacity = 0.2 } = {}) {
  const rng = seededRandom(seed);
  const beam = sharedTexture('sea-beam', 128, 256, (ctx, w, h) => {
    const n = tileNoise(109);
    pixels(ctx, w, h, (x, y, out) => {
      const u = x / w; const v = 1 - y / h; // v up the beam
      const across = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 1.7); const streak = 0.5 + 0.5 * n(u * 9, v * 0.8 + 3, 9, 64) + (n(u * 21, 3.3, 21, 64) - 0.5) * 0.5;
      const along = sstep(v, 0, 0.7) * (1 - sstep(v, 0.86, 0.995));
      const k = 255 * clamp01(across * streak * along);
      out[0] = k * 0.8; out[1] = k * 0.96; out[2] = k;
    });
  }, { wrap: false });
  const t = Math.tan(tilt);
  const axis = new THREE.Vector3(0.6 * t, 1, 0.8 * t).normalize();
  const beams = Array.from({ length: count }, () => {
    const a = rng() * TAU; const d = Math.sqrt(rng()) * spread;
    return { x: Math.sin(a) * d, z: Math.cos(a) * d, h: height * mix(0.9, 1.06, rng()), w: width * mix(0.7, 1.6, rng()), p: rng() * 9, f: mix(0.25, 0.6, rng()) };
  });
  const P = new Float32Array(count * 12); const C = new Float32Array(count * 12); const N = new Float32Array(count * 12); const U = new Float32Array(count * 8); const index = [];
  for (let i = 0; i < count; i++) { U.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); const k = i * 4; index.push(k, k + 1, k + 2, k, k + 2, k + 3); for (let j = 0; j < 4; j++) N[(k + j) * 3 + 2] = 1; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', dynamic(P)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', dynamic(C));
  g.setIndex(index); fixBounds(g, [-spread - width, 0, -spread - width], [spread + width + height * 0.4, height * 1.1, spread + width + height * 0.4]);
  const side = new THREE.Vector3(); const to = new THREE.Vector3();
  const write = (time, e) => {
    beams.forEach((b, i) => {
      to.set(e.x - b.x - axis.x * b.h * 0.4, 0, e.z - b.z - axis.z * b.h * 0.4);
      const away = to.length();
      side.crossVectors(axis, to).normalize().multiplyScalar(b.w * 0.5 * (1 + 0.12 * Math.sin(time * b.f + b.p)));
      const j = i * 12; const L = b.h / axis.y;
      for (let k = 0; k < 4; k++) {
        const s = k === 0 || k === 3 ? -1 : 1; const q = k > 1 ? L : 0;
        // Narrower at the top, where it comes through one gap between the waves.
        const w = k > 1 ? 0.72 : 1.1;
        P[j + k * 3] = b.x + axis.x * q + side.x * s * w; P[j + k * 3 + 1] = axis.y * q + side.y * s * w; P[j + k * 3 + 2] = b.z + axis.z * q + side.z * s * w;
        const glow = (0.62 + 0.38 * Math.sin(time * b.f * 1.7 + b.p * 2) * Math.sin(time * b.f * 0.6 + b.p)) * sstep(away, 3, 16) * (1 - sstep(away, 70, 190) * 0.85);
        C[j + k * 3] = C[j + k * 3 + 1] = C[j + k * 3 + 2] = glow;
      }
    });
  };
  const shafts = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    map: beam, transparent: true, opacity: Math.min(1, opacity * 1.7), blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true,
    fog: false, // fog is mixed in before the beam is added, so a far one would glow fog-coloured
  }));
  shafts.renderOrder = 2; shafts.raycast = () => {};
  write(0, eye.set(0, 5, 60));
  const root = group(shafts);
  let time = 0;
  root.userData.tick = {
    update(dt, camera) {
      if (!reducedMotion()) time += Math.min(0.1, dt || 0);
      if (!camera) return;
      write(time, root.worldToLocal(eye.copy(camera.position)));
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    },
  };
  return root;
}

// ---------------------------------------------------------------------------
// Bubbles and drift
// ---------------------------------------------------------------------------

/** Bubbles going up: silver, wobbling, flatter and bigger the higher they get. */
export function bubbleColumn({ height = 14, count = 28, radius = 1.1, seed = 107 } = {}) {
  const rng = seededRandom(seed);
  const one = new Shell();
  one.ball(0, 0, 0, 1, 1, 1, { segments: 8, rows: 5, color: (r, c, x, y) => (y > 0.5 ? [1.1, 1.2, 1.25] : y > -0.4 ? [0.3, 0.62, 0.82] : [0.75, 0.95, 1]) });
  const n = one.count; const total = n * count;
  const P = new Float32Array(total * 3); const N = new Float32Array(total * 3); const U = new Float32Array(total * 2); const C = new Float32Array(total * 3); const index = [];
  const bubbles = Array.from({ length: count }, (_, i) => {
    N.set(one.n, i * n * 3); C.set(one.c, i * n * 3); for (const k of one.i) index.push(k + i * n);
    return { t: (i + rng() * 0.7) / count, a: rng() * TAU, d: mix(0.2, 1.1, rng()), r: mix(0.04, 0.1, rng() * rng()), v: mix(0.85, 1.2, rng()), p: rng() * TAU };
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', dynamic(P)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(index); fixBounds(g, [-radius * 1.3, 0, -radius * 1.3], [radius * 1.3, height + 0.4, radius * 1.3]);
  const write = (time) => bubbles.forEach((b, i) => {
    const t = (b.t + (time * 2.6 * b.v) / height) % 1; const wob = Math.sin(time * 5 + b.p + t * 20);
    const s = (b.r + t * 0.12) * sstep(t, 0, 0.03) * (1 - sstep(t, 0.97, 1));
    const x = Math.sin(b.a + t * 2) * radius * t * b.d + wob * 0.05; const z = Math.cos(b.a + t * 2) * radius * t * b.d + Math.cos(time * 4.4 + b.p) * 0.05; const y = 0.2 + t * height;
    const flat = 0.78 + 0.1 * wob;
    for (let k = 0, j = i * n * 3; k < n; k++, j += 3) { P[j] = x + one.p[k * 3] * s; P[j + 1] = y + one.p[k * 3 + 1] * s * flat; P[j + 2] = z + one.p[k * 3 + 2] * s; }
  });
  write(0);
  const m = new THREE.Mesh(g, standard({ vertexColors: true, roughness: 0.18, metalness: 0, emissive: 0x2a5a70, emissiveIntensity: 0.5 }));
  return alive(group(m), (dt, time) => { write(time); g.attributes.position.needsUpdate = true; }, { far: 120, still: reducedMotion });
}

/** Marine snow: the drifting flecks in any real photograph taken under water. Faint on purpose, or it is stars. */
export function marineSnow({ radius = 46, height = 30, count = 420, seed = 109 } = {}) {
  const rng = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU; const d = Math.sqrt(rng()) * radius;
    positions.set([Math.sin(a) * d, rng() * height + 0.5, Math.cos(a) * d], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dot = canvasTexture(32, 32, (ctx, w) => { const f = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = f; ctx.fillRect(0, 0, w, w); });
  const snow = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, color: 0xeaf6f4, size: 0.1, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false, fog: true }));
  return alive(group(snow), (dt, time) => { snow.position.set(Math.sin(time * 0.11) * 2.4, Math.sin(time * 0.17) * 0.9, Math.cos(time * 0.09) * 2.4); }, { far: 400, still: reducedMotion });
}
