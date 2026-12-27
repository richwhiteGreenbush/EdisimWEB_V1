import { applyWorldTheme } from './SceneSetup.js';
import { GROUND_NOW } from './OldGround.js';
import { money } from './props/MoneyModel.js';
import { arrivalSpots, expandTrail, facing, prop } from './worlds/kit.js';
import pavilionLayout from './worlds/pavilion.js';
import parkLayout from './worlds/park.js';
import museumLayout from './worlds/museum.js';
import libraryLayout from './worlds/library.js';
import moonLayout from './worlds/moon.js';
import marsLayout from './worlds/mars.js';
import dinosaurLayout from './worlds/dinosaur.js';
import voyageLayout from './worlds/voyage.js';
import seaLayout from './worlds/sea.js';
import bugsLayout from './worlds/bugs.js';
import robotLayout from './worlds/robots.js';
import { uuid } from './Uuid.js';
import { introRecord } from './stages3d/intros.js';
import emptyLayout from './worlds/empty.js';
import newYorkLayout from './worlds/newyork.js';
import egyptLayout from './worlds/egypt.js';
import solarLayout from './worlds/solar.js';
import waterCycleLayout from './worlds/watercycle.js';
import pompeiiLayout from './worlds/pompeii.js';
import davinciLayout from './worlds/davinci.js';
import ellisLayout from './worlds/ellis.js';
import capitolLayout from './worlds/capitol.js';
import barrierLayout from './worlds/reef.js';
import deltaLayout from './worlds/delta.js';
import colosseumLayout from './worlds/colosseum.js';
import machuPicchuLayout from './worlds/machupicchu.js';
import tajLayout from './worlds/tajmahal.js';
import redSquareLayout from './worlds/redsquare.js';
import stationLayout from './worlds/station.js';
import whimsyLayout from './worlds/whimsy.js';
import cologneLayout from './worlds/cologne.js';
import warrenLayout from './worlds/warren.js';
import londonLayout from './worlds/london.js';
import cellLayout from './worlds/cell.js';
import twisterLayout from './worlds/twister.js';
import constellationsLayout from './worlds/constellations.js';
import observatoryLayout from './worlds/observatory.js';
import seattleLayout from './worlds/seattle.js';
import greenbushLayout from './worlds/greenbush.js';
import volcanoLayout from './worlds/volcano.js';
import jsbasicsLayout from './worlds/jsbasics.js';
import chalkLayout from './worlds/chalk.js';
import wonderlandLayout from './worlds/wonderland.js';
import neighborhoodLayout from './worlds/neighborhood.js';
import sunflowerLayout from './worlds/sunflower.js';
import butterflyLayout from './worlds/butterfly.js';
import turkleLayout from './worlds/turkle.js';
import smallChangeLayout from './worlds/smallchange.js';
import standOnEarthLayout from './worlds/standonearth.js';
import atomHallLayout from './worlds/atomhall.js';
import midwayLayout from './worlds/midway.js';
import hallOfLightLayout from './worlds/halloflight.js';
import christmasLayout from './worlds/christmas.js';
import microbitLabLayout from './worlds/microbitlab.js';
import laboratoryLayout from './worlds/laboratory.js';

// The ready-made worlds behind Menu > Load World.
//
// A preset world is just a LIST OF RECORDS -- exactly the same record shape that
// IndexedDB and a .json world file hold -- handed to WorldStore.loadFromRecords(),
// which already wipes the live scene and rebuilds from records. So a preset needs no
// loading path of its own, and once loaded it behaves like any other world: every
// object is clickable, resizable, movable, programmable, and saveable.
//
// Nothing here stores geometry or image bytes. A `preset-prop` record carries only its
// builder name, its options and its transform, and is rebuilt from scratch on every
// load -- the same approach light orbs and balloons already take.

