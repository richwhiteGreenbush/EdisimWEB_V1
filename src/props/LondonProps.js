import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom, relief } from '../PropKit.js';
import { put, mergeParts, tintGeometry, smoothNoise3, revolve } from './LoftKit.js';
import {
  wallTile, plasterTile, masonryMesh, partsMesh, plate, opening, holedWall, archTrim, archPoints, standAt, prismoid,
} from './Masonry.js';
import { gothic } from './Gothic.js';
import { waterMaterial } from './park/Stonework.js';
import { shadeTree } from './park/Foliage.js';
import { tube } from '../models/ModelKit.js';
import { reducedMotion } from '../Settings.js';

// Big Ben & Westminster: the Elizabeth Tower, the Palace beside it, the river and the
// bridge, at about 1/2.2 life size.
//
// WHY 1/2.2: the tower is 316ft and WORLD_BOUND_RADIUS is 195, so at true size a student
// could not get far enough away to see the top -- they would need to stand 220ft back for
// it to fit a 70-degree vertical frame, and the world ends before that. At 144ft it fits
// from about 150ft. The placard states the real height, the same bargain the Colosseum makes at 1/3.
//
// THE CLOCKS TELL THE REAL TIME, the computer's own, and so does the life-size dial on the south bank.
// The `rotate` block turns things about the world's vertical axis and a clock hand turns about the axis
// through its dial, so the hands are a tick and not a program.
//
// House rules from PropKit.js apply: feet at scale 1, origin at base centre, fresh
// materials per call, seededRandom rather than Math.random.

const STONE = 0xd2bd8c;          // Anston limestone, honey-coloured
const STONE_LIT = 0xe2d1a4;
const STONE_DEEP = 0xb09a6c;     // the shadowed faces of mouldings
const STONE_DARK = 0x9a865c;
const GILT = 0xe0b23c;
const IRON_ROOF = 0x55626a;      // the cast-iron tiles of the spire and the Palace roofs
const CLOCK_BLUE = 0x1c3a78;     // Prussian blue, the original colour, put back in the last restoration
const BUS_RED = 0xc4231f;
const BOX_RED = 0xc01f22;
const BRIDGE_GREEN = 0x4d8a68;
const TARMAC = 0x55585c;

const G = gothic({ stone: STONE, lit: STONE_LIT, pale: 0xeadcb4, deep: 0x2f3f52 });
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const NONE = [0, 0, 0];
const ashlar = (seed) => wallTile({ seed, rows: 8, cols: 4, joint: 2, depth: 0.2, vary: 0.12, uneven: 0.15, grain: 0.7, size: 256 });

// ---------------------------------------------------------------------------
// 1. The clock
// ---------------------------------------------------------------------------

