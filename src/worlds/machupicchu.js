import {
  prop, model, orb, facing, asset, ctrlStep, moveStep, lookStep, activity, browserStation, ORB_WARM,
} from './kit.js';

// ---------------------------------------------------------------------------
// Machu Picchu
// ---------------------------------------------------------------------------

// The citadel on the ridge, mostly at true size -- an Inca house is a house and a terrace
// wall is eight feet of stone. Only the mountain is scaled.
//
// The trail is the site's own order: past the farming terraces, through the town up the west side to the
// Temple of the Sun, to the Intihuatana with Huayna Picchu behind it, and home down the east side.
export default function machuPicchuLayout() {
  const items = [];
  const SP = { x: 0, z: 128 };
  const card = (x, z, tx, tz, accent, eyebrow, title, body) => prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, accent, body } });

  // --- The agricultural sector -------------------------------------------
  // The terraces FLANK the approach; they do not cross it. A seven-step andenes bank is
  // 31ft of stone, and the first version of this world put two of them straight across the
  // arrival sightline -- which walled the entire citadel off behind a rampart. Turned side-on they
  // frame the walk in, and you read them as terraces because you can see the steps in profile.
  items.push(prop('inca-terraces', -76, 74, { rotY: 1.5, options: { width: 62, steps: 7, rise: 4.5, tread: 8.5, curve: 4, seed: 7 } }));
  items.push(prop('inca-terraces', 78, 70, { rotY: -1.5, options: { width: 56, steps: 6, rise: 4.5, tread: 8.5, curve: 3, crops: 'none', seed: 13 } }));
  items.push(prop('inca-terraces', -96, 2, { rotY: 1.45, options: { width: 46, steps: 5, rise: 4.2, tread: 8, curve: 3, crops: 'none', seed: 19 } }));
  // Eight steps climb exactly two terraces.
  items.push(prop('inca-stairs', -72.4, 60.2, { rotY: 1.5, options: { width: 5, steps: 8, rise: 1.12, run: 1.4, seed: 19 } }));
  items.push(card(-46, 98, -32, 92, '#7a8a4e', 'Not just flat ground', 'The terraces',
    'Each one is built in layers: broken rock at the bottom, then gravel, then sand, then topsoil carried up from the valley. Six feet of rain falls here every year, and the terraces drain it THROUGH the mountain instead of letting it wash the mountain away. That is why the site is still standing and most of what the Spanish built later is not.'));

  // --- The town -----------------------------------------------------------
  // Houses up the western side, facing the plaza. Roofs on some and not on others: what
  // survives is the stonework, and the thatch is all reconstruction.
  [[-54, 36, 18, 12, true, 0.9], [-58, 15, 16, 11, true, 1.35], [-52, -6, 15, 11, false, 1.75], [-58, -34, 17, 12, true, 1.5],
    [60, 34, 15, 11, true, -1.3], [62, 6, 14, 10, false, -1.5], [64, -24, 16, 11, true, -1.7]].forEach(([x, z, w, d, roofed, r], i) => {
    items.push(prop('inca-house', x, z, { rotY: r, options: { width: w, depth: d, wallHeight: 8, roofed, seed: 100 + i * 9 } }));
  });
  items.push(card(-32.8, 30.1, -20, 28, '#8f7d58', '7,970 feet up', 'A town in the clouds',
    'It was built about 1450 and left empty within a century. The stone is all that survived: every grass roof you see here is a modern copy. Look for the stone pegs sticking out of the end walls. Ropes went round them, to hold the roof on in the wind.'));

  // The walls between them, with their trapezoidal doorways -- the teaching object of the
  // whole world.
  items.push(prop('inca-wall', -30, 46, { rotY: 0.1, options: { width: 20, height: 9, doorway: true, niches: 2, seed: 5 } }));
  items.push(prop('inca-wall', 32, 42, { rotY: -0.1, options: { width: 18, height: 8.5, doorway: true, niches: 2, seed: 11 } }));
  items.push(card(-39.5, 60, -24, 70, '#8a8578', 'No mortar anywhere', 'How the stones fit',
    'Every block was shaped to fit the ones already laid — not cut to a standard size, which is why no two are alike and why the joints wander. A knife blade will not go into them. The walls lean inward and every door and window is a trapezoid, wider at the bottom: all of it is earthquake engineering, and it works.'));

  // --- The sacred sector --------------------------------------------------
  items.push(prop('temple-of-the-sun', -22, -14, { rotY: 0.6, options: { radius: 11, height: 12, seed: 11 } }));
  items.push(card(-14.5, 6.5, 0, 12, '#a39683', 'The only curved wall on the site', 'The Temple of the Sun',
    'A window here is cut so that at sunrise on the June solstice — midwinter in Peru — the light falls exactly along a line carved into the rock inside. The building is a calendar. It is built onto the living granite rather than onto foundations, and the masons cut the mountain to receive it.'));

  items.push(prop('intihuatana', 4, -66, { rotY: 0.2, options: { height: 6, seed: 13 } }));
  items.push(card(-3, -47, 8, -36, '#9a958c', '"The place that ties the sun"', 'The Intihuatana',
    'One piece of granite, carved where it stood out of the bedrock. Its edges point to the four directions and on two days a year, in November and January, the midday Sun is straight overhead and the pillar has almost no shadow. The Spanish smashed every one of these they found, as idols. This one survived because they never found the site.'));

  // --- Numbers in knots ---------------------------------------------------
  items.push(model('inca-quipu', 42, -48, { rotY: facing(42, -48, 28, -34) }));
  items.push(card(29.5, -47, 28, -34, '#b0563c', 'They had no alphabet', 'Knots for numbers',
    'The Inca kept their records on a quipu: cords tied in knots. Knots near the top count hundreds, then tens, then ones. Read the first cord on the left from top to bottom: 3, 5, 2, so 352. Scholars can read the numbers, but are still working out what some of the other cords say.'));

  // --- Water ---------------------------------------------------------------
  items.push(prop('inca-fountain', 42, 14, { rotY: facing(42, 14, 22, 18), options: { height: 4.2, seed: 23 } }));
  items.push(prop('inca-fountain', 42, 1, { rotY: facing(42, 1, 22, 14), options: { height: 4.2, seed: 29 } }));
  items.push(card(27.5, 5, 22, 18, '#5c7a86', 'Sixteen of them, running downhill', 'The fountains',
    'A spring on the mountainside feeds a stone channel nearly half a mile long, which drops through the city from one fountain to the next. The first one is at the top by the temple; the last is at the bottom. It still runs. Getting water to arrive where you want it, at the right speed, down a mountain, is the hardest thing on this site.'));

  // --- The landscape ------------------------------------------------------
  // Huayna Picchu behind the citadel, and two lesser peaks to give the ridge a horizon.
  items.push(prop('andean-peak', -18, -168, { options: { height: 132, baseRadius: 62, sugarloaf: true, seed: 29 } }));
  items.push(prop('andean-peak', 152, -86, { options: { height: 96, baseRadius: 58, sugarloaf: false, snow: true, seed: 37 } }));
  items.push(prop('andean-peak', -168, -60, { options: { height: 104, baseRadius: 64, sugarloaf: false, snow: true, seed: 41 } }));
  // Cloud lying in the valley, and it has to be FAR and LOW -- around the student's own
  // eye line, not above it. Brought in close, or lifted into the sky, it stops being
  // weather in a valley and becomes a white lump parked on the hillside beside you.
  items.push(prop('cloud-bank', -46, -176, { y: 14, absoluteY: true, options: { width: 200, depth: 70, seed: 31 } }));
  items.push(prop('cloud-bank', 172, -40, { y: 10, absoluteY: true, options: { width: 150, depth: 70, seed: 43 } }));
  items.push(prop('cloud-bank', -176, -112, { y: 12, absoluteY: true, options: { width: 140, depth: 60, seed: 47 } }));

  [[-74, -58, 9], [76, -56, 8], [-18, -92, 11], [50, -84, 8]].forEach(([x, z, s], i) => items.push(prop('granite-outcrop', x, z, { options: { size: s, seed: 500 + i * 7 } })));
  [[-58, 104], [70, 102], [-90, -36], [-40, -80], [30, -84], [18, 88]].forEach(([x, z], i) => items.push(prop('ichu-grass', x, z, { options: { radius: 6, count: 13, seed: 600 + i * 5 } })));

  // Colour, and every one of these is genuinely on this site -- inventing scenery to
  // brighten an educational world would be worse than leaving it grey.
  //
  // Polylepis (queñua) is the highest-growing tree in the world and its bark is bright
  // red-orange, peeling in papery sheets; it is the single most colourful living thing on
  // the ridge. Kept to the flanks and away from the arrival sightline, since a tree beats
  // a landmark on ANGLE rather than on size -- the lesson Seattle's cherries taught.
  [[-74, 114, 14], [84, 24, 13.5], [-76, -84, 17], [82, -72, 14]].forEach(([x, z, h], i) => items.push(prop('polylepis-tree', x, z, { options: { height: h, seed: 53 + i * 11 } })));

  // Bomarea, salvia, lupin and the small orchids the site is famous for -- over four
  // hundred species grow here, which is a fact the world can SHOW rather than state.
  [[-49, 58], [-4, 44], [46, 54], [20, -74]].forEach(([x, z], i) => items.push(prop('andean-flowers', x, z, { options: { radius: 4.5, count: 26, seed: 67 + i * 7 } })));

  // A kitchen plot by the houses. The andenes themselves are planted by incaTerraces, which
  // knows where its own treads are.
  items.push(prop('terrace-crop', -38, 6, { rotY: 1.4, options: { kind: 'maize', width: 13, depth: 6, seed: 71 } }));

  // THE HERD. These are `startup-llama` records, not props: one shipped model in
  // public/llama/ (see StartupAssets.loadLlamaModel) recoloured per animal, so seven
  // llamas cost one 117KB fetch and about 200 bytes of world file between them.
  //
  // Fleece colours are the real range a llama herd comes in -- white through fawn, brown,
  // grey and near-black -- because a herd in one colour reads as seven copies of one
  // object. Two carry a woven pack blanket: that is the iconic Andean image AND it is the placard's
  // own point about why there is no wheel anywhere in this empire.
  const llama = (x, z, height, fleece, rotY, seed, blanket = false, extra = {}) =>
    ({ ...asset('startup-llama', x, z, { height, rotY, options: { fleece, blanket, seed } }), ...extra });
  // This one faces the terraces, four feet from the wall, which is where activity 1's sums work out.
  items.push(llama(-72.7, 84.3, 5.6, 0xd8c29a, 1.5 + Math.PI, 37));
  items.push(llama(39, 70, 5.85, 0x8b6b47, facing(39, 70, 18, 76), 43, true, { motion: { kind: 'watch', speed: 1 } }));
  items.push(llama(47, 78, 5.35, 0xefe6d6, -2.3, 41));
  items.push(llama(50, 64, 5.2, 0x3f342c, -0.9, 47));
  items.push(llama(58, 72, 5.5, 0x9c958c, 2.4, 53));
  items.push(llama(60, 84, 5.7, 0xe8dcc4, -1.4, 59, true));
  items.push(llama(-14, 98, 5.4, 0xa5754e, 0.7, 61, false, { motion: { kind: 'watch', speed: 1 } }));
  items.push(card(27, 65.5, 20, 76, '#a08a62', 'Why there are no carts here', 'Llamas',
    'The Inca built 25,000 miles of road across the Andes and never used a wheel on any of it. A wheel is no use on a staircase cut into a cliff; a llama walks up it carrying a hundred pounds. They also refuse to move if you overload them, which makes them very hard to abuse.'));

  items.push(...browserStation(-10, 118, { faceX: SP.x, faceZ: SP.z }));

  // --- Programming challenges ---------------------------------------------
  items.push(
    activity(-46, 82, {
      number: 1, rotY: facing(-46, 82, -32, 92), accent: '#8a8578',
      title: 'Take a llama up the terraces',
      target: 'Click the llama facing the terraces → Program.',
      steps: [
        ctrlStep('repeat 6 times'),
        moveStep('glide 8 feet over 2 seconds', 1),
        moveStep('move up by 4.5 feet', 1),
        ctrlStep('wait 0.4 seconds', 1),
      ],
      tip: 'Each terrace is about eight feet deep and four and a half feet high, so this walks it up one step at a time. Glide travels the way the llama is facing; move up is always straight up, whichever way it points. Turn the llama round first and the same program climbs in a different direction.',
    }),
  );
  items.push(
    activity(24.5, -53, {
      number: 2, rotY: facing(24.5, -53, 8, -36), accent: '#7a8a4e',
      title: 'Make the sun tie itself',
      target: 'Click the Intihuatana stone → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('rotate 4 degrees', 1),
        lookStep('set size to 104 %', 1),
        ctrlStep('wait 0.2 seconds', 1),
        lookStep('set size to 100 %', 1),
        ctrlStep('wait 0.2 seconds', 1),
      ],
      tip: 'Set size to is ABSOLUTE — it always measures from the size the stone started at, so 104 then 100 makes it pulse instead of growing forever. Change size by would double it every pass and the stone would swallow the mountain in about ten seconds. Try it and see.',
    }),
  );

  // One warm light, inside the temple.
  items.push(orb(-22, -14, 8, ORB_WARM));

  return {
    theme: 'machupicchu', spawn: { ...SP, yaw: Math.atan2(-(0 - SP.x), -(-40 - SP.z)) }, items,
    trail: {
      surface: 'flagstone', color: 0xb5ab98, loop: true, ground: '#93b06a',
      features: [
        { x: -104, z: 74, w: 56, d: 62, color: '#b9b06c' }, { x: 102, z: 70, w: 48, d: 56, color: '#b9b06c' }, { x: -116, z: 2, w: 40, d: 46, color: '#b9b06c' },
        { x: -22, z: -14, r: 13, color: '#a8a294' }, { x: -18, z: -150, r: 40, color: '#5f7d4c' }, { x: 152, z: -86, r: 40, color: '#dfe6ea' }, { x: -168, z: -60, r: 40, color: '#dfe6ea' },
      ],
      via: [[24, 108], [18, 128], [5, 136]],
      stops: [
        { title: 'Farms on Steps', icon: '🌽', view: [-32, 92, -78, 76, 12], via: [[-2, 108]] },
        { title: 'Stones With No Glue', icon: '🧱', view: [-24, 70, -30, 46, 4.4] },
        { title: 'Town in the Clouds', icon: '🏠', view: [-20, 28, -56, 20, 7], via: [[-11, 52]] },
        { title: 'Temple of the Sun', icon: '☀️', view: [0, 12, -22, -14, 7] },
        { title: 'The Sun Stone', icon: '🪨', view: [8, -36, 1, -66, 14] },
        { title: 'Knots for Numbers', icon: '🪢', view: [28, -34, 42, -48, 4] },
        { title: 'Running Water', icon: '💧', view: [22, 18, 42, 9, 3], via: [[23, -10]] },
        { title: 'Llamas', icon: '🦙', view: [20, 76, 46, 71, 4], via: [[16, 46]] },
      ],
    },
  };
}
