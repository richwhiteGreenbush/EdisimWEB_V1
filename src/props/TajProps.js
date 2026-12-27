import * as THREE from 'three';
import { standard, mesh, group, mergedMesh, canvasTexture, seededRandom } from '../PropKit.js';
import { put, extrudeOutline, roundedOutline } from './LoftKit.js';
import { wallTile, plasterTile, masonryMesh } from './Masonry.js';
import { cypressSpindle } from './RomeProps.js';
import { reducedMotion } from '../Settings.js';

// The Taj Mahal at Agra, from inside the great gate at first light.
//
// SCALE. The mausoleum is 240ft to the top of its finial and its plinth is 300ft square,
// with a garden a thousand feet long in front of it. The building is built here at about
// TAJ = 1/2.4 -- big enough to dominate the sky, small enough that a student can walk all
// the way round it inside a 195ft world. The GARDEN is compressed harder than the
// building, which is a deliberate second compromise: the charbagh's job in this world is
// to frame the view down the canal, and a correctly-scaled one would put the gate outside
// the world bound entirely.
//
// The three things that make this building recognisable, in order:
//
//  1. THE PLAN IS NOT A SQUARE. It is a square with its corners cut off -- an irregular
//     octagon -- and every one of those eight faces carries an arch. Modelled as a cube
//     it becomes a generic domed tomb.
//  2. THE DOME IS AN ONION, on a tall drum, and it bulges WIDER than the drum it stands
//     on before it turns in. A hemisphere reads as a Renaissance church.
//  3. THE FOUR MINARETS LEAN OUTWARD. About two degrees, on purpose, so that in an
//     earthquake they fall away from the tomb rather than onto it.
//
// House rules: feet at scale 1, origin at base centre, fresh materials per call,
// seededRandom never Math.random. See PropKit.js.

const MARBLE = 0xf0eade;
const MARBLE_SHADE = 0xdcd5c6;
const MARBLE_DEEP = 0xc4bcaa;
const SANDSTONE = 0xce8367;
const SANDSTONE_DARK = 0xb87058;
const RECESS = 0x8b7f6e;
const DOORWAY = 0x40372f;
const BRASS = 0xd9ad48;

/** White Makrana marble in big close-jointed slabs, and red sandstone in smaller ones. */
const marbleMesh = (parts, seed, tile = 14) => masonryMesh(parts, wallTile({ seed, rows: 5, cols: 3, joint: 1.5, depth: 0.14, vary: 0.05, uneven: 0.12, grain: 0.7, stain: 0.8 }), { tile, roughness: 0.5, foot: 2, grime: 0.05, bump: 0.6 });
const sandstoneMesh = (parts, seed) => masonryMesh(parts, wallTile({ seed, rows: 7, cols: 3, joint: 2, depth: 0.24, vary: 0.12 }), { tile: 9, roughness: 0.85, foot: 3, grime: 0.1 });

// ---------------------------------------------------------------------------
// Shared shapes
// ---------------------------------------------------------------------------

// The pointed Persian arch every opening in this complex uses. Two arcs rising from the
// springing line and meeting in a point -- NOT a semicircle, which is the single change
// that would make the whole building look European.
function pointedArchPath(width, height, spring, Ctor = THREE.Path) {
  const p = new Ctor();
  p.moveTo(-width / 2, 0);
  p.lineTo(-width / 2, spring);
  p.quadraticCurveTo(-width / 2, height * 0.93, 0, height);
  p.quadraticCurveTo(width / 2, height * 0.93, width / 2, spring);
  p.lineTo(width / 2, 0);
  p.closePath();
  return p;
}

// A rectangular panel with a pointed arch cut through it, extruded along Z. This is the
// unit the whole facade is made of: the iwan frames, the flanking niches, the gate.
function archedPanel(width, height, depth, archW, archH, spring) {
  const shape = new THREE.Shape();
  // The arch is part of the outline: cut as a hole it would touch the bottom edge and leave the panel open.
  shape.moveTo(-width / 2, 0);
  shape.lineTo(-archW / 2, 0);
  shape.lineTo(-archW / 2, spring);
  shape.quadraticCurveTo(-archW / 2, archH * 0.93, 0, archH);
  shape.quadraticCurveTo(archW / 2, archH * 0.93, archW / 2, spring);
  shape.lineTo(archW / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

// The onion dome, as a lathe profile. The bulge is the whole character: the widest point
// is above the springing and WIDER than the drum under it.
function onionProfile(radius, height, steps = 26) {
  // r/h pairs sampled along the real silhouette -- swell, shoulder, neck, point.
  const key = [
    [1.0, 0.0], [1.06, 0.14], [1.05, 0.28], [0.98, 0.42], [0.86, 0.55],
    [0.70, 0.67], [0.53, 0.78], [0.36, 0.87], [0.21, 0.94], [0.09, 0.985], [0.0, 1.0],
  ];
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const span = t * (key.length - 1);
    const k = Math.min(Math.floor(span), key.length - 2);
    const f = span - k;
    pts.push(new THREE.Vector2(
      THREE.MathUtils.lerp(key[k][0], key[k + 1][0], f) * radius,
      THREE.MathUtils.lerp(key[k][1], key[k + 1][1], f) * height,
    ));
  }
  return pts;
}

// A ring of lotus petals -- the collar every Mughal dome sits in.
function lotusCollar(radius, petalH, color, count = 24) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const petal = new THREE.SphereGeometry(radius * 0.16, 8, 6);
    petal.scale(1, petalH / (radius * 0.16) / 2, 0.55);
    const m = new THREE.Matrix4()
      .makeTranslation(Math.cos(a) * radius * 0.94, 0, Math.sin(a) * radius * 0.94)
      .multiply(new THREE.Matrix4().makeRotationY(-a));
    petal.applyMatrix4(m);
    parts.push({ geometry: petal, color });
  }
  return parts;
}

