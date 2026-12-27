import * as THREE from 'three';
import { mesh, standard, group, seededRandom } from '../../PropKit.js';
import { mergeParts, extrudeOutline } from '../LoftKit.js';
import { lathe, tube, lin, sstep } from '../../models/ModelKit.js';
import { gridSurface, tilingTexture } from '../body/shared.js';
import { reducedMotion } from '../../Settings.js';
import { TOY, rbox, rod, turned, Kit, screen, fitText, FONT } from './shared.js';

const quiet = (g) => { g.traverse((o) => { if (o.isMesh) o.raycast = () => {}; }); return g; };
const SPECTRUM = [TOY.cyan, TOY.coral, TOY.lime, TOY.amber, TOY.violet, TOY.sky, TOY.pink, TOY.yellow];

// ---------------------------------------------------------------------------------------------
// The floor: one sheet of sprung tile with everything on it painted as real pieces, so that a line
// stays a line under a student's feet. `zones` are the coloured places the layout wants marked.
// ---------------------------------------------------------------------------------------------
export function arenaFloor({ radius = 124, center = [0, 0], zones = [], color = 0xb4bfca } = {}) {
  const g = group();
  const base = gridSurface(96, 12, (u, v, out) => {
    const a = u * Math.PI * 2, r = v * radius;
    out.p = [Math.cos(a) * r, 0.04, Math.sin(a) * r];
    out.uv = [out.p[0] / 8, out.p[2] / 8]; out.wrapU = 0;
    out.c = lin(color).map((k) => k * (0.94 + 0.1 * v));
  }, { closedU: true, facing: [0, 90, 0] });
  const tile = tilingTexture(512, (ctx, w) => {
    const rng = seededRandom(12);
    ctx.fillStyle = '#eceff2'; ctx.fillRect(0, 0, w, w);
    const n = 4, s = w / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = 232 + Math.floor(rng() * 20);
      ctx.fillStyle = `rgb(${k},${k + 1},${k + 3})`;
      ctx.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
      ctx.strokeStyle = 'rgba(60,76,94,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(i * s, j * s, s, s);
      ctx.fillStyle = 'rgba(60,76,94,0.13)';
      for (let q = 0; q < 16; q++) { ctx.beginPath(); ctx.arc((i + (q % 4 + 0.5) / 4) * s, (j + (Math.floor(q / 4) + 0.5) / 4) * s, 4, 0, 7); ctx.fill(); }
    }
  });
  const sheet = mesh(base, standard({ map: tile, vertexColors: true, roughness: 0.55 }));
  sheet.castShadow = false;
  g.add(sheet);

  // Paint. Every layer has its own height, or two colours fight wherever they cross.
  const parts = [];
  const flat = (geometry, y, c) => { geometry.rotateX(-Math.PI / 2); parts.push({ geometry, color: c, position: [0, y, 0] }); };
  const ring = (x, z, r0, r1, y, c, seg = 72) => { const q = new THREE.RingGeometry(r0, r1, seg); q.translate(x, -z, 0); flat(q, y, c); };
  const disc = (x, z, r, y, c) => { const q = new THREE.CircleGeometry(r, 64); q.translate(x, -z, 0); flat(q, y, c); };
  const strip = (pts, w, y, c) => {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
      const q = new THREE.PlaneGeometry(L + w * 0.99, w);
      q.rotateZ(-Math.atan2(bz - az, bx - ax)); q.translate((ax + bx) / 2, -(az + bz) / 2, 0);
      flat(q, y + i * 0.0006, c);
    }
  };
  const [cx, cz] = center;
  // A running lane right round the arena.
  ring(cx, cz, radius - 17, radius - 5, 0.07, 0x31465f, 120);
  ring(cx, cz, radius - 17.6, radius - 17, 0.075, TOY.white, 120);
  ring(cx, cz, radius - 11.15, radius - 10.85, 0.085, TOY.white, 120);
  ring(cx, cz, radius - 5, radius - 4.4, 0.075, TOY.yellow, 120);
  // A circuit board: a coloured track runs from the stage to every place that has a job in it.
  disc(cx, cz, 27, 0.07, 0x31465f);
  ring(cx, cz, 26, 27, 0.08, TOY.white, 96);
  for (const [i, z] of zones.entries()) {
    const c = z.color ?? SPECTRUM[i % SPECTRUM.length];
    if (z.r) { disc(z.x, z.z, z.r, 0.075, c); ring(z.x, z.z, z.r - 0.9, z.r, 0.085, TOY.white); ring(z.x, z.z, z.r + 0.6, z.r + 1.1, 0.08, c); }
    const dx = z.x - cx, dz = z.z - cz, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    // A petal of the place's colour, from the stage out to the running lane.
    const petal = new THREE.Shape(), half = 0.235, base = Math.atan2(-dz, dx);
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, w = half * Math.pow(Math.sin(Math.PI * (0.12 + 0.85 * t)), 0.8), d = 30 + t * (radius - 51);
      if (k) petal.lineTo(Math.cos(base + w) * d, Math.sin(base + w) * d); else petal.moveTo(Math.cos(base + w) * d, Math.sin(base + w) * d);
    }
    for (let k = 40; k >= 0; k--) {
      const t = k / 40, w = half * Math.pow(Math.sin(Math.PI * (0.12 + 0.85 * t)), 0.8), d = 30 + t * (radius - 51);
      petal.lineTo(Math.cos(base - w) * d, Math.sin(base - w) * d);
    }
    const q = new THREE.ShapeGeometry(petal, 1); q.translate(cx, -cz, 0);
    flat(q, 0.058, new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.16));
    for (const [k, off] of [-2.2, 0, 2.2].entries()) {
      const p = (d, o) => [cx + ux * d - uz * o, cz + uz * d + ux * o];
      const bend = 40 + k * 2.2, out = L - (z.r || 10) - 1.2;
      strip([p(27, off * 0.55), p(bend, off * 0.55), p(bend + 5, off * 1.7), p(out - Math.abs(off), off * 1.7)], 0.55, 0.09, c);
      const e = p(27.9 + k * 1.4, off * 0.55);
      disc(e[0], e[1], 0.62, 0.105, TOY.white);
    }
  }
  const paint = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.5 }));
  paint.castShadow = false;
  g.add(paint);
  return quiet(g);
}

