import * as THREE from 'three';
import { standard, mesh, group, mergedMesh, canvasTexture, seededRandom, randomIn, relief } from '../PropKit.js';
import { put, mergeParts, smoothNoise3 } from './LoftKit.js';
import {
  wallTile, plasterTile, masonryMesh, partsMesh, plate, opening, holedWall, archTrim, standAt, prismoid,
} from './Masonry.js';
import { gothic } from './Gothic.js';
import { reducedMotion } from '../Settings.js';

// Cologne Cathedral -- the Cathedral of St Peter -- at a little under 1/3 life size.
//
// WHY 1/3: it is 515ft to the spire tips and 474ft long, and WORLD_BOUND_RADIUS is 195. At
// true size a student could not stand far enough away to see the top of it. The placard states the
// real figures, the same bargain the Colosseum makes.
//
// THE OPENWORK SPIRES ARE THE BUILDING. Everything about this cathedral that a person
// recognises is in those two filigree spikes: they are not solid masonry but a stone
// LATTICE you can see daylight through, and they were the tallest structures on earth when
// they were finished in 1880. A pair of smooth cones here would be a different cathedral
// entirely, so every panel between the ribs is a plate with a real hole in it.
//
// THE STONE IS NEARLY BLACK, in patches: Cologne's sandstone weathers to soot and the newer repairs are
// pale, so the wall texture varies far more from block to block than any other here. A black object
// needs a bright background or it is a silhouette with no readable detail, which is what the `cologne`
// theme's very light sky and high fill are for.
//
// THE WEST FRONT FACES LOCAL -Z and the church runs away from it toward +Z.
//
// House rules from PropKit.js apply: feet at scale 1, origin at base centre, fresh
// materials per call, seededRandom rather than Math.random.

const STONE = 0x767571;          // soot-darkened sandstone
const STONE_LIT = 0x8f8b82;      // the mouldings that catch the sun
const STONE_PALE = 0xb0aa9c;     // cleaned stone, and the newer repairs
const STONE_DEEP = 0x3b3a38;
const ROOF_LEAD = 0x7f8f8a;
const CRANE_YELLOW = 0xe0b23c;

const { pinnacle, wimperg, tracery, balustrade, bud } = gothic({ stone: STONE, lit: STONE_LIT, pale: STONE_PALE, deep: STONE_DEEP });

// ---------------------------------------------------------------------------
// 1. The openwork spire
// ---------------------------------------------------------------------------

// A tapering LATTICE, not a cone: eight ribs, and between them stacked panels of stone each pierced by
// a round hole. The silhouette is full of holes, which is the whole identity of these two spires, and it
// only works because the holes are real: no texture can put a hole in a silhouette.
function openworkSpire(parts, { x, z, baseY, height, baseRadius }) {
  const LEVELS = 9, side = Math.PI / 8;
  const rad = (t) => baseRadius * (1 - t) * (0.86 + 0.14 * (1 - t)) + baseRadius * 0.035;
  // Panels are as tall as they are wide, so they shrink toward the tip.
  const cuts = [0];
  for (let i = 0; i < LEVELS; i++) cuts.push(cuts[i] + (1 - cuts[i]) * 0.2);
  cuts.push(1);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const t0 = cuts[i], t1 = cuts[i + 1], r0 = rad(t0), r1 = rad(t1), y0 = baseY + height * t0, h = height * (t1 - t0);
    const w0 = 2 * r0 * Math.sin(side), w1 = 2 * r1 * Math.sin(side), a0 = r0 * Math.cos(side), a1 = r1 * Math.cos(side);
    const tilt = Math.atan2(a0 - a1, h), l = Math.hypot(a0 - a1, h);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      if (i < LEVELS) {
        const m = Math.min(w0 + w1, l * 2) * 0.225, eye = Array.from({ length: 8 }, (_, q) => [Math.cos(-q * Math.PI / 4) * m * 0.92, l * 0.47 + Math.sin(-q * Math.PI / 4) * Math.min(m * 1.5, l * 0.36)]);
        put(parts, standAt(plate([[-w0 / 2, 0], [w0 / 2, 0], [w1 / 2, l], [-w1 / 2, l]], baseRadius * 0.05 * (1 - t0 * 0.6), [eye]).rotateX(-tilt), a, a0, y0, x, z), STONE);
      }
      // The rib up the arris, and a bud on it at every level.
      const rr = Math.atan2(r0 - r1, h), thick = baseRadius * 0.085 * (1 - t0 * 0.55);
      put(parts, standAt(new THREE.BoxGeometry(thick, Math.hypot(h, r0 - r1) * 1.02, thick).translate(0, l / 2, 0).rotateX(-rr), a + side, r0, y0, x, z), STONE_LIT);
      for (const q of i < 5 ? [0.05, 0.5] : [0.1]) put(parts, standAt(bud(thick * 0.95), a + side, r0 + (r1 - r0) * q + thick * 0.8, y0 + h * q, x, z), STONE_PALE);
    }
    put(parts, prismoid(a0 * 1.05, a0 * 1.0, height * 0.012, 8), STONE_LIT, [x, y0 - height * 0.006, z]);
  }
  // The great stone flower on the tip: two crosses of leaves, one above the other.
  const tip = baseY + height, s = height * 0.02;
  put(parts, new THREE.CylinderGeometry(s * 0.3, s * 0.5, s * 5, 8), STONE_LIT, [x, tip + s * 1.5, z]);
  for (const [y, r] of [[1.4, 1.5], [3.1, 1]]) for (let k = 0; k < 4; k++) put(parts, bud(s * 0.62 * r).scale(1.2, 0.8, 0.8), STONE_PALE, [x + Math.cos(k * Math.PI / 2) * s * r, tip + y * s, z + Math.sin(k * Math.PI / 2) * s * r], [0, -k * Math.PI / 2, 0]);
  put(parts, bud(s * 0.7).scale(1, 1.5, 1), STONE_PALE, [x, tip + s * 4.4, z]);
}

