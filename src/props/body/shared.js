import * as THREE from 'three';
import { seededRandom, canvasTexture } from '../../PropKit.js';
import { signedVolume, flipped } from '../../models/ModelKit.js';

// Shared by the builders in this folder: the inside of the body that Fantastic Voyage takes place in.

/** A surface from a function of (u, v), both 0..1, with uv handed back by the function too. `facing` is a
 *  point the surface must face, measured rather than assumed, because a grid's winding follows its axes. */
export function gridSurface(nu, nv, point, { closedU = false, facing = null, away = false } = {}) {
  const pos = [], uv = [], col = [], idx = [];
  const out = { p: [0, 0, 0], uv: [0, 0], c: [1, 1, 1] };
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      out.uv[0] = i / nu; out.uv[1] = j / nv;
      point(closedU && i === nu ? 0 : i / nu, j / nv, out);
      if (closedU && i === nu) out.uv[0] += out.wrapU ?? 1;
      pos.push(...out.p); uv.push(...out.uv); col.push(...out.c);
    }
  }
  const row = nu + 1;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  if (facing) {
    let dot = 0;
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), F = new THREE.Vector3(...facing);
    const P = g.attributes.position;
    for (let k = 0; k < idx.length; k += 21) {
      A.fromBufferAttribute(P, idx[k - (k % 3)]); B.fromBufferAttribute(P, idx[k - (k % 3) + 1]); C.fromBufferAttribute(P, idx[k - (k % 3) + 2]);
      const n = B.clone().sub(A).cross(C.clone().sub(A));
      dot += Math.sign(n.dot(F.clone().sub(A)));
    }
    if (dot < 0 !== away) for (let k = 0; k < idx.length; k += 3) { const t = idx[k]; idx[k] = idx[k + 1]; idx[k + 1] = t; }
    g.setIndex(idx);
  }
  g.computeVertexNormals();
  if (closedU) {
    // The seam's two columns are one line on the surface, so they share one normal.
    const n = g.attributes.normal;
    for (let j = 0; j <= nv; j++) {
      const a = j * row, b = a + nu;
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
  }
  return g;
}

export const outwardOf = (geometry) => (signedVolume(geometry) < 0 ? flipped(geometry) : geometry);

/** Branching vessels on a square canvas that tiles: every line is drawn at all nine offsets. */
export function drawCapillaries(ctx, size, { seed = 1, trees = 7, color = '#fff', width = 7, glow = null, spread = 0.62, reach = 0.3, alpha = 1 } = {}) {
  const rng = seededRandom(seed);
  const lines = [];
  const grow = (x, y, a, w, len, depth) => {
    const pts = [[x, y]];
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      a += (rng() - 0.5) * 0.62;
      x += Math.cos(a) * (len / steps); y += Math.sin(a) * (len / steps);
      pts.push([x, y]);
    }
    lines.push({ pts, w });
    if (depth === 0) return;
    const kids = rng() < 0.25 ? 3 : 2;
    for (let k = 0; k < kids; k++) grow(x, y, a + (k - (kids - 1) / 2) * spread * (1 + rng() * 0.6), w * 0.66, len * (0.66 + rng() * 0.22), depth - 1);
  };
  for (let t = 0; t < trees; t++) grow(rng() * size, rng() * size, rng() * Math.PI * 2, width, size * reach * (0.7 + rng() * 0.5), 5);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pass = (style, extra, a) => {
    ctx.strokeStyle = style; ctx.globalAlpha = a;
    for (const { pts, w } of lines) {
      ctx.lineWidth = Math.max(1, w + extra);
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy)));
          ctx.stroke();
        }
      }
    }
  };
  if (glow) { pass(glow, width * 2.2, alpha * 0.1); pass(glow, width * 0.9, alpha * 0.2); }
  pass(color, 0, alpha);
  ctx.restore();
}

export function tilingTexture(size, draw, { data = false } = {}) {
  const texture = canvasTexture(size, size, draw);
  if (data) texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Soft blotches that tile, for tissue that is never one flat colour. */
export function drawBlotches(ctx, size, { seed = 1, count = 90, colors, min = 30, max = 120, alpha = 0.16 }) {
  const rng = seededRandom(seed);
  for (let i = 0; i < count; i++) {
    const x = rng() * size, y = rng() * size, r = min + rng() * (max - min);
    const c = colors[Math.floor(rng() * colors.length)];
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, c); g.addColorStop(1, `${c}00`);
        ctx.globalAlpha = alpha; ctx.fillStyle = g;
        ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }
  ctx.globalAlpha = 1;
}