// The brass finial: stacked discs, a spire and a crescent. It is 30ft of it in reality,
// and it is the only warm colour anywhere on the building.
function finial(scale, color = BRASS) {
  const parts = [];
  parts.push({ geometry: new THREE.SphereGeometry(0.5 * scale, 12, 9), color, position: [0, 0.4 * scale, 0] });
  parts.push({ geometry: new THREE.CylinderGeometry(0.42 * scale, 0.5 * scale, 0.22 * scale, 12), color, position: [0, 0.92 * scale, 0] });
  parts.push({ geometry: new THREE.SphereGeometry(0.34 * scale, 12, 9), color, position: [0, 1.28 * scale, 0] });
  parts.push({ geometry: new THREE.CylinderGeometry(0.26 * scale, 0.3 * scale, 0.18 * scale, 12), color, position: [0, 1.6 * scale, 0] });
  parts.push({ geometry: new THREE.SphereGeometry(0.22 * scale, 12, 9), color, position: [0, 1.85 * scale, 0] });
  parts.push({ geometry: new THREE.CylinderGeometry(0.05 * scale, 0.12 * scale, 1.4 * scale, 8), color, position: [0, 2.65 * scale, 0] });
  // The crescent, tips upward.
  const moon = new THREE.TorusGeometry(0.34 * scale, 0.07 * scale, 6, 16, Math.PI * 1.25);
  // Turned here and not by the part, because every caller lifts these pieces into place afterwards.
  moon.rotateZ(Math.PI * 0.875);
  moon.translate(0, 3.55 * scale, 0);
  parts.push({ geometry: moon, color });
  return parts;
}

// A chattri: the small domed kiosk on eight columns that sits at every roof corner.
function chattriParts(radius, height, color, shade) {
  const parts = [];
  const cols = 8;
  parts.push({ geometry: new THREE.CylinderGeometry(radius * 1.2, radius * 1.28, height * 0.07, 16), color: shade, position: [0, height * 0.035, 0] });
  for (let i = 0; i < cols; i++) {
    const a = (i / cols) * Math.PI * 2;
    parts.push({
      geometry: new THREE.CylinderGeometry(radius * 0.09, radius * 0.1, height * 0.42, 8),
      color,
      position: [Math.cos(a) * radius, height * 0.28, Math.sin(a) * radius],
    });
  }
  parts.push({ geometry: new THREE.CylinderGeometry(radius * 1.24, radius * 1.16, height * 0.09, 16), color: shade, position: [0, height * 0.535, 0] });
  const dome = new THREE.LatheGeometry(onionProfile(radius * 1.05, height * 0.42, 16), 20);
  parts.push({ geometry: dome, color, position: [0, height * 0.58, 0] });
  parts.push(...lotusCollar(radius * 1.05, height * 0.1, color, 14).map((p) => {
    p.geometry.translate(0, height * 0.59, 0);
    return p;
  }));
  for (const p of finial(radius * 0.34, BRASS)) {
    p.geometry.translate(0, height * 1.0, 0);
    parts.push(p);
  }
  return parts;
}

// One plant in the Mughal manner, drawn about its own middle line so that both halves match.
function flower(ctx, x, y, tall, kind) {
  const stones = ['#c8423c', '#2f5fa8', '#d8812c', '#7a4aa8', '#c04a7e'], tone = stones[kind % stones.length];
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
  ctx.strokeStyle = '#3d7a4a'; ctx.lineWidth = tall * 0.035;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -tall * 0.72); ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.strokeStyle = '#3d7a4a'; ctx.beginPath(); ctx.moveTo(0, -tall * 0.16); ctx.quadraticCurveTo(s * tall * 0.26, -tall * 0.24, s * tall * 0.25, -tall * 0.5); ctx.stroke();
    ctx.fillStyle = '#4e9a5c';
    for (const [lx, ly, a] of [[0.15, 0.1, 0.5], [0.11, 0.4, 0.9], [0.31, 0.36, 1.2]]) { ctx.beginPath(); ctx.ellipse(s * lx * tall, -ly * tall, tall * 0.1, tall * 0.035, -s * a, 0, 7); ctx.fill(); }
    ctx.fillStyle = tone;
    for (let p = -1; p <= 1; p++) { ctx.beginPath(); ctx.ellipse(s * tall * 0.25 + p * tall * 0.045, -tall * 0.56, tall * 0.035, tall * 0.075, p * 0.5, 0, 7); ctx.fill(); }
  }
  for (let p = 0; p < 8; p++) { const a = (p / 8) * Math.PI * 2; ctx.fillStyle = p % 2 ? tone : '#e9b0a0'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * tall * 0.095, -tall * 0.82 + Math.sin(a) * tall * 0.095, tall * 0.085, tall * 0.045, a, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#e2b13c'; ctx.beginPath(); ctx.arc(0, -tall * 0.82, tall * 0.05, 0, 7); ctx.fill();
  ctx.restore();
}

// Pietra dura: semi-precious stone inlaid into white marble. Thirty or forty different stones, all cut
// to fit. Drawn rather than modelled, because at any scale a student can see it the inlay is a pattern
// and not a relief.
/** A tall narrow band of plants, one above another, for either side of a great arch. */
function bandTexture(ground, line, count = 8) {
  return canvasTexture(128, 1024, (ctx, w, h) => {
    ctx.fillStyle = ground; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = line; ctx.lineWidth = 6; ctx.strokeRect(6, 6, w - 12, h - 12);
    for (let i = 0; i < count; i++) flower(ctx, w / 2, h - 18 - i * ((h - 36) / count), ((h - 36) / count) * 0.94, i);
  });
}

// ---------------------------------------------------------------------------
// The mausoleum
// ---------------------------------------------------------------------------

