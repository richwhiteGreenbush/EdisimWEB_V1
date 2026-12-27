import * as THREE from 'three';
import {
  standard, mesh, group, mergeColored, mergedMesh, relief, canvasTexture, signPanel, taperedTube, seededRandom, randomIn, roughenSphere,
} from '../PropKit.js';
import { smoothed, smoothNoise3 } from './LoftKit.js';
import { reducedMotion } from '../Settings.js';

// The Water Cycle -- evaporation, condensation, precipitation, collection and
// transpiration, built at a size a student walks through rather than reads off a poster.
//
// The design problem specific to this world: a water cycle diagram is a LOOP, and a loop
// is the one thing a 3D landscape does not naturally show. Stand in a real valley and you
// see an ocean, a cloud and a river -- you do not see that they are the same water going
// round. So the arrows are not decoration here, they are the exhibit: five big labelled
// curved arrows, laid out as an actual circuit the student can walk, are what turn a
// landscape into a cycle. Everything else exists to give the arrows something to connect.
//
// House rules: feet at scale 1, origin at base centre, fresh materials per call,
// seededRandom never Math.random. See PropKit.js.

const WATER = 0x2f6ea8;
const WATER_LIGHT = 0x5296c9;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// A grid of points as one smooth, vertex-coloured surface: `at(u, v)` gives [x, y, z, colour].
function sheet(nu, nv, at, params) {
  const pos = [], col = [], uv = [], index = [], c = new THREE.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [x, y, z, color] = at(i / nu, j / nv);
    pos.push(x, y, z); uv.push(x * 0.1, z * 0.1 + y * 0.05);
    if (color?.isColor) c.copy(color); else c.set(color);
    col.push(c.r, c.g, c.b);
    if (i && j) { const a = (j - 1) * (nu + 1) + i - 1, b = a + nu + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // Faced up by measurement: which way round the grid was walked is not worth remembering.
  const n = g.attributes.normal;
  let up = 0;
  for (let i = 0; i < n.count; i++) up += n.getY(i);
  if (up < 0) { for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; g.setIndex(index); g.computeVertexNormals(); }
  return new THREE.Mesh(g, standard({ vertexColors: true, ...params }));
}

// Cloud: overlapping smooth puffs as one indexed mesh, every one of them billowed by noise.
// `list` is [{ x, y, z, r }]; `tint(x, y, z, n)` colours a point and `floor(n)` cuts the bottoms off.
export function billows(list, rng, { flatten = 0.9, detail = 8, floor = null, tint }) {
  const position = [], normal = [], color = [], index = [], v = new THREE.Vector3();
  for (const { x, y, z, r } of list) {
    const ox = rng() * 40, oy = rng() * 40;
    const puff = smoothed(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal'));
    const pos = puff.attributes.position, start = position.length / 3;
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).normalize();
      const n1 = smoothNoise3(v.x * 1.7 + ox, v.y * 1.7 + oy, v.z * 1.7), n2 = smoothNoise3(v.x * 3.6 + oy, v.y * 3.6, v.z * 3.6 + ox);
      const rr = r * (0.8 + n1 * 0.3 + n2 * 0.12), low = floor ? floor(n2) : -Infinity;
      const px = x + v.x * rr, py = Math.max(low, y + v.y * rr * flatten), pz = z + v.z * rr;
      pos.setXYZ(k, px, py, pz);
      position.push(px, py, pz);
      const c = tint(px, py, pz, n1 + n2);
      color.push(c.r, c.g, c.b);
    }
    puff.computeVertexNormals();
    for (const n of puff.attributes.normal.array) normal.push(n);
    for (const i of puff.index.array) index.push(i + start);
    puff.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  return g;
}

// Small beads that travel along a path, as one mesh: what makes the water in this world go somewhere.
// `at(t, i, out)` writes where bead i is at t, 0 to 1 along its way.
function travellers(count, geometry, color, rate, at, params = {}) {
  const base = geometry.index ? geometry.toNonIndexed() : geometry;
  const src = base.attributes.position.array, normal = base.attributes.normal.array, n = src.length;
  const pos = new Float32Array(n * count), nor = new Float32Array(n * count);
  for (let i = 0; i < count; i++) nor.set(normal, i * n);
  const g = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', attr);
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const m = new THREE.Mesh(g, standard({ color, roughness: 0.25, ...params }));
  m.castShadow = false;
  m.frustumCulled = false;
  const out = { x: 0, y: 0, z: 0, s: 1 };
  let time = 0;
  const place = () => {
    for (let i = 0; i < count; i++) {
      at((time * rate + i / count) % 1, i, out);
      for (let k = 0, o = i * n; k < n; k += 3) { pos[o + k] = src[k] * out.s + out.x; pos[o + k + 1] = src[k + 1] * out.s + out.y; pos[o + k + 2] = src[k + 2] * out.s + out.z; }
    }
    attr.needsUpdate = true;
  };
  place();
  return { mesh: m, update(dt) { if (!reducedMotion()) { time += Math.min(dt, 0.1); place(); } } };
}

// ---------------------------------------------------------------------------
// The five stages
// ---------------------------------------------------------------------------

// A cumulus cloud big enough to stand under. Built as a merged cluster of roughened
// spheres with a FLAT BASE -- that flat bottom is the whole identity of a cumulus and the
// thing a ball-of-cotton-wool cloud always gets wrong: they form where rising air hits the
// condensation level, so every cloud in a field has its base at exactly the same height.
export function cumulusCloud({ size = 18, seed = 7, dark = false, height = 9 } = {}) {
  const rng = seededRandom(seed);
  const top = new THREE.Color(dark ? 0xaab0bb : 0xffffff);
  const mid = new THREE.Color(dark ? 0x8b93a1 : 0xeaf0f7);
  const base = new THREE.Color(dark ? 0x606978 : 0xb9c6d6);
  const floor = height * 0.1; // where the rising air reaches the condensation level

  const list = [];
  const puffs = 24;
  for (let i = 0; i < puffs; i++) {
    const t = i / (puffs - 1);
    // Wide and low first, then heaped toward the middle: a cumulus is a cauliflower.
    const r = size * randomIn(rng, 0.17, 0.26) * (1 - t * 0.2);
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (1 - t * 0.72);
    list.push({ r, x: Math.cos(a) * d * size * 0.46, z: Math.sin(a) * d * size * 0.3, y: floor + r * 0.35 + t * height * 0.72 });
  }
  // The flat bottom is cut into every puff at one height rather than laid on underneath.
  const c = new THREE.Color();
  const cloud = billows(list, rng, {
    flatten: 0.9, floor: (n) => floor + n * height * 0.03,
    tint: (x, y, z, n) => { const h = (y - floor) / (height * 1.05); return c.copy(base).lerp(mid, ease(h, 0.02, 0.24)).lerp(top, ease(h + n * 0.12, 0.26, 0.62)); },
  });

  // Light passes through a cloud and comes out of the bottom of it. Lit only from outside, the underside,
  // which is all a student on the ground ever sees, rendered as black rock.
  const m = mesh(cloud, standard({ vertexColors: true, roughness: 1, emissive: dark ? 0x4a5262 : 0x9fb0c4, emissiveIntensity: dark ? 0.8 : 0.95 }));
  // A cloud that casts a shadow puts the valley under it in permanent night, and a cloud
  // that receives one has a hard dark line across it. Neither is what cloud does.
  m.castShadow = false;
  m.receiveShadow = false;
  return group(m);
}

// Rain falling out of a cloud base. Vertical streaks, not droplets: at any shutter speed
// a human eye uses, rain IS streaks, and a field of little spheres reads as hail.
//
// One mesh, additive, unfogged. `fog: false` for the reason the sea's light shafts need
// it: three.js fogs a fragment BEFORE blending, so a fully-fogged additive fragment adds
// the fog colour onto a background that is already the fog colour, and the far end of the
// curtain becomes a bright wall.
export function rainCurtain({ radius = 7, height = 14, count = 150, seed = 13 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * radius;
    const len = randomIn(rng, 1.2, 3);
    parts.push({
      geometry: new THREE.BoxGeometry(0.075, len, 0.075),
      color: 0x8fc4e8,
      position: [Math.cos(a) * r, randomIn(rng, 0.4, height), Math.sin(a) * r],
    });
  }
  const m = mesh(
    mergeColored(parts),
    standard({
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      emissive: 0x6fb0dc,
      emissiveIntensity: 0.6,
      roughness: 1,
      depthWrite: false,
    }),
  );
  m.material.fog = false;
  m.castShadow = false;
  m.receiveShadow = false;
  return group(m);
}

// Water vapour rising -- evaporation off the sea, or transpiration off a canopy. Soft
// wisps that GET WIDER AND FAINTER as they rise, because that is what a plume does; a
// column of even width reads as a pipe.
export function vapourColumn({ height = 16, radius = 3, seed = 17, tint = 0xdff0fa } = {}) {
  const rng = seededRandom(seed);
  const map = canvasTexture(128, 128, (ctx, w) => {
    for (let i = 0; i < 14; i++) {
      const a = rng() * 6.28, d = rng() * w * 0.2, r = w * randomIn(rng, 0.14, 0.27);
      const x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.26)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, w);
    }
  });
  // Two layers of wisps, each rising through the other as it fades, so there is never a moment when
  // the column starts again. Two draws a column instead of one for every wisp.
  const g = group();
  const layers = [0, 1].map((k) => {
    const wisps = [];
    for (let i = 0; i < 4; i++) {
      const t = (i + k * 0.5) / 4;
      const size = radius * (0.9 + t * 1.7);
      for (let q = 0; q < 2; q++) {
        const quad = new THREE.PlaneGeometry(size, size);
        quad.rotateZ(rng() * 6.28);
        quad.rotateY(q * Math.PI / 2 + i * 0.7 + k);
        quad.translate(Math.cos(i * 2.1 + k) * radius * t * 0.5, 1 + t * height * 0.8, Math.sin(i * 1.7 + k) * radius * t * 0.5);
        wisps.push({ geometry: quad, color: tint });
      }
    }
    const layer = mesh(mergeColored(wisps), new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    layer.castShadow = false;
    layer.receiveShadow = false;
    g.add(layer);
    return layer;
  });
  let time = 0;
  const place = () => layers.forEach((layer, k) => {
    const t = (time * 0.12 + k * 0.5) % 1;
    layer.position.y = t * height * 0.24;
    layer.rotation.y = k + time * 0.05;
    layer.material.opacity = 0.85 * Math.sin(t * Math.PI);
  });
  place();
  g.userData.tick = { update(dt) { if (!reducedMotion()) { time += Math.min(dt, 0.1); place(); } } };
  return g;
}

