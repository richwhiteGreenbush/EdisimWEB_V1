import * as THREE from 'three';
import { Sculpt, ellipsoidP, curveP, polygonize, boxP, sphereP } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import {
  Rig, rod, turned, bevelBox, atlasFace, clothTexture, canvasTexture, standard, mesh, smoothNoise3, sstep, lin, TAU, V,
  MOON_DUST, MARS_DUST,
} from './SpaceKit.js';

// A person in a spacesuit, about 6.3ft to the top of the helmet, facing +Z.
//
// `suit`: 'apollo' (the white moonwalking suit, with its big backpack and hoses) or 'mars' (a trimmer
// suit with coloured panels). `pose`: 'salute', 'wave', 'hop', 'stand', 'carry', 'kneel', 'drive'.
// The body is one sculpt; the arm that moves is a second one, turned about the shoulder. Everything that
// moves is inside an inner group, so a student's own program is free to move the whole person.

const J = { shoulder: [0.84, 4.72, 0], hip: [0.4, 3.1, 0] };

// Where the limbs go, as joints. Mirrored for the left unless a pose says otherwise.
const POSES = {
  stand: { armR: [[1.12, 3.78, 0.12], [1.06, 2.98, 0.52]], armL: [[1.12, 3.78, 0.12], [1.06, 2.98, 0.52]] },
  carry: { armR: [[1.02, 3.8, 0.18], [0.7, 3.42, 0.98]], armL: [[1.02, 3.8, 0.18], [0.7, 3.42, 0.98]] },
  drive: {
    armR: [[1.0, 3.95, 0.34], [0.6, 3.62, 1.1]], armL: [[1.12, 3.85, 0.3], [0.86, 3.4, 1.05]],
    legR: [[0.46, 3.34, 1.3], [0.42, 2.76, 2.25]], legL: [[0.46, 3.34, 1.3], [0.42, 2.76, 2.25]],
  },
  kneel: {
    armR: [[1.0, 3.95, 0.5], [0.62, 3.2, 1.25]], armL: [[1.08, 3.85, 0.3], [0.82, 3.2, 0.95]],
    legR: [[0.5, 3.05, 1.2], [0.5, 1.72, 1.12]], legL: [[0.44, 1.72, 0.35], [0.44, 1.62, -0.98]],
  },
};

function wrinkle(d, x, y, z) {
  // Cloth over a pressurised bladder: rings of folds, strongest where a joint bends.
  const joint = (cy, w) => Math.exp(-((y - cy) * (y - cy)) / (2 * w * w));
  const fold = Math.sin(y * 21 + smoothNoise3(x * 2.4, y * 1.2, z * 2.4) * 7) * 0.5 + 0.5;
  const k = 0.35 + 0.65 * Math.min(1, joint(1.85, 0.3) + joint(3.2, 0.28) + joint(3.85, 0.3) + joint(0.8, 0.18));
  return d + fold * fold * 0.034 * k + (smoothNoise3(x * 3.1 + 5, y * 3.1, z * 3.1) - 0.5) * 0.036;
}

function limb(s, points, radii, color) { s.add(curveP(points, radii, 14), color, { k: 0.12 }); }

function glove(rig, wrist, elbow, side, colors, grip) {
  const w = V(...wrist), dir = V(...wrist).sub(V(...elbow)).normalize();
  const at = (k) => w.clone().addScaledVector(dir, k);
  const P = (v) => [v.x, v.y, v.z];
  rig.add('hard', rod(P(at(-0.04)), P(at(0.1)), 0.245, { sides: 20 }), colors.ring);
  rig.add('hard', rod(P(at(0.08)), P(at(0.13)), 0.225, { sides: 20 }), colors.ringDark);
  const s = new Sculpt(0.05);
  const out = V(side, 0, 0), across = V().crossVectors(dir, V(0, 1, 0));
  if (across.lengthSq() < 0.05) across.copy(out);
  across.normalize(); if (across.x * side < 0) across.negate();
  const palm = V().crossVectors(across, dir).normalize();
  const inward = palm.clone().multiplyScalar(palm.z > 0 ? 1 : -1);
  s.add(ellipsoidP(P(at(0.33)), [0.19, 0.2, 0.19]), colors.glove);
  for (let i = 0; i < 4; i++) {
    const o = across.clone().multiplyScalar(0.135 - i * 0.09);
    const base = at(0.38).add(o);
    const mid = at(0.55).add(o).addScaledVector(inward, 0.06 + grip * 0.1);
    const tip = at(0.62 - grip * 0.16).add(o).addScaledVector(inward, 0.16 + grip * 0.16);
    s.add(curveP([P(base), P(mid), P(tip)], [0.075, 0.07, 0.062], 5), colors.glove, { k: 0.03 });
    s.add(sphereP(P(tip), 0.07), colors.tip, { k: 0.02 });
  }
  const th = at(0.27).addScaledVector(across, 0.15), th2 = at(0.42).addScaledVector(across, 0.2).addScaledVector(inward, 0.16);
  s.add(curveP([P(th), P(th2)], [0.08, 0.066], 4), colors.glove, { k: 0.04 });
  s.add(sphereP(P(th2), 0.072), colors.tip, { k: 0.02 });
  rig.sculpted('cloth', polygonize(s));
}

