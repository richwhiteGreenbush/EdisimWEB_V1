import * as THREE from 'three';
import { mesh, standard, group, seededRandom, relief } from '../../PropKit.js';
import { mergeParts, gearWheel, extrudeOutline } from '../LoftKit.js';
import { lathe, tube, sstep } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { TOY, rbox, turned, rod, plate, Kit, screen, fitText, cutGear, FONT } from './shared.js';

const GIZMO = [TOY.coral, TOY.amber, TOY.lime, TOY.sky, TOY.violet, TOY.yellow, TOY.cyan];

const wheel = (K, r, w, at, rot, tyre = TOY.rubber, hub = TOY.yellow) => {
  K.add('matte', lathe([[r * 0.62, -w / 2], [r * 0.94, -w / 2], [r, -w * 0.32], [r, w * 0.32], [r * 0.94, w / 2], [r * 0.62, w / 2], [r * 0.62, -w / 2]], 30), tyre, at, rot);
  K.add('plastic', lathe([[0, -w * 0.4], [r * 0.64, -w * 0.4], [r * 0.64, w * 0.4], [r * 0.3, w * 0.52], [0, w * 0.52]], 26), hub, at, rot);
};

// ---------------------------------------------------------------------------------------------
// A robot arm that takes parts off a belt and packs them, for ever
// ---------------------------------------------------------------------------------------------

