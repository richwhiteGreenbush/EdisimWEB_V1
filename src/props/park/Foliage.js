// The trees every outdoor world plants: `shade-tree`, `conifer-tree` and `flowering-tree`.
//
// Two meshes each. Wood is one merge of bark tubes. The crown is leafy masses at the ends of the branches:
// each a dark core with alpha-tested sprays of leaves round it, their normals turned OUT from the mass so
// the light rolls over it instead of flickering card by card. Every spray is wound both ways rather than
// drawn DoubleSide, because three flips a back face's normal and half the crown would go black.
import * as THREE from 'three';
import { mesh, standard, seededRandom, randomIn } from '../../PropKit.js';
import { mergeParts, tintGeometry } from '../LoftKit.js';
import { sharedTexture, tileNoise, paintTexels, limb } from './ParkKit.js';

// ---------------------------------------------------------------------------
// Painted sheets
// ---------------------------------------------------------------------------

const TAU = Math.PI * 2;
const grey = (v, warm = 0) => `rgb(${Math.round(Math.min(255, v + warm))},${Math.round(Math.min(255, v))},${Math.round(Math.max(0, v - warm * 1.6))})`;

function leafShape(ctx, x, y, a, len, wide) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.22, -wide * 1.05, len * 0.62, -wide * 0.95, len, 0);
  ctx.bezierCurveTo(len * 0.62, wide * 0.95, len * 0.22, wide * 1.05, 0, 0);
  ctx.closePath();
}

// A spray: leaves along a few twigs that fan out from low in the cell, back ones first and darker.
function sprayPlan(rng, cell, { twigs, leaves, len }) {
  const plan = [];
  for (let t = 0; t < twigs; t++) {
    const a0 = -Math.PI / 2 + (twigs > 1 ? (t / (twigs - 1) - 0.5) * 2.5 : 0) + randomIn(rng, -0.12, 0.12);
    const reach = cell * randomIn(rng, 0.4, 0.5);
    const bow = randomIn(rng, -0.35, 0.35);
    for (let i = 0; i < leaves; i++) {
      const s = 0.12 + (i / (leaves - 1)) * 0.86;
      const a = a0 + bow * s;
      const side = i % 2 ? 1 : -1;
      plan.push({
        x: cell / 2 + Math.cos(a) * reach * s, y: cell * 0.62 + Math.sin(a) * reach * s,
        a: a + side * randomIn(rng, 0.35, 0.95) * (i === leaves - 1 ? 0.2 : 1),
        len: cell * len * randomIn(rng, 0.8, 1.15) * (1 - s * 0.25), depth: rng(), twig: t,
      });
    }
  }
  return plan.sort((p, q) => p.depth - q.depth);
}

const CELL = 256;
const inCell = (ctx, i, fn) => {
  const x = (i % 3) * CELL, y = Math.floor(i / 3) * CELL;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, CELL, CELL); ctx.clip();
  ctx.translate(x, y);
  fn();
  ctx.restore();
};

