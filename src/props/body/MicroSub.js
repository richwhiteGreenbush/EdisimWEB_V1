import * as THREE from 'three';
import { mesh, standard, group, relief, canvasTexture } from '../../PropKit.js';
import { mergeParts, solidLoft, roundedOutline, extrudeOutline } from '../LoftKit.js';
import { tube, lathe, tintVertices, lin, mix } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';

// The world's own vehicle: a research submarine small enough to swim in a blood vessel. Same length, same
// 3.4ft hull line and the same +Z bow as the first one, so a saved copy sits and drives exactly as it did.
//
// Everything on the hull is placed by asking the hull's own profile for its radius there, or it is either
// buried in the paint or hanging in the water beside it.
export function microSub({ length = 12, cradle = true } = {}) {
  const g = group();
  const Y = 3.4, K = length / 12;
  // Radius along the hull, stern (-6) to bow (+6), for a 12ft boat.
  const PROFILE = [[-5.5, 0.34], [-5.0, 0.62], [-4.0, 1.08], [-2.6, 1.5], [-0.8, 1.76], [1.2, 1.82], [2.8, 1.74], [3.6, 1.62]];
  const radius = (z) => {
    for (let i = 1; i < PROFILE.length; i++) {
      const [z0, r0] = PROFILE[i - 1], [z1, r1] = PROFILE[i];
      if (z <= z1) { const t = Math.max(0, (z - z0) / (z1 - z0)); return mix(r0, r1, t * t * (3 - 2 * t) * 0.35 + t * 0.65); }
    }
    return PROFILE.at(-1)[1];
  };
  const alongZ = (geometry, x = 0, y = Y, z = 0) => { geometry.rotateX(Math.PI / 2); geometry.translate(x, y, z); return geometry; };
  const WHITE = lin(0xf4f6f8), TEAL = lin(0x12a5b5), NAVY = lin(0x17324d), ORANGE = lin(0xff7a2f);
  const parts = [], dark = [];

  const rows = [];
  for (let i = 0; i <= 34; i++) { const z = mix(-5.5, 3.6, i / 34); rows.push([radius(z), z]); }
  const hull = alongZ(lathe([[0, -5.5], ...rows, [1.5, 3.72], [0, 3.72]], 44));
  tintVertices(hull, (x, y, z, out) => {
    // White above, teal below, an orange tail. The line follows an ANGLE, so it lies along the hull's own
    // columns of vertices and stays sharp.
    const a = Math.atan2(y - Y, Math.abs(x));
    const c = z < -4.1 ? ORANGE : a < -0.3 ? TEAL : a < -0.17 ? NAVY : WHITE;
    for (let q = 0; q < 3; q++) out[q] = c[q];
  });
  parts.push({ geometry: hull, keepColor: true });
  // Seams where the hull was welded, and the collar the big window is bolted into.
  for (const z of [-3.2, -1.1, 1.0]) parts.push({ geometry: alongZ(new THREE.TorusGeometry(radius(z) + 0.005, 0.035, 5, 40).rotateX(-Math.PI / 2), 0, Y, z), color: 0xc3ccd4 });
  dark.push({ geometry: alongZ(lathe([[1.42, -0.16], [1.7, -0.16], [1.76, 0], [1.72, 0.18], [1.5, 0.24], [1.42, 0.1], [1.42, -0.16]], 52), 0, Y, 3.72), color: 0xd9a441 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dark.push({ geometry: new THREE.SphereGeometry(0.06, 8, 6), color: 0x8a5f1c, position: [Math.cos(a) * 1.61, Y + Math.sin(a) * 1.61, 3.95] });
  }

  // The cabin behind the window: a bulkhead, a lit console and a seat, or the dome is a black ball.
  dark.push({ geometry: alongZ(lathe([[0, 0], [1.44, 0], [1.44, 0.05], [0, 0.05]], 40), 0, Y, 3.7), color: 0x233a4e });
  const lit = [];
  dark.push({ geometry: extrudeOutline(roundedOutline(0.95, 0.22, 0.1), 0.5), color: 0x35506a, position: [0, Y - 0.72, 4.35], rotation: [-0.5, 0, 0] });
  for (const [x, c] of [[-0.58, 0x58e0c8], [0, 0xffc861], [0.58, 0x58e0c8]]) lit.push({ geometry: extrudeOutline(roundedOutline(0.22, 0.14, 0.04), 0.06), color: c, position: [x, Y - 0.4, 4.42], rotation: [-0.5, 0, 0] });
  dark.push({ geometry: extrudeOutline(roundedOutline(0.42, 0.62, 0.2), 0.2), color: 0xff7a2f, position: [0, Y + 0.02, 3.9] });
  dark.push({ geometry: extrudeOutline(roundedOutline(0.22, 0.17, 0.1), 0.18), color: 0xff7a2f, position: [0, Y + 0.78, 3.9] });

  // The sail, faired into the deck, with a hatch, a mast and a light.
  const sail = solidLoft([
    { d: Y + 1.2, w: 0.74, up: 1.6, dn: 1.45, round: 0.92 }, { d: Y + 1.75, w: 0.56, up: 1.24, dn: 1.2, round: 0.92 },
    { d: Y + 2.35, w: 0.5, up: 1.02, dn: 1.06, round: 0.92 }, { d: Y + 2.75, w: 0.46, up: 0.92, dn: 1.0, round: 0.92 }, { d: Y + 2.86, w: 0.36, up: 0.78, dn: 0.86, round: 0.92 },
  ].map((s) => ({ ...s, b: -0.2 })), { axis: 'y', sides: 36, samples: 22 });
  parts.push({ geometry: tintVertices(sail, (x, y, z, out) => { const c = y > Y + 2.5 ? ORANGE : y > Y + 2.38 ? NAVY : WHITE; out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; }), keepColor: true });
  dark.push({ geometry: lathe([[0, 0], [0.34, 0], [0.36, 0.08], [0.3, 0.15], [0, 0.18]], 24), color: 0xb9c4cd, position: [0, Y + 2.84, 0.1] });
  parts.push({ geometry: tube([[0, Y + 2.7, -0.7], [0, Y + 4.0, -0.7], [0, Y + 4.25, -0.5], [0, Y + 4.25, -0.2]], 0.07, { sides: 10, steps: 24 }), color: 0xb9c4cd });

  // Tail planes and rudders: tapered, swept, and rooted inside the tail.
  const fin = (span, root, tip) => extrudeOutline([[0, -root * 0.55], [span, -tip * 0.9], [span + 0.12, 0], [span, tip * 0.35], [0, root * 0.75]], 0.16);
  for (const [a, span] of [[0, 1.55], [Math.PI, 1.55], [Math.PI / 2, 1.45], [-Math.PI / 2, 1.3]]) {
    const f = fin(span, 1.35, 0.75);
    f.rotateX(Math.PI / 2); f.translate(0.5, 0, 0); f.rotateZ(a); f.translate(0, Y, -4.35);
    parts.push({ geometry: f, color: 0x12a5b5 });
  }
  // Bow planes, side thruster pods and the two manipulator arms.
  for (const s of [-1, 1]) {
    const f = fin(0.95, 0.9, 0.55);
    f.rotateX(Math.PI / 2); f.translate(1.55, 0, 0); if (s < 0) f.rotateZ(Math.PI); f.translate(0, Y - 0.15, 2.2);
    parts.push({ geometry: f, color: 0x12a5b5 });
    dark.push({ geometry: alongZ(lathe([[0.3, -0.75], [0.44, -0.7], [0.5, 0], [0.44, 0.7], [0.3, 0.75], [0.34, 0], [0.3, -0.75]], 26), s * 2.0, Y - 0.75, -1.6), color: 0x2a3b4c });
    dark.push({ geometry: alongZ(lathe([[0, -0.3], [0.12, -0.25], [0.14, 0.2], [0, 0.4]], 14), s * 2.0, Y - 0.75, -1.6), color: 0xd9a441 });
    dark.push({ geometry: tube([[s * 1.35, Y - 0.6, -1.6], [s * 1.75, Y - 0.72, -1.6]], 0.1, { sides: 10, steps: 4, straight: true }), color: 0x2a3b4c });
    dark.push({ geometry: tube([[s * 0.95, Y - 1.35, 2.7], [s * 1.2, Y - 1.75, 3.6], [s * 1.05, Y - 1.45, 4.6], [s * 0.8, Y - 1.4, 5.1]], [0.13, 0.11, 0.09, 0.08], { sides: 10, steps: 22 }), color: 0x8c99a5 });
    for (const q of [-1, 1]) dark.push({ geometry: tube([[s * 0.8, Y - 1.4, 5.05], [s * 0.8 + q * 0.17, Y - 1.38, 5.25], [s * 0.8 + q * 0.05, Y - 1.36, 5.5]], [0.06, 0.055, 0.03], { sides: 8, steps: 10 }), color: 0xd9a441 });
  }
  // Portholes: a proud brass ring with lit glass in it, each turned to face straight out of the hull.
  for (const s of [-1, 1]) for (const z of [1.7, 0.1, -1.5]) {
    const r = radius(z), a = 0.24, n = [s * Math.cos(a), Math.sin(a)];
    const at = (d) => [n[0] * (r + d), Y + n[1] * (r + d), z];
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(n[0], n[1], 0));
    const ring = new THREE.TorusGeometry(0.33, 0.085, 8, 22).applyQuaternion(q);
    dark.push({ geometry: ring, color: 0xd9a441, position: at(0.0) });
    lit.push({ geometry: new THREE.SphereGeometry(0.33, 16, 8).scale(1, 1, 0.22).applyQuaternion(q), color: 0xfff0b8, position: at(-0.015) });
  }
  // Two headlamps under the window.
  for (const s of [-1, 1]) {
    dark.push({ geometry: alongZ(lathe([[0, -0.3], [0.2, -0.26], [0.27, 0.1], [0.22, 0.1], [0, 0.02]], 22), s * 0.62, Y + 1.72, 3.35), color: 0x2a3b4c });
    lit.push({ geometry: new THREE.SphereGeometry(0.2, 16, 10).scale(1, 1, 0.5), color: 0xffffff, position: [s * 0.62, Y + 1.72, 3.44] });
  }

  // The shroud round the propeller, on three struts.
  dark.push({ geometry: alongZ(lathe([[1.02, -0.42], [1.14, -0.4], [1.2, 0.05], [1.12, 0.42], [1.04, 0.4], [1.0, 0], [1.02, -0.42]], 44), 0, Y, -5.72), color: 0x2a3b4c });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    dark.push({ geometry: tube([[Math.cos(a) * 0.4, Y + Math.sin(a) * 0.4, -5.2], [Math.cos(a) * 1.08, Y + Math.sin(a) * 1.08, -5.6]], 0.07, { sides: 8, steps: 5, straight: true }), color: 0x2a3b4c });
  }
  if (cradle) {
    for (const z of [-2.6, 2.4]) {
      const r = radius(z) + 0.05;
      const pts = [];
      for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.16 + 0.68 * (i / 12)); pts.push([Math.cos(a) * r, Y + Math.sin(a) * r, z]); }
      dark.push({ geometry: tube(pts, 0.16, { sides: 10, steps: 24 }), color: 0xffb02e });
      for (const s of [-1, 1]) dark.push({ geometry: tube([[s * r * 0.8, Y - r * 0.56, z], [s * 1.7, 0.15, z]], [0.16, 0.2], { sides: 10, steps: 6, straight: true }), color: 0x2a3b4c });
      dark.push({ geometry: extrudeOutline(roundedOutline(2.15, 0.34, 0.16), 0.24).rotateX(-Math.PI / 2), color: 0x2a3b4c, position: [0, 0.12, z] });
    }
  }

  const body = new THREE.Group();
  body.add(mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.28, metalness: 0.08 })));
  body.add(mesh(mergeParts(dark), standard({ vertexColors: true, roughness: 0.42, metalness: 0.35, ...relief('metal', { seed: 51, repeat: 2, strength: 0.12 }) })));
  const lamps = new THREE.Mesh(mergeParts(lit), standard({ vertexColors: true, emissive: 0xffe9a8, emissiveIntensity: 1.1, roughness: 0.3 }));
  lamps.material.userData.isGlow = true;
  body.add(lamps);
  const dome = new THREE.Mesh(alongZ(new THREE.SphereGeometry(1.5, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), 0, Y, 3.86), standard({ color: 0xa8ecff, transparent: true, opacity: 0.34, roughness: 0.06, metalness: 0.1, depthWrite: false }));
  body.add(dome);

  const name = canvasTexture(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#17324d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 84px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.fillText('VOYAGER', w / 2, h / 2 + 6);
  });
  const strips = [];
  for (const s of [-1, 1]) {
    // Laid on the hull as a curved strip, not a flat plate, which would stand off the middle of a round boat.
    const strip = new THREE.PlaneGeometry(3.1, 0.62, 12, 4), P = strip.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const z = s * -P.getX(i) - 0.2, a = 0.66 + P.getY(i) / 1.8, r = radius(z) + 0.012;
      P.setXYZ(i, s * Math.cos(a) * r, Y + Math.sin(a) * r, z);
    }
    strip.computeVertexNormals();
    strips.push({ geometry: strip });
  }
  body.add(new THREE.Mesh(mergeParts(strips), standard({ map: name, alphaTest: 0.5, roughness: 0.3 })));

  const prop = new THREE.Group();
  const blades = [{ geometry: alongZ(lathe([[0, -0.36], [0.16, -0.3], [0.3, 0.05], [0.32, 0.4], [0, 0.4]], 22), 0, 0, 0), color: 0xd9a441 }];
  for (let i = 0; i < 5; i++) {
    const b = extrudeOutline([[-0.1, 0.2], [0.12, 0.2], [0.3, 0.6], [0.22, 0.92], [-0.02, 0.98], [-0.2, 0.7]], 0.05);
    b.rotateY(0.55); b.rotateZ((i / 5) * Math.PI * 2);
    blades.push({ geometry: b, color: 0xf0c25e });
  }
  prop.add(mesh(mergeParts(blades), standard({ vertexColors: true, roughness: 0.3, metalness: 0.4 })));
  prop.position.set(0, Y, -5.7);
  body.add(prop);
  // A shorter or longer boat is this one resized, not one with a different window in it.
  if (K !== 1) { body.scale.setScalar(K); body.position.y = Y * (1 - K); }
  g.add(body);
  g.userData.tick = { update(dt) { if (!reducedMotion()) prop.rotation.z += dt * 7; } };
  return g;
}