// ---------------------------------------------------------------------------
// 2. The cathedral
// ---------------------------------------------------------------------------

// Stained glass, as one tall light. From outside by day glass is dark, so the colours are deep.
function stainedGlass(seed = 9) {
  return canvasTexture(256, 768, (ctx, w, h) => {
    const rng = seededRandom(seed);
    ctx.fillStyle = '#1d2530'; ctx.fillRect(0, 0, w, h);
    const HUES = ['#a8362c', '#2c62a4', '#c79a2c', '#2f7350', '#6f3f86', '#3a80b4'];
    const cols = 6, rows = 22;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      ctx.fillStyle = HUES[Math.floor(rng() * HUES.length)];
      ctx.globalAlpha = 0.75 + rng() * 0.25;
      ctx.beginPath();
      const x = (c + 0.5) * w / cols, y = (r + 0.5) * h / rows;
      if ((r + c) % 2) ctx.ellipse(x, y, w / cols * 0.44, h / rows * 0.44, 0, 0, 7); else ctx.rect(x - w / cols * 0.44, y - h / rows * 0.44, w / cols * 0.88, h / rows * 0.88);
      ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.fillStyle = '#15181c';
    for (let r = 0; r <= rows; r += 4) ctx.fillRect(0, r * h / rows - 2, w, 4);
  });
}

