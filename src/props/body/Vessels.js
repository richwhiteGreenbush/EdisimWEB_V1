import * as THREE from 'three';
import { mesh, standard, group, seededRandom, relief } from '../../PropKit.js';
import { mergeParts, smoothNoise3 } from '../LoftKit.js';
import { tube, lin, mix, sstep, sampleCurve } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { gridSurface, drawBlotches, tilingTexture, cellStream, railTable } from './shared.js';

const RED_CELL = 0xe0352c, BLUE_CELL = 0x7a2a63;

// Cells carried along rails, pushed on by a pulse: blood in an artery surges with every beat.
// A rail is { table, speed, spread, size, color, count }. Every cell keeps its own place across the
// vessel and its own tumble, both fixed at the start.
function bloodStream(rails, { seed = 1, sides = 11, pulse = 0.8 } = {}) {
  const rng = seededRandom(seed);
  const cells = [];
  for (const rail of rails) {
    for (let i = 0; i < rail.count; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * rail.spread;
      cells.push({
        rail, d0: ((i + rng() * 0.7) / rail.count) * rail.table.length, x: Math.cos(a) * r, y: Math.sin(a) * r,
        s: rail.size * (0.86 + rng() * 0.28), k: 0.85 + rng() * 0.3,
        ax: new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(), w: 0.5 + rng() * 1.3, p: rng() * 6,
      });
    }
  }
  const material = standard({ vertexColors: true, roughness: 0.38, emissive: 0x5a1420, emissiveIntensity: 0.5 });
  const stream = cellStream(cells.length, (i) => cells[i].rail.color, material, sides);
  const at = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() };
  const q = new THREE.Quaternion(), m = new THREE.Matrix4(), s = new THREE.Vector3();
  const W = 2 * Math.PI * (68 / 60);
  const write = (time) => {
    const run = time - (Math.sin(W * time) / W) * pulse;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i], L = c.rail.table.length;
      const d = (c.d0 + run * c.rail.speed * c.k) % L;
      c.rail.table.at(d, at);
      at.p.addScaledVector(at.n, c.x).addScaledVector(at.b, c.y);
      q.setFromAxisAngle(c.ax, c.p + time * c.w);
      // A cell shrinks away at the two ends, so none is ever seen to appear.
      const e = Math.min(1, d / 5, (L - d) / 5);
      m.compose(at.p, q, s.setScalar(Math.max(0.001, c.s * e)));
      stream.write(i, m.elements);
    }
    stream.flush();
  };
  write(0);
  return { mesh: stream.mesh, write, setBounds: stream.setBounds };
}

function ticker(object3D, write) {
  let time = 0;
  object3D.userData.tick = {
    update(dt) {
      if (reducedMotion()) return;
      time += Math.min(dt, 0.1);
      write(time);
    },
  };
  return object3D;
}

// ---------------------------------------------------------------------------------------------
// The circulation: see-through vessels from the heart's own mouths to the places they feed
// ---------------------------------------------------------------------------------------------

// The human heart of the Model Database, in its own feet (builders/Life.js), and where its vessels are cut.
// The arcs start a little way down inside each mouth, so they still meet while the heart is beating.
const MOUTHS = {
  neck: [[-0.45, 6.62, -0.32], [-0.52, 7.3, -0.3]],
  arm: [[0.62, 6.6, -1.2], [0.72, 7.25, -1.28]],
  cava: [[-1.28, 6.3, -0.06], [-1.29, 7.1, -0.02]],
  lungOut: [[-1.6, 5.52, -0.86], [-2.6, 5.62, -0.88]],
  lungBack: [[-1.7, 5.08, -1.46], [-2.7, 4.95, -1.5]],
};

