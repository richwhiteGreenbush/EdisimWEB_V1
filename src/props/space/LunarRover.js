import * as THREE from 'three';
import { reducedMotion } from '../../Settings.js';
import {
  Rig, turned, archShell, atlasFace, clothTexture, panelTexture, foilTexture, canvasTexture, standard, mesh, seededRandom, TAU, MOON_DUST,
} from './SpaceKit.js';
import { drapedStrip, groundAt } from './Ground.js';
import { astronaut } from './Astronaut.js';

// The Lunar Roving Vehicle, life size: 10.2ft long, wheels 2.7ft across. Built facing +Z, which is the way
// `move forward` drives it.

const R = 1.33, TREAD = 0.75;

// Piano wire, woven. An alpha-tested sheet, so a wheel really is see-through and costs no blending.
function wireTexture() {
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 7;
    for (let i = -8; i < 17; i++) {
      ctx.strokeStyle = '#c9ccd0'; ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32 + 256, 256); ctx.stroke();
      ctx.strokeStyle = '#9fa3a8'; ctx.beginPath(); ctx.moveTo(i * 32 + 256, 0); ctx.lineTo(i * 32, 256); ctx.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// One wheel, axle along X, outer face toward +X.
function wheelMeshes() {
  const w = TREAD / 2;
  const tyre = new THREE.LatheGeometry([[0.86, -w * 0.7], [1.1, -w * 0.98], [1.25, -w * 0.94], [R - 0.02, -w * 0.62], [R, 0], [R - 0.02, w * 0.62], [1.25, w * 0.94], [1.1, w * 0.98], [0.86, w * 0.7]].map(([r, y]) => new THREE.Vector2(r, y)), 48);
  const uv = tyre.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 3.4);
  tyre.rotateZ(-Math.PI / 2);
  const wire = mesh(tyre, standard({ map: wireTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.25 }));

  const rig = new Rig();
  const turn = (g) => g.rotateZ(-Math.PI / 2);
  // The spun-aluminium hub disc, its traction drive, and the hoops inside that stop the wire bottoming out.
  rig.add('hub', turn(turned([[0, -w * 0.7], [0.88, -w * 0.72], [0.9, -w * 0.4], [0.86, w * 0.1], [0.5, w * 0.42], [0.34, w * 0.5], [0.3, w * 0.86], [0.16, w * 0.98], [0, w]], 40)), 0xb7babd);
  rig.add('hub', new THREE.TorusGeometry(1.06, 0.035, 8, 40).rotateY(Math.PI / 2), 0x8c9094);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; rig.rod('hub', [0, Math.cos(a) * 0.88, Math.sin(a) * 0.88], [0, Math.cos(a) * 1.07, Math.sin(a) * 1.07], 0.022, 0x8c9094, { sides: 5 }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; rig.add('hub', new THREE.SphereGeometry(0.035, 7, 5), 0x6e7276, { at: [w * 0.5, Math.cos(a) * 0.42, Math.sin(a) * 0.42] }); }
  // Titanium chevrons, bent onto the tread.
  const n = 26;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const bar = new THREE.BoxGeometry(w * 0.86, 0.035, 0.1, 5, 1, 1);
    const p = bar.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k) + w * 0.43, a = (i / n) * TAU + (p.getZ(k) + x * 0.62) / R;
      const r = R + 0.012 + p.getY(k) - 0.03 * (x / w) ** 2 * 2.2;
      p.setXYZ(k, s * x, Math.cos(a) * r, Math.sin(a) * r);
    }
    if (s < 0) { const ix = bar.index.array; for (let k = 0; k < ix.length; k += 3) { const q = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = q; } }
    bar.computeVertexNormals();
    rig.add('hub', bar, 0xa7a49c);
  }
  const hub = rig.mesh('hub', { roughness: 0.5, metalness: 0.22 }, { dust: { color: MOON_DUST, top: 2, floor: -R, amount: 0.35, up: 0 } });
  return [wire, hub];
}

function dishTexture() {
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.lineWidth = 11; ctx.strokeStyle = '#e6b954';
    for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * 32); ctx.lineTo(w, i * 32); ctx.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// The folding antenna: gold mesh stretched over ribs, opening along +Z. An umbrella, near enough.
