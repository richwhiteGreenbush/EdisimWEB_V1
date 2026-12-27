import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { reducedMotion } from '../../Settings.js';
import { groundAt, groundColor, polarSheet, drapedStrip } from './Ground.js';
import { crewRoverModel } from './MarsTown.js';
import { driveCircuit } from './LunarRover.js';
import { mesh, standard, canvasTexture, seededRandom, smoothNoise3, regolithMaps, lin, sstep, clamp01, TAU } from './SpaceKit.js';

// The land beyond the town, and what moves across it.

const RUST = lin(0xa4623c), DARK = lin(0x7a4128), PALE = lin(0xd6a47a), CREAM = lin(0xe3bd94);
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);

/**
 * The whole horizon in one sheet: layered mesas and buttes, one great shield volcano and a canyon mouth.
 * It rises straight out of the terrain, in the terrain's own colour, so there is no edge to see.
 */
export function marsHorizon({ inner = 176, outer = 420, height = 46, seed = 4, volcano = -0.5, canyon = 0.62, ground = 'mars' } = {}) {
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const at = (a, t) => {
    const s = Math.sin(a), c = Math.cos(a), r = inner + (outer - inner) * t ** 1.2, x = s * r, z = c * r;
    // Mesas: a noise field cut off flat on top, then stepped into ledges.
    const n = smoothNoise3(x * 0.017 + seed, 1.3, z * 0.017) * 0.72 + smoothNoise3(x * 0.047, seed, z * 0.047) * 0.28;
    const dv = wrap(a - Math.PI + volcano), dc = wrap(a - Math.PI + canyon);
    const quiet = 1 - 0.97 * Math.exp(-((dv / 0.55) ** 4)), gap = 1 - Math.exp(-((dc / 0.13) ** 2));
    const mesa = sstep(n, 0.44, 0.6) * quiet * (0.3 + 0.7 * gap) * (0.78 - 0.3 * c) * sstep(t, 0.06, 0.22);
    const step = mesa * 5, ledge = (Math.floor(step) + sstep(step % 1, 0.25, 0.95)) / 5;
    // The volcano: very wide, very gentle, a scarp at its foot and a caldera cut in the top.
    const vx = Math.sin(Math.PI - volcano) * 372, vz = Math.cos(Math.PI - volcano) * 372, d = Math.hypot(x - vx, z - vz) / 158;
    const cone = d < 1 ? 62 * (1 - (0.12 + 0.88 * d) ** 1.35) + 7 * sstep(1 - d, 0, 0.05) : 0, summit = d < 0.2 ? -8 * (1 - sstep(d, 0.12, 0.2)) : 0;
    const base = r < 199 ? groundAt(ground, x, z) : 0, near = 1 - sstep(t, 0.03, 0.16);
    const roll = (smoothNoise3(x * 0.03, 4, z * 0.03 + seed) - 0.5) * 9 * (1 - near);
    const y = base * near - 1.8 * (1 - sstep(t, 0, 0.05)) + roll + height * ledge * (0.72 + 0.5 * smoothNoise3(s * 4 + seed, 2, c * 4)) + (cone + summit) * sstep(t, 0.04, 0.3);
    // Rock beds show in the cliffs: bands by height, broken up so no ring goes all the way round.
    const wob = smoothNoise3(x * 0.03, y * 0.05, z * 0.03) * 3.2, bed = Math.sin((y + wob * 2.6) * 0.95) * 0.5 + 0.5, cliff = clamp01(mesa * (1 - mesa) * 3.2);
    let col = mix(RUST, PALE, 0.2 + 0.45 * smoothNoise3(x * 0.021, 7, z * 0.021));
    col = mix(col, mix(DARK, CREAM, bed), cliff * 0.75);
    if (cone > 0) { const gully = smoothNoise3(Math.atan2(x - vx, z - vz) * 9, d * 3, 2); col = mix(col, mix(DARK, PALE, 0.12 + gully * 0.62), clamp01(cone / 14) * 0.85); }
    return { r, y, color: mix(col, groundColor(ground, base), 1 - sstep(t, 0.02, 0.2)) };
  };
  const m = mesh(polarSheet({ rings: 54, spokes: 300, at, tile: 30 }), standard({ vertexColors: true, ...regolithMaps(), bumpScale: 1.2 }));
  m.castShadow = false; m.raycast = () => {};
  const root = new THREE.Group(); root.add(m); return root;
}