// A body of open water with a wave-textured surface and a shelving bed under it, so the
// edge reads as a shore rather than as a plate of blue laid on grass.
export function waterBody({ width = 46, depth = 34, seed = 23, shore = true, round = false } = {}) {
  const g = group();
  const rng = seededRandom(seed);

  const waves = canvasTexture(384, 384, (ctx, w, h) => {
    const image = ctx.createImageData(w, h);
    // Every frequency an integer multiple of 2pi/size, or the tile seams show as a line.
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const u = (x / w) * Math.PI * 2, v = (y / h) * Math.PI * 2;
      const drift = Math.sin(u + Math.sin(v * 2) * 1.3) + Math.sin(v - Math.sin(u * 2) * 1.1);
      const chop = Math.sin(v * 7 + Math.sin(u * 3) * 1.4) * 0.5 + Math.sin(v * 13 - u * 4 + Math.sin(u * 5) * 0.8) * 0.3 + Math.sin(u * 17 + v * 11) * 0.2;
      const crest = Math.max(0, chop - 0.45) * 0.9;
      const l = 0.42 + drift * 0.07 + chop * 0.11 + crest * 0.5;
      image.data[i] = 34 + l * 130; image.data[i + 1] = 92 + l * 135; image.data[i + 2] = 146 + l * 104; image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  });
  waves.wrapS = waves.wrapT = THREE.RepeatWrapping;

  if (round) {
    // A bay with a beach round it: one outline, drawn as the water's edge and as the sand it laps on.
    const rim = (a, k) => {
      const e = 1 / Math.pow(Math.abs(Math.cos(a)) ** 2.6 + Math.abs(Math.sin(a)) ** 2.6, 1 / 2.6);
      const w = 1 + (Math.sin(a * 3 + seed) * 0.05 + Math.sin(a * 5 + seed * 2) * 0.03);
      return [Math.cos(a) * e * w * k * width / 2, Math.sin(a) * e * w * k * depth / 2];
    };
    const sand = [new THREE.Color(0x8b7a56), new THREE.Color(0xd9c696), new THREE.Color(0xc9b37f)], c = new THREE.Color();
    const beach = sheet(96, 10, (u, v) => {
      const a = u * Math.PI * 2, k = 0.8 + v * 0.34;
      const [x, z] = rim(a, k);
      const n = smoothNoise3(x * 0.3 + 9, 0, z * 0.3);
      const y = v < 0.72 ? -0.7 + (v / 0.72) * 1.35 + n * 0.2 : 0.65 + n * 0.2 - ((v - 0.72) / 0.28) * 1.15;
      return [x, y, z, c.copy(sand[0]).lerp(sand[1], ease(v, 0.36, 0.58)).lerp(sand[2], n * 0.5)];
    }, { roughness: 1, ...relief('soil', { seed: seed + 3, repeat: 1 }) });
    beach.receiveShadow = true;
    g.add(beach);
    waves.repeat.set(0.42, 0.42); // `sheet` lays its UVs in tenths of a foot, so a tile is 24ft
    const shallow = new THREE.Color(0xbfeee2), deep = new THREE.Color(0xffffff);
    const sea = sheet(96, 14, (u, v) => {
      const [x, z] = rim(u * Math.PI * 2, v * 0.95);
      return [x, 0.18, z, c.copy(deep).lerp(shallow, ease(v, 0.72, 1))];
    }, { map: waves, bumpMap: waves, bumpScale: 0.8, roughness: 0.2, metalness: 0.05 });
    sea.receiveShadow = true;
    g.add(sea);
    return g;
  }
  waves.repeat.set(Math.max(1, Math.round(width / 26)), Math.max(1, Math.round(depth / 26)));

  // Bed first, then the surface just above it: a single plane at ground level z-fights
  // with the terrain, which shows as a shimmering rash across the whole pond.
  if (shore) {
    // The bed has to stay UNDER the water it is the bed of. The first pass spread lumps of
    // radius up to 0.3*width across +/-0.4*width, so the outermost reached 0.7 of the
    // half-width -- well past the surface plane's edge -- and the pond was ringed with
    // patches of bare brown ground that read as dug earth, not as a shore.
    //
    // Radius plus offset is now capped at 0.34 of the half-width, and the whole bed sits
    // lower, so every part of it is genuinely submerged.
    const bedParts = [];
    for (let i = 0; i < 9; i++) {
      const r = randomIn(rng, width * 0.1, width * 0.17);
      const geo = roughenSphere(new THREE.IcosahedronGeometry(r, 2), { amount: 0.2, flatten: 0.12, phase: i * 1.6 });
      bedParts.push({
        geometry: geo,
        color: i % 2 ? 0x6b5f45 : 0x7d7055,
        position: [randomIn(rng, -width * 0.24, width * 0.24), -1.1, randomIn(rng, -depth * 0.24, depth * 0.24)],
      });
    }
    g.add(mergedMesh(bedParts, { roughness: 1, ...relief('soil', { seed: seed + 3, repeat: 5 }) }));
  }

  const surface = mesh(
    new THREE.PlaneGeometry(width, depth, 1, 1),
    standard({ map: waves, bumpMap: waves, bumpScale: 0.5, roughness: 0.24, metalness: 0.1, transparent: true, opacity: 0.9 }),
    0, 0.55, 0,
  );
  surface.rotation.x = -Math.PI / 2;
  surface.castShadow = false;
  g.add(surface);
  return g;
}