// ---------------------------------------------------------------------------------------------
// The stage the giant stands on
// ---------------------------------------------------------------------------------------------
export function robotStage({ radius = 16, height = 3.4, text = 'ROBOT CHALLENGE WORLD', accent = TOY.coral } = {}) {
  const g = group();
  const K = new Kit();
  const step = height / 2;
  K.add('plastic', lathe([[0, 0], [radius, 0], [radius + 0.16, 0.14], [radius + 0.16, step - 0.18], [radius, step], [0, step]], 72), TOY.ink);
  K.add('plastic', lathe([[0, step - 0.1], [radius - 2.6, step - 0.1], [radius - 2.6, height - 0.16], [radius - 2.75, height], [0, height]], 72), TOY.white);
  // The top: a sunburst in the arena's colours, each ray a separate flat wedge.
  const rays = 24;
  for (let i = 0; i < rays; i++) {
    const w = new THREE.RingGeometry(radius * 0.36, radius - 3.5, 4, 1, (i / rays) * Math.PI * 2, (Math.PI * 2) / rays);
    K.add('plastic', w.rotateX(-Math.PI / 2), i % 2 ? SPECTRUM[((i - 1) / 2) % 8] : 0xe9eef2, [0, height + 0.02, 0]);
  }
  K.add('plastic', new THREE.CircleGeometry(radius * 0.36, 48).rotateX(-Math.PI / 2), TOY.ink, [0, height + 0.02, 0]);
  K.add('glow', new THREE.TorusGeometry(radius * 0.36, 0.13, 8, 72).rotateX(Math.PI / 2), 0x7df3ff, [0, height + 0.04, 0]);
  K.add('glow', new THREE.TorusGeometry(radius - 2.62, 0.12, 8, 96).rotateX(Math.PI / 2), accent, [0, height - 0.02, 0]);
  K.add('glow', new THREE.TorusGeometry(radius + 0.12, 0.1, 8, 96).rotateX(Math.PI / 2), 0x7df3ff, [0, step - 0.06, 0]);
  // Footlights on the lower step, each tipped up at the robot.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2, x = Math.cos(a) * (radius - 1.25), z = Math.sin(a) * (radius - 1.25);
    K.add('metal', lathe([[0, 0], [0.42, 0], [0.46, 0.12], [0.3, 0.3], [0, 0.3]], 18), TOY.dark, [x, step - 0.02, z]);
    K.add('metal', new THREE.SphereGeometry(0.42, 16, 10), TOY.steel, [x, step + 0.55, z]);
    K.add('glow', new THREE.SphereGeometry(0.33, 14, 8), i % 2 ? 0xfff2c4 : 0xc9f6ff, [x - Math.cos(a) * 0.16, step + 0.68, z - Math.sin(a) * 0.16]);
  }
  K.into(g);
  // Lettering round the lower riser, on a band a hair proud of it.
  const r = radius + 0.2;
  const band = new THREE.CylinderGeometry(r, r, step - 0.5, 96, 1, true);
  const reps = Math.max(3, Math.round(radius * 0.32));
  const wall = screen(2 * Math.PI * r / reps, step - 0.5, 1536, (ctx, w, h) => {
    ctx.fillStyle = '#16222f'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; fitText(ctx, text, w * 0.8, h * 0.86); ctx.fillText(text, w * 0.44, h * 0.56);
    ['#22b3cc', '#e8503f', '#ffcf3a'].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(w * 0.93 + (k - 1) * h * 0.5, h * 0.5, h * 0.17, 0, 7); ctx.fill(); });
  }, { geometry: band });
  wall.material.map.wrapS = THREE.RepeatWrapping;
  wall.material.map.repeat.set(reps, 1);
  wall.position.y = step / 2 - 0.02;
  g.add(wall);
  return g;
}

