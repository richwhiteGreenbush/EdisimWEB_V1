// Shared by the park's builders: painted textures that cost their memory once, bark-shaped tubes, moulded
// stone, and a batch that merges by material.
import * as THREE from 'three';
import { mesh, standard, seededRandom } from '../../PropKit.js';
import { mergeParts, transportFrames, splineAt, extrudeOutline, roundedOutline } from '../LoftKit.js';
import { alongMatrix, outward, lathe } from '../../models/ModelKit.js';

// One picture, many textures. The canvas and its GPU upload are shared through THREE.Source, which three
// counts references to; every caller still gets a Texture of its own to dispose. Forty trees, one leaf sheet.
const sheets = new Map();
export function sharedTexture(key, width, height, draw, { data = false, wrap = true, repeat = null } = {}) {
  let master = sheets.get(key);
  if (!master) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    master = new THREE.CanvasTexture(canvas);
    master.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    master.anisotropy = 8;
    if (wrap) { master.wrapS = THREE.RepeatWrapping; master.wrapT = THREE.RepeatWrapping; }
    sheets.set(key, master);
  }
  const texture = master.clone();
  if (repeat) texture.repeat.set(repeat[0], repeat[1]);
  return texture;
}

// Tileable value noise on a canvas-sized lattice, for painting.
export function tileNoise(seed, grid) {
  const rng = seededRandom(seed);
  const lattice = Array.from({ length: grid * grid }, () => rng());
  const wrap = (i) => ((i % grid) + grid) % grid;
  return (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i, j) => lattice[wrap(y0 + j) * grid + wrap(x0 + i)];
    const a = at(0, 0) + (at(1, 0) - at(0, 0)) * sx;
    const b = at(0, 1) + (at(1, 1) - at(0, 1)) * sx;
    return a + (b - a) * sy;
  };
}