export function tajMahal({ width = 75, height = 100, seed = 5 } = {}) {
  const g = group();
  const parts = [];
  const glow = [];

  // The plinth is a TERRACE, not a step. The real one is 22ft high and 300ft square, and
  // it is most of why the building has the poise it does -- set on a 6ft kerb, as this was
  // at first, the tomb looks like it is sitting on the lawn.
  const plinthH = height * 0.115;
  const bodyH = height * 0.36;
  const drumH = height * 0.14;
  const domeH = height * 0.34;
  const chamfer = width * 0.28; // the cut corner, as a fraction of the side

  // --- The plinth ---------------------------------------------------------
  parts.push({ geometry: new THREE.BoxGeometry(width * 1.28, plinthH, width * 1.28), color: MARBLE_SHADE, position: [0, plinthH / 2, 0] });
  parts.push({ geometry: new THREE.BoxGeometry(width * 1.32, plinthH * 0.18, width * 1.32), color: MARBLE, position: [0, plinthH * 0.91, 0] });

  // --- The body: an irregular octagon ------------------------------------
  // Four long faces with a great iwan in each, and four short chamfered faces. Built as
  // eight separate wall panels rather than one prism, because every face carries an arch
  // and an arch has to be cut through a flat panel.
  const half = width / 2;
  const c = chamfer / 2;
  // Face centres and outward yaws, going round: long, short, long, short...
  const faces = [];
  for (let q = 0; q < 4; q++) {
    const yaw = (q * Math.PI) / 2;
    faces.push({ yaw, long: true, out: half, span: width - chamfer });
    faces.push({ yaw: yaw + Math.PI / 4, long: false, out: Math.hypot(half, half) - c * 0.71, span: chamfer * 1.06 });
  }

  for (const f of faces) {
    const x = Math.sin(f.yaw) * f.out;
    const z = Math.cos(f.yaw) * f.out;
    const frame = new THREE.Matrix4()
      .makeTranslation(x, plinthH, z)
      .multiply(new THREE.Matrix4().makeRotationY(f.yaw));

    if (f.long) {
      // The great iwan: a deep pointed recess nearly the full height of the block, inside
      // a raised rectangular frame (a pishtaq). The frame projecting proud of the wall is
      // what gives the building its shadow and its depth.
      const iwanW = f.span * 0.46;
      const iwanH = bodyH * 0.82;
      const pish = archedPanel(f.span * 0.58, bodyH * 0.98, width * 0.06, iwanW, iwanH, iwanH * 0.52);
      pish.applyMatrix4(frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, width * 0.03)));
      parts.push({ geometry: pish, color: MARBLE });
      // The recess behind it, dark. A pointed opening with nothing behind it reads as a
      // hole cut in cardboard.
      const back = new THREE.BoxGeometry(iwanW * 1.05, iwanH, width * 0.11);
      back.applyMatrix4(frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, iwanH / 2, -width * 0.03)));
      parts.push({ geometry: back, color: 0xbcb09c });
      // A doorway at the foot of it and a screened window above, each in its own pointed frame.
      for (const [w, h, y] of [[0.44, 0.4, 0], [0.4, 0.26, 0.47]]) {
        const inner = archedPanel(iwanW * (w + 0.1), iwanH * (h + 0.045), width * 0.012, iwanW * w * 0.8, iwanH * h, iwanH * h * 0.55);
        inner.applyMatrix4(frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, iwanH * y, width * 0.031)));
        parts.push({ geometry: inner, color: MARBLE });
        const hollow = new THREE.BoxGeometry(iwanW * w * 0.82, iwanH * h, width * 0.004);
        hollow.applyMatrix4(frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, iwanH * (y + h / 2), width * 0.027)));
        parts.push({ geometry: hollow, color: DOORWAY });
      }
      // The flat wall either side of the pishtaq, with two storeys of small niches.
      const sideW = (f.span - f.span * 0.58) / 2;
      for (const side of [-1, 1]) {
        for (let lv = 0; lv < 2; lv++) {
          const nh = bodyH * 0.4;
          const panel = archedPanel(sideW, nh, width * 0.03, sideW * 0.5, nh * 0.78, nh * 0.42);
          panel.applyMatrix4(frame.clone().multiply(
            new THREE.Matrix4().makeTranslation(side * (f.span * 0.29 + sideW / 2), lv * bodyH * 0.47, 0),
          ));
          parts.push({ geometry: panel, color: MARBLE_SHADE });
          const rec = new THREE.BoxGeometry(sideW * 0.52, nh * 0.78, width * 0.02);
          rec.applyMatrix4(frame.clone().multiply(
            new THREE.Matrix4().makeTranslation(side * (f.span * 0.29 + sideW / 2), lv * bodyH * 0.47 + nh * 0.39, -width * 0.015),
          ));
          parts.push({ geometry: rec, color: RECESS });
        }
      }
    } else {
      // The chamfered corners: two storeys of arches, no pishtaq.
      for (let lv = 0; lv < 2; lv++) {
        const nh = bodyH * 0.47;
        const panel = archedPanel(f.span, nh, width * 0.05, f.span * 0.48, nh * 0.8, nh * 0.44);
        panel.applyMatrix4(frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, lv * bodyH * 0.5, 0)));
        parts.push({ geometry: panel, color: MARBLE });
        const rec = new THREE.BoxGeometry(f.span * 0.5, nh * 0.8, width * 0.04);
        rec.applyMatrix4(frame.clone().multiply(
          new THREE.Matrix4().makeTranslation(0, lv * bodyH * 0.5 + nh * 0.4, -width * 0.02),
        ));
        parts.push({ geometry: rec, color: RECESS });
      }
    }
  }

  // The solid core behind all eight faces -- an octagonal prism. Without it the building
  // is a shell of loose panels and you can see straight through the gaps at the corners.
  const octagon = (h, tone, y, grow) => {
    const a = half * grow, b = a - c * grow;
    put(parts, extrudeOutline([[a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a]], h), tone, [0, y, 0], [-Math.PI / 2, 0, 0]);
  };
  octagon(bodyH, MARBLE_SHADE, plinthH + bodyH / 2, 0.975);

  // Parapet and cornice over the body.
  octagon(height * 0.012, MARBLE_SHADE, plinthH + bodyH - height * 0.004, 1.03);
  octagon(height * 0.014, MARBLE, plinthH + bodyH + height * 0.009, 1.06);
  octagon(height * 0.032, MARBLE_SHADE, plinthH + bodyH + height * 0.03, 1.02);

  const roof = plinthH + bodyH + height * 0.044;

  // --- The drum and the dome ---------------------------------------------
  const drumR = width * 0.29;
  parts.push({ geometry: new THREE.CylinderGeometry(drumR, drumR * 1.04, drumH, 32), color: MARBLE, position: [0, roof + drumH / 2, 0] });
  parts.push({ geometry: new THREE.CylinderGeometry(drumR * 1.05, drumR * 1.05, height * 0.02, 32), color: MARBLE_SHADE, position: [0, roof + drumH, 0] });
  parts.push(...lotusCollar(drumR * 1.02, height * 0.05, MARBLE_SHADE, 28).map((p) => {
    p.geometry.translate(0, roof + drumH + height * 0.03, 0);
    return p;
  }));

  const dome = new THREE.LatheGeometry(onionProfile(drumR * 1.09, domeH, 30), 48);
  parts.push({ geometry: dome, color: MARBLE, position: [0, roof + drumH + height * 0.015, 0] });
  for (const p of finial(width * 0.055)) {
    p.geometry.translate(0, roof + drumH + domeH + height * 0.01, 0);
    parts.push(p);
  }

  // --- Chattris and guldastas --------------------------------------------
  // Four kiosks at the roof corners. They are what stops the dome floating: without them
  // the silhouette jumps straight from a flat parapet to a 34ft onion.
  const chR = width * 0.11;
  const chH = height * 0.19;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const d = half * 0.72;
    for (const p of chattriParts(chR, chH, MARBLE, MARBLE_SHADE)) {
      p.geometry.translate(Math.cos(a) * d, roof, Math.sin(a) * d);
      parts.push(p);
    }
  }
  // Guldastas: thin spires standing on the parapet at the corners of each pishtaq.
  for (let i = 0; i < 4; i++) {
    const yaw = (i * Math.PI) / 2;
    for (const side of [-1, 1]) {
      const x = Math.sin(yaw) * half * 1.0 + Math.cos(yaw) * side * (width - chamfer) * 0.31;
      const z = Math.cos(yaw) * half * 1.0 - Math.sin(yaw) * side * (width - chamfer) * 0.31;
      parts.push({ geometry: new THREE.CylinderGeometry(width * 0.02, width * 0.026, height * 0.09, 10), color: MARBLE, position: [x, roof + height * 0.045, z] });
      const cap = new THREE.LatheGeometry(onionProfile(width * 0.028, height * 0.05, 12), 12);
      parts.push({ geometry: cap, color: MARBLE, position: [x, roof + height * 0.09, z] });
      for (const p of finial(width * 0.014)) {
        p.geometry.translate(x, roof + height * 0.14, z);
        parts.push(p);
      }
    }
  }

  g.add(marbleMesh(parts, seed));

  // The inlay, on the four pishtaq spandrels. A separate mesh because it is the one thing
  // here carrying a real colour map, and a map multiplied by a vertex colour would mud it.
  const tex = bandTexture('#f4efe4', '#2b2620', 7);
  for (let i = 0; i < 4; i++) {
    const yaw = (i * Math.PI) / 2;
    for (const side of [-1, 1]) {
      const panel = mesh(
        new THREE.PlaneGeometry((width - chamfer) * 0.045, bodyH * 0.86),
        standard({ map: tex, roughness: 0.5 }),
      );
      panel.position.set(
        Math.sin(yaw) * (half + width * 0.062) + Math.cos(yaw) * side * (width - chamfer) * 0.261,
        plinthH + bodyH * 0.47,
        Math.cos(yaw) * (half + width * 0.062) - Math.sin(yaw) * side * (width - chamfer) * 0.261,
      );
      panel.rotation.y = yaw;
      g.add(panel);
    }
  }
  return g;
}