// Cells 0 to 4 are sprays, cell 5 is solid leaf for the cores. Near white, so the tint owns the colour.
function leafSheet(ctx, alpha, blossom) {
  const rng = seededRandom(blossom ? 611 : 407);
  ctx.fillStyle = alpha ? '#000' : blossom ? '#d8b9c4' : '#8f927f';
  ctx.fillRect(0, 0, CELL * 3, CELL * 2);
  const leaf = (p, v) => {
    leafShape(ctx, p.x, p.y, p.a, p.len, p.len * 0.33);
    ctx.fillStyle = alpha ? '#fff' : blossom ? `rgb(${120 + v * 40},${112 + v * 40},${70 + v * 20})` : grey(128 + v * 112, 8);
    ctx.fill();
    if (!alpha) {
      ctx.strokeStyle = blossom ? 'rgba(90,60,40,.5)' : grey(160 + v * 95, 14);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.len * 0.05, 0); ctx.lineTo(p.len * 0.9, 0); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,.13)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(p.len * 0.22, p.len * 0.35, p.len * 0.62, p.len * 0.31, p.len, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };
  const flower = (x, y, r, v, a) => {
    for (let k = 0; k < 5; k++) {
      const q = a + (k / 5) * TAU;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(q) * r * 0.52, y + Math.sin(q) * r * 0.52, r * 0.52, r * 0.4, q, 0, TAU);
      if (alpha) ctx.fillStyle = '#fff';
      else {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.05);
        g.addColorStop(0, `rgb(${215 * v},${120 * v},${140 * v})`); g.addColorStop(0.35, `rgb(${244 * v},${205 * v},${214 * v})`); g.addColorStop(1, `rgb(${255 * v},${246 * v},${248 * v})`);
        ctx.fillStyle = g;
      }
      ctx.fill();
    }
    if (!alpha) { ctx.fillStyle = `rgb(${240 * v},${190 * v},${110 * v})`; ctx.beginPath(); ctx.arc(x, y, r * 0.14, 0, TAU); ctx.fill(); }
  };
  for (let c = 0; c < 6; c++) inCell(ctx, c, () => {
    if (c === 5) {
      if (alpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, CELL, CELL); }
      for (let i = 0; i < 260; i++) {
        const p = { x: rng() * CELL, y: rng() * CELL, a: rng() * TAU, len: 44, depth: 0 };
        if (blossom) flower(p.x, p.y, 17, 0.62 + rng() * 0.3, rng() * 6); else leaf(p, rng() * 0.6);
      }
      return;
    }
    const plan = sprayPlan(rng, CELL, blossom ? { twigs: 5, leaves: 6, len: 0.13 } : { twigs: 6, leaves: 10 + (c % 2), len: 0.165 });
    ctx.strokeStyle = alpha ? '#fff' : '#6b5a48';
    ctx.lineWidth = 4;
    for (let t = 0; t < (blossom ? 5 : 6); t++) {
      const own = plan.filter((p) => p.twig === t);
      const far = own.reduce((m, p) => (Math.hypot(p.x - 128, p.y - 159) > Math.hypot(m.x - 128, m.y - 159) ? p : m), own[0]);
      ctx.beginPath(); ctx.moveTo(CELL / 2, CELL * 0.66); ctx.lineTo(far.x, far.y); ctx.stroke();
    }
    plan.forEach((p, i) => {
      const v = i / plan.length;
      if (!blossom) leaf(p, v * 0.8 + rng() * 0.2);
      else if (i % 9 === 4) leaf({ ...p, len: 40 }, v);
      else flower(p.x, p.y, 17 + rng() * 6, 0.78 + v * 0.22, rng() * 6);
    });
  });
}

