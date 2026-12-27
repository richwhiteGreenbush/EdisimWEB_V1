import * as THREE from 'three';
import { canvasTexture, mesh, standard } from '../../PropKit.js';

// What everything under the sea is built with: small maths, one shared coral atlas, `Shell` (a mesh
// written straight into arrays, so a garden of thirty corals is one draw call and builds in a few
// milliseconds) and `Swarm` (many animals in one mesh, each rewritten from its own path every frame).

export const TAU = Math.PI * 2;
export const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const sstep = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Water takes the red out of everything, so a colour that is honest on land arrives as mud. These are
// the colours of a reef under a diver's lamp, which is how anybody has ever seen one.
export const REEF = {
  rock: 0x9a8b73, rockDark: 0x6d6151, rockPink: 0xb8808c, rockPurple: 0x8a76a0, algae: 0x8c9a52,
  orange: 0xf07a1e, amber: 0xe6a52c, gold: 0xd9c04a, cream: 0xe8d9b4, pink: 0xf08aa8, rose: 0xe2527a,
  magenta: 0xc8389a, lilac: 0xa98be0, violet: 0x7a4fd0, blue: 0x3f7fe0, skyBlue: 0x63c4ec, teal: 0x2fb4a0,
  green: 0x6fae3e, lime: 0xa8cc48, red: 0xd8341f, white: 0xf2ecdc,
};

const J = new THREE.Color();
/** A linear [r,g,b] near `hex`, moved in hue, saturation and lightness by up to the three amounts. */
export function jitter(rng, hex, h = 0.025, s = 0.08, l = 0.05) {
  J.set(hex).offsetHSL((rng() - 0.5) * 2 * h, (rng() - 0.5) * 2 * s, (rng() - 0.5) * 2 * l);
  return [J.r, J.g, J.b];
}

// Value noise in 3D, -1 to 1, hashed on integers: no sine, no tables, no per-call allocation.
function hash3(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}
export function noise(x, y, z) {
  const xi = Math.floor(x); const yi = Math.floor(y); const zi = Math.floor(z);
  let u = x - xi; let v = y - yi; let w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = mix(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u);
  const b = mix(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u);
  const c = mix(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u);
  const d = mix(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u);
  return mix(mix(a, b, v), mix(c, d, v), w);
}
export const fbm = (x, y, z) => noise(x, y, z) * 0.62 + noise(x * 2.1 + 7, y * 2.1, z * 2.1 - 3) * 0.28 + noise(x * 4.3, y * 4.3 + 5, z * 4.3) * 0.12;

// ---------------------------------------------------------------------------
// Textures
// ---------------------------------------------------------------------------

const bases = new Map();
/**
 * A texture painted once and handed out as clones. A clone is a Texture of its own, so a removed prop
 * can dispose it, but they all share one Source and so one upload: three counts the uses.
 */
export function sharedTexture(key, w, h, paint, { wrap = true, data = false } = {}) {
  let base = bases.get(key);
  if (!base) {
    base = canvasTexture(w, h, paint);
    if (wrap) base.wrapS = base.wrapT = THREE.RepeatWrapping;
    if (data) base.colorSpace = THREE.NoColorSpace;
    bases.set(key, base);
  }
  return base.clone();
}

