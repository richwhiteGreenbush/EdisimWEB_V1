import { prop, model, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';
import { seededRandom } from '../PropKit.js';

// ---------------------------------------------------------------------------
// A Bug's Life
// ---------------------------------------------------------------------------

// A garden at the height of an ant, walked as a loop round the ant hill: the nest cut open, a ladybird on a leaf, one
// drop of water, bee balm, a web, a ring of toadstools, a monarch's corner, and a dropped picnic.
//
// It is also a WORKSHOP, with five things to build and five to program, each beside what it is about. So every stop
// with a board keeps an open circle about 25ft across in front of it: a new piece lands 10ft ahead of the student and
// the next ones spiral out from there. Anything put inside that circle is something to build round.
const CLAY = '#b0713a', LEAF = '#5f9a3a', ROSE = '#d2456a', PLUM = '#7a4fa8', SKY = '#3f8fc0', GOLD = '#d99a26', RED = '#cf3a2c';

const STOPS = [
  { title: 'The Ant Hill', icon: '🐜', color: CLAY, view: [0, 84, 0, 30, 8], post: [6.5, 71] },
  { title: 'Inside the Nest', icon: '🥚', color: GOLD, view: [-66, 54, -106, 12.6, 12], via: [[-38, 82]] },
  { title: 'Ladybird Leaf', icon: '🐞', color: RED, view: [-86, -20, -124, -46, 6], via: [[-90, 18]] },
  { title: 'One Drop of Water', icon: '💧', color: SKY, view: [-54, -80, -76, -114, 6], via: [[-82, -56]] },
  { title: 'Bee Balm', icon: '🐝', color: ROSE, view: [2, -98, 4, -136, 18] },
  { title: 'The Web', icon: '🕸️', color: PLUM, view: [50, -86, 78, -120, 18] },
  { title: 'Toadstool Ring', icon: '🍄', color: RED, view: [88, -48, 124, -68, 9] },
  { title: 'Butterfly Corner', icon: '🦋', color: GOLD, view: [100, 2, 138, -4, 14] },
  { title: 'The Picnic', icon: '🧺', color: LEAF, view: [114, 56, 80, 36, 5], via: [[114, 28]] },
];
// Where two boards flank a stop, its number stands between them: 20ft on and a little to the right.
for (const i of [1, 2, 8]) { const s = STOPS[i], [x, z, lx, lz] = s.view, l = Math.hypot(lx - x, lz - z), dx = (lx - x) / l, dz = (lz - z) / l; s.post = [x + dx * 20 - dz * 6.5, z + dz * 20 + dx * 6.5]; }
const HOME = [[98, 92], [54, 128], [18, 140]];
const SPAWN = { x: 0, z: 126 };

export default function bugsLayout() {
  const items = [];

  // `ahead` and `right` are feet from a stop, looking the way it looks. Everything at a stop faces the stop.
  const from = (n, ahead, right) => {
    const [x, z, lx, lz] = STOPS[n - 1].view, l = Math.hypot(lx - x, lz - z), dx = (lx - x) / l, dz = (lz - z) / l;
    return [x + dx * ahead - dz * right, z + dz * ahead + dx * right];
  };
  const toward = (n, x, z) => facing(x, z, STOPS[n - 1].view[0], STOPS[n - 1].view[1]);
  const placard = (n, ahead, right, eyebrow, title, accent, body) => {
    const [x, z] = from(n, ahead, right);
    items.push(prop('info-placard', x, z, { rotY: toward(n, x, z), options: { eyebrow, title, accent, body } }));
  };
  const CARD = { width: 10.5, height: 8.4, postHeight: 11.5 };
  const build = (n, ahead, right, options) => {
    const [x, z] = from(n, ahead, right);
    items.push(prop('tutorial-board', x, z, { rotY: toward(n, x, z), options: { kicker: '🔨  BUILD IT', ...options, ...CARD } }));
  };
  const code = (n, ahead, right, options) => {
    const [x, z] = from(n, ahead, right);
    items.push(activity(x, z, { rotY: toward(n, x, z), ...options }));
  };

  // --- 1. The ant hill -------------------------------------------------------------------------------
  items.push(prop('ant-hill', 0, 0, { options: { radius: 44, height: 28, seed: 11 } }));
  // Out of the door with nothing, round the picnic, and home with something. Every ant steps.
  items.push(prop('ant-line', 0, 0, {
    options: {
      points: [[-1.4, 27], [-1.4, 38], [-1, 47], [5, 54], [17, 57], [33, 55.5], [50, 48, 0.1], [63, 42.5, 0.4], [70, 38.5, 0.45], [67.5, 34.5, 0.45], [59, 38.5, 0.35], [48, 43.5, 0.1], [32, 51], [18, 52.5], [8, 49.5], [3, 44], [1.6, 37], [1.6, 27]],
      count: 15, length: 5.2, speed: 4.4, load: 0.47, seed: 5,
    },
  }));
  // The one to program: it faces a seed that is exactly far enough away.
  items.push(prop('ant', -7, 61, { rotY: facing(-7, 61, -39.5, 51), options: { length: 5.8, seed: 31 } }));
  items.push(prop('food-item', -44, 49.6, { rotY: 0.6, options: { kind: 'seed', size: 7, seed: 21 } }));
  items.push(prop('ant', 9.5, 45, { rotY: 0.5, options: { length: 6.8, soldier: true, color: 0x5a2c14, seed: 61 } }));
  code(1, 17, -16.8, {
    number: 1, accent: '#c48a3a',
    title: 'The forager’s round trip',
    target: 'Click the ant in front of the hill, facing the striped seed → Program.',
    steps: [
      moveStep('move forward 34 feet'),
      ctrlStep('wait 1 seconds'),
      lookStep('say found it'),
      ctrlStep('wait 2 seconds'),
      moveStep('go back to start'),
    ],
    tip: 'Go back to start puts it exactly where it began — position, turn and size, all at once. It is the undo button for a program that has wandered off, and it is worth knowing before you need it.',
  });
  build(1, 23, 24, {
    number: 1, title: 'Build a worker ant', accent: '#a8541f',
    intro: 'Press Build. Every piece lands in front of you — click the hammer above it. Look at a real ant side-on first: three parts, and a waist you could snap.',
    steps: [
      { lead: 'Gaster', text: 'A Sphere stretched into an egg, lying on its side. This is the big rear end.' },
      { lead: 'The waist', text: 'A Cylinder squashed very thin and very short, in front of it. Make it thinner than you think — this is the bit that makes it an ant.' },
      { lead: 'Middle and head', text: 'A Sphere for the middle, a smaller Sphere in front for the head, and two tiny Spheres on the sides of the head for eyes.' },
      { lead: 'Six legs', text: 'A Cylinder squashed to a rod. Three a side, and ALL SIX on the middle part only — never on the gaster.' },
      { lead: 'Antennae', text: 'Two more rods, bent at the elbow: one going up and out, a shorter one angled off the end of it.' },
    ],
    tip: 'Three parts and six legs is an insect. Two parts and eight legs is a spider. Get the waist and the elbowed antennae and everyone will know what you built.',
  });
  items.push(prop('info-placard', 14.5, 60.5, {
    rotY: toward(1, 14.5, 60.5),
    options: {
      eyebrow: 'Nobody is in charge', title: 'How a colony decides', accent: '#5f9a6a',
      body: 'There is no leader. An ant that finds food walks home laying a scent trail, and other ants that cross it follow it and lay more. A short route gets walked more often, so it gets stronger faster — and the colony ends up using the shortest path without a single ant ever comparing two routes. The queen gives no orders at all; she lays eggs.',
    },
  }));

  // --- 2. The nest ----------------------------------------------------------------------------------
  items.push(prop('nest-cutaway', -110, 17, { rotY: toward(2, -110, 17), options: { width: 46, height: 30, depth: 4, seed: 13 } }));
  placard(2, 36, 11.5, 'Cut through the nest', 'Who lives where', '#8a6f4a',
    'The brood is kept near the top where the sun warms the soil, and workers carry the eggs up and down through the day to keep them at the right temperature. The seed store is in the middle. The queen is deep down, and she is the only one laying — every worker you can see is her daughter. The rubbish heap is kept as far from the food as the nest allows.');
  // A scent trail along a circle of 68.8ft round the hill: the circle that `forward 6, rotate 5` walks.
  scentTrail(items);
  code(2, 23, 18, {
    number: 2, accent: '#4c97ff',
    title: 'Follow the scent trail',
    target: 'Click the ant at the start of the glowing dots → Program.',
    steps: [
      ctrlStep('repeat 22 times'),
      moveStep('move forward 6 feet', 1),
      moveStep('rotate 5 degrees', 1),
      ctrlStep('wait 0.1 seconds', 1),
    ],
    tip: 'A little forward and a little turn, over and over, draws a curve — which is exactly the shape of the trail. Make the rotate bigger and the curve gets tighter. Make it 0 and the ant walks straight off the edge of the trail.',
  });
  build(2, 23, -18, {
    number: 2, title: 'A grain store', accent: '#8a6f2a',
    intro: 'The colony keeps its seeds in a dry chamber. Build one, then park a food item inside it.',
    steps: [
      { lead: 'Floor', text: 'A Cube squashed flat and stretched wide. Everything else stands on this.' },
      { lead: 'Three walls', text: 'A Cube stretched tall and thin. One at the back, one each side. Leave the fourth side open as a doorway.' },
      { lead: 'Roof', text: 'A Pyramid, stretched to overhang the walls. Lift it with the green ball until it sits on top of them.' },
      { lead: 'A step at the door', text: 'A short Cylinder laid on its side, so an ant can get in with a seed.' },
      { lead: 'Connect, then Render', text: 'Connect the walls to the floor and the roof to the walls, then Render Model.' },
    ],
    tip: 'A piece you have lifted keeps its height when you slide it sideways, so raise the roof once and then line it up. That is the whole reason the green handle exists.',
  });

  // --- 3. The ladybird's leaf ------------------------------------------------------------------------
  items.push(prop('fallen-leaf', -120.2, -45.2, { rotY: 0.25, options: { length: 46, color: 0xa8742e, seed: 45, flat: true } }));
  items.push(prop('ladybird', -118.2, -45.2, { y: 2.85, rotY: toward(3, -118.2, -45.2) + 0.5, options: { length: 19, spots: 7, seed: 7 } }));
  {
    const [lx, lz] = from(3, 47, 23.5), [sx, sz] = from(3, 47, -19), [ax, az] = from(3, 41, -16.5), [px, pz] = from(3, 44, -24.5);
    items.push(prop('ladybird', lx, lz, { options: { length: 14, spots: 7, seed: 12, roam: 4, color: '#e0761c' } }));
    items.push(prop('aphid-stem', sx, sz, { rotY: toward(3, sx, sz), options: { height: 34, seed: 21 } }));
    items.push(prop('ant', ax, az, { rotY: facing(ax, az, sx, sz), options: { length: 5.5, seed: 79 } }));
    items.push(prop('aphid', px, pz, { rotY: 1.2, options: { length: 2.8, seed: 71 } }));
  }
  items.push(prop('clover', -111, -78, { options: { height: 26, seed: 31, flower: true } }));
  placard(3, 34, -19, 'Farming, fifty million years before us', 'The aphid herd', '#7fb04a',
    'Aphids drink sap and give off a sugary drop called honeydew. Ants stroke them with their antennae to ask for it, carry them to fresh plants, and drive off ladybirds that try to eat them. Some species even take aphid eggs down into the nest for the winter. It is herding, and the aphids are the cattle.');
  code(3, 23, -18, {
    number: 3, accent: '#e0455f',
    title: 'The ladybird takes off',
    target: 'Click the ladybird on the fallen leaf → Program.',
    steps: [
      ctrlStep('repeat 14 times'),
      moveStep('move up by 3 feet', 1),
      moveStep('rotate 20 degrees', 1),
      lookStep('set opacity to 25 %', 1),
      ctrlStep('wait 0.15 seconds', 1),
      moveStep('go back to start'),
    ],
    tip: 'Move up is the one motion block that ignores which way a thing is facing — up is up. Set opacity fades it into the sky without deleting it, and go back to start brings it down again solid. Try taking that last block out and see where it ends up.',
  });
  build(3, 23, 18, {
    number: 3, title: 'A ladder to the leaf', accent: '#5f7a2a',
    intro: 'A fallen leaf is a floor from down here. Build something to get up onto one.',
    steps: [
      { lead: 'Two rails', text: 'A Cylinder stretched long and thin. Make a second one beside it, about a body-width apart.' },
      { lead: 'Rungs', text: 'Short Cylinders laid across, evenly spaced. Six or seven is plenty.' },
      { lead: 'Connect first', text: 'Connect every rung to both rails BEFORE you tilt anything. It is far easier while it is lying flat.' },
      { lead: 'Lean it', text: 'Open Rotate/Move Shape and drag an upright ring. It clicks round in 15 degree steps — 45 degrees is three clicks.' },
      { lead: 'Render', text: 'Press Render Model and walk up it.' },
    ],
    tip: 'A ring seen exactly edge-on cannot be grabbed — it is a hairline down the middle of the piece. Take two steps sideways and it opens into a circle you can hold.',
  });

  // --- 4. One drop of water --------------------------------------------------------------------------
  items.push(prop('water-drop', -76, -114, { options: { radius: 15, seed: 59 } }));
  items.push(prop('twig', -46, -122, { rotY: 1.15, options: { length: 50, thickness: 2.4, seed: 43 } }));
  items.push(prop('dragonfly', -72, -108, { options: { length: 19, seed: 17, stops: [[4, 16, -4], [17, 17, -9], [-13, 15, -9], [6, 21, -14]] } }));
  items.push(prop('grasshopper', -104, -100, { rotY: toward(4, -104, -100) + 0.7, options: { length: 17, seed: 13, hop: 12 } }));
  placard(4, 24, 13.5, 'Why it is a dome and not a puddle', 'One drop of water', '#5fa8c4',
    'Water molecules pull on each other harder than they pull on soil, so a small drop holds itself in a bead instead of spreading out. At your size that skin is strong enough to trap you — which is why ants cross water on a bridge, or on each other. Some species really do link legs into a living raft and float.');
  build(4, 23, -15.5, {
    number: 4, title: 'A bridge over the drop', accent: '#c2521f',
    intro: 'Press Build. Every piece lands in front of you in build yellow — click the hammer floating above it.',
    steps: [
      { lead: 'Deck', text: 'A Cube. Grab a corner and stretch it long and thin — wider than the water, and about a step across.' },
      { lead: 'Two piers', text: 'A Cylinder stretched tall, one at each end of where the deck will go. Stand them in the soil, not in the water.' },
      { lead: 'Lift the deck', text: 'Drag the GREEN ball above the deck straight UP until it clears the piers, then slide it over them.' },
      { lead: 'Kerbs', text: 'Two more Cubes, squashed thin, laid along each edge so nothing rolls off.' },
      { lead: 'Connect, then Render', text: 'Connect every piece to the deck, then press Render Model. Now it is one object.' },
    ],
    tip: 'The green ball decides lift-or-slide from the first inch you drag it: pull UP to raise, sideways to slide. If it slides when you meant to lift, let go and start the drag straight upward.',
  });

  // --- 5. Bee balm ----------------------------------------------------------------------------------
  items.push(prop('bee-balm', 6, -138, { options: { height: 44, stems: 3, seed: 61 } }));
  items.push(prop('bee-balm', -21, -134, { options: { height: 33, stems: 2, color: 0xc24fa0, seed: 64, spread: 7 } }));
  items.push(prop('bee-balm', 32, -136, { options: { height: 36, stems: 2, color: 0xe0503c, seed: 67, spread: 8 } }));
  items.push(prop('meadow-bee', 0, -128, { options: { length: 8, seed: 5, stops: [[6, 40, 0], [-14, 33, -2], [26, 36, -2], [10, 22, 6], [-6, 15, 8]] } }));
  items.push(prop('meadow-bee', 4, -126, { options: { length: 6.6, seed: 8, stops: [[-24, 32, 0], [2, 34, -3], [24, 32, 0], [-10, 19, 7]] } }));
  items.push(model('honey-bee', -10, -121, { y: 5, rotY: -1.1, scale: 1.5, motion: { kind: 'float', speed: 1 } }));
  placard(5, 25, 13, 'A flower’s delivery service', 'The honey bee', '#d2456a',
    'Bees come to a flower for nectar and pollen, and carry pollen from one flower to the next as they go. A worker honey bee makes about a twelfth of a teaspoon of honey in her whole life. Bees tell each other where food is by dancing. Look at her head: a bee has five eyes, two large compound ones and three small simple ones.');

  // --- 6. The web -----------------------------------------------------------------------------------
  items.push(prop('dew-web', 78, -121, { rotY: toward(6, 78, -121), options: { width: 48, height: 41, seed: 23 } }));
  placard(6, 28, 13.5, 'Not an insect', 'The orb weaver', '#7a4fa8',
    'Count the legs: eight, not six. A spider has two body parts where an insect has three, and no antennae. She hangs head down in the middle with a foot on the threads, and feels through them when something lands. The dew is what lets you see the web at all. Dry, it is nearly invisible, which is the idea.');
  build(6, 22, -15.5, {
    number: 5, title: 'Invent your own bug', accent: '#6b3fa0',
    intro: 'No instructions this time. Four shapes, and one rule to break on purpose or keep on purpose.',
    steps: [
      { lead: 'Decide what it is', text: 'Insect: three body parts, six legs, two antennae. Spider: two parts, eight legs, no antennae. Pick one and stick to it.' },
      { lead: 'Give it a job', text: 'A digger needs shovels on the front. A jumper needs huge back legs. A hunter needs eyes that face forward. The job decides the shape.' },
      { lead: 'Make it one colour family', text: 'Apply a colour to every piece from the same corner of the picker. A bug in six unrelated colours reads as a pile of shapes.' },
      { lead: 'Render, then program it', text: 'Render Model, then click it and give it a walk from one of the CODE IT boards.' },
    ],
    tip: 'Real insects are almost all symmetrical left-to-right. Build one side, then build the other to match — and if you get bored of matching, that asymmetry is exactly what makes a fiddler crab look odd.',
  });

  // --- 7. The toadstool ring --------------------------------------------------------------------------
  [[128, -86, 25, 0xc8281c, 53], [143, -72, 21, 0xc8281c, 62], [139, -54, 23, 0xd0321e, 71], [111, -88, 15, 0xd0321e, 80, true], [124, -51, 11, 0xd83a22, 89, true], [106, -76, 8.5, 0xd83a22, 98, true]]
    .forEach(([x, z, height, capColor, seed, young]) => items.push(prop('toadstool', x, z, { options: { height, capColor, seed, ...(young ? { young } : {}) } })));
  items.push(prop('mycelium-net', 124, -69, { options: { radius: 13, seed: 91 } }));
  items.push(prop('woodlouse', 110, -61, { options: { length: 9, seed: 11, roam: 7 } }));
  items.push(prop('meadow-snail', 116, -36, { rotY: toward(7, 116, -36) - 0.9, options: { length: 15, seed: 9 } }));
  placard(7, 26, 12.5, 'Not a plant', 'The part you cannot see', '#cf3a2c',
    'Fungi are not plants. They cannot make food from sunlight, and feed on living or dead things instead. A mushroom is only the fruiting part. Most of the fungus is a hidden net of threads called mycelium. Here the soil has been brushed away inside the ring, so that you can see it.');

  // --- 8. The butterfly corner -------------------------------------------------------------------------
  items.push(prop('milkweed', 136, 14, { options: { height: 33, seed: 77 } }));
  items.push(prop('milkweed', 143, -18, { options: { height: 38, seed: 82 } }));
  items.push(prop('bee-balm', 130, -34, { options: { height: 27, stems: 2, color: 0xb44fc0, seed: 70, spread: 6 } }));
  items.push(prop('fallen-leaf', 126, -9, { rotY: toward(8, 126, -9) + 1.75, options: { length: 27, color: 0x6aa23e, seed: 48, living: true } }));
  items.push(prop('monarch-caterpillar', 126, -9, { y: 2.7, rotY: toward(8, 126, -9) + 1.75, options: { length: 11, seed: 13 } }));
  items.push(prop('chrysalis', 129, 2.5, { rotY: toward(8, 129, 2.5), options: { height: 8.5, seed: 5 } }));
  items.push(prop('butterfly', 136, 14, { y: 33, rotY: toward(8, 136, 14) + 0.5, options: { species: 'monarch', size: 13, seed: 3, detail: 'hero', pose: 'perch' } }));
  items.push(prop('butterfly', 132, -6, { options: { species: 'monarch', size: 12, seed: 9, detail: 'field', pose: 'fly', range: 14, floor: 12, ceiling: 25 } }));
  items.push(prop('butterfly', 30, 24, { options: { species: 'swallowtail', size: 12, seed: 21, detail: 'field', pose: 'fly', range: 26, floor: 30, ceiling: 46 } }));
  placard(8, 25, -13, 'One animal, four shapes', 'The monarch', '#d99a26',
    'An egg, a caterpillar, a chrysalis, then a butterfly: each looks like a different animal. The caterpillars eat only milkweed, which makes them taste bad to birds. Monarchs from eastern North America can fly up to 3,000 miles to spend the winter in Mexico. These are drawn small. To an ant, a monarch’s wings are about a hundred feet across.');

  // --- 9. The picnic ---------------------------------------------------------------------------------
  const picnic = (name, ahead, right, turn, options, extra = {}) => { const [x, z] = from(9, ahead, right); items.push(prop(name, x, z, { rotY: toward(9, x, z) + turn, options, y: 0.3, ...extra })); };
  picnic('picnic-cloth', 45, 0, 0, { width: 52, depth: 39, seed: 37 }, { y: 0 });
  picnic('food-item', 32, -13.5, 2.1, { kind: 'strawberry', size: 14, seed: 23 });
  picnic('giant-cookie', 48, 9.5, -0.4, { radius: 11, seed: 31 });
  picnic('food-item', 36, 21, 0.4, { kind: 'berry', size: 6, seed: 23 });
  picnic('food-item', 33, 4.5, 0.5, { kind: 'sugar', size: 5, seed: 25 });
  picnic('giant-coin', 66, 1, 0.12, { radius: 10, seed: 35 }, { y: 0 });
  picnic('lolly-stick', 63, 32.5, 1.5708 + 0.08, { length: 46, width: 7, seed: 33 }, { y: 0.2 });
  // The crumb faces the hill down the left of the cookie, so gliding forward takes it home.
  {
    const [x, z] = from(9, 31, -3.5), [hx, hz] = from(9, 87, -12);
    items.push(prop('food-item', x, z, { rotY: facing(x, z, hx, hz), y: 0.3, options: { kind: 'crumb', size: 7.5, seed: 19 } }));
    // One ant to shout, and one a thirty-foot glide from the strawberry to hear it.
    const [ax, az] = from(9, 27.5, -8), [bx, bz] = from(9, 16, 12.5), [fx, fz] = from(9, 31, -13);
    items.push(prop('ant', ax, az, { rotY: facing(ax, az, bx, bz), options: { length: 5.6, seed: 45 } }));
    items.push(prop('ant', bx, bz, { rotY: facing(bx, bz, fx, fz), options: { length: 5.6, seed: 50 } }));
  }
  placard(9, 26, 11.5, 'Fifty times its own weight', 'Carrying it home', '#c48a3a',
    'An ant can lift about fifty times what it weighs. Muscle strength goes up with the CROSS-SECTION of a muscle, but weight goes up with volume — so halving an animal\'s size makes it four times weaker and eight times lighter. Being small is why an ant is strong. Scaled up to your size it would be no stronger than you are.');
  code(9, 23, 18.5, {
    number: 4, accent: '#ffab19',
    title: 'Tell the whole colony',
    target: 'Two ants. The first three blocks on ONE, the last two on ANOTHER.',
    steps: [
      lookStep('say food this way'),
      ctrlStep('wait 1 seconds'),
      lookStep('say food this way'),
      ctrlStep('when an object says food this way'),
      moveStep('glide 30 feet over 3 seconds', 1),
    ],
    tip: 'The second ant does nothing when you press play — it is waiting. It only moves when it hears the words, and they have to match exactly. Put the same two blocks on five ants and one scout starts the whole column.',
  });
  code(9, 23, -19.5, {
    number: 5, accent: '#9966ff',
    title: 'Carry the crumb home',
    target: 'Click the bread crumb itself → Program.',
    steps: [
      ctrlStep('repeat 8 times'),
      moveStep('glide 7 feet over 1 seconds', 1),
      lookStep('change size by -9 %', 1),
      ctrlStep('wait 0.5 seconds'),
      lookStep('set size to 100 %'),
    ],
    tip: 'Watch the last two blocks. Change size BY takes another slice off whatever is left, so eight of them do not remove 72% — they leave about half. Set size TO measures from the size it started at, so 100% is always the whole crumb back.',
  });

  items.push(...browserStation(-22, 120, { faceX: SPAWN.x, faceZ: SPAWN.z }));
  meadow(items);

  // --- The edge ------------------------------------------------------------------------------------------
  // In quarters, so that only the ones in view are drawn.
  for (let i = 0; i < 4; i++) items.push(prop('meadow-wall', 0, 0, { options: { inner: 158, outer: 200, count: 160, height: 76, seed: 71 + i * 7, from: i * 90, to: i * 90 + 90, gaps: [[296, 9], [38, 6], [163, 12]] } }));
  items.push(prop('giant-flowerpot', -170, 84, { options: { height: 74, seed: 39 } }));
  items.push(prop('garden-trowel', 116, 146, { rotY: facing(116, 146, 0, 60), options: { height: 104, seed: 41 } }));
  items.push(prop('fence-foot', 52, -196, { rotY: -0.26, options: { width: 190, height: 116, boards: 6, seed: 43 } }));

  return {
    theme: 'bugs', spawn: { ...SPAWN, yaw: 0 }, items,
    trail: {
      surface: 'soil', width: 5.5, posts: 'timber', loop: true, via: HOME, stops: STOPS, ground: '#b59a63',
      features: [{ x: 0, z: 0, r: 44, color: '#8a6540' }, { x: -76, z: -114, r: 15, color: '#8fc8e0' }, { x: 75, z: 33, w: 50, d: 38, turn: 1.04, color: '#e88a8a' }],
    },
  };
}

// The circle an ant walks with `forward 6, rotate 5` is 68.8ft in radius, so the dots are laid on that circle, round the
// hill, and the ant is stood on its first dot facing along it.
const SCENT = { r: 68.8, start: -62, sweep: 110 };
function scentTrail(items) {
  const spot = (deg) => { const a = (deg * Math.PI) / 180; return [Math.sin(a) * SCENT.r, Math.cos(a) * SCENT.r]; };
  const [ax, az] = spot(SCENT.start), a = (SCENT.start * Math.PI) / 180;
  // Along the circle, the way that keeps the hill on its left; half a step's turn puts the corners on the dots.
  items.push(prop('ant', ax, az, { rotY: a + Math.PI / 2 + (2.5 * Math.PI) / 180, options: { length: 5.8, seed: 41 } }));
  items.push(prop('scent-circle', 0, 0, { options: { radius: SCENT.r, start: SCENT.start + 3, sweep: SCENT.sweep - 3, dots: 34 } }));
}

// ---------------------------------------------------------------------------
// The meadow in between
// ---------------------------------------------------------------------------

// Placed by rule rather than by hand, because a grass clump has to stay off the path, out of the line from every stop
// to what it looks at, and clear of every place people build.
function meadow(items) {
  const rng = seededRandom(97);
  const way = [[SPAWN.x, SPAWN.z], ...STOPS.flatMap((s) => [...(s.via || []), [s.view[0], s.view[1]]]), ...HOME, [SPAWN.x, SPAWN.z]];
  const toLine = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const offPath = (x, z) => Math.min(...way.slice(1).map((p, i) => toLine(x, z, way[i], p)));
  const solid = [[0, 0, 50], [111, -88, 11], [106, -76, 9], [-116, -72, 9], [76, -5, 12], [61, -14, 14], [-110, 17, 27], [-122, -46, 25], [-114, -62, 12], [-135, -31, 12], [-112, -74, 9], [-76, -114, 22], [-46, -122, 24], [-104, -100, 13], [6, -138, 15], [-21, -134, 11], [32, -136, 12], [-10, -121, 8], [78, -121, 27], [126, -70, 27], [116, -36, 12], [136, -4, 28], [76, 33, 34], [57, 23, 14], [82, 6, 24], [74, 70, 7]];
  const placed = [];
  const free = (x, z, r, sight) => offPath(x, z) > r + 4.5
    && solid.every(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) > sr + r * 0.6)
    && placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > (pr + r) * 0.85)
    && STOPS.every((s) => { const [vx, vz, lx, lz] = s.view, l = Math.hypot(lx - vx, lz - vz), dx = (lx - vx) / l, dz = (lz - vz) / l, along = (x - vx) * dx + (z - vz) * dz, off = Math.abs(-(x - vx) * dz + (z - vz) * dx); return along < -8 || along > l + 26 || off > r + (sight ? 4 + along * 0.72 : 13); })
    // The first view: the hill, with nothing tall in the middle of it.
    && !(z < SPAWN.z + 6 && z > 30 && Math.abs(x) < r + 9 + (SPAWN.z - z) * 0.62)
    // The scent trail and the foragers' road.
    && !(Math.abs(Math.hypot(x, z) - 68.8) < r + 2 && z > -4 && x < 58) && !(x > 0 && z > 28 && z < 62 && x < 74);
  const scatter = (count, r, sight, near, far, make) => {
    let n = 0;
    for (let tries = 0; n < count && tries < 1600; tries++) {
      const a = rng() * Math.PI * 2, q = Math.sqrt(near * near + rng() * (far * far - near * near)), x = Math.round(Math.sin(a) * q * 10) / 10, z = Math.round(Math.cos(a) * q * 10) / 10;
      if (!free(x, z, r, sight)) continue;
      placed.push([x, z, r]); items.push(make(x, z, n)); n++;
    }
  };
  // Two tufts lean in over the arrival and frame it.
  items.push(prop('tall-grass', -40, 101, { options: { height: 52, count: 8, spread: 8, seed: 211, arch: 1.25, toward: 0.35, rows: 18 } }));
  items.push(prop('tall-grass', 43, 98, { options: { height: 48, count: 8, spread: 8, seed: 222, arch: 1.2, toward: 2.9, rows: 18 } }));
  placed.push([-40, 101, 7], [43, 98, 7]);
  scatter(20, 6, true, 52, 152, (x, z, i) => prop('tall-grass', x, z, { options: { height: 40 + (i * 7) % 17, count: 6 + (i % 3), spread: 8, seed: 230 + i * 11, ...(i % 4 === 0 ? { flower: true } : {}) } }));
  scatter(5, 12, true, 56, 146, (x, z, i) => prop('dandelion-clock', x, z, { options: { height: 32 + (i * 5) % 12, seed: 300 + i * 7 } }));
  scatter(10, 5, true, 52, 150, (x, z, i) => prop('clover', x, z, { options: { height: 12 + (i * 5) % 9, seed: 400 + i * 5, ...(i % 3 === 0 ? { flower: true } : {}) } }));
  scatter(8, 9, false, 54, 150, (x, z, i) => prop('pebble-field', x, z, { options: { spread: 6 + (i % 3) * 2, count: 5, size: 5 + (i % 3) * 1.6, seed: 600 + i * 7 } }));
  scatter(5, 12, false, 60, 148, (x, z, i) => prop('fallen-leaf', x, z, { rotY: i * 1.9, options: { length: 21 + (i % 3) * 5, color: [0xa8752c, 0x8a5a2c, 0xb0883a][i % 3], seed: 47 + i * 3 } }));
  scatter(3, 3, false, 54, 140, (x, z, i) => prop('ant', x, z, { rotY: i * 2.1, options: { length: 5.2, seed: 86 + i * 5, detail: 0.6 } }));

  const clear = [];
  for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 9); for (let k = 0; k < n; k++) clear.push([Math.round(ax + ((bx - ax) * k) / n), Math.round(az + ((bz - az) * k) / n), 7]); }
  for (const s of STOPS) { const [vx, vz, lx, lz] = s.view, l = Math.hypot(lx - vx, lz - vz); clear.push([Math.round(vx + ((lx - vx) / l) * 12), Math.round(vz + ((lz - vz) / l) * 12), 12]); }
  clear.push([0, 0, 47], [76, 34, 26], [-76, -114, 18], [-120, -43, 20], [88, 2, 9], [76, -5, 9], [64, -12, 9], [126, -7, 12]);
  items.push(prop('meadow-floor', 0, 0, { options: { radius: 152, seed: 83, clear } }));
}
