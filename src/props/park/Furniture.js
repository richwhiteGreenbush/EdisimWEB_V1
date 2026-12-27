// Street and park furniture that some thirty worlds place: bench, lamp post, planter, placard, picnic table
// and drinking fountain. Read at arm's length, so what counts is edges, joints and a real section.
import * as THREE from 'three';
import { standard, group, canvasTexture, signPanel, seededRandom, randomIn, wrapLines } from '../../PropKit.js';
import { extrudeOutline, roundedOutline } from '../LoftKit.js';
import { tube, lathe } from '../../models/ModelKit.js';
import { Batch, woodMaps, stoneMaps, sharedTexture, tileNoise, paintTexels, limb, board, timber, dressed } from './ParkKit.js';
import { leafyMass } from './Foliage.js';

const ironMaps = () => ({
  bumpMap: sharedTexture('park-iron-bump', 128, 128, (ctx, w, h) => { const a = tileNoise(61, 32); const b = tileNoise(62, 64); paintTexels(ctx, w, h, (u, v) => { const k = 90 + a(u * 32, v * 32) * 70 + b(u * 64, v * 64) * 60; return [k, k, k]; }); }, { data: true, repeat: [2, 2] }),
  bumpScale: 0.35,
});
export const IRON_PAINT = () => ({ roughness: 0.5, metalness: 0.35, ...ironMaps() });
const WOOD = () => ({ roughness: 0.72, ...woodMaps() });
const STONE = (repeat) => ({ roughness: 0.93, ...stoneMaps(repeat) });
const finish = (batch, materials) => group(...batch.meshes(materials));

/** Park bench: two (or three) cast-iron ends with scrolled arms, and slats that follow a sitting back. */
export function bench({ length = 5, woodColor = 0x8a5a32 } = {}) {
  const b = new Batch();
  const iron = 0x3a4842;
  const ends = length > 7 ? [-1, 0, 1] : [-1, 1];
  const rod = (pts, r, steps) => tube(pts, r, { sides: 6, steps, round: 1 });
  for (const e of ends) {
    const x = e * (length / 2 - 0.34);
    const at = (list) => list.map(([z, y]) => [x, y, z]);
    b.add('iron', rod(at([[-0.86, 0.05], [-0.68, 0.42], [-0.52, 1.0], [-0.5, 1.42], [-0.62, 2.15], [-0.84, 2.98]]), [0.075, 0.07, 0.075, 0.085, 0.07, 0.055], 14), iron);
    b.add('iron', rod(at([[0.8, 0.05], [0.62, 0.4], [0.7, 0.92], [0.6, 1.38]]), [0.075, 0.065, 0.07, 0.075], 9), iron);
    b.add('iron', rod(at([[-0.52, 1.4], [0.05, 1.3], [0.62, 1.42]]), 0.07, 6), iron);
    b.add('iron', rod(at([[-0.66, 2.3], [-0.1, 2.44], [0.5, 2.36], [0.8, 2.12], [0.72, 1.86], [0.56, 1.92], [0.6, 2.08]]), [0.06, 0.075, 0.08, 0.075, 0.06, 0.05, 0.035], 16), iron);
    b.add('iron', rod(at([[0.6, 1.44], [0.42, 1.72], [0.52, 1.95]]), 0.05, 5), iron);
    const ring = new THREE.TorusGeometry(0.27, 0.042, 5, 14);
    ring.rotateY(Math.PI / 2);
    b.add('iron', ring, iron, [x, 1.86, -0.02]);
    b.add('iron', rod(at([[-0.62, 0.62], [0, 0.78], [0.62, 0.6]]), 0.05, 6), iron);
    for (const z of [-0.88, 0.82]) b.add('iron', dressed(0.22, 0.08, 0.3, { chamfer: 0.05, bevel: 0.03 }), iron, [x, 0, z]);
  }
  const rng = seededRandom(23);
  const slat = (y, z, tilt, wide) => {
    const shade = new THREE.Color(woodColor).multiplyScalar(randomIn(rng, 1.05, 1.5));
    b.add('wood', board(length, wide, 0.085, 'x', 0.03), shade, [0, y, z], [tilt, 0, 0]);
  };
  for (let i = 0; i < 7; i++) {
    const t = i / 6, z = -0.36 + t * 1.02;
    const y = 1.42 + 0.5 * Math.pow(t - 0.42, 2) - (t > 0.85 ? 0.04 : 0);
    slat(y + 0.035, z, -(t - 0.42) * 0.9 + (t > 0.9 ? 0.35 : 0), 0.138);
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5, y = 1.72 + t * 1.2;
    const z = -0.44 - 0.3 * t - 0.1 * t * t + 0.05 * Math.sin(t * Math.PI);
    slat(y, z, -Math.PI / 2 + 0.28 + t * 0.08 + Math.PI, 0.16);
  }
  return finish(b, { iron: IRON_PAINT(), wood: WOOD() });
}