export const PRESET_WORLDS = {
  // Where a first visit starts (config.js's BOOT_WORLD): the ten main worlds behind ten portals, and what
  // Edusim can do in booths along a world's fair.
  pavilion: {
    label: 'The Grand Pavilion',
    hint: 'A world\u2019s fair with a glowing portal to each of the ten main worlds, and a booth for everything Edusim can do',
    build: pavilionLayout,
  },
  microbitlab: {
    label: 'micro:bit Lab',
    hint: 'Two projects for a real BBC micro:bit (or the on-screen one): tilt it to steer a drawing robot, and shake it to shake a table of model buildings while a seismograph writes the record, all in block code',
    build: microbitLabLayout,
  },
  laboratory: {
    label: 'The Laboratory',
    hint: 'A walk-in school science lab with chemistry and physics experiments on its benches: a Bunsen burner, a titration, a centrifuge, an air track, a ripple tank and more',
    build: laboratoryLayout,
  },
  christmas: {
    label: 'A Cabin Christmas',
    hint: 'Christmas Eve in a log cabin in the snowy woods -- a fire, a tree full of lights, a toy train already running, and a snowman waiting to dance',
    build: christmasLayout,
  },
  halloflight: {
    label: 'The Hall of Light',
    hint: 'Geometric optics where every beam of light is a program: mirrors, a periscope, water, a light pipe, a prism and a lens, all in block code',
    build: hallOfLightLayout,
  },
  standonearth: {
    label: 'Stand on the Earth',
    hint: 'Stand on the North Pole of a globe with the phases of the Moon all round you, then watch a tilted Earth make the seasons, all in block code',
    build: standOnEarthLayout,
  },
  atomhall: {
    label: 'Atom Hall',
    hint: 'The periodic table as a skyline you walk through, walk-around molecules, a salt crystal, and a tank of particles run by a temperature in block code',
    build: atomHallLayout,
  },
  midway: {
    label: "Newton's Midway",
    hint: 'A fairground where every ride is a physics model in blocks: free fall, projectiles, F = ma, energy, momentum and swings',
    build: midwayLayout,
  },
  smallchange: {
    label: 'Small Change',
    hint: 'A kitchen table at the scale of a coin -- six live money models in blocks for high school: pay, budgets, compounding, credit, risk and investing',
    build: smallChangeLayout,
  },
  turkle: {
    label: 'Turkle Street',
    hint: 'A real Kansas street corner in October — the house, the drive, the big hackberry',
    build: turkleLayout,
  },
  park: { label: 'The Park', hint: 'The default world: a great meadow, a pond, a bandstand and the bear dens', build: parkLayout },
  museum: { label: 'The Museum', hint: 'A gallery of sculpture and painting, with a plaza out front', build: museumLayout },
  library: { label: 'The Library', hint: 'A public reading room: stacks, Dewey signs, card catalog, globe', build: libraryLayout },
  moon: { label: 'The Moon', hint: 'An Apollo landing site — lander, rover, flag and craters', build: moonLayout },
  mars: { label: 'On Mars', hint: 'A crewed outpost — walk into the Habitation Dome, then explore the base', build: marsLayout },
  dinosaur: {
    label: 'Dinosaur Island',
    hint: 'The end of the Cretaceous — a dig, a lagoon, and a T. rex at full size',
    build: dinosaurLayout,
  },
  voyage: {
    label: 'Fantastic Voyage',
    hint: 'Miniaturised inside the human body — walk around the heart, lungs, brain and kidneys',
    build: voyageLayout,
  },
  // The KEY stays `empty` even though the label no longer says so. It is persisted --
  // world portals carry a target world name in their options, and it is what
  // buildPresetWorldRecords is called with -- so renaming it would break saved worlds to
  // no benefit. Only the label is a person-facing string.
  egypt: {
    label: 'Ancient Egypt',
    hint: 'The Giza plateau — the Great Sphinx, the three pyramids and Khufu’s buried ship',
    build: egyptLayout,
  },
  solar: {
    label: 'Solar System Walk',
    hint: 'Walk from the Sun out to Neptune — the planets sized truly against each other',
    build: solarLayout,
  },
  watercycle: {
    label: 'The Water Cycle',
    hint: 'Follow five labelled arrows round the whole loop — sea, cloud, rain, mountain, river',
    build: waterCycleLayout,
  },
  pompeii: {
    label: 'Ancient Pompeii',
    hint: 'A Roman town on an ordinary afternoon, with Vesuvius going up behind it',
    build: pompeiiLayout,
  },
  davinci: {
    label: "Da Vinci's Studio",
    hint: 'The flying machines and the cart, built full size out of the notebooks',
    build: davinciLayout,
  },
  ellis: {
    label: 'Ellis Island',
    hint: 'The harbour in 1907 — the Main Building, a steamship at the pier, Liberty across the water',
    build: ellisLayout,
  },
  capitol: {
    label: 'The U.S. Capitol',
    hint: 'The West Front from the Mall, with the dome, the chambers and the Washington Monument',
    build: capitolLayout,
  },
  reef: {
    label: 'Great Barrier Reef',
    hint: 'Twenty-five feet down — turtles, a manta ray, staghorn thickets and a bleached section',
    build: barrierLayout,
  },
  delta: {
    label: 'Delta River Boat',
    hint: 'A sternwheel packet at a Mississippi landing, about 1870',
    build: deltaLayout,
  },
  colosseum: {
    label: 'The Colosseum',
    hint: 'Rome — the amphitheatre, the Arch of Constantine and a corner of the Forum',
    build: colosseumLayout,
  },
  machupicchu: {
    label: 'Machu Picchu',
    hint: 'The Inca citadel at 7,970ft — terraces, temples and the peak behind it',
    build: machuPicchuLayout,
  },
  tajmahal: {
    label: 'The Taj Mahal',
    hint: 'Agra at first light — the tomb, its garden and the great gate',
    build: tajLayout,
  },
  redsquare: {
    label: 'Red Square',
    hint: "Moscow in winter — St Basil's, the Kremlin wall, GUM and Lenin's tomb",
    build: redSquareLayout,
  },
  bugs: {
    label: "A Bug's Life",
    hint: 'An ant colony at ant scale — five building challenges and five coding challenges',
    build: bugsLayout,
  },
  station: {
    label: 'Space Station Survival',
    hint: 'A construction deck over Mars with five building bays — modules, solar wings, a greenhouse',
    build: stationLayout,
  },
  whimsy: {
    label: 'Whimsical World',
    hint: 'A storybook landscape with five coding challenges — a carousel, a balloon, a wind-up toy',
    build: whimsyLayout,
  },
  cologne: {
    label: 'Cologne Cathedral',
    hint: 'The Cathedral of St Peter — twin openwork spires, stained glass, and the crane that never leaves',
    build: cologneLayout,
  },
  warren: {
    label: "A Rabbit's Den",
    hint: 'A warren cut open in a chalk bank — the nest, the bolt holes, and the rabbits themselves',
    build: warrenLayout,
  },
  london: {
    label: 'Big Ben & Westminster',
    hint: 'The Elizabeth Tower from the south bank, with the Palace, the bridge and a bus on its rounds',
    build: londonLayout,
  },
  cell: {
    label: 'Inside an Animal Cell',
    hint: 'Shrunk six million times — walk around the nucleus, a mitochondrion, the ER and the Golgi',
    build: cellLayout,
  },
  twister: {
    label: 'Inside a Twister',
    hint: 'An EF4 turning over wheat country, with the storm above it and the farm it hit',
    build: twisterLayout,
  },
  constellations: {
    label: 'The Constellations',
    hint: 'A winter observing field — eight star boards, an armillary sphere, and the real sky overhead',
    build: constellationsLayout,
  },
  observatory: {
    label: 'Telescope Observatory',
    hint: 'A hilltop dome at dusk with its shutter open — walk in and stand under a 36-inch reflector',
    build: observatoryLayout,
  },
  jsbasics: {
    label: 'Python-Style Coding Basics',
    hint: 'Five lessons in Python-style text coding, taught by machines that are already running it',
    build: jsbasicsLayout,
  },
  chalk: {
    label: 'Simon in the Land of Chalk Drawings',
    hint: 'A meadow of chalk drawings come alive — a puppy and a rocket are drawing right now, and the easel is waiting for yours',
    build: chalkLayout,
  },
  wonderland: {
    label: 'Alice in Wonderland',
    hint: 'Down the rabbit hole — Alice is waving, the Hatter is pouring, the White Rabbit is late, and the Cheshire Cat keeps vanishing',
    build: wonderlandLayout,
  },
  neighborhood: {
    label: 'The Neighborhood',
    hint: 'A beautiful day in a mid-century model town — ride your eyes down Main Street, program the cars, and won’t you be my neighbor',
    build: neighborhoodLayout,
  },
  volcano: {
    label: 'Volcanoes & Rocks',
    hint: 'A stratovolcano with a quarter cut out of it, the lava it is making, and the twelve rocks of the rock cycle',
    build: volcanoLayout,
  },
  greenbush: {
    label: 'Greenbush Science Center',
    hint: 'The education service center in Girard, Kansas \u2014 eleven exhibits and five robots through the front door, and four more exhibits outside it',
    build: greenbushLayout,
  },
  robots: {
    label: 'Robot Challenge World',
    hint: 'Five programmable robots on painted test pads \u2014 one challenge each, and each one harder than the last',
    build: robotLayout,
  },
  seattle: {
    label: 'Seattle Center',
    hint: 'The 1962 World\u2019s Fair campus \u2014 the Space Needle, the International Fountain and the Monorail',
    build: seattleLayout,
  },
  butterfly: {
    label: 'The Butterfly Garden',
    hint: 'A nectar garden twelve times life size -- five species on the wing, and a monarch\u2019s life cycle from egg to butterfly',
    build: butterflyLayout,
  },
  sunflower: {
    label: 'Sunflower',
    hint: 'A Kansas sunflower field at mouse scale -- you are the mouse',
    build: sunflowerLayout,
  },
  empty: {
    label: 'My World',
    hint: 'An open green field of your own, with three boards to get you started building',
    build: emptyLayout,
  },
  // HIDDEN from both menus (Menu.js and VRMenu.js skip any preset with this flag), and
  // deliberately so: the only way in is the billboard behind the Library, which is what
  // makes finding it worth something. It still lives in this table because everything
  // else about it is an ordinary preset -- buildPresetWorldRecords looks it up here by
  // name, and that is exactly what the portal calls.
  newyork: {
    label: "1940's New York",
    hint: 'Broadway at Times Square in the summer of 1949 — reached from the billboard behind the Library',
    build: newYorkLayout,
    hidden: true,
  },
  // Hidden for the same reason, behind its own door: the billboard behind the Park's
  // nature centre. See the notes on world portals in CLAUDE.md.
  sea: {
    label: 'Under the Sea',
    hint: 'A tropical coral reef forty feet down — sharks, an octopus, a shipwreck and a blue whale',
    build: seaLayout,
  },
};