// A bough of spruce, seen from above: a stem with twigs swept forward, each a brush of needles.
function needleSheet(ctx, alpha) {
  const rng = seededRandom(733);
  const W = 192, H = 512;
  ctx.fillStyle = alpha ? '#000' : '#7f8a80';
  ctx.fillRect(0, 0, W * 3, H);
  const needles = (x0, y0, x1, y1, len, v) => {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    for (let s = 0; s < L; s += 2.6) {
      const x = x0 + Math.cos(a) * s, y = y0 + Math.sin(a) * s;
      const q = len * (1 - 0.55 * (s / L));
      for (const side of [-1, 1]) {
        const b = a + side * randomIn(rng, 0.55, 1.0);
        ctx.strokeStyle = alpha ? '#fff' : grey((v + rng() * 0.35) * 190 + 40, 4);
        ctx.lineWidth = alpha ? 4 : 3;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); ctx.stroke();
      }
    }
  };
  for (let c = 0; c < 2; c++) {
    ctx.save();
    ctx.beginPath(); ctx.rect(c * W, 0, W, H); ctx.clip();
    ctx.translate(c * W, 0);
    const twigs = [];
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const y = H * (0.97 - t * 0.86);
      const reach = W * 0.5 * Math.sin(Math.PI * (0.16 + 0.8 * Math.pow(1 - t, 0.75))) * randomIn(rng, 0.8, 1.02);
      for (const side of [-1, 1]) twigs.push([W / 2, y, W / 2 + side * reach, y - reach * randomIn(rng, 0.62, 0.95), rng()]);
    }
    twigs.sort((a, b) => a[4] - b[4]).forEach(([x0, y0, x1, y1, d]) => needles(x0, y0, x1, y1, 17, 0.35 + d * 0.5));
    ctx.strokeStyle = alpha ? '#fff' : '#6d6050';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(W / 2, H); ctx.lineTo(W / 2, H * 0.12); ctx.stroke();
    needles(W / 2, H * 0.98, W / 2, H * 0.04, 20, 0.6);
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(W * 2, 0, W, H); ctx.clip();
  ctx.translate(W * 2, 0);
  if (alpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); } else for (let i = 0; i < 160; i++) { const x = rng() * W, y = rng() * H, a = rng() * TAU; needles(x, y, x + Math.cos(a) * 60, y + Math.sin(a) * 60, 15, 0.2 + rng() * 0.5); }
  ctx.restore();
}

// Furrowed bark: plates that run up the trunk and join across it.
function barkHeight() {
  const a = tileNoise(21, 16), b = tileNoise(22, 32), c = tileNoise(23, 64);
  return (u, v) => {
    const wander = (a(u * 16, v * 16) - 0.5) * 0.16;
    const ridge = Math.abs(Math.sin((u + wander) * Math.PI * 7));
    const cross = b(u * 32, v * 16);
    return Math.min(1, Math.pow(ridge, 0.55) * (0.62 + cross * 0.4) + c(u * 64, v * 32) * 0.14);
  };
}
const barkMaps = () => ({
  map: sharedTexture('park-bark', 256, 256, (ctx, w, h) => { const f = barkHeight(); paintTexels(ctx, w, h, (u, v) => { const k = 118 + f(u, v) * 137; return [k, k * 0.975, k * 0.94]; }); }),
  bumpMap: sharedTexture('park-bark-bump', 256, 256, (ctx, w, h) => { const f = barkHeight(); paintTexels(ctx, w, h, (u, v) => { const k = f(u, v) * 255; return [k, k, k]; }); }, { data: true }),
  bumpScale: 1.6,
});

const leafMaps = (kind) => {
  const size = kind === 'needle' ? [576, 512] : [CELL * 3, CELL * 2];
  const draw = kind === 'needle' ? needleSheet : (ctx, alpha) => leafSheet(ctx, alpha, kind === 'blossom');
  return {
    map: sharedTexture(`park-${kind}`, ...size, (ctx) => draw(ctx, false), { wrap: false }),
    alphaMap: sharedTexture(`park-${kind}-cut`, ...size, (ctx) => draw(ctx, true), { wrap: false, data: true }),
    alphaTest: 0.42,
  };
};

// ---------------------------------------------------------------------------
// The crown
// ---------------------------------------------------------------------------

// Quads written straight into flat arrays: a crown is several hundred and mergeParts would clone each.
class Sprays {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }

  // corners: four points going round; normals: one each; cell: [u0, v0, u1, v1]
  quad(corners, normals, uvs, colors) {
    const k = this.p.length / 3;
    for (let e = 0; e < 4; e++) {
      this.p.push(corners[e].x, corners[e].y, corners[e].z);
      this.n.push(normals[e].x, normals[e].y, normals[e].z);
      this.uv.push(uvs[e][0], uvs[e][1]);
      this.c.push(colors[e][0], colors[e][1], colors[e][2]);
    }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}

