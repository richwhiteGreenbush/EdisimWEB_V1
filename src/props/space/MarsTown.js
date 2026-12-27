import * as THREE from 'three';
import { reducedMotion } from '../../Settings.js';
import {
  Rig, turned, turnedZ, bevelBox, foilTexture, solarTexture, canvasTexture, standard, mesh, seededRandom, regolithMaps, TAU, V, MARS_DUST,
} from './SpaceKit.js';
import { habMaterials, facingOut, lamp, placeOn, trackingDish, hatch } from './Hab.js';
import { brokenRock } from './MoonSite.js';
import { DUST, HULL, ORANGE, STEEL, SLATE, screen, screenTexture, vault } from './MarsDome.js';
import { sow, LEAF } from './Crops.js';

// The buildings and machines round the dome. Each stands on the ground and faces +Z unless it says otherwise.

const GREY = 0x8c9094;
const label = (text, w, h, { ink = '#fdf3e4', back = '#33251d', edge = '#d0652a' } = {}) => {
  const t = canvasTexture(1024, Math.round((1024 * h) / w), (ctx, W, H) => {
    ctx.fillStyle = back; ctx.fillRect(0, 0, W, H); ctx.fillStyle = edge; ctx.fillRect(0, 0, 24, H); ctx.fillRect(W - 24, 0, 24, H);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; let s = H * 0.64; const f = () => { ctx.font = `700 ${s}px "Helvetica Neue", Arial, sans-serif`; }; f();
    while (ctx.measureText(text).width > W - 100) { s -= 3; f(); }
    ctx.fillText(text, W / 2, H / 2 + s * 0.36);
  });
  const g = new THREE.Group(), face = screen(w - 0.2, h - 0.2, t); face.position.z = 0.115;
  g.add(mesh(bevelBox(w, h, 0.2, 0.05), standard({ color: 0x6b5a4c, roughness: 0.6 })), face);
  return g;
};
const wallWithDoor = (R, half, spring, depth) => {
  const s = new THREE.Shape(); s.moveTo(R, 0); s.absarc(0, 0, R, 0, Math.PI, false); s.lineTo(-half, 0); s.lineTo(-half, spring); s.absarc(0, spring, half, Math.PI, 0, true); s.lineTo(half, 0); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 });
};

// Walk in at the +Z end: tomatoes and beans up strings on one side, salad and wheat on the other.
export function greenhouseTunnel({ length = 26, radius = 7, seed = 9 } = {}) {
  const root = new THREE.Group(), rig = new Rig(), L = length, R = radius, half = Math.min(2.3, R * 0.36), spring = R * 0.62;
  for (const s of [-1, 1]) {
    rig.add('panel', wallWithDoor(R, half, spring, 0.36), HULL, { at: [0, 0, s > 0 ? L / 2 - 0.2 : -L / 2 - 0.16], tile: 4 });
    rig.add('metal', vault(half - 0.02, spring, 0.3, 0.62), s > 0 ? ORANGE : STEEL, { at: [0, 0, s > 0 ? L / 2 - 0.3 : -L / 2 - 0.32] });
    rig.box('panel', 0.44, 2.9, L, HULL, [s * (R - 0.1), -0.3, 0], null, 0.08, { tile: 4 }); for (const e of [-1, 1]) rig.box('panel', R - half, 1.8, 0.4, HULL, [s * (R + half) / 2, -0.88, e * (L / 2)], null, 0.03, { tile: 4 });
    rig.box('metal', 0.5, 0.14, L, STEEL, [s * (R - 0.1), 1.2, 0], null, 0.03);
  }
  const hoops = Math.max(3, Math.round(L / 3.6));
  for (let i = 0; i <= hoops; i++) { const z = -L / 2 + (i * L) / hoops; rig.add('metal', new THREE.TorusGeometry(R, 0.13, 7, 40, Math.PI), 0xe8e3d8, { at: [0, 0, z] }); }
  for (const a of [0.42, 0.95, Math.PI / 2, Math.PI - 0.95, Math.PI - 0.42]) rig.rod('metal', [Math.cos(a) * R, Math.sin(a) * R, -L / 2], [Math.cos(a) * R, Math.sin(a) * R, L / 2], 0.075, 0xe8e3d8, { sides: 7 });
  rig.box('floor', half * 2 - 0.2, 0.1, L - 0.6, 0x9b9a95, [0, 0.05, 0], null, 0.02, { tile: 2.5 });
  // Beds, their water pipes, and the lamps hung over them.
  const bx = (half + R) / 2 - 0.05, bw = R - half - 0.7, n = Math.floor((L - 2.4) / 1.55), z0 = -((n - 1) * 1.55) / 2;
  const tall = [], bean = [], low = [], red = [], berry = [], wheat = [];
  for (const s of [-1, 1]) {
    rig.box('panel', bw, 1.5, L - 1.4, 0xefece4, [s * bx, 0.78, 0], null, 0.1, { tile: 3 });
    rig.box('metal', bw - 0.4, 0.06, L - 1.8, 0xc8d8dc, [s * bx, 1.54, 0], null, 0.02);
    rig.rod('metal', [s * (half + 0.18), 1.15, -L / 2 + 0.9], [s * (half + 0.18), 1.15, L / 2 - 0.9], 0.09, 0x4f8fb8, { sides: 10 });
    rig.box('metal', 0.9, 0.16, L - 2.4, 0xf4f1ea, [s * bx * 0.86, R * 0.79, 0], null, 0.04);
    rig.box('glow', 0.7, 0.06, L - 2.6, 0xffffff, [s * bx * 0.86, R * 0.79 - 0.1, 0], null, 0.02);
    for (let i = 0; i < n; i++) {
      const z = z0 + i * 1.55;
      rig.add('metal', new THREE.TorusGeometry(0.06, 0.02, 5, 8), 0x4f8fb8, { at: [s * (half + 0.3), 1.3, z] });
      if (s < 0) { (i % 6 < 4 ? tall : bean).push([-bx - 0.1, 1.55, z, 0.88]); berry.push([-bx + bw * 0.38, 1.55, z + 0.7, 1.1]); }
      else { const k = Math.floor((i / n) * 4); const to = [low, red, low, wheat][k]; for (const q of k === 3 ? [-0.3, 0, 0.3] : [-0.3, 0.05, 0.36]) for (const h of [0, 0.76]) to.push([bx + q * bw, 1.55, z + h - 0.35, k === 3 ? 1.05 : 1.15]); }
    }
  }
  const q = 0.5;
  sow(rig, 'leaf', 'tomato', tall, { seed, quality: q }); sow(rig, 'leaf', 'bean', bean, { seed: seed + 1, quality: q, kinds: 2 }); sow(rig, 'leaf', 'strawberry', berry, { seed: 2, quality: q });
  sow(rig, 'leaf', 'lettuce', low, { seed: 3, quality: q }); sow(rig, 'leaf', 'redleaf', red, { seed: 4, quality: q }); sow(rig, 'leaf', 'wheat', wheat, { seed: 5, quality: q, kinds: 2 });
  for (const s of [-1, 1]) lamp(rig, facingOut([s * (half + 0.7), spring + 0.9, L / 2 + 0.16], [0, -0.3, 1]), { size: 0.34 });
  const m = habMaterials({ seed, dust: DUST });
  root.add(rig.group({ panel: m.panel, metal: m.metal, floor: [m.panel[0], { shadow: false }], leaf: [{ ...LEAF, emissive: 0x24361a, emissiveIntensity: 0.6 }, { shadow: false }], glow: [{ emissive: 0xff8fd6, emissiveIntensity: 1.5, roughness: 0.4 }, { shadow: false }] }));
  const glass = mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.05, L, 48, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), standard({ color: 0xe3f2ee, transparent: true, opacity: 0.16, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffc4e6, emissiveIntensity: 0.12 }));
  // Laid down, a half cylinder from a quarter turn opens downward or upward by its start angle: keep the upper half.
  if (new THREE.Box3().setFromObject(glass).min.y < -1) glass.rotation.z = Math.PI;
  glass.castShadow = glass.receiveShadow = false; root.add(glass);
  return root;
}

