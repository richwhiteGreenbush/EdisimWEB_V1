import * as THREE from 'three';
import { canvasTexture, seededRandom } from '../../PropKit.js';
import { smoothNoise3 } from '../LoftKit.js';

// What every creature and plant in A Bug's Life shares: limbs that bend, a gait that comes from how far
// a body has really travelled, and the few painted tiles the meadow is made of.

export const TAU = Math.PI * 2;
export const clamp = THREE.MathUtils.clamp;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const scaled = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const shade = (hex, h, s, l) => new THREE.Color(hex).offsetHSL(h, s, l).getHex();

/**
 * Many thin limbs in ONE mesh whose vertices are rewritten as they move. `specs` is one entry per limb:
 * { radii: [r per node], colors: [[r, g, b] per node] }. set() lays a limb along its nodes; a radius of 0
 * closes an end. Everything it needs is allocated here, so a frame allocates nothing.
 */
export class Limbs {
  constructor(specs, { sides = 7 } = {}) {
    this.sides = sides;
    this.specs = specs;
    this.start = [];
    let count = 0;
    const index = [];
    for (const spec of specs) {
      this.start.push(count);
      const n = spec.radii.length;
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) {
        const a = count + i * sides + j, b = count + i * sides + ((j + 1) % sides);
        index.push(a, b, b + sides, a, b + sides, a + sides);
      }
      count += n * sides;
    }
    this.position = new Float32Array(count * 3);
    this.normal = new Float32Array(count * 3);
    const color = new Float32Array(count * 3);
    specs.forEach((spec, k) => spec.radii.forEach((_, i) => {
      const c = spec.colors[i] || spec.colors[spec.colors.length - 1];
      for (let j = 0; j < sides; j++) color.set(c, (this.start[k] + i * sides + j) * 3);
    }));
    this.cos = []; this.sin = [];
    for (let j = 0; j < sides; j++) { this.cos.push(Math.cos((j / sides) * TAU)); this.sin.push(Math.sin((j / sides) * TAU)); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.position, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.normal, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    g.setIndex(index);
    this.geometry = g;
  }

