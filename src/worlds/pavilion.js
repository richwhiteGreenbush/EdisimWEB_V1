import { prop, model, block, shape, built, stage, facing, browserStation } from './kit.js';
import { HALL, CHORD, around, inward } from '../props/pavilion/plan.js';
import { WHEEL_HUB_Y } from '../props/MidwayProps.js';
import { wheelProgram } from '../props/MidwayPrograms.js';

// THE GRAND PAVILION -- where Edusim starts (per Rich, 2026-12-27).
//
// A world's fair with the ten main worlds as its exhibits. A student arrives on the fair's avenue facing the
// great hall. Inside, the ten stand round Hazel the owl in a ring, each with a portal to walk into, and stop
// numbers 1 to 10 are the worlds' own order everywhere else (EWD_MAIN_WORLDS). The avenue's booths are what
// Edusim can DO: build, models, draw, light, code, look, stage and share. Each shows the menu's own button.
//
// North is -Z. The hall stands at C; everything in it is a bearing round its middle, 0 being the way in.
const C = { x: 0, z: -40 };
const BAY = 30; // degrees from one bay to the next
const VIEW = 45; // feet from the middle to where a stop stands
const GATE_SCALE = 1.3;
const SPAWN = { x: 0, z: 150, yaw: 0 };

// ONE TABLE for the ten: portal, mural, banner, floor, glass, map and the little worlds over Hazel's hat.
export const SHOWCASES = [
  { world: 'park', title: 'The Park', icon: '🌳', accent: '#3da35d', look: 'Look for the bear dens, the bandstand, and the geese on the pond. Something under the water is behind the nature centre.' },
  { world: 'dinosaur', title: 'Dinosaur Island', icon: '🦖', accent: '#d9822b', look: 'Look for a T. rex as long as a bus, a nest that is hatching, and a volcano that is still smoking.' },
  { world: 'mars', title: 'On Mars', icon: '🔴', accent: '#d1452f', look: 'Look for a dome you can walk into, a greenhouse on a planet with no soil, and a rover already on its rounds.' },
  { world: 'moon', title: 'The Moon', icon: '🌕', accent: '#6b7a99', look: 'Look for the lander, the buggy, footprints that never blow away, and the Earth hanging in a black sky.' },
  { world: 'library', title: 'The Library', icon: '📚', accent: '#a8623a', look: 'Look for the reading tree, the biggest book in the building, and a doorway round the back into the past.' },
  { world: 'museum', title: 'The Museum', icon: '🏛️', accent: '#b8972f', look: 'Look for a mobile that never stops moving, a dance made of bronze, and six ways to paint.' },
  { world: 'sea', title: 'Under the Sea', icon: '🐠', accent: '#1597b5', look: 'Look for the shipwreck, the octopus, the eel in the cave, and sharks swimming over your head.' },
  { world: 'voyage', title: 'Fantastic Voyage', icon: '🫀', accent: '#d63f7a', look: 'Look for a beating heart you can walk round, lungs taller than a house, and a very small submarine.' },
  { world: 'bugs', title: 'A Bug’s Life', icon: '🐜', accent: '#7ab02c', look: 'Look for grass as tall as trees, a snail bigger than you, and the way down into the ants’ nest.' },
  { world: 'robots', title: 'Robot Challenge World', icon: '🤖', accent: '#6a55d8', look: 'Look for five robots waiting for five programs, and one giant who waves at everybody.' },
];
const MORE = { world: '@worlds', title: 'More Worlds', icon: '🗺️', accent: '#23877b' };