function umbrella(radius, depth) {
  const group = new THREE.Group();
  const prof = Array.from({ length: 9 }, (_, i) => new THREE.Vector2((i / 8) * radius + 0.001, (i / 8) ** 2 * depth));
  const g = new THREE.LatheGeometry(prof, 30).rotateX(Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 1.6);
  group.add(mesh(g, standard({ map: dishTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.3 })));
  const rig = new Rig();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    const pts = [0, 0.33, 0.66, 1].map((t) => [Math.cos(a) * radius * t, Math.sin(a) * radius * t, t * t * depth - 0.02]);
    rig.pipe('g', pts, 0.018, 0xd9b45c, { sides: 5 });
  }
  rig.add('g', new THREE.TorusGeometry(radius, 0.02, 6, 40), 0xd9b45c, { at: [0, 0, depth] });
  rig.rod('g', [0, 0, -0.35], [0, 0, depth * 1.5], 0.04, 0xc7cacd, { sides: 8 });
  rig.add('g', new THREE.SphereGeometry(0.09, 10, 8), 0xe8e6e0, { at: [0, 0, depth * 1.5] });
  group.add(rig.mesh('g', { roughness: 0.45, metalness: 0.2 }));
  return group;
}

function decals() {
  return canvasTexture(256, 128, (ctx) => {
    ctx.fillStyle = '#e8e6e0'; ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 13; i++) { ctx.fillStyle = i % 2 ? '#f4f2ec' : '#b32236'; ctx.fillRect(6, 8 + i * 5, 92, 5.2); }
    ctx.fillStyle = '#27346b'; ctx.fillRect(6, 8, 38, 35);
    ctx.fillStyle = '#1f2226'; ctx.fillRect(128, 0, 128, 128);
    ctx.strokeStyle = '#d9dcd8'; ctx.lineWidth = 3;
    for (const [x, y] of [[160, 34], [222, 34]]) { ctx.beginPath(); ctx.arc(x, y, 21, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 11, y - 12); ctx.stroke(); }
    ctx.fillStyle = '#d9dcd8'; for (let i = 0; i < 6; i++) ctx.fillRect(138 + i * 19, 72, 10, 16);
    ctx.fillStyle = '#d8a63a'; for (let i = 0; i < 6; i++) ctx.fillRect(138 + i * 19, 100, 10, 10);
  });
}