// ---------------------------------------------------------------------------------------------
// A challenge bay's gate: two posts, a lit beam, and a screen that says whose bay it is
// ---------------------------------------------------------------------------------------------
const GLYPH = {
  // The path each pad has painted on it, drawn small.
  line(ctx, s) { ctx.beginPath(); ctx.moveTo(0, s); ctx.lineTo(0, -s); ctx.stroke(); arrow(ctx, 0, -s, -Math.PI / 2, s * 0.42); },
  spin(ctx, s) { ctx.beginPath(); ctx.arc(0, 0, s * 0.86, 0.5, Math.PI * 1.85); ctx.stroke(); arrow(ctx, Math.cos(Math.PI * 1.85) * s * 0.86, Math.sin(Math.PI * 1.85) * s * 0.86, Math.PI * 1.85 + Math.PI / 2, s * 0.42); },
  square(ctx, s) { ctx.strokeRect(-s * 0.85, -s * 0.85, s * 1.7, s * 1.7); arrow(ctx, 0, -s * 0.85, 0, s * 0.4); },
  course(ctx, s) { ctx.strokeRect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.arc(x * s * 0.7, y * s * 0.7, s * 0.3, 0, 7); ctx.fill(); } },
  signal(ctx, s) { ctx.beginPath(); ctx.arc(-s * 0.7, 0, s * 0.24, 0, 7); ctx.fill(); for (const r of [0.62, 1.08, 1.54]) { ctx.beginPath(); ctx.arc(-s * 0.7, 0, s * r, -0.7, 0.7); ctx.stroke(); } },
};
function arrow(ctx, x, y, a, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.5, -s * 0.8); ctx.lineTo(-s * 0.5, s * 0.8); ctx.closePath(); ctx.fill(); ctx.restore();
}

export function bayGate({ number = 1, name = 'Blip', mark = 'line', accent = '#22b3cc', width = 21, height = 15 } = {}) {
  const g = group();
  const K = new Kit();
  const w = width / 2;
  for (const s of [-1, 1]) {
    K.add('plastic', rbox(3.4, 1.1, 3.4, 0.4, 3), TOY.ink, [s * w, 0.5, 0]);
    K.add('plastic', rbox(1.7, height - 1, 1.7, 0.6, 3), TOY.white, [s * w, height / 2 + 0.3, 0]);
    for (const y of [2.6, 4.3, 6]) K.add('plastic', rbox(1.86, 0.62, 1.86, 0.24, 2), accent, [s * w, y, 0]);
    K.add('glow', rbox(0.34, height - 7.6, 0.2, 0.1, 2), accent, [s * w, height / 2 + 3.6, 0.88]);
    K.add('plastic', new THREE.SphereGeometry(1.25, 28, 20), accent, [s * w, height + 0.7, 0]);
    K.add('glow', new THREE.TorusGeometry(1.27, 0.11, 8, 36).rotateX(Math.PI / 2), 0xffffff, [s * w, height + 0.7, 0]);
  }
  const sh = 6.6, sw = width - 3.2, sy = height - 3.6;
  K.add('plastic', rbox(sw + 0.9, sh + 0.9, 1.0, 0.45, 3), TOY.ink, [0, sy, 0]);
  K.add('plastic', rbox(sw - 0.4, sh - 0.4, 0.3, 0.14, 2), accent, [0, sy, -0.45]);
  K.add('metal', rod([-w, sy + 1.6, -0.3], [w, sy + 1.6, -0.3], 0.3), TOY.steel);
  K.add('metal', rod([-w, sy - 1.6, -0.3], [w, sy - 1.6, -0.3], 0.3), TOY.steel);
  K.into(g);
  const face = screen(sw, sh, 1024, (ctx, W, H) => {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    const c = new THREE.Color(accent), dark = c.clone().multiplyScalar(0.42);
    grad.addColorStop(0, `#${c.getHexString()}`); grad.addColorStop(1, `#${dark.getHexString()}`);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 26; i++) ctx.fillRect(0, i * (H / 26), W, H / 60);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.beginPath(); ctx.arc(H * 0.5, H * 0.5, H * 0.37, 0, 7); ctx.fill();
    ctx.fillStyle = `#${dark.getHexString()}`; ctx.font = `700 ${H * 0.56}px ${FONT}`; ctx.fillText(String(number), H * 0.5, H * 0.54);
    ctx.fillStyle = '#ffffff'; fitText(ctx, name, W - H * 1.92, H * 0.5); ctx.fillText(name, W / 2, H * 0.54);
    ctx.save(); ctx.translate(W - H * 0.5, H * 0.5); ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = H * 0.05; ctx.lineCap = ctx.lineJoin = 'round';
    (GLYPH[mark] || GLYPH.line)(ctx, H * 0.27); ctx.restore();
  }, { glow: 0.5 });
  face.position.set(0, sy, 0.53);
  g.add(face);
  return g;
}

