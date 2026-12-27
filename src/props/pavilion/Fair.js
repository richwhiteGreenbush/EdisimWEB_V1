// The fair outside the great hall: an avenue with a long pool down it, a booth for everything Edusim can do,
// and the gate a visitor came in by.
import * as THREE from 'three';
import { group, mesh, standard, canvasTexture, seededRandom, randomIn } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { lathe } from '../../models/ModelKit.js';
import { waterMaterial } from '../park/Stonework.js';
import { reducedMotion } from '../../Settings.js';
import { bar } from './Hall.js';
import { FAIR, FONT, TAU, Works, archLine, drawIcon, fit, fitLines, painted, rounded, scenery, signFace } from './shared.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const bulbs = (K, points, r = 0.17) => { for (const p of points) K.add('glow', new THREE.OctahedronGeometry(r * 1.1, 1), FAIR.bulb, p); };
const row = (a, b, n) => Array.from({ length: n }, (_, i) => a.map((v, k) => v + ((b[k] - v) * i) / (n - 1)));

// ---------------------------------------------------------------------------------------------------------
// Water in the air: beads on their own arcs, one mesh for all of them.
// ---------------------------------------------------------------------------------------------------------
export function sprayOf(jets, { drops = 12, gravity = 10.6, size = 0.12, color = 0xf4fbfd, seed = 5 } = {}) {
  // jets: { at: [x, y, z], out: [vx, vy, vz], life }
  const rng = seededRandom(seed), bead = new THREE.IcosahedronGeometry(1, 0), bp = bead.attributes.position, N = bp.count;
  const list = [];
  for (const j of jets) for (let i = 0; i < drops; i++) list.push({ ...j, phase: i / drops + rng() * 0.04, r: size * randomIn(rng, 0.7, 1.25), w: [randomIn(rng, -0.12, 0.12), randomIn(rng, -0.2, 0.2), randomIn(rng, -0.12, 0.12)] });
  const pos = new Float32Array(list.length * N * 3), nor = new Float32Array(pos.length), box3 = new THREE.Box3();
  list.forEach((d, i) => { for (let v = 0; v < N; v++) { const o = (i * N + v) * 3; nor[o] = bp.getX(v); nor[o + 1] = bp.getY(v); nor[o + 2] = bp.getZ(v); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  for (const j of jets) box3.expandByPoint(new THREE.Vector3(...j.at));
  box3.expandByScalar(8);
  g.boundingSphere = box3.getBoundingSphere(new THREE.Sphere());
  const m = mesh(g, standard({ color, emissive: 0xcfe9f2, emissiveIntensity: 0.45, roughness: 0.25 }));
  m.castShadow = false; m.receiveShadow = false;
  const place = (time) => {
    list.forEach((d, i) => {
      const t = ((time / d.life + d.phase) % 1) * d.life, s = d.r * (1 + t * 0.3);
      const x = d.at[0] + (d.out[0] + d.w[0]) * t, y = d.at[1] + (d.out[1] + d.w[1]) * t - gravity * t * t, z = d.at[2] + (d.out[2] + d.w[2]) * t;
      for (let v = 0; v < N; v++) { const o = (i * N + v) * 3; pos[o] = x + bp.getX(v) * s; pos[o + 1] = y + bp.getY(v) * s * 1.3; pos[o + 2] = z + bp.getZ(v) * s; }
    });
    g.attributes.position.needsUpdate = true;
  };
  place(0.3);
  return { mesh: m, place };
}

// ---------------------------------------------------------------------------------------------------------
// The avenue. Its origin is on the ground at the middle; it runs from the hall (-Z) to the gate (+Z).
// ---------------------------------------------------------------------------------------------------------
const paving = () => {
  const t = canvasTexture(512, 512, (ctx, w) => {
    const rng = seededRandom(12), s = w / 8;
    ctx.fillStyle = '#b9ab90'; ctx.fillRect(0, 0, w, w);
    // Herringbone would crawl at a distance: big square setts, each its own shade, four to a panel.
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = 222 + Math.floor(rng() * 33), warm = Math.floor(rng() * 10); ctx.fillStyle = `rgb(${k},${k - 6 - warm},${k - 18 - warm})`; rounded(ctx, i * s + 1, j * s + 1, s - 2, s - 2, 4); ctx.fill(); }
    ctx.fillStyle = 'rgba(120,96,66,0.10)'; for (let i = 0; i < 260; i++) ctx.fillRect(rng() * w, rng() * w, 2 + rng() * 5, 2 + rng() * 4);
    ctx.strokeStyle = 'rgba(166,112,72,0.4)'; ctx.lineWidth = 7; ctx.strokeRect(3, 3, w - 6, w - 6);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export const AVENUE = { length: 132, half: 31, pool: [-50, 4], poolHalf: 8.6, masts: 13.4 };

/** `banners` is [{ title, accent, number }], hung from the masts beside the pool: odd ones left, even right. */
export function fairAvenue({ banners = [], carpet = '#a32c3f' } = {}) {
  const g = group();
  const { length, half, pool: [z0, z1], poolHalf: ph } = AVENUE, end = length / 2;
  const slab = (x0, x1, a, b) => { const p = new THREE.PlaneGeometry(x1 - x0, b - a).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.06, (a + b) / 2); const q = p.attributes.position, uv = p.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / 12, q.getZ(i) / 12); return p; };
  const stone = mesh(mergeParts([slab(-half, -14.6, z0 - 2, z1 + 2), slab(14.6, half, z0 - 2, z1 + 2), slab(-half, half, -end, z0 - 2), slab(-half, half, z1 + 2, end)].map((geometry) => ({ geometry, color: 0xffffff }))), standard({ map: paving(), color: 0xf0dfc2, roughness: 0.85 }));
  stone.castShadow = false;
  g.add(stone);

  const K = new Works();
  // Kerbs along every edge of it.
  for (const s of [-1, 1]) {
    K.add('plaster', box(0.7, 0.5, length), FAIR.cream, [s * (half + 0.3), 0.12, 0]);
    K.add('plaster', box(0.5, 0.36, z1 - z0 + 4), FAIR.cream, [s * 14.6, 0.1, (z0 + z1) / 2]);
  }
  // The pool: a raised rim, gilt along its lip, with round ends would cost a curve nobody can see from here.
  const mid = (z0 + z1) / 2, len = z1 - z0;
  for (const s of [-1, 1]) {
    K.add('plaster', box(1.5, 1.1, len + 1.5), FAIR.ivory, [s * (ph + 0.75), 0.5, mid]);
    K.add('plaster', box(1.9, 0.22, len + 3.4), FAIR.cream, [s * (ph + 0.75), 1.14, mid]);
    K.add('metal', box(0.14, 0.14, len), FAIR.gold, [s * (ph - 0.02), 0.98, mid]);
    const z = s > 0 ? z1 + 0.75 : z0 - 0.75;
    K.add('plaster', box(ph * 2 + 1.5, 1.1, 1.5), FAIR.ivory, [0, 0.5, z]);
    K.add('plaster', box(ph * 2 + 1.5, 0.22, 1.9), FAIR.cream, [0, 1.14, z]);
    for (const e of [-1, 1]) { // an urn at each corner
      K.add('plaster', box(2.4, 1.9, 2.4), FAIR.ivory, [e * (ph + 0.75), 0.95, z]);
      K.add('metal', lathe([[0, 0], [0.8, 0], [0.8, 0.25], [0.35, 0.6], [0.45, 1], [1.2, 1.8], [1.35, 2.5], [1.15, 2.9], [0, 2.9]], 14), FAIR.gold, [e * (ph + 0.75), 1.9, z]);
      K.add('leaf', new THREE.IcosahedronGeometry(1.25, 2).scale(1, 0.8, 1), FAIR.hedge, [e * (ph + 0.75), 5.2, z]);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; K.add('leaf', new THREE.IcosahedronGeometry(0.27, 1).scale(1, 0.72, 1), [FAIR.rose, 0xffd23c, FAIR.white][i % 3], [e * (ph + 0.75) + Math.sin(a) * 1.05, 5.45 + (i % 2) * 0.4, z + Math.cos(a) * 1.05]); }
    }
  }
  const water = mesh(new THREE.PlaneGeometry(ph * 2, len).rotateX(-Math.PI / 2).translate(0, 0.86, mid), waterMaterial({ color: 0x86d0dd, repeat: [3, 9] }));
  water.castShadow = false;
  g.add(water);

  // Between the pool and the paving: a clipped hedge and a ribbon of flowers in the colours of the banners.
  const rng = seededRandom(41);
  for (const s of [-1, 1]) {
    K.add('leaf', box(1, 1.5, len - 2), FAIR.hedge, [s * 13.9, 0.7, mid]);
    for (let i = 0; i < 230; i++) {
      const z = z0 + 1 + rng() * (len - 2), k = Math.floor(((z - z0) / len) * 5) * 2 + (s > 0 ? 1 : 0), c = new THREE.Color(banners[k]?.accent || '#d1495b');
      if (i % 3 === 0) c.lerp(new THREE.Color(0xffffff), 0.65);
      K.add('leaf', new THREE.IcosahedronGeometry(randomIn(rng, 0.17, 0.33), 1).scale(1, 0.8, 1), c, [s * randomIn(rng, 11, 13), randomIn(rng, 0.35, 0.72), z]);
    }
    K.add('leaf', box(2.6, 0.5, len - 1.4), 0x4d7f37, [s * 12, 0.1, mid]);
  }

  // The masts, with a lamp on each and a world's banner hung from it.
  const at = [];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) at.push({ x: s * AVENUE.masts, z: z1 - 3 - i * 11.6, s });
  for (const { x, z, s } of at) {
    K.add('plaster', lathe([[0, 0], [0.75, 0], [0.75, 0.9], [0.5, 1.2], [0.28, 1.7], [0.2, 16.6], [0, 16.6]], 12), FAIR.white, [x, 0, z]);
    for (const y of [1.3, 7, 16.4]) K.add('metal', new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12), FAIR.gold, [x, y, z]);
    for (const y of [15.8, 7.3]) K.add('metal', new THREE.CylinderGeometry(0.09, 0.09, 4.2, 8).rotateZ(Math.PI / 2), FAIR.gold, [x + s * 2, y, z]);
    K.add('metal', new THREE.SphereGeometry(0.2, 8, 6), FAIR.gold, [x + s * 4.1, 15.8, z]);
    K.add('glow', new THREE.SphereGeometry(0.66, 14, 10), 0xfff1cc, [x, 17.4, z]);
    K.add('metal', lathe([[0, 0], [0.5, 0], [0.3, 0.3], [0.1, 0.8], [0, 0.9]], 10), FAIR.gold, [x, 18, z]);
  }

  // In front of the gate, where a visitor stands: a compass rose with a point for each world.
  const lay = (geometry, y, color) => K.add('paint', geometry.rotateX(-Math.PI / 2), color, [0, y, 30]);
  lay(new THREE.RingGeometry(9.4, 10.2, 64), 0.09, FAIR.deep); lay(new THREE.RingGeometry(10.2, 10.6, 64), 0.095, FAIR.gold); lay(new THREE.CircleGeometry(9.4, 64), 0.08, FAIR.ivory);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, c = new THREE.Color(banners[i]?.accent || '#d1495b'), p = (r, b) => new THREE.Vector2(Math.sin(b) * r, Math.cos(b) * r);
    lay(new THREE.ShapeGeometry(new THREE.Shape([p(0.8, a), p(3.6, a - 0.29), p(9, a)].reverse())), 0.1, c);
    lay(new THREE.ShapeGeometry(new THREE.Shape([p(0.8, a), p(9, a), p(3.6, a + 0.29)].reverse())), 0.1, c.clone().lerp(new THREE.Color(0xffffff), 0.35));
  }
  lay(new THREE.CircleGeometry(1.5, 30), 0.11, FAIR.gold);
  void carpet;
  K.into(g, { shadows: ['plaster'] });

  // Ten banners from one painted sheet, hanging and swaying a little.
  const BW = 3.3, BH = 7.7, CELL = 205;
  const sheet = painted(CELL * 5, 960, (ctx, w, h) => {
    banners.slice(0, 10).forEach((b, i) => {
      const x = (i % 5) * CELL, y = Math.floor(i / 5) * (h / 2), H = h / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, CELL, H); ctx.clip();
      ctx.fillStyle = b.accent; ctx.fillRect(x, y, CELL, H);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.moveTo(x + CELL / 2, y + 120); ctx.arc(x + CELL / 2, y + 120, 600, (k / 14) * TAU, ((k + 0.5) / 14) * TAU); ctx.fill(); }
      ctx.fillStyle = '#f6cf6a'; ctx.fillRect(x, y, 9, H); ctx.fillRect(x + CELL - 9, y, 9, H); ctx.fillRect(x, y, CELL, 12); ctx.fillRect(x, y + H - 12, CELL, 12);
      ctx.fillStyle = '#fffdf5'; ctx.beginPath(); ctx.arc(x + CELL / 2, y + 120, 70, 0, TAU); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = b.accent; ctx.font = `700 ${b.number > 9 ? 88 : 104}px ${FONT}`; ctx.fillText(String(b.number), x + CELL / 2, y + 126);
      ctx.fillStyle = '#ffffff';
      const t = fitLines(ctx, b.title, CELL - 34, 220, 58, { weight: 700, leading: 1.06 });
      t.lines.forEach((l, k) => ctx.fillText(l, x + CELL / 2, y + 312 + (k - (t.lines.length - 1) / 2) * t.leading));
      ctx.restore();
    });
  });
  const ROWS = 6, pos = [], uv = [], idx = [];
  at.forEach(({ x, z, s }, i) => {
    // The first world is the nearest on the left, the second the nearest on the right.
    for (const face of [1, -1]) {
      const o = pos.length / 3;
      for (let j = 0; j <= ROWS; j++) for (const e of [0, 1]) {
        const u = face > 0 ? e : 1 - e;
        pos.push(x + s * 2.1 + (e - 0.5) * BW, 15.6 - (j / ROWS) * BH, z + face * 0.03);
        uv.push(((i % 5) + 0.01 + u * 0.98) / 5, 1 - (Math.floor(i / 5) + 0.005 + (j / ROWS) * 0.99) / 2);
      }
      for (let j = 0; j < ROWS; j++) { const a = o + j * 2; if (face > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  });
  const cloth = new THREE.BufferGeometry(), rest = Float32Array.from(pos);
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  cloth.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  cloth.setIndex(idx); cloth.computeVertexNormals();
  cloth.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 11, mid), 44);
  const flags = signFace(cloth, sheet, 0.42);
  g.add(flags);
  const sway = (time) => {
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) { const down = (15.6 - rest[i * 3 + 1]) / BH, x = rest[i * 3]; p.setZ(i, rest[i * 3 + 2] + Math.sin(time * 1.7 + x * 0.5 + rest[i * 3 + 2] * 0.3) * 0.42 * down * down); p.setX(i, x + Math.sin(time * 1.1 + rest[i * 3 + 2]) * 0.1 * down); }
    p.needsUpdate = true;
  };

  // Two rows of jets that meet over the middle of the pool.
  const jets = [];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) jets.push({ at: [s * (ph - 0.7), 0.95, z0 + 4 + i * ((len - 8) / 8)], out: [-s * 6.1, 12.4, 0], life: 1.18 });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; jets.push({ at: [0, 0.95, z0 + 9 + i * ((len - 18) / 3)], out: [Math.sin(a) * 0.5, 16.2, Math.cos(a) * 0.5], life: 1.52 }); }
  const spray = sprayOf(jets, { drops: 15, size: 0.075 });
  g.add(spray.mesh);
  let time = 0.4;
  const slide = [water.material.map, water.material.bumpMap];
  g.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    time += dt;
    spray.place(time); sway(time);
    for (const t of slide) { t.offset.x = (time * 0.02) % 1; t.offset.y = (time * 0.03) % 1; }
  } };
  sway(0.6);
  return scenery(g);
}

