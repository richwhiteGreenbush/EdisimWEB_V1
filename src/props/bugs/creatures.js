import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom } from '../../PropKit.js';
import { Sculpt, polygonize, ellipsoidP, segsP, curveP, sphereP, tube, onSurface, fieldNormal } from '../../models/ModelKit.js';
import { mergeParts } from '../LoftKit.js';
import { reducedMotion } from '../../Settings.js';
import { Limbs, Soup, Wings, Nearby, layLeg, legRadii, footStep, stridePerCycle, stepWatcher, TAU, at, clamp, lerp, smooth, rgb, blend, scaled, fbm } from './kit.js';
import { glintSet } from './plants.js';

// The meadow's other residents. Each is held to the marks a field guide would name it by.

const _step = [0, 0];
const _n = new Float64Array(64);

/**
 * Walking legs for anything with pairs of them. `pairs` are { hip, foot, femur, shin, tarsus, phase } for the left (+X)
 * side, in feet; `feelers` are { base, elbow, tip } for the left one. Returns { mesh, lay(phase, lift, wave) }.
 */
function gait({ pairs, feelers = [], r, colors, feelerR = 0.03, feelerColors, stride, lift: high, material, sides = 6, knob = 1 }) {
  const specs = [];
  pairs.forEach((p) => { for (let k = 0; k < 2; k++) specs.push({ radii: legRadii((p.r || 1) * r), colors }); });
  const F = 7;
  feelers.forEach((f) => { for (let k = 0; k < 2; k++) specs.push({ radii: [1, 0.85, 0.75, 0.7, 0.72, 0.8 * knob, 0].map((q) => q * (f.r || feelerR)), colors: feelerColors || colors }); });
  const limbs = new Limbs(specs, { sides });
  const m = mesh(limbs.geometry, material);
  m.frustumCulled = false;
  const gear = pairs.map((p) => ({ femur: p.femur, shin: p.shin, foot: p.tarsus, hip: p.coxa || r * 2 }));
  const lay = (phase, walk, wave, ground = 0) => {
    pairs.forEach((p, i) => {
      for (const side of [1, -1]) {
        footStep(phase + p.phase + (side > 0 ? 0 : 0.5), stride * walk, high * walk, _step);
        layLeg(limbs, i * 2 + (side > 0 ? 0 : 1), gear[i], p.hip[0] * side, p.hip[1], p.hip[2], p.foot[0] * side, p.foot[1] + r * 0.5 + _step[1] + ground, p.foot[2] + _step[0]);
      }
    });
    feelers.forEach((f, i) => {
      for (const side of [1, -1]) {
        const w = wave + (side > 0 ? 0 : 1.7) + i * 2, a = Math.sin(w * 2.1) * (f.sway ?? 0.14), b = Math.sin(w * 3.1 + 1) * (f.sway ?? 0.14), l = Math.hypot(f.tip[0] - f.base[0], f.tip[1] - f.base[1], f.tip[2] - f.base[2]);
        for (let k = 0; k < F; k++) {
          const t = k / (F - 1), u = 1 - t, q0 = u * u, q1 = 2 * u * t, q2 = t * t;
          _n[k * 3] = side * (f.base[0] * q0 + f.elbow[0] * q1 + (f.tip[0] + a * l) * q2);
          _n[k * 3 + 1] = f.base[1] * q0 + f.elbow[1] * q1 + (f.tip[1] + b * l) * q2;
          _n[k * 3 + 2] = f.base[2] * q0 + f.elbow[2] * q1 + f.tip[2] * q2;
        }
        limbs.set(pairs.length * 2 + i * 2 + (side > 0 ? 0 : 1), _n, 0.3, 1, 0.2);
      }
    });
    limbs.commit();
  };
  lay(0, 0.3, 0);
  return { mesh: m, lay, cycle: stridePerCycle(stride) };
}

/**
 * Moves a creature's inner rig and steps its legs by however far it has really gone: along its own wandering
 * circle if it has one, and along whatever a student's program does to the whole object.
 */
function walker(g, rig, legs, { S, seed, roam = 0, speed = 1.6, bounce = 0, onFrame = null, turnFeet = 1 }) {
  const rng = seededRandom(seed), watch = stepWatcher(rig);
  let wave = rng() * 20, phase = rng(), walk = 0, a = rng() * TAU, clock = rng() * 12, pace = 1;
  const roamTo = () => { rig.position.set(Math.cos(a) * roam - (roam ? 0 : 1) * 0, 0, Math.sin(a) * roam); rig.rotation.y = -a; };
  if (roam) roamTo();
  g.userData.tick = {
    update(dt) {
      if (dt > 0.1) dt = 0.1;
      const still = reducedMotion();
      clock += dt;
      if (roam && !still) { // walks, stops to look about, walks on
        pace = lerp(pace, clock % 11 < 7.6 ? 1 : 0, 1 - Math.exp(-dt * 4));
        a += (speed * pace * dt) / roam; roamTo();
      }
      const m = watch.step(), went = m.ahead + Math.abs(m.turn) * turnFeet * S, going = Math.abs(went) > 0.0015;
      if (still && !going) return;
      wave += dt * (going ? 1.4 : 1);
      walk = lerp(walk, going ? 1 : 0, 1 - Math.exp(-dt * 8));
      phase += clamp(went, -0.4 * S, 0.4 * S) / (legs.cycle * S);
      legs.lay(phase, 0.12 + walk * 0.88, wave);
      if (bounce) rig.position.y = Math.sin(phase * TAU * 2) * bounce * walk * S;
      onFrame?.(dt, m, clock, walk);
    },
  };
}

// ---------------------------------------------------------------------------
// The ladybird
// ---------------------------------------------------------------------------

// Wing cases seen from straight above, so a spot on the canvas is a spot on the back.
const elytraTile = (spots, color, seed) => canvasTexture(512, 512, (ctx, W, H) => {
  const rng = seededRandom(seed);
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H / 2, W * 0.56); g.addColorStop(0, 'rgba(255,110,40,0.3)'); g.addColorStop(0.6, 'rgba(255,60,20,0)'); g.addColorStop(1, 'rgba(70,0,0,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const dot = (x, y, rx, ry) => { ctx.fillStyle = '#17100d'; ctx.beginPath(); ctx.ellipse(W * (0.5 + x), H * y, W * rx, H * ry, x * 1.2, 0, TAU); ctx.fill(); };
  // Either side of the front of the seam: the two white flashes, and the spot both cases share.
  ctx.fillStyle = '#fff4e2'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(W * (0.5 + s * 0.085), H * 0.075, W * 0.055, H * 0.026, s * 0.3, 0, TAU); ctx.fill(); }
  dot(0, 0.125, 0.07, 0.068);
  const places = [[0.25, 0.27], [0.18, 0.53], [0.33, 0.55], [0.16, 0.79], [0.31, 0.78], [0.38, 0.37], [0.1, 0.34], [0.26, 0.42], [0.08, 0.66]];
  const order = spots <= 7 ? [0, 1, 4] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
  if (spots <= 7) { places[1] = [0.135, 0.5]; places[4] = [0.28, 0.67]; }
  order.slice(0, Math.max(1, Math.round((spots - 1) / 2))).forEach((i) => { const [x, y] = places[i]; for (const s of [-1, 1]) dot(s * x, y + (rng() - 0.5) * 0.012, spots <= 7 ? 0.074 : 0.056, spots <= 7 ? 0.066 : 0.05); });
});

