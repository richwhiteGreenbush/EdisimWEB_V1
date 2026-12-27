import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom, relief } from '../PropKit.js';
import { mergeParts } from './LoftKit.js';
import { tube as closedTube, tintVertices, lin, mix, sstep, clamp01 } from '../models/ModelKit.js';

// A hillside with its front sliced off, for the rabbits' warren and the deer mouse's nest. The cut face is
// one surface that dips IN wherever a run or a chamber is, so a tunnel is a real half-pipe an animal can
// stand in, and the soil is painted per texel from the same distances, so the paint and the hollow cannot
// disagree. The hill dies away into the turf at both ends and behind: a bank with vertical sides is a slice
// of cake on a lawn. Origin at base centre, cut face at z = +depth / 2.

// `runs` are { r, p: [[x, y], ...] } and `chambers` { x, y, rx, ry, deep }.
export function hollowPlan(runs, chambers) {
  const paths = runs.map(({ r, p }) => ({ r, p: new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(14).map((v) => [v.x, v.y]) }));
  // [how far inside the nearest hollow (x, y) is, 0 at its edge and 1 at its middle; how deep the cut is there].
  // The depth is the deepest of them all, not the nearest one's, or a run meets a chamber at a torn step.
  const deep = (t, r) => r * 1.15 * Math.sqrt(1 - (1 - t) ** 2);
  const inside = (x, y) => {
    let best = 0, dig = 0;
    for (const { r, p } of paths) {
      for (let i = 1; i < p.length; i++) {
        const [ax, ay] = p[i - 1], ux = p[i][0] - ax, uy = p[i][1] - ay;
        const t = clamp01(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy));
        const d = 1 - Math.hypot(x - ax - ux * t, y - ay - uy * t) / r;
        if (d > 0) { best = Math.max(best, d); dig = Math.max(dig, deep(d, r)); }
      }
    }
    for (const c of chambers) {
      const n = 1 - Math.hypot((x - c.x) / c.rx, (y - c.y) / c.ry);
      if (n > 0) { best = Math.max(best, n); dig = Math.max(dig, deep(n, c.deep)); }
    }
    return [best, dig];
  };
  return { inside, dig: (x, y) => inside(x, y)[1] };
}

