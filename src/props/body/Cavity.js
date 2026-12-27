import * as THREE from 'three';
import { mesh, standard, group, seededRandom, relief } from '../../PropKit.js';
import { mergeParts, smoothNoise3 } from '../LoftKit.js';
import { tube, lathe, lin, mix, sstep, tintVertices } from '../../models/ModelKit.js';
import { gridSurface, drawCapillaries, drawBlotches, tilingTexture } from './shared.js';

// THE CHEST A VISITOR STANDS IN. Ribs spring out of the floor on both sides and meet a spine overhead,
// with living tissue stretched between them. It is one enclosing shape described once, by `chamber`, so
// that the wall, the ribs, the spine and the floor's rising edge can never come apart.
//
// Everything in it is COOL (indigo, teal, violet), because every organ standing in front of it is warm.
const HALF_LENGTH = 188, HALF_WIDTH = 150, HEIGHT = 104, RIB_STEP = 34;
const profile = (z) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / HALF_LENGTH), 2.6)), 1 / 2.6);

/** A point on the chamber: `a` runs 0..PI over the arch, `z` along it, `inset` feet in from the wall. */
function chamber(a, z, inset, out) {
  const s = profile(z);
  const rx = Math.max(0.01, HALF_WIDTH * s - inset), ry = Math.max(0.01, HEIGHT * s - inset);
  // A little squarer than an ellipse, so the walls stand up before they lean in.
  const c = Math.cos(a), n = Math.sin(a);
  out[0] = Math.sign(c) * Math.pow(Math.abs(c), 0.86) * rx;
  out[1] = Math.sign(n) * Math.pow(Math.abs(n), 0.92) * ry;
  out[2] = z;
  return out;
}
// Real ribs slope, so each one reaches the floor some way ahead of where it leaves the spine.
const slant = (a) => 15 * Math.pow(Math.abs(Math.cos(a)), 1.4);

const wallTexture = () => tilingTexture(1024, (ctx, w) => {
  ctx.fillStyle = '#8f93c4'; ctx.fillRect(0, 0, w, w);
  drawBlotches(ctx, w, { seed: 61, count: 80, colors: ['#5a4fa0', '#4d8fb8', '#a78fd0', '#6fb7c9'], min: 60, max: 190, alpha: 0.34 });
  // Muscle fibre, running across the gaps between the ribs.
  const rng = seededRandom(62);
  for (let i = 0; i < 520; i++) {
    const x = rng() * w, y = rng() * w, l = 60 + rng() * 170;
    ctx.strokeStyle = rng() < 0.5 ? 'rgba(190,196,240,0.16)' : 'rgba(46,38,98,0.2)';
    ctx.lineWidth = 1 + rng() * 3;
    for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) {
      ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.quadraticCurveTo(x + ox + l * 0.22, y + oy + l * 0.5, x + ox + l * 0.3, y + oy + l); ctx.stroke();
    }
  }
  drawCapillaries(ctx, w, { seed: 63, trees: 5, color: '#5b3f94', width: 12, reach: 0.26, alpha: 0.55 });
  drawCapillaries(ctx, w, { seed: 64, trees: 3, color: '#a9dcf5', glow: '#6fc6ef', width: 6, reach: 0.25, alpha: 0.6 });
});