export function ladybird({ length = 6.5, spots = 7, seed = 7, color = '#d3201a', roam = 0 } = {}) {
  const S = (length / 6.5) * 1.02; // `length` has always come out at four tenths of itself, and saved worlds count on it
  const g = group(), rig = new THREE.Group(), body = new THREE.Group();
  g.add(rig); rig.add(body); rig.scale.setScalar(S);
  const ink = rgb(0x16110f), white = rgb(0xf7efe0), brown = rgb(0x3a2418);
  const s = new Sculpt(0.07);
  s.add(ellipsoidP([0, 0.6, -0.12], [0.9, 0.3, 1.02]), ink);
  s.add(ellipsoidP([0, 0.72, 0.8], [0.7, 0.36, 0.36], [0.22, 0, 0]), ink, { k: 0.1 }); // the shield
  s.add(ellipsoidP([0, 0.62, 1.12], [0.36, 0.25, 0.25]), ink, { k: 0.05 });
  s.add(ellipsoidP([0, 0.5, 1.32], [0.2, 0.1, 0.1]), brown, { k: 0.06 });
  const parts = [{
    geometry: polygonize(s, { uvScale: 2, tint: (x, y, z, nx, ny, nz, c) => {
      const cheek = z > 0.7 && z < 1.08 && Math.abs(x) > 0.36 + (1.02 - z) * 0.3 && y > 0.62, brow = z > 1.2 && y > 0.66 && Math.abs(Math.abs(x) - 0.17) < 0.055;
      if (cheek || brow) { c[0] = white[0]; c[1] = white[1]; c[2] = white[2]; }
    } }), keepColor: true,
  }];
  for (const sx of [-1, 1]) {
    parts.push({ geometry: new THREE.SphereGeometry(0.1, 12, 9), color: 0x0a0807, position: [sx * 0.31, 0.68, 1.2] });
    parts.push({ geometry: new THREE.SphereGeometry(0.022, 6, 4), color: 0xffffff, position: [sx * 0.37, 0.75, 1.26] });
  }
  const chitin = standard({ vertexColors: true, roughness: 0.3, metalness: 0.05 });
  body.add(mesh(mergeParts(parts), chitin));

  // Two wing cases, each hung from its front inner corner, meeting in a straight line down the back.
  const W = 1.0, Hh = 1.0, z0 = 0.66, z1 = -1.32, y0 = 0.56;
  const shape = (u, v, out) => {
    const m = Math.sin(Math.PI * clamp(0.13 + v * 0.87, 0, 1)) ** 0.55, a = u * 1.72;
    out.set(Math.sin(Math.min(a, Math.PI / 2)) * W * m * (a > Math.PI / 2 ? 1 - (a - Math.PI / 2) * 0.35 : 1), y0 + Math.cos(a) * Hh * 0.98 * m ** 1.1, lerp(z0, z1, v));
    return out;
  };
  const tile = elytraTile(spots, color, seed), lac = standard({ map: tile, vertexColors: true, roughness: 0.16, metalness: 0.04, emissive: 0x2a0301, emissiveIntensity: 0.5 });
  const hinge = [0.12, 1.12, 0.5], cases = [];
  const tmp = new THREE.Vector3();
  for (const sx of [1, -1]) {
    const e = new Soup();
    e.sheet({
      nu: 16, nv: 20, thick: 0.05,
      at: (u, v, out) => { shape(u, v, out); out.x = out.x * sx + sx * 0.004; out.x -= hinge[0] * sx; out.y -= hinge[1]; out.z -= hinge[2]; },
      uv: (u, v) => { shape(u, v, tmp); return [0.5 + (sx * tmp.x * 0.5) / 1.03, 1 - v]; },
      color: (u, v, upper) => (upper ? [1, 1, 1] : [0.35, 0.2, 0.16]),
    });
    const h = new THREE.Group(); h.position.set(hinge[0] * sx, hinge[1], hinge[2]); h.add(mesh(e.geometry(), lac)); body.add(h); cases.push(h);
  }
  // The flying wings live folded underneath, and only show when the cases lift.
  const wings = new Wings([1, -1].map((sx) => new Soup().sheet({ nu: 5, nv: 10, thick: 0.004, at: (u, v, out) => { const c = 0.62 * Math.sin(Math.PI * clamp(0.08 + v * 0.9, 0, 1)) ** 0.7; out.set(sx * v * 2.5, 0.02 * Math.sin(v * 9), (0.5 - u) * c * 1.5 - v * 0.5); }, uv: (u, v) => [v, u], color: () => [1, 1, 1] })));
  const gauze = mesh(wings.geometry, wingMaterial(0xd9c9a4, 0.5)); gauze.castShadow = false; gauze.frustumCulled = false; gauze.visible = false; body.add(gauze);
  const legs = gait({
    pairs: [
      { hip: [0.42, 0.46, 0.5], foot: [0.98, 0, 1.0], femur: 0.42, shin: 0.52, tarsus: 0.2, phase: 0 },
      { hip: [0.5, 0.44, 0.05], foot: [1.28, 0, 0.0], femur: 0.5, shin: 0.56, tarsus: 0.2, phase: 0.5 },
      { hip: [0.44, 0.44, -0.4], foot: [1.12, 0, -1.0], femur: 0.5, shin: 0.6, tarsus: 0.22, phase: 0 },
    ],
    feelers: [{ base: [0.2, 0.62, 1.24], elbow: [0.42, 0.72, 1.5], tip: [0.62, 0.58, 1.56], r: 0.034 }],
    r: 0.062, colors: [ink, ink, ink, ink, ink, brown, ink, brown], stride: 0.42, lift: 0.16, material: chitin, knob: 1.6,
  });
  body.add(legs.mesh);
  let open = 0, beat = 0;
  walker(g, rig, legs, {
    S, seed, roam: roam / S * S, speed: 1.5 * S, turnFeet: 0.8,
    onFrame(dt, m, clock, walk) {
      // In the air the cases swing up and out of the way. On the ground it stretches them now and then.
      const want = m.high > 0.55 ? 1 : (clock % 13 > 11.2 && walk < 0.3 ? 0.7 : 0);
      open = lerp(open, want, 1 - Math.exp(-dt * 7));
      const o = open < 0.01 ? 0 : open;
      cases.forEach((h, i) => { const sx = i ? -1 : 1; h.rotation.set(-0.5 * o, sx * 0.95 * o, sx * 0.85 * o); });
      beat += dt * 62;
      gauze.visible = o > 0.08;
      if (gauze.visible) { for (let i = 0; i < 2; i++) { const sx = i ? -1 : 1; wings.pose(i, sx * 0.2, 0.95, 0.35, 0, -sx * (1 - o) * 1.2, sx * (0.25 + Math.sin(beat) * 0.75 * o), smooth(o, 0.05, 0.6)); } wings.commit(); }
      body.position.y = m.high > 0.55 ? Math.sin(clock * 5) * 0.05 : 0;
    },
  });
  return g;
}

function wingMaterial(tint, opacity, veins = 7, seed = 3) {
  const map = canvasTexture(512, 256, (ctx, W, H) => {
    const rng = seededRandom(seed);
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(60,44,30,0.95)'; ctx.lineCap = 'round';
    for (let i = 0; i < veins; i++) { const y = H * (0.06 + (i / (veins - 1)) * 0.88); ctx.lineWidth = i === 0 ? 8 : 3.4; ctx.beginPath(); ctx.moveTo(0, H * 0.4 + (i - veins / 2) * 5); ctx.bezierCurveTo(W * 0.3, lerp(H * 0.4, y, 0.7), W * 0.6, y, W, lerp(y, H * 0.5, 0.25)); ctx.stroke(); }
    ctx.lineWidth = 2; for (let i = 0; i < veins * 6; i++) { const x = W * (0.12 + rng() * 0.84), y = H * rng(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + H * 0.13); ctx.stroke(); }
  });
  return standard({ map, color: tint, vertexColors: true, transparent: true, opacity, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false, emissive: 0x8899aa, emissiveIntensity: 0.12 });
}