// The dial and the square frame round it, painted rather than modelled: 312 pieces of opal glass, gilded
// tracery, Roman numerals and a Latin inscription are a PICTURE. The frame is part of it, so the spandrels
// carry their gilding too.
function dialTexture(size = 1024) {
  return canvasTexture(size, Math.round(size * 1.14), (ctx, w, h) => {
    const blue = '#1c3a78', gold = '#e8bd4a', cx = w / 2, cy = w / 2, R = w * 0.455;
    ctx.fillStyle = '#d8c492'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = blue; ctx.fillRect(w * 0.02, w * 0.02, w * 0.96, w * 0.96);
    ctx.strokeStyle = gold; ctx.lineWidth = w * 0.012; ctx.strokeRect(w * 0.03, w * 0.03, w * 0.94, w * 0.94);
    // A gilded leaf scroll in each corner.
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.save(); ctx.translate(cx + sx * w * 0.405, cy + sy * w * 0.405); ctx.rotate(Math.atan2(sy, sx));
      ctx.fillStyle = gold;
      for (let i = -2; i <= 2; i++) { ctx.save(); ctx.rotate(i * 0.5); ctx.beginPath(); ctx.ellipse(-w * 0.035, 0, w * 0.042, w * 0.012, 0, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.beginPath(); ctx.arc(w * 0.005, 0, w * 0.017, 0, 7); ctx.fill();
      ctx.restore();
    }
    const ring = (r, width, style) => { ctx.strokeStyle = style; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); };
    ctx.fillStyle = '#f6f2e2'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ring(R, w * 0.024, gold); ring(R * 0.965, w * 0.006, blue);
    // The iron frame that holds the glass: rings, spokes and the petals in the middle.
    ctx.strokeStyle = blue; ctx.lineWidth = w * 0.004;
    for (let i = 0; i < 60; i++) {
      const a = i * Math.PI / 30;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.855, cy + Math.sin(a) * R * 0.855); ctx.lineTo(cx + Math.cos(a) * R * 0.965, cy + Math.sin(a) * R * 0.965); ctx.stroke();
    }
    ring(R * 0.855, w * 0.008, blue); ring(R * 0.6, w * 0.008, blue); ring(R * 0.56, w * 0.004, blue);
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      ctx.lineWidth = w * (i % 2 ? 0.003 : 0.005);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.12, cy + Math.sin(a) * R * 0.12); ctx.lineTo(cx + Math.cos(a) * R * 0.56, cy + Math.sin(a) * R * 0.56); ctx.stroke();
      if (i % 2) continue;
      ctx.lineWidth = w * 0.004; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R * 0.4, cy + Math.sin(a) * R * 0.4, R * 0.1, 0, 7); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) { // the bars between the numerals
      const a = (i + 0.5) * Math.PI / 6;
      ctx.lineWidth = w * 0.004; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6); ctx.lineTo(cx + Math.cos(a) * R * 0.855, cy + Math.sin(a) * R * 0.855); ctx.stroke();
    }
    // IV and not IIII, and every numeral stands with its feet toward the middle.
    ctx.fillStyle = blue; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${Math.round(w * 0.092)}px Georgia, "Times New Roman", serif`;
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(i * Math.PI / 6); ctx.scale(n.length > 3 ? 0.74 : 0.9, 1.12); ctx.fillText(n, 0, -R * 0.725 / 1.12); ctx.restore();
    });
    // "O Lord, keep safe our Queen Victoria the First", in gilded letters under every dial.
    ctx.fillStyle = blue; ctx.fillRect(w * 0.02, w * 1.0, w * 0.96, h - w * 1.02);
    ctx.fillStyle = gold;
    let px = Math.round(w * 0.05); const words = 'DOMINE SALVAM FAC REGINAM NOSTRAM VICTORIAM PRIMAM';
    do { ctx.font = `bold ${px}px Georgia, "Times New Roman", serif`; px -= 1; } while (ctx.measureText(words).width > w * 0.9 && px > 8);
    ctx.fillText(words, cx, w + (h - w) / 2);
  });
}

function dialMaterial(size) {
  const map = dialTexture(size);
  // Self-lit, because the real dials are backlit and a dial in shade is otherwise a grey disc.
  return standard({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 });
}

/** A flat hand pointing up from its boss: a long leaf with a counterweight. */
const hand = (length, width, tail) => plate([[-width * 0.4, -tail], [width * 0.4, -tail], [width * 0.5, 0], [width * 0.62, length * 0.62], [0, length], [-width * 0.62, length * 0.62], [-width * 0.5, 0]], width * 0.4);

/**
 * The hands of one or more dials as ONE mesh, moved when the minute changes. `dials` are
 * { azimuth, out, y, R }. Reduced motion changes nothing: a clock is read, not watched.
 */
function clockHands(dials, material) {
  const pieces = [];
  for (const d of dials) for (const k of [0, 1]) {
    const g = k ? hand(d.R * 0.6, d.R * 0.13, d.R * 0.16) : hand(d.R * 0.9, d.R * 0.085, d.R * 0.24);
    pieces.push({ g: g.index ? g.toNonIndexed() : g, k, d });
    pieces.push({ g: new THREE.CylinderGeometry(d.R * (0.075 - k * 0.015), d.R * (0.075 - k * 0.015), d.R * 0.05, 18).rotateX(Math.PI / 2).toNonIndexed(), k, d });
  }
  const total = pieces.reduce((n, p) => n + p.g.attributes.position.count, 0);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Matrix4(), a = new THREE.Matrix4(), v = new THREE.Vector3();
  const set = (hours, minutes) => {
    const P = geometry.attributes.position, N = geometry.attributes.normal;
    let i = 0;
    for (const { g, k, d } of pieces) {
      const angle = -(k ? (hours % 12 + minutes / 60) / 12 : minutes / 60) * Math.PI * 2;
      m.makeRotationY(d.azimuth).multiply(a.makeTranslation(0, d.y, d.out + (k ? 0 : d.R * 0.05))).multiply(a.makeRotationZ(angle));
      const p = g.attributes.position, n = g.attributes.normal;
      for (let j = 0; j < p.count; j++, i++) {
        v.fromBufferAttribute(p, j).applyMatrix4(m); P.setXYZ(i, v.x, v.y, v.z);
        v.fromBufferAttribute(n, j).transformDirection(m); N.setXYZ(i, v.x, v.y, v.z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  };
  set(10, 9);
  geometry.computeBoundingSphere();
  const hands = mesh(geometry, material);
  hands.castShadow = false;
  let shown = -1, wait = 0;
  const update = (dt) => {
    wait -= dt;
    if (wait > 0) return;
    wait = 1;
    const now = new Date(), minute = now.getHours() * 60 + now.getMinutes();
    if (minute !== shown) { shown = minute; set(now.getHours(), now.getMinutes()); }
  };
  return { mesh: hands, update };
}

// ---------------------------------------------------------------------------
// 2. The Elizabeth Tower
// ---------------------------------------------------------------------------

// A moulding right round a square tower: three stepped slabs, the middle one proudest.
function course(parts, y, half, { thick = 0.8, out = 0.4, color = STONE_LIT } = {}) {
  put(parts, prismoid(half + out * 0.4, half + out, thick * 0.4), STONE_DEEP, [0, y - thick * 0.4, 0]);
  put(parts, prismoid(half + out, half + out, thick * 0.35), color, [0, y, 0]);
  put(parts, prismoid(half + out, half + out * 0.3, thick * 0.4), color, [0, y + thick * 0.35, 0]);
}

/** One storey of Perpendicular panelling on all four faces: tall narrow blind lights between ribs. */
function panelled(parts, y, h, half, across, { inset = 0.72, windows = false } = {}) {
  const w = (half * 2 * inset) / across;
  for (let f = 0; f < 4; f++) {
    for (let i = 0; i < across; i++) {
      const x = (i - (across - 1) / 2) * w, pane = windows && i % 2 === 1;
      put(parts, standAt(new THREE.ShapeGeometry(new THREE.Shape(opening({ w: w * 0.68, h: h * 0.72, rise: w * 0.5 }, 4).map(([a, b]) => new THREE.Vector2(a, b)))), f * Math.PI / 2, half + 0.03, y + h * 0.08, 0, 0, x), pane ? 0x34465a : STONE_DEEP);
      put(parts, standAt(archTrim({ w: w * 0.68, h: h * 0.72, rise: w * 0.5 }, w * 0.1, 0.24, { n: 4 }), f * Math.PI / 2, half + 0.1, y + h * 0.08, 0, 0, x), STONE_LIT);
    }
    for (let i = 0; i <= across; i++) put(parts, standAt(box(w * 0.16, h, 0.5).translate(0, h / 2, 0), f * Math.PI / 2, half + 0.12, y, 0, 0, (i - across / 2) * w), STONE);
  }
}

export function elizabethTower({ height = 144, base = 18, seed = 3 } = {}) {
  const H = height, h2 = base / 2, parts = [], roof = [], gilt = [];
  // Off an elevation of the real tower: the masonry stops at the belfry and the top quarter is iron.
  const CLOCK = H * 0.5, CLOCK_H = H * 0.125, BELL = CLOCK + CLOCK_H, BELL_H = H * 0.075, ROOF = BELL + BELL_H;

  // --- Foot and shaft: six storeys of panelling between solid corner piers ---
  put(parts, prismoid(h2 * 1.2, h2 * 1.16, H * 0.03), STONE_DARK, NONE);
  put(parts, prismoid(h2 * 1.14, h2 * 1.02, H * 0.012), STONE, [0, H * 0.03, 0]);
  put(parts, prismoid(h2, h2 * 0.965, CLOCK - H * 0.04), STONE, [0, H * 0.04, 0]);
  const TIERS = 6, y0 = H * 0.045, tier = (CLOCK - y0) / TIERS;
  for (let t = 0; t < TIERS; t++) {
    const y = y0 + t * tier, half = h2 * (1 - 0.035 * (t + 0.5) / TIERS);
    panelled(parts, y + 0.5, tier - 0.9, half, 7, { windows: t % 2 === 1 });
    course(parts, y + tier - 0.4, half, { thick: 0.7, out: 0.55 });
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    put(parts, prismoid(base * 0.082, base * 0.075, CLOCK - H * 0.03), STONE, [sx * h2 * 0.95, H * 0.03, sz * h2 * 0.95]);
    for (let t = 0; t < TIERS; t++) put(parts, prismoid(base * 0.1, base * 0.1, 0.5), STONE_LIT, [sx * h2 * 0.95, y0 + (t + 1) * tier - 0.5, sz * h2 * 0.95]);
  }
  // The door.
  put(parts, standAt(new THREE.ShapeGeometry(new THREE.Shape(opening({ w: 3.2, h: 3.6, rise: 2 }, 6).map(([a, b]) => new THREE.Vector2(a, b)))), 0, h2 * 1.2 + 0.05, 0), 0x4a3422);
  put(parts, standAt(archTrim({ w: 3.2, h: 3.6, rise: 2 }, 0.5, 1, { n: 6 }), 0, h2 * 1.2, 0), STONE_LIT);

  // --- Clock storey, standing out over the shaft on a corbel ---
  const c2 = h2 * 1.13;
  for (let i = 0; i < 3; i++) put(parts, prismoid(h2 * (0.98 + i * 0.05), h2 * (1.02 + i * 0.05), H * 0.009), i % 2 ? STONE_LIT : STONE_DEEP, [0, CLOCK - H * 0.018 + i * H * 0.009, 0]);
  put(parts, prismoid(c2, c2, CLOCK_H), STONE, [0, CLOCK, 0]);
  const dial = CLOCK_H * 0.79, dy = CLOCK + CLOCK_H * 0.54, dials = [], face = dialMaterial(1024);
  const g = group();
  for (let f = 0; f < 4; f++) {
    const a = f * Math.PI / 2;
    const panel = mesh(standAt(new THREE.PlaneGeometry(dial, dial * 1.14).translate(0, -dial * 0.07, 0), a, c2 + 0.12, dy), face);
    panel.castShadow = false;
    g.add(panel);
    dials.push({ azimuth: a, out: c2 + 0.28, y: dy, R: dial * 0.455 });
    put(gilt, standAt(new THREE.TorusGeometry(dial * 0.462, dial * 0.013, 6, 48), a, c2 + 0.16, dy), GILT);
    // The stone frame, a row of shields over the dial, and slim shafts either side.
    for (const s of [-1, 1]) {
      put(parts, standAt(box(dial * 0.05, dial * 1.24, 0.6), a, c2 + 0.2, dy - dial * 0.05, 0, 0, s * dial * 0.53), STONE_LIT);
      put(gilt, standAt(box(dial * 0.02, dial * 1.16, 0.2), a, c2 + 0.5, dy - dial * 0.05, 0, 0, s * dial * 0.53), GILT);
    }
    for (let i = 0; i < 7; i++) put(gilt, standAt(prismoid(0.34, 0.34, 0.8), a, c2 + 0.1, dy + dial * 0.53, 0, 0, (i - 3) * dial * 0.145), i % 2 ? CLOCK_BLUE : GILT);
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    put(parts, prismoid(base * 0.075, base * 0.075, CLOCK_H + 1), STONE_LIT, [sx * c2, CLOCK - 0.5, sz * c2]);
    G.pinnacle(parts, sx * c2, CLOCK + CLOCK_H + 0.4, sz * c2, base * 0.13, H * 0.095, STONE, GILT);
  }
  course(parts, BELL, c2, { thick: 1.4, out: 0.9 });

  // --- Belfry: an arcade you can see into, with the great bell hanging behind it ---
  const b2 = h2 * 1.0, openings = Array.from({ length: 7 }, (_, i) => ({ x: (i - 3) * b2 * 0.265, y: BELL_H * 0.1, w: b2 * 0.17, h: BELL_H * 0.52, rise: b2 * 0.15 }));
  for (let f = 0; f < 4; f++) {
    const a = f * Math.PI / 2;
    put(parts, standAt(holedWall(b2 * 2 - (f % 2 ? 1.6 : 0), BELL_H, 0.8, openings, 5), a, b2 - 0.4, BELL), STONE_LIT);
    for (let i = 0; i < 8; i++) put(gilt, standAt(prismoid(0.16, 0.16, BELL_H * 0.86), a, b2 + 0.1, BELL + 0.2, 0, 0, (i - 3.5) * b2 * 0.265), GILT);
  }
  put(roof, prismoid(b2 * 0.55, b2 * 0.55, BELL_H), 0x2b2620, [0, BELL, 0]);
  put(gilt, revolve([[0.01, BELL_H * 0.86], [1.5, BELL_H * 0.84], [1.9, BELL_H * 0.6], [2.4, BELL_H * 0.32], [3.4, BELL_H * 0.14], [3.3, BELL_H * 0.1], [0.01, BELL_H * 0.12]], { segments: 24 }), 0x8a6a3a, [0, BELL, b2 * 0.55]);
  course(parts, ROOF, b2, { thick: 1.3, out: 1.1 });
  for (let f = 0; f < 4; f++) for (let i = 0; i < 11; i++) put(gilt, standAt(new THREE.OctahedronGeometry(0.34, 0).scale(0.7, 1.9, 0.7), f * Math.PI / 2, b2 + 0.8, ROOF + 1.4, 0, 0, (i - 5) * b2 * 0.19), GILT);

  // --- The iron roof, the lantern and the spire ---
  const R1 = H * 0.085, L0 = ROOF + 0.9 + R1, LH = H * 0.032, S0 = L0 + LH, SH = H * 0.985 - S0;
  put(roof, prismoid(b2 * 0.98, b2 * 0.5, R1), IRON_ROOF, [0, ROOF + 0.9, 0]);
  for (let f = 0; f < 4; f++) for (const [t, n] of [[0.1, 3], [0.52, 2]]) for (let i = 0; i < n; i++) { // dormers
    const out = b2 * (0.98 - 0.48 * t), x = (i - (n - 1) / 2) * b2 * 0.46, a = f * Math.PI / 2, y = ROOF + 0.9 + R1 * t;
    put(roof, standAt(plate([[-0.75, 0], [0.75, 0], [0.75, 1.3], [0, 2.8], [-0.75, 1.3]], 1.6), a, out - 0.4, y, 0, 0, x), 0x46525a);
    put(gilt, standAt(archTrim({ w: 0.8, h: 1.1, rise: 0.9 }, 0.2, 0.2, { n: 4 }), a, out + 0.45, y + 0.1, 0, 0, x), GILT);
  }
  const arris = (y, from, to, h) => { for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { // gilded rolls up the corners, with buds
    put(gilt, tube([[sx * from, y, sz * from], [sx * to, y + h, sz * to]], 0.17, { sides: 5, steps: 1, round: 0, straight: true }), GILT);
    for (let i = 1; i < 6; i++) { const k = from + (to - from) * i / 6; put(gilt, new THREE.OctahedronGeometry(0.3, 0), GILT, [sx * k * 1.03, y + h * i / 6, sz * k * 1.03]); }
  } };
  arris(ROOF + 0.9, b2 * 0.98, b2 * 0.5, R1);
  put(gilt, prismoid(b2 * 0.56, b2 * 0.56, 0.5), GILT, [0, L0, 0]);
  put(roof, prismoid(b2 * 0.26, b2 * 0.26, LH), 0xfff0c0, [0, L0, 0]); // the light that shines when Parliament sits
  for (let f = 0; f < 4; f++) for (let i = 0; i < 5; i++) put(gilt, standAt(prismoid(0.17, 0.17, LH), f * Math.PI / 2, b2 * 0.45, L0 + 0.3, 0, 0, (i - 2) * b2 * 0.21), GILT);
  put(gilt, prismoid(b2 * 0.58, b2 * 0.54, 0.6), GILT, [0, S0, 0]);
  put(roof, prismoid(b2 * 0.5, b2 * 0.028, SH), IRON_ROOF, [0, S0 + 0.5, 0]);
  arris(S0 + 0.5, b2 * 0.5, b2 * 0.03, SH);
  for (let f = 0; f < 4; f++) put(gilt, standAt(plate([[-0.8, 0], [0.8, 0], [0.8, 1.2], [0, 3], [-0.8, 1.2]], 0.9), f * Math.PI / 2, b2 * 0.44, S0 + 0.9), GILT);
  put(gilt, new THREE.SphereGeometry(0.62, 14, 10), GILT, [0, S0 + SH + 0.6, 0]);
  put(gilt, box(0.16, H * 0.02, 0.16), GILT, [0, H * 0.993, 0]);
  put(gilt, box(1.3, 0.16, 0.16), GILT, [0, H * 0.995, 0]);

  const clock = clockHands(dials, standard({ color: CLOCK_BLUE, roughness: 0.45, metalness: 0.2 }));
  g.add(masonryMesh(parts, ashlar(seed), { tile: 8, roughness: 0.86, bump: 0.8, grime: 0.1, foot: 8 }));
  g.add(partsMesh(roof, { roughness: 0.55, metalness: 0.25 }));
  g.add(partsMesh(gilt, { roughness: 0.34, metalness: 0.42 }));
  g.add(clock.mesh);
  g.userData.tick = { update: clock.update };
  return g;
}

/** One dial at its true size, 23 feet across, on a steel frame on the ground. It keeps the real time. */
export function greatDial({ size = 23, seed = 71 } = {}) {
  const parts = [], W = size / 0.91, y = W * 0.64 + 1;
  const panel = mesh(new THREE.PlaneGeometry(W, W * 1.14).translate(0, y - W * 0.07, 0.62), dialMaterial(2048));
  put(parts, box(W + 1.4, W * 1.14 + 1.4, 1), 0x3c4a5c, [0, y - W * 0.07, 0]);
  for (const s of [-1, 1]) {
    put(parts, box(1, W * 1.2 + 1, 1.8), 0x2f3b4a, [s * (W / 2 + 0.7), W * 0.6, 0]);
    put(parts, tube([[s * W * 0.36, W * 0.9, -0.5], [s * W * 0.36, 0.2, -7]], 0.34, { sides: 8, steps: 1, round: 0, straight: true }), 0x2f3b4a);
    put(parts, box(1.8, 0.5, 9), 0x77736a, [s * W * 0.36, 0.25, -3.6]);
  }
  put(parts, new THREE.TorusGeometry(size * 0.502, size * 0.013, 8, 72), GILT, [0, y, 0.66]);
  const clock = clockHands([{ azimuth: 0, out: 0.95, y, R: size / 2 }], standard({ color: CLOCK_BLUE, roughness: 0.4, metalness: 0.2 }));
  const g = group(panel, partsMesh(parts, { roughness: 0.5, metalness: 0.25, ...relief('metal', { seed, repeat: 3, strength: 0.2 }) }), clock.mesh);
  g.userData.tick = { update: clock.update };
  return g;
}

// ---------------------------------------------------------------------------
// 3. The Palace of Westminster
// ---------------------------------------------------------------------------

/** An eight-sided turret with a domed cap and a gilded vane. */
function turret(parts, gilt, x, y, z, r, h) {
  put(parts, prismoid(r, r, h, 8), STONE, [x, y, z]);
  for (let k = 0; k < 8; k++) for (const t of [0.12, 0.42, 0.7]) put(parts, standAt(archTrim({ w: r * 0.42, h: h * 0.17, rise: r * 0.34 }, r * 0.07, 0.2, { n: 4 }), k * Math.PI / 4, r + 0.03, y + h * t, x, z), STONE_LIT);
  for (const t of [0.08, 0.38, 0.67, 1]) put(parts, prismoid(r * 1.12, r * 1.12, 0.5, 8), STONE_LIT, [x, y + h * t, z]);
  put(parts, revolve([[0.01, r * 2.6], [r * 0.16, r * 2.2], [r * 0.5, r * 1.6], [r * 0.95, r * 0.9], [r * 1.02, r * 0.3], [r * 0.9, 0], [0.01, 0]], { segments: 16 }), STONE_DEEP, [x, y + h + 0.4, z]);
  put(gilt, new THREE.CylinderGeometry(0.07, 0.07, r * 1.4, 6), GILT, [x, y + h + r * 3.4, z]);
  put(gilt, new THREE.SphereGeometry(0.22, 8, 6), GILT, [x, y + h + r * 2.9, z]);
  put(gilt, plate([[0, 0], [r * 0.7, 0.25], [0, 0.6]], 0.08), GILT, [x, y + h + r * 3.6, z]);
}

// A run of the river front: a repeating bay of tall windows, carved panels and pinnacles under an iron
// roof. The real building is 873ft of almost exactly the same bay over and over, and that repetition IS
// its character.
export function westminsterWing({ bays = 9, bayWidth = 11, height = 40, depth = 26, seed = 12 } = {}) {
  const parts = [], gilt = [], W = bays * bayWidth, H = height, d2 = depth / 2, rng = seededRandom(seed);
  put(parts, box(W, H, depth), STONE, [0, H / 2, 0]);
  for (const [y, h, o] of [[0, H * 0.06, 0.9], [H * 0.06, H * 0.02, 0.5], [H * 0.29, H * 0.02, 0.45], [H * 0.72, H * 0.02, 0.45], [H * 0.985, H * 0.03, 0.8]]) put(parts, box(W + o * 2, h, depth + o * 2), y ? STONE_LIT : STONE_DARK, [0, y + h / 2, 0]);
  for (const f of [0, Math.PI]) for (let b = 0; b < bays; b++) {
    const x = (b - (bays - 1) / 2) * bayWidth, front = f === 0, w = bayWidth * 0.62;
    G.tracery(parts, null, { w, h: H * 0.13, azimuth: f, out: d2, y: H * 0.1, x, open: true, lights: front ? 3 : 1, rise: w * 0.18, eye: false, thick: 0.4 });
    G.tracery(parts, null, { w, h: H * 0.3, azimuth: f, out: d2, y: H * 0.36, x, open: true, lights: front ? 4 : 2, rise: w * 0.3, bars: front ? 2 : 1, eye: false, thick: 0.45 });
    G.tracery(parts, null, { w, h: H * 0.11, azimuth: f, out: d2, y: H * 0.77, x, open: true, lights: front ? 3 : 1, rise: w * 0.18, eye: false, thick: 0.4 });
    if (front) for (let i = 0; i < 4; i++) { // carved shields in the bands between the windows
      put(parts, standAt(prismoid(w * 0.09, w * 0.09, 0.4).rotateX(Math.PI / 2), 0, d2, H * 0.325, 0, 0, x + (i - 1.5) * w * 0.25), rng() > 0.5 ? STONE_LIT : STONE_DEEP);
      put(parts, standAt(prismoid(w * 0.09, w * 0.09, 0.4).rotateX(Math.PI / 2), 0, d2, H * 0.745, 0, 0, x + (i - 1.5) * w * 0.25), STONE_LIT);
    }
  }
  for (const f of [0, Math.PI]) for (let b = 1; b < bays; b++) { // the eight-sided shaft between bays, and its pinnacle
    const x = (b - bays / 2) * bayWidth, z = (d2 + 0.5) * (f ? -1 : 1);
    put(parts, prismoid(bayWidth * 0.085, bayWidth * 0.08, H * 1.02, 8), STONE, [x, 0, z]);
    for (const t of [0.3, 0.73, 1.0]) put(parts, prismoid(bayWidth * 0.11, bayWidth * 0.11, 0.6, 8), STONE_LIT, [x, H * t, z]);
    if (!f) put(parts, box(bayWidth * 0.1, H * 0.07, 0.5), STONE_DEEP, [x, H * 0.55, z + bayWidth * 0.08]);
    G.pinnacle(parts, x, H * 1.02, z, bayWidth * 0.13, H * 0.2, STONE, GILT);
  }
  for (const f of [0, Math.PI]) G.balustrade(parts, W, f, d2 + 0.4, H * 1.01, 0, 0, 1.9);
  for (const s of [-1, 1]) {
    for (const q of [-0.25, 0.25]) G.tracery(parts, null, { w: depth * 0.2, h: H * 0.34, azimuth: s * Math.PI / 2, out: W / 2, y: H * 0.36, x: q * depth, open: true, lights: 2, bars: 1, rise: depth * 0.06, eye: false });
    for (const q of [-1, 1]) turret(parts, gilt, s * W / 2, 0, q * d2, bayWidth * 0.2, H * 1.2);
  }
  // Steep iron roof, with cresting along the ridge and slim ventilators.
  const roof = [], rise = H * 0.26;
  put(roof, plate([[-d2 + 0.6, 0], [d2 - 0.6, 0], [2, rise], [-2, rise]], W - 1.5).rotateY(Math.PI / 2), IRON_ROOF, [0, H + 0.6, 0]);
  for (let i = 0; i <= W / 2.6; i++) put(roof, box(0.35, 1.1, 0.35), 0x3f4a52, [-W / 2 + 1 + i * 2.6, H + rise + 1, 0]);
  put(roof, box(W - 2, 0.3, 0.5), 0x3f4a52, [0, H + rise + 0.8, 0]);
  for (const s of [-1, 1]) for (let i = 1; i < W / 3; i++) put(roof, box(0.22, Math.hypot(rise, d2 - 2.6), 0.22), 0x4a565e, [-W / 2 + i * 3, H + 0.7 + rise / 2, s * (d2 + 1.4) / 2], [-s * Math.atan2(d2 - 2.6, rise), 0, 0]);
  for (const k of [-0.3, 0, 0.3]) { put(roof, prismoid(1.5, 1.3, 5, 8), 0x4a565e, [k * W, H + rise, 0]); put(roof, prismoid(1.7, 0.05, 6, 8), IRON_ROOF, [k * W, H + rise + 5, 0]); }
  return group(
    masonryMesh(parts, ashlar(seed), { tile: 8, roughness: 0.86, bump: 0.8, grime: 0.1, foot: 6 }),
    partsMesh(roof, { roughness: 0.55, metalness: 0.2 }), partsMesh(gilt, { roughness: 0.34, metalness: 0.42 }),
  );
}

// The Victoria Tower, at the other end of the Palace and seven feet taller than the clock tower: massive and square,
// with a turret at each corner, a flagstaff, and the Union flag flying from it.
export function victoriaTower({ height = 88, base = 22, seed = 19 } = {}) {
  const parts = [], gilt = [], H = height * 0.8, h2 = base / 2;
  put(parts, prismoid(h2 * 1.1, h2 * 1.08, H * 0.04), STONE_DARK, NONE);
  put(parts, prismoid(h2, h2 * 0.985, H * 0.96), STONE, [0, H * 0.04, 0]);
  for (const t of [0.34, 0.42, 0.68, 0.96]) course(parts, H * t, h2 * 0.99, { thick: 1, out: 0.6 });
  for (let f = 0; f < 4; f++) {
    const a = f * Math.PI / 2;
    // The great arch at the foot, then two storeys of tall windows with panels between.
    G.tracery(parts, null, { w: base * 0.42, h: H * 0.17, azimuth: a, out: h2 * 1.03, y: H * 0.02, open: true, lights: 1, rise: base * 0.26, eye: false, thick: 1.1 });
    for (let i = 0; i < 7; i++) put(parts, standAt(archTrim({ w: base * 0.09, h: H * 0.035, rise: base * 0.05 }, 0.2, 0.4, { n: 4 }), a, h2 * 0.99, H * 0.36, 0, 0, (i - 3) * base * 0.115), STONE_LIT);
    for (const y of [0.45, 0.71]) for (const k of [-1, 0, 1]) G.tracery(parts, null, { w: base * 0.2, h: H * 0.17, azimuth: a, out: h2 * 0.99, y: H * y, x: k * base * 0.27, open: true, lights: 2, bars: 2, rise: base * 0.13, thick: 0.6 });
    G.balustrade(parts, base * 0.86, a, h2 * 0.99, H * 0.985, 0, 0, H * 0.035);
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) turret(parts, gilt, sx * h2, 0, sz * h2, base * 0.115, H * 1.07);
  put(parts, prismoid(h2 * 0.7, 0.8, H * 0.05), IRON_ROOF, [0, H, 0]);
  put(gilt, new THREE.CylinderGeometry(0.14, 0.34, height - H, 10), 0xeee8d8, [0, (height + H) / 2, 0]);
  put(gilt, new THREE.SphereGeometry(0.5, 12, 8), GILT, [0, height, 0]);
  const flag = unionFlag(base * 0.52);
  flag.mesh.position.set(0.3, height - base * 0.3, 0);
  const g = group(masonryMesh(parts, ashlar(seed), { tile: 8, roughness: 0.86, bump: 0.8, grime: 0.1, foot: 8 }), partsMesh(gilt, { roughness: 0.4, metalness: 0.35 }), flag.mesh);
  g.userData.tick = { update: flag.update };
  return g;
}

/** The Union flag, twice as long as it is tall, moving in the wind. */
function unionFlag(length) {
  const map = canvasTexture(512, 256, (ctx, w, h) => {
    const cross = (width, style, shift = 0) => { ctx.strokeStyle = style; ctx.lineWidth = width; for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(0, s > 0 ? shift : h + shift); ctx.lineTo(w, s > 0 ? h + shift : shift); ctx.stroke(); } };
    ctx.fillStyle = '#1b2f7a'; ctx.fillRect(0, 0, w, h);
    cross(h / 5, '#ffffff'); cross(h / 15, '#c8202f', h / 40);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(w / 2 - h / 6, 0, h / 3, h); ctx.fillRect(0, h / 3, w, h / 3);
    ctx.fillStyle = '#c8202f'; ctx.fillRect(w / 2 - h / 10, 0, h / 5, h); ctx.fillRect(0, h / 2 - h / 10, w, h / 5);
  });
  const g = new THREE.PlaneGeometry(length, length / 2, 14, 4).translate(length / 2, 0, 0), p = g.attributes.position;
  p.setUsage(THREE.DynamicDrawUsage);
  const pose = (t) => { for (let i = 0; i < p.count; i++) { const x = p.getX(i) / length; p.setZ(i, Math.sin(x * 7 - t * 4) * length * 0.05 * x); } p.needsUpdate = true; };
  pose(0);
  const m = mesh(g, standard({ map, side: THREE.DoubleSide, roughness: 0.8 }));
  let t = 0;
  return { mesh: m, update(dt) { if (reducedMotion()) return; t += dt; pose(t); } };
}

// ---------------------------------------------------------------------------
// 4. The river and what crosses it
// ---------------------------------------------------------------------------

// Westminster Bridge: a flat roadway on low iron arches between stone piers, painted green, with a pierced
// parapet and a three-armed lamp over every pier. It is one slab with the arches cut right through it, so
// the vaults, the faces and the road cannot come apart. `span` is the level part; a ramp runs down from
// each end to the ground, `ramp` feet long.
export function westminsterBridge({ span = 130, width = 26, arches = 5, deckY = 5, seed = 27, ramp = 0 } = {}) {
  const parts = [], iron = [], glow = [], bay = span / arches, w2 = width / 2, L = span / 2 + ramp;
  const holes = Array.from({ length: arches }, (_, a) => ({ x: (a - (arches - 1) / 2) * bay, y: -0.02, w: bay * 0.86, h: deckY * 0.22, rise: deckY * 0.56 }));
  const outline = ramp ? [[-L, -0.3], [-span / 2, -0.3]] : [[-span / 2, -0.3]];
  for (const o of holes) outline.push([o.x - o.w / 2, -0.3], ...archPoints(o.w / 2, o.rise, 14).map(([x, y]) => [o.x + x, o.h + y]), [o.x + o.w / 2, -0.3]);
  outline.push([span / 2, -0.3], ...(ramp ? [[L, -0.3], [L, 0.1]] : []), [span / 2, deckY - 0.6], [-span / 2, deckY - 0.6], ...(ramp ? [[-L, 0.1]] : []));
  put(iron, plate(outline, width), BRIDGE_GREEN);
  const incline = Math.atan2(deckY - 0.7, ramp || 1), run = Math.hypot(deckY - 0.7, ramp);
  // Everything that runs along the bridge is laid in three pieces: ramp, level, ramp.
  const along = (list, y, z, h, d, color, over = 0) => {
    put(list, box(span + over, h, d), color, [0, deckY + y, z]);
    if (ramp) for (const s of [-1, 1]) put(list, box(run, h, d), color, [s * (span / 2 + ramp / 2), deckY / 2 + 0.35 + y, z], [0, 0, -s * incline]);
  };
  along(parts, -0.35, 0, 0.5, width - 6, TARMAC);
  for (const s of [-1, 1]) {
    along(parts, -0.2, s * (w2 - 1.6), 0.8, 3.4, 0xb9b2a2);
    along(iron, -0.9, s * (w2 + 0.3), 0.7, 0.9, 0x5f9c78);
    along(iron, 3.1, s * (w2 + 0.1), 0.35, 0.8, 0x5f9c78);
    along(iron, 0.5, s * (w2 + 0.1), 0.35, 0.5, BRIDGE_GREEN);
    const n = Math.round(span / 2);
    for (let i = 0; i < n; i++) put(iron, standAt(archTrim({ w: 1.25, h: 1.05, rise: 0.95 }, 0.16, 0.3, { n: 5 }), 0, s * (w2 + 0.1), deckY + 0.65, 0, 0, (i - (n - 1) / 2) * 2), BRIDGE_GREEN);
    if (ramp) for (const e of [-1, 1]) for (let i = 0; i < ramp / 2; i++) { const u = (i + 0.5) / (ramp / 2); put(iron, box(0.3, 2.7, 0.3), BRIDGE_GREEN, [e * (span / 2 + u * ramp), deckY - u * (deckY - 0.7) + 1.4, s * (w2 + 0.1)]); }
    for (const o of holes) {
      put(iron, standAt(archTrim(o, 0.5, 0.5, { n: 14 }), 0, s * (w2 + 0.15)), 0x6fae88);
      for (const k of [-1, 1]) { // tracery in the corner over each springing
        put(iron, standAt(new THREE.TorusGeometry(deckY * 0.12, 0.13, 6, 16), 0, s * (w2 + 0.1), deckY * 0.68, 0, 0, o.x + k * bay * 0.4), 0x6fae88);
        put(iron, standAt(new THREE.CircleGeometry(deckY * 0.1, 14).rotateY(s < 0 ? Math.PI : 0), 0, s * (w2 + 0.03), deckY * 0.68, 0, 0, o.x + k * bay * 0.4), GILT);
      }
    }
    for (let a = 0; a <= arches; a++) { // piers with a cutwater, and a lamp on each
      const x = (a - arches / 2) * bay, z = s * (w2 + 0.4);
      put(parts, prismoid(bay * 0.085, bay * 0.075, deckY + 0.4, 8), 0xa59d8c, [x, 0, z]);
      put(parts, prismoid(bay * 0.1, bay * 0.1, 0.5, 8), 0xc4bcaa, [x, deckY + 0.3, z]);
      put(iron, prismoid(bay * 0.055, bay * 0.05, 3.4, 8), BRIDGE_GREEN, [x, deckY + 0.7, z]);
      put(iron, tube([[x, deckY + 4, z], [x, deckY + 9, z]], [0.2, 0.12], { sides: 8, steps: 2, round: 0, straight: true }), 0x2f5a44);
      for (const k of [-1, 0, 1]) {
        if (k) put(iron, tube([[x, deckY + 7.4, z], [x + k * 0.7, deckY + 7.2, z], [x + k * 1.15, deckY + 7.9, z]], 0.09, { sides: 6, steps: 6, round: 0 }), 0x2f5a44);
        const lx = x + k * 1.15, ly = deckY + (k ? 7.9 : 9);
        put(glow, prismoid(0.24, 0.38, 0.9, 6), 0xfff2cc, [lx, ly, z]);
        put(iron, prismoid(0.46, 0.05, 0.5, 6), 0x2f5a44, [lx, ly + 0.9, z]);
      }
    }
  }
  for (let i = 0; i < span / 7; i++) put(parts, box(3.4, 0.06, 0.32), 0xf2f0e6, [-span / 2 + 3 + i * 7, deckY - 0.07, 0]);
  return group(
    masonryMesh(parts, plasterTile({ seed, size: 256, grain: 0.5, stain: 0.2 }), { tile: 9, roughness: 0.92, grime: 0.06 }),
    partsMesh(iron, { roughness: 0.5, metalness: 0.15 }),
    partsMesh(glow, { roughness: 0.3, emissive: 0xffe2a0, emissiveIntensity: 0.35 }),
  );
}

// A stretch of the Thames: opaque, the grey-green of a tidal river, darker down the middle, sliding slowly
// downstream.
export function thamesWater({ width = 300, depth = 120, seed = 31 } = {}) {
  const nx = Math.round(width / 6), nz = Math.round(depth / 6), g = new THREE.PlaneGeometry(width, depth, nx, nz).rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 26, p.getZ(i) / 17);
  tintGeometry(g, (v) => {
    const edge = Math.abs(v.z) / (depth / 2), k = 0.72 + 0.3 * edge * edge + (smoothNoise3(v.x * 0.02 + seed, 0, v.z * 0.07) - 0.5) * 0.3;
    return [k * 0.86, k, k * 0.96];
  });
  const material = Object.assign(waterMaterial({ color: 0x8fb4ae, roughness: 0.2 }), { vertexColors: true });
  const water = mesh(g, material, 0, 0.05, 0);
  water.castShadow = false;
  const out = group(water);
  out.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    material.map.offset.x = (material.map.offset.x - dt * 0.03) % 1;
    material.bumpMap.offset.x = material.map.offset.x;
  } };
  return out;
}

// The granite river wall: a sloping face, a rounded coping, and bronze lions' heads holding the mooring
// rings on the river side, which is local +Z.
export function embankmentWall({ length = 120, height = 4.2, seed = 61 } = {}) {
  const parts = [], bronze = [], n = Math.max(1, Math.round(length / 15)), step = length / n;
  put(parts, plate([[-1.2, 0], [1.6, 0], [1.05, height * 0.88], [-1, height * 0.88]], length).rotateY(-Math.PI / 2).rotateY(Math.PI), 0xb3ab9a);
  put(parts, plate([[-1.4, 0], [1.4, 0], [1.4, height * 0.09], [0.8, height * 0.17], [-0.8, height * 0.17], [-1.4, height * 0.09]], length).rotateY(Math.PI / 2), 0xcdc5b3, [0, height * 0.86, 0]);
  for (let i = 0; i <= n; i++) {
    const x = -length / 2 + i * step;
    put(parts, box(2.2, height * 1.16, 3), 0xc0b8a6, [Math.max(-length / 2 + 1.1, Math.min(length / 2 - 1.1, x)), height * 0.58, 0]);
    if (i === n) break;
    const at = [x + step / 2, height * 0.56, 1.35];
    put(bronze, new THREE.SphereGeometry(0.62, 14, 10), 0x4f6a52, at, NONE, { scale: [1, 1.05, 0.6] });
    put(bronze, new THREE.TorusGeometry(0.62, 0.24, 8, 14), 0x3f5842, at); // the mane
    put(bronze, new THREE.SphereGeometry(0.3, 10, 8), 0x5f7d62, [at[0], at[1] - 0.18, at[2] + 0.42]);
    for (const s of [-1, 1]) put(bronze, new THREE.SphereGeometry(0.09, 8, 6), 0x1f2a22, [at[0] + s * 0.24, at[1] + 0.14, at[2] + 0.38]);
    put(bronze, new THREE.TorusGeometry(0.52, 0.09, 8, 20), 0x3a3f3a, [at[0], at[1] - 0.72, at[2] + 0.4]);
  }
  return group(masonryMesh(parts, wallTile({ seed, rows: 4, cols: 3, joint: 3, depth: 0.3, vary: 0.12, size: 256 }), { tile: 7, roughness: 0.92, grime: 0.12 }), partsMesh(bronze, { roughness: 0.5, metalness: 0.35 }));
}

/**
 * A floating walkway shaped like a U: out from the bank, along, and back. The origin is the middle of its
 * landward side and it reaches `reach` feet toward local -Z. Three landings, at the corners and halfway.
 */
export function thamesPier({ width = 78, reach = 60, walk = 12, landing = 20, top = 1, seed = 81 } = {}) {
  const parts = [], rail = [], rng = seededRandom(seed), hw = width / 2, w2 = walk / 2, l2 = landing / 2;
  const deck = (x0, x1, z0, z1, across) => {
    put(parts, box(x1 - x0, 0.5, z1 - z0), 0x4a4640, [(x0 + x1) / 2, top - 0.42, (z0 + z1) / 2]);
    const long = across ? z1 - z0 : x1 - x0, n = Math.round((across ? x1 - x0 : z1 - z0) / 0.9), step = (across ? x1 - x0 : z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const at = (across ? x0 : z0) + (i + 0.5) * step, tone = new THREE.Color(0xa98f6c).multiplyScalar(0.84 + rng() * 0.3).getHex();
      put(parts, across ? box(step * 0.93, 0.2, long) : box(long, 0.2, step * 0.93), tone, across ? [at, top - 0.1, (z0 + z1) / 2] : [(x0 + x1) / 2, top - 0.1, at]);
    }
  };
  for (const s of [-1, 1]) deck(s * hw - w2, s * hw + w2, -reach + l2, 0, false);
  for (const x of [-hw, 0, hw]) deck(x - l2, x + l2, -reach - l2, -reach + l2, true);
  for (const s of [-1, 1]) deck(s < 0 ? -hw + l2 : l2, s < 0 ? -l2 : hw - l2, -reach - w2, -reach + w2, true);
  // The outline is walked once, posts and two ropes along it, skipping the two landward ends.
  const zn = -reach + l2, zf = -reach - l2, a = -reach - w2, b = -reach + w2;
  const outer = [[-hw - w2, 0], [-hw - w2, zn], [-hw - l2, zn], [-hw - l2, zf], [-hw + l2, zf], [-hw + l2, a], [-l2, a], [-l2, zf], [l2, zf], [l2, a], [hw - l2, a], [hw - l2, zf], [hw + l2, zf], [hw + l2, zn], [hw + w2, zn], [hw + w2, 0]];
  const inner = [[-hw + w2, 0], [-hw + w2, zn], [-hw + l2, zn], [-hw + l2, b], [-l2, b], [-l2, zn], [l2, zn], [l2, b], [hw - l2, b], [hw - l2, zn], [hw - w2, zn], [hw - w2, 0]];
  for (const line of [outer, inner]) for (let i = 0; i + 1 < line.length; i++) {
    const [x0, z0] = line[i], [x1, z1] = line[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 8));
    for (let k = 0; k < n; k++) {
      const p = [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n], q = [x0 + (x1 - x0) * (k + 1) / n, z0 + (z1 - z0) * (k + 1) / n];
      put(rail, new THREE.CylinderGeometry(0.13, 0.15, 3.1, 8), 0xf2efe6, [p[0], top + 1.4, p[1]]);
      put(rail, new THREE.SphereGeometry(0.2, 8, 6), 0xc4231f, [p[0], top + 3, p[1]]);
      for (const h of [1.5, 2.7]) put(rail, tube([[p[0], top + h, p[1]], [(p[0] + q[0]) / 2, top + h - 0.22, (p[1] + q[1]) / 2], [q[0], top + h, q[1]]], 0.055, { sides: 5, steps: 4, round: 0 }), 0xe0d3b0);
    }
  }
  // Piles that hold it still while the tide lifts it, and a life ring at each landing.
  for (const [x, z] of [[-hw - l2 - 0.8, zf - 0.8], [hw + l2 + 0.8, zf - 0.8], [-l2 - 0.8, zf - 0.8], [l2 + 0.8, zf - 0.8], [-hw - w2 - 0.8, -8], [hw + w2 + 0.8, -8]]) {
    put(rail, new THREE.CylinderGeometry(0.65, 0.7, 9, 14), 0x4d4a44, [x, 3.5, z]);
    put(rail, new THREE.ConeGeometry(0.85, 0.8, 14), 0xf2efe6, [x, 8.4, z]);
  }
  for (const [x, z] of [[-hw + l2, zf], [hw + l2, zf]]) for (let k = 0; k < 4; k++) put(rail, new THREE.TorusGeometry(0.8, 0.22, 8, 8, Math.PI / 2).rotateZ(k * Math.PI / 2), k % 2 ? 0xf4f1e8 : 0xd8321f, [x - 1.4, top + 1.9, z + 0.24]);
  return group(masonryMesh(parts, plasterTile({ seed, size: 128, grain: 0.4, stain: 0 }), { tile: 6, roughness: 0.9, grime: 0.06 }), partsMesh(rail, { roughness: 0.6 }));
}

// ---------------------------------------------------------------------------
// 5. The street
// ---------------------------------------------------------------------------

// A K6 telephone box, the red box everybody knows: a door and two sides of glass in eight rows, three panes to a
// row with a wide one in the middle, TELEPHONE on opal glass, a gilded crown, and a shallow dome that makes
// a curved pediment over each side.
export function phoneBox({ height = 8.2, width = 3 } = {}) {
  const parts = [], sign = [], W = width, h2 = W / 2, H = height, body = H * 0.8, inside = [];
  const RED = BOX_RED, LIT = 0xd8322e;
  put(parts, prismoid(h2 * 1.06, h2 * 1.06, H * 0.04), 0x54504a, NONE);
  put(parts, prismoid(h2 * 1.02, h2, H * 0.05), RED, [0, H * 0.04, 0]);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    put(parts, box(W * 0.13, body, W * 0.13), RED, [sx * W * 0.435, H * 0.09 + body / 2, sz * W * 0.435]);
    put(parts, new THREE.CylinderGeometry(W * 0.03, W * 0.03, body * 0.94, 8), LIT, [sx * W * 0.5, H * 0.1 + body / 2, sz * W * 0.5]);
  }
  const y0 = H * 0.13, rows = 8, rowH = (body * 0.86) / rows, wide = W * 0.74;
  for (let f = 0; f < 4; f++) {
    const a = f * Math.PI / 2;
    put(parts, standAt(box(wide, H * 0.05, 0.16), a, h2 * 0.9, H * 0.11), RED);
    if (f === 2) { put(parts, standAt(box(wide, body, 0.16), a, h2 * 0.9, H * 0.09 + body / 2), RED); }
    else {
      for (let r = 0; r <= rows; r++) put(parts, standAt(box(wide, 0.09, 0.14), a, h2 * 0.9, y0 + r * rowH), RED);
      for (const x of [-0.5, -0.31, 0.31, 0.5]) put(parts, standAt(box(Math.abs(x) > 0.4 ? 0.16 : 0.07, rows * rowH, 0.16), a, h2 * 0.9, y0 + rows * rowH / 2, 0, 0, x * wide), RED);
    }
    if (f === 0) put(parts, standAt(box(0.08, 0.5, 0.14), a, h2 * 0.9 + 0.14, H * 0.42, 0, 0, wide * 0.44), 0xd8d2c0);
    // The sign, the crown over it, and the rounded pediment.
    put(parts, standAt(box(W * 0.86, H * 0.075, 0.2), a, h2 * 0.94, H * 0.875), RED);
    put(sign, standAt(new THREE.PlaneGeometry(W * 0.72, H * 0.048), a, h2 * 0.94 + 0.12, H * 0.875), 0xffffff);
    put(parts, standAt(plate([[-h2 * 0.96, 0], [h2 * 0.96, 0], [h2 * 0.96, H * 0.01], ...archPoints(h2 * 0.96, H * 0.055, 14).reverse().slice(1, -1).map(([x, y]) => [x, y + H * 0.01]), [-h2 * 0.96, H * 0.01]], 0.24), a, h2 * 0.9, H * 0.915), RED);
    put(parts, standAt(new THREE.SphereGeometry(W * 0.05, 10, 8), a, h2 * 0.94 + 0.08, H * 0.945), GILT);
    for (const k of [-1, 0, 1]) put(parts, standAt(new THREE.OctahedronGeometry(W * 0.022, 0), a, h2 * 0.94 + 0.1, H * 0.945 + W * (k ? 0.05 : 0.065), 0, 0, k * W * 0.035), GILT);
  }
  put(parts, prismoid(h2 * 0.98, h2 * 0.98, H * 0.02), RED, [0, H * 0.905, 0]);
  const dome = new THREE.PlaneGeometry(h2 * 1.9, h2 * 1.9, 14, 14).rotateX(-Math.PI / 2), p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (h2 * 0.95), v = p.getZ(i) / (h2 * 0.95); p.setY(i, H * 0.065 * (2 - u * u - v * v) * 0.95); }
  dome.computeVertexNormals();
  put(parts, dome, RED, [0, H * 0.922, 0]);
  // What is inside: a back board, the telephone and its handset.
  put(inside, box(W * 0.82, body * 0.97, 0.1), 0x565b60, [0, H * 0.09 + body / 2, -h2 * 0.8]);
  put(inside, box(W * 0.5, H * 0.3, 0.08), 0xd9d6c8, [0, H * 0.52, -h2 * 0.74]);
  put(inside, box(W * 0.3, H * 0.13, 0.4), 0x17181a, [0, H * 0.54, -h2 * 0.68]);
  put(inside, new THREE.CylinderGeometry(W * 0.075, W * 0.075, 0.06, 18).rotateX(Math.PI / 2), 0xd8d2c0, [W * 0.03, H * 0.55, -h2 * 0.53]);
  put(inside, tube([[-W * 0.13, H * 0.58, -h2 * 0.5], [-W * 0.17, H * 0.54, -h2 * 0.44], [-W * 0.13, H * 0.5, -h2 * 0.5]], 0.075, { sides: 8, steps: 8, round: 2 }), 0x17181a);
  const words = canvasTexture(512, 104, (ctx, w, h) => {
    ctx.fillStyle = '#fffbe9'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#161616'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '600 76px Georgia, "Times New Roman", serif'; ctx.fillText('TELEPHONE', w / 2, h * 0.54, w * 0.92);
  });
  const glass = mesh(box(W * 0.8, rows * rowH, W * 0.8), standard({ color: 0xcfe4ea, transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.1, depthWrite: false }), 0, y0 + rows * rowH / 2, 0);
  glass.castShadow = false;
  return group(
    partsMesh([...parts, ...inside], { roughness: 0.36, metalness: 0.08 }),
    mesh(mergeParts(sign), standard({ map: words, emissive: 0xffffff, emissiveMap: words, emissiveIntensity: 0.4 })), glass,
  );
}

// A Routemaster: the open platform at the back, the half cab beside its bonnet at the front, two rows of
// windows and the cream band between them. It faces +Z, the driver on its right.
export function routemaster({ length = 13, width = 5.2, height = 7.6 } = {}) {
  const parts = [], glass = [], L = length, W = width, H = height, r = H * 0.125, floor = r * 0.95, mid = floor + (H - floor) * 0.49;
  const panel = (w, h, d, color, x, y, z, round = 0.18) => { // a box with rounded edges along its length
    const c = Math.min(round, w / 2.1, h / 2.1), s = new THREE.Shape();
    s.moveTo(-w / 2 + c, -h / 2); s.lineTo(w / 2 - c, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + c); s.lineTo(w / 2, h / 2 - c); s.quadraticCurveTo(w / 2, h / 2, w / 2 - c, h / 2); s.lineTo(-w / 2 + c, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - c); s.lineTo(-w / 2, -h / 2 + c); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + c, -h / 2);
    const b = Math.min(c, d * 0.12);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.9, bevelOffset: -b * 0.9, bevelSegments: 3, curveSegments: 5 });
    put(parts, g.translate(0, 0, -d / 2 + b), color, [x, y, z]);
  };
  const plat = L * 0.15, nose = L * 0.12;
  // Lower deck, cab and bonnet; then the upper deck over all of it, with a domed roof.
  panel(W, mid - floor, L - plat - nose, BUS_RED, 0, (mid + floor) / 2, (plat - nose) / 2);
  panel(W * 0.52, mid - floor, nose * 1.5, BUS_RED, -W * 0.24, (mid + floor) / 2, L / 2 - nose * 0.75);
  panel(W * 0.42, (mid - floor) * 0.56, nose * 1.3, BUS_RED, W * 0.24, floor + (mid - floor) * 0.28, L / 2 - nose * 0.66, 0.35);
  panel(W, H * 0.93 - mid, L * 0.985, BUS_RED, 0, (H * 0.93 + mid) / 2, 0, 0.3);
  put(parts, new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0xb51f1c, [0, H * 0.915, 0], NONE, { scale: [W * 0.49, H * 0.085, L * 0.485] });
  for (const y of [mid - 0.02, H * 0.935]) panel(W * 1.015, H * 0.026, L * 0.99, 0xf0e4c0, 0, y, 0, 0.05);
  // The open platform: floor, the stair bulkhead behind the driver's side, the white pole.
  put(parts, box(W * 0.96, 0.18, plat), 0x6d5a44, [0, floor * 0.72, -L / 2 + plat / 2]);
  put(parts, box(W * 0.42, mid - floor * 0.7, plat * 0.94), BUS_RED, [-W * 0.28, (mid + floor * 0.7) / 2, -L / 2 + plat * 0.5]);
  put(parts, new THREE.CylinderGeometry(0.07, 0.07, mid - floor * 0.7, 8), 0xf6f2e6, [W * 0.42, (mid + floor * 0.7) / 2, -L / 2 + 0.3]);
  put(parts, box(W * 0.5, mid - floor, 0.06), 0x8a6a4a, [W * 0.2, (mid + floor) / 2, -L / 2 + plat - 0.02]);
  // Windows, each in a pale rubber frame.
  const pane = (w, h, x, y, z, turn = 0) => {
    put(parts, box(w + 0.1, h + 0.1, 0.05).rotateY(turn), 0xe8dcc0, [x, y, z]);
    put(glass, box(w, h, 0.09).rotateY(turn), 0x34495c, [x, y, z]);
  };
  const lowY = floor + (mid - floor) * 0.66, topY = mid + (H * 0.93 - mid) * 0.52, wh = (mid - floor) * 0.42;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) pane(L * 0.115, wh, s * (W / 2 + 0.01), lowY, -L / 2 + plat + L * (0.09 + i * 0.133), Math.PI / 2);
    for (let i = 0; i < 6; i++) pane(L * 0.128, wh, s * (W / 2 + 0.01), topY, -L * 0.37 + i * L * 0.148, Math.PI / 2);
  }
  for (const k of [-1, 1]) pane(W * 0.42, wh, k * W * 0.23, topY, L * 0.4925);
  pane(W * 0.4, wh * 0.95, -W * 0.24, lowY + 0.05, L / 2 + 0.01);
  pane(W * 0.36, wh * 0.9, W * 0.24, lowY + 0.05, L / 2 - nose + 0.01);
  pane(nose * 0.9, wh * 0.9, -W * 0.5 - 0.01, lowY, L / 2 - nose * 0.75, Math.PI / 2);
  pane(W * 0.6, wh, 0, topY, -L * 0.4925);
  // Radiator, lights, bumper and number plate.
  put(parts, box(W * 0.3, (mid - floor) * 0.44, 0.12), 0xc9ccce, [W * 0.24, floor + (mid - floor) * 0.28, L / 2 + 0.03]);
  for (let i = 0; i < 9; i++) put(parts, box(0.03, (mid - floor) * 0.38, 0.05), 0x4a4d50, [W * (0.12 + i * 0.03), floor + (mid - floor) * 0.28, L / 2 + 0.1]);
  for (const x of [-0.4, 0.44]) { put(parts, new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14).rotateX(Math.PI / 2), 0xd8dadc, [x * W, floor + 0.38, L / 2 + 0.04]); put(glass, new THREE.SphereGeometry(0.16, 12, 8), 0xfff6d8, [x * W, floor + 0.38, L / 2 + 0.08], NONE, { scale: [1, 1, 0.5] }); }
  put(parts, box(W * 0.98, 0.16, 0.2), 0x2b2b2d, [0, floor * 0.86, L / 2]);
  put(parts, box(W * 0.26, 0.2, 0.05), 0xf2f0e6, [-W * 0.16, floor + 0.12, L / 2 + 0.06]);
  for (const x of [-0.42, 0.42]) put(glass, new THREE.SphereGeometry(0.1, 8, 6), 0xd8321f, [x * W, floor + 0.5, -L / 2 + (x < 0 ? 0 : plat)]);
  // Wheels in dark arches.
  for (const s of [-1, 1]) for (const z of [L * 0.31, -L * 0.25]) {
    put(parts, new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.05, 22, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 0x2a1a18, [s * (W / 2 + 0.005), r, z]);
    put(parts, new THREE.CylinderGeometry(r, r, 0.5, 24).rotateZ(Math.PI / 2), 0x222426, [s * (W / 2 - 0.2), r, z]);
    put(parts, new THREE.CylinderGeometry(r * 0.56, r * 0.6, 0.12, 18).rotateZ(Math.PI / 2), 0xb51f1c, [s * (W / 2 + 0.06), r, z]);
    put(parts, new THREE.SphereGeometry(r * 0.24, 10, 8), 0xd8dadc, [s * (W / 2 + 0.12), r, z]);
  }
  const blind = canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#141414'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff6d2'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 92px Arial, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('159', 18, h * 0.54); ctx.font = 'bold 46px Arial, sans-serif'; ctx.fillText('WESTMINSTER', 188, h * 0.54, w - 204);
  });
  const signs = [];
  put(signs, new THREE.PlaneGeometry(W * 0.72, W * 0.17), 0xffffff, [0, mid + (H * 0.93 - mid) * 0.13, L * 0.4925 + 0.07]);
  put(signs, new THREE.PlaneGeometry(W * 0.72, W * 0.17).rotateY(Math.PI), 0xffffff, [0, mid + (H * 0.93 - mid) * 0.13, -L * 0.4925 - 0.07]);
  return group(
    partsMesh(parts, { roughness: 0.32, metalness: 0.1 }), partsMesh(glass, { roughness: 0.12, metalness: 0.2, emissive: 0x20303c, emissiveIntensity: 0.3 }),
    mesh(mergeParts(signs), standard({ map: blind, emissive: 0xffffff, emissiveMap: blind, emissiveIntensity: 0.5 })),
  );
}

// The Embankment's own lamp standard: two fish wound round the post, a globe, and a crown on top.
export function embankmentLamp({ height = 15, seed = 41, lit = true } = {}) {
  const parts = [], H = height, IRON = 0x2c3a34, s = H / 15;
  put(parts, prismoid(1.5 * s, 1.35 * s, 1.1 * s), 0xb0a897, NONE);
  put(parts, revolve([[0.01, H * 0.86], [0.24 * s, H * 0.86], [0.17 * s, H * 0.5], [0.3 * s, H * 0.42], [0.22 * s, H * 0.4], [0.34 * s, H * 0.12], [0.8 * s, H * 0.09], [0.9 * s, H * 0.07], [0.01, H * 0.07]], { segments: 18 }), IRON);
  for (const k of [0, 1]) {
    const pts = [], rad = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, a = k * Math.PI + t * Math.PI * 2.1 + seed, d = (0.95 - t * 0.5) * s;
      pts.push([Math.cos(a) * d, (1.35 + t * 5) * s, Math.sin(a) * d]); rad.push((0.1 + Math.sin(Math.min(1, t * 1.25 + 0.14) * Math.PI) * 0.36) * s);
    }
    rad[0] = 0.42 * s; rad[1] = 0.46 * s;
    put(parts, tube(pts, rad, { sides: 9, steps: 34, round: 3 }), IRON);
    const [hx, hy, hz] = pts[0], [ex, ey, ez] = pts[14];
    put(parts, new THREE.SphereGeometry(0.5 * s, 12, 9), IRON, [hx, hy + 0.05 * s, hz], NONE, { scale: [1, 0.85, 1] });
    for (const q of [-1, 1]) put(parts, new THREE.SphereGeometry(0.1 * s, 8, 6), GILT, [hx * 1.42 + q * hz * 0.3, hy + 0.28 * s, hz * 1.42 - q * hx * 0.3]);
    for (const q of [-1, 1]) put(parts, plate([[0, 0], [0.9 * s, 0.55 * s], [0.5 * s, 0], [0.75 * s, -0.35 * s]], 0.1 * s), IRON, [ex, ey, ez], [0, k * Math.PI + q * 0.6, 0.5]);
  }
  for (const y of [0.5, 0.86]) put(parts, new THREE.TorusGeometry(0.3 * s, 0.09 * s, 6, 16).rotateX(Math.PI / 2), GILT, [0, H * y, 0]);
  put(parts, new THREE.CylinderGeometry(0.42 * s, 0.2 * s, 0.4 * s, 12), IRON, [0, H * 0.875, 0]);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; put(parts, new THREE.OctahedronGeometry(0.13 * s, 0), GILT, [Math.cos(a) * 0.36 * s, H * 0.995, Math.sin(a) * 0.36 * s]); }
  put(parts, new THREE.TorusGeometry(0.36 * s, 0.06 * s, 6, 16).rotateX(Math.PI / 2), GILT, [0, H * 0.985, 0]);
  const globe = mesh(new THREE.SphereGeometry(0.86 * s, 22, 16), standard({ color: 0xfff6e2, roughness: 0.3, emissive: 0xffdf9a, emissiveIntensity: lit ? 0.6 : 0.15 }), 0, H * 0.935, 0);
  return group(partsMesh(parts, { roughness: 0.5, metalness: 0.25 }), globe);
}

/** A London plane: tall and broad, on a trunk whose bark flakes away in pale patches. */
export function planeTree({ height = 26, seed = 51 } = {}) {
  const g = shadeTree({ height, seed, leafColor: 0x76993f, trunkColor: 0xb3aa86 });
  const rng = seededRandom(seed), patches = [];
  for (let i = 0; i < 16; i++) {
    const a = rng() * 7, y = height * (0.03 + rng() * 0.16), d = height * (0.031 - y / height * 0.05);
    put(patches, new THREE.SphereGeometry(height * (0.008 + rng() * 0.008), 7, 5), rng() > 0.4 ? 0xd9d2b0 : 0x8b8a68, [Math.sin(a) * d, y, Math.cos(a) * d], [0, a, 0], { scale: [1, 1 + rng() * 1.4, 0.25] });
  }
  g.add(partsMesh(patches, { roughness: 0.95 }));
  return g;
}

// ---------------------------------------------------------------------------
// 6. The rest of the skyline
// ---------------------------------------------------------------------------

/** The big observation wheel beside the bridge. It turns, slowly; its axle runs along local Z. */
export function thamesWheel({ height = 112, capsules = 32 } = {}) {
  const R = height * 0.47, y = height - R, still = [], wheel = [], pods = [];
  const WHITE = 0xf0f2f2;
  const rod = (list, a, b, r, color = WHITE, sides = 8) => put(list, tube([a, b], r, { sides, steps: 1, round: 0, straight: true }), color);
  const n = capsules, d = height * 0.022;
  for (const z of [-d, d]) put(wheel, new THREE.TorusGeometry(R * 0.95, height * 0.004, 6, 72), WHITE, [0, 0, z]);
  put(wheel, new THREE.TorusGeometry(R, height * 0.005, 6, 72), WHITE);
  for (let i = 0; i < n * 2; i++) {
    const a = i * Math.PI / n, b = (i + 1) * Math.PI / n, p = [Math.cos(a) * R, Math.sin(a) * R, 0], q = (t, s) => [Math.cos(t) * R * 0.95, Math.sin(t) * R * 0.95, s * d];
    const s = i % 2 ? 1 : -1;
    rod(wheel, p, q(b, s), 0.09, WHITE, 4); rod(wheel, q(a, s), q(b, -s), 0.09, WHITE, 4);
    rod(wheel, [0, 0, s * height * 0.035], q(a, s), 0.05, 0xcfd6da, 4);
    if (i % 2) continue;
    put(pods, new THREE.SphereGeometry(height * 0.0165, 14, 10), 0xaed0dc, [Math.cos(a) * R * 1.045, Math.sin(a) * R * 1.045, 0], [0, 0, a], { scale: [0.8, 0.85, 1.9] });
    for (const k of [-0.5, 0.5]) put(pods, new THREE.TorusGeometry(height * 0.0155, height * 0.0016, 5, 14), WHITE, [Math.cos(a) * R * 1.045, Math.sin(a) * R * 1.045, k * height * 0.02], [0, 0, a], { scale: [0.8, 0.9, 1] });
  }
  put(still, new THREE.CylinderGeometry(height * 0.018, height * 0.018, height * 0.13, 18).rotateX(Math.PI / 2), WHITE, [0, y, -height * 0.03]);
  // Two legs lean in from one side to hold the hub, and cables pull back the other way.
  for (const s of [-1, 1]) {
    rod(still, [s * height * 0.16, 0, -height * 0.26], [0, y, -height * 0.085], height * 0.014, WHITE, 12);
    put(still, prismoid(height * 0.03, height * 0.026, height * 0.02), 0xa8a496, [s * height * 0.16, 0, -height * 0.26]);
    for (const k of [0, 1]) rod(still, [s * height * (0.06 + k * 0.04), 0, -height * 0.46], [0, y, -height * 0.09], 0.12, 0xcfd6da, 5);
  }
  put(still, box(height * 0.42, 1.2, height * 0.09), 0x9aa2a6, [0, 0.6, 0]);
  const turning = group(partsMesh(wheel, { roughness: 0.4, metalness: 0.15 }), partsMesh(pods, { roughness: 0.15, metalness: 0.15 }));
  turning.position.y = y;
  const g = group(partsMesh(still, { roughness: 0.4, metalness: 0.15 }), turning);
  g.userData.tick = { update(dt) { if (!reducedMotion()) turning.rotation.z -= dt * 0.03; } };
  return g;
}

/** A terrace of London houses. `kind` is 'brick' (stucco below, brick above) or 'stone' (offices). */
export function londonTerrace({ houses = 4, width = 18, height = 38, depth = 26, kind = 'brick', seed = 95 } = {}) {
  const parts = [], trim = [], rng = seededRandom(seed), W = houses * width, brick = kind === 'brick', floors = Math.max(3, Math.round(height / 11)), fh = height / floors;
  const BRICKS = [0xb5694a, 0xa85a40, 0xc08a5a, 0x9c5440], DOORS = [0x1f4a8a, 0xc4231f, 0x1f6a4a, 0xe0b23c, 0x2a2a2c, 0x7a3f8a];
  for (let i = 0; i < houses; i++) {
    const x = (i - (houses - 1) / 2) * width, tone = brick ? BRICKS[Math.floor(rng() * 4)] : 0xd6cdb8;
    put(parts, box(width, height, depth), tone, [x, height / 2, -depth / 2]);
    if (brick) put(trim, box(width - 0.1, fh * 0.98, 0.5), 0xf4efe2, [x, fh * 0.49, 0.2]);
    for (let f = 0; f < floors; f++) for (let k = 0; k < 3; k++) {
      const wx = x + (k - 1) * width * 0.3, y = f * fh + fh * 0.26, h = fh * (f === 1 ? 0.62 : 0.52), w = width * 0.15, z = f ? 0.05 : 0.5;
      if (!f && k === 0) { // the front door, its fanlight and a step
        put(trim, box(w * 1.7, fh * 0.92, 0.5), 0xffffff, [wx, fh * 0.46, z]); put(trim, box(w * 1.2, fh * 0.66, 0.2), DOORS[Math.floor(rng() * 6)], [wx, fh * 0.35, z + 0.25]);
        put(trim, box(w * 1.2, fh * 0.12, 0.2), 0x9fc0d0, [wx, fh * 0.77, z + 0.25]); put(trim, box(w * 2, 0.5, 2), 0xd8d0c0, [wx, 0.25, z + 1]); continue;
      }
      put(trim, box(w + 0.7, h + 0.7, 0.24), 0xf7f3e8, [wx, y + h / 2, z]); put(trim, box(w, h, 0.3), 0x35495c, [wx, y + h / 2, z + 0.02]);
      put(trim, box(w, 0.14, 0.36), 0xf7f3e8, [wx, y + h / 2, z + 0.04]); put(trim, box(0.12, h, 0.36), 0xf7f3e8, [wx, y + h / 2, z + 0.04]); put(trim, box(w + 1.2, 0.3, 0.8), 0xe8e0cc, [wx, y - 0.2, z + 0.2]);
    }
    put(trim, box(0.5, height * 0.96, 0.4), 0x33363a, [x + width / 2 - 0.4, height * 0.48, 0.2]);
    put(parts, box(3, 7, 6), tone, [x + width / 2, height + 4, -depth * 0.45]);
    for (let k = 0; k < 4; k++) put(trim, new THREE.CylinderGeometry(0.5, 0.62, 1.8, 8), 0xc4704a, [x + width / 2, height + 8.3, -depth * 0.45 - 2.2 + k * 1.5]);
  }
  put(trim, box(W + 0.8, 1, 1.4), 0xf4efe2, [0, height - 1.5, 0.2]);
  put(trim, box(W + 0.2, 1.2, 0.8), 0xe8e0cc, [0, height + 0.4, -0.2]);
  put(trim, plate([[-depth / 2 + 0.6, 0], [depth / 2 - 0.6, 0], [depth / 2 - 5, 6], [-depth / 2 + 5, 6]], W - 0.4).rotateY(Math.PI / 2), 0x5c6a78, [0, height, -depth / 2]);
  const map = brick ? wallTile({ seed, rows: 20, cols: 7, joint: 2, depth: 0.22, vary: 0.24, size: 256 }) : ashlar(seed);
  return group(masonryMesh(parts, map, { tile: 7, roughness: 0.92, grime: 0.12 }), partsMesh(trim, { roughness: 0.6 }));
}