/** The same boat under way: round a circle about its origin, banking into the turn and leaving bubbles. */
export function swimmingSub({ radius = 38, height = 12, seconds = 34, start = 200 } = {}) {
  const g = group();
  const rig = new THREE.Group(), lean = new THREE.Group();
  const boat = microSub({ cradle: false });
  boat.position.y = -3.4;
  // It swims far above the floor, over exhibits that need the shadow budget more than it does.
  boat.traverse((o) => { o.castShadow = false; });
  lean.add(boat);
  rig.add(lean);
  g.add(rig);
  // Bubbles hang in the water where the boat was a moment ago, and rise.
  const N = 22;
  const parts = [];
  for (let i = 0; i < N; i++) {
    const back = 0.19 + i * i * 0.0011, a = -back;
    const wob = Math.sin(i * 12.9) * (0.4 + i * 0.09);
    parts.push({ geometry: new THREE.SphereGeometry((0.14 + 0.24 * Math.abs(Math.sin(i * 7.7))) * (1 - i * 0.025), 10, 8), color: 0xd9f6ff, position: [(1 - Math.cos(a)) * radius + wob, i * 0.3 + wob * 0.6, Math.sin(a) * radius] });
  }
  const bubbles = new THREE.Mesh(mergeParts(parts), standard({ vertexColors: true, transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false, emissive: 0x6fb6d8, emissiveIntensity: 0.4 }));
  rig.add(bubbles);
  let time = 0;
  const place = () => {
    // Heading +Z on the -X side of the circle and turning toward +X.
    const y = THREE.MathUtils.degToRad(start) + (time / seconds) * Math.PI * 2;
    rig.position.set(-Math.cos(y) * radius, height + Math.sin(time * 0.7) * 0.7, Math.sin(y) * radius);
    rig.rotation.y = y;
    lean.rotation.set(Math.cos(time * 0.7) * -0.05, 0, -0.16);
  };
  place();
  g.userData.tick = {
    update(dt, camera, vars) {
      if (reducedMotion()) return;
      time += Math.min(dt, 0.1);
      place();
      boat.userData.tick.update(dt, camera, vars);
    },
  };
  return g;
}