// ---------------------------------------------------------------------------
// Fur
// ---------------------------------------------------------------------------

// Short hairs standing off a sculpted body, each a sliver with one end in the skin.
function fur(soup, field, count, rng, { from, len, color, width = 0.018, lean = [0, 0, -0.35] }) {
  const { P, N, U, C, I } = soup;
  for (let i = 0; i < count; i++) {
    const guess = from(rng), p = onSurface(field, guess, -0.02, 6), n = fieldNormal(field, p), c = color(p, n, rng);
    if (!c) continue;
    const l = len * (0.65 + rng() * 0.6), dx = n[0] + lean[0] + (rng() - 0.5) * 0.45, dy = n[1] + lean[1] + (rng() - 0.5) * 0.45, dz = n[2] + lean[2] + (rng() - 0.5) * 0.45, q = l / Math.hypot(dx, dy, dz);
    let ax = n[1] * 0.4 - n[2], ay = n[2] * 0.3 - n[0] * 0.4, az = n[0] - n[1] * 0.3; const al = width / (Math.hypot(ax, ay, az) || 1); ax *= al; ay *= al; az *= al;
    const b = P.length / 3;
    P.push(p[0] - ax, p[1] - ay, p[2] - az, p[0] + ax, p[1] + ay, p[2] + az, p[0] + dx * q, p[1] + dy * q, p[2] + dz * q);
    for (let k = 0; k < 3; k++) { N.push(n[0], n[1], n[2]); U.push(0, 0); C.push(...(k < 2 ? scaled(c, 0.75) : scaled(c, 1.15))); }
    I.push(b, b + 1, b + 2, b, b + 2, b + 1);
  }
}

// ---------------------------------------------------------------------------
// The bumblebee
// ---------------------------------------------------------------------------

/**
 * A bumblebee on her rounds. `stops` are [x, y, z] in the prop's own feet: she hangs at each one, feeding, then
 * flies to the next. With none she hovers where she is put, a little above the ground.
 */
export function meadowBee({ length = 7, seed = 5, stops = null, speed = 13 } = {}) {
  const S = length / 3.5, g = group(), rig = new THREE.Group(), bee = new THREE.Group(), rng = seededRandom(seed);
  g.add(rig); rig.add(bee); bee.scale.setScalar(S);
  const black = rgb(0x1a1512), gold = rgb(0xf0b01e), white = rgb(0xf4eee0);
  const s = new Sculpt(0.085);
  s.add(ellipsoidP([0, 0, 0.35], [0.66, 0.62, 0.68]), black);
  s.add(ellipsoidP([0, -0.14, -0.86], [0.78, 0.7, 1.02], [-0.16, 0, 0]), black, { k: 0.16 });
  s.add(ellipsoidP([0, -0.36, -1.72], [0.34, 0.3, 0.4]), white, { k: 0.3 });
  s.add(ellipsoidP([0, -0.14, 1.12], [0.42, 0.44, 0.34], [0.2, 0, 0]), black, { k: 0.06 });
  s.add(ellipsoidP([0, -0.42, 1.28], [0.2, 0.22, 0.16]), black, { k: 0.08 });
  const band = (z) => (z > 0.62 && z < 1.0 ? gold : z < -0.42 && z > -0.92 ? gold : z < -1.4 ? white : black);
  const f = new Soup(); f.add(polygonize(s, { tint: (x, y, z, nx, ny, nz, c) => { const k = scaled(band(z + y * 0.1), 0.62); c[0] = k[0]; c[1] = k[1]; c[2] = k[2]; } }), null);
  fur(f, s.snapshot(), 1700, rng, { from: (r) => { const a = r() * TAU, z = 1.0 - r() ** 0.8 * 3.4; return [Math.cos(a) * 0.8, Math.sin(a) * 0.8 - 0.1, z]; }, len: 0.27, width: 0.02, color: (p) => band(p[2] + p[1] * 0.1) });
  for (const sx of [-1, 1]) {
    f.add(new THREE.SphereGeometry(1, 12, 9), rgb(0x0b0908), at(sx * 0.36, -0.1, 1.22, 0, 0, sx * 0.25, [0.13, 0.27, 0.19]));
    f.stalk([[sx * 0.14, 0.1, 1.42], [sx * 0.3, 0.3, 1.72], [sx * 0.42, 0.12, 2.05]], [0.035, 0.03, 0.04], { sides: 5, steps: 6, color: black });
    // Legs trailing, and the hind pair with their packed pollen.
    f.stalk([[sx * 0.3, -0.45, 0.65], [sx * 0.6, -0.75, 0.75], [sx * 0.5, -1.05, 0.5]], [0.06, 0.05, 0.015], { sides: 5, steps: 6, color: black });
    f.stalk([[sx * 0.35, -0.5, 0.3], [sx * 0.75, -0.8, 0.1], [sx * 0.6, -1.15, -0.25]], [0.065, 0.055, 0.015], { sides: 5, steps: 6, color: black });
    f.stalk([[sx * 0.35, -0.5, 0.0], [sx * 0.85, -0.75, -0.5], [sx * 0.8, -1.1, -0.95], [sx * 0.7, -1.3, -1.35]], [0.07, 0.1, 0.09, 0.015], { sides: 6, steps: 8, color: black });
    f.add(new THREE.SphereGeometry(1, 10, 8), rgb(0xf08a1c), at(sx * 0.86, -0.92, -0.72, 0.6, 0, 0, [0.17, 0.2, 0.3]));
  }
  f.stalk([[0, -0.55, 1.32], [0, -0.9, 1.5], [0, -1.15, 1.7]], [0.045, 0.03, 0.012], { sides: 5, steps: 5, color: rgb(0x5a2c14) });
  const coat = mesh(f.geometry(), standard({ vertexColors: true, roughness: 0.75 })); coat.castShadow = false; bee.add(coat); // up among the flowers, its shadow lands nowhere anyone looks
  const wings = new Wings([1, -1].map((sx) => { const w = new Soup(); for (const [L, c, dz, back] of [[2.5, 0.92, 0.2, 0.35], [1.6, 0.66, -0.35, 0.8]]) w.sheet({ nu: 4, nv: 9, thick: 0.004, at: (u, v, out) => { const k = c * Math.sin(Math.PI * clamp(0.06 + v * 0.86, 0, 1)) ** 0.6; out.set(sx * v * L, 0, dz + (0.5 - u) * k - v * back); }, uv: (u, v) => [v, u], color: () => [1, 1, 1] }); return w; }));
  const gauze = mesh(wings.geometry, wingMaterial(0xe8dcc4, 0.62, 6, seed)); gauze.castShadow = false; gauze.frustumCulled = false; gauze.raycast = () => {}; bee.add(gauze);
  const route = stops && stops.length ? stops : [[0, 1.35 * S, 0]];
  let i = 0, wait = 1 + rng() * 2, t = rng() * 9, u = 1, span = 1, yaw = rng() * TAU, beat = 0, bank = 0;
  const from = new THREE.Vector3(...route[0]), to = from.clone(), spot = from.clone(), was = from.clone();
  const pose = (dt) => {
    t += dt; beat += dt * 71;
    if (u < 1) { u = Math.min(1, u + (speed * dt) / span); const e = u * u * (3 - 2 * u); spot.lerpVectors(from, to, e); spot.y += Math.sin(u * Math.PI) * span * 0.14; if (u === 1) wait = 2.2 + rng() * 3.4; } else { spot.copy(to); wait -= dt; if (wait < 0 && route.length > 1) { from.copy(to); let k = Math.floor(rng() * route.length); if (k === i) k = (k + 1) % route.length; i = k; to.set(...route[i]); span = Math.max(1, from.distanceTo(to)); u = 0; } }
    const hang = u < 1 ? 0.35 : 1;
    rig.position.set(spot.x + Math.sin(t * 1.7) * 0.28 * S * hang, spot.y + Math.sin(t * 2.9) * 0.2 * S * hang, spot.z + Math.cos(t * 1.3) * 0.28 * S * hang);
    const dx = spot.x - was.x, dz = spot.z - was.z; was.copy(spot);
    let want = yaw; if (Math.hypot(dx, dz) > 0.004) want = Math.atan2(dx, dz); else if (route.length === 1) want = yaw + dt * 0.25;
    let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const turn = d * (1 - Math.exp(-dt * 4)); yaw += turn; bank = lerp(bank, clamp(-turn * 14, -0.5, 0.5), 0.1);
    bee.rotation.set(u < 1 ? 0.12 : -0.22 + Math.sin(t * 2.2) * 0.05, yaw, bank, 'YXZ');
    for (let k = 0; k < 2; k++) { const sx = k ? -1 : 1; wings.pose(k, sx * 0.3, 0.46, 0.42, 0, Math.cos(beat) * 0.3 * sx, sx * (0.18 + Math.sin(beat) * 0.78)); }
    wings.commit();
  };
  pose(0.001);
  g.userData.tick = { update(dt) { if (!reducedMotion()) pose(Math.min(dt, 0.1)); } };
  return g;
}