export function cologneCathedral({ length = 158, height = 172, navWidth = 30, seed = 5 } = {}) {
  const parts = [], glass = [], H = height, N = navWidth;
  const T = N * 0.8, D = T, tx = N * 0.62;             // tower width and depth, and how far out each stands
  const SQUARE = H * 0.44, OCT = H * 0.17;             // the square part, then the open octagon
  const WALL = H * 0.29, RIDGE = H * 0.4, AISLE = H * 0.15;
  const bodyZ0 = D * 0.4, bodyLen = length * 0.72, bodyZ1 = bodyZ0 + bodyLen;
  const west = Math.PI;                                // the azimuth of the front

  // --- Nave, aisles and transept -------------------------------------------
  const aisleW = N * 0.44, aisleX = N * 0.5 + aisleW, wallX = N / 2;
  put(parts, new THREE.BoxGeometry(N, WALL, bodyLen), STONE, [0, WALL / 2, bodyZ0 + bodyLen / 2]);
  put(parts, new THREE.BoxGeometry(aisleX * 2, AISLE, bodyLen), STONE, [0, AISLE / 2, bodyZ0 + bodyLen / 2]);
  const gableRoof = (half, foot, ridge, len) => plate([[-half, foot], [half, foot], [0, ridge]], len);
  put(parts, gableRoof(N * 0.52, WALL, RIDGE, bodyLen), ROOF_LEAD, [0, 0, bodyZ0 + bodyLen / 2]);
  for (const s of [-1, 1]) put(parts, plate([[0, 0], [aisleW, 0], [0, H * 0.035]].map(([a, b]) => [s * a, b]), bodyLen), ROOF_LEAD, [s * wallX, AISLE, bodyZ0 + bodyLen / 2]);

  const BAYS = 9, bay = bodyLen / BAYS, CROSS = 5;     // the transept takes the sixth bay
  const pierX = aisleX + N * 0.12;
  for (let b = 0; b < BAYS; b++) {
    const z = bodyZ0 + (b + 0.5) * bay;
    if (b === CROSS) continue;
    for (const s of [-1, 1]) {
      const az = s * Math.PI / 2;
      tracery(parts, glass, { w: bay * 0.5, h: AISLE * 0.42, azimuth: az, out: aisleX, y: AISLE * 0.2, cz: z, gable: AISLE * 0.36 });
      tracery(parts, glass, { w: bay * 0.56, h: (WALL - AISLE) * 0.44, azimuth: az, out: wallX, y: AISLE + H * 0.045, cz: z, gable: H * 0.055 });
      balustrade(parts, bay, az, aisleX - 0.2, AISLE, 0, z, 1.6);
      balustrade(parts, bay, az, wallX - 0.1, WALL, 0, z, 2);
      // The pier outside, its pinnacle, and the two flying arches that hold the high wall up.
      const zp = z + bay / 2;
      if (b === CROSS - 1) continue;
      put(parts, prismoid(bay * 0.11, bay * 0.1, AISLE * 1.16), STONE, [s * pierX, 0, zp], [0, 0, 0], { scale: [1.8, 1, 1] });
      put(parts, new THREE.BoxGeometry(bay * 0.44, 0.8, bay * 0.27), STONE_LIT, [s * pierX, AISLE * 0.62, zp]);
      put(parts, prismoid(bay * 0.105, bay * 0.1, H * 0.06), STONE, [s * pierX, AISLE * 1.16, zp]);
      pinnacle(parts, s * pierX, AISLE * 1.16 + H * 0.06, zp, bay * 0.2, H * 0.12);
      for (const [y0, y1] of [[AISLE * 1.12, WALL * 0.74], [AISLE * 1.42, WALL * 0.95]]) {
        const run = pierX - wallX, arc = [];
        for (let i = 0; i <= 8; i++) { const u = i / 8; arc.push([u * run, y1 - 2.4 - (y1 - y0) * (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 1.05]); }
        const strut = plate([[0, y1], ...arc.map(([u, v]) => [u, v]), [run, y0 + 0.4]].reverse(), 1.3);
        put(parts, s > 0 ? strut : strut.rotateY(Math.PI), STONE_LIT, [s * wallX, 0, zp]);
      }
    }
  }

  // The transept: a second, shorter nave straight across, with a tall window and a gable at each end.
  const cz = bodyZ0 + (CROSS + 0.5) * bay, arm = N * 1.35;
  put(parts, new THREE.BoxGeometry(arm * 2, WALL, bay * 1.5), STONE, [0, WALL / 2, cz]);
  put(parts, gableRoof(bay * 0.78, WALL, RIDGE * 0.98, arm * 2).rotateY(Math.PI / 2), ROOF_LEAD, [0, 0, cz]);
  for (const s of [-1, 1]) {
    const az = s * Math.PI / 2;
    tracery(parts, glass, { w: bay * 0.8, h: WALL * 0.34, azimuth: az, out: arm, y: WALL * 0.4, cz, lights: 3 });
    for (const q of [-1, 0, 1]) { put(parts, standAt(plate(opening({ w: bay * 0.26, h: H * 0.05, rise: bay * 0.24 }), 0.1), az, arm + 0.05, 0, 0, cz, q * bay * 0.42), 0x4b3423); put(parts, standAt(archTrim({ w: bay * 0.26, h: H * 0.05, rise: bay * 0.24 }, 0.6, 1), az, arm + 0.3, 0, 0, cz, q * bay * 0.42), STONE_LIT); wimperg(parts, bay * 0.4, H * 0.06, az, arm + 0.6, H * 0.055, 0, cz, q * bay * 0.42); }
    put(parts, standAt(plate([[-bay * 0.8, 0], [bay * 0.8, 0], [0, RIDGE * 1.06 - WALL]], 1), az, arm, WALL, 0, cz), STONE);
    wimperg(parts, bay * 1.6, RIDGE * 1.06 - WALL, az, arm + 0.5, WALL, 0, cz, 0, 1);
    put(parts, standAt(new THREE.TorusGeometry(bay * 0.22, 0.3, 6, 20), az, arm + 0.55, WALL + H * 0.035, 0, cz), STONE_LIT);
    for (const q of [-1, 1]) { put(parts, prismoid(bay * 0.12, bay * 0.11, WALL), STONE_LIT, [s * arm, 0, cz + q * bay * 0.76]); pinnacle(parts, s * arm, WALL, cz + q * bay * 0.76, bay * 0.22, H * 0.14); }
  }
  // The slim turret over the crossing.
  put(parts, prismoid(N * 0.11, N * 0.1, H * 0.09, 8), ROOF_LEAD, [0, RIDGE * 0.94, cz]);
  for (let i = 0; i < 8; i++) pinnacle(parts, Math.sin(i * Math.PI / 4) * N * 0.12, RIDGE * 0.94 + H * 0.05, cz + Math.cos(i * Math.PI / 4) * N * 0.12, N * 0.03, H * 0.07);
  put(parts, prismoid(N * 0.1, 0.1, H * 0.2, 8), ROOF_LEAD, [0, RIDGE * 0.94 + H * 0.09, cz]);
  put(parts, new THREE.SphereGeometry(0.7, 12, 9), 0xd8b04a, [0, RIDGE * 0.94 + H * 0.29, cz]);

  // --- The round end ---------------------------------------------------------
  // A ring of low chapels, and the tall choir standing up out of the middle of them.
  put(parts, prismoid(aisleX, aisleX * 0.99, AISLE, 12), STONE, [0, 0, bodyZ1]);
  put(parts, prismoid(aisleX * 1.02, N * 0.5, H * 0.045, 12), ROOF_LEAD, [0, AISLE, bodyZ1]);
  put(parts, prismoid(N * 0.5, N * 0.5, WALL, 12), STONE, [0, 0, bodyZ1]);
  put(parts, prismoid(N * 0.53, 0.2, RIDGE - WALL, 12), ROOF_LEAD, [0, WALL, bodyZ1]);
  for (let i = -3; i <= 3; i++) {
    const a = i * Math.PI / 6;
    tracery(parts, glass, { w: N * 0.2, h: AISLE * 0.42, azimuth: a, out: aisleX, y: AISLE * 0.2, cz: bodyZ1, gable: AISLE * 0.34 });
    tracery(parts, glass, { w: N * 0.15, h: (WALL - AISLE) * 0.5, azimuth: a, out: N * 0.5, y: AISLE + H * 0.045, cz: bodyZ1, gable: H * 0.045 });
    if (i < 3) {
      const e = a + Math.PI / 12, r = aisleX * 1.12;
      put(parts, prismoid(N * 0.05, N * 0.045, AISLE * 1.2), STONE, [Math.sin(e) * r, 0, bodyZ1 + Math.cos(e) * r], [0, e, 0]);
      pinnacle(parts, Math.sin(e) * r, AISLE * 1.2, bodyZ1 + Math.cos(e) * r, N * 0.09, H * 0.15);
      const run = r - N * 0.52, y0 = AISLE * 1.2, y1 = WALL * 0.86;
      put(parts, standAt(new THREE.BoxGeometry(1.2, 1.8, Math.hypot(run, y1 - y0)).rotateX(Math.atan2(y1 - y0, run)), e, N * 0.52 + run / 2, (y0 + y1) / 2, 0, bodyZ1), STONE_LIT);
    }
  }

  // --- The west front: two towers -------------------------------------------
  const STAGES = [0, 0.32, 0.62, 1];
  for (const s of [-1, 1]) {
    const cx = s * tx;
    for (let q = 0; q < 3; q++) {
      const y0 = SQUARE * STAGES[q], y1 = SQUARE * STAGES[q + 1], h = y1 - y0, w = T * (1 - q * 0.035);
      put(parts, new THREE.BoxGeometry(w, h, w), STONE, [cx, (y0 + y1) / 2, 0]);
      put(parts, new THREE.BoxGeometry(w * 1.06, H * 0.006, w * 1.06), STONE_LIT, [cx, y1, 0]);
      for (let f = 0; f < 4; f++) {
        const az = f * Math.PI / 2;
        if (f === (s > 0 ? 3 : 1) && q < 2) continue; // the side that meets the other tower
        if (f === 0 && y1 <= WALL) continue;           // the side the nave is built against
        for (const k of [-1, 1]) {
          if (!(q === 0 && f === 2)) tracery(parts, glass, { w: w * 0.25, h: h * (q ? 0.5 : 0.42), azimuth: az, out: w / 2, y: y0 + h * (q ? 0.14 : 0.3), cx, x: k * w * 0.225, gable: h * 0.22, open: q === 2 });
          for (const e of [0.05, 0.4]) put(parts, standAt(new THREE.BoxGeometry(w * 0.022, h, 0.5), az, w / 2 + 0.1, (y0 + y1) / 2, cx, 0, k * w * e), STONE_LIT);
        }
        balustrade(parts, w, az, w / 2 + 0.1, y1, cx, 0, 1.6);
      }
      // Buttresses climbing every corner and the middle of the front, a pinnacle on each step.
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1]]) {
        const bx = cx + dx * w * 0.5, bz = dz * w * 0.5, bw = T * (dx ? 0.085 : 0.05) * (1 - q * 0.12);
        if (dz > 0 && y1 <= WALL) continue;
        put(parts, prismoid(bw * 1.12, bw, h), STONE, [bx, y0, bz]);
        for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1]]) put(parts, plate([[-bw * 0.6, 0], [bw * 0.6, 0], [0, bw * 2.6]], 0.4), STONE_LIT, [bx + ox * bw * 1.05, y1 - bw * 3.4, bz + oz * bw * 1.05], [0, ox ? Math.PI / 2 : 0, 0]);
        if (q < 2) for (const k of [-1, 1]) pinnacle(parts, bx + k * bw * 0.6, y1, bz + (dz < 0 ? -bw * 0.5 : bw * 0.5), bw * 0.8, H * 0.05, STONE_LIT);
      }
    }
    // The octagon, open right through, between four tall corner turrets.
    const oR = T * 0.4, ow = 2 * oR * Math.tan(Math.PI / 8);
    put(parts, new THREE.BoxGeometry(T * 0.95, H * 0.012, T * 0.95), STONE_LIT, [cx, SQUARE + H * 0.003, 0]);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      put(parts, standAt(holedWall(ow * 1.04, OCT, 0.9, [{ y: OCT * 0.08, w: ow * 0.62, h: OCT * 0.62, rise: ow * 0.5 }], 6), a, oR - 0.45, SQUARE, cx), STONE);
      put(parts, standAt(archTrim({ y: OCT * 0.08, w: ow * 0.62, h: OCT * 0.62, rise: ow * 0.5 }, ow * 0.06, 0.5, { n: 6 }), a, oR + 0.1, SQUARE, cx), STONE_LIT);
      put(parts, standAt(new THREE.BoxGeometry(ow * 0.05, OCT * 0.72, 0.4), a, oR - 0.4, SQUARE + OCT * 0.42, cx), STONE);
      wimperg(parts, ow * 1.0, OCT * 0.34, a, oR + 0.35, SQUARE + OCT * 0.78, cx, 0);
      pinnacle(parts, cx + Math.sin(a + Math.PI / 8) * oR * 1.1, SQUARE + OCT * 0.62, Math.cos(a + Math.PI / 8) * oR * 1.1, T * 0.055, OCT * 0.62, STONE_LIT);
    }
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      const px = cx + dx * T * 0.41, pz = dz * T * 0.41;
      for (let k = 0; k < 4; k++) put(parts, standAt(holedWall(T * 0.13, OCT * 0.5, 0.35, [{ w: T * 0.08, h: OCT * 0.36, rise: T * 0.06 }], 4), k * Math.PI / 2, T * 0.065 - 0.17, SQUARE, px, pz), STONE);
      pinnacle(parts, px, SQUARE + OCT * 0.5, pz, T * 0.13, OCT * 0.72);
    }
    put(parts, prismoid(oR * 1.02, oR * 1.04, H * 0.01, 8), STONE_LIT, [cx, SQUARE + OCT, 0]);
    openworkSpire(parts, { x: cx, z: 0, baseY: SQUARE + OCT, height: H - SQUARE - OCT - H * 0.02, baseRadius: oR * 1.02 });
  }

  // --- The middle of the front ------------------------------------------------
  // A deep doorway of arch inside arch inside arch, the great west window over it, and a gable on top.
  const midW = tx * 2 - T + 1, front = D / 2;
  put(parts, new THREE.BoxGeometry(midW, SQUARE * 0.86, D * 0.7), STONE, [0, SQUARE * 0.43, D * 0.05]);
  const face = D * 0.3;
  tracery(parts, glass, { w: midW * 0.72, h: SQUARE * 0.24, azimuth: west, out: face, y: SQUARE * 0.42, lights: 3, thick: 1 });
  put(parts, standAt(plate([[-midW * 0.5, 0], [midW * 0.5, 0], [0, H * 0.11]], 1.6), west, face, SQUARE * 0.84), STONE);
  wimperg(parts, midW, H * 0.11, west, face + 1, SQUARE * 0.84, 0, 0, 0, 0.8);
  // Each doorway: five nested arches stepping inward, a carved half-moon over the doors, two bronze doors.
  const portal = (x, w, h, out, gable) => {
    for (let i = 0; i < 5; i++) {
      const k = 1 - i * 0.12, rise = w * k * 0.62;
      put(parts, standAt(archTrim({ w: w * k, h, rise }, w * 0.075, 0.9, { n: 12 }), west, out - i * 0.75, 0, 0, 0, x), i % 2 ? STONE_LIT : STONE_PALE);
      for (let q = 0; q < 7; q++) { // the rows of little carved figures round the arch
        const pt = opening({ w: w * (k - 0.055), h, rise: rise * 0.96 }, 8)[q + 1];
        if (pt) put(parts, standAt(bud(w * 0.028).scale(0.8, 1.7, 0.8), west, out - i * 0.75 + 0.35, pt[1], 0, 0, x + pt[0]), STONE_PALE);
      }
    }
    const dw = w * 0.46;
    put(parts, standAt(plate(opening({ w: w * 0.55, h, rise: w * 0.34 }, 10), 0.3), west, out - 3.9, 0, 0, 0, x), STONE);
    put(parts, standAt(new THREE.BoxGeometry(dw, h * 0.92, 0.3), west, out - 3.75, h * 0.46, 0, 0, x), 0x5d4a33);
    put(parts, standAt(new THREE.BoxGeometry(dw * 0.07, h * 0.95, 0.6), west, out - 3.7, h * 0.47, 0, 0, x), STONE_PALE);
    for (const s of [-1, 1]) for (let q = 0; q < 4; q++) put(parts, standAt(new THREE.BoxGeometry(dw * 0.34, h * 0.17, 0.12), west, out - 3.56, h * (0.14 + q * 0.22), 0, 0, x + s * dw * 0.26), 0x8a6d42);
    // Saints standing in the jambs.
    for (const s of [-1, 1]) for (let q = 0; q < 3; q++) {
      const px = s * (w * 0.5 - q * w * 0.055), z = out - q * 0.8 + 0.1;
      put(parts, standAt(new THREE.CylinderGeometry(w * 0.018, w * 0.032, h * 0.3, 8), west, z, h * 0.5, 0, 0, x + px), STONE_PALE);
      put(parts, standAt(new THREE.SphereGeometry(w * 0.02, 8, 6), west, z, h * 0.68, 0, 0, x + px), STONE_PALE);
    }
    wimperg(parts, w * 1.24, gable, west, out + 0.7, h + w * 0.16, 0, 0, x, 0.8);
  };
  portal(0, midW * 0.8, SQUARE * 0.17, face + 4.4, SQUARE * 0.22);
  for (const s of [-1, 1]) portal(s * (tx + T * 0.0), T * 0.36, SQUARE * 0.11, front + 3.4, SQUARE * 0.13);
  for (let i = 0; i < 3; i++) put(parts, new THREE.BoxGeometry(T * 2.7 - i * 2, 0.35, 7 - i * 1.6), STONE_PALE, [0, 0.17 + i * 0.35, -front - 2.5 + i * 0.8]);

  const stone = masonryMesh(parts, wallTile({ seed, rows: 8, cols: 4, joint: 1.6, depth: 0.2, vary: 0.36, grain: 1.4, stain: 2 }), { tile: 11, roughness: 0.93, grime: 0.16, foot: 6, bump: 0.7 });
  const map = stainedGlass(seed + 4);
  const panes = mesh(mergeParts(glass), standard({ map, roughness: 0.3, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.32 }));
  panes.castShadow = false;
  return group(stone, panes);
}

