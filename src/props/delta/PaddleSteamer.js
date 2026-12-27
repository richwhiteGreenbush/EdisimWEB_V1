import * as THREE from 'three';
import {
  standard, group, relief, canvasTexture, signPanel, taperedTube, seededRandom,
} from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { extrudeOutline, mergeParts, revolve } from '../LoftKit.js';

// The sternwheel packet. Bow on +Z, origin at the bottom of the hull.
//
// What makes one of these boats, in the order the eye takes them: three galleries stacked up in white
// carpentry on a low dark hull; two TALL chimneys well forward, over the boilers; the wheel hung
// out behind the stern on its own two timbers, and turning. Everything that is a real opening has something
// behind it: the promenades have a cabin wall inside them and the freight deck has an engine house.

const WHITE = 0xf3eee2;
const SHADE = 0xd9d2c2;
const HULL = 0x453a2e;
const RED = 0xa5291f;
const IRON = 0x2f2e2c;
const DECK = 0x9a7b55;
const TIMBER = 0x7a6246;

// One tile of cabin wall, two bays wide: a louvred door and a sash window under stained glass. The top half is
// the passenger cabin, the bottom half the freight deck's engine house.
function wallTile(seed) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const rng = seededRandom(seed);
    ctx.fillStyle = '#f6f2e8';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 13) {
      ctx.fillStyle = 'rgba(96,86,66,0.34)';
      ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = `rgba(150,138,112,${0.04 + rng() * 0.06})`;
      ctx.fillRect(0, y + 2, w, 11);
    }
    const panel = (x, y, pw, ph, color) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 8, y - 8, pw + 16, ph + 10);
      ctx.fillStyle = 'rgba(60,52,40,0.55)';
      ctx.fillRect(x - 2, y - 2, pw + 4, ph + 4);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, pw, ph);
    };
    // The cabin: door, then window.
    panel(84, 74, 88, 176, '#2f6a50');
    for (let y = 84; y < 240; y += 8) {
      ctx.fillStyle = 'rgba(10,30,22,0.5)';
      ctx.fillRect(92, y, 34, 3);
      ctx.fillRect(130, y, 34, 3);
    }
    panel(334, 92, 100, 122, '#33424a');
    ctx.fillStyle = '#f6f2e8';
    ctx.fillRect(382, 92, 5, 122);
    ctx.fillRect(334, 150, 100, 5);
    for (const x of [300, 440]) panel(x, 92, 26, 122, '#2f6a50');
    for (const [x, pw] of [[84, 88], [334, 100]]) {
      const glass = ['#b8433a', '#d99a35', '#3f7f9a', '#d99a35'];
      panel(x, 28, pw, 26, '#d99a35');
      for (let i = 0; i < 4; i++) { ctx.fillStyle = glass[i]; ctx.fillRect(x + (pw / 4) * i + 1, 29, pw / 4 - 2, 24); }
    }
    // The engine house: a wide freight door, then a barred window.
    panel(50, 300, 150, 208, '#7d5a38');
    ctx.strokeStyle = 'rgba(40,26,12,0.7)';
    ctx.lineWidth = 4;
    for (let x = 65; x < 200; x += 15) { ctx.beginPath(); ctx.moveTo(x, 300); ctx.lineTo(x, 508); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(50, 300); ctx.lineTo(125, 508); ctx.lineTo(200, 300); ctx.stroke();
    panel(330, 320, 110, 90, '#2c363b');
    ctx.fillStyle = '#e9e3d3';
    for (let x = 350; x < 440; x += 20) ctx.fillRect(x, 320, 4, 90);
  });
}