// ---------------------------------------------------------------------------
// The snail
// ---------------------------------------------------------------------------

const shellTile = (seed) => canvasTexture(1024, 256, (ctx, W, H) => {
  const rng = seededRandom(seed);
  ctx.fillStyle = '#ecd09a'; ctx.fillRect(0, 0, W, H);
  for (const [y, w, c] of [[0.2, 0.075, '#6d3f1d'], [0.36, 0.05, '#7d4a22'], [0.5, 0.1, '#5e3416'], [0.66, 0.045, '#7d4a22'], [0.86, 0.09, '#8a5a2c']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H * (y - w / 2)); for (let x = 0; x <= W; x += 16) ctx.lineTo(x, H * (y - w / 2 + 0.008 * Math.sin(x * 0.03 + y * 9))); for (let x = W; x >= 0; x -= 16) ctx.lineTo(x, H * (y + w / 2 + 0.008 * Math.sin(x * 0.026 + y * 5))); ctx.fill(); }
  for (let x = 0; x < W; x += 3 + rng() * 5) { ctx.fillStyle = rng() < 0.5 ? `rgba(60,32,12,${0.06 + rng() * 0.2})` : `rgba(255,240,205,${0.06 + rng() * 0.18})`; ctx.fillRect(x, 0, 1 + rng() * 2.6, H); }
});

export function meadowSnail({ length = 14, seed = 9, travel = 0 } = {}) {
  const S = length / 6, g = group(), rig = new THREE.Group(), rng = seededRandom(seed);
  g.add(rig); rig.scale.setScalar(S);
  // Foot and neck: one soft body, pebbled all over.
  const skin = rgb(0xa88a66), dark = rgb(0x6d563e), pale = rgb(0xd9c6a2);
  const s = new Sculpt(0.085);
  s.add(segsP([[0, 0.24, -2.9], [0, 0.3, -1.6], [0, 0.42, 0], [0, 0.42, 1.5]], [0.12, 0.36, 0.5, 0.46]), skin);
  s.add(ellipsoidP([0, 0.2, -0.2], [0.72, 0.22, 2.3]), skin, { k: 0.2 });
  s.add(curveP([[0, 0.55, 1.1], [0, 0.95, 1.9], [0, 1.12, 2.5]], [0.48, 0.44, 0.36]), skin, { k: 0.3 });
  s.add(ellipsoidP([0, 0.86, 2.72], [0.32, 0.26, 0.26]), skin, { k: 0.15 });
  s.map((d, x, y, z) => Math.max(d, 0.02 - y) + 0.022 * (Math.sin(x * 14) * Math.sin(y * 13 + z * 4) * Math.sin(z * 12)) * smooth(y, 0.15, 0.5), [-1.2, -0.3, -3.3, 1.2, 1.8, 3.2]);
  const foot = mesh(polygonize(s, { uvScale: 1.2, tint: (x, y, z, nx, ny, nz, c) => { const k = blend(blend(pale, skin, smooth(y, 0.05, 0.45)), dark, smooth(ny, 0.4, 0.95) * 0.7); for (let i = 0; i < 3; i++) c[i] = k[i]; } }), standard({ vertexColors: true, roughness: 0.32, emissive: 0x24180c, emissiveIntensity: 0.5 }));
  rig.add(foot);
  // The shell: a tube that grows as it winds, each turn resting on the last.
  const turns = 3.7, nv = 118, nu = 20, P = [], U = [], I = [], grow = Math.log(2.05) / TAU, end = turns * TAU;
  for (let j = 0; j <= nv; j++) {
    const th = (j / nv) * end, k = Math.exp(grow * (th - end)), R = 1.28 * k, r = 0.93 * k * (j > nv - 4 ? 1 + (j - nv + 4) * 0.02 : 1), a = end - th - 0.85, spire = 0.72 * (1 - k);
    const rx = Math.cos(a), ry = Math.sin(a);
    for (let i = 0; i <= nu; i++) { const p = (i / nu) * TAU, q = Math.cos(p) * r, w = Math.sin(p) * r * 0.94; P.push(w * 0.98 + spire, ry * (R + q), rx * (R + q)); U.push((j / nv) * 5, i / nu); }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; I.push(a, b, c + 1, a, c + 1, c); }
  // Close the apex and the mouth.
  const cap = (j, flip) => { const base = j * (nu + 1), o = P.length / 3; let x = 0, y = 0, z = 0; for (let i = 0; i < nu; i++) { x += P[(base + i) * 3]; y += P[(base + i) * 3 + 1]; z += P[(base + i) * 3 + 2]; } P.push(x / nu, y / nu, z / nu); U.push((j / nv) * 5, 0.5); for (let i = 0; i < nu; i++) { if (flip) I.push(o, base + i + 1, base + i); else I.push(o, base + i, base + i + 1); } };
  cap(0, true); cap(nv, false);
  const shell = new THREE.BufferGeometry(); shell.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); shell.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); shell.setIndex(I);
  let vol = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
  if (vol < 0) { for (let i = 0; i < I.length; i += 3) { const k = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = k; } shell.setIndex(I); }
  shell.computeVertexNormals();
  const tile = shellTile(seed); tile.wrapS = THREE.RepeatWrapping;
  const house = mesh(shell, standard({ map: tile, bumpMap: tile, bumpScale: 0.6, roughness: 0.28 }));
  house.position.set(-0.3, 2.28, -0.55); house.rotation.set(0.1, 0, -0.12); rig.add(house);
  // Four feelers. The long upper pair carry the eyes, and shorten when she is thinking about it.
  const eye = rgb(0x120c0a);
  const horn = [{ radii: [0.12, 0.09, 0.075, 0.07, 0.11, 0.1, 0], colors: [skin, skin, skin, skin, eye, eye, eye] }, { radii: [0.08, 0.06, 0.055, 0.055, 0.06, 0.05, 0], colors: [skin, skin, skin, skin, dark, dark, dark] }];
  const limbs = new Limbs([horn[0], horn[0], horn[1], horn[1]], { sides: 8 });
  const horns = mesh(limbs.geometry, foot.material); horns.frustumCulled = false; rig.add(horns);
  let t = rng() * 20, x = 0, dir = 1;
  const lay = () => {
    for (let k = 0; k < 4; k++) {
      const sx = k % 2 ? -1 : 1, up = k < 2, L = (up ? 1.35 : 0.5) * (0.82 + 0.18 * Math.sin(t * 0.7 + k * 2.1)), sway = Math.sin(t * 0.9 + k * 1.7) * 0.16, b = up ? [sx * 0.17, 1.22, 2.6] : [sx * 0.17, 0.84, 2.92];
      for (let i = 0; i < 7; i++) { const q = i < 4 ? i / 4 : 0.86 + (i - 4) * 0.07; _n[i * 3] = b[0] + sx * L * q * (0.3 + sway * q); _n[i * 3 + 1] = b[1] + L * q * (up ? 0.86 : -0.12) - (up ? 0 : q * q * 0.1); _n[i * 3 + 2] = b[2] + L * q * (up ? 0.46 : 0.9) + sway * q * 0.3; }
      limbs.set(k, _n, 0, 0, up ? 1 : 0.2);
    }
    limbs.commit();
    const pull = Math.sin(t * 1.25); foot.scale.z = 1 + pull * 0.022; house.rotation.z = -0.12 + Math.sin(t * 0.62) * 0.035; house.position.z = -0.55 + pull * 0.03;
  };
  lay();
  g.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    t += Math.min(dt, 0.1); lay();
    if (travel) { x += dir * dt * 0.42 * (1 + 0.6 * Math.sin(t * 1.25)); if (x > travel) { x = travel; dir = 0; } rig.position.z = x; if (!dir) { rig.rotation.y += dt * 0.12; if (rig.rotation.y > Math.PI) { rig.rotation.y = 0; x = 0; dir = 1; } } }
  } };
  return g;
}