// ---------------------------------------------------------------------------
// 3. The restoration crane -- the animated object
// ---------------------------------------------------------------------------

// There has been scaffolding and a crane somewhere on this cathedral continuously since it
// was finished; the local saying is that the world will end when the work does. So a
// slewing crane is not a liberty here -- it is arguably as characteristic of the building
// as the spires, and it happens to be an object a `rotate` block can actually animate,
// because it turns about the VERTICAL.
export function restorationCrane({ height = 62, jib = 38, seed = 15 } = {}) {
  const g = group();
  const parts = [];
  const mast = 3.4;

  // Lattice mast: four legs plus cross bracing, so it reads as a tower crane and not a
  // pole. Bracing is what makes a lattice; four sticks is a fence.
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    parts.push({
      geometry: new THREE.BoxGeometry(0.42, height, 0.42),
      position: [dx * mast / 2, height / 2, dz * mast / 2],
      color: CRANE_YELLOW,
    });
  }
  const RUNGS = Math.round(height / 5);
  for (let i = 1; i < RUNGS; i++) {
    const y = (i / RUNGS) * height;
    for (const [ax, az] of [[1, 0], [0, 1]]) {
      parts.push({
        geometry: new THREE.BoxGeometry(ax ? mast : 0.3, 0.3, az ? mast : 0.3),
        position: [az ? mast / 2 : 0, y, ax ? mast / 2 : 0],
        color: CRANE_YELLOW,
      });
      parts.push({
        geometry: new THREE.BoxGeometry(ax ? mast : 0.3, 0.3, az ? mast : 0.3),
        position: [az ? -mast / 2 : 0, y, ax ? -mast / 2 : 0],
        color: CRANE_YELLOW,
      });
    }
    // Diagonals.
    const diag = new THREE.BoxGeometry(Math.hypot(mast, height / RUNGS), 0.26, 0.26);
    diag.rotateZ(Math.atan2(height / RUNGS, mast) * (i % 2 ? 1 : -1));
    diag.translate(0, y - height / RUNGS / 2, mast / 2);
    parts.push({ geometry: diag, color: CRANE_YELLOW });
  }

  // Slewing ring + cab.
  parts.push({ geometry: new THREE.CylinderGeometry(mast * 0.9, mast * 0.9, 1.6, 12), position: [0, height + 0.8, 0], color: 0x8f8f8f });
  parts.push({ geometry: new THREE.BoxGeometry(3.0, 3.0, 3.6), position: [0, height + 3.2, mast * 1.1], color: 0xdadada });
  parts.push({ geometry: new THREE.BoxGeometry(2.4, 1.6, 0.2), position: [0, height + 3.4, mast * 1.1 + 1.85], color: 0x2c3742 });

  // The jib, running +Z, and a shorter counter-jib with its ballast running -Z. The
  // counterweight is what stops a crane reading as a lamp post with an arm.
  const jibY = height + 3.6;
  parts.push({ geometry: new THREE.BoxGeometry(1.6, 1.4, jib), position: [0, jibY, jib / 2], color: CRANE_YELLOW });
  for (let i = 1; i < 9; i++) {
    const z = (i / 9) * jib;
    const d = new THREE.BoxGeometry(0.24, Math.hypot(1.4, jib / 9), 0.24);
    d.rotateX(Math.atan2(jib / 9, 1.4) * (i % 2 ? 1 : -1));
    d.translate(0, jibY, z);
    parts.push({ geometry: d, color: CRANE_YELLOW });
  }
  parts.push({ geometry: new THREE.BoxGeometry(1.6, 1.3, jib * 0.38), position: [0, jibY, -jib * 0.19], color: CRANE_YELLOW });
  parts.push({ geometry: new THREE.BoxGeometry(3.2, 2.6, 3.0), position: [0, jibY - 0.6, -jib * 0.36], color: 0x6d6d6d });

  // A-frame and tie bars -- the triangle above the jib that a real tower crane has.
  parts.push({ geometry: new THREE.BoxGeometry(0.5, 8, 0.5), position: [0, jibY + 4, 0], color: CRANE_YELLOW });
  for (const [z0, len] of [[jib * 0.62, Math.hypot(8, jib * 0.62)], [-jib * 0.3, Math.hypot(8, jib * 0.3)]]) {
    const tie = new THREE.BoxGeometry(0.22, len, 0.22);
    tie.rotateX(Math.atan2(z0, 8));
    tie.translate(0, jibY + 4, z0 / 2);
    parts.push({ geometry: tie, color: 0xb0b0b0 });
  }

  // Trolley, hoist rope and hook -- hanging free, which is what tells you it is working.
  const trolleyZ = jib * 0.62;
  parts.push({ geometry: new THREE.BoxGeometry(1.4, 0.8, 1.8), position: [0, jibY - 1.0, trolleyZ], color: 0x5b5b5b });
  parts.push({ geometry: new THREE.BoxGeometry(0.14, 14, 0.14), position: [0, jibY - 8, trolleyZ], color: 0x3a3a3a });
  parts.push({ geometry: new THREE.BoxGeometry(1.1, 1.3, 1.1), position: [0, jibY - 15.2, trolleyZ], color: 0x8a8a8a });

  g.add(mergedMesh(parts, {
    color: 0xffffff, roughness: 0.62, metalness: 0.4,
    ...relief('metal', { seed, repeat: 4, strength: 0.45 }),
  }));
  return g;
}