export function paddleSteamer({ length = 120, seed = 5, name = 'DELTA QUEEN' } = {}) {
  const L = length;
  const g = group();
  const dark = [];
  const white = [];
  const walls = { p: [], n: [], u: [], i: [] };
  const rng = seededRandom(seed);
  const base = 0.9; // the boat sits in the river, not on the ground
  const stern = -0.345 * L;
  const box = (list, color, w, h, d, x, y, z, rotation = null) => list.push({ geometry: new THREE.BoxGeometry(w, h, d), color, position: [x, y, z], rotation });
  const post = (list, color, r, y0, y1, x, z, sides = 8) => list.push({ geometry: new THREE.CylinderGeometry(r * 0.86, r, y1 - y0, sides), color, position: [x, (y0 + y1) / 2, z] });

  // A flat plate in the plan of a boat: square at the stern, drawn in round the bow.
  const plate = (list, color, half, z0, z1, shoulder, y, thick, round = 2.1) => {
    const pts = [[half, -z0]];
    const n = z1 > shoulder ? 12 : 0;
    for (let i = 0; i <= n; i++) {
      const t = n ? i / n : 0;
      pts.push([half * Math.max(0.1, (1 - t ** round) ** (1 / round)), -(shoulder + (z1 - shoulder) * t)]);
    }
    const all = [...pts, ...pts.slice().reverse().map(([x, z]) => [-x, z])];
    const geometry = extrudeOutline(all, thick);
    geometry.rotateX(-Math.PI / 2);
    list.push({ geometry, color, position: [0, y, 0] });
    return geometry;
  };

  // A cabin's four walls, `per` feet to a tile, taking the top or bottom half of the wall texture.
  const cabin = (half, z0, z1, y0, y1, row, per) => {
    const face = (a, b, out) => {
      const at = walls.p.length / 3;
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / per));
      for (const [q, y, u, v] of [[a, y0, 0, 0], [b, y0, n, 0], [b, y1, n, 1], [a, y1, 0, 1]]) {
        walls.p.push(q[0], y, q[1]);
        walls.n.push(out[0], 0, out[1]);
        walls.u.push(u, row / 2 + v * 0.5);
      }
      walls.i.push(at, at + 1, at + 2, at, at + 2, at + 3);
    };
    face([half, z1], [half, z0], [1, 0]);
    face([-half, z0], [-half, z1], [-1, 0]);
    face([-half, z1], [half, z1], [0, 1]);
    face([half, z0], [-half, z0], [0, -1]);
  };

  // --- the hull: slab-sided and almost flat-bottomed, raked back under the bow ------------------------------
  const hullH = L * 0.052;
  const deck1 = base + hullH + 0.45;
  for (const [y0, y1, color, k] of [[0, 0.42, RED, 1], [0.42, 1, HULL, 1.004]]) {
    const geometry = plate(dark, color, L * 0.104 * k, stern, L * 0.49, L * 0.3, base + (hullH * (y0 + y1)) / 2, hullH * (y1 - y0));
    const P = geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const y = y0 + (P.getY(i) / (hullH * (y1 - y0)) + 0.5) * (y1 - y0);
      const z = P.getZ(i);
      if (z > L * 0.3) P.setZ(i, L * 0.3 + (z - L * 0.3) * (0.72 + 0.28 * y));
    }
    geometry.computeVertexNormals();
  }
  // The guards: the freight deck, carried well out past the hull on both sides.
  plate(white, DECK, L * 0.146, stern, L * 0.5, L * 0.3, deck1 - 0.1, 0.3);
  plate(white, WHITE, L * 0.148, stern - 0.2, L * 0.5 + 0.2, L * 0.3, deck1 - 0.42, 0.44);
  for (let z = stern + 4; z < L * 0.3; z += L * 0.05) for (const s of [-1, 1]) box(dark, HULL, L * 0.044, 0.35, 0.5, s * L * 0.122, deck1 - 0.95, z, [0, 0, s * 0.32]);

  const deck2 = deck1 + L * 0.086;
  const deck3 = deck2 + L * 0.068;
  const roof = deck3 + L * 0.05;

  // --- the freight deck -----------------------------------------------------------------------------------
  cabin(L * 0.1, stern + 1, L * 0.06, deck1, deck2 - 0.3, 0, L * 0.15);
  // Cotton stacked down both guards: it is what she is for.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      for (let y = 0; y < (k % 3 === 2 ? 1 : 2); y++) {
        const z = -0.29 * L + k * 4.5;
        box(white, [0xe4dcc6, 0xd6ccb2, 0xece5d2][(k + y) % 3], 2.5, 2.5, 4.1, s * L * 0.121 + (rng() - 0.5) * 0.2, deck1 + 1.3 + y * 2.55, z);
        for (const b of [-1.2, 0, 1.2]) box(dark, 0x4a453c, 2.56, 2.56, 0.14, s * L * 0.121, deck1 + 1.3 + y * 2.55, z + b);
      }
    }
  }
  // Four boilers side by side, out in the open, with the brick furnace in front of them.
  const boilerY = deck1 + L * 0.036;
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * L * 0.045;
    dark.push({ geometry: new THREE.CylinderGeometry(L * 0.0205, L * 0.0205, L * 0.14, 20), color: IRON, position: [x, boilerY, L * 0.155], rotation: [Math.PI / 2, 0, 0] });
    for (const z of [0.1, 0.155, 0.21]) dark.push({ geometry: new THREE.TorusGeometry(L * 0.0207, 0.09, 6, 20), color: 0x55504a, position: [x, boilerY, L * z] });
    box(dark, 0x15110d, L * 0.026, L * 0.022, 0.3, x, deck1 + L * 0.018, L * 0.2405);
    box(dark, 0xffa63d, L * 0.02, L * 0.008, 0.34, x, deck1 + L * 0.014, L * 0.2407);
  }
  box(dark, 0x8a4a36, L * 0.19, L * 0.034, L * 0.03, 0, deck1 + L * 0.017, L * 0.225);
  // The front stairs, up to the passengers' deck.
  const steps = 13;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    box(white, i % 2 ? DECK : 0x8d6f4b, L * 0.062, 0.22, L * 0.0085, 0, deck1 + (deck2 - deck1) * t, L * (0.385 - 0.085 * t));
  }
  for (const s of [-1, 1]) {
    const run = Math.hypot(deck2 - deck1, L * 0.085);
    const pitch = Math.atan2(deck2 - deck1, L * 0.085);
    box(white, WHITE, 0.3, 0.7, run, s * L * 0.032, (deck1 + deck2) / 2, L * 0.3425, [pitch, 0, 0]);
    box(white, RED, 0.24, 0.2, run, s * L * 0.032, (deck1 + deck2) / 2 + 2.9, L * 0.3425, [pitch, 0, 0]);
  }

  // --- the two galleries ------------------------------------------------------------------------------------
  // `gallery` is a floor, the posts under its roof, the carpentry between them and a balustrade.
  const gallery = (half, z0, z1, y, top, bays, cabinHalf, cz0, cz1) => {
    const under = half - 0.5;
    for (const s of [-1, 1]) {
      const gap = (z1 - z0 - 1) / bays;
      for (let i = 0; i <= bays; i++) {
        const z = z0 + 0.5 + i * gap;
        post(white, WHITE, 0.2, y, top - 0.3, s * under, z);
        box(white, WHITE, 0.46, 0.24, 0.46, s * under, y + (top - y) * 0.7, z);
        if (i === bays) continue;
        // A pair of brackets to each bay makes the arch, with a drop between them.
        for (const e of [-1, 1]) {
          const tri = extrudeOutline([[0, 0], [0, -1.7], [0.5, -0.95], [gap * 0.4, -0.36], [gap * 0.5, 0]], 0.16);
          tri.rotateY(-e * Math.PI / 2);
          white.push({ geometry: tri, color: WHITE, position: [s * under, top - 0.3, z + (e > 0 ? 0 : gap)] });
        }
        // Balusters, three to a yard, between a top and a bottom rail.
        for (let k = 1; k < 7; k++) box(white, WHITE, 0.1, 2.3, 0.14, s * under, y + 1.4, z + (gap * k) / 7);
      }
      for (const [h, t] of [[2.62, 0.26], [0.36, 0.16]]) box(white, WHITE, t, t, z1 - z0 - 1, s * under, y + h, (z0 + z1) / 2);
    }
    for (const z of [z0 + 0.5, z1 - 0.5]) {
      const n = Math.round((under * 2) / 0.9);
      const gate = z > 0 ? L * 0.034 : 0;
      for (let k = 1; k < n; k++) {
        const x = -under + (k * under * 2) / n;
        if (Math.abs(x) > gate) box(white, WHITE, 0.14, 2.3, 0.1, x, y + 1.4, z);
      }
      for (const s of [-1, 1]) box(white, WHITE, under - gate, 0.26, 0.26, s * (under + gate) / 2, y + 2.62, z);
      for (let k = 1; k < 4; k++) for (const s of [-1, 1]) post(white, WHITE, 0.2, y, top - 0.3, (s * under * k) / 4 + (k === 0 ? 0 : 0), z);
    }
    cabin(cabinHalf, cz0, cz1, y, top - 0.25, 1, L * 0.1);
  };
  const fore = L * 0.3;
  plate(white, DECK, L * 0.14, stern + 0.6, fore, fore, deck2, 0.24);
  plate(white, WHITE, L * 0.143, stern + 0.4, fore + 0.2, fore + 0.2, deck2 - 0.32, 0.46);
  gallery(L * 0.14, stern + 0.6, fore, deck2 + 0.1, deck3 - 0.2, 14, L * 0.098, stern + 5, L * 0.225);
  // Freight-deck stanchions carry the gallery above them.
  for (const s of [-1, 1]) for (let i = 0; i <= 12; i++) post(white, WHITE, 0.24, deck1, deck2 - 0.5, s * L * 0.138, stern + 1 + ((fore - stern - 2) * i) / 12);
  plate(white, SHADE, L * 0.147, stern + 0.2, fore + 1, fore + 1, deck3, 0.24);
  plate(white, WHITE, L * 0.149, stern, fore + 1.2, fore + 1.2, deck3 - 0.26, 0.34);

  // --- the hurricane deck: the texas, its skylights, and the pilot house over all --------------------------------
  cabin(L * 0.056, -0.2 * L, 0.15 * L, deck3, roof, 1, L * 0.08);
  plate(white, SHADE, L * 0.064, -0.208 * L, 0.158 * L, 0.158 * L, roof + 0.14, 0.3);
  box(white, WHITE, L * 0.07, 1.5, L * 0.11, 0, deck3 + 0.8, -0.265 * L);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) box(dark, [0xb8433a, 0xd99a35, 0x3f7f9a][k % 3], 0.14, 0.9, L * 0.013, s * L * 0.0352, deck3 + 0.85, (-0.312 + k * 0.0188) * L);
  const ph = L * 0.034;
  const phZ = L * 0.085;
  const phH = L * 0.048;
  box(white, WHITE, ph * 2, phH * 0.38, ph * 2, 0, roof + 0.3 + phH * 0.19, phZ);
  box(dark, 0x4b626d, ph * 1.86, phH * 0.6, ph * 1.86, 0, roof + 0.3 + phH * 0.68, phZ);
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let k = 0; k <= 4; k++) {
      const o = (k / 4 - 0.5) * ph * 1.94;
      box(white, WHITE, 0.24, phH * 0.62, 0.24, sx * ph * 0.97 + (sz ? o : 0), roof + 0.3 + phH * 0.68, phZ + sz * ph * 0.97 + (sx ? o : 0));
    }
  }
  box(white, WHITE, ph * 2.5, 0.3, ph * 2.5, 0, roof + 0.45 + phH, phZ);
  white.push({ geometry: new THREE.CylinderGeometry(0.4, ph * 1.55, phH * 0.34, 4).rotateY(Math.PI / 4), color: RED, position: [0, roof + 0.6 + phH * 1.17, phZ] });
  white.push({ geometry: revolve([[0, 2.6], [0.16, 2.2], [0.1, 1.5], [0.42, 1], [0.42, 0.7], [0.14, 0.3], [0.3, 0], [0, 0]].reverse(), { segments: 12 }), color: 0xd8b04a, position: [0, roof + 0.6 + phH * 1.32, phZ] });
  // The roof bell, on its frame.
  dark.push({ geometry: new THREE.CylinderGeometry(0.45, 0.95, 1.3, 16), color: 0xc09a45, position: [0, deck3 + 2.1, L * 0.215] });
  for (const s of [-1, 1]) box(dark, IRON, 0.18, 3, 0.18, s * 1.25, deck3 + 1.5, L * 0.215);
  box(dark, IRON, 2.7, 0.2, 0.2, 0, deck3 + 3, L * 0.215);

  // --- the chimneys -------------------------------------------------------------------------------------------
  const top = deck1 + L * 0.335;
  const cz = L * 0.245;
  const cx = L * 0.066;
  for (const s of [-1, 1]) {
    post(dark, IRON, L * 0.0142, deck1 + 1, top, s * cx, cz, 20);
    for (const y of [deck3 + 5, top - L * 0.06]) dark.push({ geometry: new THREE.TorusGeometry(L * 0.0142, 0.14, 6, 20), color: 0x5a554c, position: [s * cx, y, cz], rotation: [Math.PI / 2, 0, 0] });
    // The feathered crown: a collar, and fourteen iron leaves curling out of it.
    dark.push({ geometry: new THREE.CylinderGeometry(L * 0.0178, L * 0.0135, 1.1, 20), color: IRON, position: [s * cx, top, cz] });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const out = (r, y) => [s * cx + Math.cos(a) * r, top + y, cz + Math.sin(a) * r];
      dark.push({ geometry: taperedTube([out(L * 0.0168, 0.2), out(L * 0.019, 1.7), out(L * 0.027, 2.7)], [0.3, 0.34, 0.06], { tubularSegments: 5, radialSegments: 5 }), color: IRON });
    }
    const wire = (a, b) => dark.push({ geometry: taperedTube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], [0.07, 0.07, 0.07], { tubularSegments: 2, radialSegments: 4 }), color: 0x4a453c });
    wire([s * cx, top - L * 0.06, cz], [s * L * 0.135, deck3, 0.12 * L]);
    wire([s * cx, top - L * 0.06, cz], [s * L * 0.06, deck3, fore]);
  }
  // The spreader between them, with the line's emblem hung on it.
  post(dark, IRON, 0.2, 0, cx * 2, 0, 0);
  const bar = dark.pop();
  dark.push({ ...bar, position: [0, top - L * 0.06, cz], rotation: [0, 0, Math.PI / 2] });
  dark.push({ geometry: new THREE.TorusGeometry(1.7, 0.16, 8, 28), color: 0xd8b04a, position: [0, top - L * 0.06, cz] });
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    box(dark, 0xd8b04a, 0.3, 1.5, 0.2, Math.sin(a) * 0.7, top - L * 0.06 + Math.cos(a) * 0.7, cz, [0, 0, -a]);
  }

  // --- the bow: the jackstaff, and the landing stage slung from its derrick -----------------------------------
  post(dark, TIMBER, 0.26, deck1, deck1 + L * 0.2, 0, L * 0.478);
  dark.push({ geometry: new THREE.SphereGeometry(0.55, 12, 8), color: 0xd8b04a, position: [0, deck1 + L * 0.2, L * 0.478] });
  box(white, DECK, 4.6, 0.36, L * 0.2, L * 0.062, deck1 + 3.2, L * 0.44, [-0.13, 0, 0]);
  for (const s of [-1, 1]) box(white, TIMBER, 0.3, 0.8, L * 0.2, L * 0.062 + s * 2.2, deck1 + 3.5, L * 0.44, [-0.13, 0, 0]);
  post(dark, TIMBER, 0.34, deck1, deck1 + L * 0.13, L * 0.035, L * 0.4);

  // --- the sternwheel -----------------------------------------------------------------------------------------
  // As tall as two decks, in a group of its own so that it can TURN: the buckets go down behind the
  // boat and push the water aft.
  const wheelR = L * 0.105;
  const wheelZ = -0.466 * L;
  const wheelY = base + L * 0.0275 + wheelR * 0.55;
  const wide = L * 0.2;
  const wheel = [];
  for (const x of [-0.5, 0, 0.5]) {
    for (const [r, tube, sides] of [[wheelR * 0.94, L * 0.0052, 44], [wheelR * 0.56, L * 0.0044, 32]]) wheel.push({ geometry: new THREE.TorusGeometry(r, tube, 6, sides), color: RED, position: [x * wide, 0, 0], rotation: [0, Math.PI / 2, 0] });
    wheel.push({ geometry: new THREE.CylinderGeometry(L * 0.02, L * 0.02, L * 0.014, 16), color: IRON, position: [x * wide, 0, 0], rotation: [0, 0, Math.PI / 2] });
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    // A box's long side is its Y, and out along the radius at angle a is (sin a, cos a) in (y, z).
    const radial = [Math.PI / 2 - a, 0, 0];
    box(wheel, i % 2 ? 0xb5392c : RED, wide * 1.05, L * 0.03, L * 0.007, 0, Math.sin(a) * wheelR * 0.96, Math.cos(a) * wheelR * 0.96, radial);
    for (const x of [-0.5, 0, 0.5]) box(wheel, RED, L * 0.0046, wheelR * 0.94, L * 0.008, x * wide, Math.sin(a) * wheelR * 0.48, Math.cos(a) * wheelR * 0.48, radial);
  }
  wheel.push({ geometry: new THREE.CylinderGeometry(L * 0.011, L * 0.011, wide * 1.2, 14), color: IRON, position: [0, 0, 0], rotation: [0, 0, Math.PI / 2] });
  const paint = (list, params) => {
    const m = new THREE.Mesh(mergeParts(list), standard({ vertexColors: true, ...params }));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const turning = group(paint(wheel, { roughness: 0.7, ...relief('wood', { seed: seed + 4, repeat: 3 }) }));
  turning.position.set(0, wheelY, wheelZ);
  g.add(turning);
  g.userData.tick = {
    update: (dt) => {
      if (reducedMotion()) return;
      turning.rotation.x = (turning.rotation.x + Math.min(dt, 0.1) * 0.75) % (Math.PI * 2);
    },
    dispose: () => {},
  };
  // The two cylinder timbers that carry its shaft out behind the hull, braced back to the deck, and the
  // pitman arms that turn it.
  for (const s of [-1, 1]) {
    const x = s * L * 0.112;
    box(dark, TIMBER, 1.5, 2, L * 0.16, x, wheelY - 1.9, wheelZ + L * 0.066);
    box(dark, IRON, 1.7, 1.7, 2.4, x, wheelY, wheelZ);
    box(dark, TIMBER, 0.7, 0.9, L * 0.13, x, wheelY + 4.2, wheelZ + L * 0.075, [0.62, 0, 0]);
    box(dark, 0x6a655c, 0.5, 0.9, L * 0.17, s * L * 0.1065, wheelY + 1.2, wheelZ + L * 0.082, [0.1, 0, 0]);
  }

  // Her name, down both sides where the landing can read it.
  const nameTex = () => canvasTexture(1024, 128, (ctx, w, h) => {
    ctx.fillStyle = '#7d1f18'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e4bd5c'; ctx.lineWidth = 7; ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = '#f6e6bd';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 88;
    do { ctx.font = `bold ${size}px Georgia, serif`; size -= 4; } while (ctx.measureText(name).width > w * 0.88 && size > 20);
    ctx.fillText(name, w / 2, h * 0.54);
  });
  for (const s of [-1, 1]) {
    const board = signPanel(L * 0.22, L * 0.0275, nameTex());
    board.position.set(s * (L * 0.149 + 0.1), deck3 + L * 0.016, -0.04 * L);
    board.rotation.y = s * Math.PI / 2;
    g.add(board);
    box(white, SHADE, 0.3, L * 0.03, L * 0.223, s * (L * 0.149 - 0.12), deck3 + L * 0.016, -0.04 * L);
  }

  const wallG = new THREE.BufferGeometry();
  wallG.setAttribute('position', new THREE.Float32BufferAttribute(walls.p, 3));
  wallG.setAttribute('normal', new THREE.Float32BufferAttribute(walls.n, 3));
  wallG.setAttribute('uv', new THREE.Float32BufferAttribute(walls.u, 2));
  wallG.setIndex(walls.i);
  const tile = wallTile(seed + 9);
  tile.wrapS = THREE.RepeatWrapping;
  const wallM = new THREE.Mesh(wallG, standard({ map: tile, roughness: 0.86 }));
  wallM.castShadow = true;
  wallM.receiveShadow = true;
  g.add(wallM);
  g.add(paint(dark, { roughness: 0.78, metalness: 0.12, ...relief('wood', { seed, repeat: 8 }) }));
  g.add(paint(white, { roughness: 0.84 }));
  return g;
}