// ---------------------------------------------------------------------------------------------
// The stands: seats all the way round, with flags on the back row
// ---------------------------------------------------------------------------------------------
export function arenaStands({ radius = 127, from = 26, to = 334, rows = 6, seed = 7 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const parts = [];
  const TREAD = 3.1, RISE = 1.75, FRONT = 4.2;
  const a0 = THREE.MathUtils.degToRad(from), a1 = THREE.MathUtils.degToRad(to), span = a1 - a0;
  const at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
  // The bank itself, one closed profile swept round, and closed at both ends.
  const outline = [[0, 0], [0, FRONT]];
  for (let i = 0; i < rows; i++) outline.push([0.9 + i * TREAD, FRONT + i * RISE], [0.9 + (i + 1) * TREAD, FRONT + i * RISE]);
  const back = 0.9 + rows * TREAD;
  outline.push([back, FRONT + rows * RISE + 2.4], [back + 0.8, FRONT + rows * RISE + 2.4], [back + 0.8, 0]);
  const N = 110, pos = [], idx = [], col = [];
  const CONC = lin(0x8d9aa8), TOP = lin(0xc6ced6), WALL = lin(0x26384c);
  for (let e = 0; e < outline.length - 1; e++) {
    const [r0, y0] = outline[e], [r1, y1] = outline[e + 1];
    const c = e === 0 ? WALL : y0 === y1 ? TOP : CONC;
    const b = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const a = a0 + (i / N) * span;
      for (const [r, y] of [[r0, y0], [r1, y1]]) { const [x, z] = at(a, radius + r); pos.push(x, y, z); col.push(...c); }
    }
    for (let i = 0; i < N; i++) { const q = b + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  for (const a of [a0, a1]) {
    const shape = outline.map(([r, y]) => [r, y]);
    const cap = extrudeOutline(shape, 0.5);
    // The outline's own x is outward along the radius at this end.
    cap.rotateY(a - Math.PI / 2);
    const [x, z] = at(a, radius);
    cap.translate(x, 0, z);
    parts.push({ geometry: cap, color: 0x4d9bff });
  }
  const bank = new THREE.BufferGeometry();
  bank.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bank.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bank.setIndex(idx);
  bank.computeVertexNormals();
  // Which way that came out depends on the way round: ask the front wall, which has to face the middle.
  if (bank.attributes.normal.getX(0) * pos[0] + bank.attributes.normal.getZ(0) * pos[2] > 0) { bank.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]])); bank.computeVertexNormals(); }
  parts.push({ geometry: bank, keepColor: true });

  // Seats in blocks of colour with a stair between every two blocks.
  const seat = mergeParts([
    { geometry: new THREE.BoxGeometry(1.7, 0.3, 1.5), position: [0, 0.75, 0] },
    { geometry: new THREE.BoxGeometry(1.7, 1.5, 0.28), position: [0, 1.5, 0.75], rotation: [0.14, 0, 0] },
  ]);
  const blocks = 22;
  for (let k = 0; k < blocks; k++) {
    const c = SPECTRUM[k % 8];
    for (let i = 0; i < rows; i++) {
      const r = radius + 0.9 + (i + 0.55) * TREAD, y = FRONT + i * RISE;
      const n = Math.floor((r * (span / blocks) - 4.2) / 2.05);
      for (let s = 0; s < n; s++) {
        const a = a0 + ((k + 0.5) / blocks) * span + ((s - (n - 1) / 2) * 2.05) / r;
        const [x, z] = at(a, r);
        parts.push({ geometry: seat, color: rng() < 0.07 ? TOY.white : c, position: [x, y, z], rotation: [0, a, 0] });
      }
    }
  }
  const body = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.6 }));
  body.castShadow = false;
  g.add(body);

  // Flag poles on the back wall.
  const F = new Kit();
  const top = FRONT + rows * RISE + 2.4;
  for (let k = 0; k <= blocks; k++) {
    const a = a0 + (k / blocks) * span * 0.996 + 0.004, [x, z] = at(a, radius + back + 0.4);
    F.add('metal', rod([x, top - 1, z], [x, top + 11, z], 0.17, 8), TOY.white);
    const c = SPECTRUM[(k + 3) % 8], len = 6.2;
    const flag = gridSurface(10, 4, (u, v, out) => {
      const w = Math.sin(u * 5 + k) * 0.5 * u;
      out.p = [u * len, (v - 0.5) * (3.6 - u * 0.5), w]; out.c = lin(c).map((q) => q * (0.86 + 0.2 * Math.cos(u * 5 + k)));
    }, { facing: [0, 0, 50] });
    const rear = flag.clone(); rear.setIndex(Array.from(flag.index.array).map((_, i, arr) => arr[i - (i % 3) + [0, 2, 1][i % 3]])); rear.computeVertexNormals();
    for (const q of [flag, rear]) F.add('matte', q, null, [x, top + 8.9, z], [0, a + 1.5, 0], { keepColor: true });
  }
  F.into(g, { shadows: false });

  // A ribbon of screen along the front wall.
  const r = radius - 0.12;
  const ribbon = new THREE.CylinderGeometry(r, r, 2.6, 120, 1, true, a0 + 0.004, span - 0.008);
  const P = ribbon.attributes.position, index = ribbon.index.array;
  for (let i = 0; i < index.length; i += 3) { const t = index[i]; index[i] = index[i + 1]; index[i + 1] = t; }
  ribbon.computeVertexNormals();
  const reps = 13, UV = ribbon.attributes.uv;
  for (let i = 0; i < P.count; i++) UV.setX(i, (1 - UV.getX(i)) * reps);
  const words = [['BLIP', '#22b3cc'], ['SPARK', '#e8503f'], ['TURBO', '#74c043'], ['HOPPER', '#f59f22'], ['ECHO', '#8352d9']];
  const tex = tilingTexture(1024, (ctx, w) => {
    ctx.fillStyle = '#101c29'; ctx.fillRect(0, 0, w, w);
    ctx.save(); ctx.scale(1, w / 64);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    words.forEach(([t, c], i) => {
      const x = ((i + 0.5) / words.length) * w;
      ctx.fillStyle = c; ctx.fillRect(x - w / 10 + 6, 4, w / 5 - 12, 5); ctx.fillRect(x - w / 10 + 6, 55, w / 5 - 12, 5);
      ctx.fillStyle = '#ffffff'; ctx.font = `700 36px ${FONT}`; ctx.fillText(t, x, 35);
    });
    ctx.restore();
  });
  const board = new THREE.Mesh(ribbon, standard({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.5 }));
  board.position.y = 2.15;
  g.add(board);
  return quiet(g);
}