// ---------------------------------------------------------------------------------------------------------
// The booths
// ---------------------------------------------------------------------------------------------------------
// One roof, many shapes: a rounded rectangle carried up by a profile that says how wide it still is at each
// height, in stripes.
const PROFILE = {
  tent: { rise: 9, at: (t) => (1 - t) ** 1.75 * 0.97 + 0.03 * (1 - t) },
  dome: { rise: 7.4, at: (t) => Math.sqrt(Math.max(0, 1 - t * t)) },
  onion: { rise: 11.5, at: (t) => { const k = [1, 1.1, 1.13, 1.05, 0.86, 0.6, 0.36, 0.19, 0.09, 0.035, 0], x = t * 10, i = Math.min(9, Math.floor(x)); return k[i] + (k[i + 1] - k[i]) * (x - i); } },
  bell: { rise: 9.5, at: (t) => 1 - (t * t * (3 - 2 * t)) * 0.86 - 0.14 * t ** 3 },
  crown: { rise: 10, at: (t) => (t < 0.42 ? 1 - t * 0.95 : t < 0.5 ? 0.6 + (0.5 - t) * 0.1 : (1 - (t - 0.5) / 0.5) ** 0.7 * 0.6) },
};
function canopy(kind, w, d, colors, { gores = 16, rows = 14 } = {}) {
  const { rise, at } = PROFILE[kind] || PROFILE.tent, pos = [], col = [], n = gores * 3;
  const ring = (t) => {
    const k = at(t), round = 0.34 + 0.66 * Math.min(1, t * 1.7); // square at the eaves, round by the top
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * TAU, s = Math.sin(a), c = Math.cos(a), sq = 1 / Math.max(Math.abs(s), Math.abs(c)), r = (1 - round) * Math.min(sq, 1.28) + round;
      // Gores bulge a little between their seams.
      const belly = 1 + 0.035 * Math.abs(Math.sin((i / 3) * Math.PI)) * (k > 0.05 ? 1 : 0);
      return [s * r * (w / 2) * k * belly, t * rise, c * r * (d / 2) * k * belly];
    });
  };
  const C = colors.map((c) => new THREE.Color(c));
  for (let j = 0; j < rows; j++) {
    const A = ring(j / rows), B = ring((j + 1) / rows);
    for (let i = 0; i < n; i++) { const c = C[Math.floor(i / 3) % C.length]; pos.push(...A[i], ...A[i + 1], ...B[i + 1], ...A[i], ...B[i + 1], ...B[i]); for (let v = 0; v < 6; v++) col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return { geometry: g, rise };
}
// A scalloped valance along a straight edge, stripe by stripe. Faces +Z.
function valance(width, drop, colors, n) {
  const w = width / n, parts = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, -drop * 0.55); s.absarc(0, -drop * 0.55, w / 2, Math.PI, TAU, false); s.lineTo(w / 2, 0); s.closePath();
    parts.push({ geometry: new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 7 }).translate(-width / 2 + (i + 0.5) * w, 0, 0), color: colors[i % colors.length] });
  }
  return mergeParts(parts);
}