const cellUV = (c) => {
  const u = (c % 3) / 3, v = 1 - Math.floor(c / 3) / 2;
  const e = 0.004;
  return [[u + e, v - 0.5 + e], [u + 1 / 3 - e, v - 0.5 + e], [u + 1 / 3 - e, v - e], [u + e, v - e]];
};
const UP = new THREE.Vector3(0, 1, 0);

// `masses` are [centre, radius, tint]. Light and shade come from where a point sits: deep in the crown and
// under a mass is dark, out and on top is bright.
function crown(masses, centre, reach, { color, rng, cards, size, core = 0.54, coreSides = 7 }) {
  const out = new Sprays();
  const cores = [];
  const bright = (p, dir, k) => {
    const far = Math.min(1.15, p.clone().sub(centre).divide(reach).length());
    return k * (0.66 + 0.42 * far * far + 0.16 * dir.y);
  };
  // The sheet averages about 0.45 in linear light, so the tint is lifted to land back on the colour asked for.
  const tint = new Map();
  const baseOf = (hex) => { if (!tint.has(hex)) tint.set(hex, new THREE.Color(hex)); return tint.get(hex); };
  let base = null;
  const paint = (k, warm) => [base.r * k * 2.1 * (1 + warm), base.g * k * 2.1, base.b * k * 2.1 * (1 - warm * 1.4)];
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const [at, r, tone, own] of masses) {
    base = baseOf(own ?? color);
    const g = new THREE.SphereGeometry(r * core, coreSides, 5);
    // Solid leaf, tiled inside its own cell.
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 2 / 3 + 0.02 + (uv.getX(i) * 0.29), 0.02 + uv.getY(i) * 0.45);
    g.translate(at.x, at.y, at.z);
    tintGeometry(g, (p) => { const d = p.clone().sub(at).normalize(); return paint(bright(p, d, tone) * 0.74, 0); });
    cores.push({ geometry: g, keepColor: true });
    const n = Math.max(6, Math.round(cards * (r * r)));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const s = Math.sqrt(1 - y * y), t = i * 2.39996 + r * 7;
      const dir = new THREE.Vector3(Math.cos(t) * s, y, Math.sin(t) * s);
      const c = at.clone().addScaledVector(dir, r * randomIn(rng, 0.72, 1));
      // Half lie on the mass and give it its surface, half stand out of it and give it its edge.
      v.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
      const face = dir.clone().multiplyScalar(i % 2 ? 1.1 : 0.25).add(v).normalize();
      a.crossVectors(Math.abs(face.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : UP, face).normalize();
      b.crossVectors(face, a);
      const spin = randomIn(rng, -0.9, 0.9);
      const ax = a.clone().multiplyScalar(Math.cos(spin)).addScaledVector(b, Math.sin(spin));
      const ay = b.clone().multiplyScalar(Math.cos(spin)).addScaledVector(a, -Math.sin(spin));
      const h = size * randomIn(rng, 0.8, 1.2) * 0.5;
      const k = tone * randomIn(rng, 0.86, 1.14), warm = randomIn(rng, -0.04, 0.1);
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => c.clone().addScaledVector(ax, x * h).addScaledVector(ay, z * h));
      const normals = corners.map((q) => q.clone().sub(at).normalize().multiplyScalar(0.7).addScaledVector(q.clone().sub(centre).normalize(), 0.5).addScaledVector(UP, 0.5).normalize());
      out.quad(corners, normals, cellUV(Math.floor(rng() * 5)), corners.map((q, e) => paint(bright(q, normals[e], k), warm)));
    }
  }
  return mergeParts([...cores, { geometry: out.geometry(), keepColor: true }]);
}

function leafMesh(geometry, kind, roughness = 0.78) {
  const m = mesh(geometry, standard({ vertexColors: true, roughness, ...leafMaps(kind) }));
  // A crown shades itself through its tint. Through the shadow map it goes black an inch under the leaves.
  m.receiveShadow = false;
  return m;
}

