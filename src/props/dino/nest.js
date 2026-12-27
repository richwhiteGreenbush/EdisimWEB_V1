// The nest: a scraped mound with a ring of eggs in it, one of them hatching, and what comes out.
import * as THREE from 'three';
import { curveP, sphereP, boxP, tube } from '../../models/ModelKit.js';
import { mesh, standard, canvasTexture, relief, seededRandom, randomIn } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import {
  Sculpt, loft, skin, eyePair, once, weigh, gait, animal, skins, mergeParts, smoothNoise3, carve, headFrame, shades,
  mix, mixInto, sstep, clamp01, lin, now_and_then, lookAt,
} from './kit.js';
import { litterMap } from './island.js';

// --- A newly hatched duck-bill, about three feet long ----------------------------------------------
const NECK = [1.2, 0.5]; const SKULL = [1.62, 0.9]; const EYE = [0.05, 0.2]; const JAW = [-0.09, 0.08];
const frame = headFrame(SKULL, 0.22, 1.15);

function sculptIt(hide) {
  const HIDE = [0.3, 0.3, 0.3]; const DARK = lin(0x140f0a);
  const torso = loft([
    [-1.6, 0.98, 0.012, 0.012, 0.012], [-1.15, 1.03, 0.045, 0.055, 0.055], [-0.7, 1.1, 0.09, 0.11, 0.12], [-0.32, 1.17, 0.18, 0.18, 0.24], [0.04, 1.15, 0.24, 0.2, 0.31],
    [0.34, 1.16, 0.21, 0.19, 0.27], [0.54, 1.25, 0.145, 0.15, 0.19], [0.72, 1.41, 0.115, 0.115, 0.13], [0.88, 1.57, 0.1, 0.1, 0.11], [0.97, 1.62, 0.07, 0.07, 0.07],
  ]);
  const s = new Sculpt(0.045);
  s.add(torso, HIDE);
  const legs = [];
  for (const side of [1, -1]) {
    const f = side * 0.09;
    const hip = [side * 0.15, 1.1, -0.16]; const knee = [side * 0.21, 0.74, 0.06 + f * 0.5]; const ank = [side * 0.19, 0.34, -0.16 + f]; const foot = [side * 0.19, 0.1, -0.05 + f];
    s.add(curveP([hip, knee], [0.19, 0.11], 8), HIDE, { k: 0.1 });
    s.add(curveP([knee, ank, foot], [0.11, 0.06, 0.075], 10), HIDE, { k: 0.06 });
    for (const a of [-0.45, 0, 0.45]) s.add(curveP([foot, [foot[0] + Math.sin(a) * 0.17, 0.045, foot[2] + 0.03 + Math.cos(a) * 0.17]], [0.06, 0.035], 5), HIDE, { k: 0.03 });
    s.add(curveP([[side * 0.16, 1.04, 0.42], [side * 0.23, 0.86, 0.4], [side * 0.21, 0.74, 0.5]], [0.075, 0.05, 0.04], 8), HIDE, { k: 0.05 });
    legs.push({ line: [hip, knee, ank, foot], r: 0.16, beat: side > 0 ? 0 : 0.5 });
  }
  s.sub(boxP([0, -1, 0], [3, 1, 3]));
  const c = shades(hide); const TOP = c(-0.01, 0.1, -0.14); const MID = c(0, 0.14, 0.02); const LOW = c(0.02, 0.2, 0.24); const BAR = c(-0.04, 0.12, -0.24);
  const paint = (x, y, z, nx, ny, nz, rgb) => {
    if (rgb[0] < 0.1) return;
    const fine = smoothNoise3(x * 16, y * 16, z * 16);
    for (let i = 0; i < 3; i++) rgb[i] = mix(LOW[i], mix(MID[i], TOP[i], sstep(ny, 0, 0.8)), sstep(ny + (y - 1.1) * 0.4, -0.65, 0.05));
    mixInto(rgb, BAR, sstep(Math.sin(z * 15 + 2 * smoothNoise3(z * 4, y * 4, 1)), 0.35, 0.8) * sstep(ny, -0.35, 0.4) * 0.6);
    const m = 0.86 + 0.28 * fine; rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const body = skin(s, paint, 5);
  const h = new Sculpt(0.026);
  h.add(loft([[-0.1, 0, 0.11, 0.12, 0.12], [0.07, 0.03, 0.17, 0.17, 0.17], [0.24, 0.01, 0.16, 0.15, 0.17], [0.38, -0.05, 0.115, 0.1, 0.12], [0.5, -0.09, 0.125, 0.07, 0.08], [0.6, -0.12, 0.1, 0.045, 0.05], [0.65, -0.13, 0.05, 0.02, 0.02]]), HIDE);
  for (const side of [1, -1]) { h.sub(sphereP([side * 0.16, EYE[0], EYE[1]], 0.064), DARK, { k: 0.015 }); h.sub(sphereP([side * 0.06, -0.04, 0.53], 0.017), DARK, { k: 0.01 }); }
  carve(h, (z) => -0.105 - 0.2 * (1 - sstep(z, 0.18, 0.32)), 1, [-0.3, -0.4, 0.18, 0.3, 0, 0.7], 0.02);
  const j = new Sculpt(0.032);
  j.add(loft([[0.05, -0.11, 0.07, 0.06, 0.06], [0.25, -0.12, 0.1, 0.06, 0.06], [0.45, -0.12, 0.1, 0.04, 0.045], [0.6, -0.125, 0.06, 0.02, 0.02]]), HIDE);
  carve(j, () => -0.11, -1, [-0.2, -0.13, 0, 0.2, 0, 0.7], 0.015);
  const eyes = eyePair(0.12, EYE, 0.06, { iris: 0xa8702c, white: 0x4a3820, lid: TOP, gaze: [1, 0.05, 0.22] });
  const face = (x, y, z, nx, ny, nz, rgb) => paint(x, y + 1.2, z * 0.4, nx, ny, nz, rgb);
  return {
    body, head: frame.hang(skin(h, face, 5, 0.015)), jaw: frame.hang(skin(j, face, 5, 0.015)), wet: frame.hang(eyes.wet), lids: frame.hang(eyes.lids),
    data: {
      legs: gait(body, legs),
      neck: weigh(body, (x, y, z) => (z > 0.36 && y > 1.05 ? sstep(z, 0.38, 0.8) : 0)),
      tail: weigh(body, (x, y, z) => (y > 0.8 ? clamp01((-z - 0.36) / 1.24) : 0)),
      breathe: weigh(body, (x, y, z) => (y > 0.75 ? sstep(z, -0.1, 0.1) * (1 - sstep(z, 0.3, 0.5)) : 0)),
    },
  };
}

export function dinoHatchling({ scale = 1, hide = 0xa89160, seed = 41, faces = 'z' } = {}) {
  const kept = once(`hatchling|${hide}`, () => sculptIt(hide));
  const phase = (seed * 0.618) % 1;
  return animal(kept, {
    neck: { pivot: NECK, weights: kept.data.neck }, skull: SKULL, jaw: frame.point(JAW), eyes: frame.point(EYE),
    tail: { weights: kept.data.tail, length: 1.24, sway: 0.3, speed: 3.4, lag: 1.5 },
    breathe: { weights: kept.data.breathe, amount: 0.014, speed: 4.5 }, lidOpen: -1.5, legs: kept.data.legs,
  }, skins({ seed: 41, grid: 16, big: 0.05, bump: 0.35 }), (pose, t, dt, eye) => {
    const near = 1 - sstep(eye.far, 9, 18); const at = eye.dz > -1.5 ? lookAt(eye, 0.9) : 0;
    const hop = Math.floor(t / 1.3 + phase); const idle = Math.sin(hop * 2.9) * 0.7;
    const peep = now_and_then(t, 5, 1.1, phase * 5);
    pose.ease = 7; pose.jawEase = 20;
    pose.yaw = mix(idle, at, near) * 0.5; pose.turn = mix(idle, at, near) * 0.5;
    pose.pitch = 0.12 + 0.3 * peep + 0.2 * near; pose.nod = 0.25 * peep + 0.2 * near; pose.tilt = 0.25 * Math.sin(hop * 1.3);
    pose.jaw = 0.02 + peep * (0.24 + 0.16 * Math.sin(t * 17));
  }, { scale, faces, phase, name: 'dino-hatchling' });
}

// --- Eggs -------------------------------------------------------------------------------------------
const EGG = [0.42, 0.62]; // half width, half length

function eggMap(seed) {
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    const rng = seededRandom(seed); const W = w || 256; const H = h || 256;
    ctx.fillStyle = '#d9cba6'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) {
      const x = rng() * W; const y = rng() * H; const r = 0.5 + rng() * rng() * 3.4;
      ctx.fillStyle = rng() < 0.6 ? `rgba(96,66,38,${0.2 + rng() * 0.45})` : `rgba(250,240,212,${0.2 + rng() * 0.4})`;
      for (const dx of [0, W, -W]) { ctx.beginPath(); ctx.ellipse(x + dx, y, r * 1.2, r, 0.4, 0, 7); ctx.fill(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// An eggshell between two heights (-1 the blunt end, 1 the other), with thickness and a broken edge.
function shell(from, to, seed, jag = 0) {
  const nu = 30; const nv = 12; const pos = []; const uv = []; const idx = [];
  const rng = seededRandom(seed); const teeth = Array.from({ length: nu }, (_, i) => (i % 2 ? 1 : -1) * jag * (0.4 + rng()));
  const edge = (i) => teeth[i % nu];
  const lay = (inner) => {
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const lo = from > -1 ? from + edge(i) : from; const hi = to < 1 ? to + edge(i) : to;
      const y = mix(lo, hi, j / nv); const a = (i / nu) * Math.PI * 2; const k = inner ? 0.95 : 1;
      const r = Math.sqrt(Math.max(0, 1 - y * y)) * (1 - 0.13 * y) * EGG[0] * k;
      pos.push(Math.cos(a) * r, y * EGG[1] * k, Math.sin(a) * r); uv.push(i / nu, (y + 1) / 2);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; const b = a + nu + 1; if (inner) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return base;
  };
  const A = lay(false);
  if (jag) { const B = lay(true); const row = to < 1 ? nv : 0; for (let i = 0; i < nu; i++) { const a = A + row * (nu + 1) + i; const b = B + row * (nu + 1) + i; if (row) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function dinoNest({ radius = 4.5, eggs = 7, seed = 13 } = {}) {
  const root = new THREE.Group(); root.name = 'dino-nest';
  const rng = seededRandom(seed); const R = radius; const S = R / 4.5;
  // The mound: earth scraped up into a ring, trodden flat inside.
  const nr = 30; const na = 84; const pos = []; const uv = []; const col = []; const idx = [];
  const E1 = lin(0x4a3524); const E2 = lin(0x8a6a45); const E3 = lin(0xb59668);
  for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) {
    const a = (i / na) * Math.PI * 2; const f = j / nr; const c = Math.cos(a); const s = Math.sin(a);
    const wob = 1 + 0.09 * (smoothNoise3(c * 2 + 4, s * 2, 1) - 0.5) * 2;
    const r = f * R * 1.12 * wob; const n = smoothNoise3(c * f * 9 + 3, 2, s * f * 9);
    const ring = Math.exp(-(((f - 0.72) / 0.17) ** 2));
    const y = (0.12 + ring * 0.86 + (n - 0.5) * 0.24 * sstep(f, 0.1, 0.5) + (smoothNoise3(c * f * 21, 5, s * f * 21) - 0.5) * 0.3 * ring) * (1 - sstep(f, 0.84, 1)) * S - 0.12 * sstep(f, 0.9, 1);
    pos.push(c * r, y, s * r); uv.push((c * r) / 3, (s * r) / 3);
    const t = clamp01(n * 0.9 + ring * 0.25); for (let k = 0; k < 3; k++) col.push(mix(mix(E1[k], E2[k], t), E3[k], sstep(n, 0.6, 0.9) * 0.6));
  }
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i; const b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const mound = new THREE.BufferGeometry();
  mound.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mound.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); mound.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); mound.setIndex(idx); mound.computeVertexNormals();
  for (let k = 0; k < col.length; k++) mound.attributes.color.array[k] *= 1.9;
  const soil = litterMap(); root.add(mesh(mound, standard({ vertexColors: true, roughness: 1, map: soil, bumpMap: soil, bumpScale: 2 })));
  const parts = [];
  // Rotting leaves and sticks over the ring: they warmed the eggs.
  const LEAF = [0x6f7a34, 0x57662c, 0x8a7a3c, 0x7a5a30, 0x93853f, 0x4d5a2a];
  const top = (f) => (0.12 + Math.exp(-(((f - 0.72) / 0.17) ** 2)) * 0.86) * S;
  for (let i = 0; i < 210; i++) {
    const a = rng() * Math.PI * 2; const f = randomIn(rng, 0.42, 0.98); const turn = rng() * Math.PI * 2; const L = randomIn(rng, 0.5, 1.25) * S; const r = f * R * 1.08; const y = top(f) + 0.06;
    const at = (k, up) => [Math.cos(a) * r + Math.cos(turn) * k, y + up, Math.sin(a) * r + Math.sin(turn) * k];
    const stick = i % 5 === 0;
    const g = tube([at(-L / 2, -0.03), at(0, 0.07), at(L / 2, -0.06)], stick ? [0.045, 0.04, 0.025] : [0.012, 0.1, 0.01], { sides: stick ? 5 : 4, steps: 5, round: 0 });
    if (!stick) { g.translate(0, -y, 0); g.scale(1, 0.4, 1); g.translate(0, y, 0); }
    parts.push({ geometry: g, color: stick ? 0x5b4129 : LEAF[Math.floor(rng() * LEAF.length)] });
  }
  const earth = mergeParts(parts);
  root.add(mesh(earth, standard({ vertexColors: true, roughness: 1, ...relief('soil', { seed: 5, repeat: 1, strength: 1.4 }) })));

  // The clutch: laid in a ring, blunt end down, each leaning out.
  const spot = eggMap(seed + 9); const shellMat = standard({ map: spot, roughness: 0.62, bumpMap: spot, bumpScale: 0.3 });
  const clutch = []; const M = new THREE.Matrix4(); const Q = new THREE.Quaternion();
  const whole = Math.max(0, eggs - 1);
  const seat = (i, n) => { const a = (i / n) * Math.PI * 2 + 0.3; const r = 1.55 * S + (i % 2) * 0.25; return [Math.cos(a) * r, 0.62, Math.sin(a) * r, a]; };
  for (let i = 0; i < whole; i++) {
    const [x, y, z, a] = seat(i, whole);
    const g = shell(-1, 1, i + 1); const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) + i * 0.31, u.getY(k));
    Q.setFromEuler(new THREE.Euler(Math.sin(a) * 0.55 + (rng() - 0.5) * 0.3, rng() * 6, -Math.cos(a) * 0.55 + (rng() - 0.5) * 0.3)); const k = 0.94 + rng() * 0.14;
    clutch.push(g.applyMatrix4(M.compose(new THREE.Vector3(x, y - 0.06, z), Q, new THREE.Vector3(k, k, k))));
  }
  if (clutch.length) root.add(mesh(mergeParts(clutch.map((geometry) => ({ geometry }))), shellMat));

  // The one that is hatching, in the middle.
  const hatch = new THREE.Group(); hatch.position.set(0.1, 0.58, 0.1); root.add(hatch);
  const cup = new THREE.Group(); hatch.add(cup);
  const big = 1.45; const lower = shell(-1, 0.05, 31, 0.09).scale(big, big, big); const cap = shell(0.1, 1, 31, 0.09).scale(big, big, big);
  const broken = [{ geometry: lower }];
  const lid = new THREE.Group(); lid.position.set(0, 0.12, -0.5); cup.add(lid); cap.translate(0, -0.12, 0.5); lid.add(mesh(cap, shellMat));
  const baby = dinoHatchling({ scale: 0.92, seed: seed + 3 }); baby.position.set(0, -1.05, -0.36); cup.add(baby);
  for (let i = 0; i < 6; i++) { const a = rng() * 6.28; const chip = shell(0.72, 0.97, 50 + i, 0.05).scale(0.8, 0.8, 0.8); chip.translate(0, -0.4, 0); chip.rotateX(Math.PI * (i % 2)); chip.translate(Math.cos(a) * 1.02, -0.3, Math.sin(a) * 1.02); if (i < 3) broken.push({ geometry: chip }); }
  cup.add(mesh(mergeParts(broken), shellMat));
  let t = seed;
  const pose = (dt, camera) => {
    // Rest, then a shove from inside: the egg rocks, the lid lifts and the head comes up under it.
    const u = t % 9; const push = sstep(u, 1.2, 2.4) * (1 - sstep(u, 7.4, 8.6)); const rock = sstep(u, 0.3, 1.2) * (1 - sstep(u, 2.2, 3.4)) + sstep(u, 6.8, 7.4) * (1 - sstep(u, 8, 8.8));
    cup.rotation.z = 0.13 * rock * Math.sin(t * 9); cup.rotation.x = 0.07 * rock * Math.sin(t * 7.3 + 1);
    lid.rotation.x = -0.3 - 1.0 * push - 0.06 * push * Math.sin(t * 3); baby.position.y = -1.32 + 0.42 * push;
    if (dt) baby.userData.tick.update(dt, camera);
  };
  t = 5; pose(0); t = seed + 4;
  root.userData.tick = { update(dt, camera) { if (reducedMotion()) return; t += Math.min(dt, 0.1); pose(dt, camera); } };
  return root;
}