/**
 * A booth: `name` over it, the menu's own `icon` with its `button` name and `tint`, and `steps` painted on the back wall.
 * Open at the front (+Z), 20 feet wide and 13 deep; the middle of its floor is clear for something to show.
 */
export function fairBooth({ name = 'Build', icon = 'build', button = 'Build', tint = '#ffc46b', steps = [], accent = '#d1495b', second = '#fff6e2', roof = 'tent' } = {}) {
  const g = group(), K = new Works(), W = 20, D = 13, EAVE = 10.4;
  K.add('paint', box(W + 1.2, 0.36, D + 1.2), FAIR.cream, [0, 0, 0]);
  K.add('paint', box(W + 0.3, 0.12, D + 0.3), 0xb98a55, [0, 0.2, 0]);
  const post = lathe([[0, 0], [0.62, 0], [0.62, 0.8], [0.45, 1.1], [0.3, 1.5], [0.27, 5], [0.4, 5.15], [0.4, 5.5], [0.27, 5.65], [0.25, 9.3], [0.42, 9.6], [0.55, 10.2], [0, 10.2]], 14);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    K.add('plaster', post, FAIR.white, [x * (W / 2 - 0.5), 0.2, z * (D / 2 - 0.5)]);
    K.add('metal', new THREE.CylinderGeometry(0.44, 0.44, 0.2, 14), FAIR.gold, [x * (W / 2 - 0.5), 5.52, z * (D / 2 - 0.5)]);
  }
  // Back and side walls, panelled in the booth's own colour.
  K.add('paint', box(W - 1, 9.8, 0.4), accent, [0, 5.1, -D / 2 + 0.5]);
  for (const s of [-1, 1]) { K.add('paint', box(0.3, 3, D - 1.6), accent, [s * (W / 2 - 0.5), 1.7, 0]); K.add('plaster', box(0.6, 0.24, D - 1.2), FAIR.cream, [s * (W / 2 - 0.5), 3.3, 0]); }
  K.add('plaster', box(W + 0.4, 0.7, 0.5), FAIR.ivory, [0, EAVE + 0.2, D / 2 - 0.4]); K.add('plaster', box(W + 0.4, 0.7, 0.5), FAIR.ivory, [0, EAVE + 0.2, -D / 2 + 0.4]);
  for (const s of [-1, 1]) K.add('plaster', box(0.5, 0.7, D), FAIR.ivory, [s * (W / 2 - 0.1), EAVE + 0.2, 0]);
  const colors = [accent, second], c = canopy(roof, W + 2.4, D + 2.4, colors);
  K.add('cloth', c.geometry, 0xffffff, [0, EAVE + 0.5, 0], null, { keepColor: true });
  K.add('cloth', valance(W + 2, 1.9, colors, 13), 0xffffff, [0, EAVE + 0.55, D / 2 + 1.05], null, { keepColor: true });
  for (const s of [-1, 1]) K.add('cloth', valance(D + 2, 1.9, colors, 9), 0xffffff, [s * (W / 2 + 1.1), EAVE + 0.55, 0], [0, (s * Math.PI) / 2, 0], { keepColor: true });
  const top = EAVE + 0.5 + c.rise;
  K.add('metal', lathe([[0, -0.4], [0.55, -0.3], [0.7, 0.2], [0.35, 0.7], [0.5, 1.2], [0.25, 1.7], [0.1, 3.2], [0, 3.3]], 14), FAIR.gold, [0, top, 0]);
  bulbs(K, row([-W / 2 + 0.3, EAVE - 0.35, D / 2 - 0.1], [W / 2 - 0.3, EAVE - 0.35, D / 2 - 0.1], 15), 0.19);

  // The sign over the front: the real button's picture on a disc, and the name.
  const sy = EAVE + 3.1, sz = D / 2 + 2.3; // clear of the roundest roof
  K.add('metal', box(15.4, 3.1, 0.3), FAIR.gold, [0, sy, sz - 0.24]);
  K.add('metal', new THREE.CylinderGeometry(2.35, 2.35, 0.34, 34).rotateX(Math.PI / 2), FAIR.gold, [-6.1, sy, sz - 0.1]);
  for (const x of [-5, 5]) K.add('metal', box(0.3, 0.3, 3), FAIR.brass, [x, EAVE + 1.3, sz - 1.7]);
  bulbs(K, [...row([-7.4, sy + 1.62, sz], [7.4, sy + 1.62, sz], 17), ...row([-7.4, sy - 1.62, sz], [7.4, sy - 1.62, sz], 17)], 0.14);
  K.into(g, { shadows: ['cloth', 'paint'] });

  const CW = 1200, SIGN = 232, POST = 560;
  const art = painted(CW, SIGN + POST, (ctx, w, h, again) => {
    // The name board: 14.8 x 2.86 feet of it.
    ctx.fillStyle = '#16202e'; ctx.fillRect(0, 0, w, SIGN);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 12); ctx.fillRect(0, SIGN - 12, w, 12);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe9b3';
    fit(ctx, name, 840, 132); ctx.fillText(name, 740, SIGN / 2 + 8);
    // The poster.
    ctx.translate(0, SIGN);
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, w, POST);
    ctx.strokeStyle = accent; ctx.lineWidth = 14; ctx.strokeRect(16, 16, w - 32, POST - 32);
    ctx.fillStyle = '#4a5568'; ctx.font = `600 38px ${FONT}`; ctx.fillText('Press this button', 226, 84);
    rounded(ctx, 76, 126, 300, 330, 54); ctx.fillStyle = '#1e2a3a'; ctx.fill();
    rounded(ctx, 84, 130, 284, 312, 48); ctx.fillStyle = tint; ctx.fill();
    drawIcon(ctx, icon, 118, 146, 216, again);
    ctx.fillStyle = '#1e2a3a'; fit(ctx, button, 256, 62); ctx.fillText(button, 226, 400);
    ctx.textAlign = 'left';
    const rowH = (POST - 96) / Math.max(1, steps.length);
    steps.forEach((s, i) => {
      const y = 48 + rowH * (i + 0.5);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(478, y, 41, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = `700 52px ${FONT}`; ctx.fillText(String(i + 1), 478, y + 4); ctx.textAlign = 'left';
      ctx.fillStyle = '#1e2a3a';
      const t = fitLines(ctx, s, w - 548 - 46, rowH - 14, 50, { weight: 600, leading: 1.12 });
      t.lines.forEach((l, k) => ctx.fillText(l, 544, y + (k - (t.lines.length - 1) / 2) * t.leading + 3));
    });
  });
  const cut = (geometry, y0, y1, x0 = 0, x1 = 1) => { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, x0 + uv.getX(i) * (x1 - x0), 1 - y1 + uv.getY(i) * (y1 - y0)); return geometry; };
  const all = SIGN + POST, sign = cut(new THREE.PlaneGeometry(14.8, 2.86).translate(0, sy, sz), 0, SIGN / all);
  const poster = cut(new THREE.PlaneGeometry(17, 7.93).translate(0, 5.35, -D / 2 + 0.76), SIGN / all, 1);
  g.add(signFace(mergeParts([{ geometry: sign, color: 0xffffff }, { geometry: poster, color: 0xffffff }]), art, 0.55));
  const badge = signFace(new THREE.CircleGeometry(2.05, 34).translate(-6.1, sy, sz + 0.12), painted(256, 256, (ctx, w, h, again) => { ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h); drawIcon(ctx, icon, 40, 38, 176, again); }), 0.6);
  g.add(badge);
  return scenery(g);
}