// ---------------------------------------------------------------------------------------------
// Overhead: a ring truss on tall masts, with bunting strung between them and lamps that sweep
// ---------------------------------------------------------------------------------------------
export function arenaRig({ radius = 112, masts = 8, height = 58, turn = 22.5 } = {}) {
  const g = group();
  const K = new Kit();
  const tops = [];
  for (let i = 0; i < masts; i++) {
    const a = THREE.MathUtils.degToRad(turn + (i / masts) * 360), x = Math.sin(a) * radius, z = Math.cos(a) * radius;
    const lean = 0.94, tx = x * lean, tz = z * lean;
    tops.push([tx, height, tz, a]);
    K.add('plastic', lathe([[0, 0], [2.6, 0], [2.7, 0.3], [2.4, 1.2], [1.4, 1.7], [0, 1.7]], 26), SPECTRUM[i % 8], [x, 0, z]);
    // A lattice mast: three chords laced together.
    const n = 9, chord = (q, t) => { const w = 1.05 * (1 - t * 0.55), b = (q / 3) * Math.PI * 2 + a; return [x + (tx - x) * t + Math.cos(b) * w, 1 + (height - 1) * t, z + (tz - z) * t + Math.sin(b) * w]; };
    for (let q = 0; q < 3; q++) {
      K.add('metal', rod(chord(q, 0), chord(q, 1), 0.19, 6), TOY.white);
      for (let k = 0; k < n; k++) K.add('metal', tube([chord(q, k / n), chord((q + 1) % 3, (k + 1) / n)], 0.09, { sides: 4, steps: 1, straight: true, round: 0 }), TOY.white);
    }
    K.add('plastic', rbox(5.6, 1.0, 2.0, 0.4, 2), TOY.ink, [tx, height + 0.4, tz], [0, a, 0]);
  }
  // Bunting sags between the masts.
  for (let i = 0; i < masts; i++) {
    const p = tops[i], q = tops[(i + 1) % masts];
    // Nothing is strung across the way in, or it hangs in the middle of the first view.
    const line = [], N = 22;
    for (let k = 0; k <= N; k++) { const t = k / N; line.push([p[0] + (q[0] - p[0]) * t, height - 4 * 11 * t * (1 - t), p[2] + (q[2] - p[2]) * t]); }
    K.add('metal', tube(line, 0.09, { sides: 4, steps: 44, round: 0 }), TOY.white);
    const yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
    for (let k = 1; k < N; k++) {
      const flag = extrudeOutline([[-1.35, 0], [0, -3], [1.35, 0]], 0.06);
      K.add('matte', flag, SPECTRUM[(k + i) % 8], [line[k][0], line[k][1] - 0.05, line[k][2]], [0, yaw, 0]);
    }
  }
  K.into(g, { shadows: false });
  const lamps = [];
  for (const [i, [x, y, z, a]] of tops.entries()) {
    for (const s of [-1, 1]) {
      const L = new THREE.Group();
      const k = new Kit();
      k.add('metal', lathe([[0, -1.1], [0.7, -1.0], [1.0, 0.7], [1.12, 0.9], [0.95, 0.9], [0.8, 0.55], [0, 0.5]], 22).rotateX(Math.PI / 2), TOY.dark);
      k.add('glow', new THREE.SphereGeometry(0.8, 18, 10).scale(1, 1, 0.35), i % 2 ? 0xfff0bd : 0xbff4ff, [0, 0, 0.62]);
      k.into(L, { shadows: false });
      L.position.set(x + Math.cos(a) * s * 1.6, y - 0.9, z - Math.sin(a) * s * 1.6);
      g.add(L);
      lamps.push({ L, base: a + Math.PI, p: i * 1.3 + s });
    }
  }
  let time = 0;
  const aim = () => { for (const { L, base, p } of lamps) L.rotation.set(0.75 + Math.sin(time * 0.5 + p) * 0.16, base + Math.sin(time * 0.7 + p) * 0.5, 0, 'YXZ'); };
  aim();
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += Math.min(dt, 0.1); aim(); } };
  return quiet(g);
}