export function bodyCavity({ seed = 1 } = {}) {
  const g = group();
  const p = [0, 0, 0];
  const LOW = lin(0x4a2f78), MID = lin(0x2f6f9f), TOP = lin(0x8fd6ea);

  const wall = gridSurface(64, 128, (u, v, out) => {
    const a = mix(-0.12, Math.PI + 0.12, u);
    // Even steps along the length would crowd into nothing at the two ends, where the wall curves over.
    const t = mix(-1, 1, v);
    const z = HALF_LENGTH * Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.35));
    const phase = (z - slant(a)) / RIB_STEP;
    const billow = 4.2 * (0.5 - 0.5 * Math.cos(phase * Math.PI * 2)) * Math.min(1, profile(z) * 1.6);
    const n = smoothNoise3(Math.cos(a) * 4 + 9, Math.sin(a) * 4, z * 0.045 + seed) - 0.5;
    chamber(a, z, -billow - n * 5, p);
    out.p = [...p];
    out.uv = [(u * 330) / 78, (z + 200) / 78];
    const h = Math.max(0, p[1]) / HEIGHT;
    const c = h < 0.42 ? LOW.map((q, i) => mix(q, MID[i], sstep(h, 0, 0.42))) : MID.map((q, i) => mix(q, TOP[i], sstep(h, 0.42, 1)));
    // Darkest in the crease beside each rib, brightest where the skin billows and light comes through it.
    const m = mix(0.62, 1.5, billow / 4.2) * (0.9 + n * 0.5);
    out.c = c.map((q) => q * m);
  }, { facing: [0, 30, 0] });
  const wallMesh = new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ map: wallTexture(), vertexColors: true }));
  g.add(wallMesh);

  const parts = [];
  const BONE_LOW = lin(0x8d86b8), BONE = lin(0xd5d6ec), BONE_TOP = lin(0xf1f5fb);
  const boneTint = (x, y, z) => {
    const h = Math.min(1, Math.max(0, y) / HEIGHT);
    const n = 0.9 + smoothNoise3(x * 0.16, y * 0.16, z * 0.3) * 0.2;
    const c = h < 0.5 ? BONE_LOW.map((q, i) => mix(q, BONE[i], sstep(h, 0, 0.5))) : BONE.map((q, i) => mix(q, BONE_TOP[i], sstep(h, 0.5, 1)));
    return c.map((q) => q * n);
  };
  const tinted = (geometry) => {
    const P = geometry.attributes.position, col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) col.set(boneTint(P.getX(i), P.getY(i), P.getZ(i)), i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geometry;
  };
  for (let k = -5; k <= 5; k++) {
    const z0 = k * RIB_STEP;
    if (profile(z0) < 0.42) continue;
    for (const side of [0, 1]) {
      const pts = [], radii = [];
      for (let i = 0; i <= 13; i++) {
        const f = i / 13;
        const a = mix(-0.05, Math.PI / 2 - 0.035, f);
        const z = z0 + slant(a);
        chamber(side ? Math.PI - a : a, z, 2.2 + 1.6 * f, p);
        pts.push([...p]);
        // Broad where it is rooted in the floor, slim along its length, and headed where it meets the spine.
        radii.push(1.75 + 2.6 * Math.pow(1 - f, 7) + 0.9 * sstep(f, 0.86, 1));
      }
      parts.push({ geometry: tinted(tube(pts, radii, { sides: 10, steps: 34, section: () => [1.35, 0.85] })), keepColor: true });
    }
  }
  // The spine: a body and a disc for every half step, with wings the ribs run into.
  const drum = [[0, -5.4], [4.2, -5.4], [5.1, -4.8], [4.1, -2.4], [3.8, 0], [4.1, 2.4], [5.1, 4.8], [4.2, 5.4], [0, 5.4]];
  const disc = [[0, -1.6], [4.0, -1.6], [4.9, 0], [4.0, 1.6], [0, 1.6]];
  const DISC = lin(0x7fe0ee);
  for (let k = -10; k <= 10; k++) {
    const z = k * (RIB_STEP / 2);
    if (profile(z) < 0.35) continue;
    chamber(Math.PI / 2, z, 6.5, p);
    const y = p[1];
    chamber(Math.PI / 2, z + 1, 6.5, p);
    const pitch = Math.atan2(y - p[1], 1);
    parts.push({ geometry: tinted(placedAt(lathe(drum, 18), [0, y, z], pitch)), keepColor: true });
    for (const side of [-1, 1]) {
      const wing = tube([[side * 2.5, 0, 0], [side * 7, 1.4, 0.6], [side * 11.5, 0.6, 1.4]], [2.0, 1.5, 1.7], { sides: 9, steps: 8 });
      parts.push({ geometry: tinted(placedAt(wing, [0, y, z], 0, true)), keepColor: true });
    }
    chamber(Math.PI / 2, z + RIB_STEP / 4, 6.5, p);
    const d = placedAt(lathe(disc, 18), [0, p[1], z + RIB_STEP / 4], pitch);
    const col = new Float32Array(d.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) col.set(DISC, i);
    d.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push({ geometry: d, keepColor: true });
  }
  const bones = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.5, emissive: 0x3a3f78, emissiveIntensity: 0.55 }));
  bones.castShadow = bones.receiveShadow = false;
  g.add(bones);

  // Scenery. A click on the wall must not open a panel for the whole chest.
  g.traverse((o) => { if (o.isMesh) o.raycast = () => {}; });
  return g;
}

// A lathe stands along Y, and a spine lies along Z.
function placedAt(geometry, [x, y, z], pitch, upright = false) {
  if (!upright) geometry.rotateX(Math.PI / 2 + pitch);
  geometry.translate(x, y, z);
  return geometry;
}