/** `heart`: { scale, y } as it is placed. `to`: where each arc lands, in feet from the heart, by name. */
export function circulation({ heart = { scale: 6, y: -4.5 }, to = {}, seed = 9 } = {}) {
  const g = group();
  const S = heart.scale;
  const glass = [], rings = [], rails = [];
  const RED = 0xff6a5e, BLUE = 0x5f8dff;
  const put = ([x, y, z]) => [x * S, y * S + heart.y, z * S];
  const arc = (mouth, land, { top, color, away, r0, r1 = 1.75, reverse = false, side = 0 }) => {
    const [a, b] = MOUTHS[mouth].map(put);
    const L = Math.hypot(land[0] - b[0], land[1] - b[2]);
    const ux = (land[0] - b[0]) / L, uz = (land[1] - b[2]) / L;
    const bend = (f, y) => [b[0] + ux * L * f - uz * side * Math.sin(f * Math.PI), y, b[2] + uz * L * f + ux * side * Math.sin(f * Math.PI)];
    // Up out of the heart, over, and straight down into the floor.
    const pts = [a, b, bend(0.1, mix(b[1], top, 0.62)), bend(0.32, top), bend(0.6, top * 0.98), bend(0.86, top * 0.74), bend(0.985, top * 0.34), bend(1, 7), bend(1, -1.5)];
    const radii = [r0, r0, mix(r0, r1, 0.6), r1, r1, r1, r1 * 1.05, r1 * 1.25, r1 * 1.9];
    glass.push({ geometry: tube(pts, radii, { sides: 14, steps: 60, round: 1 }), color });
    const table = railTable(pts, 1.5);
    const along = sampleCurve(pts, radii, 90);
    const radiusAt = (p) => {
      let best = 0, d = 1e9;
      along.P.forEach((q, i) => { const e = (q[0] - p.x) ** 2 + (q[1] - p.y) ** 2 + (q[2] - p.z) ** 2; if (e < d) { d = e; best = i; } });
      return along.R[best];
    };
    // Bands of muscle, which give clear glass a shape to be seen by.
    for (let d = 14; d < table.length - 6; d += 11) {
      const at = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() };
      table.at(d, at);
      const t = new THREE.TorusGeometry(radiusAt(at.p) * 1.02, 0.13, 5, 18);
      t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), at.t.normalize()));
      t.translate(at.p.x, at.p.y, at.p.z);
      rings.push({ geometry: t, color });
    }
    const line = reverse ? railTable([...pts].reverse(), 1.5) : table;
    rails.push({ table: line, speed: away, spread: r1 - 0.95, size: 0.78, color: color === RED ? RED_CELL : BLUE_CELL, count: Math.round(table.length / 5.4) });
  };
  if (to.lungs) {
    arc('lungOut', [to.lungs[0], to.lungs[1]], { top: 50, color: BLUE, away: 11, r0: 1.7, side: 5 });
    arc('lungBack', [to.lungs[0] + (to.lungs[2] ?? 0), to.lungs[1] + (to.lungs[3] ?? 7)], { top: 44, color: RED, away: 11, r0: 1.25, reverse: true, side: -5 });
  }
  if (to.brain) {
    arc('neck', [to.brain[0], to.brain[1]], { top: 66, color: RED, away: 13, r0: 1.5, side: 4 });
    arc('cava', [to.brain[0] + (to.brain[2] ?? 0), to.brain[1] + (to.brain[3] ?? 7)], { top: 58, color: BLUE, away: 10, r0: 2.35, reverse: true, side: -5 });
  }
  if (to.arm) arc('arm', [to.arm[0], to.arm[1]], { top: 62, color: RED, away: 13, r0: 1.25, side: 4 });

  const skin = new THREE.Mesh(mergeParts(glass), standard({
    vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0, depthWrite: false, emissive: 0x5a6a9a, emissiveIntensity: 0.25,
  }));
  skin.renderOrder = 2;
  g.add(skin);
  const bands = mesh(mergeParts(rings), standard({ vertexColors: true, roughness: 0.4 }));
  bands.castShadow = false;
  g.add(bands);
  const stream = bloodStream(rails, { seed });
  stream.setBounds([0, 30, 0], 150);
  g.add(stream.mesh);
  g.traverse((o) => { if (o.isMesh) o.raycast = () => {}; });
  return ticker(g, stream.write);
}

// ---------------------------------------------------------------------------------------------
// The artery a visitor arrives through
// ---------------------------------------------------------------------------------------------