// A lone shield mountain or an old rounded hill, for the edge of a world. Its base sinks 8ft into the ground.
export function distantMountain({ height = 44, baseRadius = 130, caldera = true, color = 0xa05e38 } = {}) {
  const base = lin(color), H = height, seed = (baseRadius * 7 + H) % 31, top = caldera ? 0.91 : 1;
  const prof = [[0, H * top], [0.07, H * top], [0.11, H], [0.26, H * 0.79], [0.45, H * 0.55], [0.68, H * 0.28], [0.88, H * 0.09], [1, 0], [1.1, -8]];
  const heightAt = (k) => { for (let i = 1; i < prof.length; i++) if (k <= prof[i][0]) { const [a, b] = [prof[i - 1], prof[i]], u = (k - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * u * (0.7 + 0.3 * u); } return -8; };
  const at = (a, t) => {
    const s = Math.sin(a), c = Math.cos(a), k = t * 1.1, r = k * baseRadius, x = s * r, z = c * r;
    const g = smoothNoise3(s * 7 + seed, k * 1.6, c * 7) - 0.5, f = smoothNoise3(s * 19, k * 5 + seed, c * 19) - 0.5, on = sstep(k, 0.1, 0.35) * (1 - sstep(k, 0.92, 1.02));
    const y = heightAt(k) + (g * 0.34 + f * 0.12) * H * on * 0.62;
    const shade = 0.98 + g * 0.8 + f * 0.6 + 0.12 * (y / H), warm = smoothNoise3(x * 0.03, 2, z * 0.03) - 0.5;
    return { r, y, color: [base[0] * shade * (1 + warm * 0.16), base[1] * shade, base[2] * shade * (1 - warm * 0.16)] };
  };
  const m = mesh(polarSheet({ rings: 26, spokes: 110, at, tile: 26 }), standard({ vertexColors: true, ...regolithMaps(), bumpScale: 1 }));
  m.castShadow = m.receiveShadow = false;
  const root = new THREE.Group(); root.add(m); return root;
}

/**
 * A dust devil: three soft sleeves leaning and turning at their own rates over a skirt of dust. `wander` sends the
 * column drifting round its own spot, that many feet out; it moves on a rig inside, so its place is never lost.
 */
export function dustDevil({ height = 40, radius = 6, seed = 3, color = 0xd6a074, tint = '214,150,104', wander = 0 } = {}) {
  const rng = seededRandom(seed), H = height, root = new THREE.Group(), rig = new THREE.Group();
  const texture = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 210; i++) {
      const x = rng() * w, y = rng() * h, l = 90 + rng() * 260, t = 26 + rng() * 70, k = 0.05 + rng() * 0.13;
      for (const o of [-w, 0, w]) { ctx.save(); ctx.translate(x + o, y); ctx.rotate(1.12); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,255,255,${k.toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.scale(l / 2, t / 2); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore(); }
    }
    ctx.globalCompositeOperation = 'destination-in'; const f = ctx.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(0.3, 'rgba(0,0,0,0.75)'); f.addColorStop(0.92, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0.2)'); ctx.fillStyle = f; ctx.fillRect(0, 0, w, h);
  });
  texture.wrapS = THREE.RepeatWrapping;
  // One mesh: sleeves inside one another, all following the same lean, and the skirt.
  const pos = [], uv = [], idx = [], S = 32, N = 18;
  const lean = (y) => [Math.sin(y * 2.4 + seed) * radius * 0.42 * y, Math.sin(y * 1.8 + seed * 2) * radius * 0.42 * y];
  const sleeve = (rad, y0, y1, uo) => { const b = pos.length / 3; for (let i = 0; i <= N; i++) { const t = i / N, y = y0 + (y1 - y0) * t, [lx, lz] = lean(y); for (let j = 0; j <= S; j++) { const a = (j / S) * TAU, r = rad(t) * (1 + 0.07 * Math.sin(a * 3 + t * 9)); pos.push(lx + Math.cos(a) * r, y * H, lz + Math.sin(a) * r); uv.push((j / S) * 2 + uo, t); } } for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = b + i * (S + 1) + j; idx.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); } };
  sleeve((t) => radius * (0.26 + 0.95 * t ** 1.5), 0, 1, 0); sleeve((t) => radius * (0.16 + 0.55 * t ** 1.3), 0, 0.92, 0.37);
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  // The two colours a record can give are taken together, but not multiplied outright: that is red on red.
  const hue = new THREE.Color(color).multiply(new THREE.Color(`rgb(${tint})`)).lerp(new THREE.Color(color), 0.6).lerp(new THREE.Color(0xffffff), 0.12);
  const dust = (o) => standard({ map: texture, color: hue, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, roughness: 1, emissive: hue, emissiveMap: texture, emissiveIntensity: 0.3 });
  const column = mesh(g, dust(0.8)), skirt = mesh(new THREE.CylinderGeometry(radius * 1.25, radius * 0.5, radius * 0.7, 28, 4, true), dust(0.55), 0, radius * 0.34, 0);
  for (const m of [column, skirt]) { m.castShadow = m.receiveShadow = false; rig.add(m); }
  root.add(rig);
  let t = seed * 5;
  const pose = () => { if (!wander) return; const a = t * 0.07; rig.position.set(Math.sin(a) * wander + Math.sin(a * 2.7) * wander * 0.3, 0, Math.cos(a * 0.8) * wander * 0.8 + Math.sin(a * 3.1) * wander * 0.2); };
  pose();
  root.userData.tick = { update(dt) { if (reducedMotion()) return; t += dt; texture.offset.x = (t * 0.55) % 1; skirt.rotation.y = -t * 1.6; pose(); } };
  return root;
}

