import * as THREE from 'three';
import { standard, mesh, group, seededRandom, canvasTexture } from '../PropKit.js';
import { mergeParts, solidSurface } from './LoftKit.js';
import { Sculpt, polygonize, curveP, ellipsoidP, segsP, tintVertices, onSurface, lin, mix, sstep } from '../models/ModelKit.js';
import { greenTurtle, mantaGlide, coralColony, coralGarden } from './SeaProps.js';
import { moundHeight } from './sea/coral.js';
import { bent, alive } from './sea/kit.js';
import { reducedMotion } from '../Settings.js';

// The Great Barrier Reef -- about 25ft down on the outer reef, shallower and clearer than
// the `sea` world's 30ft patch reef.
//
// This world deliberately REUSES SeaProps: the water, the bommies, gardens, clams, anemones and
// fish are the same problems solved once, and so are the turtle, the manta and the corals below,
// which are that file's builders under this world's own saved names and options. What is only
// here is the potato cod, the bleached reef and the ring of far-off reef at the edge.
//
// The lesson this world carries that `sea` does not: CORAL IS AN ANIMAL, and the reef is
// a limestone city built by generations of them. So the bleached section is here too, and
// it is not decoration -- a reef that is only ever shown healthy teaches that it is fine.

const BONE = 0xf1eee4;

export const seaTurtle = ({ length = 4.2, seed = 5 } = {}) => greenTurtle({ length, seed });

export const mantaRay = ({ span = 13, seed = 11 } = {}) => mantaGlide({ span, seed });

// Staghorn -- the branching Acropora that actually builds the Barrier Reef.
//
// `bleached` strips the colour to bone white. It is here on purpose: a reef only ever shown
// healthy teaches that it is fine.
export const staghornCoral = ({ size = 5, seed = 7, bleached = false, color = 0xc98a4e } = {}) =>
  coralColony({ kind: 'staghorn', size: size * 0.66, seed, color: bleached ? BONE : color, tip: bleached ? 0xffffff : null });

// A plate coral -- the wide flat tables that shade the reef flat.
export const plateCoral = ({ radius = 4, seed = 13, bleached = false, color = 0xb87a52 } = {}) =>
  coralColony({ kind: 'table', size: radius, seed, color: bleached ? BONE : color, tip: bleached ? 0xffffff : null });

// A patch of bleached reef. Not a separate species: the same shapes as the living reef, stripped
// white, with algae starting on them, which is the second stage and what stops it ever coming back.
export function bleachedPatch({ size = 12, seed = 23 } = {}) {
  const g = group();
  g.add(coralGarden({
    radius: size * 0.42, count: Math.round(size * 1.5), seed, height: size * 0.085,
    kinds: ['staghorn', 'staghorn', 'cauliflower', 'table', 'plates', 'dome', 'cauliflower'], palette: [BONE, 0xe6e1d3, 0xfaf8f2],
  }));
  g.add(coralGarden({
    radius: size * 0.46, count: Math.round(size * 0.9), seed: seed + 5, height: size * 0.032,
    kinds: ['dome', 'cauliflower'], palette: [0x6b7a4a, 0x54603a, 0x7d8a58],
  }));
  return g;
}

// ---------------------------------------------------------------------------
// Potato cod
// ---------------------------------------------------------------------------