// A vaulted hangar with its door rolled up, open on +Z. The floor is the ground, so a rover can drive in.
export function roverGarage({ width = 26, depth = 24, name = 'ROVER GARAGE' } = {}) {
  const root = new THREE.Group(), rig = new Rig(), half = width / 2, spring = 4.5, H = spring + half * 0.72;
  const arch = (h, wall, len) => { const s = new THREE.Shape(), k = 0.72, o = h + wall; s.moveTo(o, 0); s.lineTo(o, spring); s.absellipse(0, spring, o, h * k + wall, 0, Math.PI, false); s.lineTo(-o, 0); s.lineTo(-h, 0); s.lineTo(-h, spring); s.absellipse(0, spring, h, h * k, Math.PI, 0, true); s.lineTo(h, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 40 }); };
  rig.add('panel', arch(half, 0.5, depth), HULL, { at: [0, 0, -depth / 2], tile: 6 });
  for (let i = 0; i <= 3; i++) rig.add('metal', arch(half + 0.3, 0.55, 0.6), i === 3 ? ORANGE : STEEL, { at: [0, 0, -depth / 2 + (i * (depth - 0.5)) / 3] });
  { const s = new THREE.Shape(); s.moveTo(half, 0); s.lineTo(half, spring); s.absellipse(0, spring, half, half * 0.72, 0, Math.PI, false); s.lineTo(-half, 0); s.closePath(); rig.add('panel', new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 40 }), 0xd8d2c5, { at: [0, 0, -depth / 2 + 0.02], tile: 5 }); }
  rig.box('floor', width - 0.4, 0.1, depth, 0xa8a59d, [0, 0.04, 0], null, 0.02, { tile: 5 }); rig.box('panel', width + 0.9, 1.6, depth - 0.2, 0x9c988e, [0, -0.83, 0], null, 0.05, { tile: 5 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) rig.box('metal', 0.3, 0.05, 0.9, i % 2 ? 0x3b3c3d : 0xe2b23a, [s * 5.4, 0.1, depth / 2 - 0.9 - i * 1.0], null, 0.01);
  // The rolled door over the opening.
  rig.add('panel', turnedZ([[0, -9], [0.95, -9], [0.95, 9], [0, 9]], 28).rotateY(Math.PI / 2), 0xb9bdc0, { at: [0, H - 1.6, depth / 2 - 1.5], tile: 2 });
  for (const s of [-1, 1]) for (const z of [-depth * 0.28, depth * 0.12]) { rig.box('metal', 0.5, 0.2, 5, 0xdedbd2, [s * 5.2, H - 1.7, z], null, 0.05); rig.box('glow', 0.36, 0.06, 4.7, 0xffffff, [s * 5.2, H - 1.83, z], null, 0.02); }
  // Work bench along the back, a tool board above it, spare wheels and a charging post.
  const bz = -depth / 2 + 2;
  rig.box('metal', 12, 0.25, 2.4, 0xc08a52, [-3, 3.1, bz], null, 0.06); for (const x of [-8.6, -3, 2.6]) rig.box('panel', 0.9, 2.9, 2.0, SLATE, [x, 1.5, bz], null, 0.06, { tile: 2 });
  rig.box('panel', 11, 3.4, 0.16, 0x4d5a63, [-3, 5.7, -depth / 2 + 0.62], null, 0.03, { tile: 3 });
  const rng = seededRandom(4);
  for (let i = 0; i < 15; i++) { const x = -7.8 + i * 0.68, h = 0.7 + rng() * 1.1, c = [0xd0652a, 0xe2b23a, 0xc9cccd, 0x4f8fb8][i % 4]; rig.rod('metal', [x, 6.8 - h, -depth / 2 + 0.78], [x, 6.8, -depth / 2 + 0.78], 0.07, c, { sides: 7 }); rig.box('metal', 0.34, 0.24, 0.14, 0x9aa0a4, [x, 6.8 - h, -depth / 2 + 0.8], [0, 0, rng() * 0.6], 0.03); }
  for (const [x, w, h, c] of [[-7.5, 1.4, 0.9, 0xb5402c], [-5, 0.9, 1.3, 0x3a6a8c], [-1.4, 1.9, 0.5, 0xc9cccd], [1.6, 1.1, 0.8, 0xe2b23a]]) rig.box('metal', w, h, 1.1, c, [x, 3.22 + h / 2, bz + 0.1], [0, x * 0.1, 0], 0.07);
  for (let i = 0; i < 3; i++) { rig.add('tyre', turnedZ([[0.9, -0.55], [1.35, -0.55], [1.5, -0.4], [1.5, 0.4], [1.35, 0.55], [0.9, 0.55], [0.9, -0.55]], 32), 0x6f7478, { matrix: new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(half - 1.2, 1.55, -8 + i * 3.2) }); rig.add('metal', turnedZ([[0, -0.2], [0.92, -0.35], [0.92, 0.35], [0, 0.2]], 24), 0xc9cccd, { matrix: new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(half - 1.2, 1.55, -8 + i * 3.2) }); }
  rig.box('panel', 1.5, 5.2, 1.2, HULL, [half - 1.6, 2.6, 4.6], null, 0.12, { tile: 3 }); rig.box('glow2', 0.05, 0.5, 0.7, 0xffffff, [half - 2.37, 4.3, 4.6], null, 0.01);
  rig.pipe('metal', [[half - 2.3, 3.2, 4.6], [half - 3.4, 1.4, 4.9], [half - 4.6, 0.25, 5.4], [half - 5.6, 0.2, 5.0]], 0.12, 0x2f3235, { sides: 8 });
  for (const s of [-1, 1]) lamp(rig, facingOut([s * 7.4, H - 1.6, depth / 2 + 0.55], [0, -0.35, 1]), { size: 0.5 });
  const m = habMaterials({ seed: 31, dust: DUST });
  root.add(rig.group({ panel: m.panel, metal: m.metal, floor: [m.panel[0], { shadow: false }], tyre: [{ roughness: 0.7 }, {}], glow: [{ emissive: 0xfff0cf, emissiveIntensity: 1.6 }, { shadow: false }], glow2: [{ emissive: 0x57e08c, emissiveIntensity: 1.6 }, { shadow: false }] }));
  const sign = label(name, 11, 1.8); sign.position.set(0, H + 0.1, depth / 2 + 0.78); root.add(sign);
  const light = new THREE.PointLight(0xffe6bf, 38, 36, 1.6); light.position.set(0, 9, 0); root.add(light);
  return root;
}

// ---------------------------------------------------------------------------
// Things that drive
// ---------------------------------------------------------------------------

/** A machined metal wheel, axle along X: a curved tread with chevron cleats, spring spokes and a hub. */
function marsWheel(r, w, { color = 0xb4b7b8, rim = 0x8a8e91, cleats = 28, hub = ORANGE } = {}) {
  const g = new Rig();
  g.add('metal', turned([[r * 0.86, -w / 2], [r * 0.94, -w / 2], [r * 0.99, -w * 0.25], [r, 0], [r * 0.99, w * 0.25], [r * 0.94, w / 2], [r * 0.86, w / 2], [r * 0.88, 0], [r * 0.86, -w / 2]], 44).rotateZ(Math.PI / 2), color);
  for (let i = 0; i < cleats; i++) for (const s of [-1, 1]) { const a = (i / cleats) * TAU; g.add('metal', bevelBox(w * 0.5, 0.07, 0.07, 0.018), rim, { matrix: new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(s * w * 0.225, r * 0.985, 0)).multiply(new THREE.Matrix4().makeRotationY(s * 0.42)) }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, p = (t, b, x) => [x, Math.cos(a + b) * r * t, Math.sin(a + b) * r * t]; g.pipe('metal', [p(0.2, 0, 0), p(0.5, 0.28, w * 0.16), p(0.88, 0.1, 0)], 0.05 * r + 0.015, rim, { sides: 6 }); }
  g.add('metal', turned([[0, -w * 0.34], [r * 0.24, -w * 0.34], [r * 0.28, -w * 0.22], [r * 0.28, w * 0.22], [r * 0.24, w * 0.34], [0, w * 0.34]], 24).rotateZ(Math.PI / 2), hub);
  return g.batches.metal;
}
const wheelMesh = (parts, dust = 0.5) => { const g = new Rig(); g.batches.metal = parts; const m = g.mesh('metal', { roughness: 0.5, metalness: 0.2 }); const c = m.geometry.attributes.color, d = new THREE.Color(MARS_DUST); for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) + (d.r - c.getX(i)) * dust, c.getY(i) + (d.g - c.getY(i)) * dust, c.getZ(i) + (d.b - c.getZ(i)) * dust); return m; };

