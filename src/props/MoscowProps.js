import * as THREE from 'three';
import {
  standard, mesh, group, mergedMesh, relief, canvasTexture, taperedTube, seededRandom, randomIn,
} from '../PropKit.js';
import { put, mergeParts, smoothNoise3 } from './LoftKit.js';
import {
  wallTile, plasterTile, masonryMesh, partsMesh, plate, opening, holedWall, archTrim, standAt, prismoid,
} from './Masonry.js';
import { reducedMotion } from '../Settings.js';

// Red Square in winter: St Basil's at the south end, the Kremlin wall and Lenin's tomb
// down one side, GUM down the other, and the State History Museum closing the north.
//
// This world is very close to TRUE SIZE. St Basil's is 155ft tall and it is built at 155ft;
// the Kremlin wall is 62ft and it is 62ft. What is compressed is the SQUARE, which is
// really 1,090ft long by 230ft wide -- more than the whole world -- so the buildings are
// brought in to about 200ft apart. That is the right thing to compress: the square's
// proportions are not what anyone remembers about it, and the buildings are.
//
// The domes are the reason this world exists, and there is one fact worth building the
// whole cathedral around: THE NINE DOMES ARE ALL DIFFERENT. Different patterns, different
// colours, different sizes -- spirals, chevrons, facets. Paint them all one colour and
// it becomes an ordinary Russian church. They were not even original: the cathedral stood
// white with gold domes for a century before the colour was added.
//
// House rules: feet at scale 1, origin at base centre, fresh materials per call,
// seededRandom never Math.random. See PropKit.js.

const BRICK = 0xb8553f;
const BRICK_DARK = 0x9c4836;
const BRICK_LIGHT = 0xcf7458;
const PANE = 0x3d4a57;
const TRIM = 0xefe9dc;
const TRIM_SHADE = 0xd8d0c0;
const GRANITE_RED = 0xa04a40;
const GRANITE_BLACK = 0x4c4849;
const GOLD = 0xe2b548;
const SNOW = 0xeef3f8;
const ROOF_GREEN = 0x2f6b4e;

// ---------------------------------------------------------------------------
// Domes
// ---------------------------------------------------------------------------