// ---------------------------------------------------------------------------------------------
// The drone show: a swarm that flies from one picture to the next over the stage
// ---------------------------------------------------------------------------------------------
const evenly = (points, n) => {
  const L = [0];
  for (let i = 1; i < points.length; i++) L.push(L[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const out = [];
  for (let k = 0; k < n; k++) {
    const d = (k / n) * L.at(-1);
    let i = 1; while (L[i] < d) i++;
    const t = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
    out.push([points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t]);
  }
  return out;
};
const PICTURES = {
  heart(n) { const p = []; for (let i = 0; i <= 80; i++) { const t = (i / 80) * Math.PI * 2; p.push([(16 * Math.sin(t) ** 3) / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 15]); } return evenly(p, n); },
  star(n) { const p = []; for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.42 : 1.05; p.push([Math.cos(a) * r, Math.sin(a) * r - 0.05]); } return evenly(p, n); },
  gear(n) { const p = []; for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2, s = Math.sin(a * 8), r = 0.86 + 0.16 * Math.max(-1, Math.min(1, s * 3)); p.push([Math.cos(a) * r, Math.sin(a) * r]); } return evenly(p, n); },
  face(n) {
    const eyes = 8, mouth = 11, rim = n - eyes * 2 - mouth, out = [];
    const box = []; for (const [x, y] of [[-1.1, -0.85], [1.1, -0.85], [1.1, 0.85], [-1.1, 0.85], [-1.1, -0.85]]) box.push([x, y]);
    out.push(...evenly(box, rim));
    for (const s of [-1, 1]) for (let i = 0; i < eyes; i++) { const a = (i / eyes) * Math.PI * 2; out.push([s * 0.48 + Math.cos(a) * 0.2, 0.26 + Math.sin(a) * 0.26]); }
    for (let i = 0; i < mouth; i++) { const a = Math.PI * (1.17 + 0.66 * (i / (mouth - 1))); out.push([Math.cos(a) * 0.62, -0.05 + Math.sin(a) * 0.42]); }
    return out;
  },
};
export function droneShow({ count = 60, size = 15, height = 60 } = {}) {
  const g = group();
  const names = ['face', 'gear', 'heart', 'star'];
  const HUES = { face: [0xe8263c, 0xff7a1a], gear: [0x7a2fe0, 0xc23bff], heart: [0xe3124e, 0xff4f8b], star: [0xffd21f, 0xff9d00] };
  const pics = names.map((k) => PICTURES[k](count));
  // One small drone: a body, two crossed arms and four rotor discs. The light under it is unlit colour.
  const drone = mergeParts([
    { geometry: new THREE.SphereGeometry(0.42, 10, 7).scale(1, 0.55, 1), color: TOY.white },
    { geometry: new THREE.BoxGeometry(2.0, 0.1, 0.14).rotateY(Math.PI / 4), color: TOY.dark },
    { geometry: new THREE.BoxGeometry(2.0, 0.1, 0.14).rotateY(-Math.PI / 4), color: TOY.dark },
    ...[0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return { geometry: new THREE.CylinderGeometry(0.42, 0.42, 0.05, 10), color: 0xb9c6d2, position: [Math.cos(a) * 0.98, 0.13, Math.sin(a) * 0.98] }; }),
  ]);
  const bulb = new THREE.SphereGeometry(0.8, 12, 8);
  const swarm = (src, material, dynamicColor) => {
    const V = src.attributes.position.count, S = src.attributes.position.array, idx = src.index.array;
    const P = new Float32Array(V * count * 3), N = new Float32Array(P.length), C = new Float32Array(P.length), I = [];
    for (let i = 0; i < count; i++) {
      N.set(src.attributes.normal.array, i * V * 3);
      if (src.attributes.color) C.set(src.attributes.color.array, i * V * 3);
      for (const j of idx) I.push(i * V + j);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    q.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    const c = new THREE.BufferAttribute(C, 3); if (dynamicColor) c.setUsage(THREE.DynamicDrawUsage);
    q.setAttribute('color', c);
    q.setIndex(I);
    q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, height, 0), size * 2.4);
    const m = new THREE.Mesh(q, material);
    g.add(m);
    return { V, S, P, C, q };
  };
  const bodies = swarm(drone, standard({ vertexColors: true, roughness: 0.5 }), false);
  const lights = swarm(bulb, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), true);
  const HOLD = 6, FLY = 3.4;
  const paint = names.map((k) => HUES[k].map((h) => new THREE.Color(h)));
  const mixed = new THREE.Color();
  const write = (time) => {
    const T = HOLD + FLY, n = Math.floor(time / T) % names.length, m = (n + 1) % names.length, t = time % T;
    for (let i = 0; i < count; i++) {
      // They leave one after another, and swing out toward the crowd on the way.
      const k = sstep(t, HOLD + (i / count) * 1.1, HOLD + 2.3 + (i / count) * 1.1);
      const a = pics[n][i], b = pics[m][i];
      const arc = Math.sin(k * Math.PI);
      const x = (a[0] + (b[0] - a[0]) * k) * size + arc * Math.sin(i * 2.4) * 3;
      const y = height + (a[1] + (b[1] - a[1]) * k) * size + Math.sin(time * 1.6 + i * 0.9) * 0.22 + arc * Math.cos(i * 1.7) * 3;
      const z = arc * (4 + (i % 5) * 1.6) + Math.sin(time * 1.1 + i) * 0.2;
      for (const [s, dy] of [[bodies, 0.55], [lights, 0]]) {
        for (let v = 0, o = i * s.V * 3; v < s.V * 3; v += 3, o += 3) { s.P[o] = x + s.S[v]; s.P[o + 1] = y + dy + s.S[v + 1]; s.P[o + 2] = z + s.S[v + 2]; }
      }
      mixed.copy(paint[n][i % 2]).lerp(paint[m][i % 2], k);
      if (k > 0 || t < 0.2) for (let v = 0, o = i * lights.V * 3; v < lights.V; v++, o += 3) { lights.C[o] = mixed.r; lights.C[o + 1] = mixed.g; lights.C[o + 2] = mixed.b; }
    }
    bodies.q.attributes.position.needsUpdate = lights.q.attributes.position.needsUpdate = true;
    if (t > HOLD || t < 0.2) lights.q.attributes.color.needsUpdate = true;
  };
  write(0);
  let time = 0;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += Math.min(dt, 0.1); write(time); } };
  return quiet(g);
}

