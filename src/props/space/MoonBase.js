import * as THREE from 'three';
import { reducedMotion } from '../../Settings.js';
import {
  Rig, turned, turnedZ, atlasFace, solarTexture, foilTexture, regolithMaps, canvasTexture, standard, mesh, smoothNoise3, sstep, lin, TAU, MOON_DUST, GROUND_TILE,
} from './SpaceKit.js';
import { facingOut, porthole, hatch, lamp, habMaterials, trackingDish, ROOM, placeOn } from './Hab.js';

// A lunar base a crew could really live in, and the reason it looks half buried: a few feet of soil over the
// roof is the shield against radiation and small meteorites. Faces +Z.

const DUST = { color: MOON_DUST, top: 2.2, amount: 0.55, up: 0.3 };
const WHITE = 0xe7e5de, ACCENT = 0xd9772b;

/** Soil heaped by a machine: a height field in the ground's own colour and photograph. */
function heap(w, d, height, { step = 1, color = 0x8a857b, cx = 0, cz = 0 } = {}) {
  const nx = Math.round(w / step), nz = Math.round(d / step);
  const g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2);
  g.translate(cx, 0, cz);
  const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3), base = lin(color);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const y = height(x, z) + (smoothNoise3(x * 0.55, 0, z * 0.55) - 0.5) * 0.7 + (smoothNoise3(x * 1.7, 2, z * 1.7) - 0.5) * 0.22;
    p.setY(i, y);
    uv.setXY(i, x / GROUND_TILE, -(z + y * 0.7) / GROUND_TILE);
    const k = 0.84 + smoothNoise3(x * 0.3, y * 0.3, z * 0.3) * 0.34;
    for (let c = 0; c < 3; c++) col[i * 3 + c] = base[c] * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return mesh(g, standard({ vertexColors: true, ...regolithMaps() }));
}

