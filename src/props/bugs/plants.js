import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom } from '../../PropKit.js';
import { lathe } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { applyWind } from '../../Wind.js';
import { Soup, TAU, at, clamp, lerp, smooth, rgb, blend, scaled, bladeTile, fbm } from './kit.js';

// The meadow from an ant's height: grass like trees, clover like umbrellas, and flowers with a landing deck.

const GRASS = { foot: rgb(0xd6cf96), low: rgb(0x4f7a24), mid: rgb(0x6ba32c), high: rgb(0xa3cc48), tip: rgb(0xd2d774), straw: rgb(0xc4a860) };
const vary = (c, rng, k = 0.16) => { const v = 1 - k / 2 + rng() * k, w = (rng() - 0.5) * k * 0.7; return [c[0] * (v + w), c[1] * v, c[2] * (v - w)]; };

// Light comes THROUGH a leaf, which nothing here can draw, so greens carry a little of their own.
const leafMaterial = (map, extra = {}) => standard({ vertexColors: true, map, bumpMap: map, bumpScale: 0.6, roughness: 0.55, emissive: 0x31560c, emissiveIntensity: 0.75, ...extra });

/** One blade: a folded strap that rises, bends under its own weight and tapers to a point. */
function blade(soup, rng, { x = 0, z = 0, y = -0.3, height, bearing, lean = 0.12, bend = 0.9, width, rows = 12, cols = 4, tips = null, dry = 0 }) {
  const cs = Math.cos(bearing), sn = Math.sin(bearing);
  const L = height * (1 + bend * 0.12), twist = (rng() - 0.5) * 0.9, fold = 0.32 + rng() * 0.18;
  const spine = []; let r = 0, h = 0;
  const N = 24;
  for (let i = 0; i <= N; i++) { const t = i / N; spine.push([r, h]); const th = lean + bend * t ** 1.7; r += Math.sin(th) * L / N; h += Math.cos(th) * L / N; }
  const spot = (t) => { const f = clamp(t, 0, 1) * N, k = Math.min(N - 1, Math.floor(f)), q = f - k; return [lerp(spine[k][0], spine[k + 1][0], q), lerp(spine[k][1], spine[k + 1][1], q)]; };
  const wide = (t) => width * (0.5 + 0.5 * smooth(t, 0, 0.22)) * Math.max(0, 1 - t ** 2.6) ** 0.85;
  const C = [GRASS.foot, GRASS.low, GRASS.mid, GRASS.high, GRASS.tip].map((c) => vary(c, rng));
  const hue = (t) => { const k = t < 0.1 ? blend(C[0], C[1], t / 0.1) : t < 0.45 ? blend(C[1], C[2], (t - 0.1) / 0.35) : t < 0.85 ? blend(C[2], C[3], (t - 0.45) / 0.4) : blend(C[3], C[4], (t - 0.85) / 0.15); return dry ? blend(k, GRASS.straw, dry * smooth(t, 0.1, 0.9)) : k; };
  soup.sheet({
    nu: cols, nv: rows, thick: 0.09 + width * 0.02,
    at: (u, v, out) => {
      const [a, b] = spot(v); const w = wide(v), s = (u - 0.5) * 2, tw = twist * v;
      const th = lean + bend * v ** 1.7;
      // Across the blade, and up out of it: the fold opens toward the tip.
      const across = s * w * 0.5, up = Math.abs(s) * w * fold * (1 - v * 0.75);
      const px = a - Math.cos(th) * up, py = b + Math.sin(th) * up, side = across * Math.cos(tw);
      out.set(x + px * cs - side * sn, y + py + across * Math.sin(tw) * 0.4, z + px * sn + side * cs);
    },
    uv: (u, v) => [0.04 + u * 0.92, v * height / 14],
    color: (u, v, upper) => { const k = hue(v), rib = 1 - Math.abs(u - 0.5) * 2; return scaled(blend(k, GRASS.high, rib ** 6 * 0.25), upper ? 1 : 0.86); },
  });
  if (tips) for (const t of tips) { const [a, b] = spot(t); soup.drops = soup.drops || []; soup.drops.push([x + a * cs, y + b, z + a * sn, wide(t)]); }
}

// Dew. Beads are opaque and pale, which is what a drop looks like against a leaf; a few carry a glint that comes and goes.
const starTile = () => canvasTexture(64, 64, (ctx) => {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, '#ffffff'); g.addColorStop(0.12, '#dfeeff'); g.addColorStop(0.3, '#2b3a4a'); g.addColorStop(1, '#000');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[62, 2.4], [2.4, 62]]) { const k = ctx.createRadialGradient(32, 32, 0, 32, 32, 31); k.addColorStop(0, '#ffffff'); k.addColorStop(1, '#000'); ctx.fillStyle = k; ctx.fillRect(32 - w / 2, 32 - h / 2, w, h); }
});