// ---------------------------------------------------------------------------------------------
// The control tower: a glass cab over the arena, with a dish that turns and a beacon
// ---------------------------------------------------------------------------------------------
export function controlTower({ height = 50, accent = TOY.coral } = {}) {
  const g = group();
  const K = new Kit();
  const h = height, cab = h - 13;
  K.add('plastic', lathe([[0, 0], [7.4, 0], [7.6, 0.4], [7.2, 1.6], [5.6, 2.4], [0, 2.4]], 48), TOY.ink);
  // A waisted shaft with bands in the arena's colours.
  const R = (y) => 2.7 + 2.5 * Math.pow(1 - (y - 2) / (cab - 2), 2.4) + 1.5 * Math.pow((y - 2) / (cab - 2), 7);
  const shaft = [[0, 2]];
  for (let i = 0; i <= 26; i++) { const y = 2 + (i / 26) * (cab - 2); shaft.push([R(y), y]); }
  shaft.push([0, cab]);
  K.add('plastic', lathe(shaft, 44), TOY.white);
  for (const [i, c] of [accent, TOY.yellow, TOY.cyan].entries()) {
    const y = 9 + i * 2.6;
    K.add('plastic', lathe([[R(y) - 0.4, y], [R(y) + 0.12, y], [R(y + 1.5) + 0.12, y + 1.5], [R(y + 1.5) - 0.4, y + 1.5], [R(y) - 0.4, y]], 44), c);
  }
  // Slot windows up the stair, and a door.
  for (let i = 0; i < 7; i++) {
    const y = 18 + i * 2.6, a = i * 0.62;
    if (y > cab - 3) break;
    K.add('glow', rbox(0.62, 1.4, 0.3, 0.14, 2), 0xbff1ff, [Math.sin(a) * (R(y) + 0.02), y, Math.cos(a) * (R(y) + 0.02)], [0, a, 0]);
  }
  K.add('plastic', rbox(3.6, 5.6, 1.3, 0.3, 3), accent, [0, 4.6, R(4) - 0.1]);
  K.add('glow', rbox(2.4, 4.4, 0.2, 0.09, 2), 0xbff1ff, [0, 4.5, R(4) + 0.56]);
  // The cab: a tray, raked glass between posts, and a roof with a brim.
  K.add('plastic', lathe([[0, cab - 0.6], [3.6, cab - 0.6], [7.2, cab + 1.4], [7.5, cab + 1.8], [7.5, cab + 2.7], [7.1, cab + 3.0], [0, cab + 3.0]], 48), accent);
  K.add('metal', lathe([[0, cab + 2.9], [6.5, cab + 2.9], [7.7, cab + 7.4], [0, cab + 7.4]], 24), 0x2c5f86);
  const posts = 12;
  for (let i = 0; i < posts; i++) {
    const a = ((i + 0.5) / posts) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    K.add('plastic', rod([s * 6.55, cab + 2.8, c * 6.55], [s * 7.75, cab + 7.5, c * 7.75], 0.2, 8), TOY.white);
    K.add('glow', new THREE.SphereGeometry(0.24, 10, 8), i % 2 ? 0xfff0bd : 0x9beeff, [s * 7.55, cab + 2.25, c * 7.55]);
  }
  K.add('plastic', lathe([[0, cab + 7.3], [8.5, cab + 7.3], [8.75, cab + 7.7], [8.4, cab + 8.2], [5, cab + 9.3], [1.6, cab + 9.8], [0, cab + 9.8]], 48), TOY.white);
  K.add('metal', rod([3.6, cab + 9, 0], [3.6, cab + 13, 0], 0.12), TOY.steel);
  K.into(g);
  const dish = new THREE.Group();
  dish.position.y = cab + 9.8;
  const D = new Kit();
  D.add('metal', lathe([[0, 0], [0.8, 0], [0.8, 0.5], [0.4, 0.8], [0.35, 2.2], [0, 2.2]], 20), TOY.dark);
  // A bowl with thickness, opening along +Z.
  const bowl = [];
  for (let i = 0; i <= 12; i++) { const r = (i / 12) * 2.9; bowl.push([r, r * r * 0.13 - 0.14]); }
  for (let i = 12; i >= 0; i--) { const r = (i / 12) * 2.9; bowl.push([r, r * r * 0.13 + 0.05]); }
  D.add('plastic', turned(bowl, 40), TOY.white, [0, 2.7, 0.1], [-0.25, 0, 0]);
  D.add('metal', rod([0, 2.75, 0.2], [0, 3.35, 2.4], 0.1), TOY.steel);
  D.add('plastic', new THREE.SphereGeometry(0.34, 16, 12), accent, [0, 3.35, 2.4]);
  D.into(dish);
  g.add(dish);
  const lamp = new Kit(), blink = new THREE.Group();
  lamp.add('glow', new THREE.SphereGeometry(0.5, 16, 12), 0xff5548);
  lamp.into(blink);
  blink.position.set(3.6, cab + 13.2, 0);
  g.add(blink);
  let time = 0;
  g.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    time += Math.min(dt, 0.1);
    dish.rotation.y = time * 0.55;
    blink.scale.setScalar(0.75 + 0.45 * Math.max(0, Math.sin(time * 3)));
  } };
  return g;
}