// Two tissues and a lining that really has folds in it: an artery's inner wall is pleated when the muscle
// round it squeezes. Same size and the same place as the first version, whose cut mouth was one plain ring.
export function arteryTunnel({ length = 30, radius = 6.5 } = {}) {
  const g = group();
  // The axis sits below the radius, so the ground cuts the tube low and leaves a wide way in at foot level.
  const axisY = radius * 0.45;
  const N = 96, pleats = 26;
  const inner = (a, z) => radius * (0.9 + 0.028 * Math.sin(a * pleats + Math.sin(z * 0.4) * 0.7) + 0.02 * Math.sin(a * 7 + z * 0.3));
  // Both mouths roll outward like a trumpet.
  const flare = (t) => 1 + 0.14 * Math.pow(Math.abs(t * 2 - 1), 9);
  const surface = (rOf, tintOf, reps) => gridSurface(N, 34, (u, v, out) => {
    const a = u * Math.PI * 2, z = (v - 0.5) * length, r = rOf(a, z, v) * flare(v);
    out.p = [Math.cos(a) * r, axisY + Math.sin(a) * r, z];
    out.uv = [u * reps, v * (length / (Math.PI * 2 * radius)) * reps];
    out.wrapU = reps;
    out.c = tintOf(a, z, v);
  }, { closedU: true, facing: [0, axisY, 0] });

  const LINING = lin(0xd8555a), DEEP = lin(0x8c1f33);
  const skin = tilingTexture(512, (ctx, w) => {
    ctx.fillStyle = '#e9d9dc'; ctx.fillRect(0, 0, w, w);
    drawBlotches(ctx, w, { seed: 91, count: 40, colors: ['#ffffff', '#e2a3a6', '#d59aa8'], min: 30, max: 90, alpha: 0.4 });
    const rng = seededRandom(92);
    // The lining cells lie lengthwise, the way the blood runs.
    for (let i = 0; i < 260; i++) {
      const x = rng() * w, y = rng() * w, l = 16 + rng() * 14;
      for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) {
        ctx.beginPath(); ctx.ellipse(x + ox, y + oy, 7, l, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(130,40,60,0.25)'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x + ox, y + oy, 2.6, 5, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(120,30,70,0.3)'; ctx.fill();
      }
    }
  });
  const lining = mesh(surface(inner, (a, z) => {
    const fold = 0.5 + 0.5 * Math.sin(a * pleats + Math.sin(z * 0.4) * 0.7);
    const n = 0.86 + smoothNoise3(Math.cos(a) * 3, Math.sin(a) * 3, z * 0.3) * 0.3;
    return LINING.map((k, i) => mix(DEEP[i], k, 0.25 + fold * 0.75) * n);
  }, 6), standard({ map: skin, vertexColors: true, roughness: 0.24, emissive: 0x7a1c2c, emissiveIntensity: 0.62 }));
  lining.receiveShadow = false;
  lining.castShadow = false;
  g.add(lining);

  const coat = (a, z) => radius * (1.13 + 0.012 * Math.sin(z * 2.6) + 0.02 * Math.sin(a * 5 + z * 0.2));
  const parts = [];
  const outside = gridSurface(N, 60, (u, v, out) => {
    const a = u * Math.PI * 2, z = (v - 0.5) * length, r = coat(a, z) * flare(v);
    out.p = [Math.cos(a) * r, axisY + Math.sin(a) * r, z];
    out.uv = [u * 8, v * 6]; out.wrapU = 8;
    const band = 0.72 + 0.28 * Math.sin(z * 2.6);
    out.c = lin(0xa63a4a).map((k) => k * band);
  }, { closedU: true, facing: [0, axisY, 0], away: true });
  parts.push({ geometry: outside, keepColor: true });
  // The cut ends, showing the wall in its layers: lining, elastic, muscle, coat.
  for (const end of [0, 1]) {
    const z = (end - 0.5) * length;
    const rim = gridSurface(N, 10, (u, v, out) => {
      const a = u * Math.PI * 2;
      const r = mix(inner(a, z), coat(a, z), v) * flare(end);
      const bulge = Math.sin(v * Math.PI) * 0.34 * (end ? 1 : -1);
      out.p = [Math.cos(a) * r, axisY + Math.sin(a) * r, z + bulge];
      out.uv = [u * 8, v]; out.wrapU = 8;
      out.c = lin(v < 0.12 ? 0xf29a96 : v < 0.24 ? 0xf3dcb4 : v < 0.8 ? 0xb8323f : 0xe8b7a8);
    }, { closedU: true, facing: [0, axisY, z * 3] });
    parts.push({ geometry: rim, keepColor: true });
  }
  const wall = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.5, emissive: 0x4a1022, emissiveIntensity: 0.4, ...relief('hide', { seed: 93, repeat: 2, strength: 0.25 }) }));
  wall.receiveShadow = false;
  wall.castShadow = false;
  g.add(wall);

  // The blood it is carrying, up out of a visitor's way in the crown of the tube.
  const h = axisY + radius * 0.5;
  const rails = [-0.42, 0, 0.42].map((x, i) => ({
    table: railTable([[x * radius, h - Math.abs(x) * radius * 0.5, length * 0.62], [x * radius * 0.8, h, 0], [x * radius, h - Math.abs(x) * radius * 0.4, -length * 0.62]], 2),
    speed: 7, spread: radius * 0.2, size: 0.9, color: RED_CELL, count: Math.round(length / 3.4) + i,
  }));
  const stream = bloodStream(rails, { seed: 94, sides: 14 });
  stream.setBounds([0, axisY, 0], length);
  g.add(stream.mesh);
  return ticker(g, stream.write);
}