/** Leafy masses for shrubs, hedges and tubs: [{ at: [x, y, z], r, color? }] as one mesh. `cards` is the total. */
export function leafyMass(masses, { color, kind = 'leaf', cards = 200, size = 0.6, seed = 1, core = 0.62 } = {}) {
  const rng = seededRandom(seed * 911 + 3);
  const box = new THREE.Box3();
  const list = masses.map((m) => { const at = new THREE.Vector3(...m.at); box.expandByPoint(at.clone().addScalar(m.r)); box.expandByPoint(at.clone().addScalar(-m.r)); return [at, m.r, 1, m.color ?? color]; });
  const centre = box.getCenter(new THREE.Vector3());
  const reach = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const area = list.reduce((a, m) => a + m[1] * m[1], 0);
  return leafMesh(crown(list, centre, reach, { color, rng, cards: cards / area, size, core, coreSides: 6 }), kind);
}

function woodMesh(parts) {
  return mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.95, ...barkMaps() }));
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arr = (p) => [p.x, p.y, p.z];

// A broadleaf tree: a flared trunk that divides into limbs, a branch to every leafy mass.
function broadleaf({ height: H, seed, color, bark, kind, form, detail }) {
  const rng = seededRandom(seed * 7919 + 13);
  const far = detail === 'far';
  const { fork, spread, deep, centreY, limbs, trunkR, lean, clump } = form;
  const wood = [];
  const r0 = H * trunkR;
  const lx = randomIn(rng, -1, 1) * H * lean, lz = randomIn(rng, -1, 1) * H * lean;
  const forkAt = V(lx, H * fork, lz);
  const roots = Math.floor(randomIn(rng, 4, 6)), turn = rng() * TAU;
  wood.push({
    geometry: limb([[0, -0.5, 0], [lx * 0.2, H * fork * 0.4, lz * 0.2], arr(forkAt), [lx * 1.2, H * (fork + 0.1), lz * 1.2]], (t, a) => {
      const y = t * H * (fork + 0.1);
      const flare = Math.exp(-y / (H * 0.035));
      return r0 * (1 - 0.36 * t) * (1 + flare * (0.75 + 0.35 * Math.cos(a * roots + turn))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.72) / 0.28, 2)));
    }, { sides: far ? 7 : 12, steps: far ? 5 : 10, tile: 1.7 }), color: bark,
  });

  const centre = V(lx * 1.4, H * centreY, lz * 1.4);
  const reach = V(H * spread, H * deep, H * spread);
  // Mass centres on the crown's own ellipsoid, evenly spread, each pushed about so the outline breaks.
  const n = far ? 9 : 15;
  const masses = [];
  for (let i = 0; i < n; i++) {
    const y = 0.98 - (1.6 * (i + 0.5)) / n;
    const s = Math.sqrt(Math.max(0, 1 - y * y)), t = i * 2.39996 + turn;
    const out = randomIn(rng, 0.56, 0.74);
    const r = H * clump * randomIn(rng, 0.84, 1.16) * (far ? 1.18 : 1);
    masses.push([V(centre.x + Math.cos(t) * s * reach.x * out, centre.y + y * reach.y * (y > 0 ? 0.86 : 0.72), centre.z + Math.sin(t) * s * reach.z * out), r, randomIn(rng, 0.86, 1.14)]);
  }
  masses.push([centre.clone().add(V(0, H * 0.03, 0)), H * clump * 1.35, 0.8]);

  const main = [];
  for (let i = 0; i < limbs; i++) {
    const a = turn + (i / limbs) * TAU + randomIn(rng, -0.25, 0.25);
    const up = randomIn(rng, 0.02, 0.12) * H;
    const from = forkAt.clone().multiplyScalar(0.84 + rng() * 0.1);
    const end = V(centre.x + Math.cos(a) * reach.x * 0.46, forkAt.y + H * 0.17 + up, centre.z + Math.sin(a) * reach.z * 0.46);
    const mid = from.clone().lerp(end, 0.5).add(V(-Math.cos(a) * H * 0.02, H * 0.012 + up * 0.2, -Math.sin(a) * H * 0.02));
    wood.push({ geometry: limb([arr(from), arr(mid), arr(end)], [r0 * 0.62, r0 * 0.42, r0 * 0.22], { sides: far ? 5 : 7, steps: far ? 3 : 5 }), color: bark });
    main.push([mid, end]);
  }
  if (!far) for (const [at, r] of masses) {
    let best = null;
    for (const [mid, end] of main) for (const p of [mid, end, forkAt]) { const d = p.distanceTo(at); if (p.y < at.y + H * 0.02 && (!best || d < best[0])) best = [d, p]; }
    const from = best ? best[1] : forkAt;
    const mid = from.clone().lerp(at, 0.55).add(V(randomIn(rng, -1, 1) * H * 0.015, -H * 0.012, randomIn(rng, -1, 1) * H * 0.015));
    wood.push({ geometry: limb([arr(from), arr(mid), arr(at.clone().add(V(0, r * 0.2, 0)))], [r0 * 0.21, r0 * 0.14, r0 * 0.05], { sides: 5, steps: 4 }), color: bark });
  }

  const size = H * (far ? 0.2 : 0.145);
  const leaves = crown(masses, centre, reach, { color, rng, cards: (far ? 1.35 : 3.4) / (H * H * clump * clump) * 11, size });
  const g = new THREE.Group();
  g.add(woodMesh(wood), leafMesh(leaves, kind));
  return g;
}

