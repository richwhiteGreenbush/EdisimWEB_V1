import * as THREE from 'three';
import {
  standard,
  mesh,
  cyl,
  group,
  mergeColored,
  mergedMesh,
  relief,
  canvasTexture,
  signPanel,
  seededRandom,
  randomIn,
} from '../PropKit.js';
import { earthTexture } from './Earth.js';
import { smoothed } from './LoftKit.js';
import { reducedMotion } from '../Settings.js';

// The Solar System Walkthrough -- the Sun at one end of a walkway and the eight planets
// laid out along it, each with its own moons.
//
// THE TWO SCALES PROBLEM, which is the whole design of this world. A solar system model
// cannot use one scale for both size and distance. At a scale where Jupiter is big enough
// to walk around, Neptune is forty miles away; at a scale where all eight fit in a 390ft
// world, Earth is a grain of sand. Every science museum in the world solves this the same
// way and so does this: SIZE and DISTANCE get separate scales, and the walkway is marked
// with the real distances so the student can see what has been done to them.
//
// So: planets are sized against each other faithfully (Jupiter really is 11 Earths wide
// here) and spaced by a compressed, roughly logarithmic walk. Every placard states the
// real diameter and the real distance, the same contract Ancient Egypt and Fantastic
// Voyage use.
//
// House rules: feet at scale 1, origin at base centre, fresh materials per call,
// seededRandom never Math.random. See PropKit.js.

// Earth = 1.6ft radius. Everything else is that times its true ratio to Earth.
const E = 1.6;

// ---------------------------------------------------------------------------
// Planet surfaces
// ---------------------------------------------------------------------------

// Smooth noise off a small table of random numbers: a planet map is half a million texels, and
// LoftKit's sine-hashed noise is six times too slow for that. Sampled in 3D, on the ball itself, so
// a map has no seam and nothing pinches at the poles.
function ballNoise(seed) {
  const rng = seededRandom(seed * 7919 + 13);
  const table = new Float32Array(32768);
  for (let i = 0; i < table.length; i++) table[i] = rng();
  const noise = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let u = x - xi, v = y - yi, w = z - zi;
    u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
    const x0 = xi & 31, x1 = (xi + 1) & 31, y0 = (yi & 31) << 5, y1 = ((yi + 1) & 31) << 5, z0 = (zi & 31) << 10, z1 = ((zi + 1) & 31) << 10;
    const a = table[x0 + y0 + z0], b = table[x1 + y0 + z0], c = table[x0 + y1 + z0], d = table[x1 + y1 + z0];
    const e = table[x0 + y0 + z1], f = table[x1 + y0 + z1], g = table[x0 + y1 + z1], h = table[x1 + y1 + z1];
    const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, s = g + (h - g) * u;
    const m = p + (q - p) * v, n = r + (s - r) * v;
    return m + (n - m) * w;
  };
  // -1 to 1, each octave half the size of the last.
  return (x, y, z, octaves = 4) => {
    let sum = 0, amp = 0.5, top = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * (noise(x + i * 7.3, y + i * 3.1, z + i * 11.7) * 2 - 1);
      top += amp; amp *= 0.5; x *= 2.03; y *= 2.03; z *= 2.03;
    }
    return sum / top;
  };
}

const hexRgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const blend = (out, c, t) => { out[0] += (c[0] - out[0]) * t; out[1] += (c[1] - out[1]) * t; out[2] += (c[2] - out[2]) * t; };

