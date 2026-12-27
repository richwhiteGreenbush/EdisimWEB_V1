// What the Museum and the Library are built with: walls with real thickness and real openings, mouldings
// that mitre, coffered ceilings, columns, and textures laid out in FEET.
//
// Everything is a part in a named SLOT (`Parts`), and a slot is one mesh, so a whole building is a dozen
// draw calls. Slots that carry a `map` are vertex-coloured as well, so every map here is near white: the
// map is the pattern, the vertex colour is the paint.
//
// THE FLOOR IS AT GROUND LEVEL. The player walks on the terrain and never on a prop.
import * as THREE from 'three';
import { standard, mesh, canvasTexture, seededRandom } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { lathe } from '../../models/ModelKit.js';

export const TAU = Math.PI * 2;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Parts {
  constructor() { this.slots = new Map(); }

  add(slot, geometry, color = 0xffffff, extra = null) {
    if (!this.slots.has(slot)) this.slots.set(slot, []);
    this.slots.get(slot).push({ geometry, color, ...extra });
    return this;
  }

  box(slot, color, w, h, d, x, y, z, rotY = 0) {
    return this.add(slot, feetBox(w, h, d), color, { position: [x, y, z], rotation: rotY ? [0, rotY, 0] : null });
  }

  has(slot) { return this.slots.has(slot); }

  // One slot as one mesh. `shadow: false` for glazing and for anything a roof already shades.
  mesh(slot, params = {}, { shadow = true, receive = true } = {}) {
    const m = mesh(mergeParts(this.slots.get(slot)), standard({ vertexColors: true, roughness: 0.8, ...params }));
    m.castShadow = shadow;
    m.receiveShadow = receive;
    return m;
  }
}

// ---------------------------------------------------------------------------
// Solids with their UVs in feet
// ---------------------------------------------------------------------------

export function feetBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = size[Math.floor(i / 4)];
    uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b);
  }
  return g;
}