// ---------------------------------------------------------------------------------------------------------
// The gate behind the visitor, and the board of other places to go
// ---------------------------------------------------------------------------------------------------------
/** Two towers, an arch and its name. Its face is +Z; origin on the ground under the middle of the arch. */
export function fairGate({ text = 'EDUSIM WORLD’S FAIR', small = 'Everything here was made to be changed', accent = '#d1495b' } = {}) {
  const g = group(), K = new Works(), half = 11, spring = 9;
  const pts = [...archLine(half + 3, spring), ...archLine(half, spring).reverse()].map(([x, y]) => new THREE.Vector2(x, y));
  K.add('plaster', new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 2.4, bevelEnabled: false }).translate(0, 0, -1.2), FAIR.ivory);
  const inner = [...archLine(half + 2.2, spring), ...archLine(half + 0.8, spring).reverse()].map(([x, y]) => new THREE.Vector2(x, y));
  K.add('paint', new THREE.ExtrudeGeometry(new THREE.Shape(inner), { depth: 2.9, bevelEnabled: false }).translate(0, 0, -1.45), accent);
  for (const z of [-1.55, 1.55]) bulbs(K, archLine(half + 1.5, spring, 26).slice(1, -1).map(([x, y]) => [x, y, z]), 0.22);
  for (const s of [-1, 1]) {
    const x = s * (half + 6.6);
    K.add('plaster', box(7.4, 15, 7.4), FAIR.ivory, [x, 7.5, 0]);
    K.add('plaster', box(8.4, 1, 8.4), FAIR.cream, [x, 15.2, 0]); K.add('metal', box(8.7, 0.3, 8.7), FAIR.gold, [x, 15.8, 0]);
    K.add('plaster', box(8, 1.4, 8), FAIR.cream, [x, 0.7, 0]);
    // A ticket window on each side, lit, with a counter and a striped hood.
    for (const f of [-1, 1]) {
      K.add('glow', new THREE.ShapeGeometry(new THREE.Shape(archLine(1.7, 3, 14).map(([a, b]) => new THREE.Vector2(a, b))), 1), 0xffe2a0, [x, 4, f * 3.74], [0, f > 0 ? 0 : Math.PI, 0]);
      K.add('metal', new THREE.TorusGeometry(1.75, 0.16, 6, 24, Math.PI), FAIR.gold, [x, 7, f * 3.76]);
      K.add('plaster', box(4.6, 0.36, 1.5), FAIR.white, [x, 3.9, f * 4.1]);
      K.add('cloth', valance(4.8, 1.3, [accent, '#fff6e2'], 6), 0xffffff, [x, 9.9, f * 4.5], [0, f > 0 ? 0 : Math.PI, 0], { keepColor: true });
      K.add('cloth', box(4.8, 0.14, 1.2), accent, [x, 9.95, f * 4.1], [f * 0.35, 0, 0]);
      for (const b of [-0.9, 0, 0.9]) K.add('metal', new THREE.CylinderGeometry(0.06, 0.06, 4.4, 6), FAIR.brass, [x + b, 6, f * 3.86]);
    }
    const c = canopy('onion', 8.6, 8.6, [FAIR.copper, FAIR.deep], { gores: 12 });
    K.add('cloth', c.geometry, 0xffffff, [x, 15.9, 0], null, { keepColor: true });
    K.add('metal', lathe([[0, 0], [0.5, 0], [0.6, 0.6], [0.2, 1.1], [0.1, 3], [0, 3]], 12), FAIR.gold, [x, 27, 0]);
  }
  K.add('plaster', box(27, 4.6, 2), FAIR.ivory, [0, 25.9, 0]); K.add('metal', box(27.6, 0.4, 2.5), FAIR.gold, [0, 28.4, 0]); K.add('metal', box(27.6, 0.4, 2.5), FAIR.gold, [0, 23.5, 0]);
  for (const x of [-9.5, 9.5]) K.add('plaster', box(1.6, 5, 1.4), FAIR.ivory, [x, 21.2, 0]);
  K.into(g, { shadows: ['plaster', 'cloth'] });
  const face = painted(1500, 256, (ctx, w, h) => {
    ctx.fillStyle = '#16202e'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffdf8a';
    fit(ctx, text, w * 0.92, 138); ctx.fillText(text, w / 2, h * 0.41);
    ctx.fillStyle = '#ffffff'; fit(ctx, small, w * 0.86, 56, 600); ctx.fillText(small, w / 2, h * 0.81);
  });
  g.add(signFace(mergeParts([0, Math.PI].map((r) => ({ geometry: new THREE.PlaneGeometry(26, 4.44).translate(0, 25.9, 1.04).rotateY(r), color: 0xffffff }))), face, 0.6));
  return scenery(g);
}