function boot(rig, ankle, knee, pitch, colors) {
  // Built flat at the origin, then set at the ankle and pitched to the ground.
  const s = new Sculpt(0.07);
  s.add(curveP([[0, 0.62, -0.02], [0, 0.3, 0.0]], [0.36, 0.33], 5), colors.boot);
  s.add(ellipsoidP([0, 0.24, 0.24], [0.27, 0.25, 0.5]), colors.boot, { k: 0.12 });
  s.add(ellipsoidP([0, 0.22, -0.12], [0.25, 0.24, 0.26]), colors.boot, { k: 0.08 });
  s.sub(boxP([0, -0.5, 0], [2, 0.6, 2]));
  const m = new THREE.Matrix4().makeRotationX(pitch);
  m.setPosition(ankle[0], ankle[1] - 0.6 * Math.cos(pitch), ankle[2] - 0.6 * Math.sin(pitch));
  const inM = (g) => g.applyMatrix4(m);
  rig.sculpted('cloth', inM(polygonize(s)));
  const outline = new THREE.Shape();
  outline.absellipse(0, -0.2, 0.3, 0.62, 0, TAU); // -Y in the outline is +Z once it is laid down
  rig.add('hard', inM(new THREE.ExtrudeGeometry(outline, { depth: 0.1, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2)), colors.sole);
  for (let i = 0; i < 7; i++) {
    const z = -0.3 + i * 0.165, w = 0.6 * Math.sqrt(Math.max(0, 1 - ((z - 0.2) / 0.62) ** 2));
    if (w > 0.12) rig.add('hard', bevelBox(w, 0.06, 0.07, 0.012), colors.sole, { matrix: new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(0, -0.01, z)) });
  }
}