/** `glints` are [x, y, z, size]; they take turns to flash. Returns { object3D, update }. */
export function glintSet(glints, seed = 1) {
  const rng = seededRandom(seed), n = glints.length;
  const P = [], U = [], C = new Float32Array(n * 24), I = [];
  glints.forEach(([x, y, z, s], i) => {
    for (const a of [0, Math.PI / 2]) {
      const b = P.length / 3, dx = Math.cos(a) * s, dz = Math.sin(a) * s;
      P.push(x - dx, y - s, z - dz, x + dx, y - s, z + dz, x + dx, y + s, z + dz, x - dx, y + s, z - dz); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const color = new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('color', color); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: starTile(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.raycast = () => {};
  const mood = glints.map(() => [rng() * TAU, 0.5 + rng() * 0.9]);
  let t = 0;
  const update = (dt) => {
    t += dt;
    for (let i = 0; i < n; i++) { const k = Math.max(0, Math.sin(t * mood[i][1] + mood[i][0])) ** 6 * 1.3; for (let j = 0; j < 8; j++) { const o = (i * 8 + j) * 3; C[o] = k; C[o + 1] = k; C[o + 2] = k; } }
    color.needsUpdate = true;
  };
  update(1);
  return { object3D: m, update };
}

const beadShape = new THREE.SphereGeometry(1, 9, 7);
export function dewMesh(drops) {
  const s = new Soup();
  for (const [x, y, z, r] of drops) {
    s.add(beadShape, [0.72, 0.86, 0.95], at(x, y, z, 0, 0, 0, [r, r * 0.92, r]));
    s.add(new THREE.SphereGeometry(r * 0.3, 6, 4), [1.6, 1.6, 1.6], at(x + r * 0.45, y + r * 0.52, z + r * 0.55));
  }
  const m = mesh(s.geometry(), standard({ vertexColors: true, roughness: 0.06, metalness: 0.1, emissive: 0x4d6a7c, emissiveIntensity: 0.5 }));
  m.castShadow = false;
  return m;
}

function finishGrass(soup, seed, dew) {
  const g = group(mesh(soup.geometry(), leafMaterial(bladeTile(seed))));
  const drops = (soup.drops || []).slice(0, dew);
  if (drops.length) {
    const rng = seededRandom(seed + 3);
    const beads = drops.map(([x, y, z, w]) => { const r = clamp(w * (0.16 + rng() * 0.14), 0.18, 0.62); return [x, y + r * 0.7, z, r]; });
    g.add(dewMesh(beads));
  }
  return g;
}

export function grassBlade({ height = 46, lean = 0.5, seed = 29 } = {}) {
  const rng = seededRandom(seed), s = new Soup();
  blade(s, rng, { height, bearing: rng() * TAU, lean: 0.06, bend: lean * 2, width: height * 0.062, rows: 16, cols: 6, tips: [0.35, 0.52, 0.7, 0.86] });
  return finishGrass(s, seed, 4);
}

/** A tuft: tall blades from one crown, short ones round its foot, and now and then a flowering stem. */
export function grassClump({ height = 46, count = 7, spread = 6, seed = 31, arch = 1, toward = null, flower = false, rows = 11 } = {}) {
  const rng = seededRandom(seed), s = new Soup();
  for (let i = 0; i < count; i++) {
    const a = toward === null ? (i / count) * TAU + rng() * 0.8 : toward + (rng() - 0.5) * 1.6, q = Math.sqrt(rng()) * spread * 0.42;
    blade(s, rng, { x: Math.cos(a) * q, z: Math.sin(a) * q, height: height * (0.72 + rng() * 0.36), bearing: a + (rng() - 0.5) * 0.5, lean: 0.05 + rng() * 0.16, bend: (0.5 + rng() * 0.95) * arch, width: height * (0.05 + rng() * 0.022), rows, cols: 4, tips: rng() < 0.7 ? [0.4 + rng() * 0.4] : null, dry: rng() < 0.12 ? 0.6 : 0 });
  }
  for (let i = 0; i < count + 2; i++) {
    const a = rng() * TAU, q = spread * (0.3 + rng() * 0.45);
    blade(s, rng, { x: Math.cos(a) * q, z: Math.sin(a) * q, height: height * (0.18 + rng() * 0.2), bearing: a, lean: 0.25, bend: 0.8 + rng() * 0.6, width: height * 0.04, rows: 7, cols: 2, dry: rng() < 0.35 ? 0.9 : 0 });
  }
  if (flower) seedHead(s, rng, height * 1.16, rng() * TAU);
  return finishGrass(s, seed, Math.min(6, count));
}

/** The same tuft, bending in the wind along the whole of its height. */
export function tallGrass(options = {}) {
  return applyWind(grassClump(options), { top: options.height || 46, amount: 2.6 });
}

function seedHead(s, rng, height, bearing, x = 0, z = 0) {
  const dx = Math.cos(bearing), dz = Math.sin(bearing), bow = height * 0.13, w = height * 0.006;
  const P = (t) => [x + dx * bow * t * t, height * t, z + dz * bow * t * t];
  s.stalk([P(0), P(0.4), P(0.75), P(1)], [w * 1.5, w * 1.2, w * 0.8, w * 0.4], { sides: 5, steps: 8, color: (t) => blend(GRASS.low, GRASS.straw, smooth(t, 0.4, 0.9)) });
  const grain = new THREE.SphereGeometry(1, 6, 4);
  for (let i = 0; i < 40; i++) {
    const t = 0.68 + (i / 40) * 0.33, [px, py, pz] = P(t), a = i * 2.4, r = height * 0.03 * Math.sin(Math.min(1, (t - 0.66) / 0.36) * 2.7 + 0.3);
    const qx = px + Math.cos(a) * r, qz = pz + Math.sin(a) * r, qy = py + r * 0.9;
    s.add(grain, vary(blend(GRASS.straw, rgb(0x9a6f7c), rng() * 0.5), rng, 0.3), at(qx, qy, qz, Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6, [height * 0.0075, height * 0.019, height * 0.0075]));
  }
}

/**
 * The edge of the world: a ring of grass far taller than any clump, thick enough that nothing shows through.
 * `gaps` are bearings (degrees, 0 = +Z, going toward +X) to leave thinner, for something standing behind.
 */
export function meadowWall({ inner = 146, outer = 190, count = 620, height = 74, seed = 71, from = 0, to = 360, gaps = [] } = {}) {
  const rng = seededRandom(seed), s = new Soup();
  for (let i = 0; i < count; i++) {
    const deg = lerp(from, to, (i + rng()) / count), a = (deg * Math.PI) / 180;
    if (gaps.some(([g, w]) => Math.abs(((deg - g + 540) % 360) - 180) < w) && rng() < 0.8) continue;
    const layer = i % 3, r = lerp(inner, outer, (layer + rng()) / 3), x = Math.sin(a) * r, z = Math.cos(a) * r;
    const h = height * (0.5 + 0.3 * layer * 0.5 + rng() * 0.42);
    blade(s, rng, { x, z, y: -4, height: h, bearing: rng() * TAU, lean: 0.04 + rng() * 0.14, bend: 0.35 + rng() * 0.95, width: h * (0.056 + rng() * 0.024), rows: 6, cols: 2, dry: rng() < 0.1 ? 0.75 : 0 });
    if (i % 23 === 0) seedHead(s, rng, height * (1.05 + rng() * 0.3), rng() * TAU, x, z);
  }
  const m = mesh(s.geometry(), leafMaterial(bladeTile(seed), { roughness: 0.7 }));
  m.castShadow = false; m.receiveShadow = false;
  m.raycast = () => {};
  return applyWind(group(m), { top: height, amount: 2.2 });
}

// ---------------------------------------------------------------------------
// Clover
// ---------------------------------------------------------------------------

// A leaflet painted near white: the pale chevron, side veins, and a soft edge.
const cloverTile = () => canvasTexture(256, 256, (ctx, W, H) => {
  ctx.fillStyle = '#d9dfcf'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,140,96,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 15; i++) { const y = 18 + i * 16; ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.quadraticCurveTo(W * 0.78, y + 8, W, y + 46); ctx.moveTo(W / 2, y); ctx.quadraticCurveTo(W * 0.22, y + 8, 0, y + 46); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H * 0.96); ctx.stroke();
  for (const [w, a] of [[34, 0.3], [20, 0.55], [9, 0.6]]) { ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, H * 0.34); ctx.quadraticCurveTo(W * 0.26, H * 0.56, W / 2, H * 0.66); ctx.quadraticCurveTo(W * 0.74, H * 0.56, W, H * 0.34); ctx.stroke(); }
});

function leaflet(s, cx, cy, cz, yaw, size, tip, green, rng) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw), dark = scaled(green, 0.72), pale = blend(green, GRASS.high, 0.35), curl = 0.75 + rng() * 0.5;
  s.sheet({
    nu: 6, nv: 7, thick: 0.1,
    at: (u, v, out) => {
      const q = (u - 0.5) * 2;
      const w = size * 0.5 * Math.sin(Math.PI * Math.min(0.96, 0.04 + v * 0.86)) ** 0.62 * (v < 0.02 ? 0.12 : 1);
      const notch = v > 0.7 ? (1 - Math.abs(q)) ** 2 * smooth(v, 0.7, 1) * size * 0.13 : 0;
      const along = v * size * 1.02 - notch + Math.abs(q) * 0.02 * size, across = q * w;
      const y = -(across * across) / size * 0.42 * curl + Math.sin(v * Math.PI * 0.9) * size * 0.1 + along * tip + 0.03 * size * Math.sin(v * 9 + q * 3);
      out.set(cx + along * cs - across * sn, cy + y, cz + along * sn + across * cs);
    },
    color: (u, v, upper) => (upper ? blend(dark, green, smooth(v, 0, 0.5)) : pale),
  });
}