/** A railway departure board. `places` is a list of names; every few seconds a line turns over to another. */
export function fairDepartures({ title = 'MORE WORLDS', places = [], accent = '#23877b' } = {}) {
  const g = group(), K = new Works(), W = 11, H = 7.4, Y = 6.6;
  for (const s of [-1, 1]) { K.add('metal', new THREE.CylinderGeometry(0.22, 0.3, 11, 12), FAIR.deep, [s * (W / 2 + 0.45), 5.5, 0]); K.add('metal', new THREE.SphereGeometry(0.42, 12, 8), FAIR.gold, [s * (W / 2 + 0.45), 11.3, 0]); }
  K.add('metal', box(W + 0.7, H + 0.7, 0.6), FAIR.gold, [0, Y, -0.1]); K.add('paint', box(W + 0.2, H + 0.2, 0.9), accent, [0, Y, -0.1]);
  K.into(g, { shadows: ['paint'] });
  const ROWS = 6, shown = Array.from({ length: ROWS }, (_, i) => i), t = painted(880, 592, (ctx, w, h) => {
    ctx.fillStyle = '#10161f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 96); ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; fit(ctx, title, w - 80, 68); ctx.fillText(title, w / 2, 52);
    ctx.textAlign = 'left';
    shown.forEach((n, i) => {
      const y = 104 + i * 80; ctx.fillStyle = '#1d2632'; ctx.fillRect(20, y + 6, w - 40, 68); ctx.fillStyle = '#0a0f16'; ctx.fillRect(20, y + 39, w - 40, 2.5);
      ctx.fillStyle = '#ffd76a'; fit(ctx, places[n % places.length] || '', w - 250, 48, 600); ctx.fillText(places[n % places.length] || '', 44, y + 42);
      ctx.fillStyle = '#7fe3a4'; ctx.font = `600 34px ${FONT}`; ctx.fillText('OPEN', w - 140, y + 42);
    });
  });
  g.add(signFace(new THREE.PlaneGeometry(W, H).translate(0, Y, 0.37), t, 0.75));
  void K;
  return g;
}

