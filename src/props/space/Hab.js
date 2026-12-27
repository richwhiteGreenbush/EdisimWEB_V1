import * as THREE from 'three';
import { reducedMotion } from '../../Settings.js';
import { Rig, turned, bevelBox, canvasTexture, seededRandom, panelTexture, TAU, V } from './SpaceKit.js';

// The parts every building on the Moon and Mars is assembled from: hatches, portholes with a lit room behind
// them, lamps, dishes. Each takes a rig and a matrix whose +Z points out of the wall.

const at = (m, x, y, z, rot = null) => {
  const l = new THREE.Matrix4().makeTranslation(x, y, z);
  if (rot) l.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
  return m.clone().multiply(l);
};

/** A matrix at a point, its +Z along `dir`. */
export function facingOut(p, dir, up = V(0, 1, 0)) {
  const z = V(...dir).normalize();
  const x = V().crossVectors(up, z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z);
  return m.setPosition(...p);
}

/** A round porthole: a bolted ring standing proud, and glass with a room painted in it. UVs 0..1 across. */
export function porthole(rig, m, r, { frame = 0xc9ccce, uv = [0, 0, 1, 1] } = {}) {
  rig.add('metal', turned([[r * 0.96, -0.1], [r * 1.24, -0.1], [r * 1.24, 0.08], [r * 1.16, 0.16], [r * 1.02, 0.16], [r * 0.96, 0.08], [r * 0.96, -0.1]], 40).rotateX(Math.PI / 2), frame, { matrix: m.clone() });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; rig.add('metal', new THREE.SphereGeometry(r * 0.045 + 0.015, 6, 4), 0x7c8185, { matrix: at(m, Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1, 0.16) }); }
  const g = new THREE.CircleGeometry(r, 36), a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), 1 - uv[3] + a.getY(i) * (uv[3] - uv[1]));
  rig.add('glass', g, 0xffffff, { matrix: at(m, 0, 0, 0.05), uv: 'keep' });
}