// ---------------------------------------------------------------------------
// The woodlouse
// ---------------------------------------------------------------------------

export function woodlouse({ length = 9, seed = 11, roam = 0 } = {}) {
  const S = length / 4, g = group(), rig = new THREE.Group(); g.add(rig); rig.scale.setScalar(S);
  const slate = rgb(0x6d7079), pale = rgb(0xb9b6ac), dark = rgb(0x33353c), s = new Soup(), rng = seededRandom(seed);
  s.add(new THREE.SphereGeometry(1, 18, 12), dark, at(0, 0.42, 0, 0, 0, 0, [0.72, 0.36, 1.82]));
  // Overlapping plates, each a hoop of armour whose back edge rides over the next.
  const plate = (z, len, w, h, k) => s.sheet({
    nu: 18, nv: 4, thick: 0.05,
    at: (u, v, out) => { const a = (u - 0.5) * 2.7, e = Math.abs(u - 0.5) * 2, flare = 1 + smooth(e, 0.8, 1) * 0.1, sweep = e ** 3 * 0.17; out.set(Math.sin(a) * w * flare * (1 + v * 0.025), 0.24 + Math.cos(a) * h * 0.86 + 0.13 * h + v * 0.045 - v * v * 0.02, z + len * 0.5 - v * len * 1.22 - sweep); },
    color: (u, v) => { const e = Math.abs(u - 0.5) * 2, n = fbm(u * 9 + k, v * 3, seed); let c = blend(slate, dark, 0.25 + n * 0.5); c = blend(c, pale, smooth(e, 0.76, 0.98) * 0.7 + smooth(v, 0.8, 1) * 0.35); if (n > 0.62 && e > 0.2 && e < 0.7) c = blend(c, pale, 0.5); return c; },
  });
  for (let k = 11; k >= 0; k--) { const t = k / 11, z = 1.42 - (k < 7 ? k * 0.36 : 7 * 0.36 + (k - 7) * 0.2 - 0.08), w = 0.98 * Math.sin(Math.PI * clamp(0.2 + t * 0.7, 0, 1)) ** 0.55; plate(z, k < 7 ? 0.36 : 0.21, w, 0.68 * Math.sin(Math.PI * clamp(0.24 + t * 0.66, 0, 1)) ** 0.5, k); }
  s.add(new THREE.SphereGeometry(1, 14, 10), slate, at(0, 0.44, 1.6, 0, 0, 0, [0.48, 0.3, 0.28]));
  for (const sx of [-1, 1]) {
    s.add(new THREE.SphereGeometry(1, 9, 7), rgb(0x0b0b0d), at(sx * 0.38, 0.56, 1.66, 0, 0, 0, [0.1, 0.1, 0.12]));
    s.stalk([[sx * 0.14, 0.26, -1.62], [sx * 0.24, 0.2, -2.05]], [0.075, 0.012], { sides: 6, steps: 2, color: slate });
  }
  const shell = standard({ vertexColors: true, roughness: 0.42, metalness: 0.12 });
  rig.add(mesh(s.geometry(), shell));
  const pairs = Array.from({ length: 7 }, (_, i) => ({ hip: [0.5, 0.32, 1.3 - i * 0.36], foot: [1.06 + Math.sin((i / 6) * Math.PI) * 0.12, 0, 1.42 - i * 0.42], femur: 0.3, shin: 0.36, tarsus: 0.12, phase: i * 0.16 }));
  const legs = gait({ pairs, feelers: [{ base: [0.22, 0.42, 1.78], elbow: [0.75, 0.75, 2.0], tip: [0.72, 0.16, 2.6], r: 0.05 }], r: 0.045, colors: [pale, pale, slate, pale, pale], stride: 0.24, lift: 0.08, material: shell, sides: 5 });
  rig.add(legs.mesh);
  walker(g, rig, legs, { S, seed, roam, speed: 0.75 * S });
  return g;
}

// ---------------------------------------------------------------------------
// The grasshopper
// ---------------------------------------------------------------------------