// The belt stops while the arm is at it. Every part on the belt keeps its own slot; the one in the gripper
// rides with the gripper from the moment it closes to the moment it opens over the crate.
export function robotWorkcell({ accent = TOY.amber } = {}) {
  const g = group();
  const K = new Kit();
  const BELT_Y = 3.1, BELT_Z = 3.4, X0 = -8.5, X1 = 8.5, SLOT = 3.4, PICK = 0;
  const L1 = 5.0, L2 = 4.6, SHOULDER = 4.2;

  // The conveyor: legs, side rails, end rollers, a housing at each end that parts come out of and go into.
  for (const x of [X0 + 1, -3.2, 3.2, X1 - 1]) for (const s of [-1, 1]) {
    K.add('metal', rod([x, 0.1, BELT_Z + s * 1.25], [x, BELT_Y - 0.4, BELT_Z + s * 1.25], 0.16), TOY.dark);
    K.add('metal', lathe([[0, 0], [0.36, 0], [0.36, 0.1], [0, 0.16]], 16), TOY.dark, [x, 0, BELT_Z + s * 1.25]);
  }
  for (const s of [-1, 1]) {
    K.add('plastic', rbox(X1 - X0, 0.62, 0.3, 0.12, 2), accent, [0, BELT_Y - 0.2, BELT_Z + s * 1.42]);
    for (let x = X0 + 0.8; x < X1; x += 1.7) K.add('metal', turned([[0, 0], [0.13, 0], [0.13, 0.06], [0, 0.08]], 12), TOY.white, [x, BELT_Y - 0.2, BELT_Z + s * 1.57], s < 0 ? [0, Math.PI, 0] : null);
  }
  K.add('matte', rbox(X1 - X0 - 0.4, 0.42, 2.5, 0.2, 2), TOY.rubber, [0, BELT_Y - 0.22, BELT_Z]);
  for (const s of [-1, 1]) {
    K.add('plastic', rbox(2.6, 3.0, 3.6, 0.5, 3), TOY.white, [s * (X1 - 0.5), BELT_Y + 0.9, BELT_Z]);
    K.add('matte', rbox(0.2, 1.9, 2.4, 0.09, 2), 0x10181f, [s * (X1 - 1.75), BELT_Y + 0.95, BELT_Z]);
    K.add('plastic', rbox(2.7, 0.4, 3.7, 0.19, 2), accent, [s * (X1 - 0.5), BELT_Y + 2.1, BELT_Z]);
    K.add('glow', new THREE.SphereGeometry(0.26, 16, 10), s < 0 ? 0x58e07a : 0xffb340, [s * (X1 - 0.5), BELT_Y + 2.55, BELT_Z]);
  }
  // The arm's own base, and the crate it fills.
  K.add('metal', lathe([[0, 0], [2.3, 0], [2.35, 0.3], [1.9, 0.6], [1.6, 1.0], [1.5, 2.2], [0, 2.2]], 40), TOY.dark, [0, 0, -2.6]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; K.add('metal', lathe([[0, 0], [0.16, 0], [0.16, 0.14], [0, 0.16]], 8), TOY.steel, [Math.cos(a) * 2.02, 0.45, -2.6 + Math.sin(a) * 2.02]); }
  const CRATE = [6.2, 0, -3.4];
  K.add('plastic', rbox(4.4, 0.35, 3.8, 0.12, 2), TOY.sky, [CRATE[0], 0.35, CRATE[2]]);
  for (const [w, d, x, z] of [[4.4, 0.3, 0, 1.75], [4.4, 0.3, 0, -1.75], [0.3, 3.8, 2.05, 0], [0.3, 3.8, -2.05, 0]]) K.add('plastic', rbox(w, 2.4, d, 0.12, 2), TOY.sky, [CRATE[0] + x, 1.4, CRATE[2] + z]);
  for (const x of [-2.05, 2.05]) for (const z of [-1.75, 1.75]) K.add('plastic', rbox(0.6, 2.7, 0.6, 0.2, 2), TOY.white, [CRATE[0] + x, 1.4, CRATE[2] + z]);
  // What is in it already.
  K.add('plastic', gearWheel(0.85, 10, 0.4, { toothDepth: 0.24 }), TOY.coral, [CRATE[0] - 0.9, 2.0, CRATE[2] + 0.5], [1.1, 0.3, 0]);
  K.add('plastic', rbox(1.2, 1.2, 1.2, 0.2, 2), TOY.lime, [CRATE[0] + 0.8, 1.7, CRATE[2] + 0.6], [0.4, 0.5, 0.2]);
  wheel(K, 0.8, 0.5, [CRATE[0] + 0.3, 1.9, CRATE[2] - 0.8], [0.5, 0, 0.4]);
  K.into(g);

  // Moving belt: cleats that slide by one spacing and begin again, which looks like a belt that never ends.
  const belt = new THREE.Group();
  const C = new Kit();
  const CLEAT = 0.85;
  for (let x = X0 + 1.2; x < X1 - 1.2; x += CLEAT) C.add('matte', rbox(0.14, 0.1, 2.36, 0.04, 1), 0x4a5663, [x, BELT_Y + 0.02, BELT_Z]);
  C.into(belt, { shadows: false });
  g.add(belt);

  // Four kinds of part, each its own small mesh so that the arm can carry one.
  const makers = [
    (P) => P.add('plastic', gearWheel(0.8, 10, 0.45, { toothDepth: 0.24, hub: 0.26 }).rotateX(Math.PI / 2), TOY.coral, [0, 0.4, 0]),
    (P) => P.add('plastic', rbox(1.15, 1.15, 1.15, 0.2, 3), TOY.sky, [0, 0.58, 0]),
    (P) => wheel(P, 0.72, 0.62, [0, 0.36, 0], null, TOY.rubber, TOY.lime),
    (P) => P.add('plastic', new THREE.SphereGeometry(0.62, 26, 18), TOY.violet, [0, 0.62, 0]),
  ];
  const HALF = [0.78, 0.56, 0.72, 0.6]; // half the width of each, which is where the jaws have to close
  const COUNT = 6;
  const parts = [];
  for (let i = 0; i < COUNT; i++) {
    const P = new Kit(), q = new THREE.Group();
    makers[i % 4](P);
    P.into(q);
    g.add(q);
    parts.push(q);
  }

  // --- The arm ---------------------------------------------------------------
  const turret = new THREE.Group();
  turret.position.set(0, 2.2, -2.6);
  const T = new Kit();
  T.add('plastic', lathe([[0, 0], [1.55, 0], [1.7, 0.2], [1.6, 0.9], [1.1, 1.2], [0, 1.2]], 40), accent);
  for (const s of [-1, 1]) T.add('plastic', rbox(0.6, 2.6, 1.9, 0.28, 3), accent, [s * 0.98, SHOULDER - 2.2 - 0.6, 0]);
  T.into(turret);
  const upper = new THREE.Group();
  upper.position.y = SHOULDER - 2.2;
  const U = new Kit();
  const joint = (Q, y, r, w) => Q.add('metal', lathe([[0, -w / 2], [r, -w / 2], [r * 1.06, -w * 0.35], [r * 1.06, w * 0.35], [r, w / 2], [0, w / 2]], 30).rotateZ(Math.PI / 2), TOY.dark, [0, y, 0]);
  joint(U, 0, 0.86, 1.5);
  U.add('plastic', tube([[0, 0.3, 0], [0, L1 * 0.5, 0], [0, L1 - 0.3, 0]], [0.72, 0.6, 0.55], { sides: 20, steps: 14, round: 3, section: () => [1.15, 0.9] }), accent);
  U.add('metal', tube([[0.55, 0.6, -0.7], [0.62, L1 * 0.5, -0.95], [0.5, L1 - 0.4, -0.75]], 0.13, { sides: 8, steps: 16 }), TOY.ink);
  joint(U, L1, 0.72, 1.9);
  U.into(upper);
  turret.add(upper);
  const fore = new THREE.Group();
  fore.position.y = L1;
  const F = new Kit();
  F.add('plastic', tube([[0, 0.2, 0], [0, L2 * 0.5, 0], [0, L2 - 0.2, 0]], [0.56, 0.46, 0.38], { sides: 20, steps: 14, round: 3 }), TOY.white);
  F.add('plastic', lathe([[0, 0], [0.52, 0], [0.54, 0.1], [0.5, 0.42], [0, 0.42]], 26), accent, [0, L2 * 0.62, 0]);
  joint(F, L2, 0.44, 1.05);
  F.into(fore);
  upper.add(fore);
  const wrist = new THREE.Group();
  wrist.position.y = L2;
  const W = new Kit();
  // Authored pointing down, because that is how the gripper is always held.
  W.add('metal', lathe([[0, -1.05], [0.42, -1.05], [0.46, -0.9], [0.4, -0.3], [0, -0.2]], 26), TOY.steel);
  W.add('plastic', rbox(2.7, 0.42, 0.8, 0.18, 2), TOY.ink, [0, -1.2, 0]);
  W.add('glow', new THREE.TorusGeometry(0.44, 0.06, 8, 26).rotateX(Math.PI / 2), 0x7df3ff, [0, -0.72, 0]);
  W.into(wrist);
  const jaws = [-1, 1].map((s) => {
    const J = new THREE.Group(), j = new Kit();
    j.add('metal', rbox(0.24, 1.3, 0.62, 0.1, 2), TOY.steel, [0, -1.95, 0]);
    j.add('matte', rbox(0.16, 0.6, 0.66, 0.07, 2), TOY.coral, [-s * 0.16, -2.25, 0]);
    j.into(J);
    wrist.add(J);
    return { J, s };
  });
  fore.add(wrist);
  g.add(turret);

  // Where the wrist joint has to be, in the arm's own plane: feet out from the turret and feet up.
  const REACH_BELT = BELT_Z + 2.6, REACH_CRATE = Math.hypot(CRATE[0], CRATE[2] + 2.6), TO_CRATE = Math.atan2(CRATE[0], CRATE[2] + 2.6);
  const CYCLE = 7.2;
  const solve = (out, up) => {
    const y = up - SHOULDER, d = Math.min(L1 + L2 - 0.02, Math.hypot(out, y));
    const a = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), b = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
    const lift = Math.PI / 2 - Math.atan2(y, out) - a;
    upper.rotation.x = lift;
    fore.rotation.x = Math.PI - b;
    // Whatever the arm is doing, the gripper hangs straight down.
    wrist.rotation.x = -(lift + Math.PI - b);
  };
  const HIGH = BELT_Y + 5.2, LOW = BELT_Y + 2.45, DROP = 5.0;
  const write = (time) => {
    const n = Math.floor(time / CYCLE), t = time - n * CYCLE;
    const swing = sstep(t, 2.3, 3.7) - sstep(t, 5.4, 6.8);
    turret.rotation.y = swing * TO_CRATE;
    const down = sstep(t, 0, 0.9) - sstep(t, 1.4, 2.3), drop = sstep(t, 3.7, 4.4) - sstep(t, 4.8, 5.4);
    const reach = REACH_BELT + (REACH_CRATE - REACH_BELT) * swing;
    const up = HIGH + (LOW - HIGH) * down + (DROP - HIGH) * drop;
    solve(reach, up);
    const grip = sstep(t, 0.95, 1.3) - sstep(t, 4.45, 4.75);
    for (const { J, s } of jaws) J.position.x = s * (1.22 + (HALF[(n % COUNT) % 4] + 0.23 - 1.22) * grip);
    const held = t > 1.3 && t < 4.6;
    const run = n + sstep(t, 2.4, 4.6);
    belt.position.x = (run * SLOT) % CLEAT;
    for (let i = 0; i < COUNT; i++) {
      const p = parts[i];
      // Slot k stands k places before the pick. A part's slot steps down by one each cycle.
      const k = (((i - n) % COUNT) + COUNT) % COUNT;
      if (k === 0 && t > 1.3) {
        if (held) {
          const a = turret.rotation.y;
          p.position.set(Math.sin(a) * reach, up - 2.45, -2.6 + Math.cos(a) * reach);
          p.rotation.y = a;
          p.scale.setScalar(1);
        } else {
          const f = Math.min(1, (t - 4.6) / 0.35);
          p.position.set(CRATE[0], DROP - 2.45 - f * f * 1.1, CRATE[2]);
          p.scale.setScalar(Math.max(0.001, 1 - sstep(t, 5.2, 6.6)));
        }
      } else {
        const x = PICK - (k - (run - n)) * SLOT;
        p.position.set(x, BELT_Y, BELT_Z);
        p.rotation.y = 0;
        p.scale.setScalar(x < X0 + 1.2 ? 0.001 : 1);
      }
    }
  };
  write(0);
  let time = 0;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += Math.min(dt, 0.1); write(time); } };
  return g;
}