// Phobos: a cratered lump, not a ball, with the great crater Stickney on one end.
export function phobosInSky({ radius = 9 } = {}) {
  let g = new THREE.IcosahedronGeometry(1, 28); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position, d = new THREE.Vector3(), col = new Float32Array(p.count * 3), rng = seededRandom(5);
  const pits = [[0.82, 0.24, 0.52, 0.5, 0.2]]; for (let i = 0; i < 34; i++) { const a = rng() * TAU, y = rng() * 2 - 1, q = Math.sqrt(1 - y * y); pits.push([Math.cos(a) * q, y, Math.sin(a) * q, 0.09 + rng() ** 2 * 0.24, 0.035 + rng() * 0.03]); }
  const c = lin(0xa89e92);
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize(); let r = 1 + (smoothNoise3(d.x * 2 + 5, d.y * 2, d.z * 2) - 0.5) * 0.24 + (smoothNoise3(d.x * 7, d.y * 7 + 3, d.z * 7) - 0.5) * 0.045, k = 1;
    for (const [x, y, z, w, h] of pits) { const l = Math.hypot(x, y, z), a = Math.acos(clamp01((d.x * x + d.y * y + d.z * z) / l)) / w; if (a < 1.3) { r -= h * (1 - sstep(a, 0, 1)) - h * 0.3 * Math.exp(-(((a - 1) / 0.16) ** 2)); k *= 1 - 0.3 * (1 - sstep(a, 0.2, 0.95)) + 0.16 * Math.exp(-(((a - 1) / 0.13) ** 2)); } }
    r *= radius; p.setXYZ(i, d.x * r * 1.16, d.y * r * 0.86, d.z * r * 0.95); for (let q = 0; q < 3; q++) col[i * 3 + q] = c[q] * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = mesh(g, standard({ vertexColors: true, roughness: 1, fog: false, emissive: 0x7d746a, emissiveIntensity: 0.35 })); m.castShadow = m.receiveShadow = false; m.rotation.set(0.3, -0.7, 0.15);
  const root = new THREE.Group(); root.add(m); return root;
}

const trackMap = () => canvasTexture(128, 256, (ctx, w, h) => { ctx.clearRect(0, 0, w, h); const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(92,48,28,0)'); g.addColorStop(0.16, 'rgba(92,48,28,0.55)'); g.addColorStop(0.84, 'rgba(92,48,28,0.55)'); g.addColorStop(1, 'rgba(92,48,28,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = 'rgba(224,164,118,0.55)'; ctx.lineWidth = 7; for (let y = -32; y < h + 32; y += 32) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(w / 2, y + 16); ctx.lineTo(w - 20, y); ctx.stroke(); } });
const wrapped = (t) => { t.wrapT = THREE.RepeatWrapping; return t; };

/** The crewed rover going round between the buildings. `ground`, `x`, `z`: which theme's hills, and where on them. */
export function crewRoverCircuit({ radius = 18, speed = 4.4, ground = null, x = 0, z = 0, number = '1' } = {}) {
  const base = ground ? groundAt(ground, x, z) : 0, height = ground ? (a, b) => groundAt(ground, x + a, z + b) - base : () => 0;
  return driveCircuit(crewRoverModel({ number }), { radius, speed, wheelRadius: 1.55, halfTrack: 4.25, wheelBase: 4.8, height, trackWidth: 1.5, trackMap: wrapped(trackMap()) });
}