// One red blood cell: a disc dented on both faces. Returned as flat arrays so that a stream of them can be
// written into one buffer every frame. The outline is Evans and Fung's measured shape of a real one.
export function redCellTemplate(sides = 11) {
  const at = (r) => Math.sqrt(1 - r * r) * (0.1036 + 1.001 * r * r - 0.561 * r ** 4);
  const steps = sides > 14 ? [0, 0.2, 0.4, 0.58, 0.74, 0.86, 0.94, 0.985] : [0, 0.45, 0.76, 0.94];
  const profile = [...steps.map((r) => [r, at(r)]), [1, 0], ...[...steps].reverse().map((r) => [r, -at(r)])];
  const p = [], idx = [];
  const rows = profile.length;
  for (const [r, y] of profile) for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; p.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < sides; i++) {
      const a = j * sides + i, b = j * sides + ((i + 1) % sides), c = a + sides, d = b + sides;
      if (j > 0) idx.push(a, b, c);
      if (j < rows - 2) idx.push(b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  const out = outwardOf(g);
  out.computeVertexNormals();
  return { p: Float32Array.from(out.attributes.position.array), n: Float32Array.from(out.attributes.normal.array), idx: Array.from(out.index.array), count: p.length / 3 };
}

/** One mesh holding `count` cells whose places are rewritten by `place(i, matrix)`; nothing is allocated. */
export function cellStream(count, colorOf, material, sides) {
  const T = redCellTemplate(sides);
  const pos = new Float32Array(count * T.count * 3), nor = new Float32Array(count * T.count * 3), col = new Float32Array(count * T.count * 3);
  const idx = [];
  for (let i = 0; i < count; i++) {
    const c = new THREE.Color(colorOf(i));
    for (let k = 0; k < T.count; k++) {
      const o = (i * T.count + k) * 3;
      // The dent is shaded in, which is most of what says "blood cell" from any distance.
      const r = Math.hypot(T.p[k * 3], T.p[k * 3 + 2]);
      const m = 0.62 + 0.42 * Math.min(1, r);
      col[o] = c.r * m; col[o + 1] = c.g * m; col[o + 2] = c.b * m;
    }
    for (const j of T.idx) idx.push(i * T.count + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material);
  const write = (i, e) => {
    for (let k = 0, o = i * T.count * 3, q = 0; k < T.count; k++, o += 3, q += 3) {
      const x = T.p[q], y = T.p[q + 1], z = T.p[q + 2], a = T.n[q], b = T.n[q + 1], c = T.n[q + 2];
      pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const nx = e[0] * a + e[4] * b + e[8] * c, ny = e[1] * a + e[5] * b + e[9] * c, nz = e[2] * a + e[6] * b + e[10] * c;
      const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      nor[o] = nx * l; nor[o + 1] = ny * l; nor[o + 2] = nz * l;
    }
  };
  const flush = () => { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; };
  return { mesh: m, write, flush, setBounds(center, radius) { g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...center), radius); } };
}

/** A curve sampled into frames at an even spacing, for anything that has to travel along it. */
export function railTable(points, spacing = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  const length = curve.getLength();
  const n = Math.max(2, Math.round(length / spacing));
  const P = [], T = [], N = [], B = [];
  let ref = null;
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n);
    if (!ref) ref = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    ref = ref.clone().addScaledVector(t, -ref.dot(t)).normalize();
    P.push(p); T.push(t); N.push(ref); B.push(t.clone().cross(ref));
  }
  return {
    length, n, P, T, N, B, curve,
    at(d, out) {
      const f = Math.min(n - 1e-4, Math.max(0, (d / length) * n)), i = Math.floor(f), k = f - i;
      out.p.lerpVectors(P[i], P[i + 1], k); out.t.lerpVectors(T[i], T[i + 1], k); out.n.lerpVectors(N[i], N[i + 1], k); out.b.lerpVectors(B[i], B[i + 1], k);
      return out;
    },
  };
}