/** A pressure hatch: ring, bulged door, cross-bracing, a handwheel and a small window. Closed. */
export function hatch(rig, m, r, { ring = 0xd9772b, door = 0xd6d8da } = {}) {
  rig.add('metal', turned([[r * 0.98, -0.2], [r * 1.2, -0.2], [r * 1.2, 0.18], [r * 1.12, 0.3], [r * 0.98, 0.3], [r * 0.98, -0.2]], 48).rotateX(Math.PI / 2), ring, { matrix: m.clone() });
  rig.add('panel', turned([[0, 0], [r, 0], [r, 0.08], [r * 0.9, 0.16], [r * 0.5, 0.26], [0, 0.3]], 48).rotateX(Math.PI / 2), door, { matrix: m.clone(), tile: 3 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; rig.add('metal', bevelBox(0.16, r * 0.62, 0.12, 0.03), 0xa7abae, { matrix: at(m, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, 0.24, [0, 0, a - Math.PI / 2]) }); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; rig.add('metal', bevelBox(0.18, 0.28, 0.14, 0.03), 0x8a8f93, { matrix: at(m, Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, 0.28, [0, 0, a - Math.PI / 2]) }); }
  rig.add('metal', new THREE.TorusGeometry(r * 0.24, 0.035, 8, 28), 0x55595d, { matrix: at(m, 0, -r * 0.08, 0.46) });
  for (let i = 0; i < 3; i++) rig.add('metal', bevelBox(r * 0.46, 0.05, 0.05, 0.01), 0x55595d, { matrix: at(m, 0, -r * 0.08, 0.46, [0, 0, (i / 3) * Math.PI]) });
  rig.add('metal', turned([[0, 0], [0.07, 0], [0.07, 0.2], [0, 0.22]], 10).rotateX(Math.PI / 2), 0x55595d, { matrix: at(m, 0, -r * 0.08, 0.26) });
  porthole(rig, at(m, 0, r * 0.56, 0.2), r * 0.17, { frame: 0x9ba0a4 });
}

/** A lamp head that glows, on a wall or a pole. */
export function lamp(rig, m, { size = 0.3 } = {}) {
  rig.add('metal', bevelBox(size * 1.5, size, size * 0.7, size * 0.18), 0x4a4e52, { matrix: at(m, 0, 0, size * 0.35) });
  rig.add('glow', bevelBox(size * 1.25, size * 0.72, 0.03, 0.01), 0xffffff, { matrix: at(m, 0, 0, size * 0.71) });
}

/** Rooms, seen through a porthole from outside: 4 x 2 of them on one canvas. */
export function roomTexture({ seed = 3, warm = true } = {}) {
  const rng = seededRandom(seed);
  return canvasTexture(1024, 512, (ctx) => {
    for (let k = 0; k < 8; k++) {
      ctx.save(); ctx.translate((k % 4) * 256, Math.floor(k / 4) * 256); ctx.beginPath(); ctx.rect(0, 0, 256, 256); ctx.clip();
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, warm ? '#fff3d2' : '#e8f4ff'); g.addColorStop(0.55, warm ? '#f3cf94' : '#b9d4e6'); g.addColorStop(1, warm ? '#a8743e' : '#5f7f96');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(40, 26, 176, 9); // strip light
      ctx.fillStyle = 'rgba(80,54,30,0.55)'; ctx.fillRect(0, 196, 256, 60);
      if (k % 4 === 0) { for (let r = 0; r < 3; r++) { ctx.fillStyle = 'rgba(84,58,34,0.75)'; ctx.fillRect(20, 84 + r * 44, 216, 7); for (let i = 0; i < 9; i++) { ctx.fillStyle = `hsl(${95 + rng() * 40},${45 + rng() * 25}%,${28 + rng() * 22}%)`; ctx.beginPath(); ctx.arc(34 + i * 24, 78 + r * 44, 11 + rng() * 6, 0, TAU); ctx.fill(); } } }
      if (k % 4 === 1) { ctx.fillStyle = '#3f4a55'; ctx.fillRect(38, 96, 104, 66); ctx.fillStyle = '#7fd0ee'; ctx.fillRect(44, 102, 92, 54); ctx.fillStyle = '#e8f7ff'; for (let i = 0; i < 5; i++) ctx.fillRect(50, 108 + i * 9, 30 + rng() * 48, 4); person(176, 118, '#c65f34'); ctx.fillStyle = '#6d5034'; ctx.fillRect(24, 170, 208, 10); }
      if (k % 4 === 2) { ctx.fillStyle = '#8d96a0'; ctx.fillRect(22, 70, 212, 58); ctx.fillStyle = '#e9ecef'; ctx.fillRect(30, 104, 196, 18); ctx.fillStyle = '#4877a8'; ctx.fillRect(96, 100, 130, 20); ctx.fillStyle = '#8d96a0'; ctx.fillRect(22, 146, 212, 54); ctx.fillStyle = '#c96f3c'; ctx.fillRect(96, 172, 130, 20); }
      if (k % 4 === 3) { person(92, 112, '#3f6fa0'); person(166, 118, '#d9a441'); ctx.fillStyle = '#7a5a3a'; ctx.fillRect(48, 172, 160, 10); }
      const v = ctx.createRadialGradient(128, 128, 70, 128, 128, 132); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,16,6,0.6)'); ctx.fillStyle = v; ctx.fillRect(0, 0, 256, 256);
      ctx.restore();
    }
    function person(x, y, shirt) {
      ctx.fillStyle = shirt; ctx.beginPath(); ctx.roundRect(x - 26, y + 20, 52, 78, 18); ctx.fill();
      ctx.fillStyle = ['#8a5a3c', '#e2b48e', '#5c3a26', '#c68d62'][Math.floor(rng() * 4)]; ctx.beginPath(); ctx.arc(x, y, 19, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2b2019'; ctx.beginPath(); ctx.arc(x, y - 5, 20, Math.PI, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 7, y + 1, 2.4, 0, TAU); ctx.arc(x + 7, y + 1, 2.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2b2019'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 5, 7, 0.3, Math.PI - 0.3); ctx.stroke();
    }
  });
}
export const ROOM = (k) => [(k % 4) / 4 + 0.012, Math.floor(k / 4) / 2 + 0.02, (k % 4 + 1) / 4 - 0.012, (Math.floor(k / 4) + 1) / 2 - 0.02];

/** The usual materials for a building's batches. */
export function habMaterials({ seed = 3, dust = null, warm = true, cells = 4 } = {}) {
  const panel = panelTexture({ seed, cells }), rooms = roomTexture({ seed, warm });
  return {
    panel: [{ map: panel, bumpMap: panel, bumpScale: 0.8, roughness: 0.55, metalness: 0.08 }, { dust }],
    metal: [{ roughness: 0.48, metalness: 0.18 }, { dust }],
    glass: [{ map: rooms, emissiveMap: rooms, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.15 }, { shadow: false }],
    glow: [{ emissive: 0xfff0cc, emissiveIntensity: 1.5, roughness: 0.4 }, { shadow: false }],
  };
}