// ---------------------------------------------------------------------------------------------
// Gears that really mesh
// ---------------------------------------------------------------------------------------------

// One tooth size for every wheel, so the distance between two centres is fixed by their tooth counts, and
// each wheel's turn is worked out from the one that drives it: speed from the ratio, start from the angle
// between them, so that a tooth always meets a gap.
export const GEAR_WALL = [
  { teeth: 12, from: null, color: TOY.coral },
  { teeth: 24, from: 0, at: 16, color: TOY.sky },
  { teeth: 12, from: 1, at: 104, color: TOY.yellow },
  { teeth: 36, from: 1, at: 11, color: TOY.lime },
  { teeth: 18, from: 3, at: -6, color: TOY.violet },
];
export function gearWall({ module: M = 0.26, speed = 0.9 } = {}) {
  const g = group();
  const K = new Kit();
  const W = 23, H = 15.4, Y = 9.4;
  K.add('plastic', rbox(W + 1, H + 1, 0.7, 0.32, 3), TOY.violet, [0, Y, -0.7]);
  K.add('plastic', rbox(W, H, 0.5, 0.24, 3), 0xe6ecf0, [0, Y, -0.48]);
  for (const s of [-1, 1]) {
    K.add('metal', rod([s * (W / 2 - 1.6), 0.2, -0.9], [s * (W / 2 - 1.6), Y, -0.9], 0.34), TOY.steel);
    K.add('plastic', rbox(3.0, 0.5, 4.2, 0.2, 3), TOY.ink, [s * (W / 2 - 1.6), 0.25, -0.7]);
  }
  for (let j = 0; j < 12; j++) for (let i = 0; i < 20; i++) K.add('matte', new THREE.CircleGeometry(0.13, 8), 0xb3bec8, [(i - 9.5) * 1.1, Y + (j - 4.6) * 1.1, -0.225]);
  const placed = [];
  const rigs = [];
  GEAR_WALL.forEach((w, i) => {
    const r = (w.teeth * M) / 2;
    let x = -8.6, y = Y - 1.7, a = 0;
    if (w.from != null) {
      const p = placed[w.from];
      a = THREE.MathUtils.degToRad(w.at);
      x = p.x + Math.cos(a) * (p.r + r); y = p.y + Math.sin(a) * (p.r + r);
    }
    placed.push({ x, y, r, a });
    const rig = new THREE.Group();
    const G = new Kit();
    G.add('plastic', cutGear(w.teeth, M, 0.62), w.color);
    G.add('plastic', turned([[0, 0], [r * 0.72, 0], [r * 0.7, 0.1], [r * 0.5, 0.12], [0, 0.12]], 40), TOY.white, [0, 0, 0.31]);
    const holes = w.teeth >= 24 ? 6 : 4;
    for (let k = 0; k < holes; k++) { const q = (k / holes) * Math.PI * 2; G.add('matte', new THREE.CircleGeometry(r * 0.13, 20), k ? w.color : TOY.ink, [Math.cos(q) * r * 0.5, Math.sin(q) * r * 0.5, 0.445]); }
    G.add('metal', turned([[0, 0], [0.34, 0], [0.34, 0.22], [0.2, 0.36], [0, 0.36]], 22), TOY.steel, [0, 0, 0.4]);
    G.into(rig);
    rig.position.set(x, y, 0.2);
    g.add(rig);
    rigs.push(rig);
  });
  // The crank that drives the first one, and a dial of its tooth count beside every wheel.
  K.into(g);
  const crank = new Kit();
  crank.add('metal', rod([0, 0, 0.9], [1.25, 0, 0.9], 0.13), TOY.steel);
  crank.add('metal', rod([0, 0, 0.5], [0, 0, 0.95], 0.17), TOY.steel);
  crank.add('plastic', turned([[0, 0], [0.24, 0], [0.3, 0.3], [0.22, 0.95], [0, 1.0]], 20), TOY.coral, [1.25, 0, 0.9]);
  crank.into(rigs[0]);
  const label = screen(W - 1.2, 1.35, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#22303f'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const n = GEAR_WALL.length;
    GEAR_WALL.forEach((q, i) => {
      const x = ((i + 0.5) / n) * w;
      ctx.fillStyle = `#${new THREE.Color(q.color).getHexString()}`; ctx.beginPath(); ctx.arc(x - h * 1.25, h / 2, h * 0.27, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = `600 ${h * 0.4}px ${FONT}`; ctx.fillText(`${q.teeth} teeth`, x + h * 0.35, h * 0.54);
    });
  });
  label.position.set(0, Y - H / 2 + 0.95, -0.19);
  g.add(label);

  const angles = new Array(rigs.length).fill(0);
  const write = (time) => {
    GEAR_WALL.forEach((w, i) => {
      if (w.from == null) angles[i] = -time * speed;
      else {
        const p = GEAR_WALL[w.from], a = placed[i].a;
        angles[i] = -(angles[w.from] - a) * (p.teeth / w.teeth) + a + Math.PI + Math.PI / w.teeth;
      }
      rigs[i].rotation.z = angles[i];
    });
  };
  write(0);
  let time = 0;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += Math.min(dt, 0.1); write(time); } };
  return g;
}

