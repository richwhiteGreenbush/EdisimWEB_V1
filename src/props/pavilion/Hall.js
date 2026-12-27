// The great hall: twelve cast-iron piers, an arch in every bay, and a dome of ribs and stained glass with the
// sky showing through it, after the exhibition palaces of 1851 to 1900. The way in is a set of gold arches
// one inside another, which is what Louis Sullivan gave the Transportation Building at Chicago in 1893.
import * as THREE from 'three';
import { group, mesh, standard, canvasTexture, seededRandom } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { lathe } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { FAIR, TAU, Works, archLine, archShape, fit, painted, scenery, signFace } from './shared.js';
import { HALL, CHORD, BAY_WIDTH, ARCH_TOP, around, inward } from './plan.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** A square bar from one point to another. Flat faces and hard edges, which is what rolled iron has. */
export function bar(a, b, w, h = w, up = V(0, 1, 0)) {
  const from = V(...a), to = V(...b), z = to.clone().sub(from), length = z.length();
  z.normalize();
  const x = up.clone().cross(z);
  if (x.lengthSq() < 1e-5) x.set(1, 0, 0); else x.normalize();
  const y = z.clone().cross(x);
  const g = new THREE.BoxGeometry(w, h, length);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(from.add(to).multiplyScalar(0.5)));
  return g;
}

/** A bay's own frame: +Z toward the middle, origin on the floor at the foot of its wall. */
export function bayMatrix(bearing, out = CHORD) {
  const [x, z] = around(bearing, out);
  return new THREE.Matrix4().makeRotationY(inward(bearing)).setPosition(x, 0, z);
}

// One flat band round an arch, `inner` to `outer`, standing from z0 to z1.
export function archBand(inner, outer, spring, z0, z1) {
  const pts = [...archLine(outer, spring, 36), ...archLine(inner, spring, 36).reverse()].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: z1 - z0, bevelEnabled: false });
  g.translate(0, 0, z0);
  return g;
}

function archRoll(r, spring, radius, z, sides = 5) {
  const pts = archLine(r, spring, 36).map(([x, y]) => V(x, y, z));
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  return new THREE.TubeGeometry(path, 40, radius, sides, false);
}

// One pane of leaded glass, in near white: the vertex colour under it is the glass's own. A sunburst over
// scales, because a plain lattice of leads reads as a wire fence.
function leadedGlass() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const rng = seededRandom(9), shade = (lo = 190) => { const k = lo + Math.floor(rng() * (255 - lo)); return `rgb(${k},${k},${k})`; };
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#3a4252'; ctx.lineWidth = 3.4;
    const cell = (path) => { ctx.beginPath(); path(); ctx.closePath(); ctx.fillStyle = shade(); ctx.fill(); ctx.stroke(); };
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    const N = 9, R = [0, 74, 128, 186, 400];
    for (let r = 1; r < R.length; r++) for (let i = 0; i < N * (r > 1 ? 1 : 1); i++) { const a = Math.PI + (i / N) * Math.PI, c = a + Math.PI / N; cell(() => { ctx.arc(w / 2, h, R[r], a, c); ctx.arc(w / 2, h, R[r - 1], c, a, true); }); }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w / 2, h, 34, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 9; ctx.strokeRect(0, 0, w, h);
  });
}

/**
 * `tints` is a colour for each of the twelve bays, starting at the way in: the enamel round its arch, and
 * the glass over it.
 */
