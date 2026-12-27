// EVERY WORLD'S INTRO STAGE (per Rich, 2026-11-29): an Edusim Stages project standing near the spawn
// point that introduces the world, plays by itself the moment the student arrives, and opens in Edusim
// Stages (object menu > Edit in Stages) to be remixed.
//
// The record is an ordinary `stages-project` with three additive fields, all PERSISTED:
//   intro: '<world key>'   the project is fetched from intros/<key>.edusim-stages.json beside the app
//                          (public/intros/ here, HiFi/public/intros/ there) instead of riding in `files`.
//                          It is a key checked against a pattern, never an address (the ?world= rule).
//                          Seven worlds' intros therefore cost a world file about 300 bytes, and an
//                          intro can be improved by rebuilding it, with no world re-exported or re-seeded.
//   autoplay: true         the project's green flag is pressed as soon as the stage is built, without
//                          taking the camera or the keys (▶ Play in the object menu still does that).
// Once a student edits it in Stages and comes back, the project rides in `files` like any other stage,
// and `files` wins.
//
// The projects are built from Stages/src/templates/intros/ by `node Stages/tools/build-intros.mjs`.
// The spots are chosen by `node tools/place-intro-stages.mjs`, which loads each world in the app and
// scores places near the spawn by what the stage would hide and whether it can be seen; the table
// below is its output. Node-safe: the export tool builds world records with this.
import { uuid } from '../Uuid.js';

export const INTRO_KEY = /^[a-z0-9-]{1,40}$/;
export const INTRO_SIZE = 'small';

// key -> [x, z] in feet, or [x, z, y] where the stage stands on a sidewalk, a plaza or a deck rather than
// on the terrain. The stage turns to face the spawn.
export const INTRO_SPOTS = {
  atomhall: [141.4, -78.4],
  bugs: [-5.9, 119.9],
  butterfly: [8.9, 136],
  capitol: [5.1, 139.1],
  cell: [-7.3, 60.9],
  chalk: [4.1, 31.6],
  christmas: [8, -2.7],
  cologne: [-8, 135.6, 0.38],
  colosseum: [62.6, 136.5],
  constellations: [-4.1, 66.3],
  davinci: [6.3, 62.1, 0.29],
  delta: [5.1, 77.1],
  dinosaur: [7, 42.8],
  egypt: [7, 104.8],
  ellis: [3.9, 100.7],
  empty: [8.9, -3],
  greenbush: [-7.9, 75.8, 0.34],
  halloflight: [-5.9, 49.9],
  jsbasics: [3.7, 42],
  laboratory: [3.9, 62.7],
  library: [4.5, 4.9],
  london: [9.7, 107.8],
  machupicchu: [3.3, 116.5],
  mars: [3.9, 24.3],
  midway: [5, 147.7],
  moon: [-6.7, -4.3],
  museum: [3.4, 4.1],
  neighborhood: [2.4, 58.1],
  newyork: [12, 36.5, 0.34],
  observatory: [-4.7, 81],
  park: [-4.4, 1.7],
  pavilion: [9.6, 135.5, 0.06],
  pompeii: [2.9, 93.9],
  redsquare: [3.9, 110.3],
  reef: [6.3, 60.1],
  robots: [3.4, 56.1],
  sea: [1.4, 8.1],
  seattle: [-3.5, 128.5],
  smallchange: [-4.7, 154],
  solar: [7.7, 125.4],
  standonearth: [-7.9, -6.9, 43.8],
  station: [9.9, 67.5],
  sunflower: [-3.6, 140.1],
  tajmahal: [8.5, 117.9],
  turkle: [-0.7, 13.7],
  twister: [-5.1, 81.9],
  volcano: [-5.9, 57.9],
  voyage: [-3.6, 72.1],
  warren: [18.7, 44.9],
  watercycle: [-5.1, 85.9],
  whimsy: [5.1, 63.1],
  wonderland: [-5.7, 33.4],
};

export function isIntroRecord(record) {
  return record?.kind === 'stages-project' && typeof record.intro === 'string';
}

export function introUrl(key) {
  if (!INTRO_KEY.test(String(key))) throw new Error('That intro has an odd name.');
  return `intros/${key}.edusim-stages.json`;
}

// The intro stage record for a world, or null if it has no spot.
export function introRecord(key, { label, spawn, groundHeightAt, at = INTRO_SPOTS[key] }) {
  if (!at || !INTRO_SPOTS[key]) return null; // INTRO_SPOTS is also the list of worlds that have one
  const [x, z, y] = at;
  const sx = spawn?.x || 0;
  const sz = spawn?.z || 0;
  return {
    id: uuid(),
    kind: 'stages-project',
    createdAt: Date.now(),
    title: `${label || key}: an introduction`,
    layout: 'set',
    size: INTRO_SIZE,
    intro: key,
    autoplay: true,
    // The stage's audience side (+Z) faces the spawn.
    transform: { position: [x, y ?? groundHeightAt(x, z), z], rotation: [0, Math.atan2(sx - x, sz - z), 0], scale: [1, 1, 1] },
  };
}