// Three habits, by seed, so a row of shade trees is not one tree four times: a spreading oak, a rounder
// linden and an elm that opens like a vase.
const HABITS = [
  { fork: 0.3, spread: 0.45, deep: 0.33, centreY: 0.665, limbs: 6, trunkR: 0.031, lean: 0.02, clump: 0.135 },
  { fork: 0.33, spread: 0.38, deep: 0.36, centreY: 0.655, limbs: 5, trunkR: 0.028, lean: 0.015, clump: 0.13 },
  { fork: 0.27, spread: 0.44, deep: 0.3, centreY: 0.69, limbs: 7, trunkR: 0.029, lean: 0.03, clump: 0.13 },
];

/** A full-grown shade tree. `detail: 'far'` is a quarter of the cost, for a treeline nobody walks up to. */
export function shadeTree({ height = 22, seed = 4, leafColor = 0x4c7d33, trunkColor = 0x7d6855, detail = 'near' } = {}) {
  return broadleaf({ height, seed, color: leafColor, bark: trunkColor, kind: 'leaf', form: HABITS[Math.abs(Math.round(seed)) % 3], detail });
}

/** Blossom tree: a short trunk, wide low limbs, and a cloud of flowers. */
export function floweringTree({ height = 16, seed = 5, blossomColor = 0xf2a8c4, detail = 'near' } = {}) {
  return broadleaf({
    height, seed, color: blossomColor, bark: 0x705850, kind: 'blossom', detail,
    form: { fork: 0.24, spread: 0.43, deep: 0.3, centreY: 0.66, limbs: 6, trunkR: 0.034, lean: 0.03, clump: 0.135 },
  });
}

/** The Park's landmark maple. A key of its own because HiFi draws `shade-tree` natively, in green. */
export const redMaple = (options = {}) => shadeTree({ height: 30, seed: 10, leafColor: 0xb0442c, trunkColor: 0x8a7866, ...options });