// ---------------------------------------------------------------------------------------------
// The workshop: an open-fronted hall with a tool wall, shelves of parts and a sign
// ---------------------------------------------------------------------------------------------
export function robotWorkshop({ width = 58, depth = 22, height = 18, sign = 'ROBOT WORKSHOP' } = {}) {
  const g = group();
  const K = new Kit();
  const w = width / 2, d = depth / 2;
  K.add('matte', rbox(width + 1.5, 0.3, depth + 1.5, 0.14, 2), 0x4a5a6b, [0, 0.06, 0]);
  K.add('matte', rbox(width - 3, 0.06, depth - 3, 0.02, 1), 0x66788a, [0, 0.21, 0]);
  // Back wall in two colours, then the steel portal frames that carry the roof.
  K.add('matte', rbox(width, height - 1.4, 0.5, 0.1, 1), 0xf0f3f5, [0, (height - 1.4) / 2, -d + 0.25]);
  K.add('matte', rbox(width - 0.2, 3.2, 0.62, 0.1, 1), TOY.cyan, [0, 1.75, -d + 0.27]);
  const frames = 5;
  for (let i = 0; i < frames; i++) {
    const x = -w + 0.8 + (i / (frames - 1)) * (width - 1.6), edge = i === 0 || i === frames - 1;
    K.add('metal', rbox(0.7, height, 0.7, 0.14, 2), TOY.coral, [x, height / 2, -d + 0.8]);
    if (edge) K.add('metal', rbox(0.7, height - 2.2, 0.7, 0.14, 2), TOY.coral, [x, (height - 2.2) / 2, d - 0.6]);
    K.add('metal', tube([[x, height - 0.7, -d + 0.8], [x, height + 1.0, -d * 0.25], [x, height - 2.5, d - 0.5]], 0.34, { sides: 8, steps: 20 }), TOY.coral);
    K.add('metal', rod([x, height - 3.2, -d + 0.8], [x, height - 0.1, -d + 4.4], 0.2), TOY.coral);
  }
  // A curved roof, thick enough to have an edge.
  const roof = [];
  for (let i = 0; i <= 22; i++) { const t = i / 22, z = -d - 0.6 + t * (depth + 1.8); roof.push([z, height + 0.25 + 2.3 * Math.sin(Math.min(1, t * 1.02) * Math.PI * 0.62) - t * t * 3.1]); }
  const skin = extrudeOutline([...roof.map(([z, y]) => [z, y]), ...[...roof].reverse().map(([z, y]) => [z, y + 0.35])], width + 1.4);
  skin.rotateY(Math.PI / 2); skin.scale(1, 1, -1);
  const idx = skin.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  skin.computeVertexNormals();
  K.add('metal', skin, 0xdfe6ec);
  // Strip lights under it.
  for (const x of [-w * 0.6, 0, w * 0.6]) K.add('glow', rbox(9, 0.22, 0.6, 0.1, 2), 0xfff7dd, [x, height - 0.9, 1]);

  // The tool wall: outlines painted where each tool hangs, and the tools on their hooks.
  const TW = 22, TY = 8.8, TX = -w * 0.42, TZ = -d + 0.62;
  K.add('matte', rbox(TW, 8.2, 0.24, 0.1, 2), 0x31465f, [TX, TY, TZ]);
  const spanner = (l) => [[-0.2, -l], [0.2, -l], [0.26, l * 0.55], [0.75, l * 0.72], [0.8, l], [0.34, l * 1.08], [0.3, l * 0.84], [-0.3, l * 0.84], [-0.34, l * 1.08], [-0.8, l], [-0.75, l * 0.72], [-0.26, l * 0.55]];
  [2.4, 2.1, 1.8, 1.5, 1.25].forEach((l, i) => {
    const x = TX - TW / 2 + 1.5 + i * 1.75, y = TY + 1.7;
    K.add('metal', extrudeOutline(spanner(l * 0.72), 0.2), TOY.steel, [x, y, TZ + 0.34]);
    K.add('plastic', rbox(0.5, l * 0.7, 0.28, 0.1, 2), GIZMO[i], [x, y - l * 0.5, TZ + 0.36]);
  });
  for (let i = 0; i < 6; i++) {
    const x = TX - TW / 2 + 1.4 + i * 1.35, y = TY - 2.0;
    K.add('plastic', lathe([[0, 0], [0.3, 0.04], [0.36, 0.35], [0.28, 0.9], [0.34, 1.35], [0.16, 1.5], [0, 1.5]], 18), GIZMO[(i + 2) % 7], [x, y - 1.5, TZ + 0.5]);
    K.add('metal', lathe([[0, 0], [0.09, 0], [0.09, 1.6], [0.05, 1.75], [0, 1.75]], 10), TOY.steel, [x, y - 0.05, TZ + 0.5]);
  }
  // A hammer, a saw, and two coils of cable.
  const HX = TX + 1.2;
  K.add('plastic', rod([HX, TY - 1.6, TZ + 0.5], [HX, TY + 2.2, TZ + 0.5], 0.21), TOY.amber);
  K.add('metal', turned([[0, -0.9], [0.4, -0.85], [0.42, -0.35], [0.28, -0.2], [0.28, 0.4], [0.1, 1.0], [0, 1.0]], 20).rotateY(Math.PI / 2), TOY.steel, [HX, TY + 2.4, TZ + 0.5]);
  K.add('metal', extrudeOutline([[0, 0], [4.6, 0.35], [4.6, 0.9], [0, 1.7]], 0.09), TOY.steel, [HX + 2.0, TY + 1.4, TZ + 0.4]);
  K.add('plastic', plate(1.5, 1.7, 0.36, 0.5), TOY.coral, [HX + 1.6, TY + 2.2, TZ + 0.42]);
  for (const [i, c] of [TOY.sky, TOY.yellow, TOY.lime].entries()) for (let k = 0; k < 3; k++) K.add('plastic', new THREE.TorusGeometry(0.92 - k * 0.07, 0.13, 8, 34), c, [HX + 1.6 + i * 2.35, TY - 1.8 + k * 0.05, TZ + 0.42 + k * 0.17]);

  // Shelves of bins.
  const SX = w * 0.42, SW = 21;
  for (const x of [-SW / 2, 0, SW / 2]) K.add('metal', rbox(0.34, 12.4, 2.6, 0.08, 1), TOY.ink, [SX + x, 6.4, -d + 2.0]);
  for (let j = 0; j < 4; j++) {
    const y = 1.2 + j * 3.0;
    K.add('metal', rbox(SW + 0.4, 0.26, 2.7, 0.08, 1), TOY.ink, [SX, y, -d + 2.0]);
    for (let i = 0; i < 8; i++) {
      const x = SX - SW / 2 + 1.45 + i * 2.58, c = GIZMO[(i + j * 3) % 7];
      const bin = extrudeOutline([[-1.05, 0], [1.05, 0], [1.05, 1.0], [0.75, 1.0], [-1.05, 1.75]], 2.1).rotateY(-Math.PI / 2);
      K.add('plastic', bin, c, [x, y + 0.15, -d + 2.05]);
      if ((i + j) % 2) K.add('plastic', new THREE.SphereGeometry(0.46, 14, 10), GIZMO[(i + j + 4) % 7], [x - 0.35, y + 1.4, -d + 2.35]);
      else K.add('metal', gearWheel(0.58, 9, 0.24, { toothDepth: 0.17 }).rotateX(-0.9), TOY.brass, [x + 0.1, y + 1.45, -d + 2.4]);
      K.add('matte', plate(1.1, 0.5, 0.05, 0.1), TOY.white, [x, y + 0.65, -d + 3.13]);
    }
  }
  K.into(g);

  const board = screen(26, 3.7, 1024, (ctx, W, H) => {
    ctx.fillStyle = '#22303f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffcf3a'; ctx.fillRect(0, 0, W, H * 0.07); ctx.fillRect(0, H * 0.93, W, H * 0.07);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitText(ctx, sign, W * 0.88, H * 0.66); ctx.fillText(sign, W / 2, H * 0.54);
  });
  const S = new Kit();
  S.add('plastic', rbox(27, 4.6, 0.8, 0.4, 3), TOY.coral, [0, height + 0.4, d + 1.9]);
  for (const x of [-9, 9]) S.add('metal', rod([x, height - 2.4, d - 0.6], [x, height - 0.6, d + 1.8], 0.24), TOY.steel);
  S.into(g);
  board.position.set(0, height + 0.4, d + 2.32);
  g.add(board);
  return g;
}

