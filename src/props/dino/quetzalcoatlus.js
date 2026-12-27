// Quetzalcoatlus northropi: a flying reptile with the wingspan of a small aeroplane, about 33 feet.
//
// A pterosaur's wing is skin stretched from ONE finger, as long as all the rest of the arm, back to the
// hind leg. So the front edge has a joint in it, the other three fingers sit at that joint as little claws,
// and the wing beats in two parts: the arm leads and the long finger follows. The neck is as long as the
// body and stiff, and the bill is longer than the neck.
import * as THREE from 'three';
import { ellipsoidP, curveP, sphereP, tube } from '../../models/ModelKit.js';
import { solidSurface } from '../LoftKit.js';
import { mesh, standard, canvasTexture, seededRandom } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { Sculpt, loft, skin, smoothPart, eyeball, once, skins, mergeParts, smoothNoise3, shades, mix, mixInto, sstep, clamp01, lin, tintVertices } from './kit.js';

const SHOULDER = [0.62, 0.42, 1.5]; const WRIST = [6.3, 0.5, 2.7]; const TIP = [16.5, 0.1, -3.2];

// The trailing edge, from the ankle out to the wing tip, as z against span.
const front = (t) => (t < 1 ? mix(SHOULDER[2], WRIST[2], t) + 0.5 * Math.sin(t * Math.PI) * -0.4 : mix(WRIST[2], TIP[2], t - 1) + 0.9 * Math.sin((t - 1) * Math.PI) * 0.6);
const spanAt = (t) => (t < 1 ? mix(SHOULDER[0], WRIST[0], t) : mix(WRIST[0], TIP[0], t - 1));
const chord = (t) => (t < 1 ? mix(4.6, 4.1, t) - 0.9 * Math.sin(t * Math.PI) : 4.1 * (1 - (t - 1) ** 1.35) + 0.02);

function panel(side, t0, t1, nu) {
  // One panel of wing: a real sheet with thickness, bellied by the air under it.
  const g = solidSurface({
    nu, nv: 9,
    point: (u, v) => {
      const t = mix(t0, t1, u); const c = chord(t);
      return [side * spanAt(t), 0.45 + 0.42 * Math.sin(v * Math.PI) * (0.25 + 0.75 * clamp01(c / 4)) * 0.9 - 0.1 * v - 0.1 * (t > 1 ? t - 1 : 0), front(t) - v * c];
    },
    thick: (u, v) => 0.03 * (1 - v) + 0.012,
  });
  const p = g.attributes.position; const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, Math.abs(p.getX(i)) / 17, (p.getZ(i) + 7) / 11);
  return g;
}