export function clover({ height = 17, seed = 37, flower = false } = {}) {
  const rng = seededRandom(seed), s = new Soup();
  const stems = 3 + Math.floor(rng() * 2);
  for (let k = 0; k < stems; k++) {
    const h = height * (k === 0 ? 1 : 0.52 + rng() * 0.36), a = (k / stems) * TAU + rng(), far = k === 0 ? 0.08 : 0.34 + rng() * 0.16;
    const tx = Math.cos(a) * h * far, tz = Math.sin(a) * h * far, r = height * 0.019;
    s.stalk([[Math.cos(a) * 0.3, -0.3, Math.sin(a) * 0.3], [tx * 0.45, h * 0.55, tz * 0.45], [tx, h * 0.985, tz]], [r * 1.35, r, r * 0.75], { sides: 7, steps: 9, color: (t) => blend(rgb(0xb9a06a), rgb(0x7fae48), smooth(t, 0, 0.35)), uv: (q, t) => [q, t * 3] });
    const green = vary(rgb(0x4d9130), rng, 0.24), size = height * (0.36 + rng() * 0.09) * (0.7 + 0.3 * h / height), turn = rng() * TAU, droop = -0.02 + rng() * 0.16;
    for (let i = 0; i < 3; i++) leaflet(s, tx, h, tz, turn + (i * TAU) / 3, size, droop, green, rng);
  }
  const g = group();
  if (flower) {
    // The white head: florets packed round a globe, the lowest ones browning and folding down.
    const a = rng() * TAU, h = height * 1.12, tx = Math.cos(a) * height * 0.14, tz = Math.sin(a) * height * 0.14, R = height * 0.13;
    s.stalk([[0, -0.3, 0], [tx * 0.4, h * 0.5, tz * 0.4], [tx, h, tz]], [height * 0.022, height * 0.018, height * 0.016], { sides: 7, steps: 9, color: rgb(0x86b354) });
    const f = new Soup(), petal = new THREE.SphereGeometry(0.5, 5, 4); petal.translate(0, 0.5, 0); petal.scale(2, 1, 2);
    const n = 120, up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4();
    f.add(new THREE.SphereGeometry(R * 0.7, 10, 8), rgb(0x9cb86c), at(tx, h + R * 0.75, tz));
    for (let i = 0; i < n; i++) {
      const y = 1 - 1.72 * (i / (n - 1)), rr = Math.sqrt(Math.max(0, 1 - y * y)), b = i * 2.39996;
      d.set(Math.cos(b) * rr, y + 0.25, Math.sin(b) * rr).normalize(); q.setFromUnitVectors(up, d);
      const w = R * 0.115, l = R * (0.92 + rng() * 0.2);
      const c = blend(rgb(0xfffaf4), rgb(0xf2b8cc), smooth(y, 0.1, -0.7) * 0.8 + rng() * 0.15);
      f.add(petal, y < -0.62 ? rgb(0xb79a72) : c, m.compose(_v.set(tx + d.x * R * 0.35, h + R * 0.75 + d.y * R * 0.35, tz + d.z * R * 0.35), q, _w.set(w, l, w * 0.7)));
    }
    const head = mesh(f.geometry(), standard({ vertexColors: true, roughness: 0.6 })); head.castShadow = false; g.add(head);
  }
  g.add(mesh(s.geometry(), leafMaterial(cloverTile(), { bumpScale: 0.3 })));
  return g;
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3();

// ---------------------------------------------------------------------------
// The dandelion clock: a globe of parachutes, a few of them already leaving
// ---------------------------------------------------------------------------

function parachute(s, origin, dir, len, rng, size) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const put = (x, y, z) => _v.set(x, y, z).applyQuaternion(q).add(origin).toArray();
  s.stalk([put(0, 0, 0), put(0, len * 0.24, 0)], [size * 0.045, size * 0.075], { sides: 5, steps: 2, color: rgb(0x8a6236) });
  s.stalk([put(0, len * 0.24, 0), put(0, len, 0)], [size * 0.016, size * 0.013], { sides: 3, steps: 1, color: rgb(0xe9e2d0) });
  const n = 18, { P, N, U, C, I } = s, up = _v.set(0, 1, 0).applyQuaternion(q).clone();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rng() * 0.2, l = size * (0.92 + rng() * 0.16), rise = 0.42 + rng() * 0.12, w = 0.026 * size;
    const b = P.length / 3, ca = Math.cos(a), sa = Math.sin(a);
    P.push(...put(ca * 0.02 - sa * w, len, sa * 0.02 + ca * w), ...put(ca * 0.02 + sa * w, len, sa * 0.02 - ca * w), ...put(ca * l, len + l * rise, sa * l));
    for (let k = 0; k < 3; k++) { N.push(up.x, up.y, up.z); U.push(0.5, 0.5); C.push(1, 1, 0.98); }
    I.push(b, b + 1, b + 2);
  }
}