/** The car itself. `crew`: 0, 1 or 2 astronauts aboard. Returns a group with `wheels` in its userData. */
export function moonBuggyModel({ crew = 0 } = {}) {
  const rig = new Rig();
  const AL = 0xc4c7ca, DARK = 0x55595e, WEB = 0xd8c48a, FENDER = 0xc98b4a;
  const Y = 1.62; // top of the frame
  // --- frame: two long tubes, cross members, and beaded floor panels in three folding sections
  for (const s of [-1, 1]) rig.run('metal', [[s * 1.12, Y, -4.2], [s * 1.12, Y, 4.0]], 0.075, AL, { sides: 8 });
  for (const z of [-4.2, -2.6, -1.3, 1.6, 2.7, 4.0]) rig.rod('metal', [-1.12, Y, z], [1.12, Y, z], 0.06, AL, { sides: 8 });
  for (const [z, d] of [[0.15, 2.8], [2.15, 1.0], [-1.95, 1.2]]) rig.box('panel', 2.16, 0.05, d, 0xb9bcc0, [0, Y - 0.02, z], null, 0.012, { tile: 3 });
  for (let i = 0; i < 9; i++) rig.box('metal', 2.0, 0.025, 0.05, 0xa9adb1, [0, Y + 0.015, -1.1 + i * 0.31], null, 0.008);
  // --- suspension: upper and lower arms, and the drive units
  for (const sx of [-1, 1]) for (const z of [-3.75, 3.75]) {
    for (const dz of [-0.34, 0.34]) {
      rig.rod('metal', [sx * 1.1, Y - 0.02, z + dz], [sx * 2.12, R + 0.24, z], 0.045, AL, { sides: 7 });
      rig.rod('metal', [sx * 1.1, Y - 0.42, z + dz], [sx * 2.12, R - 0.22, z], 0.045, AL, { sides: 7 });
    }
    rig.rod('metal', [sx * 1.1, Y, z - 0.34], [sx * 1.1, Y - 0.42, z - 0.34], 0.04, AL, { sides: 6 });
    rig.rod('metal', [sx * 1.1, Y, z + 0.34], [sx * 1.1, Y - 0.42, z + 0.34], 0.04, AL, { sides: 6 });
    rig.add('metal', turned([[0, -0.3], [0.28, -0.3], [0.31, -0.24], [0.31, 0.2], [0.24, 0.28], [0, 0.28]], 24), DARK, { at: [sx * 2.2, R, z], rot: [0, 0, Math.PI / 2] });
    rig.rod('metal', [sx * 1.3, Y - 0.3, z + 0.5], [sx * 2.0, R + 0.18, z + 0.16], 0.07, 0x9b7a3a, { sides: 8 });
    // The fender: a real arch over the wheel, with its folding extension at the back.
    const fender = archShell(1.5, 1.54, 0.98, -1.12, 1.06, 18, 2).rotateY(Math.PI / 2);
    rig.add('fender', fender, FENDER, { at: [sx * 2.64, R, z], tile: 3 });
    rig.rod('metal', [sx * 1.12, Y, z], [sx * 2.3, R + 1.48, z], 0.035, AL, { sides: 6 });
  }
  // --- seats: folding tube and webbing, with a console between
  for (const s of [-1, 1]) {
    const x = s * 0.68;
    for (const e of [-0.42, 0.42]) {
      rig.run('metal', [[x + e, Y + 0.02, 0.6], [x + e, 2.42, 0.52], [x + e, 2.36, -0.86], [x + e, 3.72, -1.26]], 0.035, AL, { sides: 7 });
      rig.rod('metal', [x + e, 2.36, -0.86], [x + e, Y, -1.1], 0.032, AL, { sides: 7 });
    }
    rig.rod('metal', [x - 0.42, 3.72, -1.26], [x + 0.42, 3.72, -1.26], 0.035, AL, { sides: 7 });
    rig.box('web', 0.8, 0.07, 1.34, WEB, [x, 2.42, -0.17], [-0.04, 0, 0], 0.03, { tile: 1.6 });
    rig.box('web', 0.8, 0.98, 0.06, WEB, [x, 3.12, -1.05], [-0.285, 0, 0], 0.025, { tile: 1.6 });
    for (const k of [0.32, -0.2]) rig.box('web', 0.09, 0.02, 1.36, 0x8a7440, [x + k, 2.465, -0.17], [-0.04, 0, 0], 0.006);
    // Toe holds and the outboard handhold.
    rig.run('metal', [[x - 0.34, Y, 2.05], [x - 0.34, Y + 0.34, 2.3], [x + 0.34, Y + 0.34, 2.3], [x + 0.34, Y, 2.05]], 0.032, 0xd8b23e, { sides: 6 });
    rig.run('metal', [[s * 1.1, Y, 1.3], [s * 1.16, 2.7, 1.42], [s * 1.02, 2.74, 1.42]], 0.032, 0xd8b23e, { sides: 6 });
  }
  rig.box('panel', 0.34, 0.74, 1.3, 0xd7d9db, [0, 2.02, 0.1], null, 0.06, { tile: 2 });
  rig.rod('metal', [0, 2.4, 0.5], [0, 2.86, 0.56], 0.045, DARK, { sides: 8 }); // the T-handle that drives it
  rig.rod('metal', [-0.17, 2.86, 0.56], [0.17, 2.86, 0.56], 0.05, 0x2e3135, { sides: 8 });
  // --- control panel on its post
  rig.rod('metal', [0, Y, 1.5], [0, 2.6, 1.46], 0.06, AL, { sides: 8 });
  rig.box('panel', 0.86, 0.72, 0.42, 0xcfd2d4, [0, 2.86, 1.52], [-0.35, 0, 0], 0.05, { tile: 2 });
  rig.add('decal', atlasFace(0.74, 0.62, 0.5, 0, 1, 1), 0xffffff, { at: [0, 2.94, 1.3], rot: [0.35, Math.PI, 0], uv: 'keep' });
  // --- front: battery boxes, the mirror-topped radio relay, camera and antennas
  rig.box('foil', 1.0, 0.62, 0.86, 0xe9e7e0, [-0.52, Y + 0.34, 3.35], null, 0.06, { tile: 2.4 });
  rig.box('foil', 0.92, 0.62, 0.86, 0xe9e7e0, [0.54, Y + 0.34, 3.35], null, 0.06, { tile: 2.4 });
  for (const x of [-0.52, 0.54]) rig.box('mirror', 0.78, 0.03, 0.66, 0xbfd0dc, [x, Y + 0.67, 3.35], null, 0.008);
  rig.box('foil', 1.3, 0.5, 0.5, 0xe2b04e, [0, Y + 0.3, 4.18], null, 0.05, { tile: 2 });
  rig.rod('metal', [0.86, Y, 4.05], [0.86, 3.32, 4.1], 0.045, AL, { sides: 8 });
  rig.box('foil', 0.34, 0.32, 0.78, 0xe9e7e0, [0.86, 3.5, 4.16], null, 0.04, { tile: 1.5 });
  rig.add('metal', turned([[0, 0], [0.12, 0], [0.12, 0.16], [0.15, 0.24], [0, 0.24]], 18), 0x24272b, { at: [0.86, 3.5, 4.55], rot: [Math.PI / 2, 0, 0] });
  rig.box('foil', 0.44, 0.03, 0.96, 0xe2b04e, [0.86, 3.7, 4.2], null, 0.008, { tile: 1.5 });
  rig.rod('metal', [-0.86, Y, 4.05], [-0.86, 4.7, 4.05], 0.045, AL, { sides: 8 });
  rig.rod('metal', [0.9, Y + 0.2, 1.75], [0.9, 4.2, 1.85], 0.025, AL, { sides: 6 });
  rig.add('metal', turned([[0, 0], [0.1, 0.02], [0.13, 0.12], [0.06, 0.3], [0, 0.32]], 14), 0xe8e6e0, { at: [0.9, 4.2, 1.85] });
  rig.pipe('metal', [[-0.2, Y + 0.5, 3.0], [-0.42, Y + 0.72, 2.4], [-0.34, Y + 0.5, 1.75], [-0.1, 2.6, 1.6]], 0.03, 0x33363a, { sides: 6 });
  // --- back: the tool gate, bags and sample boxes
  rig.box('panel', 2.1, 0.06, 1.24, 0xb9bcc0, [0, Y + 0.05, -3.4], null, 0.015, { tile: 3 });
  rig.box('foil', 1.0, 0.46, 0.72, 0xd9dbdd, [0.44, Y + 0.32, -3.2], null, 0.05, { tile: 1.6 });
  rig.run('metal', [[-1.0, Y, -4.12], [-1.0, 3.5, -4.12], [1.0, 3.5, -4.12], [1.0, Y, -4.12]], 0.04, AL, { sides: 7 });
  rig.rod('metal', [-1.0, 2.6, -4.12], [1.0, 2.6, -4.12], 0.03, AL, { sides: 6 });
  rig.box('web', 0.62, 0.74, 0.34, 0xeae6da, [-0.56, 2.26, -3.86], null, 0.08, { tile: 1.4 });
  rig.box('web', 0.5, 0.6, 0.3, 0xe0dccf, [0.12, 2.9, -4.32], null, 0.08, { tile: 1.4 });
  rig.rod('metal', [-0.7, 2.0, -4.26], [-0.62, 4.5, -4.3], 0.028, 0xd2d5d8, { sides: 6 }); // scoop
  rig.box('metal', 0.26, 0.4, 0.07, 0xaab0b5, [-0.6, 4.64, -4.3], [0.2, 0, 0], 0.02);
  rig.rod('metal', [0.66, 1.9, -4.24], [0.74, 4.2, -4.24], 0.028, 0xd2d5d8, { sides: 6 }); // rake
  for (let i = 0; i < 6; i++) rig.pipe('metal', [[0.56 + i * 0.075, 4.2, -4.24], [0.54 + i * 0.08, 4.48, -4.24], [0.54 + i * 0.08, 4.6, -4.12]], 0.012, 0xaab0b5, { sides: 5 });
  rig.rod('metal', [0.7, 4.2, -4.24], [0.98, 4.2, -4.24], 0.02, 0xaab0b5, { sides: 5 });
  rig.add('decal', atlasFace(0.6, 0.36, 0, 0, 0.42, 0.62), 0xffffff, { at: [1.13, 2.02, 0.1], rot: [0, Math.PI / 2, 0], uv: 'keep' });
  rig.box('panel', 0.05, 0.5, 0.8, 0xd7d9db, [1.1, 1.98, 0.1], null, 0.012, { tile: 2 });

  const dust = { color: MOON_DUST, top: 2.4, amount: 0.55, up: 0.35 };
  const web = clothTexture({ seed: 21, creases: 6 }), panel = panelTexture({ seed: 31, cells: 3 }), foil = foilTexture({ seed: 13 });
  const group = rig.group({
    metal: [{ roughness: 0.45, metalness: 0.25 }, { dust }],
    panel: [{ map: panel, bumpMap: panel, bumpScale: 0.6, roughness: 0.55, metalness: 0.18 }, { dust }],
    foil: [{ map: foil, bumpMap: foil, bumpScale: 1.6, roughness: 0.4, metalness: 0.2 }, { dust: { ...dust, amount: 0.3 } }],
    web: [{ map: web, bumpMap: web, bumpScale: 0.8, roughness: 0.9 }, { dust: { ...dust, amount: 0.3 } }],
    fender: [{ map: clothTexture({ seed: 5, creases: 8 }), roughness: 0.75 }, { dust: { ...dust, top: 3, amount: 0.6, up: 0.5 } }],
    mirror: [{ roughness: 0.12, metalness: 0.3 }, { shadow: false }],
    decal: [{ map: decals(), roughness: 0.7 }, { shadow: false }],
  });
  const dish = umbrella(1.45, 0.5);
  dish.position.set(-0.86, 4.7, 4.05); dish.rotation.set(-0.72, 0.42, 0);
  group.add(dish);

  const wheels = [];
  const [wire, hub] = wheelMeshes();
  for (const sx of [-1, 1]) for (const z of [-3.75, 3.75]) {
    const holder = new THREE.Group();
    holder.position.set(sx * 2.62, R, z); if (sx < 0) holder.rotation.y = Math.PI;
    const wheel = new THREE.Group();
    wheel.add(wire.clone(), hub.clone());
    holder.add(wheel); group.add(holder);
    wheels.push({ wheel, side: sx });
  }
  for (let i = 0; i < crew; i++) {
    const who = astronaut({ pose: 'drive', commander: i === 0, phase: i * 3 });
    const person = who.children[0];
    person.position.set(i ? -0.68 : 0.68, -0.52, -0.42);
    group.add(person);
  }
  group.userData.wheels = wheels;
  return group;
}