// A run of scaffolding against a wall -- the crane's reason for being there.
export function scaffoldBay({ width = 22, height = 40, depth = 5, seed = 25 } = {}) {
  const g = group();
  const parts = [];
  const LIFTS = Math.round(height / 6);
  const BAYS = Math.round(width / 5);

  for (let l = 0; l <= LIFTS; l++) {
    const y = (l / LIFTS) * height;
    parts.push({ geometry: new THREE.BoxGeometry(width, 0.24, 0.24), position: [0, y, depth / 2], color: 0x9aa0a6 });
    parts.push({ geometry: new THREE.BoxGeometry(width, 0.24, 0.24), position: [0, y, -depth / 2], color: 0x9aa0a6 });
    if (l < LIFTS) {
      // Boards on alternate lifts, so it reads as a place people stand.
      if (l % 2 === 0) {
        parts.push({ geometry: new THREE.BoxGeometry(width * 0.98, 0.18, depth * 0.8), position: [0, y + 0.2, 0], color: 0xb59a68 });
      }
    }
  }
  for (let b = 0; b <= BAYS; b++) {
    const x = -width / 2 + (b / BAYS) * width;
    for (const dz of [-1, 1]) {
      parts.push({ geometry: new THREE.BoxGeometry(0.26, height, 0.26), position: [x, height / 2, dz * depth / 2], color: 0x9aa0a6 });
    }
    parts.push({ geometry: new THREE.BoxGeometry(0.22, 0.22, depth), position: [x, height * 0.5, 0], color: 0x9aa0a6 });
    // A diagonal brace every other bay.
    if (b % 2 === 0 && b < BAYS) {
      const d = new THREE.BoxGeometry(Math.hypot(width / BAYS, height), 0.2, 0.2);
      d.rotateZ(Math.atan2(height, width / BAYS));
      d.translate(x + width / BAYS / 2, height / 2, depth / 2);
      parts.push({ geometry: d, color: 0x9aa0a6 });
    }
  }
  g.add(mergedMesh(parts, { color: 0xffffff, roughness: 0.55, metalness: 0.45, ...relief('metal', { seed, repeat: 5, strength: 0.4 }) }));
  return g;
}