export function moonBase({ name = 'MOON BASE' } = {}) {
  const root = new THREE.Group();
  const rig = new Rig();
  const R = 5, Y = 5.4;
  // --- two pressure modules lying side by side, ends to the front, and the tunnel joining them
  for (const x of [-10.5, 10.5]) {
    rig.add('panel', turnedZ([[0, -13], [R * 0.8, -13], [R, -11.8], [R, 5.6], [R * 0.96, 6.4], [R * 0.86, 7.0], [R * 0.8, 7.1], [0, 7.1]], 56), WHITE, { at: [x, Y, 0], tile: 5 });
    for (const z of [5.2, 1.6]) rig.add('metal', new THREE.TorusGeometry(R + 0.03, 0.16, 8, 56), 0xb4b8bb, { at: [x, Y, z] });
    for (const sx of [-1, 1]) for (const z of [4.6, 0]) { rig.rod('metal', [x + sx * 3.2, 1.4, z], [x + sx * 3.9, -0.8, z], 0.2, 0xa3a8ac, { sides: 10 }); rig.add('metal', turned([[0, -0.4], [0.75, -0.4], [0.75, 0.05], [0.3, 0.2], [0, 0.2]], 20), 0xa3a8ac, { at: [x + sx * 3.9, 0, z] }); }
  }
  rig.add('panel', new THREE.CylinderGeometry(3.4, 3.4, 22, 40).rotateZ(Math.PI / 2), WHITE, { at: [0, 4.6, -1.6], tile: 5 });
  // Left module: a big round window with a crew behind it, and two smaller ones.
  const endL = facingOut([-10.5, Y + 0.5, 7.12], [0, 0, 1]);
  porthole(rig, endL, 2.1, { uv: ROOM(3) });
  for (const s of [-1, 1]) porthole(rig, facingOut([-10.5 + s * 2.75, Y - 1.9, 7.12], [0, 0, 1]), 0.55, { uv: ROOM(s < 0 ? 2 : 5) });
  // Right module: the airlock, standing out in front, with a porch and steps.
  rig.add('panel', turnedZ([[0, 0], [3.0, 0], [3.0, 5.6], [2.8, 6.0], [0, 6.0]], 48), 0xd9dbdc, { at: [10.5, 4.4, 6.2], tile: 4 });
  rig.add('metal', new THREE.TorusGeometry(3.04, 0.13, 8, 48), 0xb4b8bb, { at: [10.5, 4.4, 9.2] });
  hatch(rig, facingOut([10.5, 4.4, 12.2], [0, 0, 1]), 2.15, { ring: ACCENT });
  rig.box('panel', 6.4, 0.24, 5.4, 0xb9bdc0, [10.5, 1.5, 14.4], null, 0.05, { tile: 3 });
  for (let i = 0; i < 3; i++) rig.box('panel', 4.2, 0.2, 1.0, 0xb9bdc0, [10.5, 1.08 - i * 0.42, 17.5 + i * 0.95], null, 0.05, { tile: 3 });
  for (const sx of [-1, 1]) {
    rig.run('metal', [[10.5 + sx * 3.05, 1.5, 11.9], [10.5 + sx * 3.05, 4.4, 11.9], [10.5 + sx * 3.05, 4.4, 16.9], [10.5 + sx * 3.05, 1.5, 16.9]], 0.07, 0xe0b23a, { sides: 8 });
    rig.rod('metal', [10.5 + sx * 3.05, 3.0, 11.9], [10.5 + sx * 3.05, 3.0, 16.9], 0.05, 0xe0b23a, { sides: 8 });
    rig.rod('metal', [10.5 + sx * 3.05, 1.5, 14.4], [10.5 + sx * 3.05, 4.4, 14.4], 0.06, 0xe0b23a, { sides: 8 });
    rig.rod('metal', [10.5 + sx * 2.6, 1.4, 12.4], [10.5 + sx * 2.6, -0.8, 12.4], 0.16, 0xa3a8ac, { sides: 10 });
    rig.rod('metal', [10.5 + sx * 2.6, 1.4, 16.6], [10.5 + sx * 2.6, -0.8, 16.6], 0.16, 0xa3a8ac, { sides: 10 });
    lamp(rig, facingOut([10.5 + sx * 2.0, 7.0, 12.1], [0, -0.4, 1]), { size: 0.5 });
  }
  // The lookout: a drum up through the soil with windows all round.
  rig.add('panel', turned([[0, 7], [3.1, 7], [3.1, 11.4], [3.3, 11.5], [3.3, 11.75], [0, 11.75]], 48), WHITE, { at: [0, 0, -1.6], tile: 4 });
  rig.add('panel', turned([[2.9, 11.7], [2.9, 13.6], [3.3, 13.7], [3.3, 13.95], [2.2, 14.7], [0, 15.1], [0, 11.7]], 48), WHITE, { at: [0, 0, -1.6], tile: 4 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + TAU / 16, m = facingOut([Math.sin(a) * 2.93, 12.65, -1.6 + Math.cos(a) * 2.93], [Math.sin(a), 0, Math.cos(a)]);
    rig.add('glass', atlasFace(1.85, 1.35, ...ROOM(i)), 0xffffff, { matrix: placeOn(m, 0, 0, 0.06), uv: 'keep' });
    for (const [w, h, x, y] of [[2.05, 0.14, 0, 0.72], [2.05, 0.14, 0, -0.72], [0.14, 1.5, 1.0, 0], [0.14, 1.5, -1.0, 0]]) rig.box('metal', w, h, 0.16, 0xb4b8bb, null, null, 0.03, { matrix: placeOn(m, x, y, 0.08) });
  }
  rig.add('metal', turned([[0, 15], [0.1, 15], [0.07, 19.2], [0, 19.2]], 10), 0xd0d3d5, { at: [0, 0, -1.6] });
  // Name board, tanks in their foil, and cargo by the door.
  const sign = canvasTexture(1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#23303d'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#d9772b'; ctx.fillRect(0, h - 16, w, 16);
    ctx.fillStyle = '#f4f1ea'; ctx.textAlign = 'center'; let s = 104; ctx.font = `700 ${s}px "Helvetica Neue", Arial, sans-serif`;
    while (ctx.measureText(name).width > w - 80) ctx.font = `700 ${(s -= 4)}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(name, w / 2, 108);
  });
  rig.box('metal', 9.3, 1.6, 0.18, 0x3a4148, [0, 7.5, 3.3], null, 0.05);
  rig.add('sign', atlasFace(9, 1.4, 0, 0, 1, 1), 0xffffff, { at: [0, 7.5, 3.4], uv: 'keep' });
  for (const s of [-1, 1]) rig.rod('metal', [s * 3.6, 7.5, 3.2], [s * 3.6, 5.2, 1.2], 0.09, 0xa3a8ac, { sides: 8 });
  for (const [x, z] of [[-2.6, 5.4], [0, 5.9], [2.6, 5.4]]) {
    rig.add('foil', new THREE.SphereGeometry(1.15, 28, 18), 0xe2b04e, { at: [x, 1.7, z], tile: 2.4 });
    rig.add('metal', new THREE.TorusGeometry(1.17, 0.07, 6, 32).rotateX(Math.PI / 2), 0xa3a8ac, { at: [x, 1.7, z] });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; rig.rod('metal', [x + Math.cos(a) * 1.1, 1.7, z + Math.sin(a) * 1.1], [x + Math.cos(a) * 1.3, -0.5, z + Math.sin(a) * 1.3], 0.06, 0xa3a8ac, { sides: 7 }); }
  }
  rig.pipe('metal', [[-2.6, 2.9, 5.4], [-1.6, 3.6, 4.4], [0, 3.7, 3.0], [0, 4.2, 1.6]], 0.1, 0xb4b8bb, { sides: 8 });
  rig.pipe('metal', [[2.6, 2.9, 5.4], [1.6, 3.5, 4.4], [0.2, 3.5, 3.0], [0.2, 4.2, 1.6]], 0.1, ACCENT, { sides: 8 });
  for (const [x, z, w, h, d, c, a] of [[16.4, 13.6, 2.4, 1.7, 1.8, 0xd6d8da, 0.2], [16.8, 13.4, 1.6, 1.1, 1.2, ACCENT, 0.5], [-17.6, 9.6, 2.6, 1.6, 2.0, 0xd6d8da, -0.3]]) {
    const y = c === ACCENT ? 1.7 + h / 2 : h / 2 - 0.1;
    rig.box('panel', w, h, d, c, [x, y, z], [0, a, 0], 0.09, { tile: 2 });
    for (const s of [-0.3, 0.3]) rig.box('metal', 0.1, h + 0.06, d + 0.06, 0x7c8185, [x + Math.cos(a) * s * w, y, z - Math.sin(a) * s * w], [0, a, 0], 0.02);
  }
  const foil = foilTexture({ seed: 17 });
  root.add(rig.group({
    ...habMaterials({ seed: 14, dust: DUST }),
    foil: [{ map: foil, bumpMap: foil, bumpScale: 1.6, roughness: 0.38, metalness: 0.22 }, { dust: DUST }],
    sign: [{ map: sign, emissiveMap: sign, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6 }, { shadow: false }],
  }));

  // --- the soil over it all, left open at the front
  const ridge = (x, z, cx, z0, z1, crest, half) => {
    const side = Math.max(0, Math.abs(x - cx) - half) * 0.82;
    const ends = Math.max(0, z - z1) * 2.6 + Math.max(0, z0 - z) * 0.7;
    return crest - side - ends;
  };
  const top = (x, z) => {
    const hs = [ridge(x, z, -10.5, -11, 3.2, 11.6, 2.6), ridge(x, z, 10.5, -11, 3.2, 11.6, 2.6), ridge(x, z, 0, -7, -0.4, 9.6, 9)];
    const sum = hs.reduce((s, h) => s + Math.exp(h * 0.8), 0);
    return Math.max(-2.6, Math.log(sum) / 0.8);
  };
  root.add(heap(56, 38, top, { cz: -7 }));

  // --- solar wings on a tall mast, turning with the Sun: near the pole it only ever circles the horizon
  const mast = new Rig();
  mast.add('metal', turned([[0, -0.8], [0.9, -0.8], [0.9, 0.2], [0.4, 0.5], [0.24, 1], [0.2, 23.5], [0, 23.6]], 20), 0xc3c6c8, {});
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; mast.rod('metal', [Math.cos(a) * 3.2, -0.8, Math.sin(a) * 3.2], [Math.cos(a) * 0.2, 8, Math.sin(a) * 0.2], 0.09, 0xa3a8ac, { sides: 8 }); }
  const mg = mast.group({ metal: [{ roughness: 0.5, metalness: 0.18 }, { dust: DUST }] });
  mg.position.set(-22, 0, 4); root.add(mg);
  const wing = new Rig();
  for (const s of [-1, 1]) {
    wing.add('cell', new THREE.PlaneGeometry(3.7, 13.2), 0xffffff, { at: [s * 2.35, 0, 0.07], uv: 'keep' });
    wing.add('back', new THREE.PlaneGeometry(3.7, 13.2).rotateY(Math.PI), 0xb98a4a, { at: [s * 2.35, 0, -0.07], tile: 3 });
    for (const y of [-6.75, -2.25, 2.25, 6.75]) wing.box('metal', 4.0, 0.16, 0.16, 0xd0d3d5, [s * 2.35, y, 0], null, 0.03);
    for (const x of [0.42, 4.28]) wing.box('metal', 0.12, 13.6, 0.14, 0xd0d3d5, [s * x, 0, 0], null, 0.03);
  }
  const cells = solarTexture({ nx: 5, ny: 16, cell: 48 });
  const wings = wing.group({
    cell: [{ map: cells, emissiveMap: cells, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.3 }, {}],
    back: [{ map: foil.clone(), roughness: 0.55, emissive: 0x6a4a22, emissiveIntensity: 0.3 }, {}],
    metal: [{ roughness: 0.5, metalness: 0.18 }, {}],
  });
  wings.position.set(-22, 16.4, 4); wings.rotation.y = 0.3; root.add(wings);

  const dish = trackingDish({ radius: 2.6, mast: 3.2, dust: DUST, seed: 6, tilt: 0.7, sweep: 0.8, yaw: -0.5 });
  dish.position.set(22, 0, 3); root.add(dish);
  const beacon = mesh(new THREE.SphereGeometry(0.22, 14, 10), standard({ color: 0xff5a3c, emissive: 0xff3a1c, emissiveIntensity: 1.6, roughness: 0.4 }), 0, 19.3, -1.6);
  beacon.castShadow = false; root.add(beacon);
  let t = 0;
  root.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    t += dt;
    dish.userData.tick.update(dt);
    wings.rotation.y = 0.3 + Math.sin(t * 0.09) * 0.5;
    beacon.material.emissiveIntensity = t % 2 < 0.35 ? 3 : 0.35;
  } };
  return root;
}

// The older, single-dome habitat. Same footprint and options; the ribs now follow the dome.
export function moonHabitat({ radius = 10, height = 14 } = {}) {
  const rig = new Rig();
  const prof = Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI / 2; return [Math.cos(a) * radius, 0.6 + Math.sin(a) * height]; });
  prof[16][0] = 0;
  rig.add('panel', turned([[0, 0.6], ...prof], 64, 50), WHITE, { tile: 5 });
  rig.add('metal', turned([[0, -0.6], [radius * 1.08, -0.6], [radius * 1.08, 0.9], [radius * 1.02, 1.25], [0, 1.25]], 64), 0x9a9fa3);
  const on = (a, e, lift = 0) => { const c = Math.cos(e), s = Math.sin(e); return [Math.sin(a) * c * (radius + lift), 0.6 + s * (height + lift), Math.cos(a) * c * (radius + lift)]; };
  for (let i = 0; i < 12; i++) rig.pipe('metal', Array.from({ length: 9 }, (_, k) => on((i / 12) * TAU + TAU / 24, (k / 8) * 1.45, 0.02)), 0.11, 0xb4b8bb, { sides: 7, steps: 24 });
  rig.add('metal', turned([[0, 0], [1.6, 0], [1.6, 0.3], [1.2, 0.55], [0, 0.6]], 32), 0xb4b8bb, { at: [0, 0.6 + height - 0.12, 0] });
  for (let i = -2; i <= 2; i++) if (i) { const a = i * 0.52, e = 0.44; const n = [Math.sin(a) * Math.cos(e) / radius, Math.sin(e) / height, Math.cos(a) * Math.cos(e) / radius]; porthole(rig, facingOut(on(a, e, 0.04), n), 1.05, { uv: ROOM(i + 3) }); }
  const z0 = radius * 0.7, len = 7.4;
  rig.add('panel', turnedZ([[0, 0], [2.35, 0], [2.35, len - 0.3], [2.2, len], [0, len]], 44), 0xd9dbdc, { at: [0, 3.2, z0], tile: 4 });
  for (const k of [0.45, 0.72]) rig.add('metal', new THREE.TorusGeometry(2.38, 0.11, 8, 44), 0xb4b8bb, { at: [0, 3.2, z0 + len * k] });
  hatch(rig, facingOut([0, 3.2, z0 + len], [0, 0, 1]), 1.85, { ring: ACCENT });
  rig.box('panel', 3.6, 0.3, 2.0, 0xb9bdc0, [0, 0.35, z0 + len + 0.9], null, 0.06, { tile: 3 });
  for (const s of [-1, 1]) lamp(rig, facingOut([s * 1.5, 5.5, z0 + len], [0, -0.4, 1]), { size: 0.4 });
  const root = rig.group(habMaterials({ seed: 22, dust: DUST }));
  const berm = (x, z) => { const r = Math.hypot(x, z), a = Math.abs(Math.atan2(x, z)); return (3.4 * sstep(a, 0.42, 0.9)) * (1 - Math.abs(r - radius * 1.06) / (radius * 0.3)) - 0.6; };
  const soil = heap(radius * 2.7, radius * 2.7, (x, z) => Math.max(-1, berm(x, z)), { step: 0.9 });
  soil.castShadow = false; root.add(soil);
  return root;
}