// One minaret. Separate from the mausoleum so a student can click and program it on its
// own -- and because there are four, and one builder placed four times is a quarter of
// the geometry of one that draws them all.
//
// `lean` is the outward tilt in degrees. It is real, it is deliberate, and it is the
// answer to the only question anyone asks about these towers.
export function tajMinaret({ height = 57, lean = 2, stages = 3, seed = 7 } = {}) {
  const g = group();
  const parts = [];
  const baseR = height * 0.055;

  parts.push({ geometry: new THREE.CylinderGeometry(baseR * 1.5, baseR * 1.62, height * 0.06, 16), color: MARBLE_SHADE, position: [0, height * 0.03, 0] });
  const stageH = (height * 0.78) / stages;
  for (let s = 0; s < stages; s++) {
    const y = height * 0.06 + s * stageH;
    const r0 = baseR * (1 - s * 0.09);
    const r1 = baseR * (1 - (s + 1) * 0.09);
    parts.push({ geometry: new THREE.CylinderGeometry(r1, r0, stageH * 0.9, 20), color: MARBLE, position: [0, y + stageH * 0.45, 0] });
    // The balcony ring at the top of each stage -- the tower's only horizontal, and what
    // makes it read as a minaret rather than as a chimney.
    parts.push({ geometry: new THREE.CylinderGeometry(r1 * 1.55, r1 * 1.5, stageH * 0.05, 20), color: MARBLE_SHADE, position: [0, y + stageH * 0.92, 0] });
    parts.push({ geometry: new THREE.CylinderGeometry(r1 * 1.52, r1 * 1.52, stageH * 0.07, 20, 1, true), color: MARBLE, position: [0, y + stageH * 0.97, 0] });
    // Balusters round the rail.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      parts.push({
        geometry: new THREE.CylinderGeometry(r1 * 0.06, r1 * 0.06, stageH * 0.08, 6),
        color: MARBLE,
        position: [Math.cos(a) * r1 * 1.5, y + stageH * 0.985, Math.sin(a) * r1 * 1.5],
      });
    }
  }
  // Crowning chattri.
  const top = height * 0.84;
  const chR = baseR * 1.25;
  for (const p of chattriParts(chR, height * 0.18, MARBLE, MARBLE_SHADE)) {
    p.geometry.translate(0, top, 0);
    parts.push(p);
  }

  const m = marbleMesh(parts, seed, 10);
  // The lean goes on the GROUP, not baked into the geometry: it must tilt away from the
  // tomb, so the layout supplies the direction by rotating the whole prop about Y and this
  // tips it consistently about its own local X.
  m.rotation.x = THREE.MathUtils.degToRad(lean);
  g.add(m);
  return g;
}