/** Every pixel from fn(x, y, out) with out = [r, g, b, a] in 0..255. */
export function pixels(ctx, w, h, fn) {
  const image = ctx.createImageData(w, h);
  const d = image.data;
  const out = [0, 0, 0, 255];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out[3] = 255;
      fn(x, y, out);
      const i = (y * w + x) * 4;
      d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = out[3];
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** Tileable value noise, 0 to 1: the lattice wraps every `px` by `py` cells. */
export function tileNoise(seed) {
  return (x, y, px, py) => {
    const xi = Math.floor(x); const yi = Math.floor(y);
    let u = x - xi; let v = y - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const x0 = ((xi % px) + px) % px; const y0 = ((yi % py) + py) % py;
    const x1 = (x0 + 1) % px; const y1 = (y0 + 1) % py;
    const a = mix(hash3(x0, y0, seed), hash3(x1, y0, seed), u);
    const b = mix(hash3(x0, y1, seed), hash3(x1, y1, seed), u);
    return mix(a, b, v) * 0.5 + 0.5;
  };
}

/** Tileable cells: { d1, d2 } to the nearest two jittered centres, in cells, and the nearest one's id. */
const CELL = { d1: 0, d2: 0, id: 0, dx: 0, dy: 0 };
export function cells(x, y, px, py, seed, loose = 0.75) {
  const xi = Math.floor(x); const yi = Math.floor(y);
  let d1 = 9; let d2 = 9; let id = 0; let bx = 0; let by = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i; const cy = yi + j;
      const wx = ((cx % px) + px) % px; const wy = ((cy % py) + py) % py;
      const ox = cx + 0.5 + hash3(wx, wy, seed) * 0.5 * loose - x;
      const oy = cy + 0.5 + hash3(wx, wy, seed + 9) * 0.5 * loose - y;
      const d = Math.hypot(ox, oy);
      if (d < d1) { d2 = d1; d1 = d; id = hash3(wx, wy, seed + 21); bx = ox; by = oy; } else if (d < d2) d2 = d;
    }
  }
  CELL.d1 = d1; CELL.d2 = d2; CELL.id = id; CELL.dx = bx; CELL.dy = by;
  return CELL;
}

// THE CORAL ATLAS: eight near-white columns, each a tile that repeats round (inside its column) and
// up (the texture itself wraps in v). It carries what a vertex cannot, which is every polyp; the hue
// is the vertex colour it multiplies. `net` is cut out by alpha, for sea fans.
export const TILE = { branch: 0, wart: 1, star: 2, velvet: 3, net: 4, sponge: 5, crust: 6, plain: 7 };
const COLUMNS = 8;
export const atlasU = (tile, f) => (tile + 0.05 + 0.9 * f) / COLUMNS;