// ---------------------------------------------------------------------------
// 4. The square and the old town
// ---------------------------------------------------------------------------

// The Domplatte: the raised paved deck the cathedral stands on, in big pale slabs.
export function domplatte({ width = 150, depth = 150, seed = 35 } = {}) {
  const sheet = new THREE.PlaneGeometry(width, depth, Math.round(width / 6), Math.round(depth / 6)).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position, uv = sheet.attributes.uv, color = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), k = 0.86 + smoothNoise3(x * 0.03 + seed, 0, z * 0.03) * 0.2 + smoothNoise3(x * 0.16, seed, z * 0.16) * 0.08;
    c.set(0xbdb8ae).multiplyScalar(k).toArray(color, i * 3);
    uv.setXY(i, x / 20, z / 20);
    if (Math.abs(x) > width / 2 - 0.01 || Math.abs(z) > depth / 2 - 0.01) p.setY(i, -0.7);
  }
  sheet.setAttribute('color', new THREE.BufferAttribute(color, 3));
  sheet.computeVertexNormals();
  const map = wallTile({ seed, rows: 6, cols: 4, joint: 2.5, depth: 0.28, vary: 0.13, uneven: 0.1, grain: 0.7 });
  const m = mesh(sheet, standard({ vertexColors: true, map, bumpMap: map, bumpScale: 0.6, roughness: 0.93 }), 0, 0.08, 0);
  m.castShadow = false;
  return group(m);
}