// A mountain with a snow cap and an exposed rock face. This is the collection stage: snow
// is water in storage, and the snowline is the visible proof that height means cold.
export function mountainPeak({ height = 46, radius = 34, seed = 29, snowline = 0.55 } = {}) {
  const rock = new THREE.Color(0x6c675e), dark = new THREE.Color(0x4a4742), scree = new THREE.Color(0x8d8676), grass = new THREE.Color(0x5b7440), snow = new THREE.Color(0xf6f9fd), c = new THREE.Color();
  const ox = seed * 1.7;
  // Height of the mountain over a point on the plan: a cone with ridges running down it, cut by gullies.
  const heightAt = (x, z) => {
    const d = Math.hypot(x, z) / radius, a = Math.atan2(z, x);
    if (d >= 1.08) return -0.6;
    const wander = smoothNoise3(x * 0.05 + ox, 2, z * 0.05) - 0.5;
    const ridge = Math.abs(Math.sin(a * 2.5 + seed + wander * 2.2 + d * 0.9)); // sharp ridges, broad gullies
    const spur = Math.abs(Math.sin(a * 6 + seed * 2 + wander * 5));
    const fall = Math.pow(Math.max(0, 1.08 - d) / 1.08, 1.18 + ridge * 0.42);
    const crag = (smoothNoise3(x * 0.16 + ox, 5, z * 0.16) - 0.5) * 0.12 + (smoothNoise3(x * 0.42, 9 + ox, z * 0.42) - 0.5) * 0.05;
    return height * (fall * (0.93 + spur * 0.07) + crag * Math.sin(Math.min(1, d) * Math.PI)) - 0.6;
  };
  const m = sheet(112, 46, (u, v) => {
    const a = u * Math.PI * 2, d = Math.pow(v, 0.82) * radius * 1.09;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, y = heightAt(x, z);
    const e = 0.7;
    const slope = Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
    const t = y / height, n = smoothNoise3(x * 0.22 + ox, 1, z * 0.22);
    c.copy(rock).lerp(dark, ease(slope, 1.5, 2.6) * 0.8).lerp(scree, ease(n, 0.5, 0.8) * 0.6);
    c.lerp(grass, (1 - ease(t + (n - 0.5) * 0.16, 0.1, 0.26)) * (1 - ease(slope, 1.7, 2.6)));
    // Snow lies where it is high enough and not too steep, which is why the line is ragged.
    c.lerp(snow, ease(t + (n - 0.5) * 0.14 - Math.max(0, slope - 1.6) * 0.1, snowline - 0.02, snowline + 0.05));
    return [x, y, z, c];
  }, { roughness: 0.95, ...relief('stone', { seed, repeat: 2, strength: 1.2 }) });
  m.castShadow = true;
  m.receiveShadow = true;

  const rng = seededRandom(seed);
  const skirt = [];
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2, d = radius * randomIn(rng, 0.9, 1.14), r = randomIn(rng, 0.9, 2.6);
    skirt.push({
      geometry: roughenSphere(smoothed(new THREE.IcosahedronGeometry(r, 3).deleteAttribute('uv').deleteAttribute('normal')), { amount: 0.4, flatten: 0.7, phase: i * 2.2 }),
      color: [0x6c675e, 0x7d776a, 0x8d8676][i % 3],
      position: [Math.cos(a) * d, r * 0.25, Math.sin(a) * d],
    });
  }
  for (const p of skirt) p.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.geometry.attributes.position.count * 2), 2));
  return group(m, mergedMesh(skirt, { roughness: 1 }));
}