/** Victorian park lantern on a fluted cast-iron post. `lit: false` leaves out the light and the glow, for daytime. */
export function lampPost({ height = 11, color = 0xffe6b0, intensity = 1.6, lit = true } = {}) {
  const b = new Batch();
  const iron = 0x34433d, gilt = 0xb98f3e;
  const y0 = height + 0.12; // the lantern's floor
  b.add('iron', lathe([[0, -0.3], [0.62, -0.3], [0.62, 0.1], [0.56, 0.2], [0.42, 0.28], [0.36, 0.45], [0.35, 0.95], [0.4, 1.02], [0.4, 1.12], [0.27, 1.24], [0.2, 1.5], [0.185, 1.62], [0, 1.62]], 14), iron);
  const flutes = 8;
  b.add('iron', limb([[0, 1.5, 0], [0, height * 0.55, 0], [0, height - 0.55, 0]], (t, a) => (0.165 - 0.055 * t) * (1 + 0.1 * Math.cos(a * flutes)), { sides: 32, steps: 2 }), iron);
  b.add('iron', lathe([[0, height - 1.5], [0.12, height - 1.5], [0.2, height - 1.42], [0.12, height - 1.32], [0.11, height - 0.7], [0.19, height - 0.62], [0.2, height - 0.52], [0.13, height - 0.42], [0.1, height - 0.22], [0.24, height], [0.34, height + 0.06], [0.34, height + 0.14], [0, height + 0.14]], 12), iron);
  b.add('iron', lathe([[0, height - 1.46], [0.215, height - 1.44], [0.215, height - 1.4], [0, height - 1.38]], 12), gilt);
  // Ladder rest.
  b.add('iron', tube([[-0.85, height - 1.0, 0], [0.85, height - 1.0, 0]], 0.045, { sides: 6, steps: 1, round: 1, straight: true }), iron);
  for (const s of [-1, 1]) {
    b.add('iron', new THREE.SphereGeometry(0.08, 8, 6), gilt, [s * 0.87, height - 1.0, 0]);
    b.add('iron', tube([[s * 0.11, height - 0.35, 0], [s * 0.34, height - 0.32, 0], [s * 0.4, height - 0.12, 0], [s * 0.27, height + 0.08, 0]], 0.032, { sides: 5, steps: 8, round: 0 }), iron);
  }
  // Six-sided lantern, wider at the shoulder than the foot.
  const lo = 0.36, hi = 0.6, h = 1.2, sides = 6;
  const corner = (r, y, i) => { const a = (i / sides) * Math.PI * 2 + Math.PI / 6; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let i = 0; i < sides; i++) {
    b.add('iron', timber(corner(lo, y0, i), corner(hi, y0 + h, i), 0.06, 0.06, { up: [0.01, 0, 1], round: 0.012 }), iron);
    b.add('iron', timber(corner(hi, y0 + h, i), corner(hi, y0 + h, i + 1), 0.09, 0.1, { round: 0.02, over: 0.03 }), iron);
    b.add('iron', new THREE.ConeGeometry(0.05, 0.2, 5), gilt, [corner(hi + 0.02, 0, i)[0], y0 + h + 0.14, corner(hi + 0.02, 0, i)[2]]);
  }
  b.add('iron', lathe([[0, y0 + h + 0.02], [0.63, y0 + h + 0.02], [0.6, y0 + h + 0.09], [0.4, y0 + h + 0.2], [0.27, y0 + h + 0.38], [0.24, y0 + h + 0.48], [0.29, y0 + h + 0.54], [0.2, y0 + h + 0.64], [0.07, y0 + h + 0.72], [0, y0 + h + 0.72]], 12), iron);
  b.add('iron', lathe([[0, y0 + h + 0.7], [0.05, y0 + h + 0.7], [0.1, y0 + h + 0.79], [0.05, y0 + h + 0.88], [0.012, y0 + h + 1.05], [0, y0 + h + 1.05]], 8), gilt);
  const g = finish(b, { iron: IRON_PAINT() });

  const glass = new THREE.CylinderGeometry(hi - 0.035, lo - 0.03, h, sides, 1);
  glass.rotateY(-Math.PI / 6 + Math.PI / 2);
  const globe = new THREE.Mesh(glass, lit
    ? standard({ color: 0xfff4d8, emissive: new THREE.Color(color), emissiveIntensity: 1.9, roughness: 0.4, flatShading: true })
    : standard({ color: 0xf4f1e4, roughness: 0.18, metalness: 0.05, emissive: 0x8b8a7c, emissiveIntensity: 0.35, flatShading: true }));
  globe.position.y = y0 + h / 2;
  if (lit) globe.userData.isGlowMesh = true;
  g.add(globe);
  if (lit) {
    const light = new THREE.PointLight(color, intensity, 34, 2);
    light.position.y = height + 0.7;
    g.add(light);
  }
  return g;
}