// The reef's friendly heavyweight, up to 6ft and famously unbothered by divers. What reads: a
// deep blunt head that is mostly mouth, the lower jaw ahead of the upper, a round paddle of a
// tail, and the big dark blotches it is named for.
export function potatoCod({ length = 5, seed = 17 } = {}) {
  const rng = seededRandom(seed);
  const base = lin(0xb9b09a);
  const s = new Sculpt(0.017);
  s.add(curveP([[0, 0.005, -0.4], [0, 0.01, -0.22], [0, 0.018, 0.02], [0, 0.012, 0.22], [0, -0.01, 0.36]], [0.052, 0.12, 0.165, 0.155, 0.105]), 0);
  s.add(ellipsoidP([0, 0.02, 0.4], [0.085, 0.075, 0.08], [0.25, 0, 0]), 0, { k: 0.05 });
  s.add(ellipsoidP([0, -0.055, 0.42], [0.09, 0.045, 0.09], [-0.3, 0, 0]), 0, { k: 0.02 }); // the jaw, ahead of the lip
  for (const sx of [-1, 1]) {
    s.sub(segsP([[sx * 0.115, -0.055, 0.33], [sx * 0.085, -0.028, 0.42], [0, -0.018, 0.5]], [0.007, 0.009, 0.01]), null, { k: 0.008 });
    s.sub(segsP([[sx * 0.15, 0.08, 0.2], [sx * 0.165, 0, 0.17], [sx * 0.13, -0.09, 0.2]], [0.004, 0.009, 0.004]), null, { k: 0.012 }); // the gill cover
    s.add(ellipsoidP([sx * 0.088, 0.066, 0.335], [0.026, 0.03, 0.032]), 0, { k: 0.02 });
  }
  const skin = polygonize(s, { uvScale: 5 });
  skin.scale(0.76, 1, 1);

  // Blotches in the skin rather than on it: each is a place the colour goes dark.
  const spots = [];
  for (let i = 0; i < 26; i++) {
    const z = -0.42 + (i / 25) * 0.78, a = rng() * Math.PI * 2;
    spots.push([Math.cos(a) * 0.12, Math.sin(a) * 0.15 + 0.01, z + (rng() - 0.5) * 0.05, 0.035 + rng() * 0.035]);
  }
  const coat = (x, y, z, out) => {
    let dark = 0;
    for (const [px, py, pz, r] of spots) dark = Math.max(dark, 1 - sstep(Math.hypot(x - px, y - py, z - pz), r * 0.72, r * 1.05));
    const speck = 0.94 + 0.1 * Math.sin(x * 190 + z * 60) * Math.sin(y * 170 - z * 120);
    const belly = sstep(-y, 0.02, 0.12) * 0.35;
    for (let c = 0; c < 3; c++) out[c] = mix(mix(base[c], 0.62, belly), base[c] * 0.2, dark * 0.85) * speck;
  };
  tintVertices(skin, coat);

  // Fins: closed blades, rounded at the edge, which is what a grouper's are.
  const parts = [{ geometry: skin, keepColor: true }];
  const fin = (point) => {
    const g = solidSurface({ nu: 9, nv: 5, point, thick: (u, v) => 0.012 * (1 - v * 0.8) * Math.sqrt(Math.max(0, Math.sin(Math.PI * u))) });
    parts.push({ geometry: tintVertices(g, (x, y, z, out) => { coat(x, y, z, out); const ray = 0.82 + 0.14 * Math.sin(z * 260 + y * 60); for (let c = 0; c < 3; c++) out[c] *= ray; }), keepColor: true });
  };
  const arc = (u) => Math.pow(Math.sin(Math.PI * u), 0.45);
  fin((u, v) => { const z = mix(-0.3, 0.2, u); return [0, 0.13 + 0.035 * Math.cos((u - 0.55) * 3) + v * 0.085 * arc(u), z - v * 0.05]; });
  fin((u, v) => [0, -0.09 - v * 0.085 * arc(u), mix(-0.32, -0.16, u) - v * 0.05]);
  fin((u, v) => { const a = mix(-1.05, 1.05, u); return [0, 0.004 + Math.sin(a) * mix(0.035, 0.125, v), -0.385 - Math.cos(a) * mix(0.0, 0.15, v)]; });
  for (const sx of [-1, 1]) {
    fin((u, v) => { const a = mix(-0.9, 0.9, u); const r = mix(0.015, 0.14, v); return [sx * (0.112 + v * 0.055), -0.035 + Math.sin(a) * r * 0.8, 0.15 - Math.cos(a) * r]; });
    fin((u, v) => { const a = mix(-0.6, 0.6, u); const r = mix(0.01, 0.1, v); return [sx * (0.05 + v * 0.02), -0.13 - Math.cos(a) * r * 0.7, 0.14 - Math.sin(a + 0.8) * r]; });
  }
  const field = s.snapshot();
  for (const sx of [-1, 1]) {
    const [ex, ey, ez] = onSurface(field, [sx * 0.14, 0.072, 0.342], -0.008);
    parts.push({ geometry: new THREE.SphereGeometry(0.021, 14, 10), color: 0xb08a3a, position: [ex * 0.76, ey, ez] });
    parts.push({ geometry: new THREE.SphereGeometry(0.0155, 12, 8), color: 0x0c0b0a, position: [ex * 0.76 + sx * 0.0075, ey, ez + 0.002] });
    parts.push({ geometry: new THREE.SphereGeometry(0.0045, 6, 5), color: 0xffffff, position: [ex * 0.76 + sx * 0.02, ey + 0.007, ez + 0.006] });
  }
  const body = mergeParts(parts);
  body.scale(length, length, length);
  const L = length;
  // Idling: the tail swings, the head hardly moves.
  const m = bent(body, (x, y, z, phase, out) => {
    const back = Math.max(0, 0.15 - z / L); out[0] = x + L * 0.16 * back * back * Math.sin(phase + (z / L) * 5); out[1] = y; out[2] = z;
  }, standard({ vertexColors: true, roughness: 0.55 }), { freq: 1.5, harmonics: 1, phase: seed });
  const root = group(m);
  return alive(root, (dt, time) => m.userData.pose(time), { still: reducedMotion, far: 110 });
}