export function grasshopper({ length = 17, seed = 13, hop = 11 } = {}) {
  const S = length / 6, g = group(), rig = new THREE.Group(), rng = seededRandom(seed); g.add(rig); rig.scale.setScalar(S);
  const green = rgb(0x78a834), lime = rgb(0xb7cf58), dark = rgb(0x3d5c1c), brown = rgb(0x8a6236);
  const s = new Sculpt(0.075);
  s.add(ellipsoidP([0, 1.5, 2.35], [0.42, 0.62, 0.42], [-0.28, 0, 0]), green);
  s.add(ellipsoidP([0, 1.1, 2.58], [0.3, 0.36, 0.24]), lime, { k: 0.12 });
  s.add(ellipsoidP([0, 1.55, 1.65], [0.52, 0.62, 0.62]), green, { k: 0.05 });
  s.add(ellipsoidP([0, 1.35, 0.9], [0.48, 0.56, 0.75]), green, { k: 0.12 });
  s.add(segsP([[0, 1.3, 0.6], [0, 1.2, -1.0], [0, 1.18, -2.6]], [0.48, 0.42, 0.16]), lime, { k: 0.15 });
  s.map((d, x, y, z) => (z > 0.45 ? d : d - 0.022 * Math.abs(Math.sin(z * 7.4)) + 0.015), [-0.8, 0.4, -3, 0.8, 2, 0.5]);
  const parts = new Soup();
  parts.add(polygonize(s, { tint: (x, y, z, nx, ny, nz, c) => { const top = smooth(ny, 0.3, 0.9); for (let i = 0; i < 3; i++) c[i] = lerp(c[i], dark[i], top * 0.3) * (0.9 + 0.2 * fbm(x * 4, y * 4, z * 4)); if (z > 1.05 && z < 2.05 && Math.abs(y - 1.86) < 0.05) { c[0] = lime[0]; c[1] = lime[1]; c[2] = lime[2]; } } }), null);
  for (const sx of [-1, 1]) {
    parts.add(new THREE.SphereGeometry(1, 14, 10), rgb(0x6d3a1c), at(sx * 0.33, 1.72, 2.42, -0.2, 0, 0, [0.14, 0.26, 0.2]));
    parts.add(new THREE.SphereGeometry(0.03, 6, 4), [1, 1, 1], at(sx * 0.45, 1.84, 2.5));
    // Folded wings, roofed along the back.
    parts.sheet({ nu: 4, nv: 16, thick: 0.03, at: (u, v, out) => { const w = 0.62 * Math.sin(Math.PI * clamp(0.16 + v * 0.78, 0, 1)) ** 0.5; out.set(sx * (0.03 + u * w * 0.72 + Math.sin(v * 3) * 0.02), 2.02 - u * w * 0.95 - v * 0.42 + 0.03 * Math.sin(u * 12), 1.35 - v * 4.7); }, color: (u, v) => { const n = fbm(u * 6, v * 14, 3 + seed); return n > 0.58 ? blend(brown, dark, 0.3) : blend(lime, brown, v * 0.6 + u * 0.12); } });
    parts.stalk([[sx * 0.16, 0.82, 2.72], [sx * 0.2, 0.55, 2.78]], [0.05, 0.015], { sides: 5, steps: 2, color: brown });
  }
  const skin = standard({ vertexColors: true, roughness: 0.42, emissive: 0x18260a, emissiveIntensity: 0.6 });
  const body = new THREE.Group(); body.add(mesh(parts.geometry(), skin)); rig.add(body);
  // The jumping legs are half the animal: a thigh like a drumstick, and a shin as long again with spines on it.
  const leg = { radii: legRadii(0.085), colors: [green, green, lime, lime, green, lime, lime, lime, brown] };
  const thigh = { radii: [0.12, 0.2, 0.34, 0.33, 0.125, 0.12, 0.1, 0.085, 0.075, 0.06, 0], colors: [green, green, lime, green, green, brown, lime, lime, lime, brown, brown] };
  const feel = { radii: [0.055, 0.045, 0.04, 0.034, 0.028, 0.02, 0], colors: [brown] };
  const limbs = new Limbs([leg, leg, leg, leg, thigh, thigh, feel, feel], { sides: 9 });
  const m = mesh(limbs.geometry, skin); m.frustumCulled = false; rig.add(m);
  const F = [{ hip: [0.34, 1.12, 1.75], foot: [1.05, 0, 2.7], femur: 0.85, shin: 0.95, foot2: 0.34 }, { hip: [0.36, 1.05, 1.05], foot: [1.3, 0, 0.75], femur: 0.85, shin: 0.95, foot2: 0.34 }, { hip: [0.42, 1.2, 0.45], foot: [1.0, 0, -1.55], femur: 2.55, shin: 2.75, foot2: 0.55 }];
  const gear = F.map((q) => ({ femur: q.femur, shin: q.shin, foot: q.foot2, hip: 0.14 }));
  let t = rng() * 6, wave = rng() * 9, y = 0;
  const lay = (crouch) => {
    const air = smooth(y, 0, 1.2);
    body.position.y = y - crouch * 0.42; body.rotation.x = -air * 0.24 + crouch * 0.05;
    F.forEach((q, i) => { for (const sx of [1, -1]) {
      const hy = q.hip[1] + body.position.y, trail = i === 2 ? 1 : 0.25;
      const fy = Math.max(0.04, lerp(0.04, hy - (i === 2 ? 3.4 : 0.9), air)), fz = lerp(q.foot[2], q.hip[2] - trail * 2.6, air), fx = lerp(q.foot[0], q.hip[0] + 0.25, air);
      layLeg(limbs, i * 2 + (sx > 0 ? 0 : 1), gear[i], q.hip[0] * sx, hy, q.hip[2], fx * sx, fy, fz);
    } });
    for (const sx of [1, -1]) { const a = Math.sin(wave * 1.6 + (sx > 0 ? 0 : 1.4)) * 0.35, b = Math.sin(wave * 2.2 + sx) * 0.25; for (let i = 0; i < 7; i++) { const q = i / 6; _n[i * 3] = sx * (0.14 + q * (1.1 + a)); _n[i * 3 + 1] = 2.02 + body.position.y + q * 1.3 - q * q * (0.5 - b); _n[i * 3 + 2] = 2.62 + q * 2.4; } limbs.set(sx > 0 ? 6 : 7, _n, 0, 1, 0.1); }
    limbs.commit();
  };
  lay(0);
  // Every so often it crouches, and goes straight up.
  const EVERY = 9, UP = 1.5;
  g.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    dt = Math.min(dt, 0.1); t += dt; wave += dt;
    const c = t % EVERY; let crouch = 0.12 + 0.1 * Math.sin(t * 1.7); y = 0;
    if (hop && c > EVERY - UP - 0.55 && c < EVERY - UP) crouch = smooth(c, EVERY - UP - 0.55, EVERY - UP - 0.1);
    else if (hop && c >= EVERY - UP) { const u = (c - EVERY + UP) / UP; y = (hop / S) * 4 * u * (1 - u); crouch = 0; } else if (hop && c < 0.35) crouch = 0.9 * (1 - c / 0.35);
    lay(crouch);
  } };
  return g;
}

// ---------------------------------------------------------------------------
// The dragonfly
// ---------------------------------------------------------------------------