/** The town's own rover: a pressurised cabin on six wheels, front +Z, 19ft long. `userData.wheels` for driving it. */
export function crewRoverModel({ number = '2', crew = true } = {}) {
  const root = new THREE.Group(), rig = new Rig(), R = 1.55, Y = 2.75;
  // Cabin: a long rounded pressure hull, wider than it is tall, with a big faceted front.
  const hull = (z0, z1, w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, z0 + 0.25); };
  rig.add('panel', hull(-6.6, 5.4, 6.6, 5.1, 1.5), HULL, { at: [0, Y + 2.9, 0], tile: 4.5 });
  rig.add('metal', hull(-6.7, 5.5, 6.75, 0.75, 0.3), ORANGE, { at: [0, Y + 1.25, 0] });
  // The nose tapers to the windscreen.
  const nose = new THREE.CylinderGeometry(1, 1, 1, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2); { const p = nose.attributes.position; for (let i = 0; i < p.count; i++) { const f = p.getZ(i) > 0, sx = Math.sign(p.getX(i)) * (Math.abs(p.getX(i)) > 1e-3 ? 1 : 0), sy = Math.sign(p.getY(i)) * (Math.abs(p.getY(i)) > 1e-3 ? 1 : 0); p.setXYZ(i, sx * (f ? 2.5 : 3.45), sy > 0 ? (f ? 1.15 : 2.6) : sy < 0 ? (f ? -1.9 : -2.5) : 0, f ? 8.0 : 5.2); } nose.computeVertexNormals(); }
  rig.add('panel', nose, HULL, { at: [0, Y + 2.9, 0], tile: 4.5 });
  const pane = (a, b, c, d, who = 0) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1].map((v, i) => (i % 2 ? v : (v + who) / 2)), 2)); g.computeVertexNormals(); return g; };
  // Windscreen: two panes across the slope, one down each cheek, a pillar between.
  const low = [2.36, Y + 3.2, 8.03], top = [2.36, Y + 3.95, 8.03];
  rig.add('screen', pane([-low[0], low[1], low[2]], [-0.08, low[1], low[2]], [-0.08, top[1], top[2]], [-top[0], top[1], top[2]], 1), 0xffffff, { uv: 'keep' });
  rig.add('screen', pane([0.08, low[1], low[2]], low, top, [0.08, top[1], top[2]], 1), 0xffffff, { uv: 'keep' });
  const slopeY = (z) => Y + 2.9 + 1.15 + ((8.0 - z) / 2.8) * 1.45 + 0.05, sx = (z) => 2.5 + ((8.0 - z) / 2.8) * 0.95 - 0.22;
  for (const [a, b, who] of [[-1, -0.03, 1], [0.03, 1, 0]]) rig.add('screen', pane([a * sx(7.8), slopeY(7.8), 7.83], [b * sx(7.8), slopeY(7.8), 7.83], [b * sx(5.75), slopeY(5.75), 5.8], [a * sx(5.75), slopeY(5.75), 5.8], who), 0xffffff, { uv: 'keep' });
  for (const s of [-1, 1]) {
    const x = (z) => s * (2.5 + ((8.0 - z) / 2.8) * 0.95 + 0.03), q = [[x(7.75), Y + 3.3, 7.75], [x(5.7), Y + 3.3, 5.7], [x(5.7), Y + 4.75, 5.7], [x(7.75), Y + 3.95, 7.75]];
    rig.add('screen', s > 0 ? pane(...q, 1) : pane(q[1], q[0], q[3], q[2], 1), 0xffffff, { uv: 'keep' });
    // Side windows and a docking hatch.
    for (const z of [3.6, 1.2]) { rig.box('metal', 0.14, 1.5, 1.8, SLATE, [s * 3.56, Y + 3.7, z], null, 0.05); const glass = new THREE.PlaneGeometry(1.5, 1.2), t = glass.attributes.uv; for (let i = 0; i < t.count; i++) t.setX(i, 0.55 + t.getX(i) * 0.3); rig.add('screen', glass, 0xffffff, { at: [s * 3.64, Y + 3.7, z], rot: [0, (s * Math.PI) / 2, 0], uv: 'keep' }); }
    rig.box('metal', 0.3, 0.3, 11.4, GREY, [s * 3.7, Y + 0.75, -0.7], null, 0.06);
    // Rocker arms and suspension.
    rig.run('metal', [[s * 3.5, R + 0.1, 5.0], [s * 3.5, Y + 0.6, 2.9], [s * 3.5, R + 0.1, 0.2]], 0.2, 0xdad5ca, { sides: 10 });
    rig.run('metal', [[s * 3.5, Y + 0.6, 2.9], [s * 3.5, Y + 0.6, -2.4], [s * 3.5, R + 0.1, -4.6]], 0.2, 0xdad5ca, { sides: 10 });
    lamp(rig, facingOut([s * 1.9, Y + 1.75, 7.85], [s * 0.12, -0.08, 1]), { size: 0.42 }); lamp(rig, facingOut([s * 2.3, Y + 5.75, 4.9], [s * 0.2, -0.2, 1]), { size: 0.42 });
    rig.rod('metal', [s * 2.6, Y + 5.5, -6.0], [s * 2.6, Y + 5.95, -6.0], 0.06, STEEL, { sides: 7 }); rig.rod('metal', [s * 2.6, Y + 5.95, -6.0], [s * 2.6, Y + 5.95, 3.8], 0.07, STEEL, { sides: 7 }); rig.rod('metal', [s * 2.6, Y + 5.5, 3.8], [s * 2.6, Y + 5.95, 3.8], 0.06, STEEL, { sides: 7 });
    // Suit ports at the back: the suits hang outside and the crew climb in from the cabin.
    rig.box('panel', 2.4, 4.0, 0.3, 0xcfd3d6, [s * 1.5, Y + 3.1, -6.75], null, 0.1, { tile: 2 });
  }
  hatch(rig, facingOut([3.52, Y + 3.0, -2.6], [1, 0, 0]), 1.45); 
  rig.box('panel', 4.6, 0.5, 6.4, 0xd9d3c6, [0, Y + 5.75, -2.2], null, 0.1, { tile: 3 });
  for (const [x, z, w, d, h, c] of [[-1.3, -4.4, 1.8, 1.6, 1.0, ORANGE], [0.9, -4.2, 2.0, 2.0, 0.8, 0xd9d3c6], [-1.0, -2.2, 2.2, 1.6, 0.7, SLATE]]) rig.box('panel', w, h, d, c, [x, Y + 6.0 + h / 2, z], null, 0.1, { tile: 2 });
  rig.box('cell', 4.2, 0.06, 3.6, 0xffffff, [0, Y + 6.35, 1.0], [0.02, 0, 0], 0.01, { tile: 3.5 }); rig.box('metal', 4.4, 0.12, 3.8, GREY, [0, Y + 6.27, 1.0], [0.02, 0, 0], 0.03); rig.box('metal', 0.5, 0.5, 0.5, GREY, [0, Y + 5.95, 1.0], null, 0.05);
  rig.rod('metal', [2.4, Y + 5.6, -5.6], [2.4, Y + 9.0, -5.6], 0.05, STEEL, { sides: 7 }); rig.add('beacon', new THREE.SphereGeometry(0.2, 14, 10), 0xffffff, { at: [2.4, Y + 9.1, -5.6] });
  rig.box('metal', 5.2, 0.7, 11.5, SLATE, [0, Y + 0.35, -0.6], null, 0.1);
  rig.run('metal', [[-2.6, 1.9, 8.1], [2.6, 1.9, 8.1]], 0.16, GREY, { sides: 9 }); for (const s of [-1, 1]) rig.rod('metal', [s * 1.8, 1.9, 8.1], [s * 1.8, Y + 0.5, 5.2], 0.12, GREY, { sides: 8 });
  const cells = solarTexture({ nx: 6, ny: 6 });
  const cab = canvasTexture(1024, 256, (ctx) => { for (const k of [0, 1]) { const w = 512, h = 256; ctx.save(); ctx.translate(k * w, 0); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6fa6bf'); g.addColorStop(0.5, '#24404f'); g.addColorStop(1, '#152630'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (crew && !k) { ctx.fillStyle = '#ffce8a'; ctx.fillRect(0, h * 0.86, w, 6); ctx.fillStyle = '#d0652a'; ctx.beginPath(); ctx.roundRect(w * 0.36, h * 0.62, w * 0.3, h * 0.6, 30); ctx.fill(); ctx.fillStyle = '#a9714b'; ctx.beginPath(); ctx.arc(w * 0.51, h * 0.47, h * 0.17, 0, TAU); ctx.fill(); ctx.fillStyle = '#2b1c14'; ctx.beginPath(); ctx.arc(w * 0.51, h * 0.42, h * 0.18, Math.PI, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,240,214,0.34)'; ctx.beginPath(); ctx.moveTo(w * 0.05, 0); ctx.lineTo(w * 0.26, 0); ctx.lineTo(w * 0.1, h); ctx.lineTo(0, h); ctx.lineTo(0, h * 0.3); ctx.fill(); ctx.restore(); }
  });
  const m = habMaterials({ seed: 41, dust: { ...DUST, top: 5, amount: 0.55 } });
  root.add(rig.group({ panel: m.panel, metal: m.metal, screen: [{ map: cab, emissiveMap: cab, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.12 }, { shadow: false }], cell: [{ map: cells, emissiveMap: cells, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.35 }, { shadow: false }], glow: [{ emissive: 0xfff4d8, emissiveIntensity: 1.3 }, { shadow: false }], beacon: [{ emissive: 0xff8a2a, emissiveIntensity: 1.8 }, { shadow: false }] }));
  for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), standard({ transparent: true, roughness: 0.6, map: canvasTexture(256, 256, (ctx, w, h) => { ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#d0652a'; ctx.beginPath(); ctx.arc(w / 2, h / 2, 118, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '700 170px "Helvetica Neue", Arial, sans-serif'; ctx.fillText(number, w / 2, h / 2 + 60); }) })); n.material.transparent = false; n.material.alphaTest = 0.5; n.position.set(s * 3.58, Y + 3.7, s > 0 ? -5.5 : -0.9); n.rotation.y = (s * Math.PI) / 2; root.add(n); }
  const proto = wheelMesh(marsWheel(R, 1.35));
  root.userData.wheels = [];
  for (const s of [-1, 1]) for (const z of [5.0, 0.2, -4.6]) { const w = z === 5.0 && s < 0 ? proto : new THREE.Mesh(proto.geometry.clone(), proto.material.clone()); w.castShadow = w.receiveShadow = true; const h = new THREE.Group(); h.position.set(s * 4.25, R, z); h.add(w); root.add(h); root.userData.wheels.push({ wheel: w, side: s }); }
  return root;
}
export const crewRover = (o) => crewRoverModel(o);

// NASA's kind of rover, front +X: a body on a rocker-bogie, a mast with eyes, an arm, and a finned power unit.
export function marsRover({ length = 10 } = {}) {
  const k = length / 10, root = new THREE.Group(), g = new THREE.Group(), rig = new Rig(), R = 0.86, Y = 2.55;
  rig.box('panel', 5.4, 1.5, 3.5, 0xe9e5da, [0, Y + 0.3, 0], null, 0.14, { tile: 3.4 });
  rig.box('panel', 6.0, 0.16, 3.9, 0xf4f1e9, [0.1, Y + 1.13, 0], null, 0.05, { tile: 3 });
  rig.box('metal', 5.0, 0.3, 3.1, 0x55595e, [0, Y - 0.55, 0], null, 0.08);
  for (const [x, z, w, d, h, c] of [[1.6, -0.9, 1.0, 1.1, 0.5, 0xcfd3d6], [-0.6, 0.9, 1.4, 1.0, 0.42, 0xc7a24a], [-1.5, -0.8, 1.2, 1.3, 0.55, 0xcfd3d6], [0.5, -0.2, 0.7, 0.7, 0.36, 0x7c8286]]) rig.box(c === 0xc7a24a ? 'foil' : 'panel', w, h, d, c, [x, Y + 1.2 + h / 2, z], null, 0.06, { tile: 2 });
  for (const s of [-1, 1]) {
    const z = s * 2.0;
    rig.run('metal', [[3.4, R + 0.55, z + s * 0.2], [2.7, Y + 0.1, z], [0.4, Y + 0.35, z], [-1.3, Y - 0.55, z]], 0.13, 0xd9d6cc, { sides: 9 });
    rig.run('metal', [[0, R + 0.55, z + s * 0.2], [-1.3, Y - 0.55, z], [-3.4, R + 0.55, z + s * 0.2]], 0.12, 0xd9d6cc, { sides: 9 });
    rig.add('metal', turnedZ([[0, -0.2], [0.27, -0.2], [0.27, 0.2], [0, 0.2]], 20), 0x9aa0a4, { at: [0.4, Y + 0.35, z] });
    for (const x of [3.4, 0, -3.4]) { rig.rod('metal', [x, R, s * 2.05], [x, R + 0.6, s * 2.2], 0.1, 0x9aa0a4, { sides: 8 }); }
  }
  // Mast and head.
  rig.rod('metal', [1.9, Y + 1.1, 1.25], [1.9, Y + 4.7, 1.25], 0.16, 0xe9e5da, { r2: 0.13, sides: 14 }); rig.add('metal', turned([[0, 0], [0.3, 0], [0.3, 0.3], [0.2, 0.42], [0, 0.42]], 18), 0x9aa0a4, { at: [1.9, Y + 1.15, 1.25] });
  const head = new Rig();
  head.box('panel', 0.85, 0.8, 1.9, 0xf0ede4, [0.05, 0.42, 0], null, 0.12, { tile: 2 });
  for (const [z, r] of [[-0.62, 0.17], [0.62, 0.17], [-0.24, 0.1], [0.24, 0.1]]) { head.add('metal', turned([[r * 0.7, 0], [r * 1.25, 0], [r * 1.25, 0.16], [r * 0.7, 0.16], [r * 0.7, 0]], 20).rotateZ(-Math.PI / 2), 0x43484d, { at: [0.46, 0.36, z] }); head.add('eye', new THREE.SphereGeometry(r * 0.86, 16, 10).scale(0.5, 1, 1), 0xffffff, { at: [0.52, 0.36, z] }); }
  head.add('eye', new THREE.CylinderGeometry(0.26, 0.26, 0.1, 24).rotateZ(Math.PI / 2), 0xffffff, { at: [0.45, 0.9, 0] }); head.add('metal', turned([[0.26, 0], [0.36, 0], [0.36, 0.3], [0.26, 0.3], [0.26, 0]], 24).rotateZ(-Math.PI / 2), 0xd9d6cc, { at: [0.25, 0.9, 0] }); head.box('panel', 0.5, 0.5, 0.6, 0xe9e5da, [0.02, 0.9, 0], null, 0.08, { tile: 2 });
  // Arm.
  rig.run('metal', [[2.8, Y - 0.1, -0.7], [4.2, Y + 0.65, -0.7], [5.1, Y - 0.75, -0.7]], 0.15, 0xe2ded3, { sides: 10 }); rig.add('metal', turned([[0, -0.45], [0.42, -0.45], [0.5, -0.25], [0.5, 0.25], [0.34, 0.45], [0, 0.45]], 20), 0x8f959a, { at: [5.1, Y - 1.0, -0.7] });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; rig.rod('metal', [5.1 + Math.cos(a) * 0.36, Y - 1.0, -0.7 + Math.sin(a) * 0.36], [5.1 + Math.cos(a) * 0.62, Y - 1.35, -0.7 + Math.sin(a) * 0.62], 0.13, [0xc7a24a, 0xd9d6cc, 0x55595e, 0xd0652a][i], { sides: 8 }); }
  // Power unit with its fins, and the hexagonal antenna.
  rig.add('metal', turned([[0, -1.1], [0.42, -1.1], [0.5, -0.95], [0.5, 0.95], [0.42, 1.1], [0, 1.1]], 24).rotateZ(Math.PI / 2 + 0.35), 0x6a7076, { at: [-3.7, Y + 1.0, 0] });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, m = new THREE.Matrix4().makeRotationZ(0.35).setPosition(-3.7, Y + 1.0, 0).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(0, 0.72, 0)); rig.add('metal', bevelBox(1.9, 0.6, 0.06, 0.02), 0xeceae2, { matrix: m }); }
  rig.rod('metal', [-0.9, Y + 1.2, -1.45], [-0.9, Y + 2.1, -1.45], 0.09, 0xd9d6cc, { sides: 9 }); rig.add('panel', new THREE.CylinderGeometry(0.85, 0.85, 0.12, 6), 0xf0ede4, { at: [-0.9, Y + 2.25, -1.45], rot: [-0.45, 0.4, 0], tile: 1 });
  const m = habMaterials({ seed: 14, cells: 5 }), foil = foilTexture({ seed: 3 }), eye = [{ color: 0x9fc4d8, emissive: 0x173242, emissiveIntensity: 0.8, roughness: 0.08 }, { shadow: false }], dust = { ...DUST, top: 3.2, amount: 0.5 };
  g.add(rig.group({ panel: [m.panel[0], { dust }], metal: [m.metal[0], { dust }], foil: [{ map: foil, roughness: 0.35, metalness: 0.25 }, {}] }));
  const neck = head.group({ panel: [m.panel[0], {}], metal: [m.metal[0], {}], eye }); neck.position.set(1.9, Y + 4.7, 1.25); g.add(neck);
  const proto = marsWheel(R, 1.15, { cleats: 24, hub: 0x55595e }), all = [];
  for (const s of [-1, 1]) for (const x of [3.4, 0, -3.4]) for (const p of proto) { const q = p.clone(); q.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, R, s * 2.3)); all.push(q); }
  g.add(wheelMesh(all, 0.42));
  g.scale.setScalar(k); root.add(g);
  let t = 0; root.userData.tick = { update(dt) { if (reducedMotion()) return; t += dt; neck.rotation.y = Math.sin(t * 0.35) * 0.9; } };
  return root;
}