// THE MENU NO LONGER LISTS WORLDS AT ALL, so the allowlist and its predicate are gone.
//
// `MENU_WORLDS` was a short list of four presets the Load World dropdown offered, and
// `isMenuWorld()` folded it together with the `hidden` flag so the DOM menu and the VR menu
// could never drift apart. Both menus now offer the World Database panel instead: the gallery holds
// thirty-six worlds, every one of them openable by link, which is a better answer than any
// list this dropdown could have shown.
//
// `hidden: true` SURVIVES ON THE TWO PORTAL WORLDS and is now documentation rather than
// behaviour -- nothing reads it. It still records the one fact worth keeping: 1940's New York
// and Under the Sea have no door except a billboard inside another world, which is what makes
// finding them worth anything. Anything that ever lists worlds again should read it.

// The city and village kits' pieces stand on the highest ground under them, as they do when a student
// places one (`seatHeight` in models/index.js, which needs the built model; here `seat` is feet each way).
function groundUnder(item, groundHeightAt) {
  let high = groundHeightAt(item.x, item.z);
  if (item.seat) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) high = Math.max(high, groundHeightAt(item.x + (i / 2) * item.seat, item.z + (j / 2) * item.seat));
  return high;
}

function toRecord(item, groundHeightAt) {
  const y = item.absoluteY ? item.y : groundUnder(item, groundHeightAt) + (item.y || 0);
  const s = item.scale || 1;
  const base = {
    id: uuid(),
    createdAt: Date.now(),
    transform: {
      position: [item.x, y, item.z],
      rotation: [item.rotX || 0, item.rotY || 0, 0],
      scale: [s, s, s],
    },
  };

  // A prop can ship WITH a program already on it, which is how the twister is turning
  // before anybody clicks anything. It is the ordinary `program` field every saved record
  // uses, so WorldStore.addAndRun() starts it on load with no new code path, PlayIcon
  // gives it a green ▶, and a student can open it, read it and change it like any other.
  //
  // Only set when there is one: `program: undefined` on every record in every world is a
  // key that gets written to IndexedDB and serialised into every exported world file.
  if (item.program?.length) base.program = item.program;
  // A prop can ship running JAVASCRIPT instead -- the JavaScript Basics world is built on
  // it. Same funnel as `program`: WorldStore.addAndRun() dispatches on programMode, the
  // green play icon appears, and a student can open the Program panel and read the code.
  // Only set when present, for the same serialisation-hygiene reason as `program`.
  if (item.programJs) {
    base.programJs = item.programJs;
    base.programMode = 'js';
  }
  // A TYPED program: `program` above holds its compiled blocks (which are what run); the text
  // and its level ride beside them so the Program panel opens on the text.
  if (item.programText != null) {
    base.programText = item.programText;
    base.programLevel = item.programLevel;
    base.programMode = 'text';
  }
  // The object's name, which `tell` talks to.
  if (item.objectName) base.objectName = item.objectName;
  // An exhibit whose program flies it about restarts from where it was placed, not from
  // wherever it happened to be when Save was pressed. See ProgramManager.startFromRecord.
  if (item.homeFromRecord) base.homeFromRecord = true;
  // See WorldStore.addAndRun and PlayIconManager.refresh. Same hygiene: only when set.
  if (item.programIdle) base.programIdle = true;
  if (item.programQuiet) base.programQuiet = true;
  // Casts no shadow (WorldStore.addAndRun). A shadow is a second draw of the whole object, which is worth
  // nothing on something heavy standing under a roof.
  if (item.noShadow) base.noShadow = true;
  // A motion sticker (Motion.js): the ordinary `motion` a student gives an object from its menu.
  if (item.motion) base.motion = { speed: 1, ...item.motion };

  if (item.kind === 'catalog-model') return { ...base, kind: 'catalog-model', model: item.model, connections: [] };
  if (item.kind === 'light-orb') return { ...base, kind: 'light-orb', color: item.color };
  if (item.kind === 'stages-project') return { ...base, kind: 'stages-project', title: item.title, layout: 'set', size: item.size, intro: item.intro, ...(item.autoplay ? { autoplay: true } : {}) };
  // Real building pieces, hammers and all, and a thing already made out of them (Primitives.js).
  if (item.kind === 'primitive') return { ...base, kind: 'primitive', shape: item.shape, color: item.color, connections: [], transform: { ...base.transform, scale: item.size || base.transform.scale } };
  if (item.kind === 'built-model') return { ...base, kind: 'built-model', parts: item.parts, files: [] };
  // A browser panel carries no files either -- WebBrowserManager.createPanel() rebuilds
  // the whole thing from the URL, exactly as a light orb rebuilds from its colour.
  if (item.kind === 'web-browser') return { ...base, kind: 'web-browser', url: item.url };
  if (item.kind.startsWith('startup-')) {
    const record = { ...base, kind: item.kind, targetHeight: item.height, baseOnGround: true };
    // Only the llama takes options (fleece / blanket / seed), and only when the layout
    // sets them. Same serialisation hygiene as `program`: an `options: undefined` on every
    // startup asset in every world is a key written to IndexedDB and into every export.
    if (item.options) record.options = item.options;
    return record;
  }
  return { ...base, kind: 'preset-prop', prop: item.prop, options: item.options || {} };
}