/** A dish on a yoke, turning to follow something across the sky. Opens along +Z of its own head. */
export function trackingDish({ radius = 3, mast = 7, color = 0xe6e4dd, trim = 0xd9772b, dust = null, speed = 0.12, seed = 3, tilt = 0.75, sweep = 1.1, yaw = 0 } = {}) {
  const root = new THREE.Group();
  const base = new Rig();
  base.add('panel', turned([[0, -0.6], [1.5, -0.6], [1.5, 0.3], [1.3, 0.45], [0.55, 0.6], [0.42, 1.2], [0.36, mast - 0.6], [0.6, mast - 0.4], [0.6, mast - 0.05], [0, mast]], 32), color, { tile: 3 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; base.add('metal', turned([[0, 0], [0.07, 0], [0.07, 0.1], [0, 0.12]], 8), 0x7c8185, { at: [Math.cos(a) * 1.12, 0.38, Math.sin(a) * 1.12] }); }
  base.box('panel', 0.7, 1.1, 0.5, 0xbfc3c6, [0, 1.9, 0.5], null, 0.06, { tile: 2 });
  base.box('metal', 0.24, 0.14, 0.05, trim, [0, 2.2, 0.77], null, 0.01);
  const head = new Rig();
  for (const s of [-1, 1]) head.box('panel', 0.24, 1.7, 0.7, color, [s * 0.72, 0.7, 0], null, 0.06, { tile: 3 });
  head.box('panel', 1.7, 0.36, 0.9, color, [0, 0.12, 0], null, 0.06, { tile: 3 });
  const bowl = new Rig();
  const prof = [];
  const N = 14, D = radius * 0.34;
  for (let i = 0; i <= N; i++) prof.push([(i / N) * radius, (i / N) ** 2 * D]);
  const back = prof.map(([r, y]) => [r, y - 0.09]);
  // A closed shell: out along the back, round the lip, and in along the face.
  bowl.add('face', turned([...back, [radius + 0.05, D - 0.02], ...[...prof].reverse()], 48, 50).rotateX(Math.PI / 2), 0xf2f0ea, { tile: 4 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const p = (t, d) => [Math.cos(a) * radius * t, Math.sin(a) * radius * t, t * t * D - d]; bowl.pipe('metal', [p(0.12, 0.34), p(0.5, 0.24), p(0.97, 0.1)], 0.045, 0xa9adb1, { sides: 5 }); }
  bowl.add('metal', new THREE.TorusGeometry(radius * 0.55, 0.05, 6, 40), 0xa9adb1, { at: [0, 0, 0.3 * D - 0.2] });
  bowl.add('panel', turned([[0, -0.9], [0.42, -0.9], [0.5, -0.8], [0.5, -0.1], [0, -0.05]], 24).rotateX(Math.PI / 2), color, { tile: 2 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; bowl.rod('metal', [Math.cos(a) * radius * 0.72, Math.sin(a) * radius * 0.72, 0.5 * D], [0, 0, radius * 0.92], 0.04, 0xd3d5d6, { sides: 6 }); }
  bowl.add('panel', turned([[0, 0], [0.12, 0], [0.3, 0.3], [0.3, 0.42], [0, 0.46]], 20).rotateX(Math.PI / 2), trim, { at: [0, 0, radius * 0.86], tile: 2 });
  bowl.rod('metal', [-0.86, 0, -0.5], [0.86, 0, -0.5], 0.13, 0x8a8f93, { sides: 12 });
  const p = panelTexture({ seed, cells: 4, contrast: 0.7 });
  const mats = { panel: [{ map: p, bumpMap: p, bumpScale: 0.6, roughness: 0.55 }, { dust }], metal: [{ roughness: 0.48, metalness: 0.18 }, { dust }], face: [{ map: p, roughness: 0.42 }, {}] };
  root.add(base.group(mats));
  const turnTable = new THREE.Group(); turnTable.position.y = mast; root.add(turnTable);
  turnTable.add(head.group({ ...mats, panel: [mats.panel[0], {}] }));
  const nod = new THREE.Group(); nod.position.y = 1.25; turnTable.add(nod);
  const b = bowl.group({ ...mats, panel: [mats.panel[0], {}], metal: [mats.metal[0], {}] }); b.position.z = 0.5; nod.add(b);
  let t = seed;
  const pose = () => { turnTable.rotation.y = yaw + Math.sin(t * speed) * sweep; nod.rotation.x = -tilt - Math.sin(t * speed * 0.7 + 1) * 0.16; };
  pose();
  root.userData.tick = { update(dt) { if (reducedMotion()) return; t += dt; pose(); } };
  return root;
}

export { at as placeOn };