// A map painted per texel: `fn(p, latitude, out)` with p on the unit ball and latitude in degrees.
function ballTexture(w, fn) {
  const h = w / 2;
  return canvasTexture(w, h, (ctx) => {
    const image = ctx.createImageData(w, h);
    const data = image.data;
    const out = [0, 0, 0], p = [0, 0, 0];
    for (let y = 0, i = 0; y < h; y++) {
      const theta = ((y + 0.5) / h) * Math.PI, st = Math.sin(theta), lat = 90 - (theta * 180) / Math.PI;
      p[1] = Math.cos(theta);
      for (let x = 0; x < w; x++, i += 4) {
        const phi = ((x + 0.5) / w) * Math.PI * 2; // three's own sphere, so p is where the texel really lands
        p[0] = -Math.cos(phi) * st; p[2] = Math.sin(phi) * st;
        fn(p, lat, out);
        data[i] = out[0]; data[i + 1] = out[1]; data[i + 2] = out[2]; data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  });
}

// Bands by latitude, for the two giants: [edge in degrees, colour], blended across `soft` degrees.
function bandPainter(bands, soft) {
  const list = bands.map(([edge, color]) => [edge, hexRgb(color)]);
  return (lat, out) => {
    const first = list[0][1];
    out[0] = first[0]; out[1] = first[1]; out[2] = first[2];
    for (let i = 1; i < list.length; i++) blend(out, list[i][1], smooth(lat, list[i][0] - soft, list[i][0] + soft));
  };
}

// Craters by direction. Each is a bright rim, a darker floor and, for the freshest few, a splash of rays.
function craterField(rng, count, rMin, rMax) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const y = rng() * 2 - 1, a = rng() * Math.PI * 2, s = Math.sqrt(1 - y * y);
    const r = rMin + (rMax - rMin) * rng() ** 3;
    list.push({ d: [Math.cos(a) * s, y, Math.sin(a) * s], r, cos: Math.cos(r * 2.4), fresh: rng() > 0.9 });
  }
  return (p, out) => {
    let k = 0;
    for (const c of list) {
      const dot = p[0] * c.d[0] + p[1] * c.d[1] + p[2] * c.d[2];
      if (dot < c.cos) continue;
      const t = Math.acos(Math.min(1, dot)) / c.r;
      if (t < 1) k += -0.16 * (1 - smooth(t, 0.62, 1)) + 0.2 * smooth(t, 0.72, 0.96) * (1 - smooth(t, 0.96, 1.06));
      else k += (c.fresh ? 0.22 : 0.07) * (1 - smooth(t, 1, 2.4));
    }
    for (let i = 0; i < 3; i++) out[i] *= 1 + k;
  };
}

