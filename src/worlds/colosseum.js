import {
  prop, model, facing, ctrlStep, moveStep, lookStep, activity, browserStation,
} from './kit.js';

// ---------------------------------------------------------------------------
// The Roman Colosseum
// ---------------------------------------------------------------------------

// The Flavian Amphitheatre at about a third of real size (see RomeProps.js for why), with
// the Arch of Constantine beside it and a corner of the Forum beyond.
//
// The spawn is off the building's long axis rather than square-on to it: a perfectly axial view of an
// ellipse hides the fact that it IS an ellipse. The trail goes once round the building, and into it
// through the gate at the east end, where the arena opens in front of you.
export default function colosseumLayout() {
  const items = [];
  const SP = { x: 62, z: 150 };
  const GLADIATORS = 3.55; // the height of the wooden deck they stand on

  // --- The amphitheatre ---------------------------------------------------
  // The surviving outer wall is set to the arc facing the spawn, so the student arrives
  // looking at four storeys of travertine rather than at the gap where they used to be.
  items.push(prop('colosseum', 0, 0, {
    options: { radiusX: 100, radiusZ: 82, height: 50, bays: 80, ruinFrom: 0.03, ruinTo: 0.52, seed: 5, passage: 8 },
  }));
  // Turned round, so the open tunnels are at the gate and the deck beyond them.
  items.push(prop('hypogeum', 0, 0, { rotY: Math.PI, options: { radiusX: 47, radiusZ: 29, deck: 0.72, seed: 11 } }));

  items.push(
    prop('info-placard', 29, 108, {
      rotY: facing(29, 108, 46, 122),
      options: {
        eyebrow: 'Built here at a third of full size', title: 'The Colosseum', accent: '#a8834a',
        body: 'The real one was begun in AD 72 and finished in about eight years. It is 615ft by 510ft and 157ft tall — bigger than this whole world, which is why it is built smaller here. Eighty arches ring the ground floor and they were numbered: your pottery ticket gave you a gate, a stair and a row, and fifty thousand people could clear the building in minutes. Modern stadiums still use the plan.',
      },
    }),
  );

  // --- The Arch of Constantine -------------------------------------------
  // Proportions matter more than size here: the real arch is 85ft wide and 69ft high, so
  // it is WIDER than it is tall. Built the other way round it reads as a gate tower.
  items.push(prop('arch-of-constantine', 136, 62, { rotY: facing(136, 62, 100, 100), options: { width: 34, height: 27, depth: 10, seed: 7 } }));
  items.push(
    prop('info-placard', 112, 74, {
      rotY: facing(112, 74, 100, 100),
      options: {
        eyebrow: 'Second-hand sculpture', title: 'The Arch of Constantine', accent: '#8a7f6c',
        body: 'Put up in 315 AD, and most of the carving on it is older than the arch: roundels from a monument of Hadrian\'s, panels from Marcus Aurelius, statues from Trajan. Faces were recut to look like Constantine. Historians argue about whether that was thrift, hurry, or a deliberate claim to stand in a line of good emperors.',
      },
    }),
  );
  items.push(model('roman-chariot', 118, 100, { rotY: facing(118, 100, 136, 62) + 0.5 }));

  // --- The arena ----------------------------------------------------------
  // The gladiators are the one thing here at true human size, which is deliberate: the building is at
  // a third, so a 5ft 6 figure standing in it gives the eye something it actually knows the size of.
  items.push(prop('gladiator', 6, 3, { y: GLADIATORS, rotY: -0.7, options: { height: 5.6, tunic: 0xb04a3a, seed: 3 } }));
  items.push(prop('gladiator', 2, 8, { y: GLADIATORS, rotY: 2.44, options: { height: 5.6, tunic: 0x3f6b8a, seed: 9 } }));
  items.push(
    prop('info-placard', 35.6, -4.6, {
      rotY: facing(35.6, -4.6, 43, 0),
      options: {
        eyebrow: 'Under the floor', title: 'The hypogeum', accent: '#9c6a4e',
        body: 'The arena floor is gone, so you can see the two storeys of tunnels underneath it. Thirty-two lifts worked by counterweight brought animals and scenery straight up into the arena through trapdoors. The wooden deck at one end is a modern reconstruction, put there so people can see how high the floor was.',
      },
    }),
  );
  // --- The gladiator school -----------------------------------------------
  // The Ludus Magnus really did stand beside the Colosseum, with a tunnel between the two.
  items.push(prop('gladiator-yard', 146, -36, { options: { radius: 26 } }));
  items.push(prop('gladiator', 161, -51, { y: 0.14, rotY: -Math.PI / 2, options: { height: 5.6, tunic: 0xb04a3a, seed: 3 } }));
  items.push(prop('gladiator', 127, -28, { y: 0.14, rotY: facing(127, -28, 126, -45), options: { height: 5.6, tunic: 0x3f6b8a, seed: 9 } }));
  items.push(prop('gladiator', 126, -45, { y: 0.14, rotY: facing(126, -45, 127, -28), options: { height: 5.6, tunic: 0x8a6a3f, seed: 15 } }));
  items.push(
    prop('info-placard', 114, -43.4, {
      rotY: facing(114, -43.4, 104, -34),
      options: {
        eyebrow: 'Mostly they did not die', title: 'Gladiators', accent: '#8c4a3a',
        body: 'A trained gladiator was expensive — years of feeding, coaching and doctoring — so the owner who lent him out wanted him back. Fights were refereed, and most ended with a surrender. Some were free men who volunteered for the money. Most were slaves or prisoners, and none of that was their choice.',
      },
    }),
  );

  // --- The broken side ----------------------------------------------------
  items.push(
    prop('info-placard', 74, -98, {
      rotY: facing(74, -98, 88, -110),
      options: {
        eyebrow: 'Two thirds of it is missing', title: 'Where the rest went', accent: '#8c7a56',
        body: 'It was not destroyed in a war. Earthquakes brought down the south side, and then for a thousand years Rome quarried it — the travertine went into palaces, bridges and St Peter\'s. What you can see of the outer wall is the piece nobody got round to taking. The holes all over it are where iron cramps were levered out.',
      },
    }),
  );
  [[52, -96, 9], [36, -108, 11], [100, -78, 8], [-50, -108, 12], [-84, -84, 10]].forEach(([x, z, spread], i) => {
    items.push(prop('travertine-rubble', x, z, { options: { spread, count: 9 + (i % 4), seed: 400 + i * 11 } }));
  });

  // --- How the city drank -------------------------------------------------
  items.push(
    prop('info-placard', -4, -108, {
      rotY: facing(-4, -108, 6, -96),
      options: {
        eyebrow: 'Fountains, baths and drains', title: 'Water from far away', accent: '#2f7f8a',
        body: 'Eleven aqueducts brought water into Rome, some from more than 50 miles away, with no pumps at all: the channel just slopes gently downhill the whole way. When it met a valley, it crossed on arches. This model is the Pont du Gard, a Roman aqueduct bridge in France. The water ran along the very top.',
      },
    }),
  );
  items.push(model('roman-aqueduct', -8, -124, { rotY: facing(-8, -124, 4, -98), scale: 1.25 }));

  // --- A corner of the Forum ---------------------------------------------
  items.push(prop('forum-columns', -134, -34, { rotY: facing(-134, -34, -106, -50), options: { count: 6, height: 26, spacing: 9, seed: 17 } }));
  items.push(prop('forum-columns', -150, -74, { rotY: facing(-150, -74, -106, -50) + 0.2, options: { count: 4, height: 21, spacing: 8, entablature: false, seed: 23 } }));
  items.push(
    prop('info-placard', -115, -58, {
      rotY: facing(-115, -58, -106, -50),
      options: {
        eyebrow: 'The middle of the Roman world', title: 'The Forum', accent: '#a8834a',
        body: 'Markets, law courts, temples, speeches and victory parades all happened in this one valley. When the empire fell apart the Forum filled up with earth, and for hundreds of years it was a pasture. People called it the Campo Vaccino, the cow field, and only the tops of some columns showed.',
      },
    }),
  );
  items.push(model('greek-amphora', -124, -52, { rotY: 1.2 }));
  items.push(prop('she-wolf-column', -122, 62, { rotY: facing(-122, 62, -104, 72) - 1.35, options: { height: 13, seed: 21 } }));
  items.push(
    prop('info-placard', -118, 74, {
      rotY: facing(-118, 74, -104, 72),
      options: {
        eyebrow: 'The city\'s own founding story', title: 'The she-wolf', accent: '#5c6b4a',
        body: 'Rome said it was founded by twins raised by a wolf. Romulus killed Remus in an argument over where the walls should go, and named the city after himself. Romans knew it was a legend and told it anyway — it says the place was built by outcasts and settled by force, which is closer to the truth than most founding stories manage.',
      },
    }),
  );
  items.push(prop('roman-fountain', -112, 84, { rotY: facing(-112, 84, -104, 72), options: { height: 3.6, seed: 31 } }));

  // --- The setting --------------------------------------------------------
  // Umbrella pines. They are the reason a photograph of this place is recognisable as Rome
  // rather than as any ruin anywhere, so there are enough of them to read as a stand.
  const pines = [
    [-152, 96, 36], [-132, 122, 32], [146, 118, 34], [172, 74, 30], [-172, -20, 33], [-138, -114, 31], [96, -146, 35], [44, -160, 32],
    [-56, -158, 30], [186, -40, 33], [120, 150, 29], [142, -92, 32], [-96, 150, 34], [4, 176, 30], [-46, 172, 33], [-172, 48, 30],
  ];
  pines.forEach(([x, z, height], i) => items.push(prop('stone-pine', x, z, { rotY: i * 1.7, options: { height, seed: 200 + i * 7 } })));
  const cypresses = [[-138, 72, 24], [-134, 82, 21], [160, 92, 23], [164, 50, 24], [-160, 18, 22], [-162, 8, 25], [-120, -96, 24], [-128, -100, 21], [70, -146, 23], [26, -158, 25], [150, 14, 24], [160, 8, 21]];
  cypresses.forEach(([x, z, height], i) => items.push(prop('italian-cypress', x, z, { options: { height, seed: 300 + i * 5 } })));

  items.push(...browserStation(48, 140, { faceX: SP.x, faceZ: SP.z }));

  // --- Programming challenges ---------------------------------------------
  items.push(
    activity(120, -13, {
      number: 1, rotY: facing(120, -13, 104, -34), accent: '#a8834a',
      title: 'March a gladiator round the yard',
      target: 'Click the gladiator in red, at the far side of the yard → Program.',
      steps: [
        ctrlStep('repeat 4 times'),
        moveStep('move forward 30 feet', 1),
        ctrlStep('wait 1 seconds', 1),
        moveStep('rotate 90 degrees', 1),
        ctrlStep('wait 0.5 seconds', 1),
      ],
      tip: 'Four sides, four right turns — 360 divided by 4 is 90, so he ends up exactly where he began. Try five sides: what angle do you need? Then swap move forward for glide 30 feet over 3 seconds and watch the difference between jumping and travelling.',
    }),
  );
  items.push(
    activity(117, -56, {
      number: 2, rotY: facing(117, -56, 104, -34), accent: '#8c7a56',
      title: 'Two gladiators, one signal',
      target: 'Click the gladiator in blue → Program. Then click the one in brown.',
      steps: [
        lookStep('say ready'),
        ctrlStep('wait 2 seconds'),
        lookStep('say fight'),
        ctrlStep('when an object says fight'),
        moveStep('move forward 14 feet', 1),
        lookStep('change color to red', 1),
      ],
      tip: 'The first three blocks go on ONE gladiator. The when-an-object-says block goes on the OTHER one — it sits and waits until it hears the word. This is how you make two objects work together instead of each doing its own thing.',
    }),
  );

  return {
    theme: 'colosseum', spawn: { ...SP, yaw: Math.atan2(SP.x, SP.z) }, items,
    trail: {
      surface: 'flagstone', color: 0xc9bda2, loop: true, ground: '#c9c78e',
      features: [
        { x: 0, z: 0, r: 88, color: '#d9c49a' }, { x: 0, z: 0, r: 40, color: '#b98a5e' }, { x: 136, z: 62, w: 34, d: 10, turn: -0.75, color: '#efe6d2' },
        { x: -8, z: -124, w: 40, d: 9, color: '#b9a37c' }, { x: 146, z: -36, r: 26, color: '#ecd9a4' },
      ],
      via: [[-62, 112], [-8, 134], [46, 160]],
      stops: [
        { title: 'The Outer Wall', icon: '🏟️', view: [51, 121, 20, 74, 22] },
        { title: 'Constantine’s Arch', icon: '🏛️', view: [100, 100, 136, 62, 12], pin: [136, 62] },
        { title: 'The Arena', icon: '⚔️', view: [43, 0, 0, 0, 6], via: [[106, 64], [112, 18], [96, 2], [66, 0.5]], pin: [14, 0], side: -1 },
        { title: 'Gladiator School', icon: '🛡️', view: [104, -34, 146, -36, 4], via: [[66, -0.5], [96, -3], [106, -14]] },
        { title: 'The Broken Side', icon: '🧱', view: [88, -110, 50, -54, 18], via: [[108, -74]], pin: [66, -76] },
        { title: 'Roman Water', icon: '💧', view: [6, -96, -8, -124, 6], via: [[52, -118]], side: -1, pin: [-8, -124] },
        { title: 'The Forum', icon: '🏛️', view: [-106, -50, -134, -34, 12], via: [[-60, -100]], post: [-117, -36] },
        { title: 'The She-Wolf', icon: '🐺', view: [-104, 72, -122, 62, 8], via: [[-112, 0], [-96, 44]] },
      ],
    },
  };
}