// ---------------------------------------------------------------------------------------------
// Rebuilt in place: the same keys, options and sizes as the first ones
// ---------------------------------------------------------------------------------------------

// The back shield, the accent stripe and the lamps are one tower now; they used to hang in the air.
export function chargeDock({ accent = 0x3d8bf2, height = 5.4 } = {}) {
  const g = group();
  const K = new Kit();
  const h = height;
  K.add('plastic', rbox(6.0, 0.5, 6.4, 0.24, 3), TOY.ink, [0, 0.26, 1.3]);
  K.add('plastic', rbox(5.2, 0.24, 4.6, 0.1, 2), 0xe9eef2, [0, 0.58, 1.2]);
  // A ramp a robot could really drive up, with chevrons.
  K.add('plastic', extrudeOutline([[0, 0], [1.6, 0], [0, 0.66]], 5.2).rotateY(-Math.PI / 2), 0xaab6c1, [0, 0.02, 3.5]);
  for (const z of [0.6, 1.7, 2.8]) for (const s of [-1, 1]) K.add('plastic', plate(1.5, 0.34, 0.05, 0.12).rotateX(-Math.PI / 2).rotateY(s * 0.6), accent, [s * 0.55, 0.715, z]);
  // The tower: a rounded block with a hood that leans over the bay.
  K.add('plastic', rbox(5.0, h - 0.4, 1.7, 0.6, 4), 0xe9eef2, [0, h / 2 + 0.2, -1.05]);
  K.add('plastic', rbox(5.2, 0.9, 3.2, 0.42, 4), accent, [0, h - 0.15, -0.35]);
  K.add('plastic', rbox(3.7, h * 0.52, 0.34, 0.16, 3), TOY.ink, [0, h * 0.56, -0.18]);
  K.add('glow', rbox(3.0, 0.26, 0.22, 0.1, 2), 0xd9fbff, [0, h - 0.62, 0.55]);
  // A battery that fills up, and the two sprung contacts the robot backs on to.
  K.add('plastic', rbox(2.3, 1.15, 0.2, 0.2, 3), 0xe9eef2, [-0.2, h * 0.66, 0.02]);
  K.add('plastic', rbox(0.24, 0.55, 0.2, 0.08, 2), 0xe9eef2, [1.08, h * 0.66, 0.02]);
  for (let i = 0; i < 4; i++) K.add('glow', rbox(0.38, 0.78, 0.12, 0.08, 2), i < 3 ? 0x58e07a : 0x2f5a42, [-1.02 + i * 0.52, h * 0.66, 0.12]);
  for (const s of [-1, 1]) {
    K.add('metal', turned([[0, 0], [0.42, 0], [0.46, 0.1], [0.3, 0.5], [0, 0.56]], 24), TOY.brass, [s * 0.95, h * 0.36, -0.05]);
    K.add('glow', new THREE.SphereGeometry(0.16, 14, 10), accent, [s * 1.9, h * 0.36, -0.1]);
  }
  // Its cable, coiled on the side.
  for (let k = 0; k < 3; k++) K.add('matte', new THREE.TorusGeometry(0.72 - k * 0.05, 0.1, 8, 28).rotateY(Math.PI / 2), TOY.rubber, [2.6 + k * 0.16, h * 0.55, -1.05]);
  K.add('metal', rod([2.4, h * 0.55 + 0.6, -1.05], [3.05, h * 0.55 + 0.6, -1.05], 0.1), TOY.steel);
  K.add('matte', tube([[2.75, h * 0.55 - 0.7, -1.05], [2.9, 1.4, -0.6], [2.78, 0.86, 0.3], [2.3, 0.8, 1.0], [1.7, 0.8, 1.2]], 0.1, { sides: 8, steps: 20 }), TOY.rubber);
  return K.into(g);
}