const PLANET_PAINTERS = {
  // Granulation: the Sun's surface is a boiling field of convection cells about the size of Texas. The
  // sunspots keep to two belts either side of the equator and never reach the poles.
  sun(seed) {
    const n = ballNoise(seed), rng = seededRandom(seed);
    const spots = Array.from({ length: 7 }, () => {
      const lat = (rng() > 0.5 ? 1 : -1) * (9 + rng() * 20) * (Math.PI / 180), lon = rng() * Math.PI * 2;
      return { d: [Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)], r: 0.04 + rng() * 0.05 };
    });
    const deep = hexRgb(0xd9560f), mid = hexRgb(0xffa226), hot = hexRgb(0xffe08a), dark = hexRgb(0x4a1705);
    return (p, lat, out) => {
      const big = n(p[0] * 2.6, p[1] * 2.6, p[2] * 2.6, 3), cell = Math.abs(n(p[0] * 17, p[1] * 17, p[2] * 17, 3));
      out[0] = mid[0]; out[1] = mid[1]; out[2] = mid[2];
      blend(out, deep, smooth(cell, 0.24, 0) * 0.62 + smooth(-big, 0.05, 0.5) * 0.4);
      blend(out, hot, smooth(cell, 0.2, 0.6) * 0.75 + smooth(big, 0.12, 0.5) * 0.5);
      for (const s of spots) {
        const d = Math.acos(Math.min(1, p[0] * s.d[0] + p[1] * s.d[1] + p[2] * s.d[2])) / s.r + n(p[0] * 26, p[1] * 26, p[2] * 26, 2) * 0.3;
        if (d < 1.5) { blend(out, deep, (1 - smooth(d, 0.95, 1.3)) * 0.85); blend(out, dark, 1 - smooth(d, 0.4, 0.68)); }
      }
    };
  },
  mercury: (seed) => rocky(seed, 0x8f867b, 0x6d655c, 170, 0.02, 0.17),
  moon(seed) { // the maria, the dark basalt seas, are what make the face of the Moon
    const n = ballNoise(seed), base = rocky(seed, 0xa8a49c, 0x8b8780, 170, 0.015, 0.13), sea = hexRgb(0x5d5b5a);
    return (p, lat, out) => { base(p, lat, out); blend(out, sea, smooth(n(p[0] * 1.5 + 3, p[1] * 1.5, p[2] * 1.5, 4), 0.06, 0.24) * 0.75); };
  },
  rock: (seed) => rocky(seed, 0xb0a89a, 0x877d70, 90, 0.03, 0.22),
  ceres: (seed) => rocky(seed, 0x7f7a74, 0x5f5a55, 130, 0.02, 0.2),
  pluto(seed) { // the pale nitrogen plain New Horizons found, between reddish-dark highlands
    const n = ballNoise(seed), tan = hexRgb(0xc9ab86), dark = hexRgb(0x5d3826), ice = hexRgb(0xf4e9d6);
    return (p, lat, out) => {
      const wob = n(p[0] * 3, p[1] * 3, p[2] * 3, 4);
      out[0] = tan[0]; out[1] = tan[1]; out[2] = tan[2];
      blend(out, dark, smooth(wob + (Math.abs(lat + 8) < 24 ? 0.25 : -0.2), 0.1, 0.4) * 0.85);
      // Two lobes and a point: the heart.
      const hx = Math.atan2(-p[0], p[2]), hy = (lat - 12) / 57;
      const lobe = Math.min(Math.hypot(hx + 0.22, hy) / 0.34, Math.hypot(hx - 0.24, hy) / 0.32, Math.abs(hx) * 1.25 + (0.05 - hy) < 0.75 && hy < 0.05 ? 0.9 : 9);
      blend(out, ice, 1 - smooth(lobe + wob * 0.18, 0.86, 1.06));
      blend(out, ice, smooth(lat, 58, 80) * 0.6);
    };
  },
  // Venus shows no surface at all: a cream ball of cloud, and that IS the identifying fact.
  venus(seed) {
    const n = ballNoise(seed), cream = hexRgb(0xeadbae), gold = hexRgb(0xcfae72), pale = hexRgb(0xfbf3da);
    return (p, lat, out) => {
      const bow = lat * 0.05 + Math.abs(lat) * 0.03 * Math.cos(Math.atan2(p[2], p[0]) * 2);
      const s = n(p[0] * 1.3 + bow, p[1] * 6 + bow * 1.4, p[2] * 1.3, 5);
      out[0] = cream[0]; out[1] = cream[1]; out[2] = cream[2];
      blend(out, gold, smooth(-s, 0.02, 0.42) * 0.8);
      blend(out, pale, smooth(s, 0.04, 0.4) * 0.8);
    };
  },
  mars(seed) {
    const n = ballNoise(seed), rust = hexRgb(0xc1673a), pale = hexRgb(0xdc9a68), dark = hexRgb(0x5e3524), ice = hexRgb(0xf6f1ea);
    const craters = craterField(seededRandom(seed), 60, 0.015, 0.07);
    return (p, lat, out) => {
      const s = n(p[0] * 1.7, p[1] * 2.4, p[2] * 1.7, 5), fine = n(p[0] * 9, p[1] * 9, p[2] * 9, 3);
      out[0] = rust[0]; out[1] = rust[1]; out[2] = rust[2];
      blend(out, pale, smooth(s, 0.02, 0.4) * 0.8 + fine * 0.12);
      blend(out, dark, smooth(-s - Math.abs(lat + 14) * 0.007, 0.0, 0.26) * 0.85);
      craters(p, out);
      // Valles Marineris, a canyon a fifth of the way round the planet.
      const lon = Math.atan2(-p[0], p[2]), along = (lon - 0.1) / 0.62;
      if (Math.abs(along) < 1) blend(out, dark, (1 - smooth(Math.abs(lat + 9 + Math.sin(lon * 9) * 1.6 + fine * 3), 0.8, 3.4)) * (1 - along ** 4) * 0.9);
      blend(out, ice, smooth(lat + s * 7, 76, 80)); blend(out, ice, smooth(-lat + s * 7, 79, 83));
    };
  },
  jupiter(seed) {
    const n = ballNoise(seed);
    const bands = bandPainter([[-90, 0x8d8a86], [-54, 0xb9a893], [-43, 0x9c7c62], [-36, 0xe6d7bf], [-29, 0xc89f7a], [-26, 0xeee2cd], [-19, 0xa5643f],
      [-8, 0xf0e4cd], [6, 0xe6cda6], [8, 0x9e5937], [18, 0xe9dcc6], [25, 0xb88a66], [29, 0xe0d1ba], [38, 0xae9079], [46, 0xbcae9d], [60, 0x8b8a88]], 1.3);
    const spot = { lat: -22, lon: -0.62 }, red = hexRgb(0xc4552f), pale = hexRgb(0xf3e6d2), dark = hexRgb(0x7c4427);
    return (p, lat, out) => {
      const lon = Math.atan2(-p[0], p[2]);
      let dx = (lon - spot.lon) * 57.3 * 0.93, dy = lat - spot.lat;
      const r = Math.hypot(dx / 13, dy / 7.2);
      // The belts bow round the spot, and everything near it is wound up by it.
      let l = lat + (r < 2.6 ? Math.sign(dy || 1) * -3.4 * Math.exp(-((r - 0.9) ** 2) * 1.4) : 0);
      const swirl = r < 2.4 ? 2.2 * Math.exp(-r * 1.2) : 0;
      const qx = p[0] + swirl * dy * 0.02, qz = p[2] - swirl * dy * 0.02;
      const drift = n(qx * 5, p[1] * 13, qz * 5, 4), streak = n(qx * 3.2 + drift * 0.5, p[1] * 34, qz * 3.2, 4);
      l += drift * 4.2;
      bands(l, out);
      blend(out, streak > 0 ? pale : dark, Math.min(0.5, Math.abs(streak) * 0.75) * (1 - smooth(Math.abs(lat), 50, 78)));
      if (r < 1.5) {
        blend(out, pale, (1 - smooth(r, 1.06, 1.42)) * 0.75);
        blend(out, red, 1 - smooth(r + drift * 0.1, 0.88, 1.04));
        blend(out, dark, (0.5 + 0.5 * Math.sin(r * 15 + Math.atan2(dy * 1.8, dx))) * 0.26 * (1 - smooth(r, 0.6, 0.95)));
      }
    };
  },
  saturn(seed) {
    const n = ballNoise(seed);
    const bands = bandPainter([[-90, 0xa8966e], [-62, 0xc9b27e], [-44, 0xdfcb99], [-32, 0xcdb27a], [-20, 0xecdcb0], [-6, 0xf4e8c8], [9, 0xe2c98f], [19, 0xd2b67c],
      [31, 0xe7d6a6], [43, 0xc8b07c], [57, 0xb9aa80], [72, 0x98a08c]], 4);
    return (p, lat, out) => {
      bands(lat + n(p[0] * 2, p[1] * 10, p[2] * 2, 3) * 1.6, out);
      const s = n(p[0] * 1.5, p[1] * 40, p[2] * 1.5, 3) * 0.075;
      for (let i = 0; i < 3; i++) out[i] *= 1 + s;
    };
  },
  // Voyager 2 flew past Uranus and photographed almost nothing, which is worth a student knowing.
  uranus(seed) {
    const n = ballNoise(seed), base = hexRgb(0xa6dbe0), pole = hexRgb(0xdcf3f1);
    return (p, lat, out) => {
      out[0] = base[0]; out[1] = base[1]; out[2] = base[2];
      blend(out, pole, smooth(lat, 28, 78) * 0.75);
      const s = 1 + n(p[0] * 0.8, p[1] * 7, p[2] * 0.8, 2) * 0.05;
      for (let i = 0; i < 3; i++) out[i] *= s;
    };
  },
  neptune(seed) {
    const n = ballNoise(seed), base = hexRgb(0x3f74d8), deep = hexRgb(0x23479f), cloud = hexRgb(0xf0f7ff);
    return (p, lat, out) => {
      const s = n(p[0] * 1.2, p[1] * 8, p[2] * 1.2, 4);
      out[0] = base[0]; out[1] = base[1]; out[2] = base[2];
      blend(out, deep, smooth(s, 0, 0.45) * 0.75 + smooth(Math.abs(lat), 45, 85) * 0.35);
      const lon = Math.atan2(-p[0], p[2]) - 0.35;
      const r = Math.hypot(lon * 53 / 16, (lat + 20) / 8);
      blend(out, hexRgb(0x16296b), (1 - smooth(r, 0.7, 1.15)) * 0.85);
      const wisp = n(p[0] * 3.5, p[1] * 36, p[2] * 3.5, 4);
      const belt = Math.exp(-(((lat + 34) / 6) ** 2)) + Math.exp(-(((lat - 27) / 8) ** 2)) * 0.7 + (r > 1 && r < 1.5 && lat < -20 ? 0.9 : 0);
      blend(out, cloud, smooth(wisp * belt, 0.12, 0.42) * 0.9);
    };
  },
};