// ---------------------------------------------------------------------------
// The helicopter
// ---------------------------------------------------------------------------

function copter(span) {
  const s = span / 4, root = new THREE.Group(), g = new THREE.Group(), rig = new Rig();
  rig.box('foil', 0.62, 0.62, 0.5, 0xd8b064, [0, 1.12, 0], null, 0.07, { tile: 0.7 }); rig.box('metal', 0.66, 0.1, 0.54, 0x3d4247, [0, 1.46, 0], null, 0.03); rig.box('metal', 0.5, 0.14, 0.4, 0x55595e, [0, 0.76, 0], null, 0.03);
  rig.add('eye', new THREE.SphereGeometry(0.085, 14, 10), 0xffffff, { at: [0.12, 1.1, 0.25] }); rig.add('metal', new THREE.TorusGeometry(0.1, 0.025, 7, 18), 0x3d4247, { at: [0.12, 1.1, 0.26] });
  rig.box('metal', 0.2, 0.1, 0.02, ORANGE, [-0.15, 1.1, 0.256], null, 0.004);
  for (let i = 0; i < 4; i++) { const a = TAU / 8 + (i * TAU) / 4, c = Math.cos(a), z = Math.sin(a); rig.pipe('metal', [[c * 0.22, 1.42, z * 0.22], [c * 0.62, 0.9, z * 0.62], [c * 1.06, 0.06, z * 1.06]], 0.034, 0x3d4247, { sides: 8 }); rig.add('metal', new THREE.SphereGeometry(0.07, 10, 7).scale(1, 0.6, 1), 0x55595e, { at: [c * 1.06, 0.045, z * 1.06] }); }
  rig.rod('metal', [0, 1.45, 0], [0, 2.72, 0], 0.05, 0x9aa0a4, { sides: 12 }); rig.box('cell', 0.8, 0.03, 0.56, 0xffffff, [0, 2.76, 0], null, 0.008, { tile: 0.8 }); rig.box('metal', 0.86, 0.04, 0.62, 0xc9cccd, [0, 2.73, 0], null, 0.01); rig.rod('metal', [0.2, 2.76, 0.1], [0.2, 3.1, 0.1], 0.012, 0xc9cccd, { sides: 5 });
  const cells = solarTexture({ nx: 6, ny: 6, cell: 32 }), foil = foilTexture({ seed: 5, size: 256 });
  g.add(rig.group({ foil: [{ map: foil, bumpMap: foil, bumpScale: 0.8, roughness: 0.35, metalness: 0.22 }, {}], metal: [{ roughness: 0.5, metalness: 0.15 }, {}], eye: [{ color: 0x9fc4d8, roughness: 0.08 }, { shadow: false }], cell: [{ map: cells, emissiveMap: cells, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.35 }, { shadow: false }] }));
  // Two rotors on one shaft, turning opposite ways. The blade twists and tapers from root to tip.
  const rotors = [1, -1].map((dir, r) => {
    const q = new Rig(), pos = [], idx = [], N = 9;
    for (let i = 0; i <= N; i++) { const t = i / N, x = 0.14 + t * 1.86, w = (0.1 + 0.24 * Math.sin(Math.min(1, t * 1.25 + 0.06) * Math.PI * 0.62)) * (t > 0.92 ? 0.7 : 1), tw = dir * (0.34 - 0.22 * t); for (const [a, b] of [[-0.42, 0], [0.05, 0.028], [0.58, 0], [0.05, -0.012]]) pos.push(x, Math.sin(tw) * a * w + b, Math.cos(tw) * a * w); }
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4); idx.push(a, a + 4, b, b, a + 4, b + 4); } idx.push(0, 1, 2, 0, 2, 3); const e = N * 4; idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
    const blade = new THREE.BufferGeometry(); blade.setIndex(idx); blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); blade.computeVertexNormals();
    for (const f of [0, Math.PI]) q.add('metal', blade.clone(), 0xe6e3da, { rot: [0, f, 0], tint: (p) => (Math.abs(p.x) > 1.72 ? [0.62, 0.13, 0.03] : [0.72, 0.7, 0.64]) });
    q.add('metal', turned([[0, -0.1], [0.14, -0.1], [0.16, 0], [0.14, 0.1], [0, 0.1]], 18), 0x55595e);
    const m = q.mesh('metal', { roughness: 0.55, side: THREE.DoubleSide }); m.position.y = r ? 2.42 : 1.98; m.rotation.y = r * 1.2; g.add(m); return { m, dir };
  });
  // At speed a blade is a blur: a faint disc stands in for it.
  const disc = mesh(new THREE.RingGeometry(0.3, 2.0, 56, 1).rotateX(-Math.PI / 2), standard({ color: 0xf3ead8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }), 0, 2.2, 0); disc.castShadow = disc.receiveShadow = false; g.add(disc);
  g.scale.setScalar(s); root.add(g);
  let speed = 3, low = null, last = null;
  root.userData.tick = { update(dt) {
    const y = root.position.y; if (low === null || y < low) low = y;
    // The rotors run up whenever it is off the ground, whatever program has lifted it.
    const flying = y > low + 0.05 || (last !== null && y > last + 1e-4); last = y;
    speed += ((flying ? 26 : 3) - speed) * Math.min(1, dt * 1.6); disc.material.opacity = Math.max(0, (speed - 8) / 18) * 0.2;
    if (reducedMotion()) return;
    for (const { m, dir } of rotors) m.rotation.y += dir * speed * dt;
  } };
  return root;
}