// The onion profile. Fatter and more sharply waisted than the Taj's -- a Russian onion
// bulges to well over its drum radius and then pinches into a narrow neck under the cross,
// which is what gives it the flame shape.
function onionProfile(radius, height, steps = 26) {
  const key = [
    [0.82, 0.0], [1.0, 0.10], [1.09, 0.24], [1.08, 0.38], [0.98, 0.52],
    [0.82, 0.64], [0.62, 0.75], [0.42, 0.84], [0.24, 0.91], [0.12, 0.96], [0.0, 1.0],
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

// The painted pattern on one dome, as a wrapping canvas.
//
// It MUST tile horizontally, since LatheGeometry runs u from 0 to 1 once round: any
// pattern whose left and right edges differ draws a visible seam straight down the dome.
// Every pattern here is therefore built from a whole number of repeats across the width.
function domeTexture(kind, a, b, repeats = 8) {
  return canvasTexture(384, 384, (ctx, w, h) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = b;
    const step = w / repeats;
    if (kind === 'spiral') {
      // Sheared stripes. The shear is a whole multiple of the tile height, so the stripe
      // that leaves the right edge re-enters at the left in the same place.
      for (let i = 0; i < repeats; i++) {
        ctx.beginPath();
        ctx.moveTo(i * step, 0);
        ctx.lineTo(i * step + step * 0.5, 0);
        ctx.lineTo(i * step + step * 0.5 + w, h);
        ctx.lineTo(i * step + w, h);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(i * step - w, 0);
        ctx.lineTo(i * step + step * 0.5 - w, 0);
        ctx.lineTo(i * step + step * 0.5, h);
        ctx.lineTo(i * step, h);
        ctx.closePath();
        ctx.fill();
      }
    } else if (kind === 'chevron') {
      for (let row = 0; row < 9; row++) {
        const y = (row / 9) * h;
        const rh = h / 9;
        if (row % 2) continue;
        ctx.beginPath();
        for (let i = 0; i <= repeats * 2; i++) {
          const x = (i / (repeats * 2)) * w;
          ctx.lineTo(x, y + (i % 2 ? rh : 0));
        }
        for (let i = repeats * 2; i >= 0; i--) {
          const x = (i / (repeats * 2)) * w;
          ctx.lineTo(x, y + rh + (i % 2 ? rh : 0));
        }
        ctx.closePath();
        ctx.fill();
      }
    } else if (kind === 'facet') {
      // Vertical ribs with a lozenge chain between them -- the "pineapple" dome.
      for (let i = 0; i < repeats; i++) {
        ctx.fillRect(i * step, 0, step * 0.22, h);
      }
      for (let i = 0; i < repeats; i++) {
        for (let j = 0; j < 7; j++) {
          const cx = i * step + step * 0.6;
          const cy = (j + 0.5) * (h / 7);
          ctx.beginPath();
          ctx.moveTo(cx, cy - h / 20);
          ctx.lineTo(cx + step * 0.22, cy);
          ctx.lineTo(cx, cy + h / 20);
          ctx.lineTo(cx - step * 0.22, cy);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (kind === 'ribbed') {
      for (let i = 0; i < repeats; i++) {
        ctx.fillRect(i * step, 0, step * 0.42, h);
      }
    } else if (kind === 'diamond') {
      for (let i = 0; i < repeats; i++) {
        for (let j = 0; j < 9; j++) {
          const cx = i * step + (j % 2 ? step * 0.5 : 0);
          const cy = (j + 0.5) * (h / 9);
          ctx.beginPath();
          ctx.moveTo(cx, cy - h / 18);
          ctx.lineTo(cx + step * 0.4, cy);
          ctx.lineTo(cx, cy + h / 18);
          ctx.lineTo(cx - step * 0.4, cy);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx + w, cy - h / 18);
          ctx.lineTo(cx + step * 0.4 + w, cy);
          ctx.lineTo(cx + w, cy + h / 18);
          ctx.lineTo(cx - step * 0.4 + w, cy);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    // A little vertical shading, so a dome is not uniformly bright top to bottom.
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(0,0,0,0.22)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

// ---------------------------------------------------------------------------
// The brick kit every building here is made from
// ---------------------------------------------------------------------------

const brickTile = (seed) => wallTile({ seed, rows: 14, cols: 5, joint: 2.4, depth: 0.2, vary: 0.13, grain: 0.7, size: 512 });
const brickMesh = (parts, seed, extra = {}) => masonryMesh(parts, brickTile(seed), { tile: 7, roughness: 0.9, bump: 0.7, grime: 0.09, foot: 5, ...extra });

/** A window: a hollow dark pane, a white moulding round it and a sill, standing against a wall. */
function windowOn(parts, { w, h, rise = w / 2, azimuth = 0, out, y, cx = 0, cz = 0, x = 0, trim = TRIM, pane = PANE, band = w * 0.16, deep = 0.3, n = 6 }) {
  const o = { w, h, rise };
  put(parts, standAt(plate(opening(o, n), 0.1), azimuth, out + 0.02, y, cx, cz, x), pane);
  put(parts, standAt(archTrim(o, band, deep, { n }), azimuth, out + deep * 0.4, y, cx, cz, x), trim);
  put(parts, standAt(new THREE.BoxGeometry(w + band * 3, band, deep * 1.7), azimuth, out + deep * 0.5, y - band / 2, cx, cz, x), trim);
}

// A kokoshnik: the keel-shaped gable that rings the foot of every Russian drum and steps up every
// tower. It is a FLAT PLATE standing against the wall with its point upward: a brick panel inside a
// white moulding.
function kokoshnik(parts, half, height, azimuth, out, y, cx = 0, cz = 0, { trim = TRIM, fill = BRICK, deep = half * 0.35 } = {}) {
  const o = { w: half * 1.5, h: 0.001, rise: height * 0.8 };
  put(parts, standAt(plate(opening(o, 6), deep), azimuth, out, y, cx, cz), fill);
  put(parts, standAt(archTrim(o, half * 0.25, deep * 1.7, { n: 6 }), azimuth, out, y, cx, cz), trim);
}

// An Orthodox cross: three bars, the lowest one slanted. That slant is the giveaway --
// straighten it and the church stops being Russian.
function orthodoxCross(parts, s, at) {
  const bar = (w, h, y, turn = 0) => put(parts, new THREE.BoxGeometry(w * s, h * s, 0.15 * s), GOLD, [at[0], at[1] + y * s, at[2]], [0, 0, turn]);
  bar(0.16, 3.4, 1.7);
  bar(1, 0.16, 2.85);
  bar(1.7, 0.18, 2.15);
  bar(1.1, 0.16, 0.9, 0.42);
  put(parts, new THREE.SphereGeometry(0.26 * s, 12, 9), GOLD, [at[0], at[1] + 0.1 * s, at[2]]);
}

const goldMesh = (parts) => partsMesh(parts, { roughness: 0.32, metalness: 0.45 });

// One painted dome on its drum: the drum with its ring of arched windows, the onion and the cross.
//
// The dome is its OWN mesh, because it is the one thing in the building that carries a real colour
// map, and a material with both a map and vertexColors multiplies them. The brick and the gold go
// into the caller's lists.
function paintedDome(g, brick, gold, { x = 0, y = 0, z = 0, drumR, drumH, domeR, domeH, pattern, colorA, colorB, repeats = 8 }) {
  put(brick, new THREE.CylinderGeometry(drumR, drumR * 1.04, drumH, 28), BRICK, [x, y + drumH / 2, z]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    put(brick, new THREE.CylinderGeometry(drumR * 0.07, drumR * 0.08, drumH * 0.9, 8), TRIM, [x + Math.sin(a) * drumR * 1.03, y + drumH * 0.45, z + Math.cos(a) * drumR * 1.03]);
    if (i % 2) windowOn(brick, { w: drumR * 0.24, h: drumH * 0.42, azimuth: a + Math.PI / 12, out: drumR * 0.99, y: y + drumH * 0.24, cx: x, cz: z, deep: drumR * 0.08, n: 4 });
  }
  put(brick, new THREE.CylinderGeometry(drumR * 1.2, drumR * 1.06, drumH * 0.1, 28), TRIM, [x, y + drumH, z]);
  put(brick, new THREE.TorusGeometry(drumR * 1.06, drumR * 0.045, 6, 28), TRIM, [x, y + drumH * 0.88, z], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) kokoshnik(brick, drumR * 0.38, drumR * 0.72, (i / 8) * Math.PI * 2, drumR * 1.02, y - drumR * 0.1, x, z);

  const dome = mesh(
    new THREE.LatheGeometry(onionProfile(domeR, domeH, 30), 40),
    standard({ map: domeTexture(pattern, colorA, colorB, repeats), roughness: 0.42, metalness: 0.12 }),
  );
  dome.position.set(x, y + drumH * 1.05, z);
  g.add(dome);
  put(gold, new THREE.CylinderGeometry(domeR * 0.08, domeR * 0.14, domeH * 0.14, 12), GOLD, [x, y + drumH * 1.05 + domeH, z]);
  orthodoxCross(gold, domeR * 0.3, [x, y + drumH * 1.05 + domeH * 1.05, z]);
}

// ---------------------------------------------------------------------------
// St Basil's
// ---------------------------------------------------------------------------

// Four big chapels on the axes, four smaller between them, and every dome different. The table is the
// whole personality of the building, so it is written out in full rather than generated: a loop that
// varied hue by index would give eight domes that are obviously the same dome eight times.
const DOMES = [
  { a: 0.00, big: true, pattern: 'spiral', colorA: '#2f7a4e', colorB: '#e8e2d2', repeats: 8 },
  { a: 0.25, big: true, pattern: 'facet', colorA: '#c8452f', colorB: '#e8e2d2', repeats: 9 },
  { a: 0.50, big: true, pattern: 'chevron', colorA: '#2e5fa8', colorB: '#e8e2d2', repeats: 8 },
  { a: 0.75, big: true, pattern: 'diamond', colorA: '#3f8a5c', colorB: '#d8a838', repeats: 7 },
  { a: 0.125, big: false, pattern: 'spiral', colorA: '#d8a838', colorB: '#8c3f2c', repeats: 7 },
  { a: 0.375, big: false, pattern: 'ribbed', colorA: '#e8e2d2', colorB: '#2e5fa8', repeats: 12 },
  { a: 0.625, big: false, pattern: 'chevron', colorA: '#d8a838', colorB: '#2f7a4e', repeats: 7 },
  { a: 0.875, big: false, pattern: 'facet', colorA: '#8c3f2c', colorB: '#d8b85a', repeats: 8 },
  { pattern: 'ribbed', colorA: '#d8a838', colorB: '#f0cd6a', repeats: 10 },
];

// The Cathedral of the Intercession on the Moat. Nine churches on one foundation: a tall
// central one under a TENT roof -- not an onion -- with eight chapels round it, four on
// the axes and four on the diagonals, each with its own dome.
//
// The plan is the design: the eight are arranged as an eight-pointed star round the ninth.
export function stBasils({ height = 155, radius = 34, seed = 5 } = {}) {
  const g = group(), brick = [], gold = [];
  const EIGHTH = Math.PI / 4;

  // The podium the whole thing stands on. The church proper starts about fifteen feet up, which is why
  // it looks like it is standing on tiptoe.
  const podiumH = height * 0.1, side = Math.PI / 8;
  put(brick, prismoid(radius * 1.35, radius * 1.3, podiumH, 16), BRICK_DARK);
  put(brick, prismoid(radius * 1.36, radius * 1.36, podiumH * 0.12, 16), TRIM_SHADE);
  put(brick, prismoid(radius * 1.35, radius * 1.35, podiumH * 0.1, 16), TRIM, [0, podiumH * 0.94, 0]);
  for (let i = 0; i < 16; i++) {
    if (i === 0) continue;
    const o = { w: radius * 0.3, h: podiumH * 0.34 };
    put(brick, standAt(plate(opening(o), 0.1), i * side, radius * 1.327, podiumH * 0.12), 0x6d3526);
    put(brick, standAt(archTrim(o, 0.5, 0.7), i * side, radius * 1.335, podiumH * 0.12), BRICK_LIGHT);
  }
  // The great stair up to the porch, between two sloping walls.
  const steps = 18, run = radius * 0.62, zTop = radius * 1.3, half = radius * 0.2;
  for (let i = 0; i < steps; i++) {
    const d = run * (1 - i / steps);
    put(brick, new THREE.BoxGeometry(half * 2, podiumH / steps, d), i % 2 ? TRIM_SHADE : TRIM, [0, podiumH * ((i + 0.5) / steps), zTop + d / 2]);
  }
  for (const s of [-1, 1]) {
    const wall = plate([[0, 0], [run * 1.08, 0], [run * 1.08, podiumH * 0.24], [run * 0.98, podiumH * 0.24], [0, podiumH * 1.24]], radius * 0.05).rotateY(-Math.PI / 2);
    put(brick, wall, BRICK_LIGHT, [s * (half + radius * 0.025), 0, zTop]);
    const cope = Math.hypot(run * 0.98, podiumH);
    put(brick, new THREE.BoxGeometry(radius * 0.085, 0.5, cope), TRIM, [s * (half + radius * 0.025), podiumH * 0.74 + 0.2, zTop + run * 0.49], [Math.atan2(podiumH, run * 0.98), 0, 0]);
    put(brick, new THREE.BoxGeometry(radius * 0.065, podiumH * 0.36, radius * 0.065), TRIM, [s * (half + radius * 0.025), podiumH * 0.18, zTop + run * 1.08]);
    put(brick, new THREE.SphereGeometry(radius * 0.036, 16, 12), TRIM, [s * (half + radius * 0.025), podiumH * 0.42, zTop + run * 1.08]);
  }

  // --- The central tower --------------------------------------------------
  const coreR = radius * 0.4, coreH = height * 0.44;
  put(brick, prismoid(coreR, coreR * 0.92, coreH, 8), BRICK, [0, podiumH, 0]);
  for (let i = 0; i < 8; i++) {
    const a = i * EIGHTH;
    put(brick, new THREE.CylinderGeometry(radius * 0.03, radius * 0.036, coreH, 8), TRIM, [Math.sin(a + side) * coreR * 1.04, podiumH + coreH / 2, Math.cos(a + side) * coreR * 1.04]);
    windowOn(brick, { w: radius * 0.1, h: coreH * 0.16, azimuth: a, out: coreR * 0.945, y: podiumH + coreH * 0.74, deep: 0.7 });
  }
  for (const t of [0.7, 1]) put(brick, prismoid(coreR * (1.05 - t * 0.08), coreR * (1.08 - t * 0.08), height * 0.012, 8), TRIM, [0, podiumH + coreH * t - height * 0.006, 0]);
  // Three tiers of kokoshniki stepping in below the tent -- the transition that makes the
  // tower look like it is gathering itself before the spire.
  for (let tier = 0; tier < 3; tier++) {
    const r = coreR * (0.95 - tier * 0.11), y = podiumH + coreH + tier * height * 0.028;
    put(brick, prismoid(r * 0.96, r * 0.88, height * 0.034, 8), BRICK_DARK, [0, y, 0]);
    for (let i = 0; i < 8; i++) kokoshnik(brick, r * 0.42, r * 0.5, i * EIGHTH + (tier % 2 ? side : 0), r * (tier % 2 ? 1 : 0.95), y, 0, 0, { fill: tier % 2 ? BRICK_LIGHT : BRICK });
  }

  // The tent (shatyor). Eight-sided, steep, and it is NOT an onion: this is the one
  // feature that distinguishes the central church from the eight around it.
  const tentBase = podiumH + coreH + height * 0.09, tentH = height * 0.28, tentR = coreR * 0.76;
  put(brick, prismoid(tentR, tentR * 0.12, tentH, 8), BRICK_DARK, [0, tentBase, 0]);
  const k = 1 / Math.cos(side), slope = Math.atan2(tentR * 0.88 * k, tentH);
  for (let i = 0; i < 8; i++) {
    const a = i * EIGHTH + side;
    const rib = new THREE.BoxGeometry(radius * 0.035, Math.hypot(tentH, tentR * 0.88 * k), radius * 0.035);
    rib.rotateX(-slope);
    put(brick, standAt(rib, a, tentR * 0.56 * k, tentBase + tentH / 2), TRIM);
    // Little windows with gables of their own, up the slope.
    for (const [t, s] of [[0.1, 1], [0.38, 0.72]]) {
      const out = tentR * (1 - t * 0.88);
      windowOn(brick, { w: radius * 0.05 * s, h: radius * 0.07 * s, azimuth: i * EIGHTH, out: out * 0.99, y: tentBase + tentH * t, deep: 1.1 * s, n: 4 });
      kokoshnik(brick, radius * 0.06 * s, radius * 0.1 * s, i * EIGHTH, out * 0.99, tentBase + tentH * t + radius * 0.1 * s, 0, 0, { deep: 1.6 * s });
    }
  }

  // The small gold dome that finishes the tent.
  paintedDome(g, brick, gold, { x: 0, y: tentBase + tentH, z: 0, drumR: radius * 0.1, drumH: height * 0.045, domeR: radius * 0.14, domeH: height * 0.07, ...DOMES[8] });

  // --- The eight chapels --------------------------------------------------
  for (const c of DOMES.slice(0, 8)) {
    const ang = c.a * Math.PI * 2 + Math.PI / 8;
    const dist = c.big ? radius * 0.86 : radius * 0.92;
    const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
    const tR = c.big ? radius * 0.25 : radius * 0.18, tH = c.big ? height * 0.42 : height * 0.31;
    put(brick, prismoid(tR, tR * 0.94, tH, 8), BRICK, [x, podiumH, z]);
    for (const t of [0.45, 0.72, 1]) put(brick, prismoid(tR * (1.07 - t * 0.06), tR * (1.1 - t * 0.06), height * 0.01, 8), TRIM, [x, podiumH + tH * t - height * 0.005, z]);
    for (let i = 0; i < 8; i++) {
      const a = i * EIGHTH;
      put(brick, new THREE.CylinderGeometry(tR * 0.07, tR * 0.08, tH, 8), TRIM, [x + Math.sin(a + side) * tR * 1.04, podiumH + tH / 2, z + Math.cos(a + side) * tR * 1.04]);
      windowOn(brick, { w: tR * 0.26, h: tH * 0.14, azimuth: a, out: tR * 0.965, y: podiumH + tH * 0.5, cx: x, cz: z, deep: 0.5, n: 5 });
      // A brick panel with a rosette above, which is where the real one keeps its ornament.
      put(brick, standAt(new THREE.CylinderGeometry(tR * 0.15, tR * 0.15, 0.5, 16).rotateX(Math.PI / 2), a, tR * 0.955, podiumH + tH * 0.86, x, z), i % 2 ? TRIM : BRICK_LIGHT);
    }
    // Two tiers of kokoshniki under each chapel's drum.
    for (let tier = 0; tier < 2; tier++) {
      const r = tR * (0.98 - tier * 0.2), y = podiumH + tH + tier * height * 0.024;
      put(brick, prismoid(r * 0.95, r * 0.85, height * 0.034, 8), BRICK_DARK, [x, y, z]);
      for (let i = 0; i < 8; i++) kokoshnik(brick, r * 0.44, r * 0.56, i * EIGHTH + (tier ? side : 0), r * 0.95, y, x, z, { fill: tier ? BRICK_LIGHT : BRICK });
    }
    paintedDome(g, brick, gold, { x, y: podiumH + tH + height * 0.05, z, drumR: tR * 0.62, drumH: c.big ? height * 0.1 : height * 0.075, domeR: tR * 0.86, domeH: c.big ? height * 0.17 : height * 0.13, ...c });
  }

  // The gallery that ties the nine together at podium level: a covered walk with a window in every bay.
  const galleryH = height * 0.11;
  put(brick, prismoid(radius * 1.18, radius * 1.17, galleryH, 16), BRICK_LIGHT, [0, podiumH, 0]);
  put(brick, prismoid(radius * 1.24, radius * 1.08, height * 0.028, 16), ROOF_GREEN, [0, podiumH + galleryH, 0]);
  put(brick, prismoid(radius * 1.23, radius * 1.23, height * 0.01, 16), TRIM, [0, podiumH + galleryH - height * 0.006, 0]);
  for (let i = 0; i < 16; i++) {
    const a = i * side;
    put(brick, standAt(new THREE.BoxGeometry(radius * 0.06, galleryH, radius * 0.06), a + side / 2, radius * 1.19, podiumH + galleryH / 2), TRIM);
    if (i) windowOn(brick, { w: radius * 0.2, h: galleryH * 0.38, azimuth: a, out: radius * 1.18, y: podiumH + galleryH * 0.2, deep: 0.7 });
  }

  // The tent-roofed porch at the head of the stair.
  const pR = radius * 0.21, pH = height * 0.125, pz = radius * 1.22;
  for (let i = 0; i < 4; i++) put(brick, standAt(holedWall(pR * 2, pH, 1.4, [{ w: pR * 1.15, h: pH * 0.42 }]), i * Math.PI / 2, pR - 0.7, podiumH, 0, pz), BRICK_LIGHT);
  for (let i = 0; i < 4; i++) put(brick, standAt(archTrim({ w: pR * 1.15, h: pH * 0.42 }, 0.7, 0.8), i * Math.PI / 2, pR + 0.2, podiumH, 0, pz), TRIM);
  for (const s of [-1, 1]) for (const q of [-1, 1]) put(brick, new THREE.BoxGeometry(1.5, pH, 1.5), TRIM, [s * pR, podiumH + pH / 2, pz + q * pR]);
  put(brick, prismoid(pR * 1.12, pR * 1.12, 1.1, 4), TRIM, [0, podiumH + pH, pz]);
  put(brick, prismoid(pR * 1.05, pR * 0.06, height * 0.13, 4), ROOF_GREEN, [0, podiumH + pH + 1, pz]);
  orthodoxCross(gold, 1.6, [0, podiumH + pH + 1 + height * 0.128, pz]);

  g.add(brickMesh(brick, seed), goldMesh(gold));
  return g;
}

/** One of the nine domes by itself, set down on a stone block where a student can walk round it. */
export function onionDome({ which = 0, height = 10, plinth = 2.4 } = {}) {
  const g = group(), brick = [], gold = [], d = DOMES[Math.abs(Math.round(which)) % DOMES.length];
  const r = height * 0.2;
  put(brick, prismoid(r * 1.5, r * 1.44, plinth, 8), 0xb9b4ac);
  put(brick, prismoid(r * 1.58, r * 1.58, 0.24, 8), 0xd6d2ca, [0, plinth - 0.12, 0]);
  paintedDome(g, brick, gold, { x: 0, y: plinth + 0.16, z: 0, drumR: r * 0.9, drumH: height * 0.24, domeR: r * 1.25, domeH: height * 0.44, ...d });
  g.add(masonryMesh(brick, plasterTile({ seed: which + 1, size: 128, grain: 0.3, stain: 0.2 }), { tile: 6, grime: 0.05 }), goldMesh(gold));
  return g;
}

// ---------------------------------------------------------------------------
// The Kremlin
// ---------------------------------------------------------------------------

// A run of the Kremlin wall. The merlons are SWALLOWTAILS -- a two-pronged M -- and that
// is not decoration, it is an import: the Milanese architects who built this wall in the
// 1490s brought the profile from the Ghibelline castles of northern Italy.
export function kremlinWall({ length = 90, height = 26, depth = 12, merlons = true, seed = 7 } = {}) {
  const parts = [], snow = [];
  const bodyH = height * 0.8, face = depth * 0.12;
  put(parts, new THREE.BoxGeometry(length, bodyH, depth - face * 2), BRICK_DARK, [0, bodyH / 2, 0]);
  // Blind arcading down both faces, which every stretch of this wall carries.
  const bays = Math.max(3, Math.round(length / 11)), bw = length / bays;
  for (let i = 0; i < bays; i++) for (const s of [1, -1]) {
    const x = (i - (bays - 1) / 2) * bw;
    put(parts, holedWall(bw, bodyH, face, [{ y: bodyH * 0.16, w: bw * 0.7, h: bodyH * 0.36, rise: bw * 0.3 }]), BRICK, [x, 0, s * (depth - face) / 2]);
    put(snow, new THREE.BoxGeometry(bw * 0.7, 0.3, face * 0.9), SNOW, [x, bodyH * 0.16 + 0.1, s * (depth - face * 0.9) / 2]);
  }
  put(parts, new THREE.BoxGeometry(length, height * 0.035, depth * 1.05), TRIM_SHADE, [0, bodyH * 0.87, 0]);
  put(parts, new THREE.BoxGeometry(length, bodyH * 0.1, depth * 1.03), BRICK, [0, bodyH * 0.06, 0]);
  if (merlons) {
    const count = Math.max(4, Math.round(length / 7.5)), step = length / count, w = step * 0.68, mh = height * 0.2;
    const tail = [[-0.5, 0], [0.5, 0], [0.5, 1], [0.34, 1.02], [0.16, 0.9], [0, 0.62], [-0.16, 0.9], [-0.34, 1.02], [-0.5, 1]];
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * step;
      for (const s of [1, -1]) {
        const z = s * depth * 0.4;
        put(parts, plate(tail.map(([u, v]) => [u * w, v * mh]), depth * 0.16), BRICK, [x, bodyH, z]);
        for (const q of [-1, 1]) put(snow, new THREE.SphereGeometry(1, 10, 6), SNOW, [x + q * w * 0.38, bodyH + mh * 0.99, z], [0, 0, 0], { scale: [w * 0.15, 0.32, depth * 0.09] });
      }
    }
    put(snow, new THREE.BoxGeometry(length, 0.4, depth * 0.62), SNOW, [0, bodyH + 0.15, 0]);
  }
  return group(brickMesh(parts, seed), partsMesh(snow, { roughness: 0.95 }));
}

// The clock: Roman numerals, gold on black, and the real one is 20ft across.
function clockFace() {
  return canvasTexture(384, 384, (ctx, w, h) => {
    ctx.fillStyle = '#15120f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ctx.fillStyle = '#e6b84a';
    ctx.lineWidth = 15;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.465, 0, 7); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.27, 0, 7); ctx.stroke();
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
      ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate((i / 12) * Math.PI * 2); ctx.fillText(n, 0, -w * 0.36); ctx.restore();
    });
    // Ten past ten: the two hands clear of each other, and of the XII.
    for (const [turn, reach, thick] of [[60, 0.36, 9], [-55, 0.25, 14]]) {
      ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(turn * Math.PI / 180); ctx.lineWidth = thick;
      ctx.beginPath(); ctx.moveTo(0, w * 0.06); ctx.lineTo(0, -w * reach); ctx.stroke(); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 15, 0, 7); ctx.fill();
  });
}

/** A five-pointed star with a ridge down every arm, back and front, so that each facet catches light. */
function rubyStar(R) {
  const rim = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, r = i % 2 ? R * 0.4 : R; return [Math.sin(a) * r, Math.cos(a) * r]; });
  const position = [];
  rim.forEach(([x, y], i) => {
    const [u, v] = rim[(i + 1) % 10];
    position.push(0, 0, R * 0.24, u, v, 0, x, y, 0, 0, 0, -R * 0.24, x, y, 0, u, v, 0);
  });
  const star = new THREE.BufferGeometry();
  star.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  star.computeVertexNormals();
  const gold = [];
  rim.forEach(([x, y], i) => {
    const [u, v] = rim[(i + 1) % 10], l = Math.hypot(u - x, v - y);
    put(gold, new THREE.CylinderGeometry(R * 0.035, R * 0.035, l, 6), GOLD, [(x + u) / 2, (y + v) / 2, 0], [0, 0, Math.atan2(v - y, u - x) - Math.PI / 2]);
  });
  put(gold, new THREE.CylinderGeometry(R * 0.07, R * 0.12, R * 0.9, 10), GOLD, [0, -R * 0.8, 0]);
  const body = mesh(star, standard({ color: 0xd8202a, roughness: 0.25, emissive: 0xb01018, emissiveIntensity: 0.9 }));
  return new THREE.Group().add(body, goldMesh(gold));
}

// The Spasskaya Tower: the gate tower on the square, with the clock and, since 1937, a
// ruby star on top where a double-headed imperial eagle used to be.
//
// The brick tower is Italian work of 1491. Everything from the white lace belt up was set on it in the
// 1620s in a different style, which is exactly how it looks. The star turns in the wind.
export function kremlinTower({ height = 130, base = 18, clock = true, star = true, spire = true, seed = 11 } = {}) {
  const g = group(), brick = [], snow = [], gold = [];
  const H = height, B = base;
  const four = (fn) => { for (let i = 0; i < 4; i++) fn(i * Math.PI / 2, i); };

  // The gate tower: a tall brick box with a white portal back and front.
  const bodyH = H * 0.44, half = B * 0.5;
  put(brick, prismoid(half * 1.12, half * 1.06, H * 0.03), TRIM_SHADE);
  put(brick, prismoid(half, half * 0.965, bodyH), BRICK);
  const gate = { w: B * 0.4, h: bodyH * 0.22 };
  four((a, i) => {
    for (const s of [-1, 1]) put(brick, standAt(new THREE.BoxGeometry(B * 0.08, bodyH, B * 0.05), a, half * 0.985, bodyH / 2, 0, 0, s * B * 0.44), BRICK_LIGHT);
    if (i % 2 === 0) {
      put(brick, standAt(plate(opening(gate), 0.2), a, half + 0.02), 0x5b3a26);
      put(brick, standAt(archTrim(gate, B * 0.05, 1), a, half + 0.2), TRIM);
      put(brick, standAt(archTrim({ w: gate.w + B * 0.14, h: gate.h }, B * 0.03, 0.7), a, half + 0.1), TRIM_SHADE);
      for (let q = 0; q < 5; q++) for (const s of [-1, 1]) put(brick, standAt(new THREE.BoxGeometry(gate.w * 0.4, 0.25, 0.2), a, half + 0.14, gate.h * (0.12 + q * 0.21), 0, 0, s * gate.w * 0.24), 0x7d5334);
      put(brick, standAt(new THREE.BoxGeometry(0.18, gate.h * 1.3, 0.3), a, half + 0.1, gate.h * 0.65), 0x3a2418);
      put(brick, standAt(new THREE.BoxGeometry(B * 0.2, B * 0.26, 0.5), a, half + 0.1, bodyH * 0.56), TRIM);
      put(gold, standAt(new THREE.BoxGeometry(B * 0.15, B * 0.21, 0.5), a, half + 0.18, bodyH * 0.56), GOLD);
    } else windowOn(brick, { w: B * 0.11, h: bodyH * 0.09, azimuth: a, out: half * 0.99, y: bodyH * 0.4 });
    for (const s of [-1, 1]) windowOn(brick, { w: B * 0.07, h: bodyH * 0.07, azimuth: a, out: half * 0.97, y: bodyH * 0.74, x: s * B * 0.2 });
    // The white stone lace: a belt of little arches carrying a parapet.
    for (let q = 0; q < 6; q++) put(brick, standAt(archTrim({ w: B * 0.105, h: B * 0.05 }, B * 0.028, 0.8, { n: 5 }), a, half * 1.0, bodyH * 0.9, 0, 0, (q - 2.5) * B * 0.166), TRIM);
    for (let q = 0; q < 5; q++) put(brick, standAt(plate([[-0.5, 0], [0.5, 0], [0.5, 0.6], [0.24, 0.6], [0, 1], [-0.24, 0.6], [-0.5, 0.6]].map(([u, v]) => [u * B * 0.13, v * H * 0.03]), 0.6), a, half * 1.02, bodyH + H * 0.012, 0, 0, (q - 2) * B * 0.18), TRIM);
  });
  put(brick, prismoid(half * 1.03, half * 1.09, H * 0.014), TRIM, [0, bodyH, 0]);
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    put(brick, prismoid(B * 0.055, B * 0.045, H * 0.045), TRIM, [s * half, bodyH, q * half]);
    put(brick, prismoid(B * 0.06, 0.05, H * 0.05), TRIM, [s * half, bodyH + H * 0.045, q * half]);
    put(gold, new THREE.SphereGeometry(B * 0.022, 10, 8), GOLD, [s * half, bodyH + H * 0.096, q * half]);
  }

  // The stage that carries the clock.
  const upperH = H * 0.2, u = B * 0.4, y1 = bodyH;
  put(brick, prismoid(u, u * 0.96, upperH), BRICK, [0, y1, 0]);
  four((a) => {
    for (const s of [-1, 1]) for (const [x, r] of [[0.95, 0.045], [0.72, 0.03]]) {
      put(brick, standAt(new THREE.CylinderGeometry(B * r, B * r * 1.1, upperH, 10), a, u * 1.0, y1 + upperH / 2, 0, 0, s * u * x), TRIM);
    }
    if (clock) put(brick, standAt(new THREE.CylinderGeometry(B * 0.32, B * 0.32, 0.9, 40).rotateX(Math.PI / 2), a, u + 0.4, y1 + upperH * 0.53), TRIM);
    else windowOn(brick, { w: B * 0.22, h: upperH * 0.34, azimuth: a, out: u * 0.98, y: y1 + upperH * 0.28, deep: 0.6 });
    kokoshnik(brick, B * 0.2, B * 0.26, a, u * 0.98, y1 + upperH + H * 0.008);
  });
  put(brick, prismoid(u * 1.06, u * 1.14, H * 0.014), TRIM, [0, y1 + upperH - H * 0.004, 0]);
  put(snow, prismoid(u * 1.1, u * 0.7, 0.7), SNOW, [0, y1 + upperH + H * 0.01, 0]);
  for (const s of [-1, 1]) for (const q of [-1, 1]) put(brick, prismoid(B * 0.05, 0.04, H * 0.07), TRIM, [s * u, y1 + upperH, q * u]);

  // The belfry: eight open arches with the bells hanging inside, then the green tent.
  const belfryH = H * 0.11, y2 = y1 + upperH, o = B * 0.27;
  put(brick, prismoid(o * 1.1, o * 1.1, H * 0.02, 8), BRICK, [0, y2, 0]);
  for (let i = 0; i < 8; i++) {
    const w = o * 2 * Math.tan(Math.PI / 8), a = i * Math.PI / 4;
    put(brick, standAt(holedWall(w, belfryH, 0.7, [{ y: H * 0.02, w: w * 0.6, h: belfryH * 0.46 }], 6), a, o - 0.35, y2), TRIM);
    kokoshnik(brick, w * 0.46, w * 0.55, a, o * 0.95, y2 + belfryH);
  }
  for (const [r, y] of [[0.42, 0.46], [0.24, 0.3]]) put(gold, new THREE.LatheGeometry([[0, 1], [0.35, 0.98], [0.5, 0.7], [0.62, 0.3], [1, 0]].reverse().map(([x, v]) => new THREE.Vector2(x * o * r, v * o * r * 1.6)), 18), 0xb98a3a, [r > 0.3 ? 0 : o * 0.5, y2 + belfryH * y, 0]);
  put(brick, prismoid(o * 1.02, o * 1.12, H * 0.012, 8), TRIM, [0, y2 + belfryH - H * 0.006, 0]);

  const spireBase = y2 + belfryH, spireH = H * 0.19;
  if (spire) {
    put(brick, prismoid(o * 0.98, o * 0.09, spireH, 8), ROOF_GREEN, [0, spireBase, 0]);
    const run = (o * 0.89) / Math.cos(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.BoxGeometry(0.4, Math.hypot(spireH, run), 0.4).rotateX(-Math.atan2(run, spireH));
      put(brick, standAt(rib, (i + 0.5) * Math.PI / 4, (o * 0.535) / Math.cos(Math.PI / 8), spireBase + spireH / 2), 0x86a58f);
      if (i % 2 === 0) windowOn(brick, { w: o * 0.16, h: o * 0.2, azimuth: i * Math.PI / 4, out: o * 0.76, y: spireBase + spireH * 0.2, deep: 1.2 });
    }
    put(gold, new THREE.SphereGeometry(B * 0.05, 14, 10), GOLD, [0, spireBase + spireH, 0]);
    put(gold, new THREE.CylinderGeometry(B * 0.018, B * 0.03, H * 0.05, 8), GOLD, [0, spireBase + spireH + H * 0.025, 0]);
    if (!star) { // a flag-shaped weather vane
      put(gold, plate([[0, 0], [B * 0.2, B * 0.03], [B * 0.14, B * 0.07], [B * 0.2, B * 0.11], [0, B * 0.14]], 0.2), GOLD, [0, spireBase + spireH + H * 0.03, 0]);
    }
  }
  g.add(brickMesh(brick, seed), partsMesh(snow, { roughness: 0.95 }), goldMesh(gold));

  if (clock) {
    const map = clockFace(), dials = [];
    four((a) => put(dials, standAt(new THREE.CircleGeometry(B * 0.29, 40), a, u + 0.87, y1 + upperH * 0.53), 0xffffff));
    const dial = mesh(mergeParts(dials), standard({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35 }));
    dial.castShadow = false;
    g.add(dial);
  }
  if (star) {
    const s = rubyStar(B * 0.21), y = spireBase + spireH + H * 0.075;
    s.position.y = y;
    s.traverse((q) => { q.castShadow = false; });
    g.add(s);
    if (clock) {
      // A point light, so the star actually throws colour onto the spire under it. Only the great tower's.
      const glow = new THREE.PointLight(0xff3b44, 6, 34, 2);
      glow.position.y = y;
      g.add(glow);
    }
    g.userData.tick = { t: seed, update(dt) { if (reducedMotion()) return; this.t += dt; s.rotation.y = this.t * 0.22 + Math.sin(this.t * 0.5) * 0.4; } };
  }
  return g;
}

// Behind the wall: Ivan the Great's bell tower, for centuries the tallest building in Moscow, and the
// five gold domes of the cathedral beside it. Made to be read over the top of the wall, so it is plain below.
export function kremlinCathedrals({ height = 118, seed = 21 } = {}) {
  const g = group(), wall = [], gold = [], H = height;
  const WHITE = 0xf1ece0;
  let y = 0;
  for (const [r, h] of [[0.085, 0.36], [0.066, 0.22], [0.05, 0.14]]) {
    put(wall, prismoid(H * r * 1.03, H * r, H * h, 8), WHITE, [0, y, 0]);
    for (let i = 0; i < 8; i++) windowOn(wall, { w: H * r * 0.42, h: H * h * 0.16, azimuth: i * Math.PI / 4, out: H * r * 1.005, y: y + H * h * 0.72, trim: TRIM_SHADE, n: 5, deep: 0.5 });
    y += H * h;
    put(wall, prismoid(H * r * 1.05, H * r * 1.14, H * 0.012, 8), TRIM_SHADE, [0, y - H * 0.008, 0]);
  }
  put(wall, new THREE.CylinderGeometry(H * 0.042, H * 0.044, H * 0.08, 24), WHITE, [0, y + H * 0.04, 0]);
  put(gold, new THREE.LatheGeometry(onionProfile(H * 0.05, H * 0.13, 26), 32), GOLD, [0, y + H * 0.08, 0]);
  orthodoxCross(gold, H * 0.014, [0, y + H * 0.205, 0]);
  // The Cathedral of the Assumption: a plain white box in five bays under five gold helmets.
  const cz = H * 0.42, w = H * 0.34, d = H * 0.26, ch = H * 0.34;
  put(wall, new THREE.BoxGeometry(w, ch, d), WHITE, [0, ch / 2, cz]);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = (i - 1.5) * w / 4;
    put(wall, plate(opening({ w: w / 4, h: 0.01 }), d * 0.98), WHITE, [x, ch, cz]);
    windowOn(wall, { w: w * 0.04, h: ch * 0.2, azimuth: s > 0 ? 0 : Math.PI, out: d / 2, y: ch * 0.56, cz, x: s * x, trim: TRIM_SHADE });
  }
  for (const [x, z, r] of [[0, 0, 0.055], [-1, -1, 0.04], [1, -1, 0.04], [-1, 1, 0.04], [1, 1, 0.04]]) {
    const at = [x * w * 0.3, ch, cz + z * d * 0.27], dh = H * (r > 0.05 ? 0.17 : 0.13);
    put(wall, new THREE.CylinderGeometry(H * r * 0.9, H * r * 0.92, dh, 20), WHITE, [at[0], ch + dh / 2, at[2]]);
    put(gold, new THREE.LatheGeometry(onionProfile(H * r, H * r * 2.1, 22), 26), GOLD, [at[0], ch + dh, at[2]]);
    orthodoxCross(gold, H * 0.011, [at[0], ch + dh + H * r * 2.05, at[2]]);
  }
  g.add(masonryMesh(wall, plasterTile({ seed, size: 256 }), { tile: 16, grime: 0.06 }), goldMesh(gold));
  return g;
}