/** A post that shows how tall Ant, Me and Giant are, in feet. */
export function fairHeightPost({ accent = '#3d7ff0' } = {}) {
  const g = group(), K = new Works(), H = 24;
  K.add('plaster', box(2.9, 0.7, 1.9), FAIR.cream, [0, 0.35, 0]);
  K.add('paint', box(2, H, 0.6), FAIR.white, [0, H / 2 + 0.3, 0]);
  K.add('metal', new THREE.SphereGeometry(0.8, 16, 10), FAIR.gold, [0, H + 0.9, 0]);
  K.into(g, { shadows: ['paint'] });
  const face = painted(200, 2400, (ctx, w, h) => {
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = 'middle';
    for (let f = 0; f <= 24; f++) { const y = h - f * 100; ctx.fillStyle = f % 5 ? '#9aa5b4' : '#1e2a3a'; ctx.fillRect(0, y - 3, f % 5 ? 46 : 84, 6); if (f && f % 5 === 0) { ctx.font = `700 56px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${f} ft`, 92, y); } }
  });
  g.add(signFace(new THREE.PlaneGeometry(1.8, H).translate(0, H / 2 + 0.02, 0.32), face, 0.45));
  const flags = [['Ant', 'ant', 0.55, '#7ab02c'], ['Me', 'me', 5, accent], ['Giant', 'giant', 22, '#d1495b']];
  const sheet = painted(480, 420, (ctx, w, h, again) => { flags.forEach(([label, icon, , color], i) => { const y = i * 140; ctx.fillStyle = color; ctx.fillRect(0, y, w, 140); drawIcon(ctx, icon, 16, y + 10, 120, again); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; fit(ctx, label, w - 180, 104); ctx.fillText(label, 156, y + 76); }); });
  const parts = flags.map(([, , y], i) => { const p = new THREE.PlaneGeometry(5, 1.46).translate(3.6, Math.max(0.85, y), 0.36), uv = p.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 3); return { geometry: p, color: 0xffffff }; });
  const boards = signFace(mergeParts(parts), sheet, 0.5);
  boards.material.side = THREE.DoubleSide;
  g.add(boards);
  return g;
}

