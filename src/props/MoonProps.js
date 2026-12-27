import * as THREE from 'three';
import { standard, box, cyl, group, relief } from '../PropKit.js';

// The Moon. Most of it lives in props/space/, one file a family; this keeps the names the prop table has always
// used, and the older lunar module, which saved worlds still hold. New worlds take the Model Database's.
export { lunarRover, lunarFlag, lunarPlaque, bootprintTrail, alsepStation, moonRocks, moonCrater, earthInSky, solarArray } from './space/MoonSite.js';
export { moonHabitat } from './space/MoonBase.js';

// flatShading on the foil is what makes the descent stage read as the eight-sided box it is. Metalness stays
// low everywhere: with no environment map, metal has nothing to reflect and renders black.
const FOIL = () => standard({ color: 0xd9a23a, roughness: 0.38, metalness: 0.3, flatShading: true, ...relief('stone', { seed: 7, repeat: 4, strength: 0.7 }) });
const WHITE_PAINT = () => standard({ color: 0xe8e6e0, roughness: 0.6, ...relief('metal', { seed: 23, repeat: 3, strength: 0.2 }) });
const DARK_METAL = () => standard({ color: 0x5a5e64, roughness: 0.5, metalness: 0.2, ...relief('metal', { seed: 29, repeat: 3 }) });

// Apollo Lunar Module, near real scale: ~20ft to the top of the docking tunnel with a
// ~26ft footpad span. Gold Kapton foil on the descent stage, four legs with dish
// footpads, and the ladder the crew actually climbed down.
export function lunarModule({ height = 20, legSpan = 26 } = {}) {
  const g = group();
  const foil = FOIL();
  const white = WHITE_PAINT();
  const dark = DARK_METAL();

  const descentHeight = height * 0.28;
  const descentRadius = 6.6;
  const descentY = height * 0.2;

  // Descent stage: an octagonal foil-wrapped box.
  const descent = cyl(descentRadius, descentRadius, descentHeight, foil, 0, descentY + descentHeight / 2, 0, 8);
  g.add(descent);
  g.add(cyl(descentRadius * 1.02, descentRadius * 1.02, 0.3, dark, 0, descentY + descentHeight, 0, 8));

  // Descent engine bell underneath.
  g.add(cyl(0.9, 2.1, 3.0, dark, 0, descentY - 1.2, 0, 20));

  // Four legs, each a strut pair down to a dish footpad.
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const padX = dx * (legSpan / 2);
    const padZ = dz * (legSpan / 2);

    const legLength = Math.hypot(legSpan / 2 - descentRadius * 0.8, descentY + descentHeight * 0.5);
    const strut = cyl(0.22, 0.26, legLength * 1.12, white);
    strut.position.set((padX + dx * descentRadius * 0.8) / 2, (descentY + descentHeight * 0.5) / 2, (padZ + dz * descentRadius * 0.8) / 2);
    strut.lookAt(new THREE.Vector3(padX, 0.5, padZ));
    strut.rotateX(Math.PI / 2);
    g.add(strut);

    g.add(cyl(1.5, 1.4, 0.35, white, padX, 0.18, padZ, 16));
    g.add(cyl(0.13, 0.13, 2.6, white, padX * 0.86, 1.6, padZ * 0.86, 8));

    // Contact probe: the real feelers that told the crew they had touched down.
    g.add(cyl(0.05, 0.05, 4.4, dark, padX, -1.9, padZ, 6));
  }

  // Ascent stage: crew cabin, angled forward face, two triangular windows, and the
  // docking tunnel on top.
  const cabinY = descentY + descentHeight;
  const cabin = cyl(4.2, 4.6, height * 0.24, white, 0, cabinY + height * 0.12, 0, 12);
  g.add(cabin);
  g.add(box(6.2, height * 0.16, 1.2, white, 0, cabinY + height * 0.1, 4.2));

  const windowMat = standard({ color: 0x1a2b38, roughness: 0.15, metalness: 0.6 });
  for (const sx of [-1, 1]) {
    const window3D = box(1.5, 1.2, 0.16, windowMat, sx * 1.5, cabinY + height * 0.13, 4.82);
    window3D.rotation.x = 0.3;
    g.add(window3D);
  }

  g.add(cyl(4.4, 4.2, height * 0.1, foil, 0, cabinY + height * 0.29, 0, 12));
  g.add(cyl(1.9, 1.9, height * 0.09, dark, 0, cabinY + height * 0.38, 0, 16));
  g.add(cyl(2.1, 1.9, 0.4, white, 0, cabinY + height * 0.43, 0, 16));

  // RCS thruster quads at the cabin corners.
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const rcs = box(1.0, 1.0, 1.0, dark, Math.cos(angle) * 5.0, cabinY + height * 0.2, Math.sin(angle) * 5.0);
    g.add(rcs);
  }

  // Front porch + ladder on the +Z leg.
  g.add(box(3.4, 0.2, 2.2, white, 0, cabinY - 0.1, 6.4));
  const ladderRail = 0.09;
  for (const sx of [-1, 1]) {
    g.add(cyl(ladderRail, ladderRail, cabinY, white, sx * 0.7, cabinY / 2, 6.9, 6));
  }
  for (let i = 0; i < 9; i++) {
    const rung = cyl(0.06, 0.06, 1.4, white, 0, 0.7 + i * ((cabinY - 1.2) / 8), 6.9, 6);
    rung.rotation.z = Math.PI / 2;
    g.add(rung);
  }

  return g;
}