// Lenin's mausoleum: a stepped pyramid in red and black granite, small and very heavy.
// The stone was chosen for what it does under a grey sky -- polished labradorite in the
// bands, which is nearly black and flashes blue when the light catches it.
export function leninMausoleum({ width = 40, height = 24, depth = 30, seed = 13 } = {}) {
  const parts = [], W = width, H = height, D = depth;
  const block = (w, h, d, y, tone) => put(parts, new THREE.BoxGeometry(w, h, d), tone, [0, y + h / 2, 0]);
  block(W * 1.0, H * 0.05, D * 1.0, 0, GRANITE_BLACK);
  block(W * 0.96, H * 0.25, D * 0.96, H * 0.05, GRANITE_RED);
  block(W * 0.98, H * 0.05, D * 0.98, H * 0.3, GRANITE_BLACK);
  // The tiers, each a red step with a thin black lip.
  let y = H * 0.35;
  for (let i = 0; i < 4; i++) {
    const w = W * (0.78 - i * 0.1), d = D * (0.78 - i * 0.1), h = H * (0.13 - i * 0.012);
    block(w, h, d, y, i === 1 ? GRANITE_BLACK : GRANITE_RED);
    y += h;
    block(w * 1.012, H * 0.012, d * 1.012, y, 0x4a4644);
    y += H * 0.012;
  }
  // The little pavilion on top: square piers and a slab.
  const pw = W * 0.34, pd = D * 0.34, ph = H * 0.1;
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) put(parts, new THREE.BoxGeometry(W * 0.018, ph, W * 0.018), GRANITE_BLACK, [(i / 6 - 0.5) * pw, y + ph / 2, s * pd / 2]);
  for (let i = 1; i < 5; i++) for (const s of [-1, 1]) put(parts, new THREE.BoxGeometry(W * 0.018, ph, W * 0.018), GRANITE_BLACK, [s * pw / 2, y + ph / 2, (i / 5 - 0.5) * pd]);
  block(pw * 0.8, ph, pd * 0.8, y, GRANITE_RED);
  block(pw * 1.1, H * 0.04, pd * 1.12, y + ph, GRANITE_BLACK);
  block(pw * 0.95, H * 0.03, pd * 0.95, y + ph + H * 0.04, GRANITE_RED);
  // The doorway in its black portal, and steps up to it.
  const zf = D * 0.48;
  put(parts, plate([[-W * 0.14, 0], [W * 0.14, 0], [W * 0.14, H * 0.3], [-W * 0.14, H * 0.3]], D * 0.09, [[[-W * 0.055, 0.01], [-W * 0.055, H * 0.23], [W * 0.055, H * 0.23], [W * 0.055, 0.01]]]), GRANITE_BLACK, [0, 0, zf + D * 0.02]);
  put(parts, new THREE.BoxGeometry(W * 0.11, H * 0.23, 0.2), 0x6b4a2c, [0, H * 0.115, zf + 0.15]);
  put(parts, new THREE.BoxGeometry(0.12, H * 0.22, 0.3), 0xd6b160, [0, H * 0.11, zf + 0.16]);
  for (let i = 0; i < 2; i++) put(parts, new THREE.BoxGeometry(W * (0.3 - i * 0.04), 0.4, D * (0.16 - i * 0.04)), 0x8d8984, [0, 0.2 + i * 0.4, zf + D * 0.07]);
  // The stands either side, where the leaders stood to watch the parades.
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    put(parts, new THREE.BoxGeometry(W * 0.26, H * 0.055, D * (0.5 - i * 0.1)), i % 2 ? 0xa5a09a : GRANITE_RED, [s * W * 0.62, H * 0.055 * (i + 0.5), -D * i * 0.05]);
  }
  const stone = masonryMesh(parts, wallTile({ seed, rows: 4, cols: 2, joint: 2, depth: 0.3, vary: 0.1, grain: 1.6 }), { tile: 9, roughness: 0.3, bump: 0.25, grime: 0.03 });
  // The name, in the one place it appears, in Cyrillic: red letters let into the black stone.
  const tex = canvasTexture(512, 112, (ctx, w, h) => {
    ctx.fillStyle = '#26211f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c0453a'; ctx.font = 'bold 84px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ЛЕНИН', w / 2, h / 2 + 5);
  });
  const sign = mesh(new THREE.PlaneGeometry(W * 0.25, H * 0.06 * 1.5), standard({ map: tex, roughness: 0.35 }), 0, H * 0.265, zf + D * 0.066);
  sign.castShadow = false;
  const snow = [];
  put(snow, new THREE.BoxGeometry(pw * 0.92, 0.35, pd * 0.92), SNOW, [0, y + ph + H * 0.07 + 0.1, 0]);
  for (const s of [-1, 1]) put(snow, new THREE.BoxGeometry(W * 0.25, 0.3, D * 0.18), SNOW, [s * W * 0.62, H * 0.22 + 0.1, -D * 0.15]);
  return group(stone, partsMesh(snow, { roughness: 0.95 }), sign);
}