/** What a gold visor sees: sky, the horizon, the ground, a landing craft and the Sun. */
function visorTexture(world) {
  return canvasTexture(512, 256, (ctx, w, h) => {
    const mars = world === 'mars';
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    if (mars) { sky.addColorStop(0, '#6a3410'); sky.addColorStop(1, '#e8a24a'); } else { sky.addColorStop(0, '#1a0f04'); sky.addColorStop(0.7, '#3d2407'); sky.addColorStop(1, '#7a4a12'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    const land = ctx.createLinearGradient(0, h * 0.53, 0, h);
    land.addColorStop(0, mars ? '#b8642c' : '#f2c878'); land.addColorStop(0.35, mars ? '#8a4218' : '#b98434'); land.addColorStop(1, mars ? '#3f1c0a' : '#4a2e0c');
    ctx.fillStyle = land;
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * (0.545 + 0.02 * Math.sin(x * 0.045) + 0.012 * Math.sin(x * 0.11 + 1)));
    ctx.lineTo(w, h); ctx.fill();
    ctx.fillStyle = 'rgba(40,20,4,0.75)'; // hardware, far off
    ctx.fillRect(w * 0.18, h * 0.46, 22, 16); ctx.fillRect(w * 0.18 + 4, h * 0.41, 14, 14); ctx.fillRect(w * 0.18 - 6, h * 0.51, 3, 14); ctx.fillRect(w * 0.18 + 25, h * 0.51, 3, 14);
    const sun = ctx.createRadialGradient(w * 0.31, h * 0.26, 2, w * 0.31, h * 0.26, 46);
    sun.addColorStop(0, 'rgba(255,255,245,1)'); sun.addColorStop(0.2, 'rgba(255,238,180,0.85)'); sun.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(w * 0.25, h * 0.5, w * 0.16, h * 0.4, 0, -2.6, -1.2); ctx.stroke();
  });
}

/** Patches: a flag, a mission badge and a name strip, on one canvas. */
function patchTexture(world) {
  return canvasTexture(256, 128, (ctx) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 128);
    if (world === 'mars') {
      ctx.fillStyle = '#1d3a5c'; ctx.beginPath(); ctx.arc(64, 64, 60, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c9592f'; ctx.beginPath(); ctx.arc(64, 72, 36, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#f5f1e8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(64, 66, 52, 17, -0.45, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#1d3a5c'; ctx.fillRect(132, 12, 120, 44); ctx.fillStyle = '#ffffff'; ctx.font = '700 25px Arial'; ctx.textAlign = 'center'; ctx.fillText('CREW', 192, 43);
      ctx.fillStyle = '#c9592f'; ctx.fillRect(132, 70, 120, 44); ctx.fillStyle = '#ffffff'; ctx.fillText('MARS 1', 192, 101);
      return;
    }
    for (let i = 0; i < 13; i++) { ctx.fillStyle = i % 2 ? '#f4f2ec' : '#b32236'; ctx.fillRect(0, (i * 80) / 13, 128, 80 / 13 + 0.5); }
    ctx.fillStyle = '#27346b'; ctx.fillRect(0, 0, 54, 43);
    ctx.fillStyle = '#ffffff';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) ctx.fillRect(5 + c * 8.2, 5 + r * 7.8, 2.6, 2.6);
    ctx.fillStyle = '#26417a'; ctx.beginPath(); ctx.arc(192, 48, 44, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b9b6ae'; ctx.beginPath(); ctx.arc(192, 62, 28, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = '#e8c04c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(192, 48, 41, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#e9e6de'; ctx.fillRect(0, 96, 256, 32); ctx.fillStyle = '#2a2a2e'; ctx.font = '700 22px Arial'; ctx.textAlign = 'center'; ctx.fillText('MOONWALKER', 128, 120);
  });
}

const SUITS = {
  apollo: { body: 0xe9e6de, shade: 0xc9c5bb, boot: 0x9da0a2, sole: 0x3d5a78, glove: 0xb4b6b8, tip: 0x2f4f86, ring: 0xc2302f, ringB: 0x2f5cab, ringDark: 0x9aa0a6, pack: 0xe6e3da, stripe: 0xb8232f },
  mars: { body: 0xe4ddd0, shade: 0xc7bca9, boot: 0x5b5e63, sole: 0x2c2e31, glove: 0x4d5257, tip: 0xd9772b, ring: 0xd9772b, ringB: 0xd9772b, ringDark: 0x8d9298, pack: 0xd8d2c6, stripe: 0xd9772b },
};

class SuitRig extends Rig {
  sculpted(batch, geometry) { return this.addPainted(batch, geometry); }

  // A geometry that already has its colours.
  addPainted(batch, geometry) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    (this.batches[batch] ||= []).push(g);
    return this;
  }
}

function buildArm(rig, side, joints, c, accent, grip) {
  const sh = [side * J.shoulder[0], J.shoulder[1], J.shoulder[2]];
  const [el, wr] = joints.map((p) => [p[0] * side, p[1], p[2]]);
  const s = new Sculpt(0.068);
  limb(s, [[side * 0.66, 4.74, 0], sh, el, wr], [0.36, 0.37, 0.31, 0.25], c.body);
  s.map(wrinkle);
  // The stripe round the upper arm.
  const mid = V(...sh).lerp(V(...el), 0.55), dir = V(...el).sub(V(...sh)).normalize();
  const stripe = accent ? lin(accent) : null;
  rig.sculpted('cloth', polygonize(s, { uvScale: 0.6, tint: (x, y, z, nx, ny, nz, out) => {
    if (!stripe) return;
    const t = (x - mid.x) * dir.x + (y - mid.y) * dir.y + (z - mid.z) * dir.z;
    const k = 1 - sstep(Math.abs(t), 0.075, 0.1);
    for (let i = 0; i < 3; i++) out[i] += (stripe[i] - out[i]) * k;
  } }));
  const colors = { ring: side > 0 ? c.ring : c.ringB, ringDark: c.ringDark, glove: lin(c.glove), tip: lin(c.tip) };
  glove(rig, wr, el, side, colors, grip);
}