// ---------------------------------------------------------------------------
// The far reef
// ---------------------------------------------------------------------------

function farReefTexture(seed) {
  const rng = seededRandom(seed);
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b9b2ac'; ctx.fillRect(0, 0, w, h);
    const tones = ['#e8c9a8', '#d9a6b4', '#c9c08a', '#a89cc4', '#8f857e', '#77706c'];
    for (let i = 0; i < 520; i++) {
      const x = rng() * w, y = rng() * h, r = 3 + rng() * 11;
      ctx.fillStyle = tones[Math.floor(rng() * tones.length)]; ctx.globalAlpha = 0.5;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { ctx.beginPath(); ctx.ellipse(x + ox, y + oy, r, r * (0.5 + rng() * 0.1), rng() * 3, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// A ring of bommies fading into the blue, so the sand does not simply run out. ONE mesh: a real
// bommie is 10k triangles of coral nobody can see from here.
export function reefHorizon({ radius = 118, count = 15, seed = 71 } = {}) {
  const rng = seededRandom(seed);
  const P = [], C = [], UV = [], I = [];
  const rows = 9, cols = 26;
  for (let k = 0; k < count; k++) {
    const a = ((k + (rng() - 0.5) * 0.5) / count) * Math.PI * 2, d = radius * (0.9 + rng() * 0.26);
    const r = 13 + rng() * 8, h = 8 + rng() * 6, s = seed + k * 7, at = P.length / 3;
    const cx = Math.sin(a) * d, cz = Math.cos(a) * d;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      const t = (j / cols) * Math.PI * 2, f = (i / rows) * 1.12;
      const x = Math.sin(t) * f * r, z = Math.cos(t) * f * r;
      const y = i === rows ? -3 : moundHeight(x, z, r, h, s) - 1.6;
      P.push(cx + x, y, cz + z); UV.push((j / cols) * Math.round(r * 0.6), (f * r + (h - y) * 0.8) / 9);
      const k2 = 0.42 + 0.5 * Math.max(0, y / h);
      C.push(k2, k2 * 0.86, k2 * 0.8);
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const p = at + i * (cols + 1) + j, q = p + cols + 1;
      I.push(p, q, q + 1, p, q + 1, p + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const map = farReefTexture(seed);
  const m = mesh(g, standard({ vertexColors: true, map, bumpMap: map, bumpScale: 3, roughness: 0.95 }));
  m.castShadow = false;
  m.raycast = () => {}; // scenery: a click that misses everything should not select the edge of the world
  return group(m);
}