export function pavilionHall({ tints = [], name = 'THE GRAND PAVILION' } = {}) {
  const g = group();
  const K = new Works();
  const tint = (k) => new THREE.Color(tints[k % HALL.bays] || FAIR.copper);
  const { half, spring, wallTop, radius } = HALL;

  // --- the bays --------------------------------------------------------------------------------------------
  const wall = new THREE.Shape([[-BAY_WIDTH / 2, 0], [-half, 0], [-half, spring], ...archLine(half, spring, 36).slice(2, -2), [half, spring], [half, 0], [BAY_WIDTH / 2, 0], [BAY_WIDTH / 2, wallTop], [-BAY_WIDTH / 2, wallTop]].map(([x, y]) => new THREE.Vector2(x, y)));
  const EYE_X = 17.6, EYE_Y = 29.4, EYE_R = 3.3;
  for (const s of [-1, 1]) wall.holes.push(new THREE.Path().absarc(s * EYE_X, EYE_Y, EYE_R, 0, TAU, true));
  const wallGeometry = new THREE.ExtrudeGeometry(wall, { depth: 1.5, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -0.75);
  const glass = [], coloured = [];
  for (let k = 0; k < HALL.bays; k++) {
    const m = bayMatrix(k * 30), color = tint(k);
    const add = (finish, geometry, c) => K.add(finish, geometry.clone().applyMatrix4(m), c);
    add('plaster', wallGeometry, FAIR.ivory);
    // Enamel in the world's own colour, between gilt rolls, on both faces.
    for (const s of [-1, 1]) {
      const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
      add('paint', archBand(half + 0.35, half + 1.9, spring, ...z(0.7, 1.02)), color);
      add('metal', archRoll(half + 0.2, spring, 0.3, s * 0.86), FAIR.gold);
      add('metal', archRoll(half + 2.05, spring, 0.2, s * 0.86), FAIR.gold);
      for (const e of [-1, 1]) {
        add('metal', new THREE.TorusGeometry(EYE_R, 0.24, 4, 22).translate(e * EYE_X, EYE_Y, s * 0.8), FAIR.gold);
      }
      add('plaster', new THREE.BoxGeometry(BAY_WIDTH - 5, 0.5, 0.5).translate(0, 33.4, s * 0.95), FAIR.cream);
    }
    // Iron stars in the eyes over the arches.
    for (const e of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; add('metal', bar([e * EYE_X - Math.cos(a) * EYE_R, EYE_Y - Math.sin(a) * EYE_R, 0], [e * EYE_X + Math.cos(a) * EYE_R, EYE_Y + Math.sin(a) * EYE_R, 0], 0.2, 0.2), FAIR.copper); }
      add('metal', new THREE.CylinderGeometry(0.95, 0.95, 0.6, 16).rotateX(Math.PI / 2).translate(e * EYE_X, EYE_Y, 0), FAIR.gold);
    }
    // Lamps along the arch, inside and over the way in.
    const lamps = archLine(half + 1.12, spring, 26);
    for (let i = 1; i < lamps.length - 1; i++) for (const s of k ? [1] : [1, -1]) add('glow', new THREE.OctahedronGeometry(0.27, 1).translate(lamps[i][0], lamps[i][1], s * 1.16), FAIR.bulb);
    if (k) { // The outside of a showcase: a great window in its colour.
      const pane = new THREE.ShapeGeometry(archShape(half, spring), 1).rotateY(Math.PI).translate(0, 0, -0.35);
      const uv = pane.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (half * 2) + 0.5, uv.getY(i) / ARCH_TOP);
      coloured.push({ geometry: pane.applyMatrix4(m), color: color.clone().lerp(new THREE.Color(0xffffff), 0.22) });
      for (const x of [-half * 0.62, -half * 0.31, 0, half * 0.31, half * 0.62]) add('metal', bar([x, 0, -0.55], [x, spring + Math.sqrt(half * half - x * x), -0.55], 0.36, 0.3), FAIR.ivory);
      for (const y of [spring * 0.5, spring, spring + half * 0.42]) { const w = y <= spring ? half : Math.sqrt(half * half - (y - spring) ** 2); add('metal', bar([-w, y, -0.55], [w, y, -0.55], 0.3, 0.36), FAIR.ivory); }
    }
  }

  // --- the piers ---------------------------------------------------------------------------------------------
  const shaft = lathe([[0, 0], [2.7, 0], [2.7, 0.5], [2.35, 0.9], [2.35, 3.4], [2.55, 3.7], [2.1, 4.1], [1.85, 4.6], [1.62, 16], [1.85, 16.2], [1.85, 16.9], [1.62, 17.1], [1.5, 29.6], [1.75, 29.9], [1.75, 30.3], [1.5, 30.6], [1.7, 32], [2.4, 33.6], [2.9, 34.4], [2.9, 35.2], [0, 35.2]], 16);
  const gilt = [[2.42, 0.28, 2.1], [1.92, 0.7, 16.55], [1.82, 0.5, 30.1], [2.96, 0.4, 34.8]].map(([r, h, y]) => new THREE.CylinderGeometry(r, r, h, 16).translate(0, y, 0));
  for (let k = 0; k < HALL.bays; k++) {
    const [x, z] = around(k * 30 + 15, radius - 0.6);
    K.add('plaster', shaft, FAIR.white, [x, 0, z]);
    for (const ring of gilt) K.add('metal', ring, FAIR.gold, [x, 0, z]);
    const [ox, oz] = around(k * 30 + 15, radius + 1.4);
    K.add('plaster', new THREE.BoxGeometry(5, wallTop, 3.4), FAIR.ivory, [ox, wallTop / 2, oz], [0, inward(k * 30 + 15), 0]);
    K.add('plaster', new THREE.BoxGeometry(5.8, 3.2, 4.2), FAIR.cream, [ox, 1.6, oz], [0, inward(k * 30 + 15), 0]);
    // An urn and a flagpole on every pier.
    K.add('metal', lathe([[0, 0], [1.3, 0], [1.3, 0.4], [0.5, 0.9], [0.6, 1.5], [1.7, 2.8], [1.9, 3.8], [1.5, 4.5], [0, 4.7]], 14), FAIR.gold, [ox, HALL.domeBase, oz]);
    K.add('metal', new THREE.CylinderGeometry(0.14, 0.2, 13, 8), FAIR.white, [ox, HALL.domeBase + 10.6, oz]);
    K.add('metal', new THREE.SphereGeometry(0.42, 10, 8), FAIR.gold, [ox, HALL.domeBase + 17.2, oz]);
  }

  // --- the cornice: twelve straight lengths, mitred where they meet -------------------------------------------
  const cornice = [[-1.1, 0], [1.7, 0], [1.7, 0.8], [2.1, 1.1], [2.1, 3.3], [2.6, 3.7], [3.5, 4.4], [3.5, 5.2], [4, 5.5], [4, 6], [-1.6, 6]];
  const ringOf = (profile, base, colorAt) => {
    // profile: [feet out from the piers, feet up]. A twelve-sided ring with a corner on every pier.
    const pos = [];
    for (let k = 0; k < HALL.bays; k++) for (let i = 0; i < profile.length; i++) {
      const p = profile[i], q = profile[(i + 1) % profile.length];
      const at = (b, [o, y]) => { const [x, z] = around(b, radius + o); return [x, base + y, z]; };
      const A = at(k * 30 - 15, p), B = at(k * 30 + 15, p), C = at(k * 30 + 15, q), D = at(k * 30 - 15, q);
      pos.push(...A, ...C, ...B, ...A, ...D, ...C);
    }
    const r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    r.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    r.computeVertexNormals();
    return r;
  };
  K.add('plaster', ringOf(cornice, wallTop), FAIR.ivory);
  K.add('metal', ringOf([[1.72, 1.6], [2.28, 1.6], [2.28, 2.7], [1.72, 2.7]], wallTop), FAIR.gold);
  K.add('metal', ringOf([[-1.3, 1.2], [-1.05, 1.2], [-1.05, 2.4], [-1.3, 2.4]], wallTop), FAIR.gold);

  // --- the dome ------------------------------------------------------------------------------------------------
  const { domeBase, domeRise, eye } = HALL, rim = radius - 0.4;
  const curve = (t, lift = 0) => { const a = (t * Math.PI) / 2; return [eye + (rim - eye) * Math.cos(a) - lift * Math.cos(a), domeBase + domeRise * Math.sin(a) - lift * Math.sin(a) * 0.9]; };
  const LEVELS = 8, levels = Array.from({ length: LEVELS + 1 }, (_, i) => i / LEVELS);
  // A point on the dome: `side` runs -1..1 across a gore, which is flat from rib to rib.
  const onDome = (k, side, t, lift = 0) => {
    const [r, y] = curve(t, lift);
    const [ax, az] = around(k * 30 - 15, r), [bx, bz] = around(k * 30 + 15, r), f = (side + 1) / 2;
    return [ax + (bx - ax) * f, y, az + (bz - az) * f];
  };
  const STEPS = 12;
  for (let k = 0; k < HALL.bays; k++) {
    // The great rib: two chords and the lattice between them.
    for (let i = 0; i < STEPS; i++) {
      const a = i / STEPS, b = (i + 1) / STEPS, deep = (t) => 3 - 1.6 * t;
      K.add('iron', bar(onDome(k, 1, a), onDome(k, 1, b), 1.05, 0.5), FAIR.white);
      K.add('metal', bar(onDome(k, 1, a, deep(a)), onDome(k, 1, b, deep(b)), 0.75, 0.42), FAIR.gold);
      K.add('metal', bar(onDome(k, 1, a, deep(a)), onDome(k, 1, b), 0.24), FAIR.copper);
      K.add('metal', bar(onDome(k, 1, b, deep(b)), onDome(k, 1, b), 0.24), FAIR.copper);
    }
    for (const s of [-1 / 3, 1 / 3]) for (let i = 0; i < STEPS; i++) K.add('metal', bar(onDome(k, s, i / STEPS), onDome(k, s, (i + 1) / STEPS), 0.34, 0.3), FAIR.white);
    for (const t of levels.slice(1)) K.add('metal', bar(onDome(k, -1, t), onDome(k, 1, t), 0.42, 0.4), t > 0.97 ? FAIR.gold : FAIR.white);
  }
  // Stained glass in the lowest two courses and round the eye; plain glass between, seen only from outside.
  const quad = (list, k, s0, s1, t0, t1, color, uvw) => {
    const P = [onDome(k, s0, t0, 0.2), onDome(k, s1, t0, 0.2), onDome(k, s1, t1, 0.2), onDome(k, s0, t1, 0.2)];
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute([...P[0], ...P[2], ...P[1], ...P[0], ...P[3], ...P[2]], 3));
    q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, uvw[0], uvw[1], uvw[0], 0, 0, 0, 0, uvw[1], uvw[0], uvw[1]], 2));
    q.computeVertexNormals();
    list.push({ geometry: q, color });
  };
  const warm = [new THREE.Color(0xf6c95c), new THREE.Color(0xfff0c4), new THREE.Color(0xef8f5a)];
  for (let k = 0; k < HALL.bays; k++) for (let i = 0; i < LEVELS; i++) for (let j = 0; j < 3; j++) {
    const s0 = -1 + (j * 2) / 3, s1 = s0 + 2 / 3, t0 = levels[i], t1 = levels[i + 1];
    if (i === 0) quad(coloured, k, s0, s1, t0, t1, tint(k).lerp(new THREE.Color(0xffffff), j === 1 ? 0.42 : 0.16), [1, 1]);
    else if (i === 1) quad(coloured, k, s0, s1, t0, t1, warm[(j + k) % 3], [1, 1]);
    else if (i === LEVELS - 1) quad(coloured, k, s0, s1, t0, t1, warm[(j + k + 1) % 3], [1, 1]);
    else quad(glass, k, s0, s1, t0, t1, 0xcfeaf5, [1, 1]);
  }
  const stained = new THREE.Mesh(mergeParts(coloured), new THREE.MeshBasicMaterial({ map: leadedGlass(), vertexColors: true, side: THREE.DoubleSide }));
  g.add(stained); // unlit: glass is as bright as the sky behind it, from either side
  const clear = mesh(mergeParts(glass), standard({ vertexColors: true, transparent: true, opacity: 0.2, roughness: 0.12, metalness: 0.1, depthWrite: false }));
  clear.castShadow = false; clear.receiveShadow = false;
  g.add(clear);

  // --- the lantern ------------------------------------------------------------------------------------------------
  const top = domeBase + domeRise;
  K.add('metal', lathe([[0, 0.6], [eye - 0.8, 0.6], [eye - 0.8, 0], [eye + 1.2, 0], [eye + 1.4, 0.8], [eye + 0.6, 1.4], [0, 1.4]], 24), FAIR.white, [0, top, 0]);
  for (let k = 0; k < HALL.bays; k++) { const [x, z] = around(k * 30 + 15, eye - 2.6); K.add('metal', new THREE.CylinderGeometry(0.42, 0.5, 8, 10), FAIR.white, [x, top + 5.2, z]); K.add('glow', new THREE.SphereGeometry(0.5, 8, 6), FAIR.bulb, [x * 1.06, top + 9.7, z * 1.06]); }
  K.add('metal', lathe([[0, 0], [eye - 1.2, 0], [eye - 0.8, 0.7], [eye - 1.6, 1.3], [eye - 2.4, 2.6], [eye - 2.2, 4.4], [eye - 4.4, 7.2], [3.4, 9.4], [1.5, 11.2], [0.7, 13.6], [0.5, 16], [0, 16.4]], 24), FAIR.gold, [0, top + 9.2, 0]);
  K.add('metal', new THREE.SphereGeometry(1.1, 14, 10), FAIR.gold, [0, top + 25.8, 0]);

  // --- the way in -----------------------------------------------------------------------------------------------------
  const front = bayMatrix(0);
  const porch = (finish, geometry, c) => K.add(finish, geometry.applyMatrix4(front), c);
  const RINGS = [[0, FAIR.gold], [1.5, FAIR.rose], [3, FAIR.ivory], [4.5, FAIR.copper], [6, FAIR.gold]];
  RINGS.forEach(([o, color], i) => {
    porch('paint', archBand(half + o, half + o + 1.5, spring, -2.4 - i * 1.5, -0.7), color);
    porch('metal', archRoll(half + o + 0.1, spring, 0.17, -2.42 - i * 1.5), FAIR.gold);
    const at = archLine(half + o + 0.78, spring, 30);
    for (let n = 1; n < at.length - 1; n += 1) porch('glow', new THREE.OctahedronGeometry(0.22, 1).translate(at[n][0], at[n][1], -2.52 - i * 1.5), FAIR.bulb);
  });
  // The block they are cut into, stepped back at the shoulders, and a tower at each side.
  const block = new THREE.Shape([[-29.5, 0], ...archLine(half + 7.5, spring, 36), [29.5, 0], [29.5, 38.5], [22, 38.5], [22, 47], [-22, 47], [-22, 38.5], [-29.5, 38.5]].map(([x, y]) => new THREE.Vector2(x, y)));
  porch('plaster', new THREE.ExtrudeGeometry(block, { depth: 7.4, bevelEnabled: false }).translate(0, 0, -8.8), FAIR.ivory);
  for (const [w, y] of [[59.8, 38.5], [45, 47]]) { porch('plaster', new THREE.BoxGeometry(w, 0.9, 8.8).translate(0, y + 0.4, -5.1), FAIR.cream); porch('metal', new THREE.BoxGeometry(w + 0.5, 0.3, 9.3).translate(0, y + 1, -5.1), FAIR.gold); }
  for (const s of [-1, 1]) {
    const tower = lathe([[0, 0], [4, 0], [4, 3.2], [3.5, 3.6], [3.4, 40], [4, 40.8], [4, 42.4], [3.2, 42.8], [3.1, 50.5], [3.9, 51.2], [3.9, 52.2], [0, 52.2]], 20).translate(s * 32.2, 0, -5.4);
    porch('plaster', tower, FAIR.ivory);
    for (const [r, h, y] of [[3.56, 0.7, 13], [3.56, 0.7, 26], [4.08, 0.6, 41.6], [3.98, 0.5, 51.7]]) porch('metal', new THREE.CylinderGeometry(r, r, h, 20).translate(s * 32.2, y, -5.4), FAIR.gold);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; porch('paint', new THREE.BoxGeometry(1, 6, 0.3).translate(0, 46.6, 3.12).rotateY(a).translate(s * 32.2, 0, -5.4), FAIR.deep); }
    porch('metal', lathe([[0, 0], [3.9, 0], [4.3, 1.6], [4, 3.6], [2.8, 5.6], [1.4, 7.2], [0.5, 8.8], [0.3, 12], [0, 12.2]], 20).translate(s * 32.2, 52.2, -5.4), FAIR.copper);
    porch('metal', new THREE.SphereGeometry(0.7, 12, 8).translate(s * 32.2, 64.6, -5.4), FAIR.gold);
  }
  // Only the walls and the great ribs throw shadows: those are the ones that fall across the floor.
  K.into(g, { shadows: ['plaster', 'iron'], params: { iron: { roughness: 0.36, metalness: 0.38 }, plaster: { emissive: 0xfff0d2, emissiveIntensity: 0.1 } } });

  // Its name, in lamps.
  const sw = 40, sh = 5.6;
  const face = signFace(new THREE.PlaneGeometry(sw, sh).rotateY(Math.PI).translate(0, 42.6, -9.02).applyMatrix4(front), painted(1600, 224, (ctx, w, h) => {
    ctx.fillStyle = '#16202e'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#dca63c'; ctx.lineWidth = 12; ctx.strokeRect(12, 12, w - 24, h - 24);
    for (let i = 0; i < 40; i++) for (const y of [27, h - 27]) { ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(40 + (i * (w - 80)) / 39, y, 7, 0, 7); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffdf8a';
    fit(ctx, name, w * 0.88, 138); ctx.fillText(name, w / 2, h / 2 + 8);
  }), 0.75);
  g.add(face);

  // --- the flags, which are the only thing here that moves -------------------------------------------------------------
  const COLS = 7, flags = [];
  for (let k = 0; k < HALL.bays; k++) { const [x, z] = around(k * 30 + 15, radius + 1.4); flags.push({ x, y: domeBase + 16.6, z, w: 6, h: 3.4, c: tint(k ? k : 11), p: k * 1.7 }); }
  flags.push({ x: 0, y: top + 33, z: 0, w: 9, h: 5, c: new THREE.Color(FAIR.rose), p: 0.4 });
  K.sets = {};
  K.add('metal', new THREE.CylinderGeometry(0.16, 0.24, 9, 8), FAIR.white, [0, top + 29.6, 0]);
  K.into(g, { shadows: [] });
  const pos = [], col = [], idx = [];
  flags.forEach((f, n) => {
    for (let i = 0; i <= COLS; i++) for (const e of [0, 1]) { pos.push(0, 0, 0); const c = e || i % 7 > 5 ? f.c : f.c.clone().lerp(new THREE.Color(0xffffff), 0.12); col.push(c.r, c.g, c.b); }
    const o = n * (COLS + 1) * 2;
    for (let i = 0; i < COLS; i++) idx.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2);
  });
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  cloth.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  cloth.setIndex(idx);
  cloth.boundingSphere = new THREE.Sphere(V(0, 70, 0), 110);
  const wave = (time) => {
    const p = cloth.attributes.position;
    flags.forEach((f, n) => {
      for (let i = 0; i <= COLS; i++) {
        const t = i / COLS, sway = Math.sin(time * 3.2 + f.p - t * 5) * 0.55 * t, drop = 0.5 * t * t;
        const taper = 1 - 0.55 * t; // a pennant
        const x = f.x + t * f.w * 0.94, z = f.z + sway + t * 1.2, mid = f.y - f.h / 2 - drop + Math.sin(time * 2.1 + f.p + t * 3) * 0.16 * t;
        p.setXYZ(n * (COLS + 1) * 2 + i * 2, x, mid + (f.h / 2) * taper, z);
        p.setXYZ(n * (COLS + 1) * 2 + i * 2 + 1, x, mid - (f.h / 2) * taper, z);
      }
    });
    p.needsUpdate = true;
  };
  wave(0.6);
  const flagMesh = new THREE.Mesh(cloth, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  g.add(flagMesh);
  let time = 0.6;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += dt; wave(time); } };
  return scenery(g);
}

