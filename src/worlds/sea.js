import { prop, model, orb, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Under the Sea
// ---------------------------------------------------------------------------

// Backwards off the boat, and there is the reef wall with a manta coming over the top of it. Eight stops go clockwise
// round it: the wall, an anemone and its clownfish, an octopus and a moray at home, turtles on the seagrass, a wooden
// ship that broke her back, the sharks' open sand, the edge where the bottom drops away and a blue whale goes by, and
// the divers' platform, where the door back to the Park is.
//
// Two rules keep it affordable. Corals are multiplied by their count, so what stands near a stop is built in full and
// what only closes the view takes a low `detail`. And a whole shoal is one mesh, so fish are nearly free: use plenty.
const CORAL = '#e0567a', FLAME = '#f07c2c', RUST = '#b4552a', GRASS = '#4f9a4a', OAK = '#a87038', STEEL = '#5f7f8c', DEEP = '#2456a8', GOLD = '#e2a51e';

const STOPS = [
  { title: 'Coral Garden', icon: '🪸', color: CORAL, view: [0, 37, 0, 2, 7] },
  { title: 'Clownfish Home', icon: '🐠', color: FLAME, view: [43, 25, 60, 37, 4] },
  { title: "Octopus's Den", icon: '🐙', color: RUST, view: [71, -9, 89, -24, 3], side: -1 },
  { title: 'Turtle Meadow', icon: '🐢', color: GRASS, view: [61, -53, 82, -70, 4], via: [[64, -24]] },
  { title: 'The Shipwreck', icon: '⚓', color: OAK, view: [10, -49, 8, -92, 8] },
  { title: 'Shark Sand', icon: '🦈', color: STEEL, view: [-56, -24, -78, -44, 12], via: [[-22, -46]] },
  { title: 'The Deep Edge', icon: '🐋', color: DEEP, view: [-90, 50, -134, 90, 34], side: -1, pin: [-118, 76] },
  { title: 'Dive Lab', icon: '🤿', color: GOLD, view: [-43, 58, -57, 83, 6] },
];
const SPAWN = { x: 0, z: 70, yaw: 0 };
const CEILING = 46; // feet of water over a student's head, which is what leaves the big animals room to pass above

export default function seaLayout() {
  const items = [];
  const put = (name, x, z, options = {}, rest = {}) => items.push(prop(name, x, z, { ...rest, options }));
  // `ahead` and `right` are feet from a stop, looking the way it looks.
  const from = (n, ahead, right) => {
    const [x, z, lx, lz] = STOPS[n - 1].view, l = Math.hypot(lx - x, lz - z), dx = (lx - x) / l, dz = (lz - z) / l;
    return [x + dx * ahead - dz * right, z + dz * ahead + dx * right];
  };
  const toward = (n, x, z) => facing(x, z, STOPS[n - 1].view[0], STOPS[n - 1].view[1]);
  const placard = (n, ahead, right, accent, eyebrow, title, body) => {
    const [x, z] = from(n, ahead, right);
    items.push(prop('info-placard', x, z, { rotY: toward(n, x, z), options: { eyebrow, title, accent, body } }));
  };
  // A head of reef rock with a garden growing on every side of it.
  const reef = (x, z, radius, height, count, seed, detail = 1) => {
    put('coral-bommie', x, z, { radius, height, seed, detail });
    put('coral-garden', x, z, { radius, count, height: 1.55, mound: height, seed: seed + 1, detail });
  };
  // A thing that swims round a circle of its own, said by the circle's middle.
  const circling = (name, x, z, y, options) => put(name, x + options.circuit, z, options, { y });
  const shoal = (species, x, z, y, options) => put('reef-fish-school', x, z, { species, ...options }, { y });

  // --- The water ---------------------------------------------------------------------------------------
  put('water-surface', 0, 0, { size: 360, height: CEILING });
  put('sea-caustics', 0, 0, { radius: 98, strength: 0.055 });
  put('light-shafts', -6, 4, { count: 5, height: CEILING, spread: 30, width: 9, seed: 103, opacity: 0.2 });
  put('light-shafts', 34, -72, { count: 4, height: CEILING, spread: 34, width: 10, seed: 211, opacity: 0.16 });
  put('light-shafts', -72, 20, { count: 4, height: CEILING, spread: 34, width: 11, seed: 307, opacity: 0.16 });
  put('marine-snow', 0, 20, { radius: 60, height: 34, count: 420, seed: 109 });
  put('marine-snow', -20, -50, { radius: 70, height: 32, count: 360, seed: 113 });

  // --- 1. The reef wall ----------------------------------------------------------------------------------
  reef(0, -5, 14, 15, 54, 41);
  reef(-22, 1, 11, 10.5, 32, 53, 0.85);
  reef(23, -1, 11, 11.5, 32, 67, 0.85);
  reef(-39, 12, 9, 7, 20, 79, 0.7);
  reef(38, 2, 7.5, 6.5, 15, 83, 0.7);
  reef(-14, -23, 13, 24, 22, 97, 0.55);
  reef(15, -23, 12, 20, 20, 101, 0.55);
  // The big single colonies at its foot, close enough to count the polyps on.
  put('brain-coral', -12.5, 18.5, { radius: 3, seed: 7 });
  put('coral-colony', -20.5, 20.5, { kind: 'table', size: 6, seed: 31, color: 0xd86a9a });
  put('coral-colony', 9.5, 15.5, { kind: 'staghorn', size: 4.6, seed: 23, color: 0x4a6ae0 });
  put('coral-colony', 18.5, 19.5, { kind: 'plates', size: 4.6, seed: 37, color: 0xe08a3a });
  put('coral-colony', 26, 21.5, { kind: 'soft', size: 5, seed: 43, color: 0xd8406a });
  put('barrel-sponge', -28, 21, { height: 5.4, seed: 29 });
  put('sea-fan', -5.6, 14.4, { height: 7, seed: 13 }, { rotY: 0.25 });
  put('tube-sponge', 14.5, 13.2, { height: 5, seed: 11 });
  const [clamX, clamZ] = from(1, 18.5, 4.6);
  put('giant-clam', clamX, clamZ, { size: 3.4, seed: 71 }, { rotY: 0.35 });
  put('sea-anemone', -2.6, 14.8, { radius: 2.2, tentacles: 90, seed: 61 });
  placard(1, 15, -8.2, '#c9824a', 'Brain coral', 'An animal that builds rock', 'Every groove holds a row of tiny animals, each one no bigger than a pinhead, and together they lay down limestone about half an inch a year. A boulder this size has been growing since before your great-grandparents were born.');
  placard(1, 11.8, 11.8, '#2fa0a8', 'Giant clam', 'It farms its own food', 'The blue frill is not decoration — it is a garden. Millions of algae live inside it, and the clam grows them for sugar the way a farmer grows a crop. The biggest species reaches four feet and lives over a hundred years.');

  // Everything that lives on it.
  shoal('anthias', 0, -2, 14, { count: 44, length: 0.75, radius: 11, rise: 8, seed: 201, scatter: 1.2, speed: 0.8 });
  shoal('tang', -14, 14, 6, { count: 15, length: 1.35, radius: 11, rise: 4.5, seed: 203, heading: 1.2 });
  shoal('yellow', 13, 15, 5.5, { count: 13, length: 1.15, radius: 8, rise: 4, seed: 205, heading: -0.9 });
  shoal('butterfly', -3, 18, 4.2, { count: 5, length: 1.25, radius: 7, rise: 2.6, seed: 207, heading: 0.4, scatter: 1 });
  shoal('angelfish', 21, 13, 8.5, { count: 4, length: 1.9, radius: 8, rise: 3, seed: 209, scatter: 1.2, speed: 0.7 });
  shoal('parrotfish', -28, 15, 5, { count: 5, length: 2.3, radius: 9, rise: 3, seed: 211, heading: 0.8, speed: 0.8 });
  shoal('idol', 5, 12, 8, { count: 5, length: 1.5, radius: 7, rise: 3, seed: 213, heading: 2, scatter: 0.8 });
  shoal('sergeant', -20, 6, 11.5, { count: 16, length: 0.95, radius: 9, rise: 4, seed: 215, scatter: 1 });
  shoal('damsel', 24, 3, 11, { count: 26, length: 0.6, radius: 8, rise: 4, seed: 217, scatter: 1.2 });
  shoal('tang', 0, 38, 7.4, { count: 11, length: 1.7, radius: 12, rise: 4, seed: 235, heading: 1.57, scatter: 0.4 });
  put('silver-school', 30, -14, { count: 340, length: 1.6, radius: 10, height: 11, loop: 14, seed: 131 }, { y: 12 });
  circling('manta-glide', 2, 14, 21, { span: 17, circuit: 27, speed: 5, seed: 11 });
  circling('reef-shark', -4, 24, 27, { length: 9, circuit: 25, speed: 4.6, seed: 45 }); // the intro stage says to look up for it
  circling('green-turtle', 2, 30, 8.5, { length: 3.8, circuit: 12, speed: 2.4, seed: 5 });
  put('bubble-column', -7.5, 9, { height: 26, count: 34, radius: 1.3, seed: 107 });

  // --- 2. Clownfish home ---------------------------------------------------------------------------------
  const [homeX, homeZ] = from(2, 19, 0);
  put('coral-bommie', homeX, homeZ, { radius: 6.5, height: 2.6, seed: 127 });
  put('sea-anemone', homeX, homeZ, { radius: 4.6, tentacles: 170, seed: 57 }, { y: 1.7 });
  put('clownfish-school', homeX, homeZ, { count: 9, radius: 7.6, height: 4.4, length: 1.5, seed: 59 }, { y: 5 });
  put('clownfish-school', ...from(2, 11.5, -0.5), { count: 4, radius: 3, height: 2, length: 1.25, seed: 58 }, { y: 2.6 });
  reef(...from(2, 37, -5), 10, 9.5, 26, 139, 0.8);
  reef(...from(2, 33, 17), 7, 6, 14, 149, 0.7);
  for (const [a, r, options] of [[20, -9.5, { radius: 2.3, tentacles: 90, color: 0x6fbf7a, seed: 63 }], [24, 9.5, { radius: 2.8, tentacles: 100, color: 0xc06ac8, seed: 65 }]]) put('sea-anemone', ...from(2, a, r), options);
  put('coral-colony', ...from(2, 15, -11.5), { kind: 'cauliflower', size: 3, seed: 47 });
  put('coral-colony', ...from(2, 19, 14.5), { kind: 'staghorn', size: 4, seed: 51, color: 0xe8b040 });
  put('starfish', ...from(2, 10.5, 1.6), { size: 1.7, seed: 21, color: 0xe0602a }, { rotY: 0.6 });
  shoal('butterfly', ...from(2, 26, 6), 7, { count: 7, length: 1.1, radius: 7, rise: 3.5, seed: 219, scatter: 0.9 });
  placard(2, 11.5, -7.8, FLAME, 'Clownfish and anemone', 'A deal between two animals', 'Those tentacles sting every other fish that touches them. The clownfish wears a coat of mucus that stops them firing, so it gets a house nothing can follow it into — and in return it chases off the fish that eat anemones. Neither one survives long alone.');

  // --- 3. The octopus, and its neighbour in the cave -----------------------------------------------------
  const [octoX, octoZ] = from(3, 16, 3.4);
  put('octopus', octoX, octoZ, { span: 8, seed: 17 }, { rotY: toward(3, octoX, octoZ) + 0.5, objectName: 'octopus' });
  const [caveX, caveZ] = from(3, 33, -7); const caveTurn = toward(3, caveX, caveZ);
  put('reef-cave', caveX, caveZ, { width: 19, height: 12, mouth: 6, mouthHeight: 7, recess: 5.5, seed: 43 }, { rotY: caveTurn });
  put('moray-eel', caveX + Math.sin(caveTurn) * 1.6, caveZ + Math.cos(caveTurn) * 1.6, { length: 8.5, seed: 11 }, { y: 1.2, rotY: caveTurn + 0.12 });
  reef(...from(3, 40, 13), 9, 9, 18, 157, 0.6);
  reef(...from(3, 31, -23), 7, 6, 12, 163, 0.7);
  for (const [a, r, name, options] of [[22, 9.6, 'sea-urchin', { radius: 0.85, seed: 73 }], [17.5, -5, 'sea-urchin', { radius: 0.6, seed: 75 }], [27, -19, 'tube-sponge', { height: 3.4, count: 6, seed: 77 }], [24, 14, 'coral-colony', { kind: 'whips', size: 4.4, seed: 79 }], [21, 0, 'giant-clam', { size: 1.7, mantle: 0x7a3fd0, seed: 81 }]]) put(name, ...from(3, a, r), options);
  put('reef-crab', ...from(3, 10.5, -1.6), { size: 1.5, travel: 3, seed: 19 }, { rotY: toward(3, ...from(3, 10.5, -1.6)) });
  shoal('snapper', ...from(3, 27, 4), 8, { count: 22, length: 1.15, radius: 8, rise: 3.5, seed: 221, heading: 0.6, scatter: 0.3, speed: 0.7 });
  placard(3, 23, -9.6, '#5f8f3f', 'Green moray eel', 'Why its mouth never closes', 'It is not snarling. A moray has no gill covers to pump water with, so it has to gape to breathe — that open mouth is the animal taking a breath, over and over, all day. This one is about 6 feet of the 8 it grows to; the rest is still down the hole.');
  placard(3, 12, 10.6, RUST, 'Common octopus', 'Nine brains and no bones', 'Two thirds of its neurons are in the arms, so each one solves its own problems while the head thinks about something else. With no skeleton at all, an octopus this size — about 7 feet across — can pour itself through a hole the width of its own eye.');
  const [paintX, paintZ] = from(3, 22, 11.8);
  items.push(activity(paintX, paintZ, {
    number: 2, rotY: toward(3, paintX, paintZ), accent: '#b4552a',
    title: 'Make the octopus change colour',
    target: 'Click the octopus on the sand → Program.',
    steps: [ctrlStep('forever'), lookStep('change color to red', 1), ctrlStep('wait 1 seconds', 1), lookStep('change color to white', 1), ctrlStep('wait 1 seconds', 1)],
    tip: 'A real octopus does this in about a fifth of a second, using millions of tiny colour sacs in its skin called chromatophores — and it does it while being colour-blind. Add a third colour and shorten the waits to see how fast you can make it flicker.',
  }));

  // --- 4. The seagrass, and who eats it ------------------------------------------------------------------
  for (const [a, r, radius, count, seed] of [[16, -9, 6, 70, 61], [17, 6, 6.5, 80, 63], [27, -2, 7, 84, 65], [28, 13, 6.5, 74, 67], [29, -17, 6.5, 74, 69], [40, 6, 8, 80, 71], [41, -11, 8, 80, 73], [13, 17, 5, 54, 75]]) put('seagrass-patch', ...from(4, a, r), { radius, count, height: 2.6, seed });
  for (const [a, r, seed] of [[37, 21, 81], [47, -3, 83], [36, -27, 85]]) put('sea-weed-tall', ...from(4, a, r), { radius: 5, count: 26, height: 14, seed });
  circling('green-turtle', ...from(4, 26, -1), 4.6, { length: 4.6, circuit: 10, speed: 2.4, seed: 9 });
  put('green-turtle', ...from(4, 15.5, -2.4), { length: 3.4, seed: 27 }, { y: 0.9, rotY: 1.9 });
  put('sea-horse', ...from(4, 8.8, 3.4), { height: 2, color: 0xf0b030, seed: 33 }, { y: 1.9, rotY: 0.6 });
  put('sea-cucumber', ...from(4, 10.5, -4.8), { length: 2.6, seed: 35 }, { rotY: 0.9 });
  shoal('sergeant', ...from(4, 30, -6), 6, { count: 18, length: 0.9, radius: 9, rise: 3, seed: 223, scatter: 0.8 });
  placard(4, 10.5, -9.4, GRASS, 'Green sea turtle', 'Older than you would guess', 'They take 25 to 50 years to become adults and can live past 80. A female returns to lay eggs on the same beach she hatched on, navigating by the Earth’s magnetic field. Note the flat shell and the huge front flippers — a domed shell and small feet would make this a tortoise.');

  // --- 5. The wreck ----------------------------------------------------------------------------------------
  put('sea-shipwreck', 8, -96, { seed: 229 });
  put('treasure-chest', 1, -71.5, { width: 4, seed: 233 }, { rotY: toward(5, 1, -71.5) });
  put('sunken-anchor', -21, -73, { height: 9, seed: 241 }, { rotY: 0.55 });
  put('sunken-cannon', 25, -67, { length: 7.5, seed: 239 }, { rotY: 0.4 });
  put('jellyfish-drift', 40, -78, { count: 7, size: 1.7, radius: 9, height: 12, seed: 45 }, { y: 13 });
  shoal('snapper', 14, -84, 6, { count: 24, length: 1.3, radius: 13, rise: 5, seed: 225, heading: 1.57, scatter: 0.4, speed: 0.8 });
  shoal('angelfish', -8, -82, 8, { count: 5, length: 2, radius: 9, rise: 4, seed: 227, scatter: 1, speed: 0.7 });
  shoal('damsel', -26, -86, 13, { count: 24, length: 0.7, radius: 9, rise: 5, seed: 229, scatter: 1.2 });
  reef(-52, -92, 9, 8, 18, 173, 0.6);
  placard(5, 12.5, -8.2, OAK, 'The wreck', 'A ship that turned into a reef', 'This ship is made up, but what has happened to her is not. Corals and sponges need something hard to hold on to, and open sand has almost nothing. So when a ship sinks, life moves in: first a thin slime of microbes, then seaweed, sponges and corals, with fish hiding among them. People sometimes sink old ships on purpose to give a new reef somewhere to start.');

  // --- 6. Sharks, over open sand -------------------------------------------------------------------------
  const [sharkX, sharkZ] = from(6, 22, -1);
  put('reef-shark', sharkX, sharkZ, { length: 9.5, seed: 5 }, { y: 9, rotY: toward(6, sharkX, sharkZ) - 1.75, objectName: 'shark' });
  circling('reef-shark', ...from(6, 34, 0), 16, { length: 9, circuit: 22, speed: 5, seed: 15 });
  circling('reef-shark', ...from(6, 40, 4), 5, { length: 8, circuit: 17, speed: 4.4, seed: 25 });
  for (const [a, r, size, color, seed] of [[10.4, -3.6, 2.4, 0xd8482a, 31], [13.5, 0.6, 1.7, 0x3f6fd0, 33], [16.5, -5.4, 2, 0xe09a2a, 35], [21, 3.4, 1.6, 0x9a4ac0, 37]]) put('starfish', ...from(6, a, r), { size, color, seed }, { rotY: seed });
  put('sea-cucumber', ...from(6, 19, -10), { length: 2.4, seed: 39 }, { rotY: 0.4 });
  reef(...from(6, 58, -18), 9, 7, 16, 181, 0.6);
  reef(...from(6, 60, 26), 8, 6, 14, 191, 0.6);
  placard(6, 12.5, -9.6, STEEL, 'Caribbean reef shark', 'Fins like wings', 'The stiff fins at its sides lift it as it swims, the way wings lift a plane. This shark can also rest, lying still on the bottom. At 8 feet it is longer than a bed, and it eats fish. Divers on this reef swim with them every day.');
  placard(6, 9.4, 9.8, '#d8482a', 'Sea stars', 'No head, no blood, no brain', 'It walks on hundreds of tiny water-powered feet under each arm, and it pumps sea water instead of blood. Lose an arm and it grows another. Most reef sea stars are hand-sized; the sunflower star of the Pacific reaches 3 feet across.');
  const [patrolX, patrolZ] = from(6, 9, 17.5);
  items.push(activity(patrolX, patrolZ, {
    number: 1, rotY: toward(6, patrolX, patrolZ), accent: '#1f7fa8',
    title: 'Send the shark on patrol',
    target: 'Click the nearest shark → Program. (Look up — it is 9 feet above the sand, hanging in one place.)',
    steps: [ctrlStep('forever'), ctrlStep('repeat 40 times', 1), moveStep('move forward 0.5 feet', 2), moveStep('rotate 180 degrees', 1), ctrlStep('repeat 40 times', 1), moveStep('move forward 0.5 feet', 2), moveStep('rotate 180 degrees', 1)],
    tip: 'Twenty feet out, turn, twenty feet back. move forward goes the way the shark is POINTING, so the rotate is what actually sends it home — take it out and the shark just keeps going in one direction for ever.',
  }));

  // --- 7. Where the bottom drops away --------------------------------------------------------------------
  // The whale goes round a slow circle out over the drop, near side first. It is quiet: a green arrow eighty feet out
  // over nothing would be the brightest thing in the view.
  items.push({
    ...model('blue-whale', -136, 92, { scale: 3.3, square: true, rotY: facing(0, 0, -0.67, -0.74), homeFromRecord: true, programQuiet: true, text: 'forever\n  move forward 0.08 feet\n  rotate 0.1 degrees' }),
    y: 13, absoluteY: true,
  });
  reef(...from(7, 27, -25), 9, 6, 18, 193, 0.7);
  for (const [a, r, name, options] of [[19, 16, 'barrel-sponge', { height: 5, seed: 41 }], [19, -15.5, 'sea-fan', { height: 7.5, seed: 43 }], [25, -9.5, 'sea-fan', { height: 6.5, seed: 45 }], [26, 20, 'coral-colony', { kind: 'whips', size: 6, seed: 47 }], [12, 17.5, 'coral-colony', { kind: 'soft', size: 5, seed: 49, color: 0xe85a30 }], [11.5, -17, 'tube-sponge', { height: 4.4, count: 6, seed: 53 }], [27, 7, 'coral-colony', { kind: 'table', size: 5, seed: 55 }]]) put(name, ...from(7, a, r), options, { rotY: toward(7, ...from(7, a, r)) });
  put('jellyfish-drift', ...from(7, 33, 15), { count: 6, size: 1.8, radius: 9, height: 12, color: 0xf0a8d8, seed: 49 }, { y: 14 });
  shoal('anthias', ...from(7, 22, -8), 4.5, { count: 34, length: 0.8, radius: 8, rise: 6, seed: 231, scatter: 1.2 });
  placard(7, 12.5, 8.4, DEEP, 'Blue whale', 'The largest animal ever known', 'Nothing we know of that has ever lived was bigger: a blue whale can grow to about 100 feet long, and this one is about 80. It has no teeth. Plates of baleen strain tiny krill out of huge mouthfuls of water. And it is a mammal like you, so it has to come up for every breath.');

  // --- 8. The divers' platform, and the way home ---------------------------------------------------------
  const [deckX, deckZ] = from(8, 29, 0); const deckTurn = toward(8, deckX, deckZ);
  put('dive-platform', deckX, deckZ, { radius: 17, depth: CEILING - 1 }, { rotY: deckTurn });
  for (const [id, a, r, scale] of [['great-barrier-reef', 24, -5.2, 0.76], ['ocean-zones', 36.5, 1, 0.8], ['coral-atoll', 25, 9, 0.76]]) { const [x, z] = from(8, a, r); items.push(model(id, x, z, { scale, y: 0.12, square: true, rotY: toward(8, x, z) })); }
  put('sea-submersible', ...from(8, 27, 26), { length: 14 }, { y: 2.2, rotY: toward(8, ...from(8, 27, 26)) + 0.5 });
  shoal('yellow', ...from(8, 24, 10), 10, { count: 16, length: 1.1, radius: 10, rise: 4, seed: 233, scatter: 0.5 });
  put('coral-colony', ...from(8, 13, 12.5), { kind: 'staghorn', size: 3.6, seed: 57, color: 0xe070a8 });
  const [doorX, doorZ] = from(8, 31, -23);
  items.push(prop('world-portal', doorX, doorZ, { rotY: toward(8, doorX, doorZ), options: { title: 'THE PARK', subtitle: 'Back up to dry land — the meadow, the pond and the bandstand', world: 'park', accent: '#2f8f5b', face: '#123043' } }));

  // --- What closes the view --------------------------------------------------------------------------------
  for (const [x, z, r, h, n, seed] of [[104, 20, 10, 11, 14, 301], [-104, -14, 10, 9, 14, 311], [30, 104, 9, 7, 12, 313], [100, 66, 9, 9, 12, 317], [-8, 112, 8, 6, 10, 331]]) reef(x, z, r, h, n, seed, 0.42);
  for (const [x, z, seed] of [[52, -18, 337], [-30, 40, 347], [28, 48, 349], [-70, -2, 353], [36, -46, 359], [-34, -62, 367]]) put('coral-garden', x, z, { radius: 5, count: 7, height: 0.9, seed, detail: 0.7 });

  items.push(...browserStation(13, 67, { faceX: SPAWN.x, faceZ: SPAWN.z }));
  // One light, behind the back wall of the moray's cave: it lifts the hole off black and can never be seen itself.
  items.push(orb(...from(3, 40, -8), 3));

  return {
    theme: 'sea', spawn: { ...SPAWN }, items,
    trail: {
      title: 'Under the Sea', surface: 'sand', posts: 'white', mapSide: -1, loop: true, ground: '#e4d5a4',
      features: [
        { x: 0, z: -8, w: 86, d: 34, color: '#e58aa0' }, { x: 62, z: 38, r: 13, color: '#f0a070' }, { x: 98, z: -32, r: 13, color: '#c98a6a' }, { x: 84, z: -72, r: 22, color: '#8fbf6a' },
        { x: 8, z: -94, w: 88, d: 18, color: '#b08a5c' }, { x: -132, z: 96, r: 38, color: '#3f7fc0' }, { x: deckX, z: deckZ, r: 15, color: '#c9d2d6' },
      ],
      stops: STOPS,
    },
  };
}