// ---------------------------------------------------------------------------
// The two long buildings
// ---------------------------------------------------------------------------

// What is behind the windows: warm shops with their goods in shadow, repeated once a bay.
function litWindows({ glow = '#ffd27a', deep = '#e0963a', bar = '#5a4630', panes = 4, rows = 6 } = {}) {
  const t = canvasTexture(256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, deep); g.addColorStop(0.5, glow); g.addColorStop(1, deep);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(110,60,20,0.35)';
    for (let i = 0; i < 9; i++) { const x = (i * 71) % w; ctx.fillRect(x, h - 40 - ((i * 37) % 50), 16 + (i % 3) * 9, 90); }
    ctx.fillStyle = bar;
    for (let i = 0; i <= panes; i++) ctx.fillRect((i / panes) * w - 2.5, 0, 5, h);
    for (let i = 0; i <= rows; i++) ctx.fillRect(0, (i / rows) * h - 2.5, w, 5);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function glowPane(width, height, repeat, map, at) {
  const plane = new THREE.PlaneGeometry(width, height), uv = plane.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeat);
  const m = mesh(plane, standard({ map, roughness: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.55 }), ...at);
  m.castShadow = false;
  return m;
}

// GUM: the department store down the east side. Built in 1893 as a glass-roofed shopping
// arcade, and its front is an enormous run of arched bays with two pointed towers over the
// middle door -- the only part anyone can draw from memory, so it is the part that has to be right.
// In winter its whole outline is picked out in light bulbs.
export function gumStore({ length = 190, height = 46, depth = 34, seed = 17 } = {}) {
  const g = group(), parts = [], snow = [], bulbs = [];
  const STONE = 0xf0e0be, PALE = 0xfbf3e0, SHADE = 0xd9c7a2, ROOF = 0x587266;
  const H = height, bodyH = H * 0.78, front = depth / 2, thick = 1.6, gW = length * 0.19;
  put(parts, new THREE.BoxGeometry(length, bodyH, depth - thick - 0.4), STONE, [0, bodyH / 2, -(thick + 0.4) / 2]);
  g.add(glowPane(length, bodyH, Math.round(length / 12) * 2, litWindows(), [0, bodyH / 2, front - thick - 0.1]));

  const each = Math.max(2, Math.round((length - gW) / 2 / 12)), bw = (length - gW) / 2 / each;
  for (const s of [-1, 1]) for (let i = 0; i < each; i++) {
    const x = s * (gW / 2 + (i + 0.5) * bw), end = i === each - 2;
    const holes = [{ w: bw * 0.66, h: bodyH * 0.2, y: 0.8, rise: bw * 0.33 }];
    for (const q of [-1, 1]) holes.push({ x: q * bw * 0.2, y: bodyH * 0.45, w: bw * 0.26, h: bodyH * 0.12 }, { x: q * bw * 0.2, y: bodyH * 0.74, w: bw * 0.24, h: bodyH * 0.1 });
    put(parts, holedWall(bw, bodyH, thick, holes, 8), STONE, [x, 0, front - thick / 2]);
    put(parts, archTrim(holes[0], bw * 0.05, 0.5), PALE, [x, 0, front + 0.15]);
    put(parts, new THREE.BoxGeometry(bw * 0.09, bw * 0.13, 0.9), PALE, [x, 0.8 + bodyH * 0.2 + bw * 0.35, front + 0.2]);
    for (const h of holes.slice(1)) {
      put(parts, archTrim(h, bw * 0.035, 0.4, { n: 6 }), PALE, [x, 0, front + 0.1]);
      put(parts, new THREE.BoxGeometry(h.w * 1.5, 0.4, 0.9), PALE, [x + h.x, h.y - 0.2, front + 0.25]);
      put(snow, new THREE.BoxGeometry(h.w * 1.45, 0.16, 0.8), SNOW, [x + h.x, h.y + 0.05, front + 0.28]);
    }
    put(parts, new THREE.BoxGeometry(bw * 0.13, bodyH, 0.9), PALE, [x + s * bw / 2, bodyH / 2, front + 0.15]);
    put(parts, new THREE.BoxGeometry(bw * 0.2, 1.4, 1.5), SHADE, [x + s * bw / 2, 0.7, front + 0.2]);
    if (end) { // the pavilion near each end, with a roof of its own
      put(parts, new THREE.BoxGeometry(bw * 1.1, H * 0.12, depth * 0.3), STONE, [x, bodyH + H * 0.06, front - depth * 0.15]);
      put(parts, prismoid(bw * 0.56, bw * 0.14, H * 0.2), ROOF, [x, bodyH + H * 0.12, front - depth * 0.15]);
      kokoshnik(parts, bw * 0.34, bw * 0.4, 0, front - 0.2, bodyH + H * 0.02, x, 0, { fill: STONE, trim: PALE });
    }
  }
  // Cornices right along, the snow lying on them and the bulbs strung under them.
  for (const [y, h, out] of [[0.385, 0.035, 0.7], [0.68, 0.03, 0.55], [0.985, 0.045, 1.1]]) {
    for (const s of [-1, 1]) {
      const w = (length - gW) / 2, x = s * (gW + w) / 2;
      put(parts, new THREE.BoxGeometry(w, bodyH * h, thick + out), PALE, [x, bodyH * y, front - thick / 2 + out / 2]);
      put(snow, new THREE.BoxGeometry(w, 0.22, thick + out * 0.9), SNOW, [x, bodyH * (y + h / 2) + 0.06, front - thick / 2 + out / 2]);
      for (let i = 0; i < w / 1.9; i++) put(bulbs, new THREE.OctahedronGeometry(0.2, 0), 0xffe2a0, [s * (gW / 2 + 0.9 + i * 1.9), bodyH * (y - h / 2) - 0.12, front + out - 0.05]);
    }
  }
  for (const s of [-1, 1]) for (let i = 0; i < each * 2; i++) put(parts, new THREE.BoxGeometry(bw * 0.12, H * 0.055, 0.7), PALE, [s * (gW / 2 + (i + 0.5) * bw / 2), bodyH + H * 0.03, front]);
  for (const s of [-1, 1]) put(parts, new THREE.BoxGeometry((length - gW) / 2, H * 0.016, 0.9), PALE, [s * (length + gW) / 4, bodyH + H * 0.064, front]);

  // The middle: one great arch between two towers, under a curved gable with the name on it.
  const cz = front + 1.6, ch = H * 0.86;
  put(parts, holedWall(gW, ch, thick * 1.5, [{ w: gW * 0.34, h: ch * 0.26, y: 0.4 }, ...[-1, 1].flatMap((s) => [{ x: s * gW * 0.34, y: 0.4, w: gW * 0.13, h: ch * 0.2 }, { x: s * gW * 0.34, y: ch * 0.42, w: gW * 0.11, h: ch * 0.12 }, { x: s * gW * 0.34, y: ch * 0.7, w: gW * 0.1, h: ch * 0.1 }]), ...[-1, 0, 1].map((q) => ({ x: q * gW * 0.115, y: ch * 0.6, w: gW * 0.08, h: ch * 0.13 }))], 10), STONE, [0, 0, cz - thick * 0.75]);
  put(parts, new THREE.BoxGeometry(gW, ch, 1.6), STONE, [0, ch / 2, front - 0.9 - thick]);
  g.add(glowPane(gW * 0.96, ch * 0.96, 7, litWindows({ glow: '#ffe09a' }), [0, ch * 0.48, front - thick - 0.02]));
  put(parts, archTrim({ w: gW * 0.34, h: ch * 0.26, y: 0.4 }, gW * 0.035, 0.9, { n: 16 }), PALE, [0, 0, cz + 0.2]);
  put(parts, archTrim({ w: gW * 0.45, h: ch * 0.26, y: 0.4 }, gW * 0.018, 0.6, { n: 16 }), PALE, [0, 0, cz + 0.1]);
  for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24, r = gW * 0.24; put(bulbs, new THREE.OctahedronGeometry(0.22, 0), 0xffe2a0, [Math.cos(a) * r, 0.4 + ch * 0.26 + Math.sin(a) * r, cz + 0.55]); }
  for (const [y, out] of [[ch * 0.56, 0.6], [ch, 1]]) {
    put(parts, new THREE.BoxGeometry(gW * 1.02, H * 0.028, thick * 1.5 + out), PALE, [0, y, cz - thick * 0.75 + out / 2]);
    put(snow, new THREE.BoxGeometry(gW, 0.22, thick * 1.5 + out * 0.9), SNOW, [0, y + H * 0.014 + 0.06, cz - thick * 0.75 + out / 2]);
  }
  put(parts, plate(opening({ w: gW * 0.46, h: H * 0.05, rise: H * 0.13 }, 14), 1.8), STONE, [0, ch, cz - 0.9]);
  put(parts, archTrim({ w: gW * 0.42, h: H * 0.05, rise: H * 0.115 }, gW * 0.025, 0.8, { n: 14 }), PALE, [0, ch, cz + 0.1]);
  for (const s of [-1, 1]) {
    const x = s * gW * 0.36;
    put(parts, new THREE.BoxGeometry(gW * 0.26, H * 0.2, gW * 0.26), STONE, [x, ch + H * 0.1, cz - gW * 0.13]);
    for (let i = 0; i < 4; i++) windowOn(parts, { w: gW * 0.07, h: H * 0.075, azimuth: i * Math.PI / 2, out: gW * 0.13, y: ch + H * 0.06, cx: x, cz: cz - gW * 0.13, trim: PALE, pane: 0xf0b860, deep: 0.5 });
    put(parts, prismoid(gW * 0.145, gW * 0.145, H * 0.02), PALE, [x, ch + H * 0.2, cz - gW * 0.13]);
    put(parts, prismoid(gW * 0.135, gW * 0.022, H * 0.28), ROOF, [x, ch + H * 0.22, cz - gW * 0.13]);
    put(parts, new THREE.CylinderGeometry(0.12, 0.22, H * 0.09, 8), GOLD, [x, ch + H * 0.54, cz - gW * 0.13]);
    put(parts, new THREE.SphereGeometry(0.42, 12, 9), GOLD, [x, ch + H * 0.51, cz - gW * 0.13]);
  }
  // The glazed barrel roofs over the arcades behind.
  for (let i = -1; i <= 1; i++) put(parts, new THREE.CylinderGeometry(depth * 0.13, depth * 0.13, length * 0.9, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 0xa9c0c8, [0, bodyH + H * 0.01, i * depth * 0.27 - 2]);
  g.add(masonryMesh(parts, wallTile({ seed, rows: 6, cols: 3, joint: 2, depth: 0.16, vary: 0.07, grain: 0.7, stain: 0.6 }), { tile: 8, roughness: 0.85, grime: 0.08, bump: 0.5 }));
  g.add(partsMesh(snow, { roughness: 0.95 }));
  const lights = partsMesh(bulbs, { emissive: 0xffd080, emissiveIntensity: 1.1, roughness: 0.4 });
  lights.castShadow = false;
  g.add(lights);

  const tex = canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#efe4cc'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a03a26'; ctx.font = 'bold 92px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ГУМ', w / 2, h / 2 + 6);
  });
  const sign = mesh(new THREE.PlaneGeometry(gW * 0.27, H * 0.095), standard({ map: tex, roughness: 0.6 }), 0, ch + H * 0.075, cz + 0.03);
  sign.castShadow = false;
  g.add(sign);
  return g;
}