// A crate of parts you can look down into: planked, strapped at the corners and really full.
export function partsCrate({ seed = 21, size = 3.6, open = true } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const K = new Kit();
  const s = size, h = s * 0.74, wall = s * 0.05;
  const planks = [], ply = [0xd9a868, 0xcf9a58, 0xe0b378];
  const slats = 4, sh = h / slats;
  for (let i = 0; i < slats; i++) for (let q = 0; q < 4; q++) {
    planks.push({ geometry: rbox(s * 0.99, sh * 0.93, wall, 0.03, 1), color: ply[Math.floor(rng() * 3)], position: [Math.sin((q * Math.PI) / 2) * (s / 2 - wall / 2), sh * (i + 0.5) + 0.06, Math.cos((q * Math.PI) / 2) * (s / 2 - wall / 2)], rotation: [0, (q * Math.PI) / 2, 0] });
  }
  planks.push({ geometry: rbox(s * 0.94, 0.14, s * 0.94, 0.04, 1), color: 0xb98a4e, position: [0, 0.12, 0] });
  g.add(mesh(mergeParts(planks), standard({ vertexColors: true, roughness: 0.75, ...relief('wood', { seed, repeat: 2, strength: 0.25 }) })));
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    K.add('metal', rbox(s * 0.13, h + 0.1, s * 0.13, 0.05, 2), TOY.sky, [x * (s / 2 - s * 0.045), h / 2 + 0.05, z * (s / 2 - s * 0.045)]);
    for (const y of [0.18, 0.82]) K.add('metal', new THREE.SphereGeometry(0.05, 8, 6), TOY.white, [x * (s / 2 - s * 0.045), h * y, z * (s / 2 + s * 0.02)]);
  }
  const loads = 11;
  for (let i = 0; i < (open ? loads : 0); i++) {
    const a = i * 2.4, r = Math.sqrt(i / loads) * s * 0.33, c = GIZMO[i % 7];
    const at = [Math.cos(a) * r, h * (1.12 - 0.17 * (r / (s * 0.33))) + rng() * s * 0.06, Math.sin(a) * r];
    const rot = [rng() * 1.2 - 0.6, rng() * 3, rng() * 1.2 - 0.6], k = s / 3.6;
    if (i % 4 === 0) K.add('plastic', gearWheel(0.62 * k, 11, 0.24 * k, { toothDepth: 0.17 * k, hub: 0.2 * k }), c, at, [rot[0] + 1.2, rot[1], rot[2]]);
    else if (i % 4 === 1) wheel(K, 0.5 * k, 0.34 * k, at, rot, TOY.rubber, c);
    else if (i % 4 === 2) K.add('plastic', rbox(0.8 * k, 0.6 * k, 0.6 * k, 0.12 * k, 2), c, at, rot);
    else K.add('metal', tube([[-0.7 * k, 0, 0], [0.7 * k, 0, 0]], 0.14 * k, { sides: 10, steps: 1, straight: true, round: 2 }), TOY.steel, at, rot);
  }
  // A dark fill under the parts, so there is no looking through them to the floor.
  if (open) K.add('matte', rbox(s * 0.88, h * 0.82, s * 0.88, 0.1, 1), 0x3a2c1c, [0, h * 0.48, 0]);
  else K.add('plastic', rbox(s * 1.03, s * 0.07, s * 1.03, 0.08, 2), TOY.sky, [0, h + s * 0.04, 0]);
  return K.into(g);
}