  // `p` is a flat array of node positions; (rx, ry, rz) any direction the limb never runs along.
  set(k, p, rx, ry, rz) {
    const { radii } = this.specs[k];
    const { sides, cos, sin, position: P, normal: N } = this;
    const n = radii.length;
    let o = this.start[k] * 3;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, c = i * 3;
      let tx = p[b] - p[a], ty = p[b + 1] - p[a + 1], tz = p[b + 2] - p[a + 2];
      let l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let ax = ry * tz - rz * ty, ay = rz * tx - rx * tz, az = rx * ty - ry * tx;
      l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
      const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax;
      const r = radii[i];
      for (let j = 0; j < sides; j++) {
        const nx = ax * cos[j] + bx * sin[j], ny = ay * cos[j] + by * sin[j], nz = az * cos[j] + bz * sin[j];
        P[o] = p[c] + nx * r; P[o + 1] = p[c + 1] + ny * r; P[o + 2] = p[c + 2] + nz * r;
        N[o] = nx; N[o + 1] = ny; N[o + 2] = nz;
        o += 3;
      }
    }
  }

  commit() {
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Legs
// ---------------------------------------------------------------------------

// An insect's leg: a short hip, a femur that goes UP to the knee, a shin that comes down, and a foot that
// lies along the ground and ends in a hook. Eleven nodes.
export const LEG_NODES = 11;
export const legRadii = (r) => [0.7, 1.15, 0.75, 1.2, 0.85, 0.72, 0.62, 0.48, 0.36, 0.26, 0].map((k) => k * r);

const _leg = new Float64Array(LEG_NODES * 3);

/**
 * One leg into `limbs`, from hip to foot, in the space of the limbs' own mesh.
 * `leg` is { femur, shin, foot, hip: length of the hip joint }.
 */
export function layLeg(limbs, k, leg, hx, hy, hz, fx, fy, fz) {
  const P = _leg;
  let ox = fx - hx, oz = fz - hz;
  const flat = Math.hypot(ox, oz) || 1; ox /= flat; oz /= flat;
  const cx = hx + ox * leg.hip, cy = hy - leg.hip * 0.35, cz = hz + oz * leg.hip;
  const ax = fx - ox * leg.foot, ay = fy + leg.foot * 0.2, az = fz - oz * leg.foot;
  let dx = ax - cx, dy = ay - cy, dz = az - cz;
  let d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
  d = clamp(d, Math.abs(leg.femur - leg.shin) + 0.01, leg.femur + leg.shin - 0.002);
  const along = (leg.femur * leg.femur - leg.shin * leg.shin + d * d) / (2 * d);
  const rise = Math.sqrt(Math.max(0, leg.femur * leg.femur - along * along));
  let ux = -dx * dy, uy = 1 - dy * dy, uz = -dz * dy;
  const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
  const kx = cx + dx * along + ux * rise, ky = cy + dy * along + uy * rise, kz = cz + dz * along + uz * rise;
  const put = (i, x, y, z) => { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; };
  put(0, hx, hy, hz);
  put(1, lerp(hx, cx, 0.55), lerp(hy, cy, 0.55), lerp(hz, cz, 0.55));
  put(2, cx, cy, cz);
  put(3, lerp(cx, kx, 0.42), lerp(cy, ky, 0.42), lerp(cz, kz, 0.42));
  put(4, lerp(cx, kx, 0.88), lerp(cy, ky, 0.88), lerp(cz, kz, 0.88));
  put(5, lerp(kx, ax, 0.05), lerp(ky, ay, 0.05), lerp(kz, az, 0.05));
  put(6, lerp(kx, ax, 0.55), lerp(ky, ay, 0.55), lerp(kz, az, 0.55));
  put(7, ax, ay, az);
  put(8, lerp(ax, fx, 0.5), lerp(ay, fy, 0.62), lerp(az, fz, 0.5));
  put(9, lerp(ax, fx, 0.88), fy + leg.foot * 0.06, lerp(az, fz, 0.88));
  put(10, fx, fy - leg.foot * 0.03, fz);
  limbs.set(k, P, -oz, 0, ox);
}

// Where a foot is in its step. Six legs walk as two tripods: one plants and pushes back at the speed of
// the ground while the other swings forward through the air. Returns [z offset, lift] in `out`.
export function footStep(phase, stride, lift, out) {
  const p = phase - Math.floor(phase);
  const DUTY = 0.58;
  if (p < DUTY) { out[0] = stride * (0.5 - p / DUTY); out[1] = 0; return out; }
  const s = (p - DUTY) / (1 - DUTY);
  out[0] = stride * (-0.5 + s * s * (3 - 2 * s)); out[1] = Math.sin(s * Math.PI) * lift;
  return out;
}

// How far a stride takes the body, so a planted foot does not slide.
export const stridePerCycle = (stride) => stride / 0.58;

/**
 * Watches an object travel, however it is moved: by a student's program, by the gizmo, or by an inner rig.
 * step() returns { ahead, turn, climb } since the last frame, in feet and radians, in the object's own frame.
 */
export function stepWatcher(node) {
  const at = new THREE.Vector3(), last = new THREE.Vector3(), ahead = new THREE.Vector3();
  const out = { ahead: 0, turn: 0, climb: 0, high: 0 };
  let yaw = 0, home = 0, started = false;
  return {
    step() {
      node.updateWorldMatrix(true, false);
      at.setFromMatrixPosition(node.matrixWorld);
      const e = node.matrixWorld.elements;
      ahead.set(e[8], e[9], e[10]).normalize();
      const now = Math.atan2(ahead.x, ahead.z);
      if (!started) { started = true; last.copy(at); yaw = now; home = at.y; }
      const dx = at.x - last.x, dz = at.z - last.z;
      out.ahead = dx * ahead.x + dz * ahead.z;
      let turn = now - yaw; if (turn > Math.PI) turn -= TAU; else if (turn < -Math.PI) turn += TAU;
      out.turn = turn; out.climb = at.y - last.y; out.high = at.y - home;
      last.copy(at); yaw = now;
      return out;
    },
  };
}

/**
 * Holds small things that are left out of the frame beyond `reach` feet. An LOD rather than a flag set in tick(),
 * because the renderer settles it for whichever camera is drawing: a flag is one frame stale, and wrong for any
 * picture taken from somewhere the student is not standing. HiFi has no three.js renderer, so a tick calls look().
 */
export class Nearby extends THREE.LOD {
  constructor(reach, ...things) {
    super();
    this.inside = new THREE.Group(); if (things.length) this.inside.add(...things);
    this.addLevel(this.inside, 0); this.addLevel(new THREE.Object3D(), reach);
  }

  look(camera) { if (camera) this.update(camera); return this.inside.visible; }
}

// ---------------------------------------------------------------------------
// Painted tiles
// ---------------------------------------------------------------------------

const wrapDraw = (S, x, y, r, draw) => {
  for (const ox of x < r ? [0, S] : x > S - r ? [0, -S] : [0]) for (const oy of y < r ? [0, S] : y > S - r ? [0, -S] : [0]) draw(x + ox, y + oy);
};

// Crumbly soil: near white, so the vertex colours carry the hue. The same canvas is used for the bumps.
export function soilTile(seed = 5, S = 512) {
  const rng = seededRandom(seed);
  const t = canvasTexture(S, S, (ctx) => {
    ctx.fillStyle = '#c4bcb2'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) {
      const r = 1.5 + rng() ** 3 * 13, x = rng() * S, y = rng() * S, v = 0.76 + rng() * 0.24, sq = 0.65 + rng() * 0.35, a = rng() * 3;
      wrapDraw(S, x, y, r + 3, (px, py) => {
        ctx.fillStyle = 'rgba(70,56,44,0.34)'; ctx.beginPath(); ctx.ellipse(px + r * 0.18, py + r * 0.24, r * 1.08, r * sq * 1.08, a, 0, TAU); ctx.fill();
        const c = Math.round(v * 255); ctx.fillStyle = `rgb(${c},${Math.round(c * 0.97)},${Math.round(c * 0.93)})`;
        ctx.beginPath(); ctx.ellipse(px, py, r, r * sq, a, 0, TAU); ctx.fill();
      });
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// The veins of a grass blade or a stem: fine lines along v, paler down the middle. u runs across the blade.
export function bladeTile(seed = 9, W = 128, H = 256) {
  const rng = seededRandom(seed);
  const t = canvasTexture(W, H, (ctx) => {
    ctx.fillStyle = '#e6e8e0'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      const x = (i + 0.5) / 26 * W;
      ctx.fillStyle = i % 2 ? 'rgba(120,140,96,0.45)' : 'rgba(255,255,250,0.55)'; ctx.fillRect(x - 1.1, 0, 2.2, H);
    }
    for (let i = 0; i < 240; i++) { ctx.fillStyle = `rgba(90,110,60,${0.04 + rng() * 0.12})`; ctx.fillRect(rng() * W, rng() * H, 1 + rng() * 2, 10 + rng() * 60); }
    const g = ctx.createLinearGradient(W * 0.42, 0, W * 0.58, 0);
    g.addColorStop(0, 'rgba(255,255,244,0)'); g.addColorStop(0.5, 'rgba(255,255,240,0.95)'); g.addColorStop(1, 'rgba(255,255,244,0)');
    ctx.fillStyle = g; ctx.fillRect(W * 0.42, 0, W * 0.16, H);
  });
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  return t;
}

export const fbm = (x, y, z) => smoothNoise3(x, y, z) * 0.55 + smoothNoise3(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.29 + smoothNoise3(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.16;

// ---------------------------------------------------------------------------
// Soup: many thin leaves, blades and stalks written straight into one mesh
// ---------------------------------------------------------------------------

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();

export class Soup {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }

  /**
   * A thin leaf with two faces and an edge: `at(u, v, out)` gives a point (u across, v along) and
   * color(u, v, upper) its colour. Both faces look outward whichever way round the grid runs. `outer: [x, y, z]`
   * is a point inside a closed shape, and keeps only the face that looks away from it.
   */
  sheet({ nu, nv, at, color, uv = (u, v) => [u, v], thick = 0.05, outer = null }) {
    const { P, N, U, C, I } = this;
    const W = nu + 1, count = W * (nv + 1);
    const pts = new Float64Array(count * 3), nor = new Float64Array(count * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { at(i / nu, j / nv, _a); pts.set([_a.x, _a.y, _a.z], (j * W + i) * 3); }
    let rise = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const g = (ii, jj, v) => v.fromArray(pts, (clamp(jj, 0, nv) * W + clamp(ii, 0, nu)) * 3);
      _a.subVectors(g(i + 1, j, _b), g(i - 1, j, _c)); _d.subVectors(g(i, j + 1, _b), g(i, j - 1, _c));
      if (_a.lengthSq() < 1e-10) _a.subVectors(g(i + 1, j - 1, _b), g(i - 1, j - 1, _c));
      if (_a.lengthSq() < 1e-10) _a.subVectors(g(i + 1, j + 1, _b), g(i - 1, j + 1, _c));
      _a.cross(_d).normalize(); nor.set([_a.x, _a.y, _a.z], (j * W + i) * 3); rise += _a.y;
    }
    let keep = 0;
    if (outer) for (let i = 0; i < count; i++) keep += nor[i * 3] * (pts[i * 3] - outer[0]) + nor[i * 3 + 1] * (pts[i * 3 + 1] - outer[1]) + nor[i * 3 + 2] * (pts[i * 3 + 2] - outer[2]);
    for (const side of outer ? [keep > 0 ? 1 : -1] : [1, -1]) {
      const base = P.length / 3, upper = side * rise > 0;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const o = (j * W + i) * 3, edge = i === 0 || i === nu || j === nv || j === 0 ? 0 : 1, h = side * thick * 0.5 * edge;
        P.push(pts[o] + nor[o] * h, pts[o + 1] + nor[o + 1] * h, pts[o + 2] + nor[o + 2] * h);
        N.push(nor[o] * side, nor[o + 1] * side, nor[o + 2] * side);
        const t = uv(i / nu, j / nv, upper); U.push(t[0], t[1]);
        const c = color(i / nu, j / nv, upper); C.push(c[0], c[1], c[2]);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1;
        if (side > 0) I.push(a, b, d, a, d, c); else I.push(a, d, b, a, c, d);
      }
    }
    return this;
  }

  /** A round stalk along a smooth line through `points`; a radius of 0 closes an end. */
  stalk(points, radii, { sides = 6, steps = 6, color, uv = (a, t) => [0.5, t] } = {}) {
    const { P, N, U, C, I } = this;
    const curve = points.length > 2 ? new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal') : new THREE.LineCurve3(new THREE.Vector3(...points[0]), new THREE.Vector3(...points[1]));
    const base = P.length / 3;
    const T = new THREE.Vector3(), A = new THREE.Vector3(1, 0, 0), B = new THREE.Vector3(), O = new THREE.Vector3();
    curve.getTangent(0, T); if (Math.abs(T.x) > 0.9) A.set(0, 1, 0);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; curve.getPoint(t, O); curve.getTangent(t, T);
      A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
      const f = t * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f)), r = lerp(radii[k], radii[k + 1], f - k), c = Array.isArray(color) ? color : color(t);
      for (let j = 0; j < sides; j++) {
        const q = (j / sides) * TAU, x = Math.cos(q), y = Math.sin(q);
        const nx = A.x * x + B.x * y, ny = A.y * x + B.y * y, nz = A.z * x + B.z * y;
        P.push(O.x + nx * r, O.y + ny * r, O.z + nz * r); N.push(nx, ny, nz); const w = uv(j / sides, t); U.push(w[0], w[1]); C.push(c[0], c[1], c[2]);
      }
    }
    for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) {
      const a = base + i * sides + j, b = base + i * sides + ((j + 1) % sides);
      I.push(a, b, b + sides, a, b + sides, a + sides);
    }
    return this;
  }

  /** Any ready-made geometry, placed and in one colour (or its own). */
  add(geometry, color, matrix = null, uv = null) {
    const { P, N, U, C, I } = this;
    const base = P.length / 3, p = geometry.attributes.position, n = geometry.attributes.normal, t = geometry.attributes.uv, k = geometry.attributes.color;
    const nm = matrix ? new THREE.Matrix3().getNormalMatrix(matrix) : null;
    for (let i = 0; i < p.count; i++) {
      _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(n, i);
      if (matrix) { _a.applyMatrix4(matrix); _b.applyMatrix3(nm).normalize(); }
      P.push(_a.x, _a.y, _a.z); N.push(_b.x, _b.y, _b.z);
      if (uv) U.push(uv[0], uv[1]); else if (t) U.push(t.getX(i), t.getY(i)); else U.push(0.5, 0.5);
      if (color) C.push(color[0], color[1], color[2]); else C.push(k.getX(i), k.getY(i), k.getZ(i));
    }
    if (geometry.index) for (let i = 0; i < geometry.index.count; i++) I.push(base + geometry.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.I);
    return g;
  }
}

/**
 * Several wings in ONE mesh, since every see-through mesh is drawn on its own. Each wing is a Soup made round its own
 * hinge; pose(i, hinge, rotation, scale) moves it, and commit() shows the result.
 */
export class Wings {
  constructor(soups) {
    this.rest = []; this.from = []; const all = new Soup();
    for (const s of soups) { this.from.push(all.P.length / 3); this.rest.push(s.P); all.add(s.geometry(), null); }
    this.geometry = all.geometry();
    this.position = this.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.h = new THREE.Vector3(); this.s = new THREE.Vector3(); this.v = new THREE.Vector3();
  }

  pose(i, x, y, z, rx, ry, rz, scale = 1) {
    this.m.compose(this.h.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.setScalar(scale));
    const rest = this.rest[i], out = this.position.array; let o = this.from[i] * 3;
    for (let k = 0; k < rest.length; k += 3) { this.v.set(rest[k], rest[k + 1], rest[k + 2]).applyMatrix4(this.m); out[o++] = this.v.x; out[o++] = this.v.y; out[o++] = this.v.z; }
  }

  commit() { this.position.needsUpdate = true; }
}

export const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
  const m = new THREE.Matrix4();
  return m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
};