export function dandelionClock({ height = 40, seed = 41 } = {}) {
  const rng = seededRandom(seed), stem = new Soup(), fluff = new Soup();
  const R = height * 0.155, lean = [(rng() - 0.5) * height * 0.12, (rng() - 0.5) * height * 0.12];
  const cx = lean[0], cy = height - R, cz = lean[1];
  stem.stalk([[0, -0.4, 0], [lean[0] * 0.3, height * 0.42, lean[1] * 0.3], [cx, cy - R * 0.14, cz]], [height * 0.019, height * 0.015, height * 0.013], { sides: 10, steps: 14, color: (t) => blend(rgb(0xb98a6c), rgb(0x9dbb62), smooth(t, 0, 0.4)), uv: (q, t) => [q, t * 4] });
  // Toothed leaves lying round its foot.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + rng() * 0.5, L = height * (0.36 + rng() * 0.16), cs = Math.cos(a), sn = Math.sin(a), green = vary(rgb(0x55892c), rng, 0.2);
    stem.sheet({
      nu: 4, nv: 15, thick: 0.12,
      at: (u, v, out) => { const q = (u - 0.5) * 2, tooth = 0.5 + 0.5 * ((v * 6.5) % 1), w = L * 0.13 * Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.92)) ** 0.7 * (Math.abs(q) > 0.6 ? 0.45 + tooth * 0.75 : 1); const across = q * w, x = 0.4 + v * L; out.set(x * cs - across * sn, Math.sin(v * 2.6) * L * 0.26 * (0.7 + (i % 3) * 0.25) + Math.abs(q) * w * 0.25 + 0.15, x * sn + across * cs); },
      color: (u, v, upper) => blend(scaled(green, upper ? 1 : 0.85), rgb(0xcfd6a0), (1 - Math.abs(u - 0.5) * 2) ** 5 * 0.7),
    });
  }
  const bracts = new THREE.ConeGeometry(R * 0.05, R * 0.5, 4); bracts.translate(0, -R * 0.25, 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; stem.add(bracts, rgb(0x7c9a4c), at(cx + Math.cos(a) * R * 0.12, cy - R * 0.1, cz + Math.sin(a) * R * 0.12, Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5)); }
  stem.add(new THREE.SphereGeometry(R * 0.2, 12, 9), rgb(0xd9d2b4), at(cx, cy, cz, 0, 0, 0, [1, 0.75, 1]));
  const n = 116, o = new THREE.Vector3(), d = new THREE.Vector3(), gone = d.clone().set(0.75, 0.5, 0.43).normalize();
  for (let i = 0; i < n; i++) {
    const y = 1 - 1.86 * ((i + 0.5) / n), rr = Math.sqrt(1 - y * y), a = i * 2.39996;
    d.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
    if (d.dot(gone) > 0.93) continue; // these have flown
    o.set(cx, cy, cz).addScaledVector(d, R * 0.17);
    parachute(fluff, o, d.clone(), R * 0.56, rng, R * 0.42);
  }
  const white = standard({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.14 });
  const g = group(mesh(stem.geometry(), leafMaterial(bladeTile(seed))), mesh(fluff.geometry(), white));
  g.children[1].castShadow = false; // it is nearly all air
  // Three on the wind, going round and up and beginning again.
  const flyers = [];
  for (let i = 0; i < 3; i++) { const f = new Soup(); parachute(f, new THREE.Vector3(0, -R * 0.5, 0), new THREE.Vector3(0, 1, 0), R * 0.56, rng, R * 0.42); const m = mesh(f.geometry(), white); m.castShadow = false; m.raycast = () => {}; g.add(m); flyers.push(m); }
  let t = rng() * 20;
  const move = (dt) => {
    t += dt;
    flyers.forEach((m, i) => { const u = (t / 26 + i / 3) % 1, a = 0.52 + Math.sin(u * 5 + i) * 0.5, r = R * 0.9 + u * 52; m.position.set(cx + Math.cos(a) * r, cy + R * 0.5 + Math.sin(u * 9 + i) * 2.2 + u * 9 - u * u * 24, cz + Math.sin(a) * r); m.rotation.set(Math.sin(t * 0.9 + i) * 0.28, t * 0.35 + i, Math.cos(t * 0.7 + i) * 0.28); m.scale.setScalar(smooth(u, 0, 0.03) * (1 - smooth(u, 0.93, 1)) + 0.001); });
  };
  move(0);
  g.userData.tick = { update(dt) { if (!reducedMotion()) move(dt); } };
  return g;
}