export function coralAtlas() {
  return sharedTexture('sea-coral-atlas', 1024, 256, (ctx, w, h) => {
    const C = w / COLUMNS;
    const n1 = tileNoise(3); const n2 = tileNoise(11);
    pixels(ctx, w, h, (px, py, out) => {
      const tile = Math.floor(px / C);
      // u in 0..1 round the column, v in 0..2 up it: every tile is one unit square, twice.
      const u = ((px % C) / C - 0.05) / 0.9; const v = (py / h) * 2;
      let k = 1; let warm = 0;
      if (tile === TILE.branch) { // Acropora: rows of little cups, each a raised rim round a pore
        const c = cells(u * 8, v * 8, 8, 16, 5, 0.6);
        const rim = Math.exp(-(((c.d1 - 0.3) / 0.13) ** 2));
        const pore = 1 - sstep(c.d1, 0.08, 0.2);
        k = 0.82 + rim * 0.2 - pore * 0.36;
      } else if (tile === TILE.wart) { // Pocillopora: crowded little bumps, each with its own polyps
        const c = cells(u * 7, v * 7, 7, 14, 29, 0.7);
        k = 0.72 + 0.32 * (1 - sstep(c.d1, 0.06, 0.55)) + (n2(u * 22, v * 22, 22, 44) - 0.5) * 0.16;
      } else if (tile === TILE.star) { // packed round polyps, a dark mouth in each and fine septa round it
        const c = cells(u * 6, v * 6, 6, 12, 7, 0.55);
        const wall = 1 - sstep(c.d2 - c.d1, 0.03, 0.2);
        const mouth = 1 - sstep(c.d1, 0.1, 0.22);
        const septa = Math.cos(Math.atan2(c.dy, c.dx) * 12) * 0.05 * sstep(c.d1, 0.14, 0.3);
        k = 0.86 + septa + wall * 0.14 - mouth * 0.34;
      } else if (tile === TILE.velvet) { // open polyps on a soft coral: pale eight-armed stars on dark flesh
        const c = cells(u * 9, v * 9, 9, 18, 13, 0.8);
        const arm = 0.24 + 0.14 * Math.cos(Math.atan2(c.dy, c.dx) * 8 + c.id * 6);
        k = 0.74 + 0.3 * (1 - sstep(c.d1, arm, arm + 0.16)) - 0.16 * (1 - sstep(c.d1, 0.02, 0.09));
      } else if (tile === TILE.net) { // a gorgonian's mesh
        const c = cells(u * 7, v * 9, 7, 18, 17, 0.85);
        const line = c.d2 - c.d1;
        k = 0.84 + 0.18 * (1 - sstep(line, 0, 0.3));
        out[3] = line < 0.36 ? 255 : 9; // 9, not 0: a clear pixel forgets its colour, and the mips go black
      } else if (tile === TILE.sponge) { // ropy ridges running up, pitted between
        const rope = Math.sin(u * TAU * 6 + (n1(u * 4, v * 3, 4, 6) - 0.5) * 7);
        const c = cells(u * 10, v * 10, 10, 20, 19, 0.9);
        k = 0.88 + rope * 0.1 - (1 - sstep(c.d1, 0.12, 0.3)) * 0.34;
      } else if (tile === TILE.crust) { // coralline crust: lobed plates and fine warts
        const c = cells(u * 4, v * 4, 4, 8, 23, 0.9);
        const edge = sstep(c.d2 - c.d1, 0.02, 0.14);
        k = 0.7 + 0.24 * edge + (n2(u * 16, v * 16, 16, 32) - 0.5) * 0.2;
        warm = 0.03;
      } else k = 0.95 + (n2(u * 12, v * 12, 12, 24) - 0.5) * 0.08;
      const g = 255 * clamp01(k);
      out[0] = g; out[1] = g * (1 - warm); out[2] = g * (1 - warm * 0.5);
    });
  });
}
/** The material every coral shares: one atlas, colour by vertex, fans cut out by alpha. */
export function coralMaterial(params = {}) {
  const map = coralAtlas();
  return standard({ vertexColors: true, map, bumpMap: map, bumpScale: 1.6, roughness: 0.72, metalness: 0, alphaTest: 0.4, ...params });
}

// ---------------------------------------------------------------------------
// Shell: a mesh written as it is grown
// ---------------------------------------------------------------------------

const WHITE = [1, 1, 1];
const v3 = () => new THREE.Vector3();
const TMP = { a: v3(), b: v3(), c: v3(), m: new THREE.Matrix4() };