// ---------------------------------------------------------------------------------------------------------------
// The floor: one sheet of pale marble with everything on it inlaid as a real piece, so that a line is still a
// line under a student's feet. Each layer has its own height, or two colours fight wherever they cross.
// ---------------------------------------------------------------------------------------------------------------
export function pavilionFloor({ tints = [], carpet = '#a32c3f' } = {}) {
  const g = group();
  const marble = canvasTexture(512, 512, (ctx, w) => {
    const rng = seededRandom(31), n = 4, s = w / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (i + j) % 2 ? 250 : 226, d = Math.floor(rng() * 8);
      ctx.fillStyle = `rgb(${k - d},${k - d - 2},${k - d - 6})`; ctx.fillRect(i * s, j * s, s, s);
      ctx.save(); ctx.beginPath(); ctx.rect(i * s, j * s, s, s); ctx.clip();
      for (let v = 0; v < 5; v++) {
        ctx.strokeStyle = `rgba(120,112,104,${0.05 + rng() * 0.12})`; ctx.lineWidth = 0.6 + rng() * 2;
        let x = i * s + rng() * s, y = j * s; ctx.beginPath(); ctx.moveTo(x, y);
        for (let q = 0; q < 6; q++) { x += (rng() - 0.5) * 46; y += s / 6; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(96,86,74,0.35)'; ctx.lineWidth = 1.6; ctx.strokeRect(i * s, j * s, s, s);
    }
  });
  marble.wrapS = marble.wrapT = THREE.RepeatWrapping;
  const base = new THREE.CircleGeometry(HALL.radius + 3, 12, Math.PI / 12).rotateX(-Math.PI / 2).translate(0, 0.05, 0);
  { const p = base.attributes.position, uv = base.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 12, p.getZ(i) / 12); }
  const sheet = mesh(base, standard({ map: marble, color: 0xf3ead8, roughness: 0.4 }));
  sheet.castShadow = false;
  g.add(sheet);

  const parts = [];
  const lay = (geometry, y, color) => parts.push({ geometry: geometry.rotateX(-Math.PI / 2), color, position: [0, y, 0] });
  const ring = (r0, r1, y, color, seg = 96) => lay(new THREE.RingGeometry(r0, r1, seg), y, color);
  // Toward each portal, a ray of its own colour; and the world's own disc in front of it.
  for (let k = 1; k < HALL.bays; k++) {
    const a = Math.PI * 1.5 - (k * Math.PI) / 6; // the shape's own angle for that bearing: its y becomes -z
    const color = new THREE.Color(tints[k] || FAIR.copper), dir = [Math.cos(a), Math.sin(a)], side = [-dir[1], dir[0]];
    const at = (r, s) => new THREE.Vector2(dir[0] * r + side[0] * s, dir[1] * r + side[1] * s);
    lay(new THREE.ShapeGeometry(new THREE.Shape([at(22, 0), at(38, 4.4), at(45, 0), at(38, -4.4)])), 0.085, color);
    lay(new THREE.ShapeGeometry(new THREE.Shape([at(24.5, 0), at(38, 3.3), at(43.6, 0)])), 0.095, color.clone().lerp(new THREE.Color(0xffffff), 0.34));
    lay(new THREE.ShapeGeometry(new THREE.Shape([at(54, 4.6), at(54, -4.6), at(HALL.gate + 1, -4.6), at(HALL.gate + 1, 4.6)])), 0.08, color);
    lay(new THREE.ShapeGeometry(new THREE.Shape([at(54, 3.9), at(54, -3.9), at(HALL.gate + 1, -3.9), at(HALL.gate + 1, 3.9)])), 0.09, color.clone().lerp(new THREE.Color(0xffffff), 0.2));
  }
  // The red carpet: round the hall, and out through the way in.
  const { walk } = HALL;
  ring(walk - 4, walk + 4, 0.1, carpet, 120);
  for (const [r0, r1] of [[walk - 4.5, walk - 4], [walk + 4, walk + 4.5], [walk - 3.4, walk - 3.1], [walk + 3.1, walk + 3.4]]) ring(r0, r1, 0.115, FAIR.gold, 120);
  const strip = (w, y, color, from = walk + 3.2, to = 96) => lay(new THREE.PlaneGeometry(w, to - from).translate(0, -(from + to) / 2, 0), y, color);
  strip(15, 0.108, FAIR.gold); strip(14, 0.122, carpet); strip(12.4, 0.13, FAIR.gold); strip(11.8, 0.138, carpet);
  ring(19.4, 21.4, 0.09, FAIR.deep); ring(21.4, 21.9, 0.1, FAIR.gold); ring(18.9, 19.4, 0.1, FAIR.gold);
  ring(HALL.radius - 8, HALL.radius - 6.6, 0.07, FAIR.deep, 120); ring(HALL.radius - 6.6, HALL.radius - 6.2, 0.076, FAIR.gold, 120);
  const paint = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.55 }));
  paint.castShadow = false;
  g.add(paint);
  return scenery(g);
}