function rocky(seed, light, dark, craters, rMin, rMax) {
  const n = ballNoise(seed), a = hexRgb(light), b = hexRgb(dark), pits = craterField(seededRandom(seed), craters, rMin, rMax);
  return (p, lat, out) => {
    out[0] = a[0]; out[1] = a[1]; out[2] = a[2];
    blend(out, b, smooth(n(p[0] * 2.4, p[1] * 2.4, p[2] * 2.4, 5), -0.25, 0.35));
    pits(p, out);
  };
}

const RELIEF = new Set(['mercury', 'moon', 'rock', 'ceres', 'mars', 'pluto']);
function planetTexture(kind, seed = 1, w = 512) {
  if (kind === 'earth') return earthTexture(1024, 512);
  return ballTexture(w, (PLANET_PAINTERS[kind] || PLANET_PAINTERS.rock)(seed));
}

// ---------------------------------------------------------------------------
// The Sun
// ---------------------------------------------------------------------------

// Deliberately NOT to the size scale. At Earth = 1.6ft the Sun would be 175ft across and
// would be the entire world; here it is 18ft, and the placard says so outright. That is
// the honest version of the compromise -- a model that quietly shrinks the Sun teaches
// that the Sun is a bit bigger than Jupiter.
//
// Self-lit: `emissive` + `emissiveMap`, and no shadow casting. The theme's directional
// light comes from the Sun's side of the world, but the Sun's own body has to glow, or
// the brightest object in the solar system renders as a dull orange ball.
export function sunModel({ radius = 9, seed = 3 } = {}) {
  const g = group();
  const map = planetTexture('sun', seed, 1024);
  const cy = radius + 1.5;

  const core = mesh(
    new THREE.SphereGeometry(radius, 64, 44),
    standard({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.95, roughness: 1 }),
    0, cy, 0,
  );
  core.castShadow = false;
  core.receiveShadow = false;
  g.add(core);

  // The corona is a gradient on a sprite. A shell round the ball has a hard outer edge, and a hard
  // edge is a brown ring rather than a glow.
  const glow = canvasTexture(256, 256, (ctx, w) => {
    const c = w / 2, grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    for (const [at, color] of [[0, 'rgba(255,214,140,1)'], [0.52, 'rgba(255,190,92,0.95)'], [0.6, 'rgba(255,150,50,0.42)'], [0.74, 'rgba(255,120,30,0.14)'], [1, 'rgba(255,90,10,0)']]) grad.addColorStop(at, color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, w);
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.setScalar(radius * 3.7);
  halo.position.set(0, cy, 0);
  g.add(halo);

  // Prominences: loops of plasma standing off the limb, rooted in the surface at both feet. They ride
  // on the ball, so they come round the edge as it turns.
  const rng = seededRandom(seed + 4);
  const loops = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 9; i++) {
    const lat = (rng() - 0.5) * 1.3, lon = (i / 9) * Math.PI * 2 + rng() * 0.5;
    const out = new THREE.Vector3(Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat));
    const side = new THREE.Vector3().crossVectors(out, up).normalize().applyAxisAngle(out, rng() * 3);
    const span = radius * randomIn(rng, 0.09, 0.2), high = radius * randomIn(rng, 0.13, 0.27);
    for (let k = 0; k < 2; k++) {
      const points = [];
      for (let j = 0; j <= 10; j++) {
        const t = j / 10, a = t * Math.PI;
        points.push(out.clone().multiplyScalar(radius * 0.985 + Math.sin(a) * high * (1 - k * 0.3)).addScaledVector(side, -Math.cos(a) * span * (1 - k * 0.2)));
      }
      loops.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 22, radius * (0.013 - k * 0.004), 7), color: k ? 0xffc46a : 0xff7a2a });
    }
  }
  const prom = mesh(mergeColored(loops), standard({ vertexColors: true, emissive: 0xff7420, emissiveIntensity: 1.1, roughness: 1 }));
  prom.castShadow = false;
  core.add(prom);

  // A real light, so the Sun actually lights the planets standing near it.
  const light = new THREE.PointLight(0xfff0d0, 3.4, 120, 2);
  light.position.set(0, cy, 0);
  light.userData.isLight = true;
  g.add(light);

  // The Sun turns, once in about 25 days at its equator. Here once in about three minutes.
  let time = 0;
  g.userData.tick = {
    update(dt) {
      if (reducedMotion()) return;
      time += Math.min(dt, 0.1);
      core.rotation.y = time * 0.035;
      halo.scale.setScalar(radius * (3.7 + 0.09 * Math.sin(time * 0.9) + 0.05 * Math.sin(time * 2.3)));
    },
  };
  return g;
}