// Paints a canvas per texel from fn(u, v) -> [r, g, b] in 0..255.
export function paintTexels(ctx, w, h, fn) {
  const image = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = fn(x / w, y / h);
      const i = (y * w + x) * 4;
      image.data[i] = c[0]; image.data[i + 1] = c[1]; image.data[i + 2] = c[2]; image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

// A tube with its UVs in bark: u a whole number of tiles round, v in feet along. radius(t, angle) lets a
// trunk flare into roots. Wound outward. The end closes to a point; the start is meant to be buried.
export function limb(points, radius, { sides = 8, steps = 8, tile = 1.6, turns = null } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
  const at = Array.isArray(radius) ? (t) => Math.max(0, splineAt(radius, t)) : radius;
  const frames = transportFrames(curve, steps, new THREE.Vector3(0.13, 0.2, 1).normalize());
  const around = turns ?? Math.max(1, Math.round((Math.PI * 2 * at(0.3, 0)) / tile));
  const positions = [], uvs = [], index = [];
  let run = 0;
  for (let i = 0; i <= steps; i++) {
    const f = frames[i], t = i / steps;
    if (i) run += f.point.distanceTo(frames[i - 1].point);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const r = at(t, a);
      const c = Math.cos(a) * r, s = Math.sin(a) * r;
      positions.push(f.point.x + f.binormal.x * c + f.normal.x * s, f.point.y + f.binormal.y * c + f.normal.y * s, f.point.z + f.binormal.z * c + f.normal.z * s);
      uvs.push((j / sides) * around, run / tile);
    }
  }
  const ring = sides + 1;
  for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) {
    const a = i * ring + j, b = a + 1, c = a + ring + 1, d = a + ring;
    index.push(a, c, b, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  // The seam's two copies share one normal, or a crease runs up the trunk.
  const n = g.attributes.normal;
  for (let i = 0; i <= steps; i++) {
    const a = i * ring, b = a + sides;
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// Collects parts by material name and merges each into one mesh.
export class Batch {
  constructor() { this.lists = new Map(); }
  add(name, geometry, color = 0xffffff, position = null, rotation = null, extra = null) {
    if (!this.lists.has(name)) this.lists.set(name, []);
    this.lists.get(name).push({ geometry, color, ...(position ? { position } : {}), ...(rotation ? { rotation } : {}), ...(extra || {}) });
    return this;
  }
  meshes(materials) {
    const out = [];
    for (const [name, parts] of this.lists) {
      if (!materials[name]) throw new Error(`No material for "${name}"`);
      const m = mesh(mergeParts(parts), standard({ vertexColors: true, ...materials[name] }));
      m.name = name;
      out.push(m);
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Near-white surfaces, tinted by vertex colour. One tile is one foot of wood, two of stone.
// ---------------------------------------------------------------------------

const grainAt = () => {
  const a = tileNoise(41, 32), b = tileNoise(42, 64), c = tileNoise(43, 8);
  return (u, v) => {
    const rings = Math.sin((u + (c(u * 8, v * 2) - 0.5) * 0.22) * Math.PI * 2 * 7);
    return 0.62 + rings * 0.12 + (a(u * 32, v * 2) - 0.5) * 0.42 + (b(u * 64, v * 4) - 0.5) * 0.3;
  };
};
/** Sawn wood with its grain along v. */
export const woodMaps = (repeat = [1, 0.35]) => ({
  map: sharedTexture('park-wood', 256, 256, (ctx, w, h) => { const f = grainAt(); paintTexels(ctx, w, h, (u, v) => { const k = 168 + f(u, v) * 82; return [k, k * 0.985, k * 0.96]; }); }, { repeat }),
  bumpMap: sharedTexture('park-wood-bump', 256, 256, (ctx, w, h) => { const f = grainAt(); paintTexels(ctx, w, h, (u, v) => { const k = f(u, v) * 230; return [k, k, k]; }); }, { data: true, repeat }),
  bumpScale: 0.7,
});

const stoneAt = () => {
  const a = tileNoise(51, 8), b = tileNoise(52, 32), c = tileNoise(53, 128);
  return (u, v) => a(u * 8, v * 8) * 0.4 + b(u * 32, v * 32) * 0.35 + c(u * 128, v * 128) * 0.25;
};
/** Dressed granite: fine speckle over a soft blotch. */
export const stoneMaps = (repeat = [0.5, 0.5]) => ({
  map: sharedTexture('park-stone', 256, 256, (ctx, w, h) => { const f = stoneAt(); paintTexels(ctx, w, h, (u, v) => { const k = 178 + f(u, v) * 84; return [k, k * 0.99, k * 0.965]; }); }, { repeat }),
  bumpMap: sharedTexture('park-stone-bump', 256, 256, (ctx, w, h) => { const f = stoneAt(); paintTexels(ctx, w, h, (u, v) => { const k = f(u, v) * 255; return [k, k, k]; }); }, { data: true, repeat }),
  bumpScale: 0.9,
});

// Squared rubble in mortar, for walls: courses of different heights, every stone its own shade. One tile is 8ft.
function rubblePlan() {
  const rng = seededRandom(97);
  const rows = [0.17, 0.13, 0.2, 0.12, 0.16, 0.22];
  const stones = [];
  let y = 0;
  for (const h of rows) {
    const n = 4 + Math.floor(rng() * 3), start = rng();
    const cuts = Array.from({ length: n }, (_, i) => (i + (rng() - 0.5) * 0.45) / n);
    for (let i = 0; i < n; i++) {
      const x0 = cuts[i] + start, x1 = (i === n - 1 ? cuts[0] + 1 : cuts[i + 1]) + start;
      const w = x1 - x0;
      if (h > 0.18 && rng() < 0.5) {
        stones.push([x0, y, w, h * 0.45, rng(), rng()], [x0, y + h * 0.45, w, h * 0.55, rng(), rng()]);
      } else stones.push([x0, y, w, h, rng(), rng()]);
    }
    y += h;
  }
  return stones;
}
function rubble(ctx, size, bump) {
  const rng = seededRandom(98);
  ctx.fillStyle = bump ? '#303030' : '#b3aa9b';
  ctx.fillRect(0, 0, size, size);
  for (const [x, y, w, h, tone, warm] of rubblePlan()) for (const wrap of [-1, 0]) {
    const px = (x + wrap) * size, py = y * size, pw = w * size, ph = h * size, gap = size * 0.007;
    ctx.beginPath();
    const pts = [[px + gap, py + gap], [px + pw - gap, py + gap], [px + pw - gap, py + ph - gap], [px + gap, py + ph - gap]];
    const r = size * 0.014;
    ctx.moveTo(pts[0][0] + r, pts[0][1]);
    for (let i = 0; i < 4; i++) ctx.arcTo(...pts[(i + 1) % 4], ...pts[(i + 2) % 4], r);
    ctx.closePath();
    const k = 172 + tone * 78;
    ctx.fillStyle = bump ? `rgb(${150 + tone * 60},${150 + tone * 60},${150 + tone * 60})` : `rgb(${k},${k * (0.975 - warm * 0.045)},${k * (0.93 - warm * 0.1)})`;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 26; i++) {
      const v = rng();
      ctx.fillStyle = v < 0.5 ? `rgba(40,34,28,${0.05 + v * 0.16})` : `rgba(255,250,238,${(v - 0.5) * 0.3})`;
      ctx.beginPath(); ctx.ellipse(px + rng() * pw, py + rng() * ph, size * (0.004 + rng() * 0.02), size * (0.003 + rng() * 0.012), rng() * 3, 0, 7); ctx.fill();
    }
    if (!bump) {
      ctx.fillStyle = 'rgba(30,24,18,.16)'; ctx.fillRect(px, py + ph - gap * 2.4, pw, gap * 1.6);
      ctx.fillStyle = 'rgba(255,252,240,.24)'; ctx.fillRect(px, py + gap, pw, gap);
    }
    ctx.restore();
  }
}
export const rubbleMaps = (repeat = [0.125, 0.125]) => ({
  map: sharedTexture('park-rubble', 1024, 1024, (ctx, w) => rubble(ctx, w, false), { repeat }),
  bumpMap: sharedTexture('park-rubble-bump', 1024, 1024, (ctx, w) => rubble(ctx, w, true), { data: true, repeat }),
  bumpScale: 2.2,
});

// Roof shingles, butts down: v runs up the slope. One tile is 6ft, eight courses.
export const shingleMaps = (repeat = [1 / 6, 1 / 6]) => {
  const paint = (bump) => (ctx, w, h) => {
    const rng = seededRandom(77);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      let x = -rng() * 40;
      const widths = [];
      while (x < w) { const sw = 26 + rng() * 34; widths.push([x, sw, rng()]); x += sw; }
      for (const [sx, sw, t] of widths) for (const off of [0, w]) {
        const g = ctx.createLinearGradient(0, y, 0, y + rh);
        const k = bump ? 90 + t * 40 : 168 + t * 66;
        g.addColorStop(0, `rgb(${k * 0.62},${k * 0.61},${k * 0.58})`); g.addColorStop(0.28, `rgb(${k * 0.92},${k * 0.91},${k * 0.88})`); g.addColorStop(1, `rgb(${k},${k * 0.985},${k * 0.95})`);
        ctx.fillStyle = g;
        ctx.fillRect(sx - off, y, sw - 1.5, rh);
      }
      ctx.fillStyle = bump ? '#000' : 'rgba(24,18,12,.62)';
      ctx.fillRect(0, y, w, 3);
      for (const [sx] of widths) { ctx.fillStyle = 'rgba(24,18,12,.5)'; ctx.fillRect(sx - 1.5, y, 1.8, rh); }
    }
  };
  return {
    map: sharedTexture('park-shingle', 512, 512, paint(false), { repeat }),
    bumpMap: sharedTexture('park-shingle-bump', 512, 512, paint(true), { data: true, repeat }),
    bumpScale: 1.6,
  };
};

// ---------------------------------------------------------------------------
// Small solids
// ---------------------------------------------------------------------------

/** A sawn board with softened edges: len along `axis`, its grain following. */
export function board(len, wide, thick, axis = 'x', round = 0.03) {
  const g = extrudeOutline(roundedOutline(wide / 2, thick / 2, round, 1), len);
  if (axis === 'x') g.rotateY(Math.PI / 2);
  if (axis === 'y') g.rotateX(-Math.PI / 2);
  return g;
}

/** A timber between two points, `wide` across and `thick` up. */
export function timber(a, b, wide, thick, { up = [0, 1, 0], round = 0.03, over = 0 } = {}) {
  const { m, len } = alongMatrix(a, b, up);
  const g = extrudeOutline(roundedOutline(wide / 2, thick / 2, round, 1), len + over * 2);
  g.translate(0, 0, len / 2);
  g.applyMatrix4(m);
  return g;
}

/** A block with its base at y = 0 and a chamfered top edge, for piers, plinths and caps. */
export function dressed(w, h, d, { chamfer = 0.08, bevel = 0.05 } = {}) {
  const ring = (hw, hd) => { const c = Math.min(chamfer, hw * 0.5, hd * 0.5); return [[hw - c, -hd], [hw, -hd + c], [hw, hd - c], [hw - c, hd], [-hw + c, hd], [-hw, hd - c], [-hw, -hd + c], [-hw + c, -hd]]; };
  const rows = [[0, ring(w / 2, d / 2)], [h - bevel, ring(w / 2, d / 2)], [h, ring(w / 2 - bevel, d / 2 - bevel)]];
  const p = [], uv = [], idx = [];
  const quad = (a, b, c, e, ua, ub, va, vb) => {
    const k = p.length / 3;
    p.push(...a, ...b, ...c, ...e); uv.push(ua, va, ub, va, ub, vb, ua, vb); idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
  };
  for (let r = 0; r < 2; r++) {
    let run = 0;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const A = rows[r][1][i], B = rows[r][1][j], C = rows[r + 1][1][j], D = rows[r + 1][1][i];
      const step = Math.hypot(B[0] - A[0], B[1] - A[1]);
      quad([A[0], rows[r][0], A[1]], [B[0], rows[r][0], B[1]], [C[0], rows[r + 1][0], C[1]], [D[0], rows[r + 1][0], D[1]], run, run + step, rows[r][0], rows[r + 1][0]);
      run += step;
    }
  }
  const top = rows[2][1], k = p.length / 3;
  p.push(0, h, 0); uv.push(0, 0);
  for (const [x, z] of top) { p.push(x, h, z); uv.push(x, z); }
  for (let i = 0; i < 8; i++) idx.push(k, k + 1 + ((i + 1) % 8), k + 1 + i);
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return outward(g);
}

// Quads and strips with the way they face GIVEN, never assumed, and UVs in feet.
export class Faces {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }

  // pts: 4 corners going round. normals: one [x,y,z] for all, or four. uvs: four [u, v].
  quad(pts, normals, uvs) {
    const many = Array.isArray(normals[0]);
    const n0 = many ? normals[0] : normals;
    const [a, b, , d] = pts;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const ok = c[0] * n0[0] + c[1] * n0[1] + c[2] * n0[2] >= 0;
    const k = this.p.length / 3;
    pts.forEach((q, i) => { this.p.push(...q); this.n.push(...(many ? normals[i] : normals)); this.uv.push(...uvs[i]); });
    this.i.push(...(ok ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]));
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    return g;
  }
}

/**
 * A wall along x with round-headed openings, pierced right through, `thick` deep about z = 0.
 * top(x) is its upper edge. openings: [{ x, r, spring }] (r half the width). base may be below ground.
 */
export function archedWall({ from, to, top, openings = [], thick = 2, base = -1.5, step = 1.2, arc = 12, back = true }) {
  const f = new Faces();
  const xs = new Set([from, to]);
  for (const o of openings) for (let i = 0; i <= arc; i++) xs.add(+(o.x - Math.cos((i / arc) * Math.PI) * o.r).toFixed(5));
  for (let x = from; x < to; x += step) if (!openings.some((o) => Math.abs(x - o.x) < o.r + step * 0.4)) xs.add(+x.toFixed(5));
  const list = [...xs].sort((a, b) => a - b);
  const lower = (x, mid) => { const o = openings.find((q) => Math.abs(mid - q.x) < q.r); return o ? o.spring + Math.sqrt(Math.max(0, o.r * o.r - (x - o.x) ** 2)) : base; };
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1], m = (a + b) / 2;
    const ya = lower(a, m), yb = lower(b, m), ta = top(a), tb = top(b);
    for (const s of back ? [-1, 1] : [1]) f.quad([[a, ya, s * thick / 2], [b, yb, s * thick / 2], [b, tb, s * thick / 2], [a, ta, s * thick / 2]], [0, 0, s], [[a, ya], [b, yb], [b, tb], [a, ta]]);
    f.quad([[a, ta, -thick / 2], [b, tb, -thick / 2], [b, tb, thick / 2], [a, ta, thick / 2]], [0, 1, 0], [[a, 0], [b, 0], [b, thick], [a, thick]]);
  }
  for (const [x, s] of [[from, -1], [to, 1]]) f.quad([[x, base, -thick / 2], [x, base, thick / 2], [x, top(x), thick / 2], [x, top(x), -thick / 2]], [s, 0, 0], [[0, base], [thick, base], [thick, top(x)], [0, top(x)]]);
  for (const o of openings) {
    for (const s of [-1, 1]) f.quad([[o.x + s * o.r, base, -thick / 2], [o.x + s * o.r, base, thick / 2], [o.x + s * o.r, o.spring, thick / 2], [o.x + s * o.r, o.spring, -thick / 2]], [-s, 0, 0], [[0, base], [thick, base], [thick, o.spring], [0, o.spring]]);
    for (let i = 0; i < arc; i++) {
      const p = (k) => { const a = (k / arc) * Math.PI; return { x: o.x - Math.cos(a) * o.r, y: o.spring + Math.sin(a) * o.r, n: [Math.cos(a), -Math.sin(a), 0], u: o.spring + a * o.r }; };
      const A = p(i), B = p(i + 1);
      f.quad([[A.x, A.y, -thick / 2], [A.x, A.y, thick / 2], [B.x, B.y, thick / 2], [B.x, B.y, -thick / 2]], [A.n, A.n, B.n, B.n], [[0, A.u], [thick, A.u], [thick, B.u], [0, B.u]]);
    }
  }
  return f.geometry();
}

