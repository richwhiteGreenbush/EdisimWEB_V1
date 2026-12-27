// The ground some worlds had before they were rebuilt (2026-12-26).
//
// Every record keeps the height it was placed at, and the world files that hold them are on students' own
// computers, where nothing can be corrected. Reshape a theme's terrain and every tree in every one of those
// files is left standing in the air or buried: Dinosaur Island's were out by up to 4.7ft. So the new terrain
// belongs to new worlds only. Their theme record says `ground: 2`; one that does not say gets these numbers.
//
// Both are PERSISTED. If a theme's terrain changes again, add `ground: 3` beside this. Never edit a row, and
// never change `amplitude`, `flatRadius`, `blendRadius`, `pockAmplitude` or `cap` in config.js without one.
import { WORLD_THEMES } from './config.js';

export const GROUND_NOW = 2;

const FIRST = {
// BEGIN
  museum: { amplitude: 1.6, flatRadius: 76, blendRadius: 130 },
  library: { amplitude: 1.8, flatRadius: 82, blendRadius: 140 },
  voyage: { amplitude: 2.2, flatRadius: 88, blendRadius: 155 },
  sea: { amplitude: 4.2, flatRadius: 34, blendRadius: 108, pockAmplitude: 0.5 },
  dinosaur: { amplitude: 6, flatRadius: 46, blendRadius: 112 },
  watercycle: { amplitude: 5.5, flatRadius: 24, blendRadius: 110 },
  pompeii: { amplitude: 2.8, flatRadius: 34, blendRadius: 120 },
  davinci: { amplitude: 1.4, flatRadius: 48, blendRadius: 120 },
  ellis: { amplitude: 1.2, flatRadius: 60, blendRadius: 150 },
  capitol: { amplitude: 0.9, flatRadius: 90, blendRadius: 180 },
  delta: { amplitude: 1.8, flatRadius: 30, blendRadius: 110 },
  colosseum: { amplitude: 1.1, flatRadius: 70, blendRadius: 165 },
  tajmahal: { amplitude: 0.7, flatRadius: 95, blendRadius: 190 },
  twister: { amplitude: 3.4, flatRadius: 60, blendRadius: 175 },
  bugs: { amplitude: 1, flatRadius: 78, blendRadius: 165 },
  redsquare: { amplitude: 0.5, flatRadius: 100, blendRadius: 190 },
  robots: { amplitude: 1.1, flatRadius: 78, blendRadius: 160 },
  chalk: { amplitude: 4.2, flatRadius: 46, blendRadius: 140 },
// END
};

// Each is a theme of its own, so that everything that reads a theme by name (HiFi converts them all) needs no
// special case: the new colours and light over the old ground.
for (const [name, ground] of Object.entries(FIRST)) WORLD_THEMES[`${name}-first`] = { ...WORLD_THEMES[name], ...ground };

// The theme a `world-theme` record is asking for.
export function themeOf(record) {
  const name = record?.theme;
  return name && !record.ground && Object.hasOwn(FIRST, name) ? `${name}-first` : name;
}