/** The Eiffel Tower as a landmark on the skyline: its silhouette and its lattice, for a few thousand triangles. */
export function fairTower({ height = 92 } = {}) {
  const g = group(), K = new Works(), H = height, iron = [0x8a6242, 0x74502f, 0x9b7350];
  // Half its width at each height: the curve is the tower.
  const half = (t) => 0.2 * H * Math.exp(-3.3 * t) + 0.004 * H * (1 - t) + 0.0035 * H;
  const leg = (t) => Math.max(0.012 * H, 0.062 * H * (1 - t * 1.75)); // each leg is a square column until they join
  const STEPS = 19, at = (i) => { const u = i / STEPS; return u ** 1.18 * 0.93; };
  for (let i = 0; i < STEPS; i++) {
    const t0 = at(i), t1 = at(i + 1), h0 = half(t0), h1 = half(t1), w0 = Math.min(leg(t0), h0 * 0.98), w1 = Math.min(leg(t1), h1 * 0.98);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const P = (h, w, y) => [[h, h], [h - w, h], [h - w, h - w], [h, h - w]].map(([a, b]) => [sx * a, y * H, sz * b]);
      const A = P(h0, w0, t0), B = P(h1, w1, t1), thick = 0.0065 * H * (1 - t0 * 0.55);
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4;
        K.add('iron', bar(A[k], B[k], thick * 1.3), iron[0]);
        if (k === 0 || k === 3) { K.add('iron', bar(A[k], B[n], thick * 0.75), iron[2]); K.add('iron', bar(A[n], B[k], thick * 0.75), iron[2]); K.add('iron', bar(B[k], B[n], thick * 0.8), iron[1]); }
      }
    }
  }
  for (const [t, over, deep] of [[0.19, 1.16, 0.028], [0.385, 1.24, 0.022], [0.9, 2, 0.016]]) { const w = half(t) * 2 * over; K.add('iron', box(w, deep * H, w), iron[1], [0, t * H, 0]); K.add('iron', box(w * 1.06, deep * H * 0.3, w * 1.06), iron[2], [0, (t + deep * 0.5) * H, 0]); }
  // The arches between the feet.
  for (let r = 0; r < 4; r++) { const R = half(0.03) - leg(0.03) * 0.6, line = archLine(R, 0.045 * H, 18); for (let i = 2; i < line.length - 1; i++) K.add('iron', bar([line[i - 1][0], line[i - 1][1] * 0.86, half(0.1) + 0.02 * H], [line[i][0], line[i][1] * 0.86, half(0.1) + 0.02 * H], 0.009 * H).rotateY((r * Math.PI) / 2), iron[2]); }
  K.add('iron', lathe([[0, 0], [0.012 * H, 0], [0.012 * H, 0.02 * H], [0.006 * H, 0.03 * H], [0.002 * H, 0.07 * H], [0, 0.07 * H]], 10), iron[1], [0, 0.93 * H, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.add('plaster', box(0.085 * H, 0.03 * H, 0.085 * H), FAIR.stone, [sx * (half(0) - leg(0) / 2), 0.012 * H, sz * (half(0) - leg(0) / 2)]);
  K.into(g, { shadows: ['iron'], params: { iron: { roughness: 0.7, metalness: 0.1 } } });
  return scenery(g);
}
