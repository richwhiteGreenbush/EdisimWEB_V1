// Hazel the owl, Edusim's own guide, as the fair's host: in a top hat on the fountain in the middle of the
// hall, turning to look at whoever has come in, with the ten worlds going round over her head.
// Her colours are the ones she has everywhere: see docs/assets/hazel.svg.
import * as THREE from 'three';
import { group, mesh, standard, canvasTexture, seededRandom } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { lathe, tube } from '../../models/ModelKit.js';
import { waterDisc, waterMaterial } from '../park/Stonework.js';
import { reducedMotion } from '../../Settings.js';
import { FAIR, TAU, Works, fit, painted, signFace } from './shared.js';
import { sprayOf } from './Fair.js';

const OWL = { feather: 0x8a5a32, dark: 0x6e4626, pale: 0xb07c48, cream: 0xf6e6c4, face: 0xe2c89a, gold: 0xe8c060, iris: 0xe09a28, pupil: 0x1e140c, beak: 0xf2b04a, foot: 0xd88a2c, scarf: 0x23877b, scarfLit: 0x36ab9c, brow: 0x5e3b20 };

const ball = (r, scale, pos, rot = [0, 0, 0], seg = 28) => {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.62));
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  return g;
};
// Feathers: rows of rounded tips in near white, over whatever colour the part is. A painting, because at a
// foot apiece they are far finer than the mesh under them.
function plumage() {
  const t = canvasTexture(512, 512, (ctx, w) => {
    const rng = seededRandom(17), n = 12, s = w / n;
    ctx.fillStyle = '#e8e4de'; ctx.fillRect(0, 0, w, w);
    for (let j = n; j >= -1; j--) for (let i = -1; i <= n; i++) { // from the bottom up: each row lies over the one below
      const x = i * s + (j & 1 ? s / 2 : 0), y = j * s, k = 226 + Math.floor(rng() * 29);
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x + s, y - s * 0.5); ctx.lineTo(x + s, y + s * 0.5); ctx.arc(x + s / 2, y + s * 0.5, s / 2, 0, Math.PI); ctx.closePath();
      ctx.fillStyle = `rgb(${k},${k - 4},${k - 9})`; ctx.fill(); ctx.strokeStyle = 'rgba(70,45,28,0.34)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x + s / 2, y + s * 0.5, s / 2, 0, Math.PI); ctx.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const PLUMAGE = () => ({ feather: { roughness: 0.9, map: plumage() } });
const tiled = (geometry, u, v) => { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); return geometry; };

// Hazel, 14 feet from her feet to the top of her head before the hat; her front is +Z.
function owl() {
  const root = group();
  const body = new Works();
  const add = (geometry, color) => body.add('leaf', geometry, color);
  body.add('feather', tiled(ball(1, [3.9, 4.6, 3.55], [0, 4.7, 0], [0, 0, 0], 40), 2, 1), OWL.feather);
  body.add('feather', tiled(ball(1, [2.85, 3.5, 1.6], [0, 4.4, 2.3], [-0.08, 0, 0], 34), 2, 1), OWL.cream);
  add(ball(1, [1.9, 0.75, 1.6], [0, 1.6, -3], [-0.7, 0, 0]), OWL.dark);
  for (const s of [-1, 1]) for (const t of [-0.45, 0, 0.45]) add(tube([[s * 1.45, 0.42, 1.7], [s * 1.45 + t * 1.2, 0.36, 2.9], [s * 1.45 + t * 2.1, 0.12, 3.5]], [0.42, 0.34, 0.16], { sides: 10, steps: 6 }), OWL.foot);
  // The scarf: a band round the neck and a loose end.
  add(new THREE.TorusGeometry(2.72, 0.62, 14, 44).rotateX(Math.PI / 2).scale(1, 0.9, 0.95).translate(0, 8.35, 0.1), OWL.scarf);
  add(ball(1, [0.85, 2.05, 0.34], [1.25, 6.7, 3.25], [-0.24, 0.3, 0.2]), OWL.scarfLit);
  // A rosette, as every official of a fair wore.
  add(new THREE.CylinderGeometry(0.72, 0.72, 0.26, 20).rotateX(Math.PI / 2).translate(-1.5, 6.9, 3.42), FAIR.rose);
  add(new THREE.CylinderGeometry(0.4, 0.4, 0.4, 16).rotateX(Math.PI / 2).translate(-1.5, 6.9, 3.44), FAIR.gold);
  for (const e of [-0.22, 0.24]) add(new THREE.BoxGeometry(0.4, 1.4, 0.1).rotateZ(e).translate(-1.5 + e * 1.5, 5.85, 3.42), FAIR.rose);
  body.into(root, { shadows: ['feather'], params: PLUMAGE() });

  const wing = (s) => {
    const w = group(), W = new Works();
    W.add('feather', tiled(ball(1, [0.85, 3.3, 2.05], [s * 0.5, -2.75, 0], [0.1, 0, s * 0.05], 26), 1, 0.8), OWL.dark);
    W.into(w, { shadows: ['feather'], params: PLUMAGE() });
    w.position.set(s * 3.15, 7.55, 0.1);
    root.add(w);
    return w;
  };
  const left = wing(-1), right = wing(1);

  const head = group();
  head.position.set(0, 8.7, 0);
  const H = new Works(), h = (geometry, color) => H.add('leaf', geometry, color);
  H.add('feather', tiled(ball(1, [4.25, 3.55, 3.6], [0, 2.9, 0], [0, 0, 0], 40), 2, 0.9), OWL.feather);
  for (const s of [-1, 1]) {
    h(ball(1, [1.98, 2.15, 1.25], [s * 1.55, 2.7, 2.35], [0, s * 0.28, s * -0.2], 32), OWL.face);
    h(new THREE.ConeGeometry(1.05, 3.1, 18).scale(1, 1, 0.62).rotateZ(s * -0.5).translate(s * 3.05, 6.0, 0.1), OWL.dark);
    h(ball(1.05, [1, 0.55, 0.62], [s * 2.4, 4.75, 0.1]), OWL.feather);
    h(tube([[s * 0.55, 4.05, 3.3], [s * 1.5, 4.75, 3.35], [s * 2.8, 4.35, 2.75]], [0.16, 0.3, 0.14], { sides: 10, steps: 10 }), OWL.brow);
  }
  h(new THREE.ConeGeometry(0.62, 1.5, 16).scale(1, 1, 0.8).rotateX(2.72).translate(0, 1.5, 3.95), OWL.beak);
  // The top hat, a little to one side.
  const hat = new THREE.Matrix4().makeRotationZ(-0.13).setPosition(0.35, 5.55, -0.15);
  h(lathe([[0, 0], [3.1, 0], [3.3, 0.14], [3.22, 0.36], [2.2, 0.42], [2.05, 0.8], [2.0, 3.0], [2.28, 4.1], [2.1, 4.3], [0, 4.36]], 40).applyMatrix4(hat), FAIR.ink);
  h(new THREE.CylinderGeometry(2.1, 2.12, 0.85, 40).translate(0, 0.95, 0).applyMatrix4(hat), FAIR.gold);
  h(ball(1, [0.34, 1.7, 0.7], [2.1, 1.9, 0.3], [0, 0, -0.2]).applyMatrix4(hat), FAIR.rose);
  H.into(head, { shadows: ['feather'], params: PLUMAGE() });
  // Her eyes: round spectacles in gold, and lids that close.
  const E = new Works();
  for (const s of [-1, 1]) {
    const c = [s * 1.42, 2.8, 3.28];
    E.add('metal', ball(1, [1.12, 1.12, 0.55], c, [0, s * 0.16, 0], 30), 0xffffff);
    E.add('metal', ball(1, [0.72, 0.72, 0.4], [c[0] - s * 0.1, c[1], c[2] + 0.28], [0, s * 0.1, 0], 26), OWL.iris);
    E.add('metal', ball(1, [0.42, 0.42, 0.3], [c[0] - s * 0.12, c[1], c[2] + 0.47], [0, 0, 0], 22), OWL.pupil);
    E.add('glow', ball(1, [0.15, 0.15, 0.1], [c[0] - s * 0.12 + 0.2, c[1] + 0.24, c[2] + 0.74], [0, 0, 0], 12), 0xffffff);
    E.add('metal', new THREE.TorusGeometry(1.26, 0.15, 10, 40).rotateY(s * 0.16).translate(c[0], c[1], c[2] + 0.16), OWL.gold);
  }
  E.add('metal', new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8).rotateZ(Math.PI / 2).translate(0, 2.95, 3.55), OWL.gold);
  E.into(head, { shadows: [], params: { metal: { roughness: 0.28, metalness: 0.05 } } });
  const lids = group(), L = new Works();
  for (const s of [-1, 1]) L.add('leaf', ball(1, [1.17, 1.17, 0.66], [s * 1.42, 0, 3.32], [0, s * 0.16, 0], 24), OWL.pale);
  L.into(lids, { shadows: [] });
  lids.position.y = 2.8;
  lids.position.z = -2.4; // open, they are inside her head: a tick must not touch `visible`
  head.add(lids);
  root.add(head);
  return { root, head, lids, left, right };
}

/** `worlds` is the ten colours that go round over her. */
export function hazelFountain({ worlds = [], text = 'WELCOME TO THE GRAND PAVILION' } = {}) {
  const g = group();
  const K = new Works();
  const R = 14;
  K.add('plaster', lathe([[0, 0], [R + 1.2, 0], [R + 1.2, 0.5], [R + 0.7, 0.8], [R + 0.7, 1.9], [R + 1.1, 2.2], [R + 1.1, 2.6], [R - 0.5, 2.6], [R - 0.6, 2.4], [R - 0.6, 0.6], [0, 0.6]], 64), FAIR.ivory);
  K.add('metal', new THREE.TorusGeometry(R + 1.12, 0.14, 8, 80).rotateX(Math.PI / 2).translate(0, 2.4, 0), FAIR.gold);
  K.add('plaster', lathe([[0, 0], [7.8, 0], [7.8, 2.6], [7.2, 3], [6.6, 3.3], [6.3, 6.2], [7, 6.6], [7.2, 7.1], [6.8, 7.4], [0, 7.4]], 56), FAIR.ivory);
  for (const [r, y] of [[7.84, 2.5], [7.16, 6.95]]) K.add('metal', new THREE.TorusGeometry(r, 0.16, 8, 64).rotateX(Math.PI / 2).translate(0, y, 0), FAIR.gold);
  // Shells round the basin, each with a jet.
  const JETS = 12;
  for (let i = 0; i < JETS; i++) { const a = ((i + 0.5) / JETS) * TAU; K.add('metal', ball(1, [1.05, 0.42, 0.8], [Math.sin(a) * 9.6, 2.35, Math.cos(a) * 9.6], [0, a, 0], 14), FAIR.gold); K.add('metal', new THREE.CylinderGeometry(0.22, 0.3, 1.4, 10).translate(Math.sin(a) * 9.6, 1.6, Math.cos(a) * 9.6), FAIR.copper); }
  K.into(g, { shadows: ['plaster'] });

  const band = new THREE.CylinderGeometry(6.52, 6.62, 2.3, 72, 1, true).translate(0, 4.7, 0);
  { const uv = band.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2 + 0.5); }
  const words = painted(2048, 230, (ctx, w, h) => { ctx.fillStyle = '#1d5f5d'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#dca63c'; ctx.fillRect(0, 12, w, 9); ctx.fillRect(0, h - 21, w, 9); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff3cf'; fit(ctx, text, w * 0.86, 128); ctx.fillText(text, w / 2, h / 2 + 7); ctx.fillStyle = '#dca63c'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 18 : 42; ctx.lineTo(w * 0.985 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } ctx.fill(); });
  words.wrapS = THREE.RepeatWrapping;
  g.add(signFace(band, words, 0.4));

  const water = mesh(waterDisc(R - 0.6, 6, 48).translate(0, 1.85, 0), waterMaterial({ color: 0x8fd6e0 }));
  water.castShadow = false;
  g.add(water);

  const hazel = owl();
  hazel.root.scale.setScalar(1.28);
  hazel.root.position.y = 7.4;
  g.add(hazel.root);

  // The ten worlds, on a gilt ring that turns.
  const ring = group(), O = new Works(), RR = 13.5;
  O.add('metal', new THREE.TorusGeometry(RR, 0.17, 8, 90).rotateX(Math.PI / 2), FAIR.gold);
  O.add('metal', new THREE.TorusGeometry(RR - 1.3, 0.09, 8, 90).rotateX(Math.PI / 2), FAIR.gold);
  worlds.forEach((color, i) => {
    const a = (i / worlds.length) * TAU, x = Math.sin(a) * RR, z = Math.cos(a) * RR, c = new THREE.Color(color), pale = c.clone().lerp(new THREE.Color(0xffffff), 0.3);
    O.add('paint', new THREE.SphereGeometry(1.55, 26, 18).translate(x, 0, z), color, null, null, { keepColor: true, tint: (p) => { const k = 0.5 + 0.5 * Math.sin((p.y * 1.9 + Math.sin((p.x + p.z) * 1.6 + i) * 0.55) * 2.2); return [c.r + (pale.r - c.r) * k, c.g + (pale.g - c.g) * k, c.b + (pale.b - c.b) * k]; } });
    O.add('metal', new THREE.TorusGeometry(2.15, 0.1, 6, 40).rotateX(Math.PI / 2 - 0.42).rotateY(a).translate(x, 0, z), FAIR.gold);
  });
  O.into(ring, { shadows: ['paint'], params: { paint: { roughness: 0.4,  } } });
  ring.position.y = 34.5;
  ring.rotation.z = 0.1;
  g.add(ring);

  const jets = sprayOf(Array.from({ length: JETS }, (_, i) => { const a = ((i + 0.5) / JETS) * TAU; return { at: [Math.sin(a) * 9.6, 2.5, Math.cos(a) * 9.6], out: [-Math.sin(a) * 1.5, 10.9, -Math.cos(a) * 1.5], life: 1.05 }; }), { drops: 13, size: 0.1, seed: 23 });
  g.add(jets.mesh);

  let time = 0.3, look = 0;
  const slide = [water.material.map, water.material.bumpMap];
  g.userData.tick = { update(dt, camera) {
    let want = 0;
    if (camera) {
      // She turns to whoever is there, as far as an owl can, which is most of the way round.
      want = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z) - g.rotation.y;
      want = Math.atan2(Math.sin(want), Math.cos(want));
      want = THREE.MathUtils.clamp(want, -2.3, 2.3);
    }
    if (reducedMotion()) return;
    time += dt;
    look += (want - look) * Math.min(1, dt * 1.6);
    hazel.head.rotation.y = look * 0.82;
    hazel.root.rotation.y = look * 0.18;
    hazel.head.rotation.z = Math.sin(time * 0.6) * 0.07;
    hazel.root.position.y = 7.4 + Math.sin(time * 1.5) * 0.05;
    const blink = (time % 4.3) / 0.22;
    hazel.lids.position.z = blink < 1 ? 0 : -2.4;
    // A wave of the wing, every so often.
    const w = time % 9, up = w < 3 ? Math.sin((w / 3) * Math.PI) : 0;
    hazel.right.rotation.z = up * (1.95 + Math.sin(time * 9) * 0.2);
    hazel.left.rotation.z = -0.06 - 0.03 * Math.sin(time * 1.5);
    ring.rotation.y = time * 0.16;
    jets.place(time);
    for (const t of slide) { t.offset.x = (time * 0.03) % 1; t.offset.y = (time * 0.021) % 1; }
  } };
  return g;
}
