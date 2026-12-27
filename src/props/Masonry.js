import * as THREE from 'three';
import { canvasTexture, seededRandom, standard, mesh } from '../PropKit.js';
import { revolve, put, mergeParts, tintGeometry, smoothNoise3 } from './LoftKit.js';

// Stonework, brick and plaster for whole buildings, at one true scale.
//
// `feetUV` gives any merged geometry texture coordinates in FEET, taken straight off its faces, and
// `wallTile` is a near-white tile that multiplies the vertex colours. Between them one mesh can be a
// hundred differently coloured solids that all carry courses of the same real size.

/** Lays UVs in feet over a geometry by the way each face points. Returns a non-indexed copy. */
export function feetUV(geometry, tile = 8) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position.array;
  const uv = new Float32Array((p.length / 3) * 2);
  for (let i = 0, j = 0; i < p.length; i += 9, j += 6) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2];
    const bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    const nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx);
    const flat = ny > 1.2 * Math.max(nx, nz);
    // Along the wall by its own direction, so a wall at an angle keeps its courses in proportion.
    const l = Math.hypot(nx, nz) || 1;
    const sx = (ay * bz - az * by) / l, sz = (ax * by - ay * bx) / l;
    for (let k = 0; k < 3; k++) {
      const x = p[i + k * 3], y = p[i + k * 3 + 1], z = p[i + k * 3 + 2];
      uv[j + k * 2] = (flat ? x : x * sz - z * sx) / tile;
      uv[j + k * 2 + 1] = (flat ? z : y) / tile;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/**
 * One repeat of a wall. `rows` courses to the tile, `cols` blocks to a course; `joint` is the mortar's
 * width in pixels and `depth` how dark it is; `vary` how much one block differs from the next.
 */
export function wallTile({
  seed = 1, rows = 6, cols = 4, joint = 3, depth = 0.4, vary = 0.16, uneven = 0.25, grain = 1, size = 512, bond = 0.5, stain = 0,
} = {}) {
  const rng = seededRandom(seed * 31 + 7);
  const texture = canvasTexture(size, size, (ctx, w, h) => {
    const grey = (v, warm = 0) => `rgb(${Math.round(Math.min(1, v + warm) * 255)},${Math.round(v * 255)},${Math.round(Math.max(0, v - warm) * 255)})`;
    ctx.fillStyle = grey(1 - depth, 0.02);
    ctx.fillRect(0, 0, w, h);
    const cuts = Array.from({ length: rows }, () => 1 + (rng() - 0.5) * uneven);
    const total = cuts.reduce((a, b) => a + b, 0);
    let y = 0;
    for (let r = 0; r < rows; r++) {
      const rh = (cuts[r] / total) * h;
      const widths = Array.from({ length: cols }, () => 1 + (rng() - 0.5) * uneven * 1.6);
      const span = widths.reduce((a, b) => a + b, 0);
      let x = ((r % 2) * bond + (rng() - 0.5) * uneven * 0.4) * (w / cols);
      for (let c = 0; c < cols; c++) {
        const cw = (widths[c] / span) * w;
        ctx.fillStyle = grey(0.97 - rng() * vary, (rng() - 0.45) * vary * 0.22);
        for (const dx of [-w, 0, w]) ctx.fillRect(x + dx + joint / 2, y + joint / 2, cw - joint, rh - joint);
        // A lit top edge and a shaded foot: what makes a painted course sit out from the wall.
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (const dx of [-w, 0, w]) ctx.fillRect(x + dx + joint / 2, y + joint / 2, cw - joint, Math.max(1, rh * 0.05));
        ctx.fillStyle = 'rgba(40,30,20,0.10)';
        for (const dx of [-w, 0, w]) ctx.fillRect(x + dx + joint / 2, y + rh - joint / 2 - rh * 0.08, cw - joint, rh * 0.08);
        x += cw;
      }
      y += rh;
    }
    speckle(ctx, w, h, rng, grain, stain);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Limewash and plaster: no courses, only the trowel, the damp and the years. */
export function plasterTile({ seed = 1, size = 512, grain = 1, stain = 1 } = {}) {
  const rng = seededRandom(seed * 17 + 3);
  const texture = canvasTexture(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, rng, grain, stain);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function speckle(ctx, w, h, rng, grain, stain) {
  const dab = (r) => {
    const x = rng() * w, y = rng() * h;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx < -r || x + dx > w + r || y + dy < -r || y + dy > h + r) continue;
      ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill();
    }
  };
  for (let i = 0; i < 700 * grain; i++) {
    ctx.fillStyle = rng() > 0.5 ? `rgba(120,100,76,${0.02 + rng() * 0.05})` : `rgba(255,252,244,${0.03 + rng() * 0.06})`;
    dab(3 + rng() * 12);
  }
  for (let i = 0; i < 1100 * grain; i++) {
    ctx.fillStyle = `rgba(70,58,44,${0.06 + rng() * 0.2})`;
    dab(0.5 + rng() * rng() * 1.8);
  }
  for (let i = 0; i < 26 * stain; i++) {
    ctx.fillStyle = `rgba(110,84,56,${0.02 + rng() * 0.035})`;
    dab(24 + rng() * 46);
  }
}

/**
 * A fluted classical column pushed onto `parts`, standing at `at`. `order` is 'doric' or 'corinthian'.
 * `plain` is the height of an unfluted, painted foot, which is how Pompeii protected its columns.
 */
export function column(parts, { at = [0, 0, 0], height = 14, radius = 0.9, color = 0xe0d5bd, order = 'doric', plain = 0, foot = null, flutes = 20 } = {}) {
  const base = radius * 0.55, cap = order === 'corinthian' ? radius * 2.1 : radius * 1.05;
  const top = height - cap;
  const add = (geometry, tone, y = 0) => put(parts, geometry, tone, [at[0], at[1] + y, at[2]]);
  // `revolve` faces outward when its profile runs top to bottom.
  const turned = (profile, tone, segments = 24) => add(revolve([...profile].reverse(), { segments }), tone);
  turned([[0.01, 0], [radius * 1.42, 0], [radius * 1.42, base * 0.3], [radius * 1.3, base * 0.42], [radius * 1.34, base * 0.62], [radius * 1.12, base * 0.8], [radius * 1.16, base], [0.01, base]], color);

  const n = flutes * 2;
  const stops = [base, base + (top - base) * 0.33, base + (top - base) * 0.7, top];
  const girth = [1, 0.985, 0.93, 0.85];
  if (plain) { stops.splice(1, 1, plain, plain + 0.02); girth.splice(1, 1, 0.99, 0.985); }
  const position = [], index = [], colors = [];
  const tone = new THREE.Color(color), painted = new THREE.Color(foot ?? color);
  stops.forEach((y, r) => {
    const smooth = plain && y <= plain;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, groove = !smooth && i % 2 ? 0.9 : 1, d = radius * girth[r] * groove;
      position.push(Math.cos(a) * d, y, Math.sin(a) * d);
      const c = smooth ? painted : tone, k = groove < 1 ? 0.84 : 1;
      colors.push(c.r * k, c.g * k, c.b * k);
    }
    if (r) for (let i = 0; i < n; i++) { const p = (r - 1) * (n + 1) + i, q = p + n + 1; index.push(p, q, p + 1, p + 1, q, q + 1); }
  });
  const shaft = new THREE.BufferGeometry();
  shaft.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shaft.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shaft.setIndex(index);
  shaft.computeVertexNormals();
  add(shaft, 0xffffff).keepColor = true;

  const neck = radius * 0.85;
  if (order === 'corinthian') {
    turned([[0.01, top], [neck * 1.06, top], [neck * 1.1, top + cap * 0.04], [neck * 0.98, top + cap * 0.08], [neck, top + cap * 0.45], [neck * 1.16, top + cap * 0.72], [neck * 1.5, top + cap * 0.88], [0.01, top + cap * 0.88]], color);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) {
      const a = ((i + row * 0.5) / 8) * Math.PI * 2, y = cap * (0.08 + row * 0.27), h = cap * 0.42, w = neck * 0.36;
      const leaf = new THREE.BufferGeometry(); // an acanthus leaf: up the bell, then curling out and over
      const rows = [[0, 1.0, 0.8], [0.45, 1.1, 1], [0.8, 1.34, 0.85], [1, 1.55, 0.5], [0.9, 1.66, 0.14]];
      const v = [], f = [];
      rows.forEach(([ty, out, wide], r) => {
        for (const s of [-1, 0, 1]) v.push(neck * out + (s ? 0 : neck * 0.12), top + y + ty * h, s * w * wide);
        if (r) for (let k = 0; k < 2; k++) { const p = (r - 1) * 3 + k, q = p + 3; f.push(p, q, p + 1, p + 1, q, q + 1); }
      });
      leaf.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); leaf.setIndex(f); leaf.computeVertexNormals();
      leaf.rotateY(-a);
      add(leaf, color);
    }
    add(new THREE.BoxGeometry(radius * 2.7, cap * 0.13, radius * 2.7), color, height - cap * 0.065);
  } else {
    turned([[0.01, top], [neck, top], [neck * 1.08, top + cap * 0.12], [neck * 1.02, top + cap * 0.2], [neck * 1.12, top + cap * 0.32], [neck * 1.5, top + cap * 0.62], [0.01, top + cap * 0.62]], color);
    add(new THREE.BoxGeometry(radius * 2.75, cap * 0.4, radius * 2.75), color, height - cap * 0.2);
  }
}