// The Darwaza-i rauza -- the great gate. Red sandstone with white marble inlay, and a row
// of eleven small domes along the top for each year it took to build the thing.
//
// It exists to frame the first view: you see nothing of the Taj until you step through it,
// and then you see all of it at once, which is the entire design of the complex.
export function tajGateway({ width = 62, height = 46, depth = 20, seed = 11 } = {}) {
  const g = group();
  const parts = [];

  // The body is one slab with the great arch cut clean through it, so a student can walk under it.
  const bodyH = height * 0.72;
  const archW = width * 0.28;
  const archH = bodyH * 0.76;
  parts.push({ geometry: archedPanel(width, bodyH, depth, archW, archH, archH * 0.5), color: SANDSTONE });
  for (const side of [1, -1]) {
    const face = archedPanel(width * 0.44, bodyH * 0.95, depth * 0.06, archW * 1.12, archH * 1.05, archH * 0.52);
    face.translate(0, 0, side * depth * 0.53);
    parts.push({ geometry: face, color: SANDSTONE_DARK });
    // White marble lines round the arch, as every Mughal gate has.
    for (const [w, h, d] of [[archW * 1.2, archH * 1.075, 0.545], [width * 0.41, bodyH * 0.92, 0.545]]) {
      const line = new THREE.Shape();
      const pts = h > archH * 1.1 ? [[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0]] : pointedArchPath(w, h, archH * 0.53).getPoints(18).map((q) => [q.x, q.y]).slice(0, -1);
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0);
        if (l > 0.01) put(parts, new THREE.BoxGeometry(l + 0.12, 0.34, 0.34), MARBLE, [(x0 + x1) / 2, (y0 + y1) / 2, side * depth * d], [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
      }
    }
    // Flanking niches, two storeys, either side of the pishtaq.
    for (const s of [-1, 1]) for (let lv = 0; lv < 2; lv++) for (const dx of [0.285, 0.41]) {
      const nh = bodyH * 0.42, nw = width * 0.115;
      const panel = archedPanel(nw, nh, depth * 0.05, nw * 0.6, nh * 0.78, nh * 0.42);
      panel.translate(s * width * dx, lv * bodyH * 0.47 + bodyH * 0.03, side * depth * 0.52);
      parts.push({ geometry: panel, color: SANDSTONE_DARK });
      parts.push({ geometry: new THREE.BoxGeometry(nw * 0.62, nh * 0.78, 0.1), color: 0xe6d3bd, position: [s * width * dx, lv * bodyH * 0.47 + bodyH * 0.03 + nh * 0.39, side * (depth * 0.5 + 0.03)] });
    }
  }

  // The white marble frame round the pishtaq, and the parapet.
  parts.push({ geometry: new THREE.BoxGeometry(width * 0.46, height * 0.02, depth * 1.02), color: MARBLE, position: [0, bodyH * 0.96, 0] });
  parts.push({ geometry: new THREE.BoxGeometry(width * 1.03, height * 0.035, depth * 1.03), color: MARBLE_SHADE, position: [0, bodyH + height * 0.017, 0] });

  // Eleven chattris along the roofline -- the count is the thing.
  const roof = bodyH + height * 0.035;
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * (width / 11.6);
    const r = width * 0.032;
    for (const p of chattriParts(r, height * 0.15, MARBLE, MARBLE_SHADE)) {
      p.geometry.translate(x, roof, depth * (i % 2 ? 0.16 : -0.16));
      parts.push(p);
    }
  }
  // Corner turrets, taller than the kiosks between them.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push({ geometry: new THREE.CylinderGeometry(width * 0.028, width * 0.034, height * 0.13, 12), color: SANDSTONE, position: [sx * width * 0.47, roof + height * 0.065, sz * depth * 0.44] });
      for (const p of chattriParts(width * 0.042, height * 0.14, MARBLE, MARBLE_SHADE)) {
        p.geometry.translate(sx * width * 0.47, roof + height * 0.13, sz * depth * 0.44);
        parts.push(p);
      }
    }
  }

  g.add(sandstoneMesh(parts, seed));

  // Calligraphy bands framing the great arch, on the garden side.
  const tex = bandTexture('#f1e7d8', '#8a3a34', 9);
  for (const side of [-1, 1]) {
    const band = mesh(new THREE.PlaneGeometry(width * 0.035, bodyH * 0.84), standard({ map: tex, roughness: 0.75 }));
    band.position.set(side * width * 0.184, bodyH * 0.46, depth * 0.565);
    g.add(band);
  }
  return g;
}