// A stream running downhill: a chain of water segments following a descending path, with
// banks. Used for runoff and for the river returning water to the sea.
export function streamCourse({ length = 60, drop = 6, width = 4, seed = 31, bends = 3 } = {}) {
  const g = group();
  // Down the middle: where the water is at t, and which way is across it.
  const mid = (t) => [Math.sin(t * Math.PI * bends) * width * 1.4, drop * Math.pow(1 - t, 1.25), -length / 2 + t * length];
  const half = (t) => (width * (0.85 + t * 0.4)) / 2;
  const across = (t) => {
    const a = mid(Math.max(0, t - 0.01)), b = mid(Math.min(1, t + 0.01)), l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l];
  };
  const turf = new THREE.Color(0x5f8542), dry = new THREE.Color(0x86894f), mud = new THREE.Color(0x6a5a3d), stones = new THREE.Color(0x9a927f), c = new THREE.Color();
  // The banks and the bed are one surface: out to the grass each side, however high the stream starts.
  const land = sheet(34, 90, (u, t) => {
    const [mx, my, mz] = mid(t), [ax, az] = across(t), h = half(t);
    const s = u * 2 - 1, reach = h + 1.3 + my * 1.5 + 1.6, d = s * reach, e = Math.abs(d);
    const n = smoothNoise3((mx + ax * d) * 0.6 + seed, 0, (mz + az * d) * 0.6);
    const lip = my + 0.62 + n * 0.35;
    const y = e < h * 1.06 ? my - 0.35 + ease(e, h * 0.6, h * 1.06) * 0.62 : e < h + 0.9 ? my + 0.27 + ease(e, h * 1.06, h + 0.9) * (lip - my - 0.27) : lip - ease(e, h + 0.9, reach) * (lip + 0.35);
    c.copy(mud).lerp(stones, n * 0.7).lerp(turf, ease(e, h + 0.2, h + 0.9)).lerp(dry, n * 0.4 * ease(e, h + 0.6, h + 1.4));
    return [mx + ax * d, y, mz + az * d, c];
  }, { roughness: 1, ...relief('soil', { seed: seed + 2, repeat: 3 }) });
  land.receiveShadow = true;
  g.add(land);
  const deep = new THREE.Color(WATER), light = new THREE.Color(WATER_LIGHT), foam = new THREE.Color(0xe9f6fb);
  const water = sheet(12, 120, (u, t) => {
    const [mx, my, mz] = mid(t), [ax, az] = across(t), d = (u * 2 - 1) * half(t) * 1.02;
    const n = smoothNoise3(d * 1.4 + 7, t * length * 0.28, seed), edge = Math.abs(u * 2 - 1);
    c.copy(deep).lerp(light, n * 0.9).lerp(foam, ease(n + edge * 0.2, 0.74, 0.95) * 0.75);
    return [mx + ax * d, my + 0.16 + n * 0.08, mz + az * d, c];
  }, { roughness: 0.18, metalness: 0.05 });
  g.add(water);
  // Flecks of foam riding down it, so a student can see which way it goes.
  const flecks = travellers(26, new THREE.SphereGeometry(0.17, 8, 5).scale(1, 0.35, 1.7), 0xf2fafd, 0.035, (t, i, out) => {
    const [mx, my, mz] = mid(t), [ax, az] = across(t), d = Math.sin(i * 7.7 + t * 5) * half(t) * 0.7;
    out.x = mx + ax * d; out.y = my + 0.24; out.z = mz + az * d; out.s = ease(t, 0, 0.05) * (1 - ease(t, 0.95, 1)) * (0.7 + (i % 4) * 0.2);
  });
  g.add(flecks.mesh);
  g.userData.tick = { update: flecks.update };
  return g;
}