/**
 * One slope of a Roman tiled roof: flat pans with rows of half-round cover tiles over their joints.
 * It runs `run` feet down +Z from the ridge at `at`, `width` along X, falling `fall` feet.
 */
export function pantiles(parts, { at = [0, 0, 0], width = 20, run = 10, fall = 3, turn = 0, seed = 1, pitch = 1.35, colors = [0xb4623c, 0xa5532f, 0xc4754a, 0x9b5134] } = {}) {
  const rng = seededRandom(seed * 13 + 5);
  const slope = Math.hypot(run, fall), courses = Math.max(3, Math.round(slope / 1.7)), rows = Math.max(3, Math.round(width / pitch));
  const position = [], normal = [], color = [], index = [];
  const dy = -fall / slope, dz = run / slope; // down the slope; its normal is (0, dz, -dy)
  const point = (x, down, up) => [x, down * dy + up * dz, down * dz - up * dy];
  const vertex = (x, down, up, nx, nu, tone) => {
    position.push(...point(x, down, up)); normal.push(nx, nu * dz, -nu * dy); color.push(tone.r, tone.g, tone.b);
    return position.length / 3 - 1;
  };
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  const tones = colors.map((c) => new THREE.Color(c));
  const pick = () => tones[Math.floor(rng() * tones.length)].clone().multiplyScalar(0.86 + rng() * 0.24);
  const step = width / rows, long = slope / courses;
  for (let c = 0; c < courses; c++) {
    const pan = pick().multiplyScalar(0.72);
    const a = vertex(-width / 2, c * long, 0.1, 0, 1, pan), b = vertex(width / 2, c * long, 0.1, 0, 1, pan);
    const d = vertex(width / 2, (c + 1) * long, 0.2, 0, 1, pan), e = vertex(-width / 2, (c + 1) * long, 0.2, 0, 1, pan);
    quad(a, e, d, b);
  }
  const under = new THREE.Color(0x5e4632);
  quad(vertex(-width / 2, 0, -0.12, 0, -1, under), vertex(width / 2, 0, -0.12, 0, -1, under), vertex(width / 2, slope, -0.12, 0, -1, under), vertex(-width / 2, slope, -0.12, 0, -1, under));
  const lip = new THREE.Color(0x8a4a2e);
  const l = [vertex(-width / 2, slope, -0.12, 0, 0, lip), vertex(width / 2, slope, -0.12, 0, 0, lip), vertex(width / 2, slope, 0.2, 0, 0.4, lip), vertex(-width / 2, slope, 0.2, 0, 0.4, lip)];
  quad(...l);
  const arc = 5;
  for (let r = 0; r <= rows; r++) {
    const x = -width / 2 + r * step;
    for (let c = 0; c < courses; c++) {
      const tone = pick();
      const ring = (down, radius, lift) => Array.from({ length: arc + 1 }, (_, i) => {
        const t = Math.PI * (i / arc);
        return vertex(x + Math.cos(t) * radius, down, lift + Math.sin(t) * radius * 1.05, Math.cos(t), Math.sin(t), tone);
      });
      const top = ring(c * long, 0.24, 0.12), foot = ring((c + 1) * long + (c === courses - 1 ? 0.18 : 0.06), 0.33, 0.14);
      for (let i = 0; i < arc; i++) quad(top[i], top[i + 1], foot[i + 1], foot[i]);
      if (c === courses - 1) for (let i = 1; i < arc; i++) index.push(foot[0], foot[i], foot[i + 1]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, data] of [['position', position], ['normal', normal], ['color', color]]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
  geometry.setIndex(index);
  parts.push({ geometry, color: 0xffffff, keepColor: true, position: at, rotation: [0, turn, 0] });
}

/** One mesh from `parts`, with a wall texture laid in feet over all of them and grime washed down it. */
export function masonryMesh(parts, map, { tile = 9, roughness = 0.94, bump = 1, grime = 0.1, foot = 3, side = THREE.FrontSide } = {}) {
  const geometry = tintGeometry(feetUV(mergeParts(parts), tile), (p, c) => {
    const k = 1 - grime * (smoothNoise3(p.x * 0.16 + 3, p.y * 0.2, p.z * 0.16) * 1.2 + Math.max(0, 1 - p.y / foot) * 0.9 - 0.4);
    return [c.r * k, c.g * k, c.b * k];
  });
  return mesh(geometry, standard({ vertexColors: true, roughness, map, bumpMap: map, bumpScale: bump, side }));
}

/**
 * An oval of seats (or any ring with one section), left open where a passage runs in along the long axis.
 * `section` is [k, y, colour] from the outside foot over the top to the arena, k being the share of the
 * full radius; `open` says which ends have a passage, +X then -X, `gap` feet either side of the axis.
 * `aisle(j, s)` may return a colour for one step of one stair.
 */
export function ovalBowl({ radiusX, radiusZ, section, gap = 0, open = [true, true], segments = 120, cut = 0xb0a184, aisle = null }) {
  const position = [], color = [];
  const point = (k, a) => [Math.cos(a) * radiusX * k, Math.sin(a) * radiusZ * k];
  const slip = (k) => (gap ? Math.asin(Math.min(1, gap / (radiusZ * k))) : 0);
  const spans = open[0] && open[1] ? [[0, Math.PI, 1, 1], [Math.PI, Math.PI * 2, 1, 1]]
    : open[0] ? [[0, Math.PI * 2, 1, 1]] : open[1] ? [[-Math.PI, Math.PI, 1, 1]] : [[0, Math.PI * 2, 0, 0]];
  const cutTone = new THREE.Color(cut);
  for (const [from, to, a0, a1] of spans) {
    const n = Math.round(segments * (to - from) / (Math.PI * 2));
    const at = (k, u) => { const s = from + slip(k) * a0, e = to - slip(k) * a1; return s + (e - s) * u; };
    for (let j = 0; j + 1 < section.length; j++) {
      const [k0, y0, tone] = section[j], [k1, y1] = section[j + 1];
      const base = new THREE.Color(tone);
      for (let s = 0; s < n; s++) {
        const special = aisle?.(j, s), c = special ? new THREE.Color(special) : base;
        const p = [point(k0, at(k0, s / n)), point(k0, at(k0, (s + 1) / n)), point(k1, at(k1, (s + 1) / n)), point(k1, at(k1, s / n))];
        for (const [q, y] of [[p[0], y0], [p[2], y1], [p[1], y0], [p[0], y0], [p[3], y1], [p[2], y1]]) { position.push(q[0], y, q[1]); color.push(c.r, c.g, c.b); }
      }
    }
    if (!a0) continue;
    const flat = section.map(([k, y]) => new THREE.Vector2(k * radiusX, y));
    for (const tri of THREE.ShapeUtils.triangulateShape(flat, [])) for (const end of [0, 1]) {
      for (const i of end ? [tri[0], tri[2], tri[1]] : tri) {
        const q = point(section[i][0], at(section[i][0], end));
        position.push(q[0], section[i][1], q[1]); color.push(cutTone.r, cutTone.g, cutTone.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
}

/** One vertex-coloured mesh from LoftKit parts (which, unlike PropKit's, may carry `scale` and `keepColor`). */
export const partsMesh = (parts, params = {}) => mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.75, ...params }));

// ---------------------------------------------------------------------------
// Fronts of buildings: a slab with real holes in it, the moulding round a hole, and what is behind it
// ---------------------------------------------------------------------------

/** The curve of an arch from its left foot to its right one: flat, round, or (rise over half) pointed. */
export function archPoints(half, rise, n = 8) {
  const pts = [];
  if (rise <= half) {
    for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); pts.push([Math.cos(a) * half, Math.sin(a) * rise]); }
    return pts;
  }
  const c = (rise * rise - half * half) / (2 * half), R = c + half, sweep = Math.asin(rise / R), m = Math.ceil(n / 2);
  for (let i = 0; i <= m; i++) { const a = Math.PI - sweep * (i / m); pts.push([c + Math.cos(a) * R, Math.sin(a) * R]); }
  return [...pts, ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
}

/** Any flat outline (it may be hollow or L-shaped) given a thickness, centred on z = 0. */
export function plate(points, depth, holes = []) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** An opening's outline: `h` to the springing, then the arch. */
export const opening = ({ x = 0, y = 0, w, h, rise = w / 2 }, n = 8) =>
  [[x - w / 2, y], ...(rise > 0 ? archPoints(w / 2, rise, n) : [[-w / 2, 0], [w / 2, 0]]).map(([px, py]) => [x + px, y + h + py]), [x + w / 2, y]];

/**
 * A wall standing on y = 0 with openings cut right through it. An opening that reaches the ground is part of the
 * outline, not a hole: a hole that touches its own outline triangulates with open edges.
 */
export function holedWall(width, height, depth, holes = [], n = 8) {
  const doors = holes.filter((o) => !(o.y > 0)).sort((a, b) => (a.x || 0) - (b.x || 0));
  return plate([[-width / 2, 0], ...doors.flatMap((o) => opening(o, n)), [width / 2, 0], [width / 2, height], [-width / 2, height]], depth, holes.filter((o) => o.y > 0).map((o) => opening(o, n).reverse()));
}

/** The moulding round an opening, `band` wide. `sill` closes it along the bottom. */
export function archTrim(o, band, depth, { n = 8, sill = false } = {}) {
  const inner = opening(o, n);
  const outer = opening({ ...o, y: (o.y || 0) - (sill ? band : 0), w: o.w + band * 2, h: o.h + (sill ? band : 0), rise: (o.rise ?? o.w / 2) + (o.rise === 0 ? 0 : band) }, n);
  if (o.rise === 0) { outer[1][1] += band; outer[2][1] += band; }
  return sill ? plate(outer, depth, [inner.slice().reverse()]) : plate([...outer, ...inner.reverse()], depth);
}

/** Stands an XY piece at `azimuth` (0 faces +Z), `out` from the axis at (cx, cz), lifted to `y`. */
export const standAt = (geometry, azimuth, out, y = 0, cx = 0, cz = 0, x = 0) => geometry.applyMatrix4(
  new THREE.Matrix4().makeTranslation(cx, y, cz).multiply(new THREE.Matrix4().makeRotationY(azimuth)).multiply(new THREE.Matrix4().makeTranslation(x, 0, out)));

/** A tapering block of `sides` flat faces, one of them facing +Z. `half` is centre to face. */
export function prismoid(halfFoot, halfTop, height, sides = 4) {
  const k = 1 / Math.cos(Math.PI / sides);
  const g = new THREE.CylinderGeometry(halfTop * k, halfFoot * k, height, sides).rotateY(Math.PI / sides).toNonIndexed();
  g.translate(0, height / 2, 0);
  g.computeVertexNormals();
  return g;
}