// The State History Museum: dark red brick, and a forest of tented turrets under pale silver roofs. It
// closes the north end of the square, and it is the reason the square is red-walled at both ends.
export function historyMuseum({ length = 120, height = 62, depth = 40, seed = 19 } = {}) {
  const g = group(), parts = [], snow = [], gold = [];
  const L = length, H = height, bodyH = H * 0.5, front = depth / 2, thick = 1.6, SILVER = 0xc3cbd2;
  put(parts, new THREE.BoxGeometry(L, bodyH, depth - thick - 0.4), BRICK, [0, bodyH / 2, -(thick + 0.4) / 2]);
  const bays = Math.max(5, Math.round(L / 11)), bw = L / bays;
  g.add(glowPane(L, bodyH, bays * 2, litWindows({ glow: '#f3c878', deep: '#b87434', bar: '#4a2a1c' }), [0, bodyH / 2, front - thick - 0.1]));
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays - 1) / 2) * bw;
    const holes = [];
    for (const q of [-1, 1]) holes.push({ x: q * bw * 0.2, y: bodyH * 0.12, w: bw * 0.22, h: bodyH * 0.14 }, { x: q * bw * 0.2, y: bodyH * 0.44, w: bw * 0.22, h: bodyH * 0.2 });
    for (const q of [-1, 0, 1]) holes.push({ x: q * bw * 0.24, y: bodyH * 0.82, w: bw * 0.13, h: bodyH * 0.07 });
    put(parts, holedWall(bw, bodyH, thick, holes, 6), BRICK, [x, 0, front - thick / 2]);
    holes.forEach((h, j) => {
      put(parts, archTrim(h, bw * 0.03, 0.6, { n: 6 }), BRICK_LIGHT, [x, 0, front + 0.15]);
      if (j < 4) { put(parts, new THREE.BoxGeometry(h.w * 1.6, 0.5, 1), BRICK_LIGHT, [x + h.x, h.y - 0.25, front + 0.25]); put(snow, new THREE.BoxGeometry(h.w * 1.5, 0.18, 0.9), SNOW, [x + h.x, h.y + 0.06, front + 0.3]); }
    });
    put(parts, new THREE.BoxGeometry(bw * 0.1, bodyH, 1.1), BRICK_LIGHT, [x + bw / 2, bodyH / 2, front + 0.1]);
    kokoshnik(parts, bw * 0.34, bw * 0.46, 0, front - 0.3, bodyH + H * 0.012, x, 0, { trim: BRICK_LIGHT });
    put(gold, new THREE.SphereGeometry(0.3, 10, 8), GOLD, [x, bodyH + H * 0.012 + bw * 0.46, front - 0.3]);
  }
  for (const [y, out] of [[0.385, 0.6], [0.76, 0.6], [1, 1.1]]) {
    put(parts, new THREE.BoxGeometry(L * 1.005, H * 0.022, thick + out), BRICK_LIGHT, [0, bodyH * y, front - thick / 2 + out / 2]);
    put(snow, new THREE.BoxGeometry(L, 0.24, thick + out * 0.9), SNOW, [0, bodyH * y + H * 0.011 + 0.06, front - thick / 2 + out / 2]);
  }
  // A steep silver roof behind the gables.
  const roof = plate([[-L * 0.49, 0], [L * 0.49, 0], [L * 0.43, H * 0.15], [-L * 0.43, H * 0.15]], depth * 0.7);
  put(parts, roof, SILVER, [0, bodyH, -depth * 0.1]);

  // The towers: two tall ones flanking the door, four on the corners, all under tent roofs.
  const tower = (x, z, s, tall) => {
    const w = L * 0.052 * s, base = tall ? bodyH * 1.24 : bodyH * 1.1;
    put(parts, prismoid(w, w, base), BRICK, [x, 0, z]);
    for (const q of [0.385, 0.76, 1.08]) if (bodyH * q < base) { put(parts, prismoid(w * 1.05, w * 1.09, H * 0.02), BRICK_LIGHT, [x, bodyH * q, z]); put(snow, prismoid(w * 1.07, w * 1.02, 0.2), SNOW, [x, bodyH * q + H * 0.02, z]); }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      windowOn(parts, { w: w * 0.44, h: bodyH * 0.18, azimuth: a, out: w, y: bodyH * 0.46, cx: x, cz: z, trim: BRICK_LIGHT, pane: 0xd89a4a, deep: 0.6 });
      windowOn(parts, { w: w * 0.36, h: bodyH * 0.11, azimuth: a, out: w, y: bodyH * 0.84, cx: x, cz: z, trim: BRICK_LIGHT, pane: 0xd89a4a, deep: 0.6 });
      kokoshnik(parts, w * 0.62, w * 0.8, a, w * 0.98, base, x, z, { trim: BRICK_LIGHT });
      put(parts, prismoid(w * 0.17, 0.05, H * 0.1 * s), SILVER, [x + (i % 2 ? 1 : -1) * w * 0.86, base, z + (i < 2 ? 1 : -1) * w * 0.86]);
    }
    const oh = H * (tall ? 0.13 : 0.07) * s, th = H * 0.26 * s;
    put(parts, prismoid(w * 0.74, w * 0.7, oh, 8), BRICK, [x, base, z]);
    for (let i = 0; i < 8; i++) windowOn(parts, { w: w * 0.2, h: oh * 0.34, azimuth: i * Math.PI / 4, out: w * 0.72, y: base + oh * 0.4, cx: x, cz: z, trim: BRICK_LIGHT, deep: 0.35, n: 4 });
    put(parts, prismoid(w * 0.78, w * 0.84, H * 0.014, 8), BRICK_LIGHT, [x, base + oh, z]);
    put(parts, prismoid(w * 0.76, w * 0.05, th, 8), SILVER, [x, base + oh + H * 0.012, z]);
    const top = base + oh + H * 0.012 + th;
    put(gold, new THREE.SphereGeometry(0.5 * s, 12, 9), GOLD, [x, top, z]);
    put(gold, new THREE.CylinderGeometry(0.08, 0.16, 3.4 * s, 8), GOLD, [x, top + 1.7 * s, z]);
    // A gold double-headed bird, no more than a shape at this height.
    for (const q of [-1, 1]) put(gold, plate([[0, 0], [1.2, 0.5], [1.5, 1.5], [0.7, 1.1], [0.35, 1.7], [0, 1.2]].map(([u, v]) => [u * s * 0.9, v * s * 0.9]), 0.18), GOLD, [x, top + 2.4 * s, z], [0, q > 0 ? 0 : Math.PI, 0]);
  };
  for (const s of [-1, 1]) {
    tower(s * L * 0.15, front - 1.5, 1.05, true);
    tower(s * L * 0.45, front - L * 0.045, 0.95, false);
    tower(s * L * 0.45, -front + L * 0.05, 0.85, false);
  }
  // The porch: three open arches under a gable, with steps.
  const pw = L * 0.19, ph = bodyH * 0.42, pz = front + 5;
  put(parts, holedWall(pw, ph, 1.2, [-1, 0, 1].map((q) => ({ x: q * pw * 0.31, w: pw * 0.2, h: ph * 0.42 }))), BRICK, [0, 0.8, pz]);
  for (const s of [-1, 1]) put(parts, holedWall(5.4, ph, 1, [{ w: 3, h: ph * 0.42 }]).rotateY(Math.PI / 2), BRICK, [s * (pw / 2 - 0.5), 0.8, front + 2.4]);
  for (const q of [-1, 0, 1]) {
    put(parts, archTrim({ x: q * pw * 0.31, w: pw * 0.2, h: ph * 0.42 }, 0.4, 0.6), BRICK_LIGHT, [0, 0.8, pz + 0.7]);
    kokoshnik(parts, pw * 0.17, pw * (q ? 0.17 : 0.26), 0, pz, 0.8 + ph + 0.5, q * pw * 0.31, 0, { trim: BRICK_LIGHT });
  }
  put(parts, new THREE.BoxGeometry(pw * 1.04, 0.7, 6.6), BRICK_LIGHT, [0, 0.8 + ph + 0.3, front + 2.8]);
  put(snow, new THREE.BoxGeometry(pw, 0.24, 5.6), SNOW, [0, 0.8 + ph + 0.75, front + 2.4]);
  for (let i = 0; i < 2; i++) put(parts, new THREE.BoxGeometry(pw * 1.1 + 2 - i * 2, 0.4, 8.6 - i * 1.4), 0xaaa49c, [0, 0.2 + i * 0.4, front + 3.4 - i * 0.5]);
  g.add(brickMesh(parts, seed), partsMesh(snow, { roughness: 0.95 }), goldMesh(gold));
  return g;
}

