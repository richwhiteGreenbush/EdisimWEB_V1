import * as THREE from 'three';
import { group } from '../../PropKit.js';
import { solidLoft } from '../LoftKit.js';
import { lathe, tube, tintVertices, lin } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { TOY, rbox, turned, rod, plate, cutGear, Kit } from './shared.js';

// The arena's giant: it waves, looks round, blinks, and has two real gears turning in the window in its
// chest. Authored 26ft tall and facing +Z. Every joint is a ball inside a cup, so nothing opens as it moves.
export function championRobot({ height = 26, main = TOY.white, accent = TOY.coral, second = TOY.cyan, trim = TOY.yellow } = {}) {
  const root = group();
  const g = new THREE.Group();
  root.add(g);
  const K = new Kit();
  const bellows = (r, h, rings) => {
    const p = [[0, 0]];
    for (let i = 0; i < rings; i++) { const y = (i / rings) * h, s = h / rings; p.push([r * 0.84, y], [r, y + s * 0.3], [r, y + s * 0.62], [r * 0.84, y + s * 0.92]); }
    p.push([r * 0.84, h], [0, h]);
    return lathe(p, 28);
  };

  // --- Legs ----------------------------------------------------------------
  for (const s of [-1, 1]) {
    K.add('plastic', rbox(4.3, 2.3, 6.6, 1.0, 4), accent, [s * 2.9, 1.75, 0.7]);
    K.add('plastic', rbox(4.6, 0.8, 7.0, 0.38, 3), TOY.rubber, [s * 2.9, 0.42, 0.7]);
    K.add('plastic', rbox(3.0, 0.35, 2.2, 0.17, 2), trim, [s * 2.9, 2.9, 2.1]);
    K.add('metal', bellows(1.25, 2.4, 5), TOY.dark, [s * 2.9, 2.7, -0.1]);
    K.add('plastic', lathe([[0, 0], [1.75, 0], [1.95, 0.3], [1.8, 2.2], [1.5, 2.6], [0, 2.6]], 36), main, [s * 2.9, 4.4, -0.1]);
    K.add('plastic', lathe([[1.9, 0], [2.0, 0.08], [2.0, 0.42], [1.88, 0.5], [0, 0.5], [0, 0], [1.9, 0]], 36), second, [s * 2.9, 5.2, -0.1]);
    K.add('metal', new THREE.SphereGeometry(1.35, 26, 18), TOY.steel, [s * 2.9, 7.5, -0.1]);
    K.add('plastic', turned([[0, 1.0], [0.72, 1.0], [0.85, 1.12], [0.85, 1.5], [0.6, 1.62], [0, 1.62]], 28), accent, [s * 2.9, 7.5, -0.1]);
    K.add('plastic', lathe([[0, 0], [1.35, 0], [1.7, 0.4], [1.8, 1.8], [1.5, 2.3], [0, 2.3]], 34), main, [s * 2.75, 8.1, -0.1]);
  }
  // --- Hips and body ---------------------------------------------------------
  K.add('plastic', rbox(8.2, 1.9, 4.6, 0.85, 4), TOY.ink, [0, 10.9, 0]);
  K.add('metal', bellows(2.5, 1.5, 3), TOY.dark, [0, 11.3, 0]);
  const body = solidLoft([
    { d: 12.3, w: 3.1, h: 2.2, round: 0.62 }, { d: 12.6, w: 3.7, h: 2.7, round: 0.58 }, { d: 14.2, w: 4.5, h: 3.15, round: 0.52 }, { d: 16.6, w: 5.2, h: 3.35, round: 0.5 },
    { d: 18.6, w: 5.25, h: 3.15, round: 0.52 }, { d: 19.7, w: 4.6, h: 2.6, round: 0.58 }, { d: 20.1, w: 3.4, h: 1.9, round: 0.7 },
  ].map(({ h, ...s }) => ({ ...s, up: h, dn: h })), { axis: 'y', sides: 60, samples: 34 });
  const MAIN = lin(main), SEC = lin(second);
  K.add('plastic', tintVertices(body, (x, y, z, o) => { const c = y < 13.6 ? SEC : MAIN; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }), null, [0, 0, 0], null, { keepColor: true });
  // The window: a deep ring standing off the chest, a dark back, and two gears that mesh inside it.
  const CH = [0, 16.35, 3.34];
  K.add('plastic', turned([[0, -0.6], [2.75, -0.6], [2.85, 0], [2.75, 0.62], [2.45, 0.78], [2.25, 0.6], [2.2, 0.12], [0, 0.12]], 52), accent, CH);
  K.add('matte', turned([[0, 0], [2.24, 0], [2.24, 0.03], [0, 0.03]], 40), 0x1b2836, [CH[0], CH[1], CH[2] + 0.12]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; K.add('metal', new THREE.SphereGeometry(0.13, 10, 8), TOY.brass, [Math.cos(a) * 2.62, CH[1] + Math.sin(a) * 2.62, CH[2] + 0.7]); }
  // A row of lamps and a badge under it.
  [TOY.coral, TOY.yellow, 0x58e07a].forEach((c, i) => {
    K.add('metal', turned([[0, 0], [0.34, 0], [0.36, 0.16], [0, 0.16]], 22), TOY.dark, [-1.1 + i * 1.1, 13.0, 2.62]);
    K.add('glow', new THREE.SphereGeometry(0.24, 16, 10).scale(1, 1, 0.6), c, [-1.1 + i * 1.1, 13.0, 2.8]);
  });
  // The pack on its back, with a cell charge meter.
  K.add('plastic', rbox(6.2, 5.2, 2.0, 0.8, 3), second, [0, 16.4, -3.6]);
  for (let i = 0; i < 4; i++) K.add('glow', rbox(3.6, 0.55, 0.3, 0.14, 2), i < 3 ? 0x58e07a : 0x2c5a48, [0, 14.9 + i * 0.95, -4.62]);
  for (const s of [-1, 1]) K.add('metal', tube([[s * 2.6, 18.6, -3.9], [s * 2.9, 20.0, -3.4], [s * 2.2, 20.8, -1.8], [s * 1.5, 20.6, -0.6]], 0.3, { sides: 10, steps: 24 }), TOY.dark);
  // Shoulders: a cup on the body that the arm's own ball sits in.
  const SH = 18.0;
  for (const s of [-1, 1]) {
    // The shoulder plate belongs to the body, so it stays where it is when the arm goes up.
    const out = s < 0 ? 0.95 : 0.5;
    K.add('plastic', new THREE.SphereGeometry(1.8, 34, 18, 0, Math.PI * 2, 0, Math.PI * 0.42).rotateZ(-s * (out - 0.55)), accent, [s * 5.85, SH + 0.1, 0]);
    K.add('plastic', lathe([[0, 0], [1.72, 0], [1.84, 0.07], [1.72, 0.16], [0, 0.16]], 34).translate(0, 0.38, 0).rotateZ(-s * (out - 0.55)), trim, [s * 5.85, SH + 0.1, 0]);
  }
  for (const s of [-1, 1]) K.add('metal', lathe([[0, 0], [1.5, 0], [1.6, 0.5], [1.35, 1.2], [0, 1.2]], 32).rotateZ(-s * Math.PI / 2), TOY.dark, [s * 4.6, SH, 0]);
  K.add('metal', bellows(1.5, 1.4, 3), TOY.dark, [0, 19.7, 0]);
  K.into(g);

  const spin = [];
  for (const [x, y, r, n, c] of [[-0.62, 0.42, 1.267, 14, TOY.yellow], [1.05, -0.66, 0.724, 8, TOY.cyan]]) {
    const wheel = new THREE.Group();
    const W = new Kit();
    W.add('metal', cutGear(n, (2 * r) / n, 0.3), c);
    W.add('metal', turned([[0, 0], [r * 0.42, 0], [r * 0.4, 0.14], [r * 0.2, 0.22], [0, 0.22]], 24), TOY.white, [0, 0, 0.12]);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; W.add('metal', turned([[0, 0], [r * 0.1, 0], [r * 0.1, 0.05], [0, 0.05]], 14), TOY.ink, [Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, 0.13]); }
    W.into(wheel, { shadows: false });
    wheel.position.set(CH[0] + x, CH[1] + y, CH[2] + 0.36);
    g.add(wheel);
    spin.push(wheel);
  }
  // The two gears mesh: with the first one's tooth on the line between them, the second has a gap there.
  const line = Math.atan2(-0.66 - 0.42, 1.05 + 0.62);
  const mesh2 = (t) => -(t - line) * (14 / 8) + line + Math.PI + Math.PI / 8;

  // --- Head ------------------------------------------------------------------
  const head = new THREE.Group();
  head.position.set(0, 21.0, 0);
  const H = new Kit();
  H.add('plastic', rbox(7.6, 5.4, 5.6, 1.7, 5), main, [0, 2.6, 0]);
  H.add('plastic', rbox(6.5, 3.9, 1.0, 1.2, 5), TOY.ink, [0, 2.5, 2.55]);
  H.add('plastic', plate(7.72, 5.72, 0.7, 1.74).rotateX(Math.PI / 2), second, [0, 3.2, 0]);
  for (const s of [-1, 1]) {
    H.add('plastic', lathe([[0, 0], [1.45, 0], [1.6, 0.25], [1.45, 0.7], [0.95, 0.95], [0, 0.95]], 34).rotateZ(-s * Math.PI / 2), accent, [s * 3.7, 2.6, 0]);
    H.add('metal', lathe([[0, 0], [0.62, 0], [0.5, 0.2], [0, 0.22]], 22).rotateZ(-s * Math.PI / 2), TOY.yellow, [s * 4.6, 2.6, 0]);
    H.add('metal', rod([s * 4.35, 3.4, 0], [s * 4.75, 5.9, -0.3], 0.14), TOY.steel);
    H.add('glow', new THREE.SphereGeometry(0.4, 20, 14), s < 0 ? 0xff6a5a : 0x58e07a, [s * 4.8, 6.2, -0.35]);
  }
  H.add('metal', lathe([[0, 0], [1.5, 0], [1.55, 0.2], [1.0, 0.45], [0.3, 0.6], [0, 0.6]], 30), TOY.steel, [0, 5.2, 0]);
  H.add('metal', rod([0, 5.6, 0], [0, 7.0, 0], 0.13), TOY.steel);
  H.add('glow', new THREE.SphereGeometry(0.52, 22, 16), trim, [0, 7.35, 0]);
  const smile = [];
  for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.2 + 0.6 * (i / 12)); smile.push([Math.cos(a) * 1.35, 2.55 + Math.sin(a) * 1.15, 3.08]); }
  H.add('glow', tube(smile, 0.15, { sides: 10, steps: 30 }), 0x7df3ff);
  H.into(head);
  const eyes = new THREE.Group();
  eyes.position.set(0, 3.15, 3.06);
  const E = new Kit();
  for (const s of [-1, 1]) {
    E.add('glow', plate(1.15, 1.6, 0.16, 0.56), 0x7df3ff, [s * 1.5, 0, 0]);
    E.add('glow', new THREE.SphereGeometry(0.17, 12, 8).scale(1, 1, 0.5), 0xffffff, [s * 1.5 - 0.22, 0.4, 0.09]);
  }
  E.into(eyes);
  head.add(eyes);
  g.add(head);

  // --- Arms --------------------------------------------------------------------
  const hand = (A, y, s) => {
    A.add('metal', new THREE.SphereGeometry(0.72, 20, 14), TOY.steel, [0, y, 0]);
    A.add('plastic', rbox(2.1, 1.9, 1.2, 0.55, 4), main, [0, y - 1.25, 0]);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.68;
      A.add('plastic', tube([[x * 0.95, y - 1.9, 0], [x * 1.25, y - 2.9, 0.05], [x * 1.35, y - 3.7, 0.22]], [0.33, 0.31, 0.27], { sides: 12, steps: 12, round: 3 }), accent);
    }
    A.add('plastic', tube([[s * 0.8, y - 1.0, 0.1], [s * 1.55, y - 1.5, 0.25], [s * 1.75, y - 2.3, 0.35]], [0.34, 0.32, 0.28], { sides: 12, steps: 12, round: 3 }), accent);
  };
  const upper = (A, s) => {
    A.add('metal', new THREE.SphereGeometry(1.3, 26, 18), TOY.steel);
    A.add('metal', bellows(0.86, 3.2, 7).translate(0, -3.6, 0), TOY.dark, [0, 0, 0]);
    A.add('metal', new THREE.SphereGeometry(1.05, 24, 16), TOY.steel, [0, -4.0, 0]);
  };
  const fore = (A, s) => {
    A.add('plastic', lathe([[0, -4.1], [0.95, -4.1], [1.15, -3.8], [1.38, -1.4], [1.15, -0.75], [0, -0.7]], 36), main);
    A.add('plastic', lathe([[0, -3.6], [1.3, -3.6], [1.36, -3.5], [1.4, -3.0], [1.32, -2.9], [0, -2.9]], 36), second);
    A.add('glow', rbox(0.5, 1.0, 0.2, 0.1, 2), 0x7df3ff, [0, -1.9, 1.28]);
    hand(A, -4.4, s);
  };
  const still = new THREE.Group();
  still.position.set(6.1, SH, 0);
  still.rotation.set(-0.12, 0, 0.16);
  const S = new Kit();
  upper(S, 1);
  S.into(still);
  const low = new THREE.Group();
  low.position.y = -4.0;
  low.rotation.x = -0.5;
  const L = new Kit();
  fore(L, -1);
  L.into(low);
  still.add(low);
  g.add(still);

  const arm = new THREE.Group();
  arm.position.set(-6.1, SH, 0);
  const A = new Kit();
  upper(A, -1);
  A.into(arm);
  const wave = new THREE.Group();
  wave.position.y = -4.0;
  const F = new Kit();
  fore(F, 1);
  F.into(wave);
  arm.add(wave);
  g.add(arm);

  let time = 0;
  const pose = () => {
    // Three waves, then a rest with the hand still up, so that it reads as greeting and not as machinery.
    const c = time % 7, w = c < 4.6 ? Math.sin(c * 4.1) * Math.min(1, c * 2, (4.6 - c) * 2) : 0;
    arm.rotation.set(0.1, 0, -2.05 + w * 0.08);
    wave.rotation.set(-0.1, 0, -0.85 + w * 0.42);
    head.rotation.set(Math.sin(time * 0.5) * 0.04, Math.sin(time * 0.37) * 0.3, w * 0.05);
    low.rotation.x = -0.5 + Math.sin(time * 0.9) * 0.07;
    const b = time % 4.3;
    eyes.scale.y = b > 4.1 ? 0.12 : 1;
    const turn = time * 0.7;
    spin[0].rotation.z = turn;
    spin[1].rotation.z = mesh2(turn);
  };
  pose();
  g.scale.setScalar(height / 28.4);
  root.userData.tick = { update(dt) { if (reducedMotion()) return; time += Math.min(dt, 0.1); pose(); } };
  return root;
}