export function astronaut({ suit = 'apollo', pose = 'stand', accent = null, commander = false, world = null, phase = 0 } = {}) {
  const c = SUITS[suit] || SUITS.apollo;
  const place = world || (suit === 'mars' ? 'mars' : 'moon');
  const stripe = accent ?? (commander || suit === 'mars' ? c.stripe : null);
  const shape = POSES[pose] || POSES.stand;
  const raises = pose === 'salute' || pose === 'wave';
  const rig = new SuitRig();

  // --- torso and legs, one skin
  const body = new Sculpt(0.076);
  const skin = lin(c.body);
  body.add(ellipsoidP([0, 4.32, 0.02], [0.82, 0.86, 0.6]), skin);
  body.add(ellipsoidP([0, 3.36, 0], [0.7, 0.56, 0.54]), skin, { k: 0.25 });
  const legs = [shape.legR || [[0.46, 1.82, 0.12], [0.47, 0.62, 0.0]], shape.legL || [[0.46, 1.82, 0.1], [0.47, 0.62, -0.04]]];
  legs.forEach(([kn, an], i) => {
    const s = i ? -1 : 1;
    limb(body, [[s * 0.36, 3.2, 0], [s * kn[0], kn[1], kn[2]], [s * an[0], an[1], an[2]]], [0.47, 0.42, 0.34], skin);
  });
  body.map(wrinkle);
  const shade = lin(c.shade), band = stripe ? lin(stripe) : null;
  rig.sculpted('cloth', polygonize(body, { uvScale: 0.6, tint: (x, y, z, nx, ny, nz, out) => {
    // Seams: down the outside of each leg, and a waist ring.
    const side = Math.abs(z) < 0.035 && y < 3.1 && y > 0.7 ? 1 : 0;
    const waist = Math.abs(y - 3.62) < 0.05 ? 1 : 0;
    const k = Math.max(side, waist) * 0.8;
    for (let i = 0; i < 3; i++) out[i] += (shade[i] - out[i]) * k;
    if (band && suit === 'mars' && Math.abs(x) > 0.56 && y > 3.7) for (let i = 0; i < 3; i++) out[i] = band[i];
  } }));

  // --- boots
  legs.forEach(([kn, an], i) => {
    const s = i ? -1 : 1;
    const pitch = pose === 'kneel' && i ? 1.35 : 0;
    boot(rig, [s * an[0], an[1], an[2]], kn, pitch, { boot: lin(c.boot), sole: c.sole });
  });

  // --- arms. Facing +Z, their own right hand is on -X, and that is the one that moves.
  buildArm(rig, 1, shape.armL || POSES.stand.armL, c, stripe, 0.5);
  const armRig = new SuitRig();
  if (raises) {
    // Built hanging straight out from the shoulder, folded for a salute or open for a wave.
    const arm = pose === 'salute' ? [[1.44, 4.42, 0.34], [0.78, 5.28, 0.62]] : [[1.42, 4.6, 0.1], [1.52, 5.5, 0.2]];
    buildArm(armRig, -1, arm, c, stripe, pose === 'salute' ? 0.05 : 0);
  } else buildArm(rig, -1, shape.armR || POSES.stand.armR, c, stripe, 0.5);

  // --- backpack: life support below, the oxygen purge box across the top
  const hard = 'hard';
  rig.box('pack', 1.62, 2.12, 0.78, c.pack, [0, 4.12, -0.88], null, 0.12, { tile: 4 });
  rig.box('pack', 1.5, 0.5, 0.66, c.pack, [0, 5.42, -0.86], null, 0.1, { tile: 4 });
  rig.box(hard, 1.64, 0.06, 0.8, c.shade, [0, 5.17, -0.87], null, 0.02);
  rig.box(hard, 0.5, 0.34, 0.05, 0x8f959b, [0.38, 3.42, -1.28], null, 0.015);
  rig.box(hard, 0.3, 0.2, 0.05, stripe || 0x3b6fb0, [-0.42, 3.42, -1.28], null, 0.015);
  rig.rod(hard, [0.62, 5.6, -0.92], [0.62, 6.75, -0.96], 0.018, 0xb9bdc1, { r2: 0.008, sides: 6 });
  for (const s of [-1, 1]) rig.pipe('pack', [[s * 0.52, 5.02, -0.55], [s * 0.56, 5.1, -0.1], [s * 0.5, 4.7, 0.5], [s * 0.58, 4.0, 0.52], [s * 0.7, 3.62, -0.5]], 0.055, c.shade, { sides: 8 });

  // --- chest: the control box, and the hose connectors
  rig.box(hard, 0.72, 0.44, 0.24, 0xbfc3c6, [0, 4.42, 0.74], [-0.14, 0, 0], 0.05);
  rig.box(hard, 0.56, 0.12, 0.05, 0x2c3034, [0, 4.5, 0.86], [-0.14, 0, 0], 0.012);
  for (let i = 0; i < 3; i++) rig.add(hard, turned([[0, 0], [0.05, 0], [0.05, 0.05], [0, 0.06]], 12), [0xb8322f, 0xd8a63a, 0xdadcdc][i], { at: [-0.2 + i * 0.2, 4.34, 0.85], rot: [Math.PI / 2 - 0.14, 0, 0] });
  const ports = suit === 'mars' ? [[0.4, 3.98, 0xd9772b], [-0.4, 3.98, 0x4a7fb5]] : [[0.3, 3.98, 0x2f5cab], [-0.3, 3.98, 0xb8322f], [0.32, 3.68, 0xb8322f], [-0.32, 3.68, 0x2f5cab]];
  for (const [x, y, col] of ports) {
    rig.add(hard, turned([[0, 0], [0.13, 0], [0.13, 0.08], [0.09, 0.1], [0.09, 0.17], [0, 0.18]], 18), col, { at: [x, y, 0.52], rot: [Math.PI / 2, 0, 0] });
    const s = Math.sign(x);
    rig.pipe(hard, [[x, y, 0.66], [x + s * 0.12, y - 0.1, 0.82], [s * 0.86, y - 0.18, 0.42], [s * 0.98, y + 0.05, -0.2], [s * 0.7, y + 0.1, -0.72]], 0.062, suit === 'mars' ? 0x55595e : 0xc9ccce, { sides: 9, steps: 18 });
  }

  // --- helmet: a white shell round the back and sides, a gold visor in the front, a neck ring
  rig.add(hard, turned([[0, 4.98], [0.5, 4.98], [0.53, 5.02], [0.53, 5.1], [0.47, 5.14], [0, 5.14]], 32), suit === 'mars' ? c.ring : 0xb9bec3, { at: [0, 0, 0.02] });
  const shell = new Sculpt(0.06);
  const white = lin(suit === 'mars' ? 0xeae5da : 0xeeece6);
  shell.add(ellipsoidP([0, 5.62, 0], [0.58, 0.64, 0.62]), white);
  shell.sub(ellipsoidP([0, 5.6, 0.62], [0.5, 0.44, 0.6]), lin(0x85898d), { k: 0.02 });
  shell.sub(boxP([0, 4.4, 0], [2, 0.66, 2]));
  const red = commander || suit === 'mars' ? lin(c.stripe) : null;
  rig.sculpted('shell', polygonize(shell, { tint: (x, y, z, nx, ny, nz, out) => { if (red && Math.abs(x) < 0.07 && y > 5.6 && z < 0.3) { out[0] = red[0]; out[1] = red[1]; out[2] = red[2]; } } }));
  for (const s of [-1, 1]) rig.add(hard, turned([[0, 0], [0.13, 0], [0.13, 0.05], [0.09, 0.08], [0, 0.08]], 18), 0xa9aeb3, { at: [s * 0.55, 5.62, 0.06], rot: [0, 0, -s * Math.PI / 2] });
  if (suit === 'mars') for (const s of [-1, 1]) { rig.box(hard, 0.16, 0.12, 0.3, 0x55595e, [s * 0.6, 5.86, 0.24], null, 0.03); rig.box('lamp', 0.11, 0.08, 0.02, 0xffffff, [s * 0.6, 5.86, 0.4], null, 0.005); }

  // --- patches
  const patch = (x, y, z, w, h, uv, rotY = 0, rotX = 0) => rig.add('patch', atlasFace(w, h, ...uv), 0xffffff, { at: [x, y, z], rot: [rotX, rotY, 0], uv: 'keep' });
  patch(0, 5.42, -1.195, 0.62, 0.4, suit === 'mars' ? [0, 0, 0.5, 1] : [0, 0, 0.5, 0.62], Math.PI);
  patch(0.34, 4.78, 0.565, 0.24, 0.24, suit === 'mars' ? [0, 0, 0.5, 1] : [0.57, 0, 0.93, 0.72], 0.3, -0.5);

  const cloth = clothTexture({ seed: 11 + (suit === 'mars' ? 1 : 0) });
  const dust = { color: place === 'mars' ? MARS_DUST : MOON_DUST, top: 2.6, amount: suit === 'mars' ? 0.55 : 0.72, up: 0.1 };
  const params = {
    cloth: [{ map: cloth, bumpMap: cloth, bumpScale: 0.9, roughness: 0.94 }, { dust }],
    pack: [{ map: cloth, bumpMap: cloth, bumpScale: 0.6, roughness: 0.9 }, { dust: { ...dust, top: 1, up: 0.3 } }],
    hard: [{ roughness: 0.5, metalness: 0.12 }, { dust: { ...dust, up: 0.2 } }],
    shell: [{ roughness: 0.34 }, {}],
    lamp: [{ emissive: 0xfff2d0, emissiveIntensity: 1.6 }, { shadow: false }],
    patch: [{ map: patchTexture(place), roughness: 0.85 }, { shadow: false }],
  };
  const person = new THREE.Group();
  for (const child of [...rig.group(params).children]) person.add(child);
  const visor = mesh(new THREE.SphereGeometry(1, 36, 24), standard({ map: visorTexture(place), roughness: 0.16, metalness: 0.15 }));
  visor.scale.set(0.53, 0.5, 0.5); visor.position.set(0, 5.6, 0.1); visor.rotation.y = Math.PI / 2; visor.castShadow = false;
  // The painted view wraps the sphere twice round, so its middle looks out of the front.
  const uv = visor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * 2) % 2);
  visor.material.map.wrapS = THREE.RepeatWrapping;
  person.add(visor);

  let arm = null;
  if (raises) {
    arm = new THREE.Group();
    arm.position.set(-J.shoulder[0], J.shoulder[1], 0);
    const inner = armRig.group({ cloth: [{ map: cloth, bumpMap: cloth, bumpScale: 0.9, roughness: 0.94 }, {}], hard: [{ roughness: 0.5, metalness: 0.12 }, {}] });
    inner.position.set(J.shoulder[0], -J.shoulder[1], 0);
    arm.add(inner); person.add(arm);
  }

  const root = new THREE.Group();
  root.add(person);
  if (pose === 'kneel') person.position.y = -1.02;
  const base = person.position.y;
  let t = phase;
  const DOWN = pose === 'salute' ? [0.55, 0, 1.25] : [0.2, 0, 1.9];
  const update = (dt) => {
    if (reducedMotion()) return;
    t += dt;
    if (pose === 'hop') {
      // A slow lunar bounce: up a foot and a half, and back down at a sixth of Earth's gravity.
      const air = 1.5, rest = 1.1, cycle = air + rest;
      const u = t % cycle;
      const y = u < air ? 5.32 * 0.5 * u * (air - u) : 0;
      person.position.y = base + y;
      person.rotation.y = Math.sin(t * 0.18) * 0.7;
      person.rotation.x = u < air ? 0.06 * Math.sin((u / air) * Math.PI) : 0;
      return;
    }
    if (pose === 'drive') return;
    // Weight shifting from foot to foot, a breath at a time.
    person.rotation.z = Math.sin(t * 0.7) * 0.012;
    person.rotation.y = Math.sin(t * 0.23) * 0.06;
    if (arm) {
      if (pose === 'salute') {
        const u = (t % 9) / 9;
        const up = sstep(u, 0.02, 0.12) * (1 - sstep(u, 0.72, 0.84));
        arm.rotation.set(DOWN[0] * (1 - up), 0, DOWN[2] * (1 - up));
      } else {
        const u = (t % 7) / 7;
        const up = sstep(u, 0.0, 0.1) * (1 - sstep(u, 0.62, 0.74));
        arm.rotation.set(0, 0, DOWN[2] * (1 - up) + up * Math.sin(t * 6.5) * 0.2);
      }
    }
  };
  if (arm) { arm.rotation.set(0, 0, 0); }
  root.userData.tick = { update };
  return root;
}