/** A dragonfly holding still in the air, then somewhere else. `stops` as for the bee. */
export function dragonfly({ length = 18, seed = 17, stops = null, color = 0x2a86c8 } = {}) {
  const S = length / 6, g = group(), rig = new THREE.Group(), fly = new THREE.Group(), rng = seededRandom(seed); g.add(rig); rig.add(fly); fly.scale.setScalar(S);
  const blue = rgb(color), dark = rgb(0x12181f), lime = rgb(0x9ec24a), s = new Sculpt(0.075);
  s.add(ellipsoidP([0, 0, 1.2], [0.42, 0.5, 0.72], [0.16, 0, 0]), lime);
  s.add(ellipsoidP([0, 0.06, 0.55], [0.32, 0.36, 0.45]), dark, { k: 0.12 });
  s.add(segsP([[0, 0.02, 1.8], [0, 0.04, 2.0]], [0.16, 0.14]), dark, { k: 0.06 });
  s.add(segsP([[0, 0.05, 0.3], [0, 0.1, -0.5], [0, 0.06, -2.6], [0, 0.0, -3.5]], [0.24, 0.17, 0.15, 0.17]), blue, { k: 0.1 });
  s.add(ellipsoidP([0, -0.1, 2.2], [0.24, 0.26, 0.2]), lime, { k: 0.05 });
  const f = new Soup();
  f.add(polygonize(s, { tint: (x, y, z, nx, ny, nz, c) => {
    if (z < 0.35) { const seg = ((0.35 - z) / 0.44) % 1, k = seg > 0.86 || (seg < 0.4 && Math.abs(x) < 0.03) ? dark : blend(blue, rgb(0x9bdcf5), smooth(ny, 0.2, 1) * 0.35); c[0] = k[0]; c[1] = k[1]; c[2] = k[2]; } else if (z > 0.6 && z < 1.9 && Math.abs(Math.sin(z * 4.4 + y * 2.2)) < 0.26) { c[0] = dark[0]; c[1] = dark[1]; c[2] = dark[2]; }
  } }), null);
  for (const sx of [-1, 1]) {
    f.add(new THREE.SphereGeometry(1, 20, 14), blend(blue, rgb(0x0d3a4a), 0.45), at(sx * 0.21, 0.12, 2.2, 0, 0, sx * -0.3, [0.29, 0.33, 0.3]));
    f.add(new THREE.SphereGeometry(0.05, 7, 5), [1, 1, 1], at(sx * 0.32, 0.36, 2.36));
    for (const [z, k] of [[1.75, 0.7], [1.45, 0.85], [1.15, 1]]) f.stalk([[sx * 0.2, -0.36, z], [sx * 0.42 * k, -0.72, z + 0.25], [sx * 0.24, -0.95 * k, z - 0.1]], [0.045, 0.035, 0.012], { sides: 5, steps: 5, color: dark });
  }
  fly.add(mesh(f.geometry(), standard({ vertexColors: true, roughness: 0.25, metalness: 0.15 })));
  const map = canvasTexture(1024, 256, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(235,248,255,0.2)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(28,24,20,0.95)';
    for (let i = 0; i < 9; i++) { const y = H * (0.03 + i * 0.118); ctx.lineWidth = i < 2 ? 7 : 2.6; ctx.beginPath(); ctx.moveTo(0, H * 0.5 + (y - H * 0.5) * 0.5); ctx.quadraticCurveTo(W * 0.3, y, W, y); ctx.stroke(); }
    ctx.lineWidth = 2; for (let x = 12; x < W; x += 17) for (let i = 0; i < 8; i++) { const y = H * (0.03 + i * 0.118), o = i % 2 ? 8 : 0; ctx.beginPath(); ctx.moveTo(x + o, y); ctx.lineTo(x + o + 4, y + H * 0.118); ctx.stroke(); }
    ctx.fillStyle = '#241a12'; ctx.fillRect(W * 0.85, H * 0.02, W * 0.07, H * 0.12);
  });
  const gauze = standard({ map, vertexColors: true, transparent: true, opacity: 0.95, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false, emissive: 0x9fc4d8, emissiveIntensity: 0.18 }), SET = [[1, 1], [1, -1], [0, 1], [0, -1]];
  const wings = new Wings(SET.map(([front, sx]) => {
    const w = new Soup(), L = front ? 3.6 : 3.4, c = front ? 0.72 : 0.98;
    w.sheet({ nu: 3, nv: 12, thick: 0.003, at: (u, v, out) => { const k = c * (front ? Math.sin(Math.PI * clamp(0.13 + v * 0.8, 0, 1)) ** 0.45 : Math.sin(Math.PI * clamp(0.3 + v * 0.64, 0, 1)) ** 0.5); out.set(sx * v * L, 0.02 * Math.sin(u * 20 + v * 6), 0.22 + (front ? 0.08 : -0.12) * v * L * 0.5 - u * k); }, uv: (u, v) => [v, 1 - u], color: () => [1, 1, 1] });
    return w;
  }));
  const sheet = mesh(wings.geometry, gauze); sheet.castShadow = false; sheet.frustumCulled = false; sheet.raycast = () => {}; fly.add(sheet);
  const route = stops && stops.length ? stops : [[0, 1.6 * S, 0], [S * 1.5, 2.4 * S, S], [-S * 1.5, 1.9 * S, -S]];
  let i = 0, wait = 1.5, t = rng() * 9, u = 1, span = 1, yaw = 0, beat = 0;
  const from = new THREE.Vector3(...route[0]), to = from.clone(), p = from.clone();
  const pose = (dt) => {
    t += dt; beat += dt * 46;
    if (u < 1) { u = Math.min(1, u + (dt * 34) / span); const e = 1 - (1 - u) ** 3; p.lerpVectors(from, to, e); if (u === 1) wait = 1.6 + rng() * 3; } else { wait -= dt; if (wait < 0 && route.length > 1) { from.copy(to); i = (i + 1 + Math.floor(rng() * (route.length - 1))) % route.length; to.set(...route[i]); span = Math.max(1, from.distanceTo(to)); u = 0; } }
    const dx = to.x - from.x, dz = to.z - from.z; if (Math.hypot(dx, dz) > 0.1) { let d = Math.atan2(dx, dz) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * (1 - Math.exp(-dt * 7)); }
    rig.position.set(p.x + Math.sin(t * 2.1) * 0.08 * S, p.y + Math.sin(t * 3.3) * 0.07 * S, p.z);
    fly.rotation.set(u < 1 ? 0.2 * (1 - u) : 0, yaw, Math.sin(t * 1.1) * 0.05, 'YXZ');
    SET.forEach(([front, sx], k) => wings.pose(k, sx * 0.16, 0.42, front ? 1.35 : 0.85, 0, sx * (front ? -0.1 : 0.06), sx * (0.06 + Math.sin(beat + (front ? 0 : 2.2)) * 0.42)));
    wings.commit();
  };
  pose(0.001);
  g.userData.tick = { update(dt) { if (!reducedMotion()) pose(Math.min(dt, 0.1)); } };
  return g;
}

// ---------------------------------------------------------------------------
// The web
// ---------------------------------------------------------------------------

/**
 * An orb web hung with dew between two stems, and the spider that made it. The radii really carry the spiral: every
 * bead sits on a thread. `width` is the span between the stems.
 */