// ---------------------------------------------------------------------------------------------
// The floor: a sheet of living tissue with capillaries glowing in it, rising into folds at the walls
// ---------------------------------------------------------------------------------------------
export function tissueFloor({ seed = 3 } = {}) {
  const PATCH = 46; // feet to one tile
  const A = lin(0x4d4a8c), B = lin(0x7f69ae), C = lin(0x2f4f86), RIM = lin(0xc0578f);
  const geometry = gridSurface(150, 40, (u, v, out) => {
    const a = u * Math.PI * 2;
    const r = Math.pow(v, 0.8);
    // The same outline as the chamber, a little past its wall so that the two cross out of sight.
    const c = Math.cos(a), s = Math.sin(a);
    const x0 = Math.sign(c) * Math.pow(Math.abs(c), 0.8) * HALF_WIDTH * 1.04, z0 = Math.sign(s) * Math.pow(Math.abs(s), 0.8) * HALF_LENGTH * 1.02;
    const x = x0 * r, z = z0 * r;
    const rise = sstep(r, 0.8, 1);
    const folds = 0.55 + 0.45 * Math.sin(a * 31 + Math.sin(a * 7) * 2.4) * Math.sin(r * 38 + a * 5);
    const y = 0.06 + rise * rise * 17 * folds;
    out.p = [x, y, z];
    out.uv = [x / PATCH, z / PATCH]; out.wrapU = 0;
    const n = smoothNoise3(x * 0.028 + seed, 1.7, z * 0.028), m = smoothNoise3(x * 0.07, 5.1 + seed, z * 0.07);
    let q = A.map((k, i) => mix(k, B[i], sstep(n, 0.35, 0.75)));
    q = q.map((k, i) => mix(k, C[i], sstep(m, 0.55, 0.85) * 0.7));
    q = q.map((k, i) => mix(k, RIM[i], rise * 0.5 * folds));
    out.c = q;
  }, { closedU: true, facing: [0, 60, 0] });

  // Cells packed like paving, near white so that the vertex colours stay in charge of the hue.
  const skin = tilingTexture(1024, (ctx, w) => {
    ctx.fillStyle = '#e4e2f0'; ctx.fillRect(0, 0, w, w);
    drawBlotches(ctx, w, { seed: 71, count: 90, colors: ['#b7a9d8', '#ffffff', '#c6d6ee', '#d9b3cf'], min: 40, max: 150, alpha: 0.4 });
    const rng = seededRandom(72);
    const N = 22, step = w / N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5 + (j % 2) * 0.5 + (rng() - 0.5) * 0.3) * step, y = (j + 0.5 + (rng() - 0.5) * 0.3) * step;
      const r = step * (0.42 + rng() * 0.12), k = rng();
      for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) {
        if (x + ox < -r || x + ox > w + r || y + oy < -r || y + oy > w + r) continue;
        ctx.beginPath(); ctx.ellipse(x + ox, y + oy, r, r * 0.86, k * 3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(70,52,120,0.26)'; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${0.05 + k * 0.1})`; ctx.fill();
        ctx.beginPath(); ctx.arc(x + ox + r * 0.1, y + oy, r * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(110,70,150,0.22)'; ctx.fill();
      }
    }
  });
  const glow = tilingTexture(1024, (ctx, w) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, w);
    drawCapillaries(ctx, w, { seed: 73, trees: 3, color: '#e0507f', glow: '#ff3d77', width: 8, reach: 0.24 });
    drawCapillaries(ctx, w, { seed: 74, trees: 3, color: '#4a9fd8', glow: '#3a9dff', width: 7, reach: 0.24 });
  });
  const floor = mesh(geometry, standard({
    map: skin, vertexColors: true, roughness: 0.48, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 0.42,
    ...relief('hide', { seed: 75, repeat: 1, strength: 0.22 }),
  }));
  floor.castShadow = false;
  floor.raycast = () => {};
  return group(floor);
}