export function landingPad({ radius = 4.4 } = {}) {
  const rig = new Rig(), root = new THREE.Group();
  rig.add('panel', turned([[0, -0.4], [radius, -0.4], [radius, 0.1], [radius - 0.1, 0.16], [0, 0.16]], 48), 0x8f8d86, { tile: 4 });
  const n = Math.round(radius * 2.2); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; rig.add('metal', turned([[0, 0], [0.13, 0], [0.13, 0.1], [0, 0.12]], 10), 0x55595e, { at: [Math.sin(a) * (radius - 0.35), 0.14, Math.cos(a) * (radius - 0.35)] }); rig.add('glow', new THREE.SphereGeometry(0.09, 10, 6), 0xffffff, { at: [Math.sin(a) * (radius - 0.35), 0.26, Math.cos(a) * (radius - 0.35)] }); }
  const m = habMaterials({ seed: 8, dust: { ...DUST, top: 1, amount: 0.35, up: 0.25 } });
  root.add(rig.group({ panel: m.panel, metal: m.metal, glow: [{ emissive: 0x7fe3ff, emissiveIntensity: 1.5 }, { shadow: false }] }));
  const paint = mesh(new THREE.CircleGeometry(radius - 0.7, 48).rotateX(-Math.PI / 2), standard({ roughness: 0.9, map: canvasTexture(512, 512, (ctx, w) => { const c = w / 2; ctx.fillStyle = '#8d857a'; ctx.fillRect(0, 0, w, w); const rng = seededRandom(3); for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(${rng() < 0.6 ? '163,96,58' : '60,56,52'},${rng() * 0.12})`; ctx.beginPath(); ctx.ellipse(rng() * w, rng() * w, 6 + rng() * 40, 4 + rng() * 16, rng() * 3, 0, TAU); ctx.fill(); } ctx.strokeStyle = '#f2e8d6'; ctx.lineWidth = 20; ctx.beginPath(); ctx.arc(c, c, c * 0.82, 0, TAU); ctx.stroke(); ctx.fillStyle = '#e0702c'; ctx.textAlign = 'center'; ctx.font = '700 230px "Helvetica Neue", Arial, sans-serif'; ctx.fillText('H', c, c + 82); }) }), 0, 0.175, 0);
  paint.castShadow = false; root.add(paint);
  return root;
}
export const scoutCopter = ({ rotorSpan = 8 } = {}) => copter(rotorSpan);
export function marsHelicopter({ rotorSpan = 4 } = {}) {
  const root = new THREE.Group(), pad = landingPad({ radius: 4.4 }), c = copter(rotorSpan), tick = c.userData.tick; c.userData = {}; c.position.y = 0.16; root.add(pad, c); root.userData.tick = tick; return root;
}

// ---------------------------------------------------------------------------
// Water, power, weather, cargo
// ---------------------------------------------------------------------------

function iceTexture() {
  const rng = seededRandom(12);
  return canvasTexture(256, 256, (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4fbff'); g.addColorStop(1, '#c9e6f2'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(120,74,46,${0.1 + rng() * 0.34})`; ctx.fillRect(0, rng() * h, w, 2 + rng() * 9); } for (let i = 0; i < 160; i++) { ctx.fillStyle = `rgba(255,255,255,${rng() * 0.8})`; ctx.beginPath(); ctx.arc(rng() * w, rng() * h, 0.6 + rng() * 2.2, 0, TAU); ctx.fill(); } });
}

// A derrick over the hole, its string turning; the cores it has brought up; and the tank the meltwater goes to.
export function iceDrillRig({ height = 16 } = {}) {
  const root = new THREE.Group(), rig = new Rig(), H = height, foot = 3.0, topR = 0.95, c = (y) => foot + ((topR - foot) * y) / H;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { rig.rod('metal', [sx * foot, 0, sz * foot], [sx * topR, H, sz * topR], 0.17, 0xe4dfd4, { r2: 0.13, sides: 10 }); rig.add('panel', turned([[0, -0.3], [0.75, -0.3], [0.75, 0.12], [0.55, 0.28], [0, 0.28]], 20), GREY, { at: [sx * foot, 0, sz * foot], tile: 2 }); }
  const L = 5; for (let i = 0; i < L; i++) { const y0 = 0.8 + (i * (H - 1.2)) / L, y1 = 0.8 + ((i + 1) * (H - 1.2)) / L, a = c(y0), b = c(y1); for (let f = 0; f < 4; f++) { const m = new THREE.Matrix4().makeRotationY((f * Math.PI) / 2); const go = (p, q, r, col) => rig.add('metal', new THREE.CylinderGeometry(r, r, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), 7).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize())).setPosition((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)), col, { matrix: m }); if (f !== 0 || i > 1) { go([-a, y0, a], [b, y1, b], 0.065, 0xcfc9bc); go([a, y0, a], [-b, y1, b], 0.065, 0xcfc9bc); } go([-b, y1, b], [b, y1, b], 0.085, i % 2 ? ORANGE : 0xe4dfd4); } }
  rig.box('panel', 2.8, 0.5, 2.8, SLATE, [0, H + 0.2, 0], null, 0.1, { tile: 2 }); rig.add('metal', turned([[0, -0.3], [0.62, -0.3], [0.7, -0.2], [0.7, 0.2], [0.62, 0.3], [0, 0.3]], 26).rotateZ(Math.PI / 2), ORANGE, { at: [0, H + 0.95, 0] });
  // Round the hole: a platform, a winch and the collar.
  rig.box('panel', 4.4, 0.3, 4.4, 0xb9bcbb, [0, 0.5, 0], null, 0.06, { tile: 2 }); rig.add('metal', turned([[0.72, 0], [1.05, 0], [1.05, 0.55], [0.72, 0.55], [0.72, 0]], 30), ORANGE, { at: [0, 0.6, 0] });
  rig.add('metal', turned([[0, -0.9], [0.8, -0.9], [0.8, -0.75], [0.4, -0.7], [0.4, 0.7], [0.8, 0.75], [0.8, 0.9], [0, 0.9]], 26).rotateZ(Math.PI / 2), STEEL, { at: [0, 1.5, -3.6] }); rig.box('panel', 2.6, 0.8, 1.6, SLATE, [0, 0.5, -3.6], null, 0.08, { tile: 2 }); rig.rod('metal', [0, 2.2, -3.4], [0, H + 0.9, -0.3], 0.03, 0x3d4247, { sides: 5 });
  // The tank, warm and lagged, with its pipe and gauge.
  rig.add('panel', turned([[0, 0.3], [2.0, 0.3], [2.1, 0.5], [2.1, 4.6], [1.9, 5.1], [1.2, 5.45], [0, 5.55]], 40), HULL, { at: [-6.8, 0, 2.4], tile: 4 }); for (const y of [1.0, 4.3]) rig.add('metal', new THREE.TorusGeometry(2.12, 0.09, 8, 44).rotateX(Math.PI / 2), 0x4f8fb8, { at: [-6.8, y, 2.4] });
  rig.pipe('metal', [[-0.9, 0.9, 0.9], [-2.6, 0.7, 1.6], [-4.0, 0.7, 2.2], [-4.9, 1.0, 2.4]], 0.17, 0x4f8fb8, { sides: 9 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6; rig.box('metal', 0.4, 0.7, 0.4, GREY, [-6.8 + Math.cos(a) * 1.7, 0.2, 2.4 + Math.sin(a) * 1.7], null, 0.05); }
  // Core boxes: each row one drilled length, dusty at the top and clean ice below.
  const ice = [];
  for (let b = 0; b < 2; b++) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.5, 0, 0)).setPosition(4.6 + b * 3.4 - 0.4, 2.3, 3.4); rig.add('metal', bevelBox(3.0, 0.16, 3.9, 0.04), 0xc08a52, { matrix: m.clone() }); for (let i = 0; i < 5; i++) { rig.add('metal', bevelBox(0.07, 0.34, 3.9, 0.02), 0xa8713c, { matrix: placeOn(m, -1.45 + i * 0.725, 0.2, 0) }); if (i < 4) for (let j = 0; j < 3; j++) { const len = 1.18, g = new THREE.CylinderGeometry(0.25, 0.25, len, 18).rotateX(Math.PI / 2); ice.push(j); const dirty = b * 4 + i < 2 || (j === 0 && i % 2 === 0); rig.add(dirty ? 'soil' : 'ice', g, dirty ? 0xb87850 : 0xb4d3df, { matrix: placeOn(m, -1.09 + i * 0.725, 0.3, -1.25 + j * 1.25), tile: 1.6 }); } } for (const sx of [-1.2, 1.2]) for (const z of [-1.5, 1.5]) rig.rod('metal', [4.2 + b * 3.4 + sx, 0, 3.4 + z * 0.88], [4.2 + b * 3.4 + sx, 2.22 - z * 0.48, 3.4 + z * 0.88], 0.07, STEEL, { sides: 7 }); }
  // What has come up the hole, and frost where it is still cold.
  const spoil = brokenRock(3.0, { seed: 9, flatten: 0.3, detail: 24, planes: 5, color: 0x9c5a36, dust: MARS_DUST }); const heap = mesh(spoil, standard({ vertexColors: true, roughness: 1, ...regolithMaps() }), 4.2, 0, -4.6);
  const m = habMaterials({ seed: 23, dust: DUST }), ic = iceTexture();
  root.add(rig.group({ panel: m.panel, metal: m.metal, ice: [{ map: ic, emissive: 0x4f8aa6, emissiveIntensity: 0.16, roughness: 0.25 }, {}], soil: [{ map: ic, roughness: 0.9 }, {}] }));
  root.add(heap);
  // The moving part: motor head, string and bit, riding down as it cuts and back up for the next length.
  const s = new Rig(); s.rod('metal', [0, -3, 0], [0, H - 4.6, 0], 0.22, 0xb9bdc0, { sides: 14 });
  for (let i = 0; i < 90; i++) { const t = i / 90, a = t * TAU * 7; s.add('metal', bevelBox(0.42, 0.09, 0.3, 0.02), 0x8c9094, { matrix: new THREE.Matrix4().makeRotationY(-a).setPosition(0, -2.6 + t * 6.2, 0).multiply(new THREE.Matrix4().makeTranslation(0.4, 0, 0)).multiply(new THREE.Matrix4().makeRotationX(0.42)) }); }
  s.box('metal', 0.1, H - 8.5, 0.1, ORANGE, [0.2, H * 0.5 - 0.2, 0], null, 0.02);
  const h = new Rig(); h.box('panel', 2.0, 1.7, 1.5, ORANGE, [0, 0, 0], null, 0.14, { tile: 2 }); h.add('metal', turned([[0, -1.3], [0.45, -1.3], [0.5, -0.8], [0, -0.8]], 22), STEEL); h.box('metal', 2.5, 0.24, 0.24, STEEL, [0, 0.5, 0], null, 0.04);
  const string = s.mesh('metal', { roughness: 0.42, metalness: 0.2 }), motor = h.group({ panel: [m.panel[0], {}], metal: [m.metal[0], {}] }), lift = new THREE.Group(); motor.position.y = H - 3.9; lift.add(string, motor); root.add(lift);
  const read = new THREE.Group(); read.add(mesh(bevelBox(3.2, 2.1, 0.2, 0.06), standard({ color: 0x4a5158, roughness: 0.5 }))); const f = screen(3.0, 1.88, screenTexture('Ice extraction', ['DEPTH        18 ft', 'CORE TEMP    −58 °F', 'YIELD        41 L / sol', 'PURITY       98 %'], { accent: '#8fd3ee' })); f.position.z = 0.11; read.add(f); read.position.set(-6.8, 2.7, 4.62); root.add(read);
  let t = 0; const pose = () => { const u = (t % 14) / 14; lift.position.y = u < 0.75 ? -2.2 * (u / 0.75) : -2.2 * (1 - (u - 0.75) / 0.25); }; pose();
  root.userData.tick = { update(dt) { if (reducedMotion()) return; t += dt; pose(); string.rotation.y -= dt * (t % 14 < 10.5 ? 5 : 1.2); } };
  return root;
}