// ---------------------------------------------------------------------------
// Leaves
// ---------------------------------------------------------------------------

// Net veins on near white. Drawn thick, because a leaf sixty times its size is read from beside it.
export const leafTile = (seed, holes = 0) => canvasTexture(512, 1024, (ctx, W, H) => {
  const rng = seededRandom(seed);
  ctx.fillStyle = '#d3cfc2'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(${rng() < 0.5 ? '255,250,235' : '110,96,70'},${0.05 + rng() * 0.09})`; ctx.beginPath(); ctx.ellipse(rng() * W, rng() * H, 4 + rng() * 26, 3 + rng() * 14, rng() * 3, 0, TAU); ctx.fill(); }
  ctx.lineCap = 'round';
  const vein = (x0, y0, x1, y1, w) => { for (const [k, c] of [[2.4, 'rgba(96,84,60,0.22)'], [1, 'rgba(255,253,240,0.9)']]) { ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, lerp(y0, y1, 0.3), x1, y1); ctx.stroke(); } };
  for (let i = 0; i < 11; i++) for (const sx of [-1, 1]) {
    const y = H * (0.05 + i * 0.082), x1 = W / 2 + sx * W * 0.5, y1 = y + H * 0.13;
    vein(W / 2, y, x1, y1, 5.5);
    for (let k = 1; k < 6; k++) { const t = k / 6, px = lerp(W / 2, x1, t), py = lerp(y, y1, t * t * 0.6 + t * 0.4); vein(px, py, px + sx * W * 0.05, py + H * 0.055, 2); if (k > 1) vein(px, py, px + sx * W * 0.03, py - H * 0.035, 1.6); }
  }
  vein(W / 2, 0, W / 2, H, 13);
});

/** A leaf along Z, `length` long. `shape` moves its widest point; `lift(q, v)` is its height at a place on it. */
function broadLeaf(s, { length, width, lift, color, nu = 12, nv = 26, thick = 0.22, wobble = 0.05, seed = 1, z0 = -length / 2, widest = 0.42, teeth = 0 }) {
  s.sheet({
    nu, nv, thick,
    at: (u, v, out) => {
      const q = (u - 0.5) * 2, p = v < widest ? (v / widest) * 0.5 : 0.5 + ((v - widest) / (1 - widest)) * 0.5;
      const edge = teeth && Math.abs(q) > 0.8 ? 1 + 0.07 * ((v * teeth) % 1) : 1;
      const w = width * 0.5 * Math.sin(Math.PI * p) ** 0.72 * edge * (1 + wobble * Math.sin(v * 13 + seed + (q > 0 ? 2 : 0)));
      out.set(q * w, lift(q, v), z0 + v * length);
    },
    color,
  });
}

export function fallenLeaf({ length = 34, color = 0x8a6a2c, seed = 43, living = false, flat = false } = {}) {
  const rng = seededRandom(seed), s = new Soup(), L = length;
  const base = rgb(color), dark = living ? scaled(base, 0.7) : blend(scaled(base, 0.62), rgb(0x4a2612), 0.4), pale = living ? blend(base, GRASS.high, 0.45) : blend(base, rgb(0xd9a24c), 0.6);
  const curl = living ? 0.12 : (0.13 + rng() * 0.07) * (flat ? 0.4 : 1), a = rng() * 9;
  const lift = (q, v) => {
    const rise = living ? Math.sin(v * Math.PI) * L * 0.05 : Math.sin(v * Math.PI * 0.9 + 0.2) * L * 0.05;
    return 0.25 + rise + Math.abs(q) ** 2.2 * L * curl * (0.5 + 0.5 * Math.sin(v * 3 + a) * (living ? 0.2 : 1)) * Math.sin(Math.PI * clamp(v * 0.94 + 0.03, 0, 1)) + Math.sin(v * 17 + q * 4) * L * 0.006 + (v > 0.86 ? ((v - 0.86) / 0.14) ** 2 * L * (living ? -0.02 : 0.12) : 0);
  };
  broadLeaf(s, {
    length: L * 0.86, width: L * 0.52, z0: -L * 0.36, lift, seed, teeth: living ? 0 : 16, thick: L * 0.008,
    color: (u, v, upper) => {
      const n = fbm(u * 5 + seed, v * 9, 2), edge = Math.abs(u - 0.5) * 2;
      let k = blend(base, pale, smooth(n, 0.4, 0.7) * 0.7); k = blend(k, dark, smooth(edge + (n - 0.5) * 0.9, 0.66, 1.05) * (living ? 0.35 : 0.85) + smooth(v, 0.86, 1) * 0.3);
      return scaled(k, upper ? 1.15 : 0.95);
    },
  });
  const r = L * 0.012, y0 = lift(0, 0);
  s.stalk([[0, y0 - 0.05, -L * 0.33], [L * 0.01, y0 + L * 0.012, -L * 0.42], [L * 0.04, y0 + L * 0.035, -L * 0.5]], [r, r, r * 1.6], { sides: 7, steps: 7, color: living ? rgb(0x9cb85c) : rgb(0x8d5f30) });
  const map = leafTile(seed);
  return group(mesh(s.geometry(), living ? leafMaterial(map, { bumpScale: 1.4 }) : standard({ vertexColors: true, map, bumpMap: map, bumpScale: 1.6, roughness: 0.72, emissive: 0x2a1604, emissiveIntensity: 0.4 })));
}

// ---------------------------------------------------------------------------
// Toadstools
// ---------------------------------------------------------------------------

export function toadstool({ height = 22, capColor = 0xc4402e, seed = 53, spots = true, young = false } = {}) {
  const rng = seededRandom(seed), H = height, g = group(), s = new Soup();
  const R = H * (young ? 0.3 : 0.47), rim = H * (young ? 0.6 : 0.72), dome = H - rim, lean = [(rng() - 0.5) * H * 0.07, (rng() - 0.5) * H * 0.07];
  const red = rgb(capColor), deep = scaled(blend(red, rgb(0x7a1408), 0.35), 0.9), edge = blend(red, rgb(0xf0a050), 0.42);
  const capY = (q) => rim + dome * Math.sqrt(Math.max(0, 1 - q ** 2.15)) * (1 - 0.05 * Math.cos(q * 3));
  // Cap, as one closed turning: over the top, round the lip and in underneath.
  const profile = [];
  const under = H * 0.022;
  profile.push([0.001, rim + dome * 0.32]); profile.push([R * 0.18, rim + dome * 0.3]); profile.push([R * 0.6, rim + dome * 0.13]); profile.push([R * 0.93, rim + 0.01 * H]); profile.push([R * 0.985, rim - under * 0.6]); profile.push([R * 1.005, rim + under * 0.1]);
  for (let i = 1; i <= 15; i++) { const q = Math.cos((i / 15) * Math.PI * 0.5); profile.push([Math.max(0.001, R * q), capY(q)]); }
  const cap = lathe(profile, 46);
  const p = cap.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, z) / R, a = Math.atan2(z, x), top = y > rim + dome * 0.34 * (1 - q) + 0.002 * H;
    const wob = 1 + 0.03 * Math.sin(a * 3 + seed) * q; p.setX(i, x * wob); p.setZ(i, z * wob); p.setY(i, y + Math.sin(a * 2 + seed) * q * q * H * 0.012);
    const n = fbm(x * 0.4, y * 0.4, z * 0.4);
    const k = top ? scaled(blend(blend(deep, red, smooth(n, 0.3, 0.6)), edge, smooth(q, 0.82, 1.03) * 0.75), 1.0) : rgb(0xf0e4c8);
    col.set(k, i * 3);
  }
  cap.setAttribute('color', new THREE.BufferAttribute(col, 3)); cap.computeVertexNormals();
  s.add(cap, null, at(lean[0], 0, lean[1]));
  // Gills: real plates, hanging just clear of the cap's flesh.
  const n = young ? 40 : 96;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, inner = [0.16, 0.62, 0.38, 0.62][i % 4], cs = Math.cos(a), sn = Math.sin(a), b = s.P.length / 3, m = 4;
    for (const side of [1, -1]) for (let j = 0; j <= m; j++) {
      const q = lerp(inner, 0.965, j / m), top = rim + dome * lerp(0.31, 0.02, q), hang = H * 0.05 * Math.sin(Math.PI * clamp(0.12 + (j / m) * 0.86, 0, 1)) ** 0.6, w = 0.0045 * H * side;
      for (const y of [top, top - hang - 0.02]) { s.P.push(lean[0] + cs * q * R - sn * w * (y === top ? 1 : 0.3), y, lean[1] + sn * q * R + cs * w * (y === top ? 1 : 0.3)); s.N.push(-sn * side, 0, cs * side); s.U.push(0.5, 0.5); s.C.push(...(y === top ? [0.62, 0.52, 0.38] : [0.93, 0.86, 0.7])); }
    }
    for (let j = 0; j < m; j++) { const o = b + j * 2, e = b + (m + 1) * 2 + j * 2; s.I.push(o, o + 1, o + 3, o, o + 3, o + 2); s.I.push(e, e + 3, e + 1, e, e + 2, e + 3); }
  }
  // Foot: swollen, ringed with scales; a stem with fibres; the torn skirt under the cap.
  const r0 = H * (young ? 0.1 : 0.072);
  const cream = rgb(0xf3ead4), tan = rgb(0xc9b48c);
  s.stalk([[0, -0.4, 0], [0, H * 0.05, 0], [lean[0] * 0.2, H * 0.14, lean[1] * 0.2], [lean[0] * 0.6, H * 0.42, lean[1] * 0.6], [lean[0], rim + dome * 0.3, lean[1]]], [r0 * 1.3, r0 * 2.0, r0 * 1.5, r0 * 1.02, r0 * 0.92], { sides: 18, steps: 22, color: (t) => blend(tan, cream, smooth(t, 0, 0.3)), uv: (q, t) => [q * 3, t * 5] });
  const flake = new THREE.SphereGeometry(1, 6, 4);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + k * 0.24, y = H * (0.045 + k * 0.035), r = r0 * (1.93 - k * 0.14); s.add(flake, blend(cream, tan, rng() * 0.8), at(Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, 0, [r0 * 0.14, r0 * 0.2, r0 * 0.4])); }
  const ry = rim * 0.86, sk = 40;
  if (!young) s.sheet({
    nu: sk, nv: 5, thick: 0.08,
    at: (u, v, out) => { const a = u * TAU, r = r0 * (0.95 + v * 1.25) * (1 + v * 0.1 * Math.sin(a * 9)), y = ry - v * v * H * 0.065 - v * H * 0.014 * (1 + 0.6 * Math.sin(a * 5 + 1)); out.set(lean[0] * 0.95 + Math.cos(a) * r, y, lean[1] * 0.95 + Math.sin(a) * r); },
    color: (u, v) => blend(cream, tan, v * 0.4),
  });
  if (spots) {
    // Warts are scraps of the veil it burst out of. They sit on the skin and are never round.
    const wart = new THREE.SphereGeometry(1, 7, 4), count = young ? 30 : 46, o = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q4 = new THREE.Quaternion(), m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const q = 0.95 * Math.sqrt((i + 0.6) / count), a = i * 2.39996 + rng() * 0.3, x = Math.cos(a) * q * R, z = Math.sin(a) * q * R, y = capY(q), e = 0.01;
      const slope = (capY(Math.min(0.995, q + e)) - capY(q - e)) / (2 * e * R);
      d.set(-Math.cos(a) * slope, 1, -Math.sin(a) * slope).normalize(); q4.setFromUnitVectors(up, d);
      const r = H * (0.012 + rng() * 0.02) * (1.1 - q * 0.45);
      s.add(wart, blend(rgb(0xfff8e6), rgb(0xe4d3ae), rng() * 0.6), m.compose(o.set(lean[0] + x, y + Math.sin(a * 2 + seed) * q * q * H * 0.012, lean[1] + z), q4, _w.set(r * (0.8 + rng() * 0.6), r * 0.75, r * (0.8 + rng() * 0.5))));
    }
  }
  g.add(mesh(s.geometry(), standard({ vertexColors: true, map: bladeTile(seed), roughness: 0.38, emissive: 0x1a0d06, emissiveIntensity: 0.5 })));
  return g;
}

// ---------------------------------------------------------------------------
// Bee balm
// ---------------------------------------------------------------------------

/** Bee balm: a square stem, leaves in pairs that cross, and a shaggy crown of nectar tubes on top of each stem. */
export function beeBalm({ height = 44, stems = 3, color = 0xd8315c, seed = 61, spread = 9 } = {}) {
  const rng = seededRandom(seed), s = new Soup(), f = new Soup(), H = height;
  const base = rgb(color), pale = blend(base, rgb(0xffb7cf), 0.55), deep = scaled(base, 0.62);
  const heads = [];
  for (let k = 0; k < stems; k++) {
    const a = (k / stems) * TAU + rng() * 0.7, h = H * (k ? 0.68 + rng() * 0.24 : 1), q = stems > 1 ? spread * (k ? 0.75 + rng() * 0.35 : 0.2) : 0;
    const bx = Math.cos(a) * q * 0.45, bz = Math.sin(a) * q * 0.45, tx = Math.cos(a) * q, tz = Math.sin(a) * q, r = H * 0.0125;
    const P = (t) => [lerp(bx, tx, t ** 1.5), h * t, lerp(bz, tz, t ** 1.5)];
    s.stalk([P(0).map((v, i) => (i === 1 ? -0.4 : v)), P(0.3), P(0.65), P(1)], [r * 1.35, r * 1.1, r * 0.9, r * 0.8], { sides: 4, steps: 12, color: (t) => blend(rgb(0x5d7a33), rgb(0x8c5a55), smooth(t, 0.55, 1) * 0.6), uv: (u, t) => [u, t * 6] });
    for (let i = 0; i < 5; i++) for (const side of [0, Math.PI]) {
      const t = 0.12 + i * 0.165, [px, py, pz] = P(t), b = a + i * (Math.PI / 2) + side, L = H * (0.25 - i * 0.022), cs = Math.cos(b), sn = Math.sin(b), green = vary(rgb(0x4f8a34), rng, 0.2), droop = 0.55 + rng() * 0.5;
      s.sheet({
        nu: 4, nv: 11, thick: 0.1,
        at: (u, v, out) => { const e = (u - 0.5) * 2, w = L * 0.16 * Math.sin(Math.PI * Math.min(1, 0.05 + v ** 0.75 * 0.95)) ** 0.9 * (Math.abs(e) > 0.8 ? 1 + 0.12 * ((v * 11) % 1) : 1), x = r + v * L; const y = py + v * L * 0.34 - v * v * L * droop + Math.abs(e) * w * 0.35; out.set(px + x * cs - e * w * sn, y, pz + x * sn + e * w * cs); },
        uv: (u, v) => [u, v], color: (u, v, upper) => (upper ? green : blend(green, GRASS.high, 0.3)),
      });
    }
    heads.push([tx, h, tz, H * (k ? 0.135 : 0.16)]);
  }
  for (const [x, y, z, R] of heads) {
    // Bracts under the crown, stained with its colour.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, cs = Math.cos(a), sn = Math.sin(a);
      f.sheet({ nu: 2, nv: 5, thick: 0.08, at: (u, v, out) => { const e = (u - 0.5) * 2, w = R * 0.2 * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)), q = R * (0.08 + v * 0.78); out.set(x + q * cs - e * w * sn, y + R * (0.02 + 0.14 * Math.sin(v * 2.4)), z + q * sn + e * w * cs); }, color: (u, v) => blend(rgb(0x6f8f3e), deep, 0.3 + v * 0.6) });
    }
    f.add(new THREE.SphereGeometry(R * 0.36, 14, 10), scaled(blend(deep, rgb(0x5c7a2c), 0.5), 0.9), at(x, y + R * 0.14, z, 0, 0, 0, [1, 0.72, 1]));
    // Each floret is a curved tube with a hooked upper lip and a tongue to land on.
    const n = 38;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + rng() * 0.2, t = Math.sqrt((i + 0.5) / n), el = lerp(1.35, 0.12, t), cs = Math.cos(a), sn = Math.sin(a), L = R * (0.82 + rng() * 0.26);
      const c0 = blend(deep, base, 0.5 + rng() * 0.4), c1 = blend(base, pale, rng() * 0.75);
      const q = (d, up, side = 0) => { const r = R * 0.26 + Math.cos(el) * d - Math.sin(el) * up * 0.6; return [x + r * cs - side * sn, y + R * 0.2 + Math.sin(el) * (d + R * 0.18) + Math.cos(el) * up, z + r * sn + side * cs]; };
      const b0 = q(0, 0), b1 = q(L * 0.36, L * 0.06), b2 = q(L * 0.68, L * 0.13);
      f.stalk([b0, b1, b2], [R * 0.022, R * 0.03, R * 0.052], { sides: 4, steps: 3, color: (u) => blend(c0, c1, u) });
      f.stalk([b2, q(L * 0.9, L * 0.24), q(L * 1.06, L * 0.2)], [R * 0.05, R * 0.036, 0], { sides: 4, steps: 2, color: c1 });
      f.stalk([q(L * 0.95, L * 0.23), q(L * 1.22, L * 0.24)], [R * 0.009, R * 0.012], { sides: 3, steps: 1, color: rgb(0xf6d6a0) });
      for (const sd of [-1, 0, 1]) f.stalk([b2, q(L * 0.86, L * 0.0, sd * R * 0.045), q(L * 0.94, -L * 0.17, sd * R * 0.085)], [R * 0.034, R * 0.034, 0], { sides: 3, steps: 2, color: c1 });
    }
  }
  const g = group(mesh(s.geometry(), leafMaterial(leafTile(seed), { bumpScale: 0.6 })), mesh(f.geometry(), standard({ vertexColors: true, roughness: 0.55, emissive: 0x3a0612, emissiveIntensity: 0.5 })));
  g.children[1].castShadow = false; // the leaves already shade the ground, and the florets are most of the triangles
  g.userData.heads = heads;
  return g;
}

// ---------------------------------------------------------------------------
// Milkweed
// ---------------------------------------------------------------------------

/** Common milkweed: thick leaves in pairs with a pink rib, and round heads of small hooded flowers. */
export function milkweed({ height = 36, seed = 77 } = {}) {
  const rng = seededRandom(seed), H = height, s = new Soup(), f = new Soup();
  const lean = [(rng() - 0.5) * H * 0.12, (rng() - 0.5) * H * 0.12], P = (t) => [lean[0] * t * t, H * t, lean[1] * t * t], r = H * 0.021;
  s.stalk([[0, -0.4, 0], P(0.35), P(0.7), P(1)], [r * 1.25, r, r * 0.8, r * 0.55], { sides: 12, steps: 18, color: (t) => blend(rgb(0x8fb35c), rgb(0xb98a7a), 0.25 + 0.25 * Math.sin(t * 7)), uv: (q, t) => [q, t * 5] });
  const turn = rng() * TAU;
  for (let i = 0; i < 6; i++) for (const side of [0, Math.PI]) {
    const t = 0.12 + i * 0.145, [px, py, pz] = P(t), a = turn + (i % 2) * Math.PI * 0.5 + side + (rng() - 0.5) * 0.3, L = H * (0.33 - Math.abs(i - 2.4) * 0.022), cs = Math.cos(a), sn = Math.sin(a), rise = 0.42 + rng() * 0.25, green = vary(rgb(0x6ea84a), rng, 0.14);
    s.sheet({
      nu: 6, nv: 12, thick: H * 0.006,
      at: (u, v, out) => { const e = (u - 0.5) * 2, w = L * 0.24 * Math.sin(Math.PI * clamp(0.05 + v * 0.93, 0, 1)) ** 0.62, x = r * 0.7 + v * L; out.set(px + x * cs - e * w * sn, py + v * L * rise - v * v * L * (rise + 0.12) + Math.abs(e) * w * 0.34 + Math.sin(v * 15 + e) * L * 0.006, pz + x * sn + e * w * cs); },
      color: (u, v, upper) => blend(upper ? green : blend(green, rgb(0xc3d6a4), 0.5), rgb(0xe8a9ac), (1 - Math.abs(u - 0.5) * 2) ** 7 * 0.85),
    });
  }
  const petal = new THREE.SphereGeometry(1, 4, 2), hood = new THREE.SphereGeometry(1, 5, 4), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), v = new THREE.Vector3(), w = new THREE.Vector3(), o = new THREE.Vector3(), s3 = new THREE.Vector3();
  const heads = [[...P(1), H * 0.105], ...[0, 1, 2].map((i) => { const [x, y, z] = P(0.84 - i * 0.05), a = turn + 0.8 + i * 2.1; return [x + Math.cos(a) * H * 0.13, y + H * 0.045, z + Math.sin(a) * H * 0.13, H * 0.08, x, y - H * 0.03, z]; })];
  for (const [x, y, z, R, bx, by, bz] of heads) {
    if (bx !== undefined) s.stalk([[bx, by, bz], [lerp(bx, x, 0.6), by + (y - by) * 0.4, lerp(bz, z, 0.6)], [x, y, z]], [r * 0.45, r * 0.4, r * 0.4], { sides: 6, steps: 5, color: rgb(0xa9bd78) });
    const n = 34;
    for (let i = 0; i < n; i++) {
      const c = 1 - 1.62 * ((i + 0.5) / n), k = Math.sqrt(1 - c * c), a = i * 2.39996; d.set(Math.cos(a) * k, c, Math.sin(a) * k); q.setFromUnitVectors(up, d); o.set(x, y, z);
      const tip = v.copy(o).addScaledVector(d, R * 0.84).toArray(), pink = blend(rgb(0xd77a9c), rgb(0xf6c6d2), rng() * 0.8);
      f.stalk([[x, y, z], tip], [R * 0.02, R * 0.02], { sides: 3, steps: 1, color: rgb(0xb7a878) });
      for (let j = 0; j < 5; j++) {
        // Petals bent right back, and a crown standing up in the middle.
        const b = (j / 5) * TAU, bx2 = Math.cos(b), bz2 = Math.sin(b);
        w.set(bx2 * R * 0.12, -R * 0.03, bz2 * R * 0.12).applyQuaternion(q).add(v.fromArray(tip)); f.add(petal, scaled(pink, 0.82), m.compose(w, q, s3.set(R * 0.055, R * 0.075, R * 0.055)));
      }
      w.set(0, R * 0.07, 0).applyQuaternion(q).add(v.fromArray(tip)); f.add(hood, blend(pink, [1, 0.95, 0.95], 0.55), m.compose(w, q, s3.set(R * 0.08, R * 0.085, R * 0.08)));
    }
  }
  return group(mesh(s.geometry(), leafMaterial(leafTile(seed), { bumpScale: 0.5 })), mesh(f.geometry(), standard({ vertexColors: true, roughness: 0.6, emissive: 0x3a1420, emissiveIntensity: 0.6 })));
}