function bankTexture(plan, W, H, seed, soils) {
  const rng = seededRandom(seed);
  const flints = Array.from({ length: 150 }, () => [(rng() - 0.5) * W, rng() * H * 0.62, 0.12 + rng() * 0.4, rng() * 3, rng()]);
  const roots = Array.from({ length: 90 }, () => [(rng() - 0.5) * W * 0.62, rng()]);
  const phase = rng() * 9;
  return canvasTexture(1536, 384, (ctx, w, h) => {
    const image = ctx.createImageData(w, h), out = image.data;
    const n = (x, y) => Math.sin(x * 1.3 + 2 * Math.sin(y * 0.9 + phase)) * Math.sin(y * 1.7 + 2 * Math.sin(x * 0.7));
    const [loam, brown, rubble, chalk] = soils, dark = [58, 40, 27], lit = [122, 90, 58];
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const x = (px / w - 0.5) * W, y = (1 - py / h) * H;
      const wob = n(x * 0.35, y * 0.3) * 0.9 + n(x * 1.7, y) * 0.35;
      const fine = 0.93 + 0.1 * n(x * 5, y * 6) + (rng() - 0.5) * 0.13;
      const up = y / H + wob * 0.03;
      const t = [sstep(up, 0.86, 0.89), sstep(up, 0.42, 0.52), sstep(up, 0.2, 0.32)];
      const [d] = plan.inside(x, y);
      const o = (py * w + px) * 4;
      for (let c = 0; c < 3; c++) {
        let v = mix(mix(mix(chalk[c], rubble[c], t[2]), brown[c], t[1]), loam[c], t[0]) * fine;
        if (d > 0) v = mix(lit[c], dark[c], sstep(d, 0, 0.55)) * fine;     // earth, darker the deeper in
        else if (d === 0) v *= 0.97;
        out[o + c] = v;
      }
      out[o + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    const X = (x) => (x / W + 0.5) * w, Y = (y) => (1 - y / H) * h, k = w / W;
    for (const [x, y, r, a, tone] of flints) {
      if (plan.inside(x, y)[0] > 0) continue;
      ctx.fillStyle = tone > 0.5 ? '#4b4a4c' : '#cfc7b4'; ctx.beginPath(); ctx.ellipse(X(x), Y(y), r * k, r * k * 0.55, a, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(X(x) - r * k * 0.2, Y(y) - r * k * 0.2, r * k * 0.5, r * k * 0.16, a, 0, 7); ctx.fill();
    }
    ctx.lineCap = 'round';
    for (const [x, l] of roots) {
      let px = x, py = H * 0.985; ctx.strokeStyle = l > 0.5 ? 'rgba(176,146,100,0.75)' : 'rgba(120,92,58,0.8)';
      for (let s = 0; s < 7; s++) {
        const nx = px + (rng() - 0.5) * 0.7, ny = py - (0.2 + l * 0.6);
        if (plan.inside(nx, ny)[0] > 0) break;
        ctx.lineWidth = Math.max(0.8, k * 0.13 * (1 - s / 7)); ctx.beginPath(); ctx.moveTo(X(px), Y(py)); ctx.lineTo(X(nx), Y(ny)); ctx.stroke(); px = nx; py = ny;
      }
    }
  });
}

const gridGeometry = (rows, cols, at, uv) => {
  const P = [], U = [], I = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const p = at(r, c); P.push(...p); U.push(...uv(p, r, c)); }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + cols + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeVertexNormals();
  return g;
};

// A tuft of blades, each a thin closed cone bent over, for the turf's edge and the meadow.
export function tuft(parts, rng, [x, y, z], height, blades, colors, out = [0, 0]) {
  for (let i = 0; i < blades; i++) {
    const a = rng() * Math.PI * 2, h = height * (0.6 + rng() * 0.6), lean = 0.12 + rng() * 0.3;
    const dx = Math.cos(a) * lean + out[0], dz = Math.sin(a) * lean + out[1];
    parts.push({
      geometry: closedTube([[x, y - 0.12, z], [x + dx * h * 0.35, y + h * 0.6, z + dz * h * 0.35], [x + dx * h, y + h * (0.95 - Math.hypot(...out) * 0.5), z + dz * h]], [h * 0.022, h * 0.018, 0.004], { sides: 4, steps: 4, round: 0 }),
      color: colors[Math.floor(rng() * colors.length)],
    });
  }
}

// Returns the bank as a group, plus the list its planting goes in. The caller adds what lives there and
// then calls `done()`, so grass, nest and animals are one mesh. `width` is HALF the bank's length.
export function cutBank({
  width, height, depth, seed, plan, cols = 190, rows = 46, backRows = 14, tufts = 150,
  soils = [[74, 52, 33], [139, 103, 66], [176, 158, 124], [224, 216, 194]], // topsoil down to chalk
  turf = [0x7fa63c, 0x55782a], blades = [0x86a844, 0x6c8f34, 0x9cbc55, 0x5b7d2b],
}) {
  const g = group();
  const rng = seededRandom(seed);
  const FRONT = depth * 0.5, W = width * 2;
  const p1 = rng() * 6, p2 = rng() * 6;
  // The brow of the hill: level over the burrows, then running out into the grass at both ends.
  const brow = (x) => {
    const t = Math.abs(x) / width;
    return (height + 0.7) * (1 - sstep(t, 0.5, 1)) + (0.5 * Math.sin(x * 0.23 + p1) + 0.25 * Math.sin(x * 0.61 + p2)) * (1 - sstep(t, 0.7, 1)) - 0.35;
  };
  const back = (x, k) => brow(x) * (1 - sstep(k, 0.12, 1)) - 0.5 * sstep(k, 0.9, 1);

  // Finer across the burrows than out along the wings.
  const xs = Array.from({ length: cols + 1 }, (_, c) => { const u = (c / cols) * 2 - 1; return width * (0.62 * u + 0.38 * u ** 5); });
  const face = gridGeometry(rows, cols, (r, c) => {
    const x = xs[c], y = -0.4 + (brow(x) + 0.4) * (r / rows);
    return [x, y, FRONT - plan.dig(x, y) + 0.12 * Math.sin(x * 1.9 + y * 1.3) * Math.sin(y * 2.3 - x * 0.6)];
  }, ([x, y]) => [x / W + 0.5, Math.max(0, y) / (height + 1.6)]);
  const soil = bankTexture(plan, W, height + 1.6, seed, soils);
  g.add(mesh(face, standard({ map: soil, roughness: 0.97, ...relief('soil', { seed, repeat: 14, strength: 0.3 }) })));

  const top = gridGeometry(backRows, cols, (r, c) => {
    const x = xs[c], y0 = brow(x), z0 = FRONT - plan.dig(x, y0) + 0.12 * Math.sin(x * 1.9 + y0 * 1.3) * Math.sin(y0 * 2.3 - x * 0.6), k = r / backRows;
    return [x, r ? back(x, k) + 0.18 * Math.sin(x * 0.9 + k * 7) * (1 - k) : y0, mix(z0, -depth * 1.05, k)];
  }, ([x, , z]) => [x / 6, z / 6]);
  const lit = lin(turf[0]), deep = lin(turf[1]);
  tintVertices(top, (x, y, z, out) => { const t = 0.5 + 0.5 * Math.sin(x * 0.7 + Math.sin(z * 0.9) * 2); for (let i = 0; i < 3; i++) out[i] = mix(deep[i], lit[i], t); });
  g.add(mesh(top, standard({ vertexColors: true, roughness: 0.98, ...relief('soil', { seed: seed + 1, repeat: 1, strength: 0.7 }) })));

  // Grass hanging over the cut, which is what says the soil was cut away and not piled up.
  const parts = [];
  for (let i = 0; i < tufts; i++) {
    const x = (i / (tufts - 1) - 0.5) * width * 1.72 + (rng() - 0.5) * 0.5, y = brow(x);
    if (y < 0.8 || plan.dig(x, y) > 0.4) continue;
    tuft(parts, rng, [x, y - 0.05, FRONT - 0.15], 1.1, 4, blades, [0, 0.45]);
  }
  return { g, parts, rng, done: () => { g.add(mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.95 }))); return g; } };
}

// A bowl of dry grass, lowest in front to see in over. `size` 1 is about 7ft across.
export function grassBowl(parts, rng, { x, y, z, size = 1, count = 120, straw }) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, r = 0.55 + rng() * 0.5, turn = 0.5 + rng() * 0.7, rim = Math.max(0, r - 0.62) * 2.1;
    const at = (b, up) => [x + Math.cos(b) * r * 3.3 * size, y + (rim * (0.62 - 0.38 * Math.sin(b)) + up) * size, z + Math.sin(b) * r * 1.35 * size];
    parts.push({ geometry: closedTube([at(a, 0), at(a + turn * 0.5, 0.16 * rng()), at(a + turn, 0.05)], [0.05 * size, 0.06 * size, 0.03 * size], { sides: 4, steps: 5, round: 0 }), color: straw[i % straw.length] });
  }
}