export function dewWeb({ width = 46, height = 40, seed = 23, spider = true } = {}) {
  const rng = seededRandom(seed), g = group(), hung = new THREE.Group(), seen = new Nearby(160, hung), R = Math.min(width * 0.4, height * 0.43), cy = height * 0.54;
  const frame = new Soup(), half = width / 2, bark = rgb(0x8a6b42), barkD = rgb(0x5a4228);
  // Two dead flower stems and a bramble across the top hold it up.
  const post = (sx) => { const pts = [[sx * half * 1.05, -0.6, 0.4], [sx * half * 0.99, height * 0.4, 0], [sx * half * 1.04, height * 0.8, -0.2], [sx * half * 0.9, height * 1.12, 0]]; frame.stalk(pts, [1.05, 0.85, 0.7, 0.3], { sides: 9, steps: 22, color: (t) => blend(barkD, bark, 0.4 + 0.5 * Math.abs(Math.sin(t * 24))), uv: (q, t) => [q, t * 6] }); for (let i = 0; i < 5; i++) { const y = height * (0.2 + i * 0.2), a = rng() * TAU, l = 2 + rng() * 5; const x = sx * half * (1 + 0.03 * Math.sin(i * 2)); frame.stalk([[x, y, 0], [x + Math.cos(a) * l * 0.6, y + l * 0.5, Math.sin(a) * l * 0.6], [x + Math.cos(a) * l, y + l * 1.2, Math.sin(a) * l]], [0.34, 0.2, 0.05], { sides: 5, steps: 5, color: bark }); } };
  post(1); post(-1);
  frame.stalk([[-half * 1.0, height * 0.94, 0.4], [-half * 0.3, height * 1.07, 0.3], [half * 0.4, height * 1.04, 0.2], [half * 1.02, height * 0.92, 0.2]], [0.5, 0.42, 0.42, 0.4], { sides: 7, steps: 20, color: (t) => blend(rgb(0x6d7a3a), barkD, 0.3 + 0.3 * Math.sin(t * 30)) });
  g.add(mesh(frame.geometry(), standard({ vertexColors: true, roughness: 0.85 })), seen);

  const silk = new Soup(), beads = [], thread = (a, b, r) => silk.stalk([a, b], [r, r], { sides: 3, steps: 1, color: [0.9, 0.95, 1] });
  const N = 26, hub = [0, cy + R * 0.06, 0], ends = [], ang = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU + (rng() - 0.5) * 0.07; ang.push(a); const k = R * (1.02 + 0.05 * Math.sin(i * 2.3)); ends.push([Math.cos(a) * k * 1.02, hub[1] + Math.sin(a) * k * (Math.sin(a) > 0 ? 0.94 : 1.04), 0]); }
  const sag = (x, y) => 0.5 * (1 - Math.min(1, Math.hypot(x, y - cy) / R)) * 1.3;
  const on = (i, k) => { const e = ends[i % N]; const x = lerp(hub[0], e[0], k), y = lerp(hub[1], e[1], k); return [x, y, sag(x, y)]; };
  for (let i = 0; i < N; i++) { thread(on(i, 0), on(i, 1), 0.045); thread(ends[i], ends[(i + 1) % N], 0.05); }
  // Guy lines out to the stems.
  for (const [i, to] of [[Math.round(N * 0.125), [half * 0.98, height * 0.93, 0]], [Math.round(N * 0.375), [-half * 0.96, height * 0.93, 0]], [Math.round(N * 0.62), [-half * 0.99, height * 0.16, 0]], [Math.round(N * 0.88), [half * 1.0, height * 0.16, 0]], [0, [half * 0.99, cy, 0]], [Math.round(N / 2), [-half * 0.99, cy, 0]], [Math.round(N / 4), [half * 0.05, height * 1.05, 0.25]]]) thread(ends[i % N], to, 0.06);
  // The catching spiral, drooping a little between one spoke and the next, with a bead at every droop.
  const turns = 17, bead = new THREE.SphereGeometry(1, 6, 4);
  for (let t = 0; t < turns; t++) for (let i = 0; i < N; i++) {
    const k0 = 0.2 + ((t + i / N) / turns) * 0.78, k1 = 0.2 + ((t + (i + 1) / N) / turns) * 0.78, a = on(i, k0), b = on(i + 1, Math.min(1, k1)), l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - l * 0.09, (a[2] + b[2]) / 2];
    thread(a, mid, 0.03); thread(mid, b, 0.03);
    const n = Math.max(1, Math.round(l / 1.5));
    for (let j = 0; j < n; j++) { const q = (j + 0.5) / n, p = q < 0.5 ? a.map((v, d) => lerp(v, mid[d], q * 2)) : mid.map((v, d) => lerp(v, b[d], q * 2 - 1)); if (rng() < 0.86) beads.push([...p, 0.12 + rng() ** 2 * 0.19]); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) beads.push([...on(i, 0.22 + rng() * 0.76), 0.1 + rng() * 0.14]);
  hung.add(mesh(silk.geometry(), standard({ vertexColors: true, roughness: 0.4, emissive: 0xbfd2e0, emissiveIntensity: 0.35 })));
  const drops = new Soup(); for (const [x, y, z, r] of beads) drops.add(bead, [0.82, 0.92, 1], at(x, y - r * 0.6, z, 0, 0, 0, r));
  const wet = mesh(drops.geometry(), standard({ vertexColors: true, roughness: 0.05, metalness: 0.1, emissive: 0x9db8c8, emissiveIntensity: 0.42 })); wet.castShadow = false; hung.add(wet);
  hung.children[0].castShadow = false;
  const flash = glintSet(beads.filter((_, i) => i % Math.floor(beads.length / 34) === 0).slice(0, 34).map(([x, y, z]) => [x, y, z + 0.25, 0.75 + rng() * 0.8]), seed);
  hung.add(flash.object3D);

  let lay = null;
  if (spider) {
    // A garden orb-weaver: a big patterned back with a pale cross, banded legs, head down at the hub.
    const K = R * 0.115, tan = rgb(0xb0713a), dark = rgb(0x4a2a16), pale = rgb(0xf3e2bd);
    const s = new Sculpt(0.06);
    s.add(ellipsoidP([0, 0.95, 0.62], [0.82, 1.02, 0.66]), tan); s.add(ellipsoidP([0, 1.45, 0.66], [0.72, 0.5, 0.52]), tan, { k: 0.3 });
    s.add(ellipsoidP([0, -0.42, 0.36], [0.46, 0.6, 0.32]), dark, { k: 0.05 }); s.add(ellipsoidP([0, -0.92, 0.36], [0.28, 0.24, 0.24]), dark, { k: 0.12 });
    const b = new Soup();
    b.add(polygonize(s, { tint: (x, y, z, nx, ny, nz, c) => {
      if (y < 0.0) { const k = blend(dark, tan, smooth(Math.abs(x), 0.1, 0.4) * 0.6); c[0] = k[0]; c[1] = k[1]; c[2] = k[2]; return; }
      const fol = 0.5 * (1 - y / 2.3) + 0.12 + 0.05 * Math.sin(y * 13), inside = Math.abs(x) < fol + 0.12; let k = inside ? blend(dark, tan, 0.25 + 0.35 * fbm(x * 5, y * 5, 1)) : blend(tan, pale, 0.2 + 0.3 * fbm(x * 4, y * 4, 5));
      if (nz > 0.1 && ((Math.abs(x) < 0.055 && y > 0.75 && y < 1.75) || (Math.abs(y - 1.36) < 0.055 && Math.abs(x) < 0.36))) k = pale;
      if (nz > 0.1 && Math.abs(Math.abs(x) - fol - 0.12) < 0.035) k = pale;
      c[0] = k[0]; c[1] = k[1]; c[2] = k[2];
    } }), null);
    for (const [x, y, r] of [[0.09, -1.1, 0.055], [0.2, -1.04, 0.045], [0.07, -0.98, 0.04]]) for (const sx of [-1, 1]) b.add(new THREE.SphereGeometry(r, 8, 6), [0.01, 0.01, 0.012], at(sx * x, y, 0.55));
    const rig = new THREE.Group(); rig.position.set(hub[0], hub[1], sag(0, hub[1]) + 0.12); rig.scale.setScalar(K); hung.add(rig);
    const fuzz = standard({ vertexColors: true, roughness: 0.6 }); rig.add(mesh(b.geometry(), fuzz));
    const band = [dark, tan, pale, tan, dark, pale, dark, pale, dark, dark];
    const limbs = new Limbs(Array.from({ length: 8 }, () => ({ radii: [0.13, 0.15, 0.13, 0.11, 0.1, 0.08, 0.075, 0.06, 0.045, 0], colors: band })), { sides: 7 }), legs = mesh(limbs.geometry, fuzz); legs.frustumCulled = false; rig.add(legs);
    const REST = [[-68, 3.7], [-32, 3.3], [22, 2.5], [62, 3.5]], pts = new Float64Array(30);
    lay = (t) => {
      for (let i = 0; i < 8; i++) {
        const sx = i < 4 ? 1 : -1, [deg, L] = REST[i % 4], pluck = Math.max(0, Math.sin(t * 0.8 + i * 1.3)) ** 14 * 0.35, a = (deg * Math.PI) / 180 + pluck * 0.12, l = L * (1 - pluck * 0.12);
        const hx = sx * 0.34, hy = -0.62 + (i % 4) * 0.13, fx = sx * Math.cos(a) * l, fy = -0.4 + Math.sin(a) * l;
        for (let k = 0; k < 10; k++) { const q = k / 9, lift = Math.sin(Math.min(1, q * 1.25) * Math.PI) * 0.72 * (1 - q * 0.3) + pluck * q; pts[k * 3] = lerp(hx, fx, q); pts[k * 3 + 1] = lerp(hy, fy, q) + Math.sin(q * Math.PI) * 0.12 * Math.sign(deg); pts[k * 3 + 2] = 0.3 + lift - q * 0.34; }
        limbs.set(i, pts, 0, 0, 1);
      }
      limbs.commit();
    };
    lay(0);
  }
  let t = rng() * 9;
  g.userData.tick = { update(dt, camera) { if (!seen.look(camera) || reducedMotion()) return; dt = Math.min(dt, 0.1); t += dt; flash.update(dt); lay?.(t); hung.position.z = Math.sin(t * 0.9) * 0.16; hung.rotation.x = Math.sin(t * 0.7 + 1) * 0.008; } };
  return g;
}