/** A stone tub of clipped green with flowers at its feet. */
export function planter({ size = 3, shrubColor = 0x3f7a3a } = {}) {
  const b = new Batch();
  const stone = 0xc9c1b0, s = size;
  b.add('stone', dressed(s * 1.02, 0.34, s * 1.02, { chamfer: 0.1, bevel: 0.06 }), stone, [0, -0.1, 0]);
  b.add('stone', dressed(s * 0.92, 1.12, s * 0.92, { chamfer: 0.1, bevel: 0.02 }), 0xbfb7a6, [0, 0.18, 0]);
  // The rim is four lengths, so the soil sits down inside it.
  const rim = s * 0.13;
  for (const k of [-1, 1]) {
    b.add('stone', dressed(s * 1.04, 0.26, rim, { chamfer: 0.05, bevel: 0.06 }), stone, [0, 1.24, k * (s * 1.04 - rim) / 2]);
    b.add('stone', dressed(rim, 0.255, s * 1.04 - rim * 1.6, { chamfer: 0.05, bevel: 0.06 }), stone, [k * (s * 1.04 - rim) / 2, 1.24, 0]);
    // A sunk panel on each face.
    for (const [x, z, r] of [[0, k * s * 0.462, 0], [k * s * 0.462, 0, Math.PI / 2]]) b.add('stone', new THREE.BoxGeometry(s * 0.62, 0.6, 0.05), 0xaaa292, [x, 0.72, z], [0, r, 0]);
  }
  b.add('stone', new THREE.BoxGeometry(s * 0.9, 0.1, s * 0.9), 0x3a2b1f, [0, 1.36, 0]);
  const g = finish(b, { stone: STONE() });
  const rng = seededRandom(13);
  const green = new THREE.Color(shrubColor);
  const masses = [
    { at: [0, 1.5 + s * 0.3, 0], r: s * 0.38 },
    ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * 6.283 + 0.4; return { at: [Math.cos(a) * s * 0.2, 1.44 + s * randomIn(rng, 0.12, 0.2), Math.sin(a) * s * 0.2], r: s * 0.22 }; }),
  ];
  g.add(leafyMass(masses, { color: green, cards: 150, size: s * 0.2, seed: 5 }));
  g.add(leafyMass(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283; const q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return { at: [Math.cos(a) * q * s * 0.35, 1.52, Math.sin(a) * q * s * 0.35], r: s * 0.075, color: [0xf2c14e, 0xe86a92, 0xf6f1e7, 0xb06fd0][i % 4] }; }), { color: 0xffffff, kind: 'blossom', cards: 96, size: s * 0.13, seed: 6 }));
  return g;
}