// The mosque on the west side of the platform, and its mirror image -- the jawab, the
// "answer" -- on the east. The jawab is not a mosque and never was: it exists solely so
// the composition is symmetrical, which tells you what mattered most here.
export function tajMosque({ width = 46, depth = 22, height = 26, seed = 13 } = {}) {
  const g = group();
  const parts = [];
  const bodyH = height * 0.56;

  parts.push({ geometry: new THREE.BoxGeometry(width * 1.06, height * 0.05, depth * 1.1), color: SANDSTONE_DARK, position: [0, height * 0.025, 0] });
  parts.push({ geometry: new THREE.BoxGeometry(width, bodyH, depth), color: SANDSTONE, position: [0, height * 0.05 + bodyH / 2, 0] });

  // A central pishtaq with two smaller arches either side.
  const cW = width * 0.3;
  const cH = bodyH * 0.94;
  const centre = archedPanel(cW, cH, depth * 0.08, cW * 0.5, cH * 0.76, cH * 0.44);
  centre.translate(0, height * 0.05, depth * 0.5);
  parts.push({ geometry: centre, color: SANDSTONE_DARK });
  parts.push({ geometry: new THREE.BoxGeometry(cW * 0.52, cH * 0.76, 0.1), color: DOORWAY, position: [0, height * 0.05 + cH * 0.38, depth * 0.5 + 0.03] });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const aw = width * 0.155;
      const ah = bodyH * 0.66;
      const p = archedPanel(aw, ah, depth * 0.06, aw * 0.52, ah * 0.78, ah * 0.42);
      p.translate(side * (cW / 2 + aw * (i + 0.5)), height * 0.05, depth * 0.5);
      parts.push({ geometry: p, color: SANDSTONE_DARK });
      parts.push({ geometry: new THREE.BoxGeometry(aw * 0.54, ah * 0.78, 0.1), color: 0xe6d3bd, position: [side * (cW / 2 + aw * (i + 0.5)), height * 0.05 + ah * 0.39, depth * 0.5 + 0.03] });
    }
  }

  parts.push({ geometry: new THREE.BoxGeometry(width * 1.03, height * 0.03, depth * 1.03), color: MARBLE_SHADE, position: [0, height * 0.05 + bodyH, 0] });
  const roof = height * 0.08 + bodyH;

  // Three white domes over the prayer hall.
  for (const dx of [-width * 0.26, 0, width * 0.26]) {
    const r = dx === 0 ? width * 0.11 : width * 0.085;
    const dh = dx === 0 ? height * 0.3 : height * 0.23;
    parts.push({ geometry: new THREE.CylinderGeometry(r * 1.02, r * 1.06, height * 0.06, 24), color: MARBLE_SHADE, position: [dx, roof + height * 0.03, 0] });
    parts.push({ geometry: new THREE.LatheGeometry(onionProfile(r * 1.08, dh, 22), 30), color: MARBLE, position: [dx, roof + height * 0.06, 0] });
    for (const p of finial(r * 0.28)) {
      p.geometry.translate(dx, roof + height * 0.06 + dh, 0);
      parts.push(p);
    }
  }
  // Corner minarets, short ones.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push({ geometry: new THREE.CylinderGeometry(width * 0.022, width * 0.028, height * 0.72, 12), color: SANDSTONE, position: [sx * width * 0.48, height * 0.05 + height * 0.36, sz * depth * 0.47] });
      for (const p of chattriParts(width * 0.036, height * 0.16, MARBLE, MARBLE_SHADE)) {
        p.geometry.translate(sx * width * 0.48, height * 0.05 + height * 0.72, sz * depth * 0.47);
        parts.push(p);
      }
    }
  }

  g.add(sandstoneMesh(parts, seed));
  return g;
}