export class Shell {
  /** `bend(x, y, z)` moves every point as it is laid down: how a built animal is put in a pose. */
  constructor(bend = null) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.bend = bend; }

  get count() { return this.p.length / 3; }

  get triangles() { return this.i.length / 3; }

  vertex(x, y, z, nx, ny, nz, u, v, c) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c[0], c[1], c[2]);
    return this.count - 1;
  }

  /**
   * A smooth sheet of (rows + 1) x (cols + 1) points; `wrap` closes it round the columns.
   *   at(r, c)    [x, y, z], r and c as whole numbers
   *   color(r, c, x, y, z, nx, ny, nz)   linear [r, g, b]
   *   tile        the atlas column, with `reps` turns of it round the sheet and `vAt(r, c)` up it
   *   uv(r, c)    or say it yourself, or `project(x, y, z)` from where the point is before it is bent
   * Wound so that (column step) x (row step) points outward; `flip` turns it over, `both` does each side,
   * and flip: 'auto' measures a closed solid and turns it the right way out.
   */
  grid(rows, cols, at, { wrap = false, color = null, tile = TILE.plain, reps = 1, vAt = null, uv = null, project = null, flip = false, both = false, matrix = null } = {}) {
    const N = wrap ? cols : cols + 1;
    const P = new Float64Array((rows + 1) * N * 3);
    const before = project ? new Float64Array(P.length) : null;
    const V = TMP.a;
    for (let r = 0, o = 0; r <= rows; r++) {
      for (let c = 0; c < N; c++, o += 3) {
        const q = at(r, c);
        V.set(q[0], q[1], q[2]);
        if (matrix) V.applyMatrix4(matrix);
        if (before) { before[o] = V.x; before[o + 1] = V.y; before[o + 2] = V.z; }
        if (this.bend) { const b = this.bend(V.x, V.y, V.z); V.set(b[0], b[1], b[2]); }
        P[o] = V.x; P[o + 1] = V.y; P[o + 2] = V.z;
      }
    }
    let sign = flip === true ? -1 : 1;
    if (matrix && matrix.determinant() < 0) sign = -sign;
    if (flip === 'auto') sign = volumeSign(P, rows, N, wrap);
    const Q = (r, c) => ((r < 0 ? 0 : r > rows ? rows : r) * N + (wrap ? (c + N) % N : c < 0 ? 0 : c > cols ? cols : c)) * 3;
    const nor = new Float64Array(P.length);
    for (let r = 0, o = 0; r <= rows; r++) {
      for (let c = 0; c < N; c++, o += 3) {
        const a = Q(r, c + 1); const b = Q(r, c - 1); const d = Q(r + 1, c); const e = Q(r - 1, c);
        const cx = P[a] - P[b]; const cy = P[a + 1] - P[b + 1]; const cz = P[a + 2] - P[b + 2];
        const rx = P[d] - P[e]; const ry = P[d + 1] - P[e + 1]; const rz = P[d + 2] - P[e + 2];
        const x = (cy * rz - cz * ry) * sign; const y = (cz * rx - cx * rz) * sign; const z = (cx * ry - cy * rx) * sign;
        const l = Math.hypot(x, y, z);
        if (l > 1e-9) { nor[o] = x / l; nor[o + 1] = y / l; nor[o + 2] = z / l; }
      }
    }
    // A row that has closed to a point has no normal of its own: it takes its neighbours'.
    const shut = [false, false];
    for (const [r, from] of [[0, 1], [rows, rows - 1]]) {
      let x = 0; let y = 0; let z = 0; let bare = false;
      for (let c = 0; c < N; c++) {
        const o = Q(r, c); const q = Q(from, c);
        if (!nor[o] && !nor[o + 1] && !nor[o + 2]) bare = true;
        x += nor[q]; y += nor[q + 1]; z += nor[q + 2];
      }
      if (!bare) continue;
      shut[r ? 1 : 0] = true;
      const l = Math.hypot(x, y, z) || 1;
      for (let c = 0; c < N; c++) { const o = Q(r, c); nor[o] = x / l; nor[o + 1] = y / l; nor[o + 2] = z / l; }
    }
    // Round a wrapped sheet the column of the atlas is walked `reps` times, and the vertices double where
    // one walk ends and the next begins.
    const line = [];
    if (wrap) {
      const per = cols / reps;
      for (let k = 0; k < reps; k++) for (let i = 0; i <= per; i++) line.push([(k * per + i) % cols, i / per]);
    } else for (let c = 0; c <= cols; c++) line.push([c, c / cols]);
    const breaks = (i) => wrap && (i + 1) % (cols / reps + 1) === 0;
    for (const side of both ? [1, -1] : [1]) {
      const base = this.count;
      for (let r = 0; r <= rows; r++) {
        for (const [c, f] of line) {
          const o = Q(r, c);
          const nx = nor[o] * side; const ny = nor[o + 1] * side; const nz = nor[o + 2] * side;
          const k = color ? color(r, c, P[o], P[o + 1], P[o + 2], nx, ny, nz) : WHITE;
          const t = uv ? uv(r, c, f) : project ? project(before[o], before[o + 1], before[o + 2]) : null;
          this.vertex(P[o], P[o + 1], P[o + 2], nx, ny, nz, t ? t[0] : atlasU(tile, f), t ? t[1] : vAt ? vAt(r, c) : r / rows, k);
        }
      }
      const W = line.length;
      const turn = sign * side < 0;
      for (let r = 0; r < rows; r++) {
        for (let i = 0; i < W - 1; i++) {
          if (breaks(i)) continue;
          const a = base + r * W + i; const b = a + 1; const d = a + W; const e = d + 1;
          if (r || !shut[0]) this.i.push(a, turn ? e : b, turn ? b : e);
          if (r < rows - 1 || !shut[1]) this.i.push(a, turn ? d : e, turn ? e : d);
        }
      }
    }
    return this;
  }

  /**
   * A closed tube along points you have already sampled. `radii` one per point (or a number), `tip`
   * rounds the far end (0 closes it flat, and a radius of 0 needs neither), `root` the near one.
   */
  tube(points, radii, { sides = 6, color = null, tile = TILE.branch, perTile = 1.2, tip = 0.8, root = false, squash = 1, up = null, matrix = null } = {}) {
    const n = points.length;
    const R = (i) => (typeof radii === 'number' ? radii : radii[i]);
    const { frames, run } = transport(points, up);
    const rings = [];
    const push = (i, off, k) => rings.push([i, off, k]);
    if (root) { push(0, -tip * R(0), 0); push(0, -tip * 0.55 * R(0), 0.72); }
    for (let i = 0; i < n; i++) push(i, 0, 1);
    if (R(n - 1) > 1e-4) { if (tip) push(n - 1, tip * 0.55 * R(n - 1), 0.72); push(n - 1, tip * R(n - 1), 0); }
    const cs = ring(sides);
    this.grid(rings.length - 1, sides, (r, c) => {
      const [i, off, k] = rings[r]; const f = frames[i]; const rad = R(i) * k;
      const a = cs[c * 2] * rad; const b = cs[c * 2 + 1] * rad * squash; const q = points[i];
      return [q[0] + f[0] * off + f[3] * a + f[6] * b, q[1] + f[1] * off + f[4] * a + f[7] * b, q[2] + f[2] * off + f[5] * a + f[8] * b];
    }, {
      wrap: true, tile, matrix,
      vAt: (r) => (run[rings[r][0]] + rings[r][1]) / perTile / 2,
      color: color && ((r, c, x, y, z, nx, ny, nz) => color(rings[r][0] / (n - 1), c / sides, x, y, z, nx, ny, nz)),
    });
    return this;
  }

  /** A solid of revolution, [radius, height] from the top down (or any order that keeps the solid on the inside), wobbled by `radial`. */
  lathe(profile, segments, { radial = null, color = null, tile = TILE.plain, reps = 1, perTile = 1.2, matrix = null } = {}) {
    segments = Math.ceil(segments / reps) * reps;
    const run = [0];
    for (let i = 1; i < profile.length; i++) run.push(run[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
    const cs = ring(segments);
    return this.grid(profile.length - 1, segments, (r, c) => {
      const [rad, y] = profile[r]; const k = radial ? radial((c / segments) * TAU, r / (profile.length - 1), rad, y) : 1;
      return [cs[c * 2] * rad * k, y, cs[c * 2 + 1] * rad * k];
    }, { wrap: true, tile, reps, matrix, color, vAt: (r) => run[r] / perTile / 2 });
  }

  /** A low ball, for a puff, a knob or an eye. */
  ball(x, y, z, rx, ry = rx, rz = rx, { color = null, tile = TILE.plain, segments = 7, rows = 4, matrix = null } = {}) {
    const cs = ring(segments);
    return this.grid(rows, segments, (r, c) => {
      const p = (r / rows) * Math.PI; const s = Math.sin(p);
      return [x + cs[c * 2] * s * rx, y + Math.cos(p) * ry, z + cs[c * 2 + 1] * s * rz];
    }, { wrap: true, tile, matrix, color, vAt: (r) => r / rows / 2 });
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }

  mesh(material) { return mesh(this.geometry(), material || coralMaterial()); }
}

function volumeSign(P, rows, N, wrap) {
  let v = 0;
  const tri = (a, b, c) => { v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) + P[a + 1] * (P[b + 2] * P[c] - P[b] * P[c + 2]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); };
  for (let r = 0; r < rows; r++) for (let c = 0; c < (wrap ? N : N - 1); c++) {
    const a = (r * N + c) * 3; const b = (r * N + ((c + 1) % N)) * 3; tri(a, b, b + N * 3); tri(a, b + N * 3, a + N * 3);
  }
  return v < 0 ? -1 : 1;
}