// A box with its edges taken off, which is most of what makes a block read as wood or stone somebody worked.
export function chamferBox(w, h, d, c = 0.04) {
  const H = [w / 2, h / 2, d / 2];
  c = Math.min(c, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9);
  const pos = [], nor = [], uv = [];
  const quad = (pts, n) => {
    const e1 = [0, 1, 2].map((k) => pts[1][k] - pts[0][k]), e2 = [0, 1, 2].map((k) => pts[2][k] - pts[0][k]);
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const p = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0 ? [...pts].reverse() : pts;
    const l = Math.hypot(...n);
    const flat = Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? [2, 1] : Math.abs(n[1]) >= Math.abs(n[2]) ? [0, 2] : [0, 1];
    for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) {
      pos.push(...q); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(q[flat[0]] + H[flat[0]], q[flat[1]] + H[flat[1]]);
    }
  };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, e = (a + 2) % 3;
    for (const s of [-1, 1]) {
      const at = (sb, se) => { const p = [0, 0, 0]; p[a] = s * H[a]; p[b] = sb * (H[b] - c); p[e] = se * (H[e] - c); return p; };
      const n = [0, 0, 0]; n[a] = s;
      quad([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], n);
      for (const t of [-1, 1]) { // the edge between face (a, s) and face (b, t)
        const p1 = (se) => { const p = [0, 0, 0]; p[a] = s * H[a]; p[b] = t * (H[b] - c); p[e] = se * (H[e] - c); return p; };
        const p2 = (se) => { const p = [0, 0, 0]; p[a] = s * (H[a] - c); p[b] = t * H[b]; p[e] = se * (H[e] - c); return p; };
        const m = [0, 0, 0]; m[a] = s; m[b] = t;
        quad([p1(-1), p1(1), p2(1), p2(-1)], m);
      }
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    quad([[x * H[0], y * (H[1] - c), z * (H[2] - c)], [x * (H[0] - c), y * H[1], z * (H[2] - c)], [x * (H[0] - c), y * (H[1] - c), z * H[2]]], [x, y, z]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// ---------------------------------------------------------------------------
// Mouldings
// ---------------------------------------------------------------------------

// A profile carried along straight or curved segments. A segment is { a, b, ma, mb, na, nb }: its two ends,
// the way the profile's `out` runs at each end (longer than 1 at a mitre) and the shading normal there.
// A profile is [out, up] pairs with the SOLID ON THE LEFT of the direction it is written in, so a
// cornice reads from the wall at the bottom, out, and back to the wall at the top.
export function ribbon(segs, axis, profile) {
  const pos = [], nor = [], uv = [];
  const up = V(...axis);
  const P = (p, m, [o, h]) => p.clone().addScaledVector(m, o).addScaledVector(up, h);
  const runs = [0];
  for (let i = 1; i < profile.length; i++) runs.push(runs[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  let along = 0;
  const e1 = V(), e2 = V(), n0 = V(), n1 = V();
  for (const s of segs) {
    const len = s.a.distanceTo(s.b);
    for (let i = 0; i < profile.length - 1; i++) {
      const p = profile[i], q = profile[i + 1];
      const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
      if (l < 1e-5) continue;
      n0.copy(s.na).multiplyScalar(dy / l).addScaledVector(up, -dx / l).normalize();
      n1.copy(s.nb).multiplyScalar(dy / l).addScaledVector(up, -dx / l).normalize();
      const A = P(s.a, s.ma, p), B = P(s.b, s.mb, p), C = P(s.b, s.mb, q), D = P(s.a, s.ma, q);
      e1.subVectors(B, A); e2.subVectors(C, A);
      const flip = e1.cross(e2).dot(n0) < 0;
      const v = [[A, n0, along, runs[i]], [B, n1, along + len, runs[i]], [C, n1, along + len, runs[i + 1]], [D, n0, along, runs[i + 1]]];
      for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
        const [pt, n, u, w] = v[k];
        pos.push(pt.x, pt.y, pt.z); nor.push(n.x, n.y, n.z); uv.push(u, w);
      }
    }
    along += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// Round a rectangle in plan at height y: outward for a cornice outside, inward for one inside a room.
export function rectSegs(x0, x1, z0, z1, y, inward = false) {
  const s = inward ? -1 : 1;
  const c = [[x0, z0, -1, -1], [x1, z0, 1, -1], [x1, z1, 1, 1], [x0, z1, -1, 1]];
  const n = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  return c.map((p, i) => {
    const q = c[(i + 1) % 4];
    const nn = V(n[i][0] * s, 0, n[i][1] * s);
    return { a: V(p[0], y, p[1]), b: V(q[0], y, q[1]), ma: V(p[2] * s, 0, p[3] * s), mb: V(q[2] * s, 0, q[3] * s), na: nn, nb: nn };
  });
}

// Round a circle in plan.
export function ringSegs(cx, cz, r, y, inward = false, n = 48, a0 = 0, sweep = TAU) {
  const s = inward ? -1 : 1, out = [];
  const at = (i) => { const a = a0 + (i / n) * sweep; return V(Math.sin(a), 0, Math.cos(a)); };
  for (let i = 0; i < n; i++) {
    const p = at(i), q = at(i + 1);
    out.push({ a: V(cx + p.x * r, y, cz + p.z * r), b: V(cx + q.x * r, y, cz + q.z * r), ma: p.clone().multiplyScalar(s), mb: q.clone().multiplyScalar(s), na: p.clone().multiplyScalar(s), nb: q.clone().multiplyScalar(s) });
  }
  return out;
}

// The two edges and the head of an opening, in the wall's own (u, y) plane, for its casing.
function openingSegs(o, frame, bottom = null) {
  const l = o.at - o.w / 2, r = o.at + o.w / 2;
  const sill = Math.max(o.sill || 0, bottom ?? -1e9);
  const pts = []; // [u, y, mu, my, arriving normal, leaving normal]
  const spring = o.arch ? o.top - (o.w / 2) * (o.rise ?? 1) : o.top;
  const L = [-1, 0], R = [1, 0], T = [0, 1], B = [0, -1];
  if (o.sill > 0) pts.push([l, sill, -1, -1, B, L]); else pts.push([l, sill, -1, 0, L, L]);
  if (o.arch) {
    const n = 18, k = o.rise ?? 1;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI - (i / n) * Math.PI;
      const nx = Math.cos(a), ny = Math.sin(a) / k, len = Math.hypot(nx, ny) || 1;
      const m = [nx / len, ny / len];
      pts.push([o.at + Math.cos(a) * (o.w / 2), spring + Math.sin(a) * (o.w / 2) * k, m[0], m[1], m, m]);
    }
  } else pts.push([l, o.top, -1, 1, L, T], [r, o.top, 1, 1, T, R]);
  if (o.sill > 0) pts.push([r, sill, 1, -1, R, B]); else pts.push([r, sill, 1, 0, R, R]);
  const segs = [];
  const count = o.sill > 0 ? pts.length : pts.length - 1;
  for (let i = 0; i < count; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const P = (t) => frame.point(t[0], t[1]), D = (a, b) => frame.dir(a, b);
    segs.push({ a: P(p), b: P(q), ma: D(p[2], p[3]), mb: D(q[2], q[3]), na: D(...p[5]), nb: D(...q[4]) });
  }
  return segs;
}

// ---------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------

// The outline(s) of a wall between u0..u1 and y0..y1 with its openings cut out. An opening taller than the
// band splits it in two, which is what lets a dado stop at a door.
function wallShapes(u0, u1, y0, y1, openings) {
  const list = openings.filter((o) => o.top > y0 + 0.01 && (o.sill || 0) < y1 - 0.01 && o.at + o.w / 2 > u0 && o.at - o.w / 2 < u1).sort((a, b) => a.at - b.at);
  const shapes = [];
  let from = u0, notches = [], holes = [];
  const close = (to) => {
    if (to - from < 0.02) return;
    const s = new THREE.Shape();
    s.moveTo(from, y0);
    for (const o of notches) head(s, o, true);
    s.lineTo(to, y0); s.lineTo(to, y1); s.lineTo(from, y1); s.closePath();
    for (const o of holes) { const h = new THREE.Path(); head(h, o, false); s.holes.push(h); }
    shapes.push(s);
  };
  const head = (s, o, notch) => {
    const l = o.at - o.w / 2, r = o.at + o.w / 2, b = notch ? y0 : o.sill;
    const k = o.rise ?? 1, spring = o.arch ? o.top - (o.w / 2) * k : o.top;
    if (notch) s.lineTo(l, b); else s.moveTo(l, b);
    s.lineTo(l, spring);
    if (o.arch) for (let i = 1; i < 24; i++) { const a = Math.PI - (i / 24) * Math.PI; s.lineTo(o.at + Math.cos(a) * (o.w / 2), spring + Math.sin(a) * (o.w / 2) * k); }
    s.lineTo(r, spring); s.lineTo(r, b);
    if (!notch) s.closePath();
  };
  for (const o of list) {
    const low = (o.sill || 0) <= y0 + 0.01, high = o.top >= y1 - 0.01;
    if (low && high) { close(o.at - o.w / 2); from = o.at + o.w / 2; notches = []; holes = []; }
    else if (low) notches.push(o);
    else holes.push(o);
  }
  close(u1);
  return shapes;
}

// A straight wall from a to b (plan points), `t` thick about its centre line.
export function wall(P, slot, color, { a, b, t = 1.6, y0 = 0, y1 = 16, openings = [] }) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m = frameOf(a, [(b[0] - a[0]) / L, (b[1] - a[1]) / L]).matrix;
  for (const s of wallShapes(0, L, y0, y1, openings)) {
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
    g.translate(0, 0, -t / 2);
    g.applyMatrix4(m);
    P.add(slot, g, color);
  }
}

// The frame a wall's face is written in: u along it, y up, and out of the face toward the reader.
export function frameOf(start, d) {
  const dir = V(d[0], 0, d[1]), n = V(-d[1], 0, d[0]);
  const matrix = new THREE.Matrix4().makeBasis(dir, V(0, 1, 0), n).setPosition(start[0], 0, start[1]);
  return {
    matrix, dirV: dir, n,
    point: (u, y, out = 0) => V(start[0] + dir.x * u + n.x * out, y, start[1] + dir.z * u + n.z * out),
    dir: (du, dy) => V(dir.x * du, dy, dir.z * du),
    yaw: Math.atan2(n.x, n.z),
  };
}

// The four inner faces of a rectangular room, each as a frame whose reader stands inside.
export function roomFaces({ x0, x1, z0, z1 }) {
  return {
    N: { ...frameOf([x0, z0], [1, 0]), L: x1 - x0, uOf: (x) => x - x0 },
    E: { ...frameOf([x1, z0], [0, 1]), L: z1 - z0, uOf: (z) => z - z0 },
    S: { ...frameOf([x1, z1], [-1, 0]), L: x1 - x0, uOf: (x) => x1 - x },
    W: { ...frameOf([x0, z1], [0, -1]), L: z1 - z0, uOf: (z) => z1 - z },
  };
}

export const SKIRTING = [[0.14, 0], [0.14, 0.62], [0.09, 0.74], [0.05, 0.82], [0, 0.84]];
export const RAIL = [[0, 0], [0.1, 0.05], [0.16, 0.12], [0.16, 0.2], [0.08, 0.27], [0, 0.3]];
export const CASING = [[0.72, 0], [0.72, 0.16], [0.62, 0.26], [0.5, 0.26], [0.44, 0.17], [0.1, 0.17], [0.04, 0.12], [-0.03, 0.12], [-0.03, 0]];
export const CORNICE = [[0, 0], [0.1, 0], [0.12, 0.16], [0.24, 0.24], [0.3, 0.42], [0.52, 0.62], [0.78, 0.7], [0.8, 0.92], [0.94, 1.02], [0.96, 1.2], [0, 1.2]];
export const CORNICE_OUT = [[0, 0], [0.12, 0.02], [0.16, 0.24], [0.42, 0.44], [0.5, 0.62], [1.1, 0.72], [1.14, 1.12], [1.34, 1.34], [1.4, 1.62], [0, 1.7]];

// Paints, trims and cases the inside of a room. `walls` is { N, E, S, W }: the paint of each. `openings` is
// { N: [...] }, in WORLD coordinates along that wall. One statement, so a door and its casing agree.
export function finishRoom(P, room, {
  y1, paint, openings = {}, paintSlot = 'paint', trimSlot = 'trim', trim = 0xf2ece0,
  dado = null, skirting = SKIRTING, rail = null, railY = 3, cornice = CORNICE, corniceColor = null, casing = CASING, casingColor = null,
}) {
  const faces = roomFaces(room);
  for (const side of ['N', 'E', 'S', 'W']) {
    const f = faces[side];
    const list = (openings[side] || []).map((o) => ({ ...o, at: f.uOf(o.at) }));
    const color = typeof paint === 'object' ? paint[side] : paint;
    const panel = (slot, c, lo, hi, out) => {
      for (const s of wallShapes(0, f.L, lo, hi, list)) {
        const g = new THREE.ShapeGeometry(s, 12);
        g.translate(0, 0, out);
        g.applyMatrix4(f.matrix);
        P.add(slot, g, c);
      }
    };
    if (dado) panel(dado.slot || paintSlot, dado.color, 0, dado.h, 0.03);
    panel(paintSlot, color, dado ? dado.h : 0, y1, 0.03);
    const run = (profile, y, c) => { // broken at every opening that crosses it
      const cuts = list.filter((o) => (o.sill || 0) < y + 0.2 && o.top > y + 0.2).map((o) => [o.at - o.w / 2 - 0.4, o.at + o.w / 2 + 0.4]).sort((p, q) => p[0] - q[0]);
      let from = 0;
      for (const [c0, c1] of [...cuts, [f.L, f.L]]) {
        if (c0 > from + 0.05) {
          const end = (u, s) => (u <= 0 || u >= f.L ? f.n.clone().addScaledVector(f.dirV, s) : f.n.clone());
          P.add(trimSlot, ribbon([{ a: f.point(from, y), b: f.point(c0, y), ma: end(from, 1), mb: end(c0, -1), na: f.n, nb: f.n }], [0, 1, 0], profile), c);
        }
        from = c1;
      }
    };
    if (skirting) run(skirting, 0, trim);
    if (rail) run(rail, railY, trim);
    if (cornice) run(cornice, y1 - cornice[cornice.length - 1][1], corniceColor ?? trim);
    if (casing) for (const o of list) if (o.casing !== false) P.add(trimSlot, ribbon(openingSegs(o, f), f.n.toArray(), casing), casingColor ?? trim);
  }
  return faces;
}

// The casing of one opening on a face that is not a room's (an outside door, a window from the garden).
export function caseOpening(P, slot, color, frame, o, profile = CASING) {
  P.add(slot, ribbon(openingSegs(o, frame), frame.n.toArray(), profile), color);
}

// ---------------------------------------------------------------------------
// Ceilings
// ---------------------------------------------------------------------------

// A coffered ceiling at height y, which is also the roof. `open(i, j)` leaves a cell unroofed and glazed.
export function cofferedCeiling(P, { x0, x1, z0, z1 }, y, {
  nx = 6, nz = 5, beam = 0.9, deep = 1.1, color = 0xf4efe4, panel = 0xe9e2d2, gold = null, open = () => false,
  slot = 'trim', panelSlot = 'trim', roofSlot = 'roof', roof = 0x7d8288, glassSlot = 'glass',
} = {}) {
  const w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  const inner = [[0, 0], [0.12, 0], [0.12, 0.2], [0.22, 0.34], [0.22, deep * 0.6], [0.4, deep * 0.78], [0.4, deep]];
  for (let i = 0; i <= nx; i++) P.box(slot, color, beam, 0.1, z1 - z0, x0 + i * w, y + 0.05, (z0 + z1) / 2);
  for (let j = 0; j <= nz; j++) P.box(slot, color, x1 - x0, 0.1, beam, (x0 + x1) / 2, y + 0.051, z0 + j * d);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const cx = x0 + (i + 0.5) * w, cz = z0 + (j + 0.5) * d, hw = w / 2 - beam / 2, hd = d / 2 - beam / 2;
    P.add(slot, ribbon(rectSegs(cx - hw, cx + hw, cz - hd, cz + hd, y, true), [0, 1, 0], inner), color);
    if (open(i, j)) {
      P.box(glassSlot, 0xe8f4ff, hw * 2, 0.06, hd * 2, cx, y + deep + 0.3, cz);
      for (const s of [-1, 0, 1]) P.box('iron', 0x8d949a, 0.12, 0.2, hd * 2, cx + s * hw * 0.5, y + deep + 0.2, cz);
      P.box('iron', 0x8d949a, hw * 2, 0.2, 0.12, cx, y + deep + 0.2, cz);
    } else {
      P.box(panelSlot, panel, hw * 2, 0.1, hd * 2, cx, y + deep + 0.05, cz);
      P.box(roofSlot, roof, w + 0.02, 0.5, d + 0.02, cx, y + deep + 0.5, cz);
      if (gold != null) P.add('gold', lathe([[0, -0.3], [0.1, -0.28], [0.16, -0.16], [0.42, -0.1], [0.5, -0.02], [0, 0]], 12), gold, { position: [cx, y + deep, cz] });
    }
  }
}

// ---------------------------------------------------------------------------
// Columns
// ---------------------------------------------------------------------------

// A fluted shaft with entasis, a moulded base, and either a plain Doric cap or a leafed one.
export function column(P, x, y, z, { h, r, flutes = 20, slot = 'stone', color = 0xf1ebdf, cap = 'doric', capSlot = slot, capColor = color, rows = 7, per = 5, plinth = true }) {
  const base = r * 0.95, capH = cap === 'leaf' ? r * 2.3 : r * 0.95;
  const shaftH = h - base - capH;
  if (plinth) P.box(slot, color, r * 2.9, r * 0.34, r * 2.9, x, y + r * 0.17, z);
  P.add(slot, lathe([[0, 0], [r * 1.38, 0], [r * 1.42, r * 0.1], [r * 1.38, r * 0.22], [r * 1.2, r * 0.26], [r * 1.16, r * 0.34], [r * 1.26, r * 0.42], [r * 1.24, r * 0.52], [r * 1.04, r * 0.62], [0, r * 0.62]], 28), color, { position: [x, y + r * 0.33, z] });
  const sides = flutes * per, pos = [], uv = [], index = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const rr = r * (1 - 0.15 * t ** 1.6), depth = r * 0.075 * Math.min(1, Math.min(t, 1 - t) * rows * 0.98 + 0.02);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * TAU, f = Math.abs(Math.sin((j / per) * Math.PI));
      const q = rr - depth * f ** 0.7;
      pos.push(Math.sin(a) * q, t * shaftH, Math.cos(a) * q); uv.push(a * r, t * shaftH);
      if (i && j) { const w = sides + 1, k = i * w + j; index.push(k - w - 1, k - w, k - 1, k - w, k, k - 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  P.add(slot, g, color, { position: [x, y + base, z] });
  const top = y + base + shaftH, q = r * 0.85;
  if (cap !== 'leaf') {
    P.add(capSlot, lathe([[0, 0], [q, 0], [q * 1.02, r * 0.12], [q * 1.12, r * 0.16], [q * 1.1, r * 0.24], [q * 1.24, r * 0.4], [q * 1.42, r * 0.56], [q * 1.44, r * 0.62], [0, r * 0.62]], 28), capColor, { position: [x, top, z] });
    P.box(capSlot, capColor, q * 3.05, r * 0.34, q * 3.05, x, top + r * 0.78, z);
    return;
  }
  P.add(capSlot, lathe([[0, 0], [q * 1.06, 0], [q * 1.12, r * 0.1], [q * 1.0, r * 0.18], [q * 0.98, r * 1.1], [q * 1.12, r * 1.6], [q * 1.42, r * 1.98], [0, r * 1.98]], 24), capColor, { position: [x, top, z] });
  P.box(capSlot, capColor, q * 3.0, r * 0.32, q * 3.0, x, top + r * 2.14, z);
  for (const [n, y0, hh, off] of [[8, 0.16, 0.95, 0], [8, 0.62, 1.2, 0.5]]) for (let k = 0; k < n; k++) {
    P.add(capSlot, leafPlate(r * 0.62, r * hh, q * 1.02), capColor, { position: [x, top + r * y0, z], rotation: [0, ((k + off) / n) * TAU, 0] });
  }
}

// One acanthus leaf as a closed curled plate standing at radius `at`, its tip rolled outward.
function leafPlate(w, h, at) {
  const nu = 4, nv = 5, pos = [], index = [];
  for (const side of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const t = j / nv, s = (i / nu) * 2 - 1;
    const half = (w / 2) * Math.sin(Math.PI * (0.18 + 0.8 * t) ** 0.8) * (1 - 0.12 * Math.abs(Math.sin(t * 9)));
    const curl = t < 0.72 ? 0.05 * t : 0.036 + (t - 0.72) * 1.35;
    const y = t < 0.8 ? t * h * 1.12 : h * (0.896 - (t - 0.8) * 0.3);
    pos.push(s * Math.max(half, 0.01), y, at + curl * h * 0.6 + 0.05 * (1 - s * s) * h * 0.4 + side * 0.015);
  }
  const W = nu + 1, S = W * (nv + 1);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * W + i;
    index.push(a, a + 1, a + W, a + 1, a + W + 1, a + W);
    index.push(S + a, S + a + W, S + a + 1, S + a + 1, S + a + W, S + a + W + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Tiling textures. Near white: the vertex colour is the paint. `feet` is what one tile covers.
// ---------------------------------------------------------------------------

export function feetTexture(size, feet, draw, { color = true, feetY = feet, sizeY = size } = {}) {
  const t = canvasTexture(size, sizeY, draw);
  if (!color) t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / feet, 1 / feetY);
  return t;
}

const grey = (v, a = 1) => { const n = Math.max(0, Math.min(255, Math.round(v))); return `rgba(${n},${n},${n},${a})`; };

// Drawn at every wrapped position, so a tile has no seam.
export function wrapDraw(ctx, w, h, x, y, r, draw) {
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
    if (x + dx > -r && x + dx < w + r && y + dy > -r && y + dy < h + r) { ctx.save(); ctx.translate(x + dx, y + dy); draw(ctx); ctx.restore(); }
  }
}

export function speckle(ctx, w, h, rng, n, lo, hi, a, r0 = 0.6, r1 = 2.2) {
  for (let i = 0; i < n; i++) { ctx.fillStyle = grey(lo + rng() * (hi - lo), a); ctx.fillRect(rng() * w, rng() * h, r0 + rng() * (r1 - r0), r0 + rng() * (r1 - r0)); }
}

// Sawn limestone in courses: an 8ft tile of 2ft courses, joints a little sunk, every stone its own shade.
export function ashlarTexture(seed, { feet = 8, courses = 4, joint = 0.62, amount = 0.1 } = {}) {
  return feetTexture(512, feet, (ctx, w, h) => {
    const rng = seededRandom(seed), ch = h / courses, bw = w / 2;
    for (let r = 0; r < courses; r++) {
      const shades = [240 - rng() * 255 * amount, 240 - rng() * 255 * amount];
      for (let i = -1; i < 2; i++) { ctx.fillStyle = grey(shades[(i + 2) % 2]); ctx.fillRect(i * bw + (r % 2 ? bw / 2 : 0), r * ch, bw, ch); }
    }
    for (let i = 0; i < 40; i++) {
      const x = rng() * w, y = rng() * h, r = 10 + rng() * 46, v = rng() > 0.5 ? 255 : 200;
      wrapDraw(ctx, w, h, x, y, r * 2, (c) => { const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, grey(v, 0.16)); g.addColorStop(1, grey(v, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); });
    }
    speckle(ctx, w, h, rng, 2600, 170, 255, 0.25);
    ctx.fillStyle = grey(255 * joint, 0.8);
    for (let r = 0; r < courses; r++) {
      ctx.fillRect(0, r * ch - 1.5, w, 3);
      for (let i = 0; i < 2; i++) ctx.fillRect((i * w) / 2 + (r % 2 ? w / 4 : 0) - 1.2, r * ch, 2.4, ch);
    }
    ctx.fillStyle = grey(255, 0.4);
    for (let r = 0; r < courses; r++) ctx.fillRect(0, r * ch + 2, w, 1.5);
  });
}

// A woven damask: the pattern is a sheen, not a second colour.
export function damaskTexture(seed, { feet = 2.6, strength = 0.12 } = {}) {
  return feetTexture(256, feet, (ctx, w, h) => {
    ctx.fillStyle = grey(236); ctx.fillRect(0, 0, w, h);
    const motif = (c) => {
      c.fillStyle = grey(255, strength * 4); c.strokeStyle = grey(196, strength * 4); c.lineWidth = 2;
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(0, -56); c.bezierCurveTo(s * 34, -34, s * 40, -4, s * 12, 14); c.bezierCurveTo(s * 34, 12, s * 34, 40, 0, 54); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(s * 30, 26, 9, 18, s * 0.7, 0, 7); c.fill();
      }
      c.fillStyle = grey(206, strength * 5); c.beginPath(); c.ellipse(0, -8, 7, 20, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(0, 26, 6, 0, 7); c.fill();
    };
    wrapDraw(ctx, w, h, w / 4, h / 4, 80, motif);
    wrapDraw(ctx, w, h, (w * 3) / 4, (h * 3) / 4, 80, motif);
    const rng = seededRandom(seed);
    for (let y = 0; y < h; y += 2) { ctx.fillStyle = grey(rng() > 0.5 ? 255 : 190, 0.09); ctx.fillRect(0, y, w, 1); }
    speckle(ctx, w, h, rng, 1500, 180, 255, 0.14);
  });
}

// Quarter-sawn boards or panelling, grain up the tile.
export function woodGrainTexture(seed, { feet = 3, boards = 4, seam = 0.45, amount = 0.2, size = 512 } = {}) {
  return feetTexture(size, feet, (ctx, w, h) => {
    const rng = seededRandom(seed), bw = w / boards;
    for (let b = 0; b < boards; b++) {
      const base = 238 - rng() * 255 * amount * 0.7;
      ctx.fillStyle = grey(base); ctx.fillRect(b * bw, 0, bw + 1, h);
      ctx.save(); ctx.beginPath(); ctx.rect(b * bw, 0, bw, h); ctx.clip();
      const phase = rng() * 6, sway = 3 + rng() * 5;
      for (let i = 0; i < 30; i++) {
        const x = b * bw + rng() * bw;
        ctx.strokeStyle = grey(rng() > 0.35 ? 130 : 255, 0.1 + rng() * 0.16); ctx.lineWidth = 0.7 + rng() * 2;
        ctx.beginPath();
        for (let y = 0; y <= h; y += h / 16) { const q = x + Math.sin((y / h) * TAU + phase) * sway; if (y) ctx.lineTo(q, y); else ctx.moveTo(q, y); }
        ctx.stroke();
      }
      ctx.restore();
      if (seam) { ctx.fillStyle = grey(70, seam); ctx.fillRect(b * bw - 1, 0, 2, h); }
    }
  });
}

// Herringbone oak blocks, 5in by 20in, for a gallery floor.
export function herringboneTexture(seed, { feet = 3.4 } = {}) {
  return feetTexture(512, feet, (ctx, w, h) => {
    const rng = seededRandom(seed), n = 8, s = w / n; // block width s, length 4s
    ctx.fillStyle = grey(120); ctx.fillRect(0, 0, w, h);
    const shade = {};
    const block = (x, y, bw, bh, key) => {
      const v = (shade[key] ??= 205 + rng() * 48);
      ctx.fillStyle = grey(v); ctx.fillRect(x + 0.8, y + 0.8, bw - 1.6, bh - 1.6);
      ctx.strokeStyle = grey(v - 46, 0.3); ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        if (bw > bh) { const q = y + (bh * i) / 5 + Math.sin(i * 7 + v) * 2; ctx.moveTo(x + 2, q); ctx.lineTo(x + bw - 2, q + Math.sin(v + i) * 3); }
        else { const q = x + (bw * i) / 5 + Math.sin(i * 7 + v) * 2; ctx.moveTo(q, y + 2); ctx.lineTo(q + Math.sin(v + i) * 3, y + bh - 2); }
        ctx.stroke();
      }
    };
    // Every step along the diagonal lays one block across and one up. Period 8 in both, so it tiles.
    for (let d = -n; d < n * 2; d++) for (let k = -2; k < 4; k++) {
      const x = (d + k * 8) * s, y = d * s, key = `${((d % 8) + 8) % 8}`;
      block(x, y, 4 * s, s, `h${key}`);
      block(x + 4 * s, y - 3 * s, s, 4 * s, `v${key}`);
    }
  });
}

// A plain bump tile to give a smooth painted or marble face something to catch the light.
export function grainTexture(seed, { feet = 3, amount = 0.3, size = 128 } = {}) {
  return feetTexture(size, feet, (ctx, w, h) => {
    const rng = seededRandom(seed);
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, rng, 1400, 128 - 127 * amount, 128 + 127 * amount, 0.5, 1, 3.4);
  }, { color: false });
}

// Veined marble, for anything polished.
export function marbleTexture(seed, { feet = 5 } = {}) {
  return feetTexture(512, feet, (ctx, w, h) => {
    const rng = seededRandom(seed);
    ctx.fillStyle = grey(236); ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = rng() * w, y = rng() * h, r = 30 + rng() * 90, v = rng() > 0.4 ? 255 : 196;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const g = ctx.createRadialGradient(x + dx, y + dy, 1, x + dx, y + dy, r); g.addColorStop(0, grey(v, 0.35)); g.addColorStop(1, grey(v, 0)); ctx.fillStyle = g; ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }
    }
    for (let i = 0; i < 16; i++) {
      const x = rng() * w, y = rng() * h, a = 0.7 + rng() * 0.6, l = 90 + rng() * 220;
      const pts = []; for (let k = 0; k <= 8; k++) pts.push([Math.cos(a) * l * (k / 8) + (rng() - 0.5) * 26, Math.sin(a) * l * (k / 8) + (rng() - 0.5) * 26]);
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        ctx.strokeStyle = grey(i % 3 ? 128 : 255, 0.3); ctx.lineWidth = 0.8 + (i % 4) * 0.8; ctx.beginPath();
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(x + dx + px, y + dy + py) : ctx.moveTo(x + dx + px, y + dy + py))); ctx.stroke();
      }
    }
  });
}

// A flat arch-topped panel standing on y = 0, uv across the whole of it.
export function archPanel(w, h) {
  const s = new THREE.Shape(), r = w / 2, spring = h - r;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, spring); s.absarc(0, spring, r, 0, Math.PI, false); s.closePath();
  const g = new THREE.ShapeGeometry(s, 20), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h);
  return g;
}

export { grey, lathe };