/** The ring of cut stones round an arch: `count` voussoirs with a taller keystone, standing proud of the wall. */
export function voussoirs({ x = 0, r, spring, depth, thick, count = 15, key = 1.28, gap = 0.012, jambs = 0 }) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * Math.PI + gap, a1 = ((i + 1) / count) * Math.PI - gap;
    const mid = i === (count - 1) / 2, R = r + depth * (mid ? key : i % 2 ? 1 : 0.9), r0 = r - (mid ? 0.12 : 0.05);
    const pts = [];
    for (let k = 0; k <= 2; k++) { const a = a0 + ((a1 - a0) * k) / 2; pts.push([x - Math.cos(a) * R, spring + Math.sin(a) * R]); }
    for (let k = 2; k >= 0; k--) { const a = a0 + ((a1 - a0) * k) / 2; pts.push([x - Math.cos(a) * r0, spring + Math.sin(a) * r0]); }
    out.push(outward(extrudeOutline(pts, thick * (mid ? 1.06 : 1))));
  }
  for (const s of [-1, 1]) for (let j = 0; j < jambs; j++) {
    const h = (spring + 0.4) / jambs, w = depth * (j % 2 ? 1.25 : 0.85);
    const g = dressed(w, h - 0.03, thick, { chamfer: 0.04, bevel: 0.03 });
    g.translate(x + s * (r + w / 2 - 0.05), -0.4 + j * h, 0);
    out.push(g);
  }
  return out;
}