/** A spruce: whorls of boughs that dip and lift at the tip, over a dark heart. */
export function coniferTree({ height: H = 24, seed = 2, needleColor = 0x2f5c3a, detail = 'near' } = {}) {
  const rng = seededRandom(seed * 7919 + 29);
  const far = detail === 'far';
  const R = H * 0.2 + 0.3;
  const wood = [{ geometry: limb([[0, -0.5, 0], [0, H * 0.5, 0], [0, H * 0.985, 0]], (t) => H * 0.024 * (1 - t * 0.95) * (1 + Math.exp(-t * 40) * 0.8), { sides: far ? 6 : 9, steps: 7 }), color: 0x5a4634 }];
  const base = new THREE.Color(needleColor);
  const out = new Sprays();
  const reachAt = (t) => R * Math.pow(1 - t, 0.82) * (1 - 0.18 * Math.exp(-t * 14));
  const whorls = far ? 13 : 19;
  const segs = far ? 2 : 3;
  for (let w = 0; w < whorls; w++) {
    const t = Math.pow(w / whorls, 0.94);
    const y0 = H * (0.1 + t * 0.87);
    const n = Math.max(4, Math.round((far ? 7 : 10) * (1 - t * 0.45)));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + w * 1.1 + randomIn(rng, -0.18, 0.18);
      const len = reachAt(t) * randomIn(rng, 0.86, 1.12) + 0.35;
      const y = y0 + randomIn(rng, -0.03, 0.03) * H * (1 - t * 0.7);
      const fwd = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a));
      const wide = len * (far ? 0.42 : 0.33) + 0.18;
      // Old boughs low down hang, young ones at the top still reach for the light.
      const sag = 0.62 - t * 0.95 + randomIn(rng, -0.12, 0.12), lift = 0.26;
      const row = (s) => fwd.clone().multiplyScalar(len * s).add(V(0, y - len * (sag * Math.pow(s, 1.25) - lift * s * s * s), 0));
      const tone = randomIn(rng, 0.85, 1.16);
      const c = Math.floor(rng() * 2) / 3;
      const u0 = c + 0.004, u1 = c + 1 / 3 - 0.004;
      for (let q = 0; q < segs; q++) {
        const s0 = q / segs, s1 = (q + 1) / segs;
        const p0 = row(s0), p1 = row(s1);
        const shade = (s, edge) => { const f = tone * 2.2 * (0.42 + 0.68 * s - (edge ? 0.06 : 0)); return [base.r * f * (1 + s * 0.3), base.g * f * (1 + s * 0.08), base.b * f]; };
        for (const e of [-1, 1]) {
          const fold = -wide * 0.62;
          const o0 = p0.clone().addScaledVector(side, e * wide).add(V(0, fold, 0)), o1 = p1.clone().addScaledVector(side, e * wide).add(V(0, fold, 0));
          const nrm = (s, edge) => fwd.clone().multiplyScalar(0.55 + s * 0.3).addScaledVector(side, edge ? e * 0.55 : 0).add(V(0, 0.85, 0)).normalize();
          const um = (u0 + u1) / 2, ue = e < 0 ? u0 : u1;
          out.quad([p0, o0, o1, p1], [nrm(s0, 0), nrm(s0, 1), nrm(s1, 1), nrm(s1, 0)], [[um, s0], [ue, s0], [ue, s1], [um, s1]], [shade(s0, 0), shade(s0, 1), shade(s1, 1), shade(s1, 0)]);
        }
      }
    }
  }
  // The heart, so no daylight shows between whorls. It stops well inside the boughs.
  const heart = new THREE.CylinderGeometry(0.05, R * 0.4, H * 0.86, far ? 7 : 10, 5, true);
  const uv = heart.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 2 / 3 + 0.01 + uv.getX(i) * 0.31, 0.02 + uv.getY(i) * 0.96);
  heart.translate(0, H * 0.52, 0);
  tintGeometry(heart, (p) => { const f = 1.7 + 0.5 * (p.y / H); return [base.r * f, base.g * f, base.b * f]; });
  const g = new THREE.Group();
  g.add(woodMesh(wood), leafMesh(mergeParts([{ geometry: heart, keepColor: true }, { geometry: out.geometry(), keepColor: true }]), 'needle', 0.85));
  return g;
}