// ---------------------------------------------------------------------------
// Planets
// ---------------------------------------------------------------------------

// One builder for all eight, on a plinth so the body floats at eye level rather than
// sitting on the ground like a boulder. A planet resting on soil is the one thing that
// would make this world read as a garden of spheres.
//
// `tilt` is the real axial tilt, and it is not decoration: Uranus's 98 degrees -- it
// orbits lying on its side -- is one of the most striking facts in the solar system and
// it is invisible unless the models are actually tilted.
export function planetModel({
  kind = 'earth',
  radius = E,
  tilt = 0,
  rings = false,
  seed = 11,
  plinth = true,
  moons = [],
} = {}) {
  const g = group();
  const plinthH = plinth ? 3.2 : 0;

  if (plinth) {
    const profile = [[0, 0], [1.7, 0], [1.7, 0.16], [1.56, 0.3], [1.1, 0.36], [0.72, 0.6], [0.46, 1.1], [0.4, 2.3], [0.5, 2.75], [0.78, 3.02], [0.8, plinthH], [0, plinthH]].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(mesh(new THREE.LatheGeometry(profile, 36), standard({ color: 0x59627a, roughness: 0.5, metalness: 0.35, ...relief('metal', { seed: seed + 1, repeat: 3 }) })));
    g.add(cyl(0.05, 0.05, 1, standard({ color: 0x8f98ab, roughness: 0.4, metalness: 0.4 }), 0, plinthH + 0.4, 0, 8));
  }

  const cy = plinthH + radius + 0.5;
  const big = radius > 5;
  const map = planetTexture(kind, seed, big ? 1024 : 512);
  // The ball and its rings lean together: Saturn's rings lie over its equator.
  const tipped = group();
  tipped.position.set(0, cy, 0);
  tipped.rotation.z = (tilt * Math.PI) / 180;
  g.add(tipped);
  const surface = { map, roughness: kind === 'earth' ? 0.7 : 0.95, metalness: 0 };
  if (RELIEF.has(kind)) Object.assign(surface, { bumpMap: map, bumpScale: 1.6 });
  const ball = mesh(new THREE.SphereGeometry(radius, big ? 72 : 48, big ? 48 : 32), standard(surface));
  // Saturn's shadow does not reach Uranus. On this walk it did, and put out the last three planets.
  ball.castShadow = !big;
  tipped.add(ball);

  // Rings. Saturn's are 170,000 miles across and 30ft thick -- essentially a sheet of paper the width of
  // a planet -- so a flat ring is right and a torus is the wrong solid entirely. The dim C ring, the
  // bright B, the Cassini gap, then the A ring with the Encke gap near its edge, at their real radii.
  if (rings) {
    const inner = 1.24, outer = 2.27;
    const rng = seededRandom(seed + 5);
    const ringMap = canvasTexture(1024, 4, (ctx, w, h) => {
      for (let x = 0; x < w; x++) {
        const r = inner + ((outer - inner) * x) / w;
        let alpha, light;
        if (r < 1.53) { alpha = 0.18 + 0.2 * smooth(r, 1.24, 1.53); light = 0.55; }
        else if (r < 1.95) { alpha = 0.95; light = 0.9; }
        else if (r < 2.03) { alpha = 0.1; light = 0.5; }
        else if (r > 2.205 && r < 2.222) { alpha = 0.05; light = 0.5; }
        else { alpha = 0.8; light = 0.74; }
        const line = 1 + (rng() - 0.5) * 0.2 + Math.sin(r * 90) * 0.07 + Math.sin(r * 41) * 0.06;
        const v = light * line;
        ctx.fillStyle = `rgba(${Math.round(242 * v)},${Math.round(222 * v)},${Math.round(184 * v)},${Math.min(1, alpha * line * smooth(r, 1.24, 1.26) * (1 - smooth(r, 2.255, 2.27)))})`;
        ctx.fillRect(x, 0, 1, h);
      }
    });
    const ring = new THREE.RingGeometry(radius * inner, radius * outer, 128, 1);
    // RingGeometry's default UVs are square-mapped; remap u to the RADIUS so the bands run round it.
    const pos = ring.attributes.position;
    for (let i = 0; i < pos.count; i++) ring.attributes.uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) / radius - inner) / (outer - inner), 0.5);
    const ringMesh = mesh(ring, standard({ map: ringMap, transparent: true, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveMap: ringMap, emissiveIntensity: 0.55 }));
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.castShadow = false;
    tipped.add(ringMesh);
  }

  // Moons on a thin arm, so they read as belonging to this planet rather than floating.
  moons.forEach((m, i) => {
    const a = (i / Math.max(1, moons.length)) * Math.PI * 2 + 0.6;
    const dist = radius * 1.9 + 0.9 + i * 0.5;
    const mx = Math.cos(a) * dist;
    const mz = Math.sin(a) * dist;
    const mmap = planetTexture(m.kind || 'rock', seed + 20 + i, 256);
    g.add(mesh(new THREE.SphereGeometry(m.radius, 26, 18), standard({ map: mmap, bumpMap: mmap, bumpScale: 1, roughness: 0.95 }), mx, cy, mz));
    // The arm: thin, dark, and deliberately not a full orbit ring -- a ring at this scale
    // would be a hoop the size of the exhibit and would hide the planet behind it.
    const arm = cyl(0.035, 0.035, dist, standard({ color: 0x4d5570, roughness: 0.5, metalness: 0.4 }), mx / 2, cy, mz / 2, 6);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = -a;
    g.add(arm);
  });

  return g;
}