const rings = new Map();
function ring(n) {
  let r = rings.get(n);
  if (!r) { r = new Float64Array(n * 2); for (let i = 0; i < n; i++) { r[i * 2] = Math.cos((i / n) * TAU); r[i * 2 + 1] = Math.sin((i / n) * TAU); } rings.set(n, r); }
  return r;
}

/** Parallel-transported frames along a polyline: [T, N, B] flattened, and the length run at each point. */
export function transport(points, up = null) {
  const n = points.length;
  const frames = []; const run = [0];
  const T = TMP.a; const N = v3(); const B = TMP.b;
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(0, i - 1)]; const b = points[Math.min(n - 1, i + 1)];
    T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    if (!i) { if (up) N.set(up[0], up[1], up[2]); else if (Math.abs(T.y) > 0.9) N.set(1, 0, 0); else N.set(0, 1, 0); } else {
      const p = points[i - 1]; const q = points[i];
      run.push(run[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
    }
    N.addScaledVector(T, -N.dot(T)).normalize();
    B.crossVectors(T, N);
    frames.push([T.x, T.y, T.z, N.x, N.y, N.z, B.x, B.y, B.z]);
  }
  return { frames, run };
}

/** Catmull-Rom through control points, sampled `n + 1` times; `radii` go with them. */
export function curve(points, radii, n) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
  const P = []; const R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; const q = c.getPoint(t, v3());
    P.push([q.x, q.y, q.z]);
    if (Array.isArray(radii)) R.push(Math.max(0, spline(radii, t)));
  }
  return { P, R: R.length ? R : radii };
}
export function spline(values, t) {
  const n = values.length - 1; const x = clamp01(t) * n; const i = Math.min(Math.floor(x), Math.max(0, n - 1)); const f = x - i;
  const a = values[Math.max(0, i - 1)]; const b = values[i]; const c = values[Math.min(n, i + 1)]; const d = values[Math.min(n, i + 2)];
  return 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
}