// The town's link to Earth: a lattice mast with a dish that keeps turning to follow it.
export function commsRelay({ height = 18 } = {}) {
  const root = new THREE.Group(), rig = new Rig(), H = height, foot = 1.9, top = 0.75, c = (y) => foot + ((top - foot) * y) / H;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { rig.rod('metal', [sx * foot, 0, sz * foot], [sx * top, H, sz * top], 0.13, 0xe8e3d8, { r2: 0.1, sides: 8 }); rig.add('panel', turned([[0, -0.3], [0.5, -0.3], [0.5, 0.15], [0, 0.2]], 16), GREY, { at: [sx * foot, 0, sz * foot], tile: 2 }); }
  for (let i = 0; i < 6; i++) { const y0 = 0.5 + (i * (H - 0.6)) / 6, y1 = 0.5 + ((i + 1) * (H - 0.6)) / 6, a = c(y0), b = c(y1); const ring = (y, r) => [[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]]; const A = ring(y0, a), B = ring(y1, b); for (let f = 0; f < 4; f++) { const g = (f + 1) % 4; rig.rod('metal', A[f], B[g], 0.05, 0xd3cec2, { sides: 6 }); rig.rod('metal', A[g], B[f], 0.05, 0xd3cec2, { sides: 6 }); rig.rod('metal', B[f], B[g], 0.065, i % 2 ? ORANGE : 0xe8e3d8, { sides: 6 }); } }
  rig.box('panel', 2.2, 0.3, 2.2, SLATE, [0, H + 0.05, 0], null, 0.06, { tile: 2 });
  rig.box('panel', 3.6, 2.8, 2.4, HULL, [4.0, 1.4, 0], null, 0.12, { tile: 3 }); rig.box('metal', 3.7, 0.2, 2.5, ORANGE, [4.0, 2.5, 0], null, 0.03); rig.pipe('metal', [[2.3, 0.6, 0.6], [1.6, 0.3, 0.7], [0.8, 0.6, 0.6], [0.7, 3, 0.5]], 0.09, 0x3d4247, { sides: 7 });
  const m = habMaterials({ seed: 17, dust: DUST }); root.add(rig.group({ panel: m.panel, metal: m.metal }));
  const f = screen(2.6, 1.6, screenTexture('Deep space link', ['TARGET       EARTH', 'DELAY        12 m 43 s', 'STATUS       LOCKED'], { accent: '#7fc4e0' })); f.position.set(4.0, 1.42, 1.22); root.add(f);
  const dish = trackingDish({ radius: 5.6, mast: 1.7, color: HULL, trim: ORANGE, seed: 6, speed: 0.16, sweep: 0.9, tilt: 0.62 }), tick = dish.userData.tick; dish.userData = {}; dish.position.y = H + 0.7; root.add(dish); root.userData.tick = tick;
  const beacon = mesh(new THREE.SphereGeometry(0.24, 14, 10), standard({ color: 0xffb0a0, emissive: 0xff3b2f, emissiveIntensity: 2.0, roughness: 0.3 }), 1.0, H + 0.42, 1.0); beacon.userData.isGlowMesh = true; beacon.castShadow = false; root.add(beacon);
  return root;
}