/** A low round stand for an exhibit, lit round its edge, with its name on the front (+Z) if it has one. */
export function pavilionPodium({ radius = 5, height = 1.2, accent = '#1d5f5d', name = '' } = {}) {
  const g = group(), K = new Works(), r = radius, h = height;
  K.add('plaster', lathe([[0, 0], [r + 0.5, 0], [r + 0.5, 0.24], [r + 0.2, 0.36], [r + 0.2, h - 0.3], [r + 0.34, h - 0.2], [r + 0.34, h], [0, h]], 44), FAIR.ivory);
  K.add('paint', new THREE.CylinderGeometry(r + 0.23, r + 0.23, Math.max(0.12, h - 0.72), 44, 1, true), accent, [0, h / 2, 0]);
  K.add('metal', new THREE.TorusGeometry(r + 0.36, 0.09, 6, 60).rotateX(Math.PI / 2), FAIR.gold, [0, h - 0.1, 0]);
  const n = Math.round(r * 5);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; K.add('glow', new THREE.OctahedronGeometry(0.12, 0), FAIR.bulb, [Math.sin(a) * (r + 0.4), 0.34, Math.cos(a) * (r + 0.4)]); }
  K.into(g, { shadows: [] });
  if (name) {
    const w = Math.min(5.4, r * 1.5), hh = 0.95;
    const plate = signFace(new THREE.PlaneGeometry(w, hh).rotateX(-0.5).translate(0, h * 0.62 + 0.1, r + 0.78), painted(620, Math.round((620 * hh) / w), (ctx, W, H) => { ctx.fillStyle = '#16202e'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#dca63c'; ctx.lineWidth = 9; ctx.strokeRect(6, 6, W - 12, H - 12); ctx.fillStyle = '#fff3cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fit(ctx, name, W - 60, H * 0.62); ctx.fillText(name, W / 2, H / 2 + 4); }), 0.55);
    g.add(plate);
  }
  return scenery(g);
}