function sculptIt(hide, wing, coarse) {
  const HIDE = [0.3, 0.3, 0.3]; const DARK = lin(0x17110c);
  const s = new Sculpt(coarse ? 0.17 : 0.092);
  s.add(loft([[-2.6, 0.12, 0.12, 0.12, 0.12], [-1.7, 0.1, 0.42, 0.36, 0.42], [-0.4, 0.1, 0.62, 0.55, 0.62], [1.0, 0.15, 0.78, 0.66, 0.85], [1.9, 0.22, 0.62, 0.55, 0.7], [2.6, 0.3, 0.36, 0.36, 0.42]]), HIDE);
  s.add(curveP([[0, 0.3, 2.2], [0, 0.55, 3.6], [0, 0.85, 5.2], [0, 1.15, 6.5]], [0.42, 0.32, 0.29, 0.34], 22), HIDE, { k: 0.3 });
  // Skull and that bill: it runs back into a low crest.
  s.add(loft([[5.9, 1.28, 0.2, 0.26, 0.28], [6.7, 1.32, 0.38, 0.46, 0.4], [7.5, 1.22, 0.34, 0.42, 0.4], [8.6, 1.02, 0.24, 0.32, 0.34], [10.4, 0.68, 0.15, 0.22, 0.24], [12.2, 0.32, 0.08, 0.13, 0.14], [13.4, 0.06, 0.03, 0.04, 0.04]]), HIDE, { k: 0.1 });
  s.add(ellipsoidP([0, 1.78, 7.05], [0.07, 0.42, 0.95], [0.2, 0, 0]), [0.62, 0.62, 0.62], { k: 0.12, ck: 0.12 });
  const legs = [];
  for (const side of [1, -1]) {
    s.add(ellipsoidP([side * 0.5, 0.3, 1.45], [0.42, 0.42, 0.55]), HIDE, { k: 0.3 });
    s.add(curveP([[side * 0.38, 0.0, -1.5], [side * 0.95, 0.12, -2.4], [side * 0.86, 0.1, -3.9], [side * 0.84, 0.06, -4.6]], [0.27, 0.19, 0.1, 0.12], 16), HIDE, { k: 0.18 });
    s.sub(sphereP([side * 0.36, 1.42, 7.0], 0.12), DARK, { k: 0.04 });
    s.sub(curveP([[side * 0.36, 1.02, 7.3], [side * 0.27, 0.86, 8.8], [side * 0.16, 0.52, 11], [side * 0.06, 0.16, 13.1]], 0.026, 20), DARK, { k: 0.04, ck: 0.05 }); // the mouth line
    for (const a of [-0.35, 0, 0.35]) legs.push({ geometry: tube([[side * 0.84, 0.06, -4.55], [side * (0.84 + a * 0.55), 0.0, -5.3]], [0.07, 0.03], { sides: 6, steps: 3, round: 1 }), color: 0x5a4c3a });
  }
  const c1 = shades(hide); const c2 = shades(wing);
  const FUR = c1(0, 0.02, -0.02); const TOP = c2(-0.02, 0.1, -0.2); const BILL = lin(0xc9843a); const TIPC = lin(0x3a2a1e); const CREST = lin(0xb8402c);
  const body = mergeParts([{
    geometry: skin(s, (x, y, z, nx, ny, nz, rgb) => {
      if (rgb[0] < 0.12) return;
      const fine = smoothNoise3(x * 6, y * 6, z * 2.4); const crest = sstep(rgb[0], 0.4, 0.55);
      for (let i = 0; i < 3; i++) rgb[i] = mix(FUR[i], TOP[i], sstep(ny, -0.1, 0.7) * (z < 6.4 ? 0.85 : 0.4));
      const bill = sstep(z, 7.4, 8.4);
      mixInto(rgb, BILL, bill); mixInto(rgb, TIPC, sstep(z, 10.8, 13) * 0.8 + bill * sstep(ny, 0.4, 0.9) * 0.35);
      mixInto(rgb, TIPC, (1 - sstep(Math.hypot(z - 7.0, y - 1.42), 0.12, 0.34)) * 0.8);
      mixInto(rgb, CREST, crest);
      const m = 0.78 + 0.44 * fine; rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
    }, 1.2, 0.03), keepColor: true,
  }, ...legs.map((l) => ({ ...smoothPart(l.geometry, l.color) }))]);
  const eyes = mergeParts([1, -1].flatMap((side) => eyeball([side * 0.31, 1.42, 7.0], 0.115, [side, 0, 0.4], { iris: 0xe0a030, glint: [side * -0.3, 0.5] })));
  const out = { body, eyes };
  const ARM = shades(wing)(-0.02, 0.06, -0.12);
  for (const [name, side] of [['L', 1], ['R', -1]]) {
    const bone = (pts, r, o = {}) => ({ ...smoothPart(tintVertices(tube(pts, r, { sides: 9, steps: 14, round: 1, ...o }), (x, y, z, c) => { const m = 0.8 + 0.4 * smoothNoise3(x * 3, y * 5, z * 5); c[0] = ARM[0] * m; c[1] = ARM[1] * m; c[2] = ARM[2] * m; })) });
    const at = (t, dy = 0) => [side * spanAt(t), 0.48 + dy, front(t)];
    const inner = [
      { geometry: panel(side, -0.06, 1.0, 14), color: 0xffffff },
      bone([[side * 0.3, 0.4, 1.35], [side * 2.0, 0.42, 0.75], at(0.52, 0.02), [side * WRIST[0], 0.5, WRIST[2]]], [0.3, 0.25, 0.23, 0.17]),
    ];
    for (const [a, L] of [[-0.5, 0.75], [0, 0.85], [0.45, 0.7]]) inner.push({ ...smoothPart(tube([[side * WRIST[0], 0.5, WRIST[2]], [side * (WRIST[0] + a * 0.5), 0.42, WRIST[2] + L * 0.6], [side * (WRIST[0] + a * 0.7), 0.14, WRIST[2] + L]], [0.08, 0.065, 0], { sides: 6, steps: 6, round: 0 }), 0x4a3c2c) });
    const outer = [
      { geometry: panel(side, 0.985, 2, 18), color: 0xffffff },
      bone([[side * (WRIST[0] - 0.1), 0.5, WRIST[2]], at(1.3), at(1.65, -0.05), at(1.98, -0.12)], [0.17, 0.13, 0.085, 0.02]),
    ];
    out[`in${name}`] = mergeParts(inner).translate(-side * SHOULDER[0], -SHOULDER[1], -SHOULDER[2]);
    out[`out${name}`] = mergeParts(outer).translate(-side * WRIST[0], -WRIST[1], -WRIST[2]);
  }
  return out;
}