// ---------------------------------------------------------------------------
// Walkway and markers
// ---------------------------------------------------------------------------

// The deck the whole system stands on: a long dark platform with a lit edge stripe. It is
// what stops this world reading as planets dropped on a field -- a walkthrough needs a
// path, and the path is what carries the distance markings.
// TWO meshes, and the split is the whole point. In deep space there is no sky to bounce
// light off -- the `solar` theme's hemisphere fill is nearly black on purpose, because
// out here it should be -- so a lit deck material renders as an invisible black slab and
// the student is walking on nothing. The edge stripes and cross ties are therefore
// EMISSIVE and self-lit, exactly like runway edge lighting: they mark the path without
// pretending there is ambient light out here to see it by.
export function orbitWalk({ length = 40, width = 9, seed = 5 } = {}) {
  const deck = [
    { geometry: new THREE.BoxGeometry(width, 0.4, length), color: 0x2b3040, position: [0, 0.2, 0] },
  ];

  const lit = [];
  for (const side of [-1, 1]) {
    lit.push({
      geometry: new THREE.BoxGeometry(0.3, 0.16, length),
      color: 0x7fb4ff,
      position: [side * (width / 2 - 0.25), 0.45, 0],
    });
  }
  // Cross ties every 8ft, which give the deck a sense of distance actually travelled.
  const ties = Math.max(2, Math.round(length / 8));
  for (let i = 0; i <= ties; i++) {
    lit.push({
      geometry: new THREE.BoxGeometry(width - 1.2, 0.08, 0.22),
      color: 0x46618f,
      position: [0, 0.44, -length / 2 + (i * length) / ties],
    });
  }

  const deckMesh = mergedMesh(deck, { roughness: 0.7, metalness: 0.25, ...relief('metal', { seed, repeat: 6 }) });
  const litMesh = mesh(
    mergeColored(lit),
    standard({ vertexColors: true, roughness: 1, emissive: 0x5f8fd0, emissiveIntensity: 1.1 }),
  );
  litMesh.castShadow = false;
  return group(deckMesh, litMesh);
}

