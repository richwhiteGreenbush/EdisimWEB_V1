import { prop, model, block, facing, orb, ctrlStep, moveStep, activity, browserStation, ORB_WARM } from './kit.js';

// ---------------------------------------------------------------------------
// Ancient Egypt -- the Giza plateau
// ---------------------------------------------------------------------------

// Everything here is built at ONE consistent 1:5 (see the note at the top of
// EgyptProps.js). At true size the Great Pyramid's base alone is 756ft -- wider than the
// entire walkable world, which is clamped to a 195ft radius -- and the monuments stand a
// quarter-mile apart. What survives 1:5 is every proportion a student can actually
// compare, and those are the lesson: Menkaure is less than half the height of the other
// two; the Sphinx is about as long as Menkaure's base is wide; Khafre only LOOKS taller
// than Khufu because it stands on higher ground. Each placard states the real dimension.
//
// The composition is the photograph everyone has seen: the Sphinx in the near ground with
// Khafre rising directly behind it. That is why Khafre sits on the centre line and Khufu,
// which is really the bigger one, is offset to the left where its size can be compared
// rather than blocked.
export default function egyptLayout() {
  const items = [];

  // --- The Sphinx and its enclosure ---------------------------------------
  // Facing +Z, back toward the spawn. The real Sphinx faces east toward the sunrise; here
  // it faces the arrival, because a monument whose entire identity is its FACE cannot be
  // introduced back-on. The causeway behind it runs to Khafre exactly as the real one does.
  items.push(model('great-sphinx', 0, 34, { square: true, scale: 2.18 })); // 48ft: one fifth of 240

  // The Dream Stela stands between the real Sphinx's paws -- Thutmose IV's account of
  // falling asleep in its shadow and being told to dig it out of the sand. Placed just
  // ahead of the paws instead of between them, where it can actually be read.
  items.push(prop('stela', 15, 52, { rotY: facing(15, 52, 0, 72), options: { width: 5, height: 9, seed: 31 } }));

  items.push(
    prop('info-placard', -9, 59, {
      rotY: 0.6,
      options: {
        eyebrow: 'c. 2500 BC',
        title: 'The Great Sphinx',
        accent: '#8c6b3f',
        body:
          'Really 240ft long and 66ft tall — carved from one ridge of limestone left standing when the quarry around it was cut away. It is not built from blocks. The head is much too small for the body because it is cut from a harder layer of rock that has worn away far more slowly. The nose has been missing for centuries, and the plaited beard is in a museum.',
      },
    }),
  );

  // The valley temple, south-east of the Sphinx, where the real one is. Bare Aswan granite
  // with no carving at all -- the deliberate contrast with every other surface here.
  items.push(prop('valley-temple', -34, 46, { rotY: 0.16 }));
  items.push(
    prop('info-placard', -20, 60, {
      rotY: -0.5,
      options: {
        eyebrow: 'Khafre’s valley temple',
        title: 'Stone with nothing written on it',
        accent: '#7d5044',
        body:
          'Most Egyptian buildings are covered in carving. This one is completely plain: square granite piers and slab lintels, and not one hieroglyph. The granite was floated 500 miles down the Nile from Aswan. Some blocks weigh 200 tons.',
      },
    }),
  );

  // --- The three pyramids -------------------------------------------------
  // Khafre on the centre line, directly behind the Sphinx, with its casing cap.
  items.push(
    prop('giza-pyramid', 30, -84, {
      options: { baseWidth: 706 / 5, height: 471 / 5, courses: 32, capHeight: 471 / 5 * 0.33, seed: 61 },
    }),
  );
  items.push(
    prop('cartouche-plaque', 34.3, 6.3, {
      rotY: facing(34.3, 6.3, 46, 34),
      options: { label: 'KHAFRE', sub: 'Really 471 ft tall — the cap is its original casing' },
    }),
  );

  // Khufu, the Great Pyramid, offset left. Bigger than Khafre and standing on lower
  // ground, which is the whole comparison.
  items.push(model('pyramid-of-giza', -122, -58, { square: true, scale: 4.15 })); // 151ft: one fifth of 756
  items.push(
    prop('cartouche-plaque', -127, 41, {
      rotY: facing(-127, 41, -114, 66),
      options: { label: 'KHUFU', sub: 'Really 481 ft — 2.3 million blocks' },
    }),
  );

  // Menkaure, right and much smaller, with its granite lower courses.
  items.push(
    prop('giza-pyramid', 148, -22, {
      options: { baseWidth: 344 / 5, height: 213 / 5, courses: 22, graniteCourses: 4, seed: 71 },
    }),
  );
  items.push(
    prop('cartouche-plaque', 127, 31, {
      rotY: facing(127, 31, 126, 58),
      options: { label: 'MENKAURE', sub: 'Really 213 ft — under half its neighbours' },
    }),
  );

  // The queens' pyramids -- three small satellites beside Menkaure, as at the real site.
  // They also give the eye something to measure the big ones against.
  for (let i = 0; i < 3; i++) {
    items.push(
      prop('giza-pyramid', 184 - i * 13, 32 + i * 7, {
        options: { baseWidth: 8.5 - i * 0.7, height: 5.6 - i * 0.5, courses: 9, seed: 80 + i, entrance: false },
      }),
    );
  }

  // --- Khufu's ship -------------------------------------------------------
  // Found sealed in a pit beside the Great Pyramid in 1954, in 1,224 pieces. Placed out on
  // the plain toward Khufu where a student walking over to compare the pyramids passes it.
  items.push(prop('solar-barque', -84, 44, { rotY: 1.35 }));
  items.push(
    prop('info-placard', -92, 60, {
      rotY: 0.9,
      options: {
        eyebrow: 'Found 1954',
        title: 'Khufu’s ship',
        accent: '#8d6a41',
        body:
          'A 143ft cedar ship, sealed in a pit beside the Great Pyramid and found in 1,224 pieces. Rebuilt, it floats. It is the oldest large ship anywhere in the world, it has no keel, and it is sewn together with rope rather than nailed. The high curled ends copy a boat made of reeds.',
      },
    }),
  );

  // --- Mastaba field ------------------------------------------------------
  // The plateau between the monuments is not empty: it is covered in the flat-topped tombs
  // of officials, laid out in streets. Without them Giza reads as three objects on a
  // plain, which is the commonest way pictures of it mislead.
  // One cemetery, in streets, the way the officials' tombs really stand beside the pyramids.
  const mastabaSpots = [
    [68, 12, -0.1], [87, 14, -0.1], [106, 16, -0.1],
    [70, 28, -0.1], [106, 32, -0.1],
    [-38, -16, 0.1],
  ];
  mastabaSpots.forEach(([x, z, rotY], i) => {
    items.push(
      prop('mastaba', x, z, {
        rotY,
        options: { width: 12 + (i % 3) * 3, depth: 8 + (i % 2) * 2, height: 4 + (i % 3) * 0.8, seed: 140 + i * 7 },
      }),
    );
  });

  // --- Obelisks flanking the approach -------------------------------------
  items.push(prop('obelisk', -13, 84, { options: { height: 22, seed: 21 } }));
  items.push(prop('obelisk', 13, 84, { options: { height: 22, seed: 24 } }));

  // --- Palms and desert ---------------------------------------------------
  // A palm band along the EAST edge, where the cultivated Nile valley meets the desert.
  // That edge is abrupt in Egypt -- you can stand with one foot on each -- and a band
  // rather than a scatter is what shows it.
  //
  // The band runs north-south at x = 96..156, deliberately NOT across the arrival
  // sightline. The first pass ran it straight in front of the spawn at z = 96..114 and a
  // 19ft palm landed 9.7ft from the player, filling the middle of the screen with a trunk
  // -- the same "nothing tall near the spawn" rule the Park's canopy note records, found
  // the same way, by standing there and looking.
  const palmSpots = [
    [100, 132], [130, 122], [118, 70], [126, 84], [128, 104], [142, 92],
    [-128, 96], [-146, 80],
  ];
  palmSpots.forEach(([x, z], i) => {
    items.push(prop('date-palm', x, z, { options: { height: 20 + (i % 4) * 3, seed: 200 + i * 13 } }));
  });

  // Sand drifts across the open ground, thickest where the wind piles it against things.
  const driftSpots = [
    [-52, -8, 18], [30, 66, 12], [-160, 40, 20], [128, 34, 14], [-40, 88, 13],
    [160, 66, 18], [-104, 92, 16], [54, 92, 14],
  ];
  driftSpots.forEach(([x, z, size], i) => {
    items.push(prop('sand-drift', x, z, { options: { size, seed: 300 + i * 11 } }));
  });

  // Loose rock, reusing the Moon's boulder field with desert colours -- an impact-free
  // scatter is the same geometry problem on any world, and only the mineral colour differs.
  items.push(prop('moon-rocks', -58, 22, { options: { count: 9, spread: 16, colors: [0xb5a081, 0x9c8a6a, 0xc9b48d], seed: 401 } }));
  items.push(prop('moon-rocks', 160, 46, { options: { count: 8, spread: 14, colors: [0xa8926f, 0xbfa87e, 0xd0bb95], seed: 403 } }));

  // --- Wayfinding and welcome ---------------------------------------------
  items.push(
    prop('info-placard', 12, 84, {
      rotY: facing(12, 84, 0, 92),
      options: {
        eyebrow: 'The Giza plateau',
        title: 'One fifth of true size',
        accent: '#8c6b3f',
        body: 'Everything here is built at one fifth of true size, so you can walk round all of it. Every sign gives the real one.',
      },
    }),
  );

  items.push(...browserStation(-9, 96, { faceX: 0, faceZ: 118 }));

  // --- Programming challenges ---------------------------------------------
  items.push(
    activity(-27, 96, {
      number: 1,
      rotY: facing(-27, 96, -12, 108),
      accent: '#c2861f',
      title: 'Raise the obelisk',
      target: 'Click the left-hand obelisk → Program.',
      steps: [
        ctrlStep('repeat 20 times'),
        moveStep('move up by 0.6 feet', 1),
        ctrlStep('wait 0.15 seconds', 1),
      ],
      tip: 'Egyptian crews raised these by hauling them upright onto a base with ropes and sand — no cranes, no pulleys. Yours cheats and floats. Change 0.6 to 0.1 and watch how much more convincing slow is than fast, then put "go back to start" on the end to drop it home again.',
    }),
  );

  items.push(
    activity(-56, 62, {
      number: 2,
      rotY: facing(-56, 62, -72, 76),
      accent: '#7d5044',
      title: 'Sail the ship of the sun',
      target: 'Click Khufu’s ship → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('move forward 22 feet', 1),
        ctrlStep('wait 2 seconds', 1),
        moveStep('rotate 180 degrees', 1),
        moveStep('move forward 22 feet', 1),
        ctrlStep('wait 2 seconds', 1),
        moveStep('rotate 180 degrees', 1),
      ],
      tip: 'move forward follows the hull, so the rotate genuinely turns the boat round rather than just spinning it on the spot. Swap move forward for glide 40 feet over 6 seconds and it stops teleporting and starts steaming.',
    }),
  );

  // --- Lighting -----------------------------------------------------------
  // Under the valley temple's roof slabs, which is the one genuinely enclosed space here.
  items.push(orb(-34, 44, 8, ORB_WARM));
  items.push(orb(-34, 52, 8, ORB_WARM));
  // Grazing the Sphinx's face from below and in front, the way a monument is lit at night.
  items.push(orb(0, 58, 3, ORB_WARM));

  // The green edge of the valley, where the food for all of this was grown.
  items.push(model('shaduf', 108, 94, { rotY: facing(108, 94, 78, 98) }));
  items.push(model('archimedes-screw', 112, 117, { rotY: facing(112, 117, 76, 96) }));
  items.push(
    prop('info-placard', 93, 101, {
      rotY: facing(93, 101, 76, 96),
      options: {
        eyebrow: 'Lifting the Nile', title: 'Two ways to raise water', accent: '#4e7a3a',
        body: 'The long pole is a shaduf: pull the bucket down, let it fill, and the weight on the other end does the lifting. The turning tube is an Archimedes screw, a much later invention that carries water up in pockets. Nile water grew the food of everyone who built what you have just walked past.',
      },
    }),
  );

  // A dust devil wandering over the open sand: the one thing here that is never still.
  items.push(prop('dust-devil', -20, 4, {
    options: { height: 30, radius: 4.5, color: 0xe6cf9c, tint: '226,200,148', seed: 11 },
    program: [block('forever', {}, [block('glide', { feet: 1.6, seconds: 0.5 }), block('rotate', { degrees: 12 })])],
    programQuiet: true,
  }));

  return {
    theme: 'egypt', spawn: { x: 0, z: 118, yaw: 0 }, items,
    trail: {
      surface: 'flagstone', color: 0xd9c39a, loop: true, ground: '#e8d3a0',
      features: [
        { x: 30, z: -84, w: 141, d: 141, color: '#d9b877' }, { x: -122, z: -58, w: 151, d: 151, color: '#d9b877' },
        { x: 148, z: -22, w: 69, d: 69, color: '#c08a68' }, { x: 108, z: 92, r: 26, color: '#8fbf6a' },
      ],
      via: [[44, 112], [18, 126]],
      stops: [
        { title: 'The Great Sphinx', icon: '🦁', view: [0, 78, 0, 34, 7] },
        { title: 'Valley Temple', icon: '🏛️', view: [-28, 78, -34, 46, 6], side: -1 },
        { title: 'Khufu’s Ship', icon: '🚣', view: [-72, 76, -84, 44, 5] },
        { title: 'The Great Pyramid', icon: '🔺', view: [-114, 66, -122, -10, 34], pin: [-122, -20] },
        { title: 'Khafre’s Pyramid', icon: '🔺', view: [46, 34, 30, -30, 34], via: [[-104, 34], [-56, 24], [-24, 4], [14, 2]], pin: [30, -50] },
        { title: 'City of Tombs', icon: '🚪', view: [82, 52, 88, 20, 4] },
        { title: 'Menkaure’s Pyramid', icon: '🔺', view: [126, 58, 148, 10, 22], pin: [148, -10] },
        { title: 'The Green Valley', icon: '🌴', view: [76, 96, 109, 98, 5.5], side: -1, via: [[112, 66], [84, 78]] },
      ],
    },
  };
}