// A cutaway through the ground showing where rain goes after it lands: topsoil, then
// permeable rock, then the water table, then impermeable bedrock. This is the stage every
// water-cycle poster leaves out, and it is the one that explains wells and springs.
export function groundwaterCutaway({ width = 20, height = 9, depth = 7, seed = 37 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  // One description of the layers, by height, painted on all four cut faces.
  const wob = (x, k) => (Math.sin(x * 0.55 + k) * 0.18 + Math.sin(x * 1.3 + k * 2.1) * 0.1) * (height / 9);
  const SOIL = height * 0.82, TABLE = height * 0.46, ROCK_TOP = height * 0.2;
  const face = (span, name) => canvasTexture(1024, Math.round((1024 * height) / span), (ctx, w, h) => {
    const k = w / span, X = (x) => x * k, Y = (y) => h - y * k;
    const layer = (y, phase, fill) => {
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= span; x += 0.2) ctx.lineTo(X(x), Y(y + wob(x, phase)));
      ctx.lineTo(w, h); ctx.fillStyle = fill; ctx.fill();
    };
    ctx.fillStyle = '#5a4327'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(${rng() > 0.5 ? '20,12,4' : '150,118,74'},${0.1 + rng() * 0.2})`; ctx.fillRect(rng() * w, rng() * h * 0.3, 2 + rng() * 5, 2 + rng() * 4); }
    layer(SOIL, 0, '#c2a874');
    const grains = (y0, y1, colors, count, r) => {
      for (let i = 0; i < count; i++) {
        const x = rng() * span, y = y0 + rng() * (y1 - y0);
        ctx.beginPath(); ctx.ellipse(X(x), Y(y), k * r * (0.5 + rng()), k * r * (0.4 + rng() * 0.5), rng() * 3, 0, 7);
        ctx.fillStyle = colors[Math.floor(rng() * colors.length)]; ctx.fill();
      }
    };
    grains(TABLE - 0.2, SOIL - 0.25, ['#a98d58', '#d6bf8d', '#8f774b', '#cdb37c'], 520, 0.17);
    layer(TABLE, 2, '#2f7fbd'); // the same grains, with the gaps between them full
    grains(ROCK_TOP, TABLE - 0.2, ['#7d8f86', '#93a394', '#6b8490', '#a8ac8e'], 620, 0.17);
    layer(ROCK_TOP, 4, '#4b4a4d');
    ctx.strokeStyle = 'rgba(20,20,24,0.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const x = rng() * span, y = rng() * ROCK_TOP * 0.8; ctx.beginPath(); ctx.moveTo(X(x), Y(y)); ctx.lineTo(X(x + 1 + rng() * 2), Y(y + (rng() - 0.5) * 0.5)); ctx.stroke(); }
    ctx.strokeStyle = '#dff3ff'; ctx.lineWidth = 6; ctx.setLineDash([22, 14]); ctx.beginPath();
    for (let x = 0; x <= span; x += 0.2) ctx.lineTo(X(x), Y(TABLE + wob(x, 2)));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#3c2a14'; // roots
    for (let i = 0; i < span * 1.4; i++) { let x = rng() * span, y = height; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(x), Y(y)); for (let j = 0; j < 5; j++) { x += (rng() - 0.5) * 0.7; y -= 0.25 + rng() * 0.3; ctx.lineTo(X(x), Y(y)); } ctx.stroke(); }
    if (!name) return;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const [text, y, color] of [['SOIL', height * 0.9, '#ffffff'], ['POROUS ROCK', height * 0.64, '#ffffff'], ['WATER TABLE', height * 0.33, '#ffffff'], ['ROCK THAT STOPS IT', height * 0.085, '#ffffff']]) {
      ctx.font = `bold ${Math.round(k * height * 0.075)}px "Helvetica Neue", Arial, sans-serif`;
      ctx.lineWidth = k * 0.16; ctx.strokeStyle = 'rgba(18,16,12,0.8)';
      ctx.strokeText(text, X(span * 0.03), Y(y)); ctx.fillStyle = color; ctx.fillText(text, X(span * 0.03), Y(y));
    }
  });
  const long = face(width, true), short = face(depth, false);
  const wall = (span, map, x, z, turn) => {
    const m = mesh(new THREE.PlaneGeometry(span, height), standard({ map, bumpMap: map, bumpScale: 0.6, roughness: 0.95, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 }), x, height / 2, z);
    m.rotation.y = turn;
    g.add(m);
  };
  wall(width, long, 0, depth / 2, 0);
  wall(width, long, 0, -depth / 2, Math.PI);
  wall(depth, short, width / 2, 0, Math.PI / 2);
  wall(depth, short, -width / 2, 0, -Math.PI / 2);
  // Turf, with an edge that hangs a little over the cut.
  const turf = new THREE.Color(0x5f8a3c), dry = new THREE.Color(0x84934a), c = new THREE.Color();
  const top = sheet(40, 16, (u, v) => {
    const x = (u - 0.5) * (width + 0.3), z = (v - 0.5) * (depth + 0.3), n = smoothNoise3(x * 0.8 + seed, 0, z * 0.8);
    const edge = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) > 0.499;
    return [x, edge ? height - 0.28 - n * 0.3 : height + 0.05 + n * 0.3, z, c.copy(turf).lerp(dry, n * 0.7)];
  }, { roughness: 1, ...relief('soil', { seed: seed + 1, repeat: 3 }) });
  top.castShadow = true;
  g.add(top);
  // Rain soaking down through the porous rock to the water table, and no further.
  const drops = travellers(34, new THREE.SphereGeometry(0.13, 8, 6).scale(1, 1.4, 0.6), 0x4fb4ee, 0.05, (t, i, out) => {
    const x = ((i * 0.618) % 1 - 0.5) * width * 0.92;
    out.x = x + Math.sin(t * 9 + i) * 0.22; out.y = height - t * (height - TABLE); out.z = (depth / 2 + 0.06) * (i % 2 ? 1 : -1); out.s = 1 - ease(t, 0.94, 1);
  }, { emissive: 0x2f7fbd, emissiveIntensity: 0.5 });
  g.add(drops.mesh);
  g.userData.tick = { update: drops.update };
  return g;
}

// ---------------------------------------------------------------------------
// The arrows -- the actual exhibit
// ---------------------------------------------------------------------------

// A big labelled arc with a head on it. This is what makes the world a CYCLE rather than
// a landscape: five of them laid end to end are a circuit a student can follow on foot.
//
// The label is drawn on a panel that hangs under the arc rather than being painted on the
// arc itself -- a curved surface makes text unreadable from every angle but one, which is
// the same reason road markings are stretched.
export function cycleArrow({
  span = 26,
  rise = 12,
  label = 'EVAPORATION',
  sub = '',
  color = 0x3d8bf2,
  seed = 41,
} = {}) {
  const g = group();

  // The arc: a torus segment is the obvious choice and is wrong -- a torus's sweep is a
  // true circle, so span and rise cannot be set independently. A swept tube through three
  // points gives any arc shape asked for.
  const arc = taperedTube(
    [
      [-span / 2, 0.6, 0],
      [-span * 0.22, rise * 0.86, 0],
      [span * 0.22, rise * 0.86, 0],
      [span * 0.38, rise * 0.5, 0],
    ],
    [0.34, 0.4, 0.4, 0.34],
    { tubularSegments: 48, radialSegments: 20 },
  );
  const body = mesh(arc, standard({ color, roughness: 0.5, emissive: color, emissiveIntensity: 0.28 }));
  body.castShadow = false;
  g.add(body);

  // The head, aimed along the arc's own end tangent -- a cone bolted on at a guessed angle
  // is the tell that an arrow was assembled rather than drawn.
  const head = new THREE.ConeGeometry(1.15, 2.8, 32);
  const headMesh = mesh(head, standard({ color, roughness: 0.5, emissive: color, emissiveIntensity: 0.28 }), span * 0.44, rise * 0.36, 0);
  headMesh.rotation.z = -1.05;
  headMesh.castShadow = false;
  g.add(headMesh);

  const texture = canvasTexture(768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4efe4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2a2622';
    ctx.font = `bold ${sub ? 76 : 92}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(label, w / 2, sub ? h * 0.46 : h * 0.62);
    if (sub) {
      ctx.fillStyle = '#5a5450';
      ctx.font = '36px Georgia, serif';
      ctx.fillText(sub, w / 2, h * 0.74);
    }
  });
  // Two panels back to back: one, seen from behind, is mirror writing.
  for (const side of [1, -1]) {
    const panel = signPanel(9, 3, texture, { emissive: 0xffffff, emissiveIntensity: 0.25 });
    panel.material.side = THREE.FrontSide;
    panel.position.set(0, rise * 0.86 + 2.4, side * 0.06);
    panel.rotation.y = side > 0 ? 0 : Math.PI;
    g.add(panel);
  }
  // Water going over it.
  const curve = new THREE.CatmullRomCurve3([[-span / 2, 0.6, 0], [-span * 0.22, rise * 0.86, 0], [span * 0.22, rise * 0.86, 0], [span * 0.38, rise * 0.5, 0]].map((p) => new THREE.Vector3(...p)));
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  const beads = travellers(9, new THREE.SphereGeometry(0.42, 16, 12), 0xf1fbff, 0.1, (t, i, out) => {
    curve.getPoint(t, p); curve.getPoint(Math.min(1, t + 0.01), q); q.sub(p).normalize();
    out.x = p.x - q.y * 0.95; out.y = p.y + q.x * 0.95; out.z = 0; out.s = ease(t, 0, 0.08) * (1 - ease(t, 0.92, 1)); // along the top of it
  }, { emissive: color, emissiveIntensity: 0.25 });
  g.add(beads.mesh);
  g.userData.tick = { update: beads.update };

  return g;
}