// A house of the old town: narrow, tall, plastered in a bright colour, three windows across, with a
// steep roof. Half have a stepped gable and half a plain one. They are what the cathedral is big next to.
export function altstadtHouse({ width = 16, height = 34, depth = 18, color = 0xb8a68c, seed = 45 } = {}) {
  const rng = seededRandom(seed), parts = [], panes = [], roof = [];
  const W = width, D = depth, bodyH = height * 0.66, front = D / 2, stepped = seed % 2 === 0;
  const wall = new THREE.Color(color), white = 0xf4efe4, stone = 0xb3a996;
  put(parts, new THREE.BoxGeometry(W, bodyH, D), wall, [0, bodyH / 2, 0]);
  put(parts, new THREE.BoxGeometry(W * 1.02, 1.3, D * 1.01), stone, [0, 0.65, 0]);
  const rise = height - bodyH, outline = [[-W / 2, 0], [W / 2, 0]];
  if (stepped) {
    const n = 5;
    for (let i = 0; i < n; i++) { const x = W / 2 * (1 - i / n), y = rise * 1.06 * (i + 1) / n; outline.push([x, y], [W / 2 * (1 - (i + 1) / n) + (i === n - 1 ? W * 0.05 : 0), y]); }
    outline.push(...outline.slice(2).reverse().map(([x, y]) => [-x, y]));
  } else outline.push([0, rise * 1.04]);
  for (const s of [1, -1]) put(parts, plate(outline, 1.1), wall, [0, bodyH, s * (front - 0.55)]);
  if (stepped) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) put(parts, new THREE.BoxGeometry(W * 0.115, 0.3, 1.5), white, [s * W / 2 * (1 - (i + 0.5) / 5), bodyH + rise * 1.06 * (i + 1) / 5, front - 0.55]);
  else for (const s of [-1, 1]) put(parts, new THREE.BoxGeometry(Math.hypot(W / 2, rise * 1.04), 0.4, 1.5), white, [s * W / 4, bodyH + rise * 0.52 + 0.15, front - 0.55], [0, 0, -s * Math.atan2(rise * 1.04, W / 2)]);
  for (const s of [-1, 1]) put(roof, new THREE.BoxGeometry(Math.hypot(W / 2, rise) + 1, 0.5, D - 1.8), 0xb35a40, [s * (W / 4 + 0.25), bodyH + rise / 2 - 0.25, 0], [0, 0, -s * Math.atan2(rise, W / 2)]);
  put(roof, new THREE.CylinderGeometry(0.45, 0.45, D - 1.8, 8).rotateX(Math.PI / 2), 0x9c4a34, [0, bodyH + rise, 0]);
  put(parts, new THREE.BoxGeometry(2, rise * 0.75, 2.4), 0x9a5c48, [W * 0.24, bodyH + rise * 0.8, -D * 0.2]);
  // Windows: white frames, a cross of bars, shutters, and flower boxes on the first floor.
  const floors = Math.max(2, Math.round((bodyH - 9.5) / 8)), fh = (bodyH - 9.5) / floors, shutter = [0x3f6b52, 0x7a3b34, 0x3d5a7a, 0x6b5a3c][seed % 4];
  const windowAt = (x, y, w, h, z, dir, flowers) => {
    put(panes, new THREE.BoxGeometry(w, h, 0.1), 0x5b7488, [x, y + h / 2, z + dir * 0.05]);
    put(parts, archTrim({ w, h: h, rise: 0 }, 0.28, 0.35, { sill: true }), white, [x, y, z + dir * 0.12]);
    put(parts, new THREE.BoxGeometry(0.14, h, 0.2), white, [x, y + h / 2, z + dir * 0.12]);
    put(parts, new THREE.BoxGeometry(w, 0.14, 0.2), white, [x, y + h * 0.64, z + dir * 0.12]);
    for (const s of [-1, 1]) put(parts, new THREE.BoxGeometry(w * 0.42, h * 1.02, 0.14), shutter, [x + s * (w * 0.5 + 0.3 + w * 0.21), y + h / 2, z + dir * 0.1]);
    if (!flowers) return;
    put(parts, new THREE.BoxGeometry(w * 1.1, 0.5, 0.7), 0x7a5a3e, [x, y - 0.4, z + dir * 0.45]);
    for (let i = 0; i < 6; i++) put(parts, new THREE.IcosahedronGeometry(0.3, 0), [0xd8443c, 0xf0a0b8, 0x4c8a3e][i % 3], [x + (i / 5 - 0.5) * w, y + 0.02 + rng() * 0.15, z + dir * 0.5]);
  };
  for (let f = 0; f < floors; f++) for (let c = -1; c <= 1; c++) windowAt(c * W * 0.31, 10.6 + f * fh, W * 0.125, Math.min(4.6, fh * 0.62), front, 1, f === 0);
  for (const s of [-1, 1]) if (rise > 9) windowAt(s * W * 0.13, bodyH + rise * 0.1, W * 0.1, 3, front, 1, false);
  windowAt(0, bodyH + rise * 0.48, W * 0.08, 2.2, front, 1, false);
  for (const s of [-1, 1]) windowAt(s * W * 0.25, bodyH * 0.55, W * 0.13, 4.4, -front, -1, false);
  // The ground floor: a door at one side and a shop window with a striped awning.
  const side = seed % 3 === 0 ? 1 : -1, dx = side * W * 0.32;
  put(panes, new THREE.BoxGeometry(W * 0.17, 6.6, 0.1), 0x6b4630, [dx, 1.3 + 3.3, front + 0.05]);
  put(parts, archTrim({ w: W * 0.17, h: 6.4, rise: W * 0.05 }, 0.4, 0.5), stone, [dx, 1.3, front + 0.15]);
  put(parts, new THREE.BoxGeometry(W * 0.26, 1.3, 1.8), stone, [dx, 0.65, front + 0.9]);
  put(panes, new THREE.BoxGeometry(W * 0.5, 5, 0.1), 0xf0c878, [-side * W * 0.18, 5, front + 0.05]);
  put(parts, archTrim({ w: W * 0.5, h: 5, rise: 0 }, 0.35, 0.45, { sill: true }), stone, [-side * W * 0.18, 2.5, front + 0.12]);
  for (let i = 1; i < 4; i++) put(parts, new THREE.BoxGeometry(0.16, 5, 0.2), white, [-side * W * 0.18 + (i / 4 - 0.5) * W * 0.5, 5, front + 0.14]);
  for (let i = 0; i < 7; i++) put(parts, new THREE.BoxGeometry(0.7 + rng() * 0.5, 0.8 + rng() * 1.4, 0.1), [0xc0563c, 0x3f7a8a, 0x8a5a9a, 0x5a8a4a][i % 4], [-side * W * 0.18 + ((i + 0.5) / 7 - 0.5) * W * 0.46, 3.2, front + 0.12]);
  for (let i = 0; i < 8; i++) put(parts, new THREE.BoxGeometry(W * 0.56 / 8, 0.14, 2.8), i % 2 ? white : shutter, [-side * W * 0.18 + (i - 3.5) * W * 0.56 / 8, 8.2, front + 1.3], [0.42, 0, 0]);
  put(parts, new THREE.BoxGeometry(W, 0.5, 0.5), white, [0, 9.3, front + 0.15]);
  const glassy = partsMesh(panes, { roughness: 0.25, emissive: 0x2a2f34, emissiveIntensity: 0.4 });
  glassy.castShadow = false;
  return group(
    masonryMesh(parts, plasterTile({ seed, size: 256, grain: 0.22, stain: 0.2 }), { tile: 12, roughness: 0.92, grime: 0.05 }),
    masonryMesh(roof, wallTile({ seed, rows: 10, cols: 8, joint: 3, depth: 0.4, vary: 0.22, size: 256 }), { tile: 7, roughness: 0.9, grime: 0.05 }),
    glassy,
  );
}