/** Stands something authored +Y up at p, leaning toward n by `lean`, turned by yaw, scaled by s. */
export function stand(p, n = null, lean = 0.5, yaw = 0, s = 1) {
  const up = TMP.c.set(0, 1, 0);
  if (n) up.set(n[0] * lean, 1 - lean + n[1] * lean, n[2] * lean).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
  return new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(s, s, s));
}

// ---------------------------------------------------------------------------
// Swarm: every animal in one mesh
// ---------------------------------------------------------------------------

/**
 * `animals` = [{ tpl, path(t, out), size, phase, turn }], where path writes [x, y, z] and the heading is
 * the way it is going. A template is { p, n, u, c, i, count, amp, k, freq } (see fishTemplate): +Z is
 * forward, and `amp`/`k` are the side-to-side wave that runs back along the body and grows to the tail.
 * Half the animals are rewritten each frame, in turn, which nobody can see and is half the work.
 */
export function swarm(animals, material, { shadow = false } = {}) {
  let count = 0; let tris = 0;
  for (const a of animals) { a.at = count; count += a.tpl.count; tris += a.tpl.i.length; }
  const P = new Float32Array(count * 3); const N = new Float32Array(count * 3);
  const U = new Float32Array(count * 2); const C = new Float32Array(count * 3);
  const I = new Uint32Array(tris);
  let at = 0;
  for (const a of animals) {
    U.set(a.tpl.u, a.at * 2);
    for (let i = 0; i < a.tpl.c.length; i++) C[a.at * 3 + i] = a.tpl.c[i] * (a.tint ? a.tint[i % 3] : 1);
    for (const i of a.tpl.i) I[at++] = i + a.at;
  }
  const p0 = [0, 0, 0]; const p1 = [0, 0, 0];
  const write = (time, turn) => {
    for (let w = turn < 0 ? 0 : turn; w < animals.length; w += turn < 0 ? 1 : 2) {
      const a = animals[w]; const T = a.tpl; const s = a.size ?? 1;
      a.path(time, p0); a.path(time + 0.08, p1);
      let dx = p1[0] - p0[0]; const dy = p1[1] - p0[1]; let dz = p1[2] - p0[2];
      const flat = Math.hypot(dx, dz) || 1e-5;
      dx /= flat; dz /= flat;
      const pitch = Math.atan2(dy, flat) * 0.7;
      const cp = Math.cos(pitch); const sp = Math.sin(pitch);
      const phase = time * T.freq * (a.beat ?? 1) + (a.phase ?? 0);
      let o = a.at * 3;
      for (let i = 0, j = 0; i < T.count; i++, j += 3) {
        const z = T.p[j + 2]; const lag = T.k * z + phase; const amp = T.amp[i];
        const x = T.p[j] + amp * Math.sin(lag); const y = T.p[j + 1];
        // The flank swings with the wave, which is what makes a silver side flash.
        const slope = amp * T.k * Math.cos(lag);
        const nx = T.n[j]; const ny = T.n[j + 1]; const nz = T.n[j + 2] - slope * T.n[j];
        const y1 = y * cp + z * sp; const z1 = z * cp - y * sp;
        const ny1 = ny * cp + nz * sp; const nz1 = nz * cp - ny * sp;
        P[o] = p0[0] + (x * dz + z1 * dx) * s; P[o + 1] = p0[1] + y1 * s; P[o + 2] = p0[2] + (-x * dx + z1 * dz) * s;
        N[o] = nx * dz + nz1 * dx; N[o + 1] = ny1; N[o + 2] = -nx * dx + nz1 * dz;
        o += 3;
      }
    }
  };
  write(0, -1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  const lo = [1e9, 1e9, 1e9]; const hi = [-1e9, -1e9, -1e9];
  for (const a of animals) for (let t = 0; t < 60; t += 3.7) { a.path(t, p0); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p0[i] - (a.size ?? 1) * 0.6); hi[i] = Math.max(hi[i], p0[i] + (a.size ?? 1) * 0.6); } }
  fixBounds(g, lo, hi);
  const m = mesh(g, material);
  m.castShadow = shadow;
  let time = 0; let turn = 0;
  m.userData.update = (dt) => {
    time += dt; turn = 1 - turn;
    write(time, turn);
    g.attributes.position.needsUpdate = true;
    g.attributes.normal.needsUpdate = true;
  };
  return m;
}