// The membrane: stiffening fibres fanning back from the bones, a few veins, a dark trailing edge.
function membrane(wing) {
  const c = new THREE.Color(wing); const s = 512;
  return canvasTexture(s, s, (ctx) => {
    const rng = seededRandom(71);
    const [r, g, b] = [c.r, c.g, c.b].map((v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
    ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const x = rng() * s; const y = s * (0.05 + rng() * 0.75); const L = 60 + rng() * 170;
      ctx.strokeStyle = rng() < 0.55 ? `rgba(60,40,26,${0.06 + rng() * 0.12})` : `rgba(255,236,200,${0.05 + rng() * 0.1})`;
      ctx.lineWidth = 0.8 + rng() * 1.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L * 0.12, y + L * 0.4, x + L * 0.42, y + L); ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      let x = s * (0.05 + rng() * 0.7); let y = s * 0.15; ctx.strokeStyle = 'rgba(96,40,30,0.34)'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += (rng() - 0.35) * 34; y += 26 + rng() * 26; ctx.lineTo(x, y); } ctx.stroke();
    }
    for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(48,32,22,${0.05 + rng() * 0.1})`; ctx.beginPath(); ctx.ellipse(rng() * s, rng() * s, 8 + rng() * 40, 6 + rng() * 16, rng() * 3, 0, 7); ctx.fill(); }
  });
}

export function quetzalcoatlus({ scale = 1, hide = 0xd6cfbe, wing = 0x9d8f7a, seed = 31, faces = 'x', flap = 1, detail = 'near' } = {}) {
  const coarse = detail === 'far'; const kept = once(`quetz|${hide}|${wing}|${coarse}`, () => sculptIt(hide, wing, coarse));
  const root = new THREE.Group(); root.name = 'quetzalcoatlus';
  const bird = new THREE.Group(); bird.rotation.y = faces === 'z' ? 0 : Math.PI / 2; root.add(bird);
  const look = skins({ seed: 31, grid: 26, big: 0.02, bump: 0.35, rough: 0.9 });
  const film = membrane(wing);
  const sheet = standard({ vertexColors: true, map: film, bumpMap: film, bumpScale: 0.5, roughness: 0.72, emissive: 0x7a4a2c, emissiveMap: film, emissiveIntensity: 0.4 });
  const put = (g, m, to) => { g.scale(scale, scale, scale); const o = mesh(g, m); to.add(o); return o; };
  put(kept.body, look.hide, bird); put(kept.eyes, look.wet, bird).castShadow = false;
  const wings = [['L', 1], ['R', -1]].map(([n, side]) => {
    const arm = new THREE.Group(); arm.position.set(side * SHOULDER[0] * scale, SHOULDER[1] * scale, SHOULDER[2] * scale); bird.add(arm);
    const hand = new THREE.Group(); hand.position.set(side * (WRIST[0] - SHOULDER[0]) * scale, (WRIST[1] - SHOULDER[1]) * scale, (WRIST[2] - SHOULDER[2]) * scale); arm.add(hand);
    put(kept[`in${n}`], sheet, arm); put(kept[`out${n}`], sheet, hand);
    return { arm, hand, side };
  });
  let t = seed * 1.7;
  const pose = () => {
    // Mostly it soars, wings held just above level. Every so often, a run of slow beats, lit through from above like a leaf.
    const u = t % 11; const beat = flap * sstep(u, 2.4, 3.4) * (1 - sstep(u, 8.8, 10)); const a = t * 3.6;
    const drift = 0.03 * Math.sin(t * 0.9);
    for (const { arm, hand, side } of wings) {
      arm.rotation.z = side * (0.1 + drift + beat * 0.42 * Math.sin(a));
      hand.rotation.z = side * (-0.12 - drift + beat * (0.4 * Math.sin(a - 0.95) - 0.1));
      hand.rotation.y = side * beat * 0.1 * Math.cos(a);
    }
    bird.position.y = (0.25 * Math.sin(t * 0.7) - beat * 0.45 * Math.sin(a + 0.3)) * scale;
    bird.rotation.z = 0.07 * Math.sin(t * 0.33);
  };
  pose();
  root.userData.tick = { update(dt) { if (reducedMotion()) return; t += Math.min(dt, 0.1); pose(); } };
  return root;
}
