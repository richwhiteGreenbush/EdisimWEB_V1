// What the Social Media Studio's "Model Museum" template films: a hall a student could really
// build, filled from the Model Database. A new museum video is a new entry in this table and
// nothing else (see .claude/skills/edusim-marketing-video/SKILL.md).
//
// A title comes from the catalogue at render time, so it can never disagree with the card a
// viewer then finds in the panel. `year` and `line` are written here because a lower third has
// room for six words, and tools/check-studio-collections.mjs holds every `year` to the card's own
// text, the same rule as the world facts in StudioScripts.js: captions that go out to thousands
// of strangers are the last place to invent a number.
//
// Coordinates are feet in the hall's own frame: x is across (0 is the aisle, + is on the right
// walking in), z runs from the door (0) to the back wall (`hall.length`). `y` is feet above the
// floor, for something hung. The door faces the sun, so the right-hand third of the hall stands in
// the right wall's shadow: `orbs` are ordinary Light Orbs set against that wall. Against a wall they
// read as lamps, and out in the open against the sky they read as floating balls.
// `face` is a bearing in degrees if the exhibit should not simply turn to the visitor.

export const COLLECTIONS = {
  'science-history': {
    title: 'Science History Museum',
    label: 'Science History Museum',
    world: 'empty',
    music: 'discovery',
    ambience: 'indoor',
    hall: {
      width: 48,
      length: 118,
      height: 27,
      door: 15,
      doorHeight: 15,
      wall: '#f3ecdc',
      accent: '#2f6f8f',
      trim: '#27465c',
      floor: '#c9ad85',
      beam: '#27465c',
      // None over the far end, so the finale has open sky to lift off into.
      beams: [10, 28, 46, 64, 82],
      orbs: [[21.5, 18], [21.5, 34], [21.5, 50], [21.5, 64], [21.5, 88]],
    },
    // The first search in the video, and the exhibit it places. It has to be a word whose real
    // results include the exhibit, and tools/check-studio-collections.mjs checks that it does.
    search: { query: 'telescope', model: 'galileo-telescope', stage: [-2, 36] },
    // Which exhibit gets its Info Sign on camera.
    sign: 'voltaic-pile',
    exhibits: [
      { model: 'archimedes-screw', year: '200s BCE', line: 'Each turn lifts a pocket of water', at: [-15, 16] },
      { model: 'zhang-heng-seismoscope', year: '132', line: 'The first known earthquake detector', at: [15, 18] },
      { model: 'galileo-telescope', year: '1609', line: 'Galileo reported four moons of Jupiter', at: [-16, 34] },
      { model: 'newtons-reflector', year: '1668', line: 'A curved mirror gathers the light', at: [15, 33] },
      { model: 'voltaic-pile', year: '1800', line: 'The first steady electric current', at: [-15, 50] },
      { model: 'darwins-finches', year: '1835', line: 'Beaks suited to different foods', at: [13, 50] },
      { model: 'foucault-pendulum', year: '1851', line: 'It shows that the Earth rotates', at: [0, 56] },
      { model: 'periodic-table', year: '1869', line: 'Mendeleev left gaps for new elements', at: [20.5, 74], wall: true },
      { model: 'wright-flyer', year: '1903', line: '12 seconds and 120 feet', at: [0, 40], y: 17, face: 30 },
      { model: 'goddard-rocket', year: '1926', line: 'The first liquid-fueled rocket', at: [-15, 76] },
      { model: 'sputnik-1', year: '1957', line: 'The first artificial satellite', at: [14, 94] },
      { model: 'lunar-module', year: '1969', line: 'Twelve astronauts landed on the Moon', at: [0, 104] },
    ],
    // The walk at the end, in order, and which exhibit ends the video with a program.
    tour: ['archimedes-screw', 'galileo-telescope', 'foucault-pendulum', 'wright-flyer', 'lunar-module'],
    finale: 'lunar-module',
  },
};

export const DEFAULT_COLLECTION = 'science-history';

export function collectionById(id) {
  return COLLECTIONS[id] || COLLECTIONS[DEFAULT_COLLECTION];
}