export function weatherMast({ height = 12 } = {}) {
  const root = new THREE.Group(), rig = new Rig(), H = height;
  rig.add('panel', turned([[0, -0.2], [1.1, -0.2], [1.1, 0.3], [0.9, 0.5], [0.3, 0.6], [0.2, 1.0], [0, 1.0]], 28), GREY, { tile: 2 }); rig.rod('metal', [0, 0.5, 0], [0, H - 0.15, 0], 0.17, 0xe8e3d8, { r2: 0.11, sides: 14 });
  rig.box('panel', 2.2, 2.0, 1.2, HULL, [0, 1.75, 0.75], null, 0.1, { tile: 2 }); rig.box('metal', 2.3, 0.14, 1.3, ORANGE, [0, 2.78, 0.75], null, 0.03);
  rig.box('cell', 2.3, 0.05, 1.5, 0xffffff, [0, H - 4.1, 0.9], [0.5, 0, 0], 0.01, { tile: 1.6 }); rig.box('metal', 2.4, 0.1, 1.6, STEEL, [0, H - 4.17, 0.87], [0.5, 0, 0], 0.02); rig.rod('metal', [0, H - 4.4, 0], [0, H - 4.2, 0.85], 0.06, STEEL, { sides: 7 });
  for (let i = 0; i < 6; i++) rig.add('panel', turned([[0.16, 0], [0.42, 0.02], [0.46, 0.07], [0.3, 0.13], [0.16, 0.13], [0.16, 0]], 22), 0xf6f4ee, { at: [0, H - 6.6 + i * 0.17, 0], tile: 1 });
  const cells = solarTexture({ nx: 6, ny: 6, cell: 32 }), m = habMaterials({ seed: 9 }); root.add(rig.group({ panel: m.panel, metal: m.metal, cell: [{ map: cells, emissiveMap: cells, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.35 }, {}] }));
  const cups = new Rig(); cups.add('metal', turned([[0, -0.2], [0.17, -0.2], [0.17, 0.15], [0.08, 0.25], [0, 0.25]], 16), GREY); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; cups.rod('metal', [0, 0, 0], [Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4], 0.04, STEEL, { sides: 7 }); cups.add('metal', turned([[0, -0.3], [0.17, -0.26], [0.27, -0.14], [0.31, 0.04], [0.28, 0.04], [0.23, -0.12], [0.14, -0.22], [0, -0.25]], 20, 60).rotateX(Math.PI / 2), ORANGE, { matrix: new THREE.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5) }); }
  const vane = new Rig(); vane.rod('metal', [0, 0, -1.0], [0, 0, 1.3], 0.05, STEEL, { sides: 7 }); vane.box('metal', 0.06, 0.9, 0.9, ORANGE, [0, 0.2, -1.1], null, 0.02); vane.add('metal', new THREE.ConeGeometry(0.13, 0.4, 12).rotateX(Math.PI / 2), STEEL, { at: [0, 0, 1.45] });
  const spin = cups.mesh('metal', { roughness: 0.5 }), turn = vane.mesh('metal', { roughness: 0.5 }); spin.position.y = H; turn.position.y = H - 2.2; root.add(spin, turn);
  const f = screen(1.8, 1.24, screenTexture('Weather', ['TEMP     −67 °F', 'WIND      19 mph', 'PRESSURE  0.09 psi', 'DUST      MODERATE'], { accent: '#7fc4e0' })); f.position.set(0, 1.75, 1.36); root.add(f);
  let t = 0; root.userData.tick = { update(dt) { if (reducedMotion()) return; t += dt; spin.rotation.y += dt * (3 + Math.sin(t * 0.5) * 1.4); turn.rotation.y = 0.5 + Math.sin(t * 0.3) * 0.5 + Math.sin(t * 0.83) * 0.15; } };
  return root;
}