// Behind the cathedral: the railway bridge over the Rhine, three steel arches, with trains crossing it
// all day. A backdrop, so it is all outline; the train moves by itself.
export function rhineBridge({ span = 96, spans = 3, rise = 26, seed = 55 } = {}) {
  const parts = [], train = [], L = span * spans, deck = 11, STEEL = 0x5f8a7c;
  put(parts, new THREE.BoxGeometry(L + 30, 1.6, 16), 0x77756f, [0, deck, 0]);
  for (let k = 0; k <= spans; k++) put(parts, prismoid(5, 4.4, deck), 0x9a9184, [(k - spans / 2) * span, 0, 0], [0, 0, 0], { scale: [1, 1, 2] });
  for (let k = 0; k < spans; k++) for (const z of [-7.4, 7.4]) {
    const cx = (k - (spans - 1) / 2) * span, n = 18, y = (u, r) => deck + 0.8 + Math.sin(u * Math.PI) * r;
    for (let i = 0; i < n; i++) {
      const u = i / n, v = (i + 1) / n;
      for (const [r, t] of [[rise, 1.3], [rise - 5, 0.9]]) {
        const x0 = cx + (u - 0.5) * span * 0.97, x1 = cx + (v - 0.5) * span * 0.97, y0 = y(u, r), y1 = y(v, r);
        put(parts, new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0) + 0.3, t, 1.1), STEEL, [(x0 + x1) / 2, (y0 + y1) / 2, z], [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
      }
      if (i) { // the hanger down to the deck, and the lacing between the two curves
        const x = cx + (u - 0.5) * span * 0.97, top = y(u, rise);
        put(parts, new THREE.BoxGeometry(0.5, top - deck, 0.5), STEEL, [x, (top + deck) / 2, z]);
      }
    }
  }
  // A red regional train: two double-deck cars and an engine, on an inner group that crosses and returns.
  const red = 0xc4302b;
  for (let c = 0; c < 3; c++) {
    const x = (c - 1) * 27;
    put(train, new THREE.BoxGeometry(25.6, 9, 7), red, [x, 5.4, 0]);
    put(train, new THREE.BoxGeometry(25, 1, 6.4), 0x6d7175, [x, 10.3, 0]);
    for (const y of [4, 7.6]) for (const s of [-1, 1]) put(train, new THREE.BoxGeometry(21, 1.8, 0.1), 0x2c3a46, [x, y, s * 3.52]);
    for (const s of [-1, 1]) put(train, new THREE.BoxGeometry(5, 1.2, 5.4), 0x33363a, [x + s * 8.6, 0.6, 0]);
  }
  const cars = partsMesh(train, { roughness: 0.4 });
  cars.position.set(-L * 0.3, deck + 0.8, 3.4);
  const g = group(masonryMesh(parts, plasterTile({ seed, size: 128, grain: 0.5 }), { tile: 14, roughness: 0.7, grime: 0.08 }), cars);
  const half = L / 2 - 30;
  g.userData.tick = { t: seed, update(dt) { if (reducedMotion()) return; this.t += dt; cars.position.x = -half * Math.cos(this.t * 0.11); } };
  return g;
}