// A distance marker: the real distance from the Sun, on a low angled plate. The whole
// point of a scale walk is that these numbers get absurd, and printing them is what makes
// the absurdity land.
export function distanceMarker({ label = '1 AU', sub = '93 million miles', accent = '#7fb4ff' } = {}) {
  const g = group();
  const texture = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#141824';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 84px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(label, w / 2, h * 0.46);
    ctx.fillStyle = '#c8d4e8';
    ctx.font = '36px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(sub, w / 2, h * 0.74);
  });
  const post = standard({ color: 0x2b2f3a, roughness: 0.6, metalness: 0.4 });
  g.add(cyl(0.12, 0.15, 2.6, post, 0, 1.3, 0, 10));
  const panel = signPanel(3.4, 1.7, texture, { emissive: 0xffffff, emissiveIntensity: 0.85 });
  panel.position.set(0, 2.9, 0);
  panel.rotation.x = -0.42;
  g.add(panel);
  return g;
}

// The asteroid belt, between Mars and Jupiter. Deliberately SPARSE and small: the belt in
// every film is a boulder field you have to dodge, and the real one averages about a
// million miles between rocks. A student who leaves thinking it is crowded has learned
// something false, so this is a scatter of small bodies with a lot of space in it.
export function asteroidBelt({ count = 22, spread = 22, seed = 31 } = {}) {
  const rng = seededRandom(seed);
  const n = ballNoise(seed);
  // Four shapes, turned and sized differently each time. Real asteroids are potatoes with bites out of them.
  const shapes = [0, 1, 2, 3].map((k) => {
    const geo = smoothed(new THREE.IcosahedronGeometry(1, 4).deleteAttribute('uv').deleteAttribute('normal'));
    const pos = geo.attributes.position;
    const bites = Array.from({ length: 6 }, () => new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize());
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      let r = 1 + n(v.x * 1.3 + k * 5, v.y * 1.3, v.z * 1.3, 4) * 0.42;
      for (const b of bites) r -= 0.2 * (1 - smooth(Math.acos(Math.min(1, v.dot(b))), 0.12, 0.46));
      pos.setXYZ(i, v.x * r * 1.3, v.y * r * 0.85, v.z * r);
    }
    geo.computeVertexNormals();
    return geo;
  });
  const parts = [];
  for (let i = 0; i < count; i++) {
    const r = randomIn(rng, 0.14, 0.45);
    const shape = shapes[i % 4].clone().scale(r, r, r);
    // Position-mapped, so the grain is the same size on a big rock and a small one.
    const pos = shape.attributes.position, uv = new Float32Array(pos.count * 2);
    for (let j = 0; j < pos.count; j++) { uv[j * 2] = pos.getX(j) + pos.getZ(j) * 0.6; uv[j * 2 + 1] = pos.getY(j) + pos.getZ(j) * 0.4; }
    shape.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    parts.push({
      geometry: shape,
      color: [0xa1978b, 0x857c74, 0xb0a497][i % 3],
      position: [randomIn(rng, -spread, spread), randomIn(rng, 2.5, 7.5), randomIn(rng, -spread * 0.3, spread * 0.3)],
      rotation: [rng() * 3, rng() * 3, rng() * 3],
    });
  }
  return group(mergedMesh(parts, { roughness: 0.95, ...relief('stone', { seed: seed + 2, repeat: 2 }) }));
}