/** ModelKit's lathe with its UVs in feet, so stone on a bowl is the same stone as on a wall. */
export function turned(profile, segments = 28) {
  const g = lathe(profile, segments);
  const uv = g.attributes.uv, p = g.attributes.position;
  let far = 0, run = 0;
  for (const [r] of profile) far = Math.max(far, r);
  for (let i = 1; i < profile.length; i++) run += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]);
  const round = Math.max(1, Math.round((far * Math.PI * 2) / 2)) * 2;
  for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) * round, uv.getY(i) * run);
  return g;
}

/**
 * Ground heights a layout hands to something wide and flat, so it lies on the hill instead of over it:
 * { size, n, h } is an n x n grid, `size` feet across, centred on the prop, in feet from its origin.
 */
export function drapeOf(drape) {
  if (!drape?.h?.length) return () => 0;
  const { size, n, h } = drape;
  return (x, z) => {
    const u = Math.min(n - 1.0001, Math.max(0, ((x + size / 2) / size) * (n - 1))), v = Math.min(n - 1.0001, Math.max(0, ((z + size / 2) / size) * (n - 1)));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, at = (p, q) => h[q * n + p];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}

/** Projects UVs from whichever side each triangle faces, for rock that has no natural unwrapping. */
export function boxUV(geometry, tile) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c);
    const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z);
    for (let k = 0; k < 3; k++) { a.fromBufferAttribute(p, i + k); const [u, v] = y >= x && y >= z ? [a.x, a.z] : x >= z ? [a.z, a.y] : [a.x, a.y]; uv[(i + k) * 2] = u / tile; uv[(i + k) * 2 + 1] = v / tile; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