/**
 * One animal that never keeps still. `build(phase)` lays it down as a Shell in its pose at that point of
 * the stroke (0 to 2 pi), the same points every time; what comes back swims through every pose between,
 * from each point's own first `harmonics` waves. That is a few multiplications a point, whatever `build` cost.
 */
export function living(build, material, { freq = 1, samples = 8, harmonics = 2, shadow = true, phase = 0, every = 1 } = {}) {
  const poses = Array.from({ length: samples }, (_, i) => build((i / samples) * TAU));
  return harmonic(poses[0].geometry(), poses.map((s) => ({ p: s.p, n: s.n })), material, { freq, harmonics, shadow, phase, every });
}
/** The same from one finished geometry and `bend(x, y, z, phase, out)`, for a sculpt, whose points are all shared. */
export function bent(geometry, bend, material, { samples = 8, ...options } = {}) {
  const src = geometry.attributes.position.array; const out = [0, 0, 0];
  const poses = Array.from({ length: samples }, (_, i) => {
    const p = new Float32Array(src.length);
    for (let j = 0; j < src.length; j += 3) { bend(src[j], src[j + 1], src[j + 2], (i / samples) * TAU, out); p[j] = out[0]; p[j + 1] = out[1]; p[j + 2] = out[2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(geometry.index); g.computeVertexNormals();
    return { p, n: g.attributes.normal.array };
  });
  return harmonic(geometry, poses, material, options);
}
function harmonic(g, poses, material, { freq = 1, harmonics = 2, shadow = true, phase = 0, every = 1 } = {}) {
  const S = poses.length; const L = poses[0].p.length; const terms = 1 + harmonics * 2;
  const wave = (key) => {
    const W = new Float32Array(L * terms);
    for (let s = 0; s < S; s++) {
      const a = poses[s][key]; const f = (s / S) * TAU;
      for (let j = 0; j < L; j++) {
        W[j * terms] += a[j] / S;
        for (let h = 1; h <= harmonics; h++) { W[j * terms + h * 2 - 1] += (2 / S) * a[j] * Math.cos(h * f); W[j * terms + h * 2] += (2 / S) * a[j] * Math.sin(h * f); }
      }
    }
    return W;
  };
  const WP = wave('p'); const WN = wave('n');
  const P = new Float32Array(L); const N = new Float32Array(L);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage));
  const write = (a) => {
    const c1 = Math.cos(a); const s1 = Math.sin(a); const c2 = Math.cos(2 * a); const s2 = Math.sin(2 * a);
    if (harmonics === 1) for (let j = 0, o = 0; j < L; j++, o += 3) { P[j] = WP[o] + WP[o + 1] * c1 + WP[o + 2] * s1; N[j] = WN[o] + WN[o + 1] * c1 + WN[o + 2] * s1; }
    else for (let j = 0, o = 0; j < L; j++, o += 5) { P[j] = WP[o] + WP[o + 1] * c1 + WP[o + 2] * s1 + WP[o + 3] * c2 + WP[o + 4] * s2; N[j] = WN[o] + WN[o + 1] * c1 + WN[o + 2] * s1 + WN[o + 3] * c2 + WN[o + 4] * s2; }
  };
  write(phase);
  const lo = [1e9, 1e9, 1e9]; const hi = [-1e9, -1e9, -1e9];
  for (const pose of poses) for (let j = 0; j < L; j++) { const v = pose.p[j]; const a = j % 3; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
  fixBounds(g, lo, hi);
  const m = mesh(g, material); m.castShadow = shadow;
  let turn = 0;
  m.userData.pose = (time) => {
    if (turn++ % every) return;
    write(time * freq + phase);
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  };
  return m;
}

/** A moving mesh's bounds are said, not measured, or it is culled (and framed, and clicked) where it used to be. */
export function fixBounds(g, lo, hi) {
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
}

const eye = v3();
/**
 * The tick every living thing here uses: fn(dt, time, camera), skipped under reduced motion's caller
 * and when the student is too far off through the water to see it move.
 */
export function alive(object3D, fn, { far = 190, still = () => false } = {}) {
  let time = 0;
  object3D.userData.tick = {
    update(dt, camera) {
      if (still()) return;
      const step = Math.min(dt || 0, 0.1);
      time += step;
      if (camera && object3D.getWorldPosition(eye).distanceTo(camera.position) > far) return;
      fn(step, time, camera);
    },
  };
  return object3D;
}