// A run of the charbagh's central watercourse: raised marble kerbs, a dark still channel,
// and a line of fountain jets down the middle.
//
// The water is the point of the whole garden. A charbagh is four quarters divided by
// channels -- the paradise garden of the Quran, with its four rivers -- and the canal in
// front of the Taj exists so the building is delivered twice, once in stone and once
// upside down in the water.
export function charbaghCanal({ length = 60, width = 9, jets = 4, seed = 17 } = {}) {
  const g = group();
  const parts = [];
  const kerb = width * 0.22;

  for (const side of [-1, 1]) {
    parts.push({ geometry: new THREE.BoxGeometry(kerb, 1.1, length), color: MARBLE, position: [side * (width / 2 - kerb / 2), 0.55, 0] });
  }
  parts.push({ geometry: new THREE.BoxGeometry(width - kerb * 2, 0.5, length), color: MARBLE_DEEP, position: [0, 0.25, 0] });
  parts.push({ geometry: new THREE.BoxGeometry(width + kerb * 2, 0.4, length + kerb * 2), color: 0xb8ad98, position: [0, 0.2, 0] });
  g.add(marbleMesh(parts, seed, 8));

  // The water. Nearly flat and dark: still water in shade reflects the sky, so it reads as
  // a mirror only when it is DARKER than the sky, not when it is painted sky-coloured.
  const water = mesh(
    new THREE.PlaneGeometry(width - kerb * 2.2, length - 0.4),
    standard({ color: 0x3f7d90, roughness: 0.08, metalness: 0.25 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.52;
  water.castShadow = false;
  g.add(water);

  // Jets: a nozzle, a thin rising thread of water, and the crown of drops falling off the top of it.
  const nozzles = [], sprays = [];
  for (let i = 0; i < jets; i++) {
    const z = -length / 2 + ((i + 0.5) / jets) * length;
    put(nozzles, new THREE.CylinderGeometry(0.16, 0.34, 0.5, 14), 0xe8dfcd, [0, 0.7, z]);
    put(nozzles, new THREE.TorusGeometry(0.62, 0.035, 6, 24), 0x9fd0da, [0, 0.55, z], [Math.PI / 2, 0, 0]);
    put(sprays, new THREE.CylinderGeometry(0.05, 0.09, 2.4, 8), 0xeaf8fb, [0, 1.2, z]);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2, out = [Math.cos(a), Math.sin(a)];
      for (let q = 0; q < 6; q++) { const f = q / 5; put(sprays, new THREE.SphereGeometry(0.07 - f * 0.02, 6, 5), 0xeaf8fb, [out[0] * f * 0.6, 2.42 + 0.35 * f - 2.3 * f * f, z + out[1] * f * 0.6]); }
    }
  }
  const spray = mergedMesh(sprays, { roughness: 0.2, emissive: 0x7fb4c0, emissiveIntensity: 0.35 });
  spray.position.y = 0.85;
  spray.castShadow = false;
  g.add(mergedMesh(nozzles, { roughness: 0.6 }), spray);
  g.userData.tick = { t: seed, update(dt) { if (reducedMotion()) return; this.t += dt; spray.scale.y = 1 + Math.sin(this.t * 2.1) * 0.07 + Math.sin(this.t * 9) * 0.02; } };
  return g;
}

// The garden's cypresses, in the rows a formal Persian garden plants them in. Dark,
// narrow, and evenly spaced -- they are architecture here, not planting.
export function gardenCypress({ height = 20, seed = 19 } = {}) {
  const parts = [];
  put(parts, new THREE.CylinderGeometry(height * 0.015, height * 0.028, height * 0.16, 9), 0x5f4c39, [0, height * 0.08, 0]);
  put(parts, cypressSpindle(height, seed, { tone: 0x3f6636, girth: height * 0.082 }), 0xffffff, null, null, { keepColor: true });
  return group(masonryMesh(parts, plasterTile({ size: 64, seed, grain: 0.1, stain: 0 }), { roughness: 0.95, grime: 0 }));
}

// A jali -- a marble screen pierced with a lattice, cut from a single slab. The one round
// the cenotaphs took ten years on its own.
export function marbleScreen({ width = 8, height = 9, seed = 23 } = {}) {
  const parts = [], frame = width * 0.085;
  const inner = width - frame * 2, foot = height * 0.2, tall = height - foot - frame * 1.6;
  // One slab, with a honeycomb of six-sided holes and a star between every three of them cut out of it.
  const slab = new THREE.Shape([[-inner / 2, 0], [inner / 2, 0], [inner / 2, tall], [-inner / 2, tall]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cols = Math.round(inner / 0.92), pitch = inner / cols, rowH = pitch * 0.866, rows = Math.floor(tall / rowH);
  const poly = (x, y, r, n, turn) => { const h = new THREE.Path(); for (let i = 0; i < n; i++) { const a = turn - (i / n) * Math.PI * 2; h[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } h.closePath(); slab.holes.push(h); };
  const y0 = (tall - rows * rowH) / 2 + rowH / 2;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j % 2); i++) {
    const x = -inner / 2 + (i + 0.5 + (j % 2) * 0.5) * pitch, y = y0 + j * rowH;
    poly(x, y, pitch * 0.41, 6, Math.PI / 6);
  }
  const lattice = new THREE.ExtrudeGeometry(slab, { depth: 0.3, bevelEnabled: false });
  lattice.translate(0, foot, -0.15);
  put(parts, lattice, MARBLE);
  // The frame: posts with little domed caps, a solid carved foot, a cresting along the top.
  put(parts, new THREE.BoxGeometry(width, foot, 0.62), MARBLE, [0, foot / 2, 0]);
  put(parts, new THREE.BoxGeometry(width * 1.02, height * 0.03, 0.8), MARBLE_SHADE, [0, foot, 0]);
  put(parts, new THREE.BoxGeometry(width, frame * 1.6, 0.62), MARBLE, [0, height - frame * 0.8, 0]);
  put(parts, new THREE.BoxGeometry(width * 1.03, 0.16, 0.85), MARBLE_SHADE, [0, height, 0]);
  for (const s of [-1, 1]) {
    put(parts, new THREE.BoxGeometry(frame, height, 0.72), MARBLE, [s * (width / 2 - frame / 2), height / 2, 0]);
    put(parts, new THREE.LatheGeometry(onionProfile(frame * 0.5, frame * 1.5, 12), 14), MARBLE, [s * (width / 2 - frame / 2), height + 0.08, 0]);
  }
  for (let i = 0; i < 7; i++) put(parts, new THREE.ConeGeometry(0.2, 0.55, 4), MARBLE, [-width / 2 + frame + (i + 0.5) * (inner / 7), height + 0.33, 0]);
  const g = group(marbleMesh(parts, seed, 9));
  // Flowers inlaid in coloured stones along the foot, on both faces.
  const tex = canvasTexture(1024, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f4efe4'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2f5b46'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, w - 20, h - 20);
    for (let i = 0; i < 9; i++) flower(ctx, (i + 0.5) * w / 9, h - 22, h * 0.7, i);
  });
  for (const s of [1, -1]) {
    const band = mesh(new THREE.PlaneGeometry(width - frame * 2.4, foot * 0.72), standard({ map: tex, roughness: 0.4 }), 0, foot * 0.48, s * 0.325);
    if (s < 0) band.rotation.y = Math.PI;
    band.castShadow = false;
    g.add(band);
  }
  return g;
}

// A cenotaph -- the marble box in the chamber under the dome. Both of the ones inside are
// EMPTY: the actual graves are in a plain crypt below, unmarked and unvisitable.
export function cenotaph({ length = 8, width = 4, height = 4, ornate = true, seed = 29 } = {}) {
  const parts = [];
  const slab = (l, w, h, y, tone = MARBLE) => put(parts, extrudeOutline(roundedOutline(l / 2, w / 2, 0.14, 3), h), tone, [0, y + h / 2, 0], [-Math.PI / 2, 0, 0]);
  slab(length * 1.28, width * 1.5, height * 0.1, 0, MARBLE_SHADE);
  slab(length * 1.16, width * 1.28, height * 0.1, height * 0.1);
  slab(length, width, height * 0.42, height * 0.2);
  slab(length * 1.08, width * 1.14, height * 0.07, height * 0.62, MARBLE_SHADE);
  slab(length * 0.86, width * 0.72, height * 0.14, height * 0.69);
  slab(length * 0.8, width * 0.6, height * 0.05, height * 0.83, MARBLE_SHADE);
  // The pen box on top marks a man; a writing tablet marks a woman. Shah Jahan's is the
  // one with the box, and it is also the only thing in the entire building that is not
  // symmetrical -- it was added later, off-centre, beside his wife's.
  if (ornate) slab(length * 0.32, width * 0.2, height * 0.13, height * 0.88);
  else slab(length * 0.42, width * 0.32, height * 0.04, height * 0.88);
  const m = marbleMesh(parts, seed, 8), g = group(m);
  const tex = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4efe4'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8a3a34'; ctx.lineWidth = 7; ctx.strokeRect(12, 12, w - 24, h - 24);
    for (let i = 0; i < 7; i++) flower(ctx, (i + 0.5) * w / 7, h - 28, h * 0.76, i + (ornate ? 2 : 0));
  });
  for (const [w, x, z, yaw] of [[length * 0.94, 0, width / 2, 0], [length * 0.94, 0, -width / 2, Math.PI], [width * 0.9, length / 2, 0, Math.PI / 2], [width * 0.9, -length / 2, 0, -Math.PI / 2]]) {
    const plate = new THREE.PlaneGeometry(w, height * 0.36), uv = plate.attributes.uv;
    if (w < length * 0.9) for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3 / 7); // a whole number of flowers
    const art = mesh(plate, standard({ map: tex, roughness: 0.4 }), x + Math.sin(yaw) * 0.02, height * 0.41, z + Math.cos(yaw) * 0.02);
    art.rotation.y = yaw;
    art.castShadow = false;
    g.add(art);
  }
  return g;
}