// ---------------------------------------------------------------------------
// The square itself
// ---------------------------------------------------------------------------

// The paving: small dark setts, and it is genuinely cobbled -- the square is not
// asphalted, which is why every parade on it sounds the way it does. Snow lies over it in one soft
// sheet that thins where people walk; the setts are a texture, because one is eight inches long.
export function squarePaving({ width = 60, depth = 90, snowy = true, seed = 23 } = {}) {
  const nx = Math.ceil(width / 1.6), nz = Math.ceil(depth / 1.6);
  const sheet = new THREE.PlaneGeometry(width, depth, nx, nz).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position, uv = sheet.attributes.uv, color = new Float32Array(p.count * 3);
  const bare = new THREE.Color(0x8d8880), white = new THREE.Color(0xe9eff5), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const edge = Math.min(width / 2 - Math.abs(x), depth / 2 - Math.abs(z));
    const drift = smoothNoise3(x * 0.07 + seed, 0, z * 0.07) * 0.75 + smoothNoise3(x * 0.3, seed, z * 0.3) * 0.35 + Math.max(0, 1 - edge / 9) * 0.6;
    const k = snowy ? THREE.MathUtils.smoothstep(drift, 0.52, 0.86) : 0;
    c.copy(bare).lerp(white, k).toArray(color, i * 3);
    p.setY(i, edge < 0.01 ? -0.1 : 0.05 + k * 0.06);
    uv.setXY(i, x / 6, z / 6);
  }
  sheet.setAttribute('color', new THREE.BufferAttribute(color, 3));
  sheet.computeVertexNormals();
  const map = wallTile({ seed, rows: 9, cols: 6, joint: 4, depth: 0.3, vary: 0.16, uneven: 0.12, grain: 0.5 });
  const m = mesh(sheet, standard({ vertexColors: true, map, bumpMap: map, bumpScale: 1, roughness: 0.92 }));
  m.castShadow = false;
  return group(m);
}