// A child reads this standing in front of it: a warm band with the title in it, then type as big as the words allow.
const SANS = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';
export function placardTexture({ title = '', body = '', eyebrow = '', accent = '#8c6b3f' }) {
  return canvasTexture(1024, 768, (ctx, w, h) => {
    const M = 52, inner = w - M * 2;
    ctx.fillStyle = '#fbf6ea';
    ctx.fillRect(0, 0, w, h);
    const band = new THREE.Color(accent);
    const hsl = {};
    band.getHSL(hsl, THREE.SRGBColorSpace);
    band.setHSL(hsl.h, Math.min(0.75, hsl.s * 1.05), Math.min(hsl.l, 0.36), THREE.SRGBColorSpace);
    let size = 76, lines = [];
    for (; size >= 44; size -= 4) {
      ctx.font = `800 ${size}px ${SANS}`;
      lines = wrapLines(ctx, String(title), inner);
      if (lines.length <= (size > 56 ? 1 : 2)) break;
    }
    const lead = eyebrow ? 50 : 14;
    const bandH = 30 + lead + lines.length * size * 1.08 + 18;
    ctx.fillStyle = `#${band.getHexString()}`;
    ctx.fillRect(0, 0, w, bandH);
    ctx.fillStyle = '#f3b73e';
    ctx.fillRect(0, bandH, w, 10);
    let y = 30;
    if (eyebrow) {
      ctx.fillStyle = '#ffe2a3';
      let e = 34;
      const text = String(eyebrow).toUpperCase();
      for (; e > 20; e -= 2) { ctx.font = `bold ${e}px ${SANS}`; if (ctx.measureText(text).width <= inner) break; }
      ctx.fillText(text, M, y + 34);
    }
    y += lead;
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${size}px ${SANS}`;
    lines.forEach((line, i) => ctx.fillText(line, M, y + size * 0.86 + i * size * 1.08));

    const top = bandH + 44, room = h - top - 34;
    let bs = 62, rows = [];
    for (; bs >= 24; bs -= 2) {
      ctx.font = `500 ${bs}px ${SANS}`;
      rows = wrapLines(ctx, String(body), inner);
      if (rows.length * bs * 1.3 <= room) break;
    }
    ctx.fillStyle = '#2b2520';
    rows.forEach((line, i) => ctx.fillText(line, M, top + bs * 0.8 + i * bs * 1.3));
  });
}

/** A wayside panel on two steel legs, tipped to the reader. */
export function infoPlacard({ title, body, eyebrow, accent = '#8c6b3f', height = 3.2, width = 2.2 } = {}) {
  const b = new Batch();
  const metal = 0x4b4138;
  const faceW = width * 1.12, faceH = faceW * 0.75;
  const tilt = -Math.PI / 5.2;
  const headY = height + faceH * 0.3;
  const back = [0, headY - Math.cos(tilt) * 0 - 0.02, -0.05];
  const frame = extrudeOutline(roundedOutline(faceW / 2 + 0.09, faceH / 2 + 0.09, 0.12, 3), 0.1);
  b.add('metal', frame, metal, back, [tilt, 0, 0]);
  const legX = Math.min(0.5, width * 0.2);
  for (const s of [-1, 1]) {
    b.add('metal', timber([s * legX, 0, -0.12], [s * legX, headY - 0.02, -0.12], 0.13, 0.2, { up: [0, 0, 1], round: 0.03 }), metal);
    b.add('metal', timber([s * legX, headY - faceH * 0.34, -0.2], [s * legX, headY + faceH * 0.3, -0.12 - faceH * 0.33], 0.1, 0.08, { up: [0, 0, 1], round: 0.02 }), metal);
  }
  b.add('metal', dressed(legX * 2 + 0.34, 0.13, 0.62, { chamfer: 0.1, bevel: 0.05 }), 0x9b958a, [0, 0, -0.1]);
  const g = finish(b, { metal: { roughness: 0.55, metalness: 0.3, ...ironMaps() } });
  const face = signPanel(faceW, faceH, placardTexture({ title, body, eyebrow, accent }), { emissive: '#ffffff', emissiveIntensity: 0.28 });
  face.position.set(0, back[1] + Math.sin(-tilt) * 0.056, back[2] + Math.cos(tilt) * 0.056);
  face.rotation.x = tilt;
  g.add(face);
  return g;
}

/** Picnic table with its benches bolted on, and a park grill at one end. */
export function picnicSet({ length = 7 } = {}) {
  const b = new Batch();
  const rng = seededRandom(37);
  const tone = () => new THREE.Color(0xa8743f).multiplyScalar(randomIn(rng, 0.95, 1.4));
  for (let i = 0; i < 5; i++) b.add('wood', board(length, 0.56, 0.16, 'x', 0.04), tone(), [0, 2.5, (i - 2) * 0.6]);
  for (const z of [-1, 1]) for (const k of [0, 1]) b.add('wood', board(length, 0.52, 0.15, 'x', 0.04), tone(), [0, 1.52, z * (2.32 + k * 0.56)]);
  for (const s of [-1, 1]) {
    const x = s * (length / 2 - 1.05);
    b.add('wood', timber([x, 1.34, -2.95], [x, 1.34, 2.95], 0.16, 0.34, { round: 0.03 }), 0x8a5f36);
    b.add('wood', timber([x, 2.32, -1.4], [x, 2.32, 1.4], 0.16, 0.26, { round: 0.03 }), 0x8a5f36);
    for (const z of [-1, 1]) b.add('wood', timber([x + s * 0.16, -0.25, z * 2.15], [x + s * 0.16, 2.4, z * 0.72], 0.16, 0.36, { up: [0, 0, 1], round: 0.03 }), 0x94683b);
    b.add('wood', timber([x, 1.4, 0], [x - s * 1.25, 2.36, 0], 0.16, 0.2, { round: 0.03 }), 0x8a5f36);
    for (const z of [-2.6, 2.6, -1.3, 1.3]) b.add('iron', new THREE.SphereGeometry(0.06, 6, 4), 0x6d6f70, [x + s * 0.27, 1.36, z * 0.82]);
  }
  // The grill.
  const gx = length / 2 + 3.5, gz = -1, iron = 0x45413e;
  b.add('iron', lathe([[0, -0.3], [0.4, -0.3], [0.4, 0.06], [0.16, 0.16], [0.13, 2.7], [0.2, 2.8], [0, 2.8]], 10), iron, [gx, 0, gz]);
  for (const k of [-1, 1]) {
    b.add('iron', new THREE.BoxGeometry(2.1, 0.85, 0.07), iron, [gx, 3.2, gz + k * 0.68]);
    b.add('iron', new THREE.BoxGeometry(0.07, k > 0 ? 0.45 : 0.85, 1.36), iron, [gx + k * 1.02, k > 0 ? 3.0 : 3.2, gz]);
    b.add('iron', tube([[gx + k * 0.45, 3.68, gz + 0.62], [gx + k * 0.45, 3.68, gz + 1.15]], 0.05, { sides: 6, steps: 1, round: 1, straight: true }), 0x6d4a30);
  }
  b.add('iron', new THREE.BoxGeometry(2.1, 0.08, 1.36), iron, [gx, 2.8, gz]);
  b.add('iron', new THREE.BoxGeometry(1.9, 0.12, 1.2), 0x5a514b, [gx, 2.9, gz]);
  for (let i = 0; i < 11; i++) b.add('iron', new THREE.CylinderGeometry(0.028, 0.028, 1.9, 5), 0x8f9395, [gx, 3.64, gz - 0.56 + i * 0.112], [0, 0, Math.PI / 2]);
  return finish(b, { wood: WOOD(), iron: IRON_PAINT() });
}

/** Granite drinking fountain, with a low basin for a small child (or a dog). */
export function drinkingFountain() {
  const b = new Batch();
  const stone = 0xbdb4a2;
  b.add('stone', dressed(2.3, 0.45, 2.0, { chamfer: 0.3, bevel: 0.06 }), 0xa9a190, [0, -0.2, 0]);
  b.add('stone', lathe([[0, 0.2], [0.66, 0.2], [0.66, 0.42], [0.5, 0.56], [0.42, 1.1], [0.42, 2.1], [0.5, 2.36], [0.86, 2.62], [0.92, 2.72], [0.92, 2.92], [0.84, 2.96], [0.72, 2.9], [0.4, 2.72], [0, 2.68]], 20), stone);
  b.add('stone', lathe([[0, 0.2], [0.34, 0.2], [0.3, 0.5], [0.5, 0.78], [0.54, 0.98], [0.48, 1.0], [0.3, 0.86], [0, 0.82]], 16), stone, [0.78, 0, 0.3]);
  b.add('metal', tube([[0, 2.7, -0.62], [0, 3.16, -0.6], [0, 3.3, -0.42], [0, 3.22, -0.26]], [0.06, 0.055, 0.05, 0.045], { sides: 8, steps: 10 }), 0xb89a55);
  b.add('metal', new THREE.SphereGeometry(0.1, 10, 7), 0xb89a55, [0.3, 2.98, -0.6]);
  b.add('metal', new THREE.CylinderGeometry(0.36, 0.36, 0.03, 16), 0x9fc3cf, [0, 2.76, 0]);
  return finish(b, { stone: STONE(), metal: { roughness: 0.32, metalness: 0.45 } });
}