// Pietra dura close up: a slab as tall as a door, one big flowering plant that is the same on both
// sides of its middle line, and a mason's table in front with the coloured stones still to be cut.
export function inlayPanel({ width = 9, height = 10, seed = 37 } = {}) {
  const parts = [], stones = [], rng = seededRandom(seed);
  put(parts, new THREE.BoxGeometry(width + 1.4, 0.7, 2.6), MARBLE_SHADE, [0, 0.35, 0]);
  put(parts, new THREE.BoxGeometry(width + 0.9, height + 0.9, 0.9), MARBLE, [0, 0.7 + (height + 0.9) / 2, 0]);
  put(parts, new THREE.BoxGeometry(width + 1.6, 0.45, 1.5), MARBLE_SHADE, [0, height + 1.8, 0]);
  const table = height * 0.55;
  put(parts, new THREE.BoxGeometry(6.4, 0.3, 2.8), 0x9a7046, [0, 2.7, table]);
  for (const s of [-1, 1]) for (const k of [-1, 1]) put(parts, new THREE.BoxGeometry(0.34, 2.6, 0.34), 0x7d5836, [s * 2.9, 1.3, table + k * 1.1]);
  const tones = [0xc8423c, 0x2f5fa8, 0x2e8d5a, 0xe08a2e, 0x7a4aa8, 0x38a0a8, 0xe2b13c];
  for (let i = 0; i < 34; i++) {
    const r = 0.13 + rng() * 0.2;
    put(stones, new THREE.IcosahedronGeometry(r, 0), tones[i % 7], [-2.8 + (i % 7) * 0.82 + rng() * 0.3, 2.85 + r * 0.45, table - 0.9 + Math.floor(i / 7) * 0.42 + rng() * 0.12], [rng() * 3, rng() * 3, 0], { scale: [1, 0.6, 1] });
  }
  const tex = canvasTexture(900, 1000, (ctx, w, h) => {
    ctx.fillStyle = '#f5f0e6'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(150,146,140,${0.05 + rng() * 0.07})`; ctx.lineWidth = 1 + rng() * 4; ctx.beginPath(); const y = rng() * h; ctx.moveTo(0, y); ctx.bezierCurveTo(w * 0.3, y + rng() * 120 - 60, w * 0.6, y + rng() * 160 - 80, w, y + rng() * 120 - 60); ctx.stroke(); }
    ctx.lineWidth = 14; ctx.strokeStyle = '#8a3a34'; ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.lineWidth = 5; ctx.strokeStyle = '#2f5b46'; ctx.strokeRect(86, 86, w - 172, h - 172);
    for (let i = 0; i < 12; i++) for (const y of [55, h - 55]) { ctx.fillStyle = ['#2f5fa8', '#c8423c', '#e2b13c'][Math.abs(i - 5.5) % 3 | 0]; ctx.beginPath(); ctx.ellipse(w / 2 + (i - 5.5) * 66, y, 20, 11, 0, 0, 7); ctx.fill(); }
    for (let i = 0; i < 12; i++) for (const x of [55, w - 55]) { ctx.fillStyle = ['#2e8d5a', '#e08a2e', '#7a4aa8'][Math.abs(i - 5.5) % 3 | 0]; ctx.beginPath(); ctx.ellipse(x, h / 2 + (i - 5.5) * 72, 11, 20, 0, 0, 7); ctx.fill(); }
    flower(ctx, w / 2, h - 120, 740, 0);
    for (const s of [-1, 1]) { flower(ctx, w / 2 + s * 265, h - 120, 330, 1); flower(ctx, w / 2 + s * 270, 430, 250, 3); }
  });
  const face = mesh(new THREE.PlaneGeometry(width, height), standard({ map: tex, roughness: 0.35 }), 0, 1.15 + height / 2, 0.46);
  face.castShadow = false;
  return group(marbleMesh(parts, seed, 10), masonryMesh(stones, plasterTile({ size: 64, seed, grain: 0, stain: 0 }), { roughness: 0.3, grime: 0 }), face);
}