// A comet: a dirty snowball with two tails that always point AWAY from the Sun, whichever way the comet
// is travelling. That is the fact worth building -- almost everyone draws the tail streaming behind it
// like a jet. It faces +Z, toward the Sun, so its tails run back along -Z.
export function comet({ length = 16, seed = 41 } = {}) {
  const g = group();
  const n = ballNoise(seed);
  const head = new THREE.Vector3(0, 9, 0);

  const nucleus = smoothed(new THREE.IcosahedronGeometry(0.62, 5).deleteAttribute('uv').deleteAttribute('normal'));
  {
    const pos = nucleus.attributes.position, color = new Float32Array(pos.count * 3), uv = new Float32Array(pos.count * 2), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const waist = 1 - 0.34 * Math.exp(-((v.x * 2.6) ** 2)); // two lobes, like Churyumov-Gerasimenko
      const r = 0.62 * (waist + n(v.x * 2, v.y * 2, v.z * 2, 4) * 0.3);
      pos.setXYZ(i, v.x * r * 1.5, v.y * r, v.z * r);
      const ice = smooth(n(v.x * 4 + 9, v.y * 4, v.z * 4, 3), 0.12, 0.3);
      const k = 0.1 + ice * 0.7;
      color.set([k, k * 1.02, k * (1 + ice * 0.12)], i * 3);
      uv.set([v.x + v.z * 0.5, v.y + v.z * 0.3], i * 2);
    }
    nucleus.setAttribute('color', new THREE.BufferAttribute(color, 3));
    nucleus.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    nucleus.computeVertexNormals();
  }
  g.add(mesh(nucleus, standard({ vertexColors: true, roughness: 1, ...relief('stone', { seed, repeat: 2 }) }), head.x, head.y, head.z));

  // The coma, and the two tails: light, so all of it adds to the black behind it and none of it has an edge.
  const comaMap = canvasTexture(256, 256, (ctx, w) => {
    const c = w / 2, grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    for (const [at, color] of [[0, 'rgba(235,255,250,0.95)'], [0.1, 'rgba(170,240,235,0.6)'], [0.34, 'rgba(90,200,215,0.2)'], [1, 'rgba(40,120,170,0)']]) grad.addColorStop(at, color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, w);
  });
  const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false };
  const coma = new THREE.Sprite(new THREE.SpriteMaterial({ map: comaMap, ...additive }));
  coma.scale.setScalar(8.5);
  coma.position.copy(head);
  g.add(coma);

  // A straight blue ion tail blown by the solar wind, and a broader, curved, dusty one that lags behind.
  for (const [w0, w1, reach, bend, rgb, alpha] of [[0.5, 1.5, 1.25, 0, '120,190,255', 0.75], [0.9, 4.6, 1, 0.42, '255,226,176', 0.55]]) {
    const map = canvasTexture(256, 128, (ctx, w, h) => {
      const image = ctx.createImageData(w, h);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        const u = x / w, v = Math.abs(y / h - 0.5) * 2;
        const fibre = 0.75 + 0.45 * n(u * 3, (y / h) * 16, bend * 9, 3);
        const k = Math.min(1, u * 12) * (1 - u) ** 1.35 * Math.max(0, 1 - v * v) ** 2 * fibre;
        const c = rgb.split(',').map(Number);
        image.data[i] = c[0]; image.data[i + 1] = c[1]; image.data[i + 2] = c[2]; image.data[i + 3] = 255 * Math.max(0, Math.min(1, k * alpha));
      }
      ctx.putImageData(image, 0, 0);
    });
    // Three crossed ribbons down one curve, so it has body from every side.
    const pos = [], uv = [], index = [];
    const steps = 14;
    for (let r = 0; r < 3; r++) {
      const a = (r / 3) * Math.PI, ox = Math.cos(a), oy = Math.sin(a), base = pos.length / 3;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, half = w0 + (w1 - w0) * t;
        const cx = bend * length * t * t, cyy = head.y + t * length * 0.36, cz = -t * length * reach;
        for (const s of [-1, 1]) { pos.push(cx + ox * half * s, cyy + oy * half * s, cz); uv.push(t, s * 0.5 + 0.5); }
        if (i) { const p = base + (i - 1) * 2, q = base + i * 2; index.push(p, p + 1, q, q, p + 1, q + 1); }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const tail = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, ...additive }));
    g.add(tail);
  }
  return g;
}
