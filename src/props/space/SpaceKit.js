import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { standard, mesh, canvasTexture, seededRandom } from '../../PropKit.js';
import { revolve, smoothNoise3 } from '../LoftKit.js';
import { tube, alongMatrix, clamp01, sstep } from '../../models/ModelKit.js';

// The hard-surface kit behind the Moon and Mars: bevelled boxes, closed rods, painted panels, foil,
// and dust. Every prop there is a Rig: parts go into named batches, and each batch becomes ONE mesh.
//
// Two ideas do most of the work.
//  * UVs ARE IN FEET, projected from the part's own faces (`uv: 'box'`), so one near-white panel tile
//    gives every box, frame and deck the same size of panel line and rivet, whatever its shape.
//  * DUST IS LAST. `finish` greys (or reds) whatever is low down or faces up, over the finished paint,
//    so all the hardware in a world has been standing in the same dirt.

export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

export const MOON_DUST = 0x6f6b64;
export const MARS_DUST = 0xa35c36;

// ---------------------------------------------------------------------------
// Solids. All closed, all wound outward.
// ---------------------------------------------------------------------------

// A box with its edges broken. The bevels' normals run from one face's to the next, so 44 triangles
// carry a rounded highlight along every edge, which is most of what separates metal from cardboard.
export function bevelBox(w, h, d, b = 0.05) {
  const H = [w / 2, h / 2, d / 2];
  const r = Math.min(b, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9);
  const pos = [], nor = [], idx = [];
  const at = {};
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = [sx, sy, sz];
    for (let f = 0; f < 3; f++) {
      at[`${sx}${sy}${sz}${f}`] = pos.length / 3;
      for (let k = 0; k < 3; k++) { pos.push(s[k] * (H[k] - (k === f ? 0 : r))); nor.push(k === f ? s[k] : 0); }
    }
  }
  const P = (i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (a, c, e) => {
    const A = P(a), C = P(c), E = P(e);
    const out = C.clone().sub(A).cross(E.clone().sub(A)).dot(A.clone().add(C).add(E));
    idx.push(...(out > 0 ? [a, c, e] : [a, e, c]));
  };
  const quad = (a, c, e, g) => { tri(a, c, e); tri(a, e, g); };
  const id = (s, f) => at[`${s[0]}${s[1]}${s[2]}${f}`];
  for (let f = 0; f < 3; f++) {
    const u = (f + 1) % 3, v = (f + 2) % 3;
    const s = (sf, su, sv) => { const o = []; o[f] = sf; o[u] = su; o[v] = sv; return o; };
    for (const sf of [-1, 1]) quad(id(s(sf, -1, -1), f), id(s(sf, 1, -1), f), id(s(sf, 1, 1), f), id(s(sf, -1, 1), f));
    // The four edges running along axis f.
    for (const su of [-1, 1]) for (const sv of [-1, 1]) quad(id(s(-1, su, sv), u), id(s(1, su, sv), u), id(s(1, su, sv), v), id(s(-1, su, sv), v));
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(id([sx, sy, sz], 0), id([sx, sy, sz], 1), id([sx, sy, sz], 2));
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/** A straight closed rod from a to b. */
export function rod(a, b, r, { r2 = r, sides = 10 } = {}) {
  const { m, len } = alongMatrix(a, b);
  const g = new THREE.CylinderGeometry(r2, r, len, sides);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, len / 2);
  return g.applyMatrix4(m);
}

/** A closed pipe through points. */
export const pipe = (points, r, opts = {}) => tube(points, r, { sides: 8, round: 1, ...opts });

/** Turned from a bottom-up [radius, y] profile, with its hard corners kept hard. */
export function turned(profile, segments = 32, crease = 34) {
  return toCreasedNormals(revolve([...profile].reverse(), { segments }), THREE.MathUtils.degToRad(crease));
}

/** The same, lying along +Z. */
export const turnedZ = (profile, segments, crease) => turned(profile, segments, crease).rotateX(Math.PI / 2);

/** A partial tube wall with real thickness: an arch, a fender, a tunnel. Angles are from +Y toward +X, axis Z. */
export function archShell(r0, r1, length, a0, a1, steps = 24, bands = 1) {
  const pos = [], idx = [];
  const point = (r, a, z) => [Math.sin(a) * r, Math.cos(a) * r, z];
  const face = (grid, cols, flip) => {
    const base = pos.length / 3;
    for (const row of grid) for (const p of row) pos.push(...p);
    for (let i = 0; i < grid.length - 1; i++) for (let j = 0; j < cols - 1; j++) {
      const a = base + i * cols + j, b = a + 1, c = a + cols, d = c + 1;
      idx.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
    }
  };
  const angles = Array.from({ length: steps + 1 }, (_, i) => a0 + ((a1 - a0) * i) / steps);
  const zs = Array.from({ length: bands + 1 }, (_, i) => -length / 2 + (length * i) / bands);
  face(angles.map((a) => zs.map((z) => point(r1, a, z))), zs.length, false);
  face(angles.map((a) => zs.map((z) => point(r0, a, z))), zs.length, true);
  for (const s of [-1, 1]) face(angles.map((a) => [point(r0, a, (s * length) / 2), point(r1, a, (s * length) / 2)]), 2, s > 0);
  for (const [a, flip] of [[a0, false], [a1, true]]) face([[point(r0, a, -length / 2), point(r0, a, length / 2)], [point(r1, a, -length / 2), point(r1, a, length / 2)]], 2, flip);
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A flat panel facing +Z that shows a whole texture. For decals, screens and signs. */
export function face(w, h) { return new THREE.PlaneGeometry(w, h); }

// UVs in feet, from whichever axis each triangle faces most.
export function boxUV(geometry, tile = 6) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const a = V(), b = V(), c = V();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    const n = b.cross(c);
    const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    for (let k = i; k < i + 3; k++) {
      const [u, v] = x >= y && x >= z ? [p.getZ(k), p.getY(k)] : y >= z ? [p.getX(k), p.getZ(k)] : [p.getX(k), p.getY(k)];
      uv[k * 2] = u / tile; uv[k * 2 + 1] = v / tile;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// ---------------------------------------------------------------------------
// The rig
// ---------------------------------------------------------------------------

const Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4();

export class Rig {
  constructor() { this.batches = {}; }

  /** `at`: position; `rot`: Euler XYZ; `scale`; or a whole `matrix`. `uv`: 'box', 'keep', or [u, v] repeats. */
  add(batch, geometry, color = 0xffffff, { at = null, rot = null, scale = null, matrix = null, uv = 'box', tile = 6, tint = null } = {}) {
    let g = geometry;
    if (tint) tintBy(g, tint, color);
    if (matrix) g.applyMatrix4(matrix);
    else if (at || rot || scale) {
      E.set(...(rot || [0, 0, 0]));
      const s = scale == null ? [1, 1, 1] : typeof scale === 'number' ? [scale, scale, scale] : scale;
      M.compose(V(...(at || [0, 0, 0])), Q.setFromEuler(E), V(...s));
      g.applyMatrix4(M);
    }
    if (uv === 'box') g = boxUV(g, tile);
    else {
      if (g.index) g = g.toNonIndexed();
      const a = g.attributes.uv;
      if (!a) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      else if (Array.isArray(uv)) for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * uv[0], a.getY(i) * uv[1]);
    }
    if (!tint) {
      const [r, gr, b] = Array.isArray(color) ? color : lin(color);
      const n = g.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = r; arr[i * 3 + 1] = gr; arr[i * 3 + 2] = b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    (this.batches[batch] ||= []).push(g);
    return this;
  }

  box(batch, w, h, d, color, at, rot = null, bevel = null, extra = {}) {
    return this.add(batch, bevelBox(w, h, d, bevel ?? Math.min(0.09, Math.min(w, h, d) * 0.22)), color, { at, rot, ...extra });
  }

  rod(batch, a, b, r, color, opts = {}) { return this.add(batch, rod(a, b, r, opts), color, opts); }

  /** Rods through a run of points with a ball at every joint, so no bend can show daylight. */
  run(batch, points, r, color, opts = {}) {
    for (let i = 1; i < points.length; i++) this.rod(batch, points[i - 1], points[i], r, color, opts);
    for (const p of points) this.add(batch, new THREE.SphereGeometry(r * 1.06, 8, 6), color, { at: p });
    return this;
  }

  pipe(batch, points, r, color, opts = {}) { return this.add(batch, pipe(points, r, opts), color, {}); }

  /** One batch as one mesh. `dust`: { color, top, amount, up }. */
  mesh(batch, params = {}, { dust = null, shadow = true } = {}) {
    const list = this.batches[batch];
    if (!list?.length) return null;
    const g = mergeGeometries(list, false);
    if (dust) dustOver(g, dust);
    const m = mesh(g, standard({ vertexColors: true, roughness: 0.7, ...params }));
    if (!shadow) m.castShadow = false;
    return m;
  }

  /** Every named batch, in a group: { batch: [params, options] }. */
  group(spec) {
    const g = new THREE.Group();
    for (const [batch, [params, options]] of Object.entries(spec)) { const m = this.mesh(batch, params, options); if (m) g.add(m); }
    return g;
  }
}

function tintBy(g, fn, color) {
  const p = g.attributes.position, n = g.attributes.normal;
  const base = Array.isArray(color) ? color : lin(color);
  const arr = new Float32Array(p.count * 3);
  const at = V(), nor = V();
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i); if (n) nor.fromBufferAttribute(n, i);
    const c = fn(at, base, nor) || base;
    arr[i * 3] = c[0]; arr[i * 3 + 1] = c[1]; arr[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

export function dustOver(g, { color, top = 3, amount = 0.6, up = 0.22, seed = 3, floor = 0 }) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  const [r, gr, b] = lin(color);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const patch = smoothNoise3(x * 1.4 + seed, y * 1.1, z * 1.4 - seed);
    const low = (1 - sstep(y, floor, floor + top * (0.6 + patch * 0.8))) * amount;
    const settled = clamp01((n.getY(i) - 0.55) / 0.4) * up * (0.4 + patch);
    const k = clamp01(low + settled);
    c.setXYZ(i, c.getX(i) + (r - c.getX(i)) * k, c.getY(i) + (gr - c.getY(i)) * k, c.getZ(i) + (b - c.getZ(i)) * k);
  }
}

// ---------------------------------------------------------------------------
// Painted surfaces. Near-white, so the vertex colour owns the hue. Fresh per call.
// ---------------------------------------------------------------------------

function wrap(texture) { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; return texture; }

// Draws something nine times so the tile has no seam.
function tiled(ctx, w, h, draw) {
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { ctx.save(); ctx.translate(ox, oy); draw(); ctx.restore(); }
}

/** Sheet-metal: panels of slightly different shades, seams, rivets, scuffs. `cells` panels across a tile. */
export function panelTexture({ seed = 5, cells = 4, size = 512, rivets = true, contrast = 1 } = {}) {
  const rng = seededRandom(seed);
  return wrap(canvasTexture(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#f4f4f4';
    ctx.fillRect(0, 0, w, h);
    const s = w / cells;
    const done = new Set();
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      if (done.has(`${i},${j}`)) continue;
      const cw = i < cells - 1 && rng() < 0.4 && !done.has(`${i + 1},${j}`) ? 2 : 1;
      const ch = j < cells - 1 && rng() < 0.25 && cw === 1 && !done.has(`${i},${j + 1}`) ? 2 : 1;
      for (let a = 0; a < cw; a++) for (let b = 0; b < ch; b++) done.add(`${i + a},${j + b}`);
      const x = i * s, y = j * s, pw = cw * s, ph = ch * s;
      const v = Math.round(255 - rng() * 26 * contrast);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, pw, ph);
      ctx.strokeStyle = `rgba(70,70,74,${0.75 * contrast})`; ctx.lineWidth = 2.4;
      ctx.strokeRect(x, y, pw, ph);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 2.4, y + 2.4, pw - 4.8, ph - 4.8);
      if (rivets) {
        ctx.fillStyle = `rgba(96,96,100,${0.7 * contrast})`;
        const step = s / 5;
        for (let q = step / 2; q < pw; q += step) for (const yy of [y + 8, y + ph - 8]) { ctx.beginPath(); ctx.arc(x + q, yy, 1.7, 0, TAU); ctx.fill(); }
      }
      if (rng() < 0.22) { // an access hatch
        ctx.strokeStyle = `rgba(90,90,94,${0.6 * contrast})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(x + pw * 0.28, y + ph * 0.28, pw * 0.44, ph * 0.44, 8); ctx.stroke();
      }
    }
    for (let i = 0; i < 70; i++) { // scuffs
      const x = rng() * w, y = rng() * h, a = rng() * TAU, l = 6 + rng() * 26;
      ctx.strokeStyle = `rgba(120,118,112,${0.1 + rng() * 0.18})`; ctx.lineWidth = 0.8 + rng();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
  }));
}

/** Crumpled foil: overlapping facets, bright creases, a few lines of tape. */
export function foilTexture({ seed = 7, size = 512 } = {}) {
  const rng = seededRandom(seed);
  const facets = Array.from({ length: 190 }, () => {
    const x = rng() * size, y = rng() * size, r = 14 + rng() * 54, a = rng() * TAU;
    return { v: Math.round(150 + rng() * 105), pts: [0, 1, 2].map((k) => [x + Math.cos(a + (k / 3) * TAU + rng()) * r, y + Math.sin(a + (k / 3) * TAU + rng()) * r]) };
  });
  return wrap(canvasTexture(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, w, h);
    tiled(ctx, w, h, () => {
      for (const f of facets) {
        ctx.fillStyle = `rgba(${f.v},${f.v},${f.v},0.5)`;
        ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(...f.pts[0]); ctx.lineTo(...f.pts[1]); ctx.stroke();
      }
    });
  }));
}

/** Woven, padded cloth: a fine weave with long soft creases. For suits, seats and shelters. */
export function clothTexture({ seed = 9, size = 256, creases = 26 } = {}) {
  const rng = seededRandom(seed);
  return wrap(canvasTexture(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 4) { ctx.fillStyle = 'rgba(150,150,150,0.09)'; ctx.fillRect(i, 0, 1.4, h); ctx.fillRect(0, i, w, 1.4); }
    const list = Array.from({ length: creases }, () => [rng() * w, rng() * h, rng() * 0.8 - 0.4, 20 + rng() * 60, 3 + rng() * 6]);
    tiled(ctx, w, h, () => {
      for (const [x, y, a, l, t] of list) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        const g = ctx.createLinearGradient(0, -t, 0, t);
        g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.55, 'rgba(120,120,120,0.3)'); g.addColorStop(1, 'rgba(120,120,120,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, l / 2, t, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
    });
  }));
}

/** Solar cells: `nx` by `ny` of them to one 0..1 square, each with its busbars. */
export function solarTexture({ nx = 6, ny = 4, cell = 64, seed = 3, base = [38, 66, 128] } = {}) {
  const rng = seededRandom(seed);
  return wrap(canvasTexture(nx * cell, ny * cell, (ctx, w, h) => {
    ctx.fillStyle = '#c9ccd2';
    ctx.fillRect(0, 0, w, h);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = i * cell, y = j * cell, k = 0.86 + rng() * 0.3;
      const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
      g.addColorStop(0, `rgb(${base.map((v) => Math.round(Math.min(255, v * k * 1.35))).join(',')})`);
      g.addColorStop(1, `rgb(${base.map((v) => Math.round(v * k * 0.8)).join(',')})`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(x + 2, y + 2, cell - 4, cell - 4, cell * 0.12); ctx.fill();
      ctx.fillStyle = 'rgba(205,214,230,0.55)';
      for (const f of [0.33, 0.67]) ctx.fillRect(x + cell * f - 1, y + 2, 2, cell - 4);
      ctx.fillStyle = 'rgba(190,205,230,0.16)';
      for (let q = 6; q < cell; q += 6) ctx.fillRect(x + 2, y + q, cell - 4, 1);
    }
  }));
}

/**
 * The ground's own photograph in grey, for anything that has to look dug out of it. UVs in feet / 6.67.
 * One canvas for each use, shared; the textures on it are fresh. The canvas has its full size from the start
 * because a texture that has been uploaded once cannot change size, and a photo swapped in later never shows.
 */
export const GROUND_TILE = 6.67;
let ground = null;
function groundCanvases() {
  if (ground) return ground;
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 512, 512); return c; };
  ground = { color: make(), bump: make(), waiting: [], ready: false };
  if (typeof Image === 'undefined') return ground;
  const image = new Image();
  image.onload = () => {
    const x = ground.bump.getContext('2d');
    x.filter = 'grayscale(1) contrast(1.25)'; x.drawImage(image, 0, 0, 512, 512);
    const px = x.getImageData(0, 0, 512, 512), d = px.data;
    let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i];
    const mean = sum / (d.length / 4);
    for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = Math.min(255, 255 * (1 - 0.72 * (1 - d[i] / mean)));
    ground.color.getContext('2d').putImageData(px, 0, 0);
    ground.ready = true;
    for (const t of ground.waiting) t.needsUpdate = true;
    ground.waiting.length = 0;
  };
  image.src = 'textures/ground-regolith.jpg';
  return ground;
}
export function regolithMaps() {
  const g = groundCanvases();
  const tex = (canvas, data) => {
    const t = wrap(new THREE.CanvasTexture(canvas));
    t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
    if (!g.ready) g.waiting.push(t);
    return t;
  };
  return { map: tex(g.color), bumpMap: tex(g.bump, true), bumpScale: 0.45, roughness: 1 };
}

/** One canvas, many labels. `draw(ctx, w, h)`; the caller lays faces over parts of it with atlasFace. */
export function atlasFace(w, h, u0, v0, u1, v1) {
  const g = new THREE.PlaneGeometry(w, h);
  const a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, u0 + a.getX(i) * (u1 - u0), 1 - v1 + a.getY(i) * (v1 - v0));
  return g;
}

export { canvasTexture, seededRandom, mesh, standard, smoothNoise3, clamp01, sstep, alongMatrix };