// ---------------------------------------------------------------------------------------------
// Set dressing for the edges: cilia, the soft fingers that line an airway
// ---------------------------------------------------------------------------------------------
export function ciliaBank({ radius = 118, from = 0, to = 90, count = 60, depth = 16, height = 15, seed = 5, base = 0x4b2f86, tip = 0x67e3ee } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  const A = lin(base), B = lin(tip);
  for (let i = 0; i < count; i++) {
    const a = THREE.MathUtils.degToRad(mix(from, to, (i + rng()) / count));
    const r = radius + (rng() - 0.3) * depth;
    // An oval, like the room: wider along z than across it.
    const x = Math.sin(a) * r, z = Math.cos(a) * r * 1.22;
    const h = height * (0.45 + rng() * 0.75), bend = 1.5 + rng() * 3.5, w = 0.55 + rng() * 0.5;
    const pts = [[x, -0.5, z], [x + bend * 0.12, h * 0.4, z], [x + bend * 0.5, h * 0.75, z + bend * 0.2], [x + bend, h, z + bend * 0.3]];
    const g = tube(pts, [w * 1.5, w, w * 0.8, w * 0.62], { sides: 6, steps: 8, round: 2 });
    const P = g.attributes.position, col = new Float32Array(P.count * 3);
    for (let k = 0; k < P.count; k++) {
      const t = sstep(P.getY(k) / h, 0.05, 1), m = 0.75 + t * 0.7;
      col.set([mix(A[0], B[0], t) * m, mix(A[1], B[1], t) * m, mix(A[2], B[2], t) * m], k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push({ geometry: g, keepColor: true });
  }
  const m = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.42, emissive: 0x2a2f70, emissiveIntensity: 0.7 }));
  m.castShadow = false;
  m.raycast = () => {};
  return group(m);
}

// ---------------------------------------------------------------------------------------------
// What an exhibit grows out of, in place of a museum plinth
// ---------------------------------------------------------------------------------------------
export function tissueMound({ radius = 8, height = 2, accent = '#5fc9dd', color = 0x6a4aa6, seed = 1, stalk = null } = {}) {
  const LOW = lin(color).map((c) => c * 0.5), HIGH = lin(color), ACC = lin(accent);
  const g = group();
  const RING = 0.74;
  const wide = (a) => 1 + 0.03 * Math.sin(a * 3 + seed) + 0.018 * Math.sin(a * 7 + seed * 2.3);
  // A cushion: nearly flat on top, rolling over to the floor, with a shallow groove the vessel lies in.
  const lift = (r, a) => {
    const n = smoothNoise3(Math.cos(a) * r * 3 + seed, 4, Math.sin(a) * r * 3) - 0.5;
    return height * (Math.pow(Math.max(0, 1 - Math.pow(r, 3.4)), 0.62) * (1 + n * 0.16) - 0.1 * Math.exp(-(((r - RING) / 0.05) ** 2))) - 0.1 * r ** 8;
  };
  const skin = gridSurface(54, 20, (u, v, out) => {
    const a = u * Math.PI * 2, r = Math.pow(v, 0.72), w = wide(a) * radius;
    out.p = [Math.cos(a) * r * w, lift(r, a), Math.sin(a) * r * w];
    out.uv = [Math.cos(a) * r * 2, Math.sin(a) * r * 2]; out.wrapU = 0;
    const n = smoothNoise3(Math.cos(a) * r * 5 + seed, 9, Math.sin(a) * r * 5);
    const near = Math.exp(-(((r - RING) / 0.1) ** 2));
    out.c = LOW.map((k, i) => mix(mix(HIGH[i], k, sstep(r, 0.5, 1)) * (0.75 + n * 0.5), ACC[i], near * 0.5));
  }, { closedU: true, facing: [0, 200, 0] });
  const parts = [{ geometry: skin, keepColor: true }];
  if (stalk) {
    // What an organ is carried on: a stem of the same tissue, grown up round the model's own metal rod.
    const { height: h, r = 1, x = 0, z = 0 } = stalk, y0 = height * 0.7;
    const stem = lathe([[0, y0], [r * 3, y0], [r * 1.9, y0 + (h - y0) * 0.12], [r * 1.25, y0 + (h - y0) * 0.34], [r, y0 + (h - y0) * 0.66], [r * 1.2, h - 0.4 * r], [r * 0.8, h], [0, h + 0.1 * r]], 22);
    tintVertices(stem, (px, y, pz, c) => { const t = sstep(y, y0, h); for (let i = 0; i < 3; i++) c[i] = mix(HIGH[i] * 0.85, ACC[i] * 0.8, t * 0.6); });
    parts.push({ geometry: stem, keepColor: true, position: [x, 0, z] });
  }
  const body = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.34, ...relief('stone', { seed: 81, repeat: 3, strength: 0.12 }) }));
  body.castShadow = false;
  g.add(body);

  // One glowing vessel lying in the groove, in the colour of the exhibit's body system.
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, w = wide(a) * radius * RING;
    pts.push(new THREE.Vector3(Math.cos(a) * w, lift(RING, a) + radius * 0.008, Math.sin(a) * w));
  }
  const ring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 72, Math.max(0.09, radius * 0.013), 6, true);
  const glow = new THREE.Mesh(ring, standard({ color: 0x101018, emissive: new THREE.Color(accent), emissiveIntensity: 1.15, roughness: 0.4 }));
  glow.material.userData.isGlow = true;
  g.add(glow);
  return g;
}