// The bench, with a robot half built on it.
export function toolBench({ seed = 61, length = 8, depth = 3.2, height = 3.4 } = {}) {
  const g = group();
  const K = new Kit();
  const l = length / 2, d = depth / 2, top = height;
  g.add(mesh(rbox(length + 0.4, 0.32, depth + 0.2, 0.1, 2), standard({ color: 0xd8a767, roughness: 0.6, ...relief('wood', { seed, repeat: 3, strength: 0.25 }) }), 0, top - 0.16, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    K.add('metal', rbox(0.34, top - 0.3, 0.34, 0.08, 2), TOY.ink, [x * (l - 0.3), (top - 0.3) / 2, z * (d - 0.3)]);
    K.add('matte', lathe([[0, 0], [0.26, 0], [0.26, 0.1], [0, 0.12]], 14), TOY.rubber, [x * (l - 0.3), 0, z * (d - 0.3)]);
  }
  K.add('metal', rbox(length - 0.7, 0.16, depth - 0.7, 0.06, 1), 0x9fb0bf, [0, 0.95, 0]);
  // A drawer unit at one end, and two bins on the shelf.
  K.add('plastic', rbox(2.1, top - 1.4, depth - 0.7, 0.12, 2), TOY.coral, [l - 1.5, 1.05 + (top - 1.4) / 2, 0]);
  for (let i = 0; i < 3; i++) {
    const y = 1.3 + i * (top - 1.5) / 3 + 0.12;
    K.add('plastic', rbox(1.85, (top - 1.7) / 3, 0.12, 0.05, 2), 0xff7a66, [l - 1.5, y, d - 0.32]);
    K.add('metal', rbox(0.8, 0.09, 0.12, 0.04, 1), TOY.white, [l - 1.5, y + 0.1, d - 0.22]);
  }
  K.add('plastic', rbox(1.5, 0.95, 1.7, 0.16, 3), TOY.lime, [-l + 1.5, 1.52, 0]);
  K.add('plastic', rbox(1.5, 0.95, 1.7, 0.16, 3), TOY.violet, [-l + 3.3, 1.52, 0]);
  // The back board and its tools.
  const by = top + 1.75;
  K.add('matte', rbox(length, 3.3, 0.2, 0.08, 2), 0x31465f, [0, by, -d + 0.02]);
  for (const s of [-1, 1]) K.add('metal', rbox(0.26, 3.6, 0.26, 0.06, 1), TOY.steel, [s * (l + 0.02), top + 1.65, -d + 0.02]);
  for (let i = 0; i < 5; i++) {
    const x = -l + 0.75 + i * 0.72;
    K.add('plastic', lathe([[0, 0], [0.17, 0.03], [0.2, 0.25], [0.15, 0.55], [0.19, 0.85], [0, 0.92]], 14), GIZMO[i], [x, by - 0.75, -d + 0.3]);
    K.add('metal', lathe([[0, 0], [0.05, 0], [0.05, 0.85 - i * 0.09], [0, 0.92 - i * 0.09]], 8), TOY.steel, [x, by + 0.1, -d + 0.3]);
  }
  for (const [i, r] of [0.62, 0.48, 0.36].entries()) K.add('metal', gearWheel(r, 12 - i * 2, 0.14, { toothDepth: r * 0.22 }), [TOY.brass, TOY.steel, TOY.coral][i], [0.55 + i * 1.12, by + 0.45, -d + 0.22]);
  K.add('metal', extrudeOutline([[-0.1, -0.8], [0.1, -0.8], [0.12, 0.4], [0.36, 0.56], [0.38, 0.8], [0.16, 0.86], [0.14, 0.68], [-0.14, 0.68], [-0.16, 0.86], [-0.38, 0.8], [-0.36, 0.56], [-0.12, 0.4]], 0.1), TOY.steel, [l - 0.75, by + 0.1, -d + 0.2]);
  // The robot on the bench: its shell is on, its lid is off, and its board is showing.
  const RX = -0.6;
  for (const s of [-1, 1]) wheel(K, 0.48, 0.3, [RX + s * 0.88, top + 0.48, 0.25], [0, 0, Math.PI / 2], TOY.rubber, TOY.yellow);
  K.add('plastic', rbox(1.45, 0.95, 1.5, 0.3, 4), TOY.cyan, [RX, top + 0.82, 0.2]);
  K.add('matte', rbox(1.05, 0.06, 1.05, 0.02, 1), 0x1f7a4a, [RX, top + 1.31, 0.2]);
  for (let i = 0; i < 6; i++) K.add('matte', rbox(0.24, 0.13, 0.17, 0.02, 1), i % 2 ? 0x15191e : TOY.brass, [RX - 0.32 + (i % 3) * 0.32, top + 1.39, -0.02 + Math.floor(i / 3) * 0.4]);
  for (const s of [-1, 1]) K.add('glow', new THREE.SphereGeometry(0.16, 16, 10), 0xd9fbff, [RX + s * 0.3, top + 0.95, 0.93]);
  K.add('matte', tube([[RX + 0.3, top + 1.4, 0], [RX + 0.9, top + 2.0, 0.1], [RX + 1.6, top + 0.9, 0.5], [RX + 2.1, top + 0.12, 0.6]], 0.05, { sides: 6, steps: 24 }), TOY.coral);
  // The meter it is wired to, a vice, and a lamp over the lot.
  K.add('plastic', rbox(1.1, 0.75, 0.7, 0.14, 3), TOY.yellow, [RX + 2.5, top + 0.38, 0.4]);
  K.add('glow', rbox(0.75, 0.34, 0.06, 0.02, 1), 0x9bf0b0, [RX + 2.5, top + 0.48, 0.74]);
  K.add('metal', rbox(0.75, 0.55, 0.9, 0.1, 2), TOY.steel, [-l + 0.8, top + 0.28, 0.9]);
  K.add('metal', rbox(0.75, 0.4, 0.24, 0.08, 2), TOY.steel, [-l + 0.8, top + 0.72, 1.18]);
  K.add('metal', rod([-l + 0.45, top + 0.35, 1.7], [-l + 1.15, top + 0.35, 1.7], 0.06), TOY.dark);
  K.add('metal', rod([-l + 0.8, top + 0.35, 1.2], [-l + 0.8, top + 0.35, 1.72], 0.09), TOY.dark);
  K.add('metal', tube([[-l + 1.8, top, -0.9], [-l + 1.6, top + 1.5, -0.8], [-l + 2.3, top + 2.4, -0.2], [-l + 2.9, top + 2.1, 0.3]], 0.07, { sides: 8, steps: 26 }), TOY.ink);
  K.add('metal', lathe([[0, 0], [0.5, 0], [0.42, 0.25], [0.15, 0.5], [0, 0.52]], 22).rotateX(-0.3), TOY.ink, [-l + 3.0, top + 1.72, 0.4]);
  K.add('glow', new THREE.SphereGeometry(0.24, 14, 10), 0xfff2c4, [-l + 3.0, top + 1.72, 0.42]);
  return K.into(g);
}

// ---------------------------------------------------------------------------------------------
// The Hall of Fame: plinths with a name on, under one arch
// ---------------------------------------------------------------------------------------------
export function famePlinth({ name = 'Helper', height = 2.4, radius = 3.4, accent = '#ffcf3a' } = {}) {
  const g = group();
  const K = new Kit();
  K.add('plastic', lathe([[0, 0], [radius + 0.5, 0], [radius + 0.6, 0.12], [radius + 0.5, 0.4], [0, 0.4]], 56), TOY.ink);
  K.add('plastic', lathe([[0, 0.3], [radius, 0.3], [radius - 0.1, height - 0.35], [radius + 0.12, height - 0.2], [radius + 0.12, height - 0.05], [radius, height], [0, height]], 56), 0xf0f3f6);
  K.add('glow', new THREE.TorusGeometry(radius + 0.14, 0.08, 8, 64).rotateX(Math.PI / 2), accent, [0, height - 0.13, 0]);
  K.add('plastic', lathe([[0, height], [radius - 0.5, height], [radius - 0.55, height + 0.05], [0, height + 0.05]], 48), accent);
  K.into(g);
  // The name lies round the plinth, so it can be read without standing dead in front of it.
  const arc = 1.5, r = radius + 0.02, ph = Math.min(1.05, height * 0.5);
  const strip = new THREE.CylinderGeometry(r, r, ph, 30, 1, true, -arc / 2, arc);
  const label = screen(arc * r, ph, 768, (ctx, w, h) => {
    ctx.fillStyle = '#22303f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitText(ctx, name, w * 0.88, h * 0.72); ctx.fillText(name, w / 2, h * 0.55);
  }, { geometry: strip });
  label.position.y = height * 0.5;
  g.add(label);
  return g;
}

export function fameArch({ span = 44, height = 19, text = 'ROBOT HALL OF FAME' } = {}) {
  const g = group();
  const K = new Kit();
  const w = span / 2;
  const arch = (r0, h0, color, z, r) => {
    const pts = [];
    for (let i = 0; i <= 30; i++) { const a = Math.PI * (1 - i / 30); pts.push([Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55) * r0, 0.4 + Math.pow(Math.sin(a), 0.72) * h0, z]); }
    K.add('plastic', tube(pts, r, { sides: 16, steps: 90, round: 3 }), color);
  };
  arch(w, height, TOY.yellow, 0, 0.95);
  arch(w - 1.9, height - 1.75, TOY.coral, 0, 0.72);
  arch(w - 3.4, height - 3.1, TOY.cyan, 0, 0.55);
  for (const s of [-1, 1]) K.add('plastic', rbox(7.4, 1.6, 4.2, 0.6, 4), TOY.ink, [s * (w - 1.6), 0.7, 0]);
  // Stars on the outer hoop.
  for (let i = 1; i < 12; i++) {
    const a = Math.PI * (1 - i / 12), x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55) * w, y = 0.4 + Math.pow(Math.sin(a), 0.72) * height;
    const star = []; for (let k = 0; k < 10; k++) { const q = Math.PI / 2 + (k / 10) * Math.PI * 2, r = k % 2 ? 0.34 : 0.78; star.push([Math.cos(q) * r, Math.sin(q) * r]); }
    if (Math.abs(x) > 14 || i % 6 === 0) K.add('glow', extrudeOutline(star, 0.2), 0xfff6cf, [x, y, 0.98]);
  }
  K.add('plastic', rbox(27, 4.4, 0.9, 0.44, 4), TOY.ink, [0, height - 1.0, 1.3]);
  K.into(g);
  const face = screen(25.8, 3.4, 1280, (ctx, W, H) => {
    ctx.fillStyle = '#22303f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffcf3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitText(ctx, text, W * 0.92, H * 0.7); ctx.fillText(text, W / 2, H * 0.55);
  });
  face.position.set(0, height - 1.0, 1.78);
  g.add(face);
  return g;
}
