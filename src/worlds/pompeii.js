import {
  prop, model, orb, facing, ctrlStep, moveStep, lookStep, activity, browserStation, ORB_WARM,
} from './kit.js';

// ---------------------------------------------------------------------------
// Ancient Pompeii
// ---------------------------------------------------------------------------

// 24 August AD 79, early afternoon. The town is NOT a ruin here, and that is the whole
// design: every picture a student has seen is of broken wall stumps in bright sunshine,
// but the point of Pompeii is that it was an ordinary working town on an ordinary day.
// So the buildings stand, the bar is stocked, the street is intact -- and Vesuvius is
// going up behind them. The ruin is the consequence, not the subject.
//
// One street runs north to the forum, and the temple at the forum's head stands dead in line with the
// mountain, as the real one does. The trail then leaves by the forum's south-east corner and comes back
// round the east side: the amphitheatre, the volcano cut open, and last the people it buried.
export default function pompeiiLayout() {
  const items = [];
  const SP = { x: 0, z: 104 };

  // --- Vesuvius -----------------------------------------------------------
  // The eruption column is a PLINIAN one -- named for Pliny the Younger, who watched this exact
  // eruption and described it as an umbrella pine: a narrow trunk going up fast, then a flat spreading
  // canopy where it stops rising. That flat top is the identifying feature, not a widening plume.
  items.push(prop('vesuvius', -6, -236, { options: { height: 92, baseRadius: 104, columnHeight: 150, seed: 3 } }));

  // --- The street ---------------------------------------------------------
  for (let i = 0; i < 2; i++) {
    items.push(prop('pompeii-street', 0, 62 - i * 48, { options: { length: 48, width: 24, road: 12, seed: 11 + i, crossing: true } }));
  }
  // Roman houses face INWARD onto their courtyards, so a street frontage has almost no
  // windows -- which is itself worth seeing, and is why these read as blank and solid.
  for (const [x, z, width, height, seed] of [
    [-22, 66, 28, 17, 18], [-22, 18, 28, 15, 27], [22, 66, 26, 15, 21], [22, 37, 27, 18, 32],
  ]) items.push(prop('pompeii-villa', x, z, { rotY: x < 0 ? Math.PI / 2 : -Math.PI / 2, options: { width, depth: 20, height, seed } }));

  // The bar, opening straight onto the street. There are about 80 of these in Pompeii and
  // they are the clearest sign that this was a town where ordinary people bought hot food
  // on the way home rather than cooking it.
  items.push(prop('thermopolium', -15, 43, { rotY: Math.PI / 2, options: { length: 12, seed: 23 } }));
  items.push(
    prop('info-placard', -7.4, 53, {
      y: 1, rotY: facing(-7.4, 53, 4, 43),
      options: {
        eyebrow: 'A bar on the corner', title: 'Thermopolium', accent: '#9e3b28',
        body: 'Roman fast food. The round holes in the counter held dolia — big jars of stew, wine and hot food. There are about eighty of these in Pompeii, because most flats had no kitchen and no chimney. The counter top is made of broken scraps of marble, which is exactly how the real ones look.',
      },
    }),
  );

  // --- A painted house, with its roof off so the walls can be seen --------
  items.push(prop('fresco-wall', 27, 12, { rotY: -Math.PI / 2, options: { width: 15, height: 10, seed: 42 } }));
  items.push(prop('fresco-wall', 19.6, 4.2, { options: { width: 13.4, height: 10, seed: 43 } }));
  items.push(prop('fresco-wall', 19.6, 19.8, { rotY: Math.PI, options: { width: 13.4, height: 10, seed: 45 } }));
  items.push(prop('pompeii-dog-mosaic', 18.6, 12, { rotY: -Math.PI / 2, options: { width: 12.5, depth: 13 } }));
  items.push(
    prop('info-placard', 8.6, 2.4, {
      y: 1, rotY: facing(8.6, 2.4, -4, 12),
      options: {
        eyebrow: 'What the walls looked like', title: 'Pompeian red', accent: '#9e3b28',
        body: 'Almost every room in town was painted, floor to ceiling, in deep red and ochre fields divided by thin painted architecture with a small picture in the middle. The colour is so associated with this one town that painters still call it Pompeian red. The floor says CAVE CANEM: beware of the dog.',
      },
    }),
  );
  items.push(prop('pompeii-fountain', -15.4, -3, { rotY: Math.PI / 2, options: { seed: 61 } }));

  // --- The forum ----------------------------------------------------------
  items.push(prop('pompeii-square', 0, -46, { options: { width: 60, depth: 72, seed: 71 } }));
  items.push(prop('pompeii-temple', 0, -92, { options: { width: 28, depth: 40, seed: 51 } }));
  items.push(prop('forum-colonnade', -35, -46, { rotY: Math.PI / 2, options: { bays: 7, spacing: 8, height: 13, seed: 29 } }));
  items.push(prop('forum-colonnade', 35, -46, { rotY: -Math.PI / 2, options: { bays: 7, spacing: 8, height: 13, seed: 33 } }));
  items.push(model('market-stall', -19, -38, { rotY: Math.PI / 2 }));
  items.push(model('market-stall', -19, -54, { rotY: Math.PI / 2 }));
  items.push(
    prop('info-placard', -9, -22, {
      rotY: facing(-9, -22, 0, -8),
      options: {
        eyebrow: 'The town square', title: 'The Forum', accent: '#c98b3a',
        body: 'Law courts, temples, the market and the town council all opened onto this one paved square, and no carts were allowed in it. Every Roman town of any size was laid out around one, which is why a Roman who had never been here would still have known exactly where to find things.',
      },
    }),
  );

  // --- The amphitheatre ---------------------------------------------------
  // Turned so that one of its two open passages faces the trail, and the arena shows through it.
  items.push(prop('amphitheatre', 104, -46, { rotY: 0.977, options: { radiusX: 42, radiusZ: 34, height: 15, seed: 31 } }));
  items.push(prop('gladiator', 101, -38, { rotY: 1.9, options: { tunic: 0xb04a3a, seed: 3 } }));
  items.push(prop('gladiator', 108, -41, { rotY: -1.24, options: { tunic: 0x3a6a8a, seed: 5 } }));
  items.push(
    prop('info-placard', 68, -14, {
      rotY: facing(68, -14, 66, 10),
      options: {
        eyebrow: 'Built about 70 BC', title: 'The Amphitheatre', accent: '#8a4630',
        body: 'The oldest stone amphitheatre that still stands anywhere — a hundred and fifty years older than the Colosseum. It held 20,000 people, which is more than lived in the town. In AD 59 a riot broke out here between locals and visitors from Nuceria and the Senate banned games for ten years.',
      },
    }),
  );

  // --- The volcano, cut open ----------------------------------------------
  items.push(model('cutaway-volcano', 100, 54, { rotY: facing(100, 54, 70, 56) - 0.8 }));
  items.push(prop('pompeii-ash-column', 100, 54, { y: 12.4, options: { height: 8 } }));

  // --- The casts ----------------------------------------------------------
  // In 1863 Giuseppe Fiorelli realised the voids in the ash were body-shaped and poured
  // plaster into them. Last on the trail and off the town's street: these are the most
  // affecting objects in archaeology and they should be come upon, not paraded.
  items.push(prop('plaster-cast', 68, 97, { rotY: 0.9, options: { pose: 'curled', seed: 37 } }));
  items.push(prop('plaster-cast', 71, 104, { rotY: -0.5, options: { pose: 'curled', seed: 39 } }));
  items.push(prop('plaster-cast', 75.5, 99, { rotY: -1.2, options: { pose: 'seated', seed: 43 } }));
  items.push(prop('pompeii-garden-wall', 82, 101, { rotY: -Math.PI / 2, options: { length: 30, seed: 97 } }));
  items.push(prop('pompeii-garden-wall', 71, 116.5, { rotY: Math.PI, options: { length: 21, seed: 98 } }));
  items.push(
    prop('info-placard', 64.5, 88.6, {
      rotY: facing(64.5, 88.6, 54, 98),
      options: {
        eyebrow: 'Found 1863', title: 'The casts', accent: '#5a5045',
        body: 'The ash set hard around the people who died in it. Their bodies decayed and left holes. In 1863 Giuseppe Fiorelli worked out what the holes were and filled them with plaster — so these are casts of an empty space, not of a body. More than 1,000 bodies have been found, and about 100 casts made.',
      },
    }),
  );

  // --- Ash ---------------------------------------------------------------
  // The fall on the first day was pumice: light, dry, and it piled up like grey snow.
  items.push(prop('ash-fall', 0, 46, { options: { radius: 40, height: 40, count: 420, seed: 43, scenery: true } }));
  items.push(prop('ash-fall', 0, -46, { options: { radius: 40, height: 44, count: 420, seed: 47, scenery: true } }));
  items.push(prop('ash-fall', 82, 40, { options: { radius: 56, height: 42, count: 420, seed: 51, scenery: true } }));
  [[-13, 84, 8], [13.5, 84, 7], [-26, -14, 9], [25, -76, 10], [-24, -78, 9], [50, 40, 14], [78, 110, 8], [48, -40, 10]].forEach(([x, z, size], i) => {
    items.push(prop('sand-drift', x, z, { options: { size, color: 0xc4bdb0, seed: 300 + i * 9 } }));
  });

  // --- The rest of the town, and the country round it ---------------------
  for (const [x, z, turn, width, seed] of [
    [-56, 78, 0.4, 26, 24], [-60, 34, 1.4, 30, 40], [-62, -14, 1.6, 26, 57], [46, 70, 1.6, 24, 44], [58, -92, -0.4, 30, 62], [-54, -98, 0.3, 28, 66],
  ]) items.push(prop('pompeii-villa', x, z, { rotY: turn, options: { width, depth: 18, height: 13, shops: false, seed } }));
  [[-40, 100, 36], [-84, 56, 40], [-92, 4, 34], [-88, -60, 42], [-40, -128, 36], [38, -130, 40], [140, 20, 38], [138, 92, 42], [112, 112, 34], [40, 122, 30], [152, -96, 40]].forEach(([x, z, height], i) => {
    items.push(prop('stone-pine', x, z, { rotY: i * 1.3, options: { height, seed: 9 + i } }));
  });
  [[-36, 90], [-41, 50], [-40, 4], [43, 18], [87, 92], [87, 102], [87, 112], [126, 40], [-24, -122], [22, -122], [62, 122]].forEach(([x, z], i) => {
    items.push(prop('italian-cypress', x, z, { options: { height: 20 + (i % 3) * 5, seed: 4 + i } }));
  });

  // The vineyards: the old eruptions had made the best soil in Italy, and nobody knew why.
  for (const [x, z, turn, seed] of [[47, 30, 0, 95], [126, 74, -0.3, 96], [134, 34, 0.2, 98], [-84, 84, 0.3, 99], [-92, -28, -0.2, 101], [54, -122, 0.1, 103]]) {
    items.push(prop('pompeii-vineyard', x, z, { rotY: turn, options: { width: 25, depth: 20, rows: 5, seed } }));
  }
  items.push(model('goat', 84, 26, { rotY: -1.2, motion: { kind: 'watch' } }), model('goat', 88, 22, { rotY: 0.4 }));

  items.push(...browserStation(-10, 90, { faceX: SP.x, faceZ: SP.z }));

  // --- Programming challenges ---------------------------------------------
  items.push(
    activity(88, 40, {
      number: 1, rotY: facing(88, 40, 70, 56), accent: '#c2521f',
      title: 'Raise the ash column',
      target: 'Click the ash cloud on top of the model volcano → Program.',
      steps: [
        ctrlStep('repeat 30 times'),
        moveStep('move up by 1 feet', 1),
        lookStep('change size by 3 %', 1),
        ctrlStep('wait 0.1 seconds', 1),
      ],
      tip: 'It rises and spreads at the same time, which is what a Plinian column does — up fast, then flat at the top where the air stops it climbing. The real one reached 21 miles in about an hour. Pliny the Younger watched it from across the bay and wrote the only eyewitness account we have.',
    }),
  );
  items.push(
    prop('info-placard', 8.6, 65, {
      y: 1, rotY: facing(8.6, 65, 1, 80),
      options: {
        eyebrow: 'A day in AD 79', title: 'An ordinary afternoon', accent: '#9e3b28',
        body: 'This is a busy Roman town, and nobody in it knows yet what the smoke means. Look down at the road. Cart wheels wore those grooves into the stone. Rain ran down the street like a drain, so people crossed on the big stepping stones and kept their feet dry.',
      },
    }),
  );
  items.push(model('roman-chariot', 0, 60, { rotY: Math.PI }));
  items.push(
    activity(-9.4, 70, {
      number: 2, y: 1, rotY: facing(-9.4, 70, 0, 84), accent: '#9e3b28',
      title: 'Send a cart up the street',
      target: 'Click the chariot in the street → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('move forward 40 feet', 1), ctrlStep('wait 3 seconds', 1),
        moveStep('rotate 180 degrees', 1),
        moveStep('move forward 40 feet', 1), ctrlStep('wait 3 seconds', 1),
        moveStep('rotate 180 degrees', 1),
      ],
      tip: 'Look at the ruts worn into the basalt, and the raised stepping stones across the road. The gaps between the stones are exactly a cart axle wide — the street doubled as the drain, and you crossed it without stepping in it.',
    }),
  );

  // --- Lighting -----------------------------------------------------------
  items.push(orb(-19, 43, 8, ORB_WARM));
  items.push(orb(0, -85, 17, ORB_WARM));

  return {
    theme: 'pompeii', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'flagstone', color: 0xd6c6a6, loop: true, ground: '#dccba6',
      features: [
        { x: 0, z: 38, w: 13, d: 96, color: '#8f887d' }, { x: 0, z: -46, w: 60, d: 72, color: '#efe4ca' },
        { x: 0, z: -92, w: 28, d: 40, color: '#c9784f' }, { x: 104, z: -46, r: 36, color: '#d8b27a' }, { x: 100, z: 54, r: 13, color: '#b5563a' },
      ],
      via: [[34, 112], [12, 114]],
      stops: [
        { title: 'The Paved Street', icon: '🛞', view: [0, 84, 0, 50, 3] },
        { title: 'The Hot Food Bar', icon: '🍲', view: [4, 43, -15, 43, 4.5] },
        { title: 'The Painted House', icon: '🎨', view: [-4, 12, 24, 12, 4.5] },
        { title: 'The Forum', icon: '🏛️', view: [0, -8, 0, -90, 16] },
        { title: 'The Amphitheatre', icon: '🏟️', view: [66, 10, 104, -46, 6], via: [[24, -5], [46, -2]] },
        { title: 'Inside a Volcano', icon: '🌋', view: [70, 56, 100, 54, 7] },
        { title: 'The Casts', icon: '🤍', view: [54, 98, 74, 101, 2.6] },
      ],
    },
  };
}