/** Facing +Z, so `move forward` drives it. */
export function lunarBuggy({ crew = 0 } = {}) {
  const root = new THREE.Group();
  root.add(moonBuggyModel({ crew }));
  return root;
}

function trackTexture() {
  const rng = seededRandom(4);
  const t = canvasTexture(64, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(38,36,33,0.5)'; ctx.fillRect(4, 0, w - 8, h);
    ctx.strokeStyle = 'rgba(20,19,18,0.6)'; ctx.lineWidth = 7;
    for (let i = -1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(6, i * 32); ctx.lineTo(w / 2, i * 32 + 15); ctx.lineTo(w - 6, i * 32); ctx.stroke(); }
    ctx.fillStyle = 'rgba(200,196,186,0.16)'; for (let i = 0; i < 40; i++) ctx.fillRect(rng() * w, rng() * h, 3, 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * A rover driving round a circle on its own, wheels turning and tracks under it. `x`, `z` and `ground` say
 * where in the world it stands, so it can follow the hills; without them it drives on the flat.
 */
export function driveCircuit(car, { radius, speed, wheelRadius, halfTrack, wheelBase, height, trackWidth, trackMap }) {
  const root = new THREE.Group();
  const path = (r) => Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * TAU; return [Math.sin(a) * r, Math.cos(a) * r]; });
  const tracks = mesh(drapedStrip([path(radius - halfTrack), path(radius + halfTrack)], trackWidth, height, { lift: 0.09, tile: trackWidth * 2 }), standard({ map: trackMap, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
  tracks.castShadow = false;
  root.add(tracks, car);
  let a = 0.6;
  const place = () => {
    const x = Math.sin(a) * radius, z = Math.cos(a) * radius, fx = Math.cos(a), fz = -Math.sin(a);
    const front = height(x + fx * wheelBase, z + fz * wheelBase), back = height(x - fx * wheelBase, z - fz * wheelBase);
    const outer = height(x + Math.sin(a) * halfTrack, z + Math.cos(a) * halfTrack), inner = height(x - Math.sin(a) * halfTrack, z - Math.cos(a) * halfTrack);
    car.position.set(x, (front + back + outer + inner) / 4 + 0.03, z);
    car.rotation.set(-Math.atan2(front - back, wheelBase * 2), a + Math.PI / 2, Math.atan2(inner - outer, halfTrack * 2), 'YXZ');
  };
  place();
  root.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    const step = Math.min(dt, 0.1) * speed;
    a += step / radius;
    for (const { wheel, side } of car.userData.wheels) wheel.rotation.x += (side * step * (radius + side * halfTrack)) / radius / wheelRadius;
    place();
  } };
  return root;
}

export function buggyCircuit({ radius = 18, speed = 4.4, crew = 1, ground = null, x = 0, z = 0 } = {}) {
  const base = ground ? groundAt(ground, x, z) : 0;
  const height = ground ? (px, pz) => groundAt(ground, x + px, z + pz) - base : () => 0;
  return driveCircuit(moonBuggyModel({ crew }), { radius, speed, wheelRadius: R, halfTrack: 2.62, wheelBase: 3.75, height, trackWidth: TREAD + 0.1, trackMap: trackTexture() });
}