// A drift of ploughed snow. Low, long and soft-edged: the piles left where the square gets
// cleared, which is most of what you actually see of snow in a city.
export function snowDrift({ length = 14, height = 2.2, seed = 29 } = {}) {
  const heap = new THREE.SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), p = heap.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const lump = 0.72 + smoothNoise3(x * 2.6 + seed, y * 1.4, z * 1.7) * 0.6;
    p.setXYZ(i, x * length * 0.56 * (0.86 + lump * 0.14), y * height * lump, z * height * 1.25 * (0.7 + lump * 0.35));
  }
  heap.deleteAttribute('uv');
  heap.computeVertexNormals();
  return group(mesh(heap, standard({ color: 0xf2f6fa, roughness: 0.96 })));
}

// A birch in winter: white bark with black scars, and bare branches. The bark is the whole
// tree -- a birch drawn in brown is any other sapling.
export function birchTree({ height = 26, bare = true, seed = 31 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const parts = [];
  const lean = randomIn(rng, -0.04, 0.04);

  const trunk = taperedTube(
    [[0, 0, 0], [lean * height * 0.3, height * 0.35, 0], [lean * height * 0.6, height * 0.68, 0], [lean * height * 0.8, height, 0]],
    [height * 0.022, height * 0.016, height * 0.011, height * 0.005],
    { tubularSegments: 12, radialSegments: 9 },
  );
  parts.push({ geometry: trunk, color: 0xe8eaea });
  // The black scars. They are lenticels -- horizontal, in short bands, and they are what
  // makes white bark read as birch rather than as a painted pole.
  for (let i = 0; i < 16; i++) {
    const t = rng();
    parts.push({
      geometry: new THREE.CylinderGeometry(height * 0.022 * (1 - t * 0.72) + 0.01, height * 0.022 * (1 - t * 0.72) + 0.01, height * randomIn(rng, 0.008, 0.02), 9, 1, true),
      color: 0x2e2c2a,
      position: [lean * height * 0.8 * t, height * t, 0],
    });
  }
  const branches = 9;
  for (let i = 0; i < branches; i++) {
    const t = 0.4 + (i / branches) * 0.55;
    const a = rng() * Math.PI * 2;
    const reach = height * randomIn(rng, 0.12, 0.26) * (1 - t * 0.4);
    parts.push({
      geometry: taperedTube(
        [[lean * height * 0.8 * t, height * t, 0],
          [lean * height * 0.8 * t + Math.cos(a) * reach * 0.5, height * (t + 0.08), Math.sin(a) * reach * 0.5],
          [lean * height * 0.8 * t + Math.cos(a) * reach, height * (t + 0.13), Math.sin(a) * reach]],
        [height * 0.008, height * 0.004, height * 0.0015],
        { tubularSegments: 7, radialSegments: 6 },
      ),
      color: 0xd8dcdc,
    });
  }
  g.add(mergedMesh(parts, { roughness: 0.92, ...relief('bark', { seed, repeat: 4 }) }));

  if (!bare) {
    const leaves = [];
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2;
      const r = randomIn(rng, 0, height * 0.24);
      const blob = new THREE.SphereGeometry(height * randomIn(rng, 0.07, 0.12), 10, 8);
      blob.scale(1, 0.75, 1);
      leaves.push({ geometry: blob, color: [0x8aa83e, 0x769434, 0x9cb84e][i % 3], position: [Math.cos(a) * r, height * randomIn(rng, 0.62, 0.98), Math.sin(a) * r] });
    }
    g.add(mergedMesh(leaves, { roughness: 0.95 }));
  }
  return g;
}
