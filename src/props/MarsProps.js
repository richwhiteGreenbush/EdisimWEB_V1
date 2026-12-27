import { standard, group, mergedMesh, canvasTexture, seededRandom, randomIn } from '../PropKit.js';
import * as THREE from 'three';
import { moonCrater, moonRocks } from './MoonProps.js';

// "On Mars": the first town on a rust-coloured plain. Near-future hardware rather than a copy of any one
// mission, but every size is real against the 5ft student. The models themselves are in props/space/.
export { habitationDome, hydroponicRack, bunkPod, lifeSupportRack, commandConsole } from './space/MarsDome.js';
export { greenhouseTunnel, iceDrillRig, commsRelay, marsLander, weatherMast, marsRover, marsHelicopter } from './space/MarsTown.js';
export { dustDevil, phobosInSky, distantMountain } from './space/MarsLand.js';

// Wheel tracks pressed into the dust, running back along -Z. All one mesh: a 20-print trail left as separate
// planes is 40 draw calls of two triangles each.
export function roverTracks({ count = 12, seed = 5, gauge = 4.6 } = {}) {
  const rng = seededRandom(seed);
  const texture = canvasTexture(96, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(84,44,26,0.42)';
    ctx.fillRect(8, 6, w - 16, h - 12);
    ctx.fillStyle = 'rgba(150,96,64,0.5)';
    for (let r = 0; r < 5; r++) ctx.fillRect(12, 12 + r * 24, w - 24, 11);
  });
  const parts = [];
  for (let i = 0; i < count; i++) {
    for (const sz of [-1, 1]) {
      parts.push({
        geometry: new THREE.PlaneGeometry(1.25, 1.0),
        rotation: [-Math.PI / 2, randomIn(rng, -0.08, 0.08), 0],
        position: [(sz * gauge) / 2 + randomIn(rng, -0.12, 0.12), 0.05, -i * 1.15],
        color: 0xffffff,
      });
    }
  }
  const trail = mergedMesh(parts, { map: texture, transparent: true, roughness: 1, depthWrite: false });
  trail.castShadow = trail.receiveShadow = false;
  return group(trail);
}

// Craters and rock fields are the Moon's, in Martian colours: the same physics, stained by iron oxide.
export function marsCrater(options = {}) {
  return moonCrater({ rimColor: 0xa4623c, floorColor: 0x7d4528, ...options });
}

export function marsRocks(options = {}) {
  return moonRocks({ colors: [0x8a4c2f, 0x6f3a24, 0x9c5c3a, 0x5a2f1d], ...options });
}