export default function pavilionLayout() {
  const items = [];
  const add = (...list) => items.push(...list);

  // =====================================================================================================
  // THE HALL
  // =====================================================================================================
  const at = (bearing, r, right = 0) => { const [x, z] = around(bearing, r, right); return [C.x + x, C.z + z]; };
  const tints = ['#dca63c', ...SHOWCASES.map((s) => s.accent), MORE.accent];
  add(prop('pavilion-floor', C.x, C.z, { options: { tints } }));
  add(prop('pavilion-hall', C.x, C.z, { options: { tints } }));
  add(prop('hazel-fountain', C.x, C.z, { options: { worlds: SHOWCASES.map((s) => s.accent), text: 'HELLO! I’M HAZEL' } }));

  // An exhibit in a bay: feet to the right of a student looking at the portal, and feet from the middle.
  // `turn` is from facing them.
  const FLOOR = 0.09;
  const face = (bearing, [x, z]) => facing(x, z, ...at(bearing, VIEW - 6));
  const put = (bearing, name, right, r, { turn = 0, y = 0, ...rest } = {}) => { const p = at(bearing, r, right); add(prop(name, ...p, { rotY: face(bearing, p) + turn, y: FLOOR + y, ...rest })); };
  const show = (bearing, id, right, r, { turn = 0, y = 0, ...rest } = {}) => { const p = at(bearing, r, right); add(model(id, ...p, { rotY: face(bearing, p) + turn, y: FLOOR + y, ...rest })); };
  const stand = (bearing, accent, right, r, radius = 4, height = 1.1, name = '') => put(bearing, 'pavilion-podium', right, r, { options: { radius, height, accent, name } });
  const R = 71, S = 13.6; // the two stands in every bay

  const EXHIBITS = {
    park: (b, a) => {
      stand(b, a, -S, R); put(b, 'flowering-cherry', -S, R, { y: 1.1, scale: 0.52 });
      stand(b, a, S, R); put(b, 'stone-fountain', S, R, { y: 1.1, noShadow: true, options: { radius: 3.5 } });
      put(b, 'flower-bed', -S, 63.4, { scale: 0.62 });
    },
    dinosaur: (b, a) => {
      stand(b, a, S, R, 4.4, 1.1, 'Tyrannosaurus rex'); show(b, 'tyrannosaurus-rex', S, R + 1.5, { y: 1.1, scale: 0.92, square: true, turn: -Math.PI / 2 + 0.32, noShadow: true });
      stand(b, a, -S, R, 4.2, 0.8); put(b, 'fern-patch', -S, R + 1, { y: 0.8, scale: 0.6 }); put(b, 'dino-hatchling', -S + 1.2, R - 1.6, { y: 0.8, scale: 2.1, turn: 0.5, noShadow: true }); put(b, 'dino-hatchling', -S - 1.8, R - 0.4, { y: 0.8, scale: 1.6, turn: -0.7, noShadow: true });
      put(b, 'tree-fern', -S - 3.4, 77.6, { scale: 0.85 });
    },
    mars: (b, a) => {
      stand(b, a, S, R, 5.2, 0.9); put(b, 'mars-rover', S, R, { y: 0.9, scale: 0.86, turn: 0.5, noShadow: true });
      stand(b, a, -S, R); put(b, 'scout-copter', -S, R, { y: 1.1, scale: 0.9 });
      put(b, 'mars-rocks', -S, 78.4, { scale: 0.55 });
    },
    moon: (b, a) => {
      stand(b, a, S, R, 5.2, 0.9, 'Lunar Module'); show(b, 'lunar-module', S, R, { y: 0.9, scale: 0.36, noShadow: true });
      stand(b, a, -S, R); put(b, 'astronaut', -S + 0.6, R - 0.4, { y: 1.1, scale: 1.2, noShadow: true }); put(b, 'lunar-flag', -S - 2.2, R + 1.4, { y: 1.1, scale: 1.05 });
    },
    library: (b, a) => {
      stand(b, a, S, R, 4.4, 1.1); put(b, 'library-big-book', S, R + 0.6, { y: 1.1, scale: 0.95 });
      stand(b, a, -S, R, 4, 1.1); put(b, 'library-stone-owl', -S, R, { y: 1.1, scale: 1.15 });
    },
    museum: (b, a) => {
      stand(b, a, S, R, 4, 1.5); put(b, 'sculpture-knot', S, R, { y: 1.5, scale: 1.5 });
      stand(b, a, -S, R, 4, 1.5); put(b, 'sculpture-rings', -S, R, { y: 1.5, scale: 1.5 });
    },
    sea: (b, a) => {
      stand(b, a, S, R, 4.4, 0.8); put(b, 'coral-garden', S, R, { y: 0.8, scale: 0.55 }); put(b, 'green-turtle', S - 1, R - 1, { y: 8.4, scale: 1.25, turn: 1.1, motion: { kind: 'bob', speed: 0.6 } });
      stand(b, a, -S, R, 4.2, 0.8); put(b, 'coral-colony', -S, R + 1, { y: 0.8, scale: 1.1 }); show(b, 'reef-shark', -S, R - 1, { y: 9, scale: 1.25, turn: -0.4, motion: { kind: 'bob', speed: 0.4 } });
      put(b, 'jellyfish-drift', -S - 1, 77, { y: 5, scale: 0.7 });
    },
    voyage: (b, a) => {
      stand(b, a, S, R, 3.8, 1.5, 'Human heart'); show(b, 'human-heart', S, R, { y: 1.5, scale: 1.2, noShadow: true });
      stand(b, a, -S, R, 4.4, 1.1); put(b, 'micro-sub', -S, R, { y: 1.1, scale: 0.86, turn: 0.75, noShadow: true });
    },
    bugs: (b, a) => {
      stand(b, a, S, R, 4.6, 0.8); put(b, 'grasshopper', S, R + 1, { y: 0.8, scale: 0.62, turn: 0.6 });
      stand(b, a, -S, R, 4, 0.8); put(b, 'giant-mushroom', -S + 0.6, R + 0.6, { y: 0.8, scale: 1.25 }); put(b, 'giant-mushroom', -S - 2.3, R - 1, { y: 0.8, scale: 0.6, options: { seed: 5 } });
      put(b, 'bumble-bee', -S + 2, R - 4, { y: 7.6, scale: 1.3 });
    },
    robots: (b, a) => {
      stand(b, a, S, R, 4, 1.1, 'Press my arrow');
      put(b, 'robot', S, R, { y: 1.1, options: { seed: 21, skin: 'cyan' }, noShadow: true, programIdle: true, homeFromRecord: true, program: [block('say', { text: 'Watch this!' }), block('repeat', { count: 2 }, [block('repeat', { count: 45 }, [block('rotate', { degrees: 8 })]), block('moveUp', { feet: 1.5 }), block('wait', { seconds: 0.3 }), block('moveUp', { feet: -1.5 }), block('wait', { seconds: 0.2 })])] });
      stand(b, a, -S, R, 4, 1.1); put(b, 'gear-pylon', -S, R, { y: 1.1, programQuiet: true, program: [block('forever', {}, [block('rotate', { degrees: -0.8 })])] });
    },
    '@worlds': (b, a) => {
      put(b, 'fair-departures', S + 0.6, R + 1, { options: { accent: a, places: ['Ancient Egypt', 'The Solar System', 'Alice in Wonderland', 'Volcanoes & Rocks', 'The Butterfly Garden', 'Space Station Survival', 'The Colosseum', 'Inside a Twister'] } });
      stand(b, a, -S, R, 4, 1.1); put(b, 'library-globe', -S, R, { y: 1.1, scale: 1.5, programQuiet: true, program: [block('forever', {}, [block('rotate', { degrees: 0.6 })])] });
    },
  };

  const stops = [];
  [...SHOWCASES, MORE].forEach((s, i) => {
    const bearing = (i + 1) * BAY, rotY = inward(bearing), number = i < 10 ? i + 1 : null;
    add(prop('pavilion-mural', ...at(bearing, CHORD - 0.3), { rotY, options: { scene: s.world.replace('@', ''), title: s.title, accent: s.accent, number } }));
    add(prop('walk-portal', ...at(bearing, HALL.gate), { rotY, y: 0.06, scale: GATE_SCALE, options: { world: s.world, title: s.title, accent: s.accent, number, ...(i < 10 ? {} : { subtitle: 'Choose from them all' }) } }));
    EXHIBITS[s.world](bearing, s.accent);
    if (s.look) put(bearing, 'info-placard', -13.4, 61, { options: { width: 2.8, eyebrow: `WORLD ${number}`, title: s.title, body: s.look, accent: s.accent } });
    stops.push({ title: s.title, icon: s.icon, color: s.accent, view: [...at(bearing, VIEW), ...at(bearing, HALL.gate), 9.5], post: at(bearing, 61, 14), pin: at(bearing, HALL.gate) });
  });
  stops[0].via = [[0.6, 139], [-9, 129.5], [-19, 122], [-20, 74], [-8, 60], [0, 46], [0, 20]];

  // =====================================================================================================
  // THE AVENUE
  // =====================================================================================================
  add(prop('fair-avenue', 0, 120, { options: { banners: SHOWCASES.map(({ title, accent }, i) => ({ title, accent, number: i + 1 })) } }));
  add(prop('fair-gate', 0, 187.5, { rotY: Math.PI }));

  // `side` 1 is on the right of a student looking at the hall.
  const BOOTHS = {
    build: { side: 1, z: 90, title: 'Builders’ Yard', icon: '🧱', accent: '#e2672c', roof: 'tent', menu: 'build', button: 'Build', tint: '#ffc46b', steps: ['Press Build and choose a shape. It lands in front of you.', 'Press its hammer to stretch it, turn it and colour it.', 'Join your shapes, then make them into one model.'] },
    models: { side: 1, z: 114, title: 'Model Emporium', icon: '🧸', accent: '#2f78c4', roof: 'dome', menu: 'models', button: 'Models', tint: '#a3d0ff', steps: ['Press Models. There are hundreds, from atoms to cities.', 'Type what you want, like “whale” or “castle”.', 'Press Place it. Then walk all the way round it.'] },
    draw: { side: 1, z: 138, title: 'The Paint Tent', icon: '🎨', accent: '#c93a72', roof: 'bell', menu: 'draw', button: 'Draw', tint: '#ffc46b', steps: ['Press Build, then Draw. Paint any shape you like.', 'Press the button and it puffs up into a 3D balloon!', 'My file, beside it, brings in your own picture.'] },
    light: { side: -1, z: 162, title: 'Palace of Light', icon: '💡', accent: '#4b3f9e', roof: 'onion', menu: 'orb', button: 'Light', tint: '#ffc46b', steps: ['Press Build, then Light, to hang a glowing lamp.', 'Click a lamp and pick Color to change it.', 'Press Look and slide the Sun to bring on the night.'] },
    code: { side: -1, z: 138, title: 'The Code Works', icon: '⚙️', accent: '#1f8a70', roof: 'crown', menu: 'hand', button: 'Program', tint: '#8fe0b5', steps: ['Click anything in any world, then choose Program.', 'Snap blocks together: move, turn, say, repeat.', 'Press Save & Play. It does what you told it to!'] },
    look: { side: -1, z: 114, title: 'The Lookout', icon: '🔭', accent: '#2d8fc9', roof: 'bell', menu: 'look', button: 'Look', tint: '#cdb8ff', steps: ['Press Look, then Fly, and go up over the fair.', 'Be an Ant or a Giant, then come back to being Me.', 'Take a Photo, or put on a VR headset.'] },
    stage: { side: -1, z: 90, title: 'The Little Theatre', icon: '🎭', accent: '#b52f3f', roof: 'tent', menu: 'stage', button: '2D Stage', tint: '#ffc46b', steps: ['Press Build, then 2D Stage, to make a game or a story.', 'Bring it back as a stage you can play in 3D.', 'Web page and YouTube hang a real screen in your world.'] },
    share: { side: -1, z: 66, title: 'The Post Office', icon: '💌', accent: '#2c5fa8', roof: 'dome', menu: 'share', button: 'Share', tint: '#ffb3cf', steps: ['Press Save to keep your world as a file.', 'Press More to open it again, on any computer.', 'Press Share to make a link. Ask a grown-up first.'] },
  };
  const X = 41.5; // from the middle of the avenue to the middle of a booth
  const inBooth = (key, right, ahead) => { const { side, z } = BOOTHS[key]; return [side * (X - ahead), z + side * right]; }; // as seen from the avenue
  const boothTurn = (key) => (BOOTHS[key].side > 0 ? -Math.PI / 2 : Math.PI / 2);
  const place = (key, name, right, ahead, { turn = 0, y = 0.26, ...rest } = {}) => add(prop(name, ...inBooth(key, right, ahead), { rotY: boothTurn(key) + turn, y, ...rest }));
  const placeModel = (key, id, right, ahead, { turn = 0, y = 0.26, ...rest } = {}) => add(model(id, ...inBooth(key, right, ahead), { rotY: boothTurn(key) + turn, y, ...rest }));
  const order = ['build', 'models', 'draw', 'light', 'code', 'look', 'stage', 'share'];
  for (const key of order) {
    const b = BOOTHS[key];
    add(prop('fair-booth', b.side * X, b.z, { rotY: boothTurn(key), options: { name: b.title, icon: b.menu, button: b.button, tint: b.tint, steps: b.steps, accent: b.accent, roof: b.roof } }));
    stops.push({ title: b.title, icon: b.icon, color: b.accent, view: [b.side * 17.4, b.z, b.side * X, b.z, 7], post: [b.side * 32.6, b.z + b.side * 12], pin: [b.side * X, b.z] });
  }

  // --- Build: three pieces waiting for a hammer, and a rocket that was five of them ---------------------------
  add(shape('cube', ...inBooth('build', -5.4, 10.4), { color: '#ffd23c' }));
  add(shape('cylinder', ...inBooth('build', 0, 11.4), { color: '#e0455f' }));
  add(shape('sphere', ...inBooth('build', 5.4, 10.4), { color: '#3d8bf2' }));
  add(built([
    { shape: 'cylinder', color: '#f4f6fa', position: [0, 3.6, 0], size: [1.1, 2.6, 1.1] },
    { shape: 'sphere', color: '#e0455f', position: [0, 6.2, 0], size: [1.1, 1.9, 1.1] },
    { shape: 'cube', color: '#e0455f', position: [0, 1.5, 0], size: [2.1, 0.85, 0.12] },
    { shape: 'cube', color: '#e0455f', position: [0, 1.5, 0], size: [0.12, 0.85, 2.1] },
    { shape: 'sphere', color: '#3d8bf2', position: [0, 4.8, 0.92], size: [0.45, 0.45, 0.3] },
    { shape: 'cylinder', color: '#5b6472', position: [0, 0.6, 0], size: [0.7, 0.6, 0.7] },
  ], ...inBooth('build', 7.2, 1.6), {
    y: 0.26, rotY: boothTurn('build'), objectName: 'rocket', programIdle: true, homeFromRecord: true,
    program: [block('say', { text: '3... 2... 1...' }), block('wait', { seconds: 1.5 }), block('repeat', { count: 90 }, [block('moveUp', { feet: 0.5 })]), block('wait', { seconds: 1 }), block('goHome')],
  }));
  add(built([
    { shape: 'cube', color: '#fff3d6', position: [0, 1.4, 0], size: [1.6, 1.4, 1.5] },
    { shape: 'cube', color: '#d1495b', position: [0, 2.8, 0], size: [1.27, 1.27, 1.48], turn: [0, 0, Math.PI / 4] },
    { shape: 'cube', color: '#7a4a2a', position: [0, 0.95, 1.5], size: [0.42, 0.95, 0.08] },
    { shape: 'cube', color: '#a3d0ff', position: [1, 1.7, 1.5], size: [0.32, 0.4, 0.08] },
    { shape: 'cube', color: '#a3d0ff', position: [-1, 1.7, 1.5], size: [0.32, 0.4, 0.08] },
  ], ...inBooth('build', -7, 1.4), { y: 0.26, rotY: boothTurn('build') + 0.3 }));
  // And somewhere empty to do it in.
  {
    const x = X - 4, z = 66;
    add(prop('walk-portal', x, z, { rotY: -Math.PI / 2, y: 0.05, options: { world: 'empty', title: 'My World', subtitle: 'An empty field to build in', accent: '#e2672c' } }));
  }

  // --- Models: four of the hundreds ------------------------------------------------------------------------------
  placeModel('models', 'empire-state-building', -7.2, 1.4, { scale: 0.5, square: true });
  placeModel('models', 'grain-windmill', 7, 1.4, { scale: 0.42 });
  placeModel('models', 'dairy-cow', -5.6, 9.8, { scale: 0.62, noShadow: true });
  placeModel('models', 'monarch-butterfly', 5.6, 9.6, { scale: 0.8, y: 1.6, motion: { kind: 'bob', speed: 1 } });

  // --- Draw: a painting, and what became of it ----------------------------------------------------------------------
  placeModel('draw', 'artists-easel', -6.8, 1.6, { scale: 1.15, noShadow: true });
  place('draw', 'chalk-sun', 8.4, 9.4, { y: 3.4, scale: 0.6, motion: { kind: 'bob', speed: 0.7 } });
  place('draw', 'chalk-puppy', -6, 9.6, { scale: 2, turn: 0.7 });
  place('draw', 'chalk-house', 7.4, 1.6, { scale: 0.42 });
  place('draw', 'chalk-butterfly', -9, 11.4, { y: 4.4, scale: 1.7, motion: { kind: 'bob', speed: 1 } });

  // --- Light: lamps in a dark tent, and the Sun's own dial --------------------------------------------------------------
  add({ kind: 'light-orb', color: '#e0455f', x: inBooth('light', -6.6, 2)[0], z: inBooth('light', -6.6, 2)[1], y: 7.4 });
  add({ kind: 'light-orb', color: '#3d8bf2', x: inBooth('light', 6.6, 2)[0], z: inBooth('light', 6.6, 2)[1], y: 7.4 });
  place('light', 'mood-crystal', 0, 9.6, { scale: 0.9, programQuiet: true, program: [block('forever', {}, ['#e0455f', '#f2a541', '#ffd23c', '#35a56f', '#3d8bf2', '#8a5cf5'].flatMap((color) => [block('changeColor', { color }), block('wait', { seconds: 0.8 })]))] });
  placeModel('light', 'glass-prism', 7, 9.6, { scale: 0.55 });
  place('light', 'code-spinner', -7, 9.6, { scale: 0.5, programQuiet: true, program: [block('forever', {}, [block('rotate', { degrees: 2 })])] });

  // --- Code: one robot already running, one waiting, and the micro:bit --------------------------------------------------------
  placeModel('code', 'helper-robot', -7.4, 6.6, { scale: 0.8, objectName: 'pixel', homeFromRecord: true, program: [block('forever', {}, [block('repeat', { count: 4 }, [block('glide', { feet: 4, seconds: 1.2 }), block('repeat', { count: 15 }, [block('rotate', { degrees: 6 })])]), block('say', { text: 'I am a program!' }), block('wait', { seconds: 1.5 })])] });
  place('code', 'wind-up-toy', 7, 1.8, { scale: 0.7, objectName: 'byte', programIdle: true, homeFromRecord: true, program: [block('say', { text: 'Hello! You pressed my arrow.' }), block('repeat', { count: 36 }, [block('rotate', { degrees: 10 })]), block('say', { text: 'Now click me and change my program.' })] });
  place('code', 'mb-giant-microbit', 6.4, 10.2, { scale: 0.42, turn: -0.2 });
  place('code', 'gear-pylon', -7.6, 0.4, { scale: 0.52, programQuiet: true, program: [block('forever', {}, [block('rotate', { degrees: 0.8 })])] });

  // --- Look: how tall an ant is, a telescope, and a balloon to go up in ---------------------------------------------------------
  place('look', 'fair-height-post', -12, 6.4, { y: 0 });
  placeModel('look', 'galileo-telescope', 6.6, 9, { scale: 0.85, noShadow: true });
  for (const [x, z, y, scale, seed, hue, speed] of [[-80, 132, 42, 1.3, 51, 0xf2545b, 0.35], [84, 150, 34, 1.2, 7, 0xffc93c, 0.45], [-150, 66, 70, 1.5, 4, 0x8a5cf5, 0.3], [70, 20, 96, 1.2, 12, 0x3dbb7a, 0.4]]) add(prop('hot-air-balloon', x, z, { y, scale, options: { seed, hue }, motion: { kind: 'bob', speed } }));

  // --- Theatre ------------------------------------------------------------------------------------------------------------------------

  add(stage('theatre', ...inBooth('stage', 7.4, 9.6), { title: 'Catch the Coins, a game to play', rotY: boothTurn('stage') - 0.5, y: 0.1 }));

  // --- Post office -----------------------------------------------------------------------------------------------------------------------
  placeModel('share', 'delivery-drone', -6.4, 8, { scale: 0.8, motion: { kind: 'bob', speed: 0.8 } });
  place('share', 'nb-mailbox', 6, 9.6, { scale: 1.5, turn: 0.2 });
  place('share', 'supply-crate', 6.8, 1.6, { scale: 0.7, turn: 0.4 });

  // =====================================================================================================
  // THE SKYLINE: three things that world's fairs gave the world
  // =====================================================================================================
  add(prop('fair-tower', -120, 44, { rotY: 0.55 }));
  const FERRIS = [124, 40], fy = facing(...FERRIS, SPAWN.x, SPAWN.z);
  add(prop('mw-ferris-frame', ...FERRIS, { rotY: fy }));
  add(prop('mw-ferris-wheel', ...FERRIS, { rotY: fy, y: WHEEL_HUB_Y, noShadow: true, programQuiet: true, program: wheelProgram() }));

  const placard = (x, z, options) => add(prop('info-placard', x, z, { rotY: facing(x, z, x * 0.5, SPAWN.z), y: 0.06, options: { width: 2.8, accent: '#b8862c', ...options } }));
  placard(-14, 177, { eyebrow: 'LONDON, 1851', title: 'A palace made of glass', body: 'The Great Exhibition was held in a hall with so much glass that people called it the Crystal Palace. The dome in front of you is built the same way: iron ribs, with glass between them.' });
  placard(-21, 175.5, { eyebrow: 'PARIS, 1889', title: 'A tower for a fair', body: 'The Eiffel Tower was the way in to a world’s fair. It was meant to stand for 20 years. It is still there.' });
  placard(14, 177, { eyebrow: 'CHICAGO, 1893', title: 'The first Ferris wheel', body: 'George Ferris built a wheel 264 feet tall for the World’s Columbian Exposition. It had 36 cars, and each one was big enough for 60 people.' });

  // Trees round it all.
  const cherry = (x, z, scale, seed) => add(prop('flowering-cherry', x, z, { scale, rotY: seed * 1.7 }));
  const shade = (x, z, scale, seed) => add(prop('shade-tree', x, z, { scale, rotY: seed * 2.1, options: { seed, ...(Math.hypot(x - SPAWN.x, z - SPAWN.z) > 95 ? { detail: 'far' } : {}) } }));
  [[-58, 78], [-59, 104], [-58, 150], [58, 78], [59, 104], [58, 128]].forEach(([x, z], i) => cherry(x, z, 0.9 + (i % 3) * 0.12, i + 1));
  [[-76, 96], [-82, 158], [-50, 186], [50, 186], [80, 104], [78, 168], [-104, 100], [104, 122], [-34, 190], [34, 190], [-118, -10], [120, -14], [-108, -96], [106, -98]].forEach(([x, z], i) => shade(x, z, 1.05 + (i % 4) * 0.16, i + 3));
  for (const s of [-1, 1]) for (const [x, z] of [[40, 50], [47, 45], [54, 40]]) add(prop('garden-cypress', s * x, z, { scale: 0.95 }));
  add(prop('bird-flock', 0, 60, { options: { count: 14, radius: 70, height: 96, seed: 8 } }));

  add(...browserStation(13, 147.5, { faceX: SPAWN.x, faceZ: SPAWN.z }));

  stops[11].via = [...(stops[11].via || []), [0, 14], [0, 40], [6, 58], [17, 66]];
  stops[14].via = [[23, 152], [15, 163], [0, 166]];
  return {
    theme: 'pavilion',
    spawn: SPAWN,
    items,
    trail: {
      title: 'The Grand Pavilion',
      surface: false,
      posts: 'white',
      floorAt: () => 0.08,
      ground: '#a5d183',
      features: [
        { x: C.x, z: C.z, r: 88, color: '#efe3c8' },
        { x: C.x, z: C.z, r: 54, color: '#c9485a' },
        { x: C.x, z: C.z, r: 45, color: '#efe3c8' },
        { x: C.x, z: C.z, r: 14, color: '#7fcbd8' },
        { x: 0, z: 120, w: 62, d: 132, color: '#ecdcb8' },
        { x: 0, z: 97, w: 18, d: 54, color: '#7fcbd8' },
        ...order.map((k) => ({ x: BOOTHS[k].side * X, z: BOOTHS[k].z, w: 13, d: 20, color: BOOTHS[k].accent })),
      ],
      loop: true,
      via: [[-23, 76], [-23.5, 126], [-17, 142], [-7, 150]],
      stops,
    },
  };
}