// The ship that brought it all: four legs, foil, tanks, engines, and a ramp down on +Z.
export function marsLander({ deckHeight = 7, deckRadius = 7 } = {}) {
  const root = new THREE.Group(), rig = new Rig(), D = deckHeight, R = deckRadius, m8 = Math.PI / 8;
  const oct = (r0, r1, h) => new THREE.CylinderGeometry(r1, r0, h, 8).rotateY(m8);
  rig.add('foil', oct(R * 0.94, R * 0.98, 2.2), 0xd9b064, { at: [0, D - 0.7, 0], tile: 4 }); rig.add('panel', oct(R, R, 0.34), HULL, { at: [0, D + 0.55, 0], tile: 3.5 }); rig.add('metal', oct(R * 0.9, R * 0.7, 0.4).rotateX(Math.PI), SLATE, { at: [0, D - 1.95, 0] });
  for (let i = 0; i < 4; i++) {
    const a = TAU / 8 + (i * TAU) / 4, c = Math.cos(a), s = Math.sin(a), pad = [c * (R + 3.4), 0.3, s * (R + 3.4)];
    rig.run('metal', [[c * R * 0.9, D + 0.1, s * R * 0.9], pad], 0.24, 0xe8e3d8, { sides: 12 });
    for (const q of [-0.32, 0.32]) rig.rod('metal', [Math.cos(a + q) * R * 0.88, D - 1.6, Math.sin(a + q) * R * 0.88], [c * (R + 2.1), 2.0, s * (R + 2.1)], 0.12, STEEL, { sides: 9 });
    rig.add('panel', turned([[0, -0.15], [1.4, -0.15], [1.45, 0.08], [1.1, 0.3], [0.3, 0.42], [0, 0.42]], 28), 0xc9c4b8, { at: [pad[0], 0.02, pad[2]], tile: 2 });
    const e = (i * TAU) / 4; rig.add('metal', turned([[1.0, 0], [1.06, 0], [0.8, 0.9], [0.5, 1.6], [0.3, 1.9], [0, 1.9], [0, 1.8], [0.24, 1.8], [0.44, 1.5], [0.74, 0.86], [1.0, 0]], 28, 50), 0x8a8078, { at: [Math.cos(e) * 3.0, D - 3.7, Math.sin(e) * 3.0] });
    rig.add('panel', new THREE.SphereGeometry(1.15, 26, 18), i % 2 ? HULL : 0xcfd6da, { at: [Math.cos(e + 0.6) * 2.6, D - 1.9, Math.sin(e + 0.6) * 2.6], tile: 2 });
  }
  // Ramp with treads and handrails.
  const run = 9, ang = Math.atan2(D + 0.5, run), len = Math.hypot(D + 0.5, run), rm = new THREE.Matrix4().makeRotationX(ang).setPosition(0, (D + 0.5) / 2, R * 0.92 + run / 2);
  rig.add('panel', bevelBox(5, 0.22, len, 0.05), 0xaeb1b0, { matrix: rm.clone(), tile: 2 }); for (let i = 0; i < 12; i++) rig.add('metal', bevelBox(4.6, 0.08, 0.14, 0.02), SLATE, { matrix: placeOn(rm, 0, 0.14, -len / 2 + 0.6 + (i * (len - 1)) / 11) });
  for (const s of [-1, 1]) { const w = (y, z) => V(s * 2.4, y, z).applyMatrix4(rm).toArray(); rig.run('metal', [w(0.1, -len / 2 + 0.3), w(2.7, -len / 2 + 0.3), w(2.7, len / 2 - 0.8), w(0.1, len / 2 - 0.8)], 0.07, 0xe2b23a, { sides: 7 }); }
  for (const [x, z, w, h, d, c] of [[-2.4, -1.8, 3.4, 2.8, 3.2, HULL], [2.2, 1.0, 2.6, 2.2, 2.6, ORANGE], [2.4, -2.4, 3.0, 1.8, 2.6, 0xcfd6da], [-2.8, 1.8, 2.0, 1.6, 2.4, 0x4f8fb8]]) { rig.box('panel', w, h, d, c, [x, D + 0.72 + h / 2, z], null, 0.14, { tile: 2.6 }); for (const q of [-0.3, 0.3]) rig.box('metal', 0.14, h + 0.08, d + 0.08, SLATE, [x + q * w, D + 0.74 + h / 2, z], null, 0.02); }
  for (const s of [-1, 1]) { const w = new THREE.Matrix4().makeRotationZ(s * 0.3).setPosition(s * (R + 3.3), D + 2.7, 0); rig.add('metal', bevelBox(6.7, 0.16, 4.4, 0.04), STEEL, { matrix: w.clone() }); rig.add('cell', bevelBox(6.4, 0.06, 4.1, 0.01), 0xffffff, { matrix: placeOn(w, 0, 0.1, 0), tile: 4 }); rig.add('back', new THREE.PlaneGeometry(6.4, 4.1).rotateX(Math.PI / 2), 0xe6e3da, { matrix: placeOn(w, 0, -0.09, 0) }); rig.rod('metal', [s * R * 0.9, D + 0.6, 0], [s * (R + 1.2), D + 2.0, 0], 0.14, STEEL, { sides: 9 }); }
  const m = habMaterials({ seed: 33, dust: DUST }), foil = foilTexture({ seed: 11 }), cells = solarTexture({}); root.add(rig.group({ panel: m.panel, metal: m.metal, foil: [{ map: foil, bumpMap: foil, bumpScale: 1.1, roughness: 0.34, metalness: 0.22, emissive: 0x3a2606, emissiveIntensity: 0.4 }, {}], cell: [{ map: cells, emissiveMap: cells, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.35 }, {}], back: [{ emissive: 0x8a7a6a, emissiveIntensity: 0.35, roughness: 0.8 }, { shadow: false }] }));
  return root;
}