const HUB_SPOKES = new Set(['park', 'dinosaur', 'mars', 'moon', 'library', 'museum', 'sea', 'voyage', 'bugs', 'robots', 'empty']);

// Builds the record list for a preset world.
//
// The theme is applied FIRST and on purpose: it reshapes the terrain, and every
// record's Y is then read off that terrain by raycasting the real ground mesh. Doing
// it the other way round would ground every object to the previous world's hills.
// The `world-theme` record leads the list so a reload rebuilds the same environment.
export function buildPresetWorldRecords(name, { groundHeightAt }) {
  const preset = PRESET_WORLDS[name];
  if (!preset) throw new Error(`Unknown preset world: "${name}"`);

  const layout = preset.build();
  applyWorldTheme(layout.theme);
  // First, because it also moves the arrival furniture that is already in `items`.
  const trail = expandTrail(layout, { label: preset.label, groundHeightAt });

  const records = [
    {
      id: uuid(),
      kind: 'world-theme',
      theme: layout.theme,
      ground: GROUND_NOW, // which terrain its heights were read off: see OldGround.js
      createdAt: Date.now(),
      transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    // Where this world stands the player. Every layout already declares a spawn -- it is
    // what the Load World menu uses -- and this carries it INTO the records, so it
    // survives into IndexedDB, into an exported world file, and into the gallery.
    //
    // Without it a world file said nothing about where to stand, so anyone opening one
    // from a gallery link landed at the app's default spot: in these worlds, out in an
    // empty corner of a field with the thing they came to see behind them.
    //
    // The spawn rides in the record's own transform (position = where, rotation[1] =
    // facing) rather than in fields of its own -- see spawnFromRecords().
    {
      id: uuid(),
      kind: 'world-spawn',
      createdAt: Date.now(),
      transform: {
        position: [layout.spawn.x || 0, 0, layout.spawn.z || 0],
        rotation: [0, layout.spawn.yaw || 0, 0],
        scale: [1, 1, 1],
      },
    },
    ...[...layout.items, ...trail].map((item) => toRecord(item, groundHeightAt)),
  ];
  // The way back to the fair. Behind a student as they arrive, so that turning round is finding it, in the ten
  // main worlds and in My World, which are the ones the Pavilion's own portals go to.
  if (HUB_SPOKES.has(name)) {
    const [x, z] = layout.home || arrivalSpots(layout.spawn).home;
    records.push(toRecord(prop('walk-portal', x, z, {
      y: layout.trail?.floorAt?.(x, z) || 0,
      rotY: facing(x, z, layout.spawn.x, layout.spawn.z),
      options: { world: 'pavilion', from: name, title: 'The Grand Pavilion', subtitle: 'Walk back to the fair', accent: '#d99a1c' },
    }), groundHeightAt));
  }

  // Every world's intro: an Edusim Stage near the spawn that plays as the student arrives
  // (src/stages3d/intros.js). A world with no spot in that table simply has none.
  const intro = introRecord(name, { label: preset.label, spawn: layout.spawn, groundHeightAt, ...(layout.intro === undefined ? {} : { at: layout.intro }) });
  if (intro) records.push(intro);

  return { records, spawn: layout.spawn, label: preset.label };
}