// ---------------------------------------------------------------------------------------------
// Cells adrift: red ones, platelets and a white cell or two, turning slowly in the plasma
// ---------------------------------------------------------------------------------------------
export function bloodCells({ count = 16, radius = 7, height = 11, seed = 5 } = {}) {
  const rng = seededRandom(seed);
  const drift = [], still = [];
  for (let i = 0; i < count; i++) {
    const c = { p: new THREE.Vector3((rng() * 2 - 1) * radius, height * (0.3 + rng() * 0.7), (rng() * 2 - 1) * radius), s: 1.25 + rng() * 0.45, ax: new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(), w: 0.15 + rng() * 0.4, f: rng() * 6 };
    if (i % 7 === 3) {
      // A white cell: rough all over, with the lobed nucleus showing through that tells a neutrophil from a ball.
      const ball = new THREE.SphereGeometry(1.35, 30, 20);
      const P = ball.attributes.position, v = new THREE.Vector3(), col = new Float32Array(P.count * 3);
      const lobes = [0, 1, 2, 3].map((k) => new THREE.Vector3(Math.cos(k * 1.7), Math.sin(k * 2.3) * 0.7, Math.sin(k * 1.7)).normalize());
      for (let k = 0; k < P.count; k++) {
        v.fromBufferAttribute(P, k).normalize();
        const r = 1.35 * (0.93 + 0.16 * smoothNoise3(v.x * 5 + i, v.y * 5, v.z * 5));
        const near = Math.max(...lobes.map((l) => l.dot(v)));
        const t = sstep(near, 0.72, 0.93);
        col.set([mix(0.86, 0.42, t), mix(0.9, 0.24, t), mix(0.98, 0.72, t)], k * 3);
        P.setXYZ(k, v.x * r, v.y * r, v.z * r);
      }
      ball.setAttribute('color', new THREE.BufferAttribute(col, 3));
      ball.computeVertexNormals();
      ball.translate(c.p.x, c.p.y, c.p.z);
      still.push({ geometry: ball, keepColor: true });
    } else drift.push({ ...c, platelet: i % 7 === 5 });
  }
  const g = group();
  const inner = new THREE.Group();
  g.add(inner);
  const stream = cellStream(drift.length, (i) => (drift[i].platelet ? 0xf0d3a6 : RED_CELL), standard({ vertexColors: true, roughness: 0.36, emissive: 0x4a1018, emissiveIntensity: 0.4 }), 20);
  stream.mesh.castShadow = false;
  stream.setBounds([0, height / 2, 0], radius * 2 + height);
  inner.add(stream.mesh);
  if (still.length) {
    const white = mesh(mergeParts(still), standard({ vertexColors: true, roughness: 0.45, emissive: 0x30344a, emissiveIntensity: 0.4 }));
    white.castShadow = false;
    inner.add(white);
  }
  const q = new THREE.Quaternion(), m = new THREE.Matrix4(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const write = (time) => {
    for (let i = 0; i < drift.length; i++) {
      const c = drift[i];
      q.setFromAxisAngle(c.ax, c.f + time * c.w);
      p.copy(c.p); p.y += Math.sin(time * 0.6 + c.f) * 0.5;
      const k = c.platelet ? 0.5 : c.s;
      m.compose(p, q, s.set(k, c.platelet ? k * 0.8 : k, k));
      stream.write(i, m.elements);
    }
    stream.flush();
  };
  write(0);
  return ticker(g, write);
}
