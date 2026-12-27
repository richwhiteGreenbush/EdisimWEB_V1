import { prop, model, orb, block, ctrlStep, moveStep, lookStep, browserStation, facing, ORB_ROSE, ORB_WARM } from './kit.js';

// "Fantastic Voyage" -- the visitor has been shrunk down and is standing inside a chest.
//
// A beating heart is the middle of everything, because it is what every other organ is plumbed into. The
// path runs once round it, and each stop looks OUTWARD at one part of the body, so the heart is always
// behind you and the next exhibit is always in view ahead. See-through vessels arch from the heart's own
// mouths over the path to the lungs, the head and the arms, with blood cells travelling in them.
//
// The organs are the Model Database's own (they are far better than the ones this world was first built
// with), many times enlarged. Their walnut display stands are sunk into the floor and a cushion of tissue
// covers the place, so each one grows out of the body it belongs to.

// One accent hue per body SYSTEM, worn by the ring round the exhibit, its trail number and its placard.
const SYS = {
  respiratory: '#57c4e5',
  circulatory: '#ff5f6d',
  digestive: '#f4a83a',
  urinary: '#3fc09b',
  nervous: '#a78bfa',
  skeletal: '#d8cba6',
  cellular: '#e879b8',
  voyage: '#5fc9dd',
};

const HEART = { x: 0, z: 16, scale: 6, y: -4.5 };
const PATH = 56; // feet from the heart to the path

export default function voyageLayout() {
  const items = [];

  // Every place in this world is a bearing round the heart: 0 is toward the way in, 90 is to the west.
  const at = (bearing, r) => {
    const a = (bearing * Math.PI) / 180;
    return [HEART.x - Math.sin(a) * r, HEART.z + Math.cos(a) * r];
  };
  const view = (bearing, target, lookY) => [...at(bearing, PATH), ...target, lookY];

  // A place as it is seen from a stop: degrees to the right of straight ahead, and feet away.
  const seen = (stop, right, feet) => {
    const [x, z] = at(stop, PATH), a = ((stop + right) * Math.PI) / 180;
    return [x - Math.sin(a) * feet, z + Math.cos(a) * feet];
  };
  // An organ from the Model Database on its cushion, facing the stop it is seen from. `sink` puts its display
  // stand under the floor, and `stalk` is the stem of tissue that hides the rod holding it up.
  const organ = (id, stop, right, feet, { scale, sink = 0, accent, radius, height = 1.6, turn = 0, stalk, ...rest }) => {
    const [x, z] = seen(stop, right, feet);
    const rotY = facing(x, z, ...at(stop, PATH));
    items.push(prop('tissue-mound', x, z, { rotY, options: { radius, height, accent, seed: Math.round(x), ...(stalk ? { stalk } : {}) } }));
    items.push(model(id, x, z, { scale, y: -sink, rotY: rotY + turn, ...rest }));
  };
  const standing = (name, stop, right, feet, extra = {}) => {
    const [x, z] = seen(stop, right, feet);
    items.push(prop(name, x, z, { rotY: facing(x, z, ...at(stop, PATH)), ...extra }));
  };
  // On the left as you stand at a stop, since the numbered post is always on the right.
  const placard = (stop, eyebrow, title, body, accent, right = -38, feet = 15) => {
    standing('info-placard', stop, right, feet, { options: { eyebrow, title, body, accent, width: 2.8 } });
  };

  // --- The place ------------------------------------------------------------
  items.push(prop('body-cavity', 0, 18));
  items.push(prop('tissue-floor', 0, 18));
  // Cilia round the edges, with a gap behind the visitor for the artery they came in by.
  [[24, 88], [100, 172], [188, 260], [272, 336]].forEach(([from, to], i) => {
    items.push(prop('cilia-bank', 0, 18, { options: { from, to, seed: 5 + i, count: 54, ...(i % 2 ? { tip: 0xf08ad0 } : {}) } }));
  });
  items.push(prop('blood-cells', -34, 62, { y: 16, options: { count: 13, radius: 15, height: 20, seed: 5 } }));
  items.push(prop('blood-cells', 40, 30, { y: 22, options: { count: 13, radius: 16, height: 22, seed: 19 } }));

  // The way in, behind the visitor: turn round and look back down the artery.
  items.push(prop('artery-tunnel', 0, 141, { options: { length: 30, radius: 7.5 } }));
  items.push(orb(0, 143, 6, ORB_ROSE));
  items.push(prop('info-placard', -10.5, 121, {
    rotY: facing(-10.5, 121, 0, 108),
    options: {
      eyebrow: 'Artery',
      title: 'Everything here is enlarged',
      body: 'A real kidney is the size of your fist. At life size you could not walk round any of this, so every model here is many times too big. You came in through an artery. The biggest one, the aorta, is about as wide as a garden hose, and the smallest vessels are narrower than one red blood cell.',
      accent: SYS.circulatory,
      width: 2.8,
    },
  }));

  // --- 1 The heart ----------------------------------------------------------
  items.push(prop('tissue-mound', HEART.x, HEART.z, { options: { radius: 17, height: 2.6, accent: SYS.circulatory, seed: 3, stalk: { height: 14.5, r: 1.9, x: 0.4 } } }));
  items.push(
    model('human-heart', HEART.x, HEART.z, {
      scale: HEART.scale,
      y: HEART.y,
      objectName: 'heart',
      homeFromRecord: true,
      // Lub, then a smaller dub, then a rest: about 69 beats a minute, which is 100,000 a day.
      program: [
        block('forever', {}, [
          block('repeat', { count: 5 }, [block('changeSize', { percent: 1.2 })]),
          block('repeat', { count: 5 }, [block('changeSize', { percent: -1.2 })]),
          block('repeat', { count: 4 }, [block('changeSize', { percent: 0.7 })]),
          block('repeat', { count: 4 }, [block('changeSize', { percent: -0.7 })]),
          block('setSize', { percent: 100 }),
          block('wait', { seconds: 0.5 }),
        ]),
      ],
    })
  );
  const arm = at(242, 116), brain = at(98, 120);
  const rel = ([x, z]) => [x - HEART.x, z - HEART.z];
  const lungsBack = rel(at(66, 112)), lungsBack2 = rel(at(77, 112)), brain2 = rel(at(94, 120));
  items.push(
    prop('circulation', HEART.x, HEART.z, {
      options: {
        heart: { scale: HEART.scale, y: HEART.y },
        to: {
          lungs: [...lungsBack, lungsBack2[0] - lungsBack[0], lungsBack2[1] - lungsBack[1]],
          brain: [...rel(brain), brain2[0] - rel(brain)[0], brain2[1] - rel(brain)[1]],
          arm: rel(arm),
        },
      },
    })
  );
  items.push(prop('swimming-sub', HEART.x, HEART.z, { options: { radius: 40, height: 15 } }));
  placard(0, 'Heart', 'Your own fist, beating',
    'A heart is about the size of the owner’s clenched fist. It beats around 100,000 times a day and pushes roughly 7,500 litres of blood — enough to fill a small swimming pool every week, without ever taking a break.',
    SYS.circulatory, 180 - 38, 14);
  placard(0, 'Two pumps in one', 'Blue side, red side',
    'The right half pumps blood to the lungs to collect oxygen; the left half pumps it to everywhere else. Follow the pipes overhead: blue goes out to the lungs, red comes back. The blue side is not cold, it is just carrying blood that has not been to the lungs yet.',
    SYS.circulatory, 180 - 21, 33);
  standing('activity-board', 0, 180 + 18, 34, {
    options: {
      number: 1,
      accent: '#b8324a',
      title: 'Change the heartbeat',
      target: 'Click the heart → Program. It is already beating.',
      steps: [
        ctrlStep('forever'),
        ctrlStep('repeat 5: change size by 1.2 %', 1),
        ctrlStep('repeat 5: change size by -1.2 %', 1),
        ctrlStep('repeat 4: change size by 0.7 %', 1),
        ctrlStep('repeat 4: change size by -0.7 %', 1),
        lookStep('set size to 100 %', 1),
        ctrlStep('wait 0.5 seconds', 1),
      ],
      tip: 'Lub, dub, rest. Make the wait 0.1 and press Save: this heart is running up a hill. Make it 1.2 and it is asleep. Then make the 1.2 % bigger. What does a stronger beat look like?',
    },
  });

  // --- 2 The lungs ----------------------------------------------------------
  organ('human-lungs', 72, -2, 39, { scale: 3.7, sink: 1.35, accent: SYS.respiratory, radius: 14, stalk: { height: 5.6, r: 1.1 }, motion: { kind: 'breathe', speed: 1.5 } });
  standing('alveoli-cluster', 72, -39, 40, { scale: 1.45 });
  placard(72, 'Lungs', 'A folded-up tennis court',
    'Real lungs are about 10 inches tall. Inside are 300–500 million alveoli, tiny air sacs like the bunch on the left. Their walls are far thinner than a hair, so oxygen simply drifts across: blue vessels arrive, red ones leave.',
    SYS.respiratory);

  // --- 3 The brain ----------------------------------------------------------
  organ('human-brain', 106, -20, 42, { scale: 4.4, sink: 1.6, accent: SYS.nervous, radius: 12, turn: 0.55, stalk: { height: 6.6, r: 2.1 } });
  {
    const [x, z] = seen(106, 10, 31);
    const spot = { scale: 1.55, rotY: facing(x, z, ...at(106, PATH)) + 0.15 };
    items.push(model('neuron', x, z, { ...spot, square: true }));
    // In the neuron's own feet and at its own size, so the spark lies on the axon.
    items.push(prop('nerve-signal', x, z, spot));
  }
  placard(106, 'Brain', 'Two per cent of you, twenty per cent of the fuel',
    'About 86 billion nerve cells like the one on the right, folded up so more surface fits inside your skull. It burns around 20% of the oxygen you breathe. Watch the spark: a signal leaps from gap to gap in the insulation, at up to 120 metres per second.',
    SYS.nervous);

  // --- 4 Eyes and ears ------------------------------------------------------
  organ('human-eye', 140, -20, 38, { scale: 2.8, sink: 0.95, accent: SYS.nervous, radius: 10 });
  organ('human-ear', 140, 9, 39, { scale: 2.8, sink: 0.8, accent: SYS.nervous, radius: 10.5 });
  placard(140, 'Eyes and ears', 'Two ways in to the brain',
    'Light goes in through the pupil, and the lens focuses it on the retina, upside down. The brain makes sense of it. Sound shakes the eardrum, three tiny bones pass the shaking inward, and the snail-shaped cochlea turns it into nerve signals.',
    SYS.nervous);

  // --- 5 The stomach and the gut ---------------------------------------------
  organ('digestive-system', 174, -14, 42, { scale: 7.2, sink: 17.6, accent: SYS.digestive, radius: 13 });
  standing('villi-patch', 174, 12, 29, { scale: 1.35, options: { count: 52, radius: 6, seed: 11 } });
  placard(174, 'Stomach and gut', 'Lined with millions of fingers',
    'Most of the goodness in your food is absorbed in the small intestine, not in the stomach. Its lining is covered in waving villi like these, magnified hugely. They give one long, thin tube about 30 square metres of absorbing surface.',
    SYS.digestive);

  // --- 6 The kidneys ---------------------------------------------------------
  organ('human-kidney', 208, -21, 39, { scale: 4.4, sink: 1.55, accent: SYS.urinary, radius: 11, stalk: { height: 5.6, r: 1 } });
  standing('kidney-filter', 208, 9, 33, { scale: 1.2 });
  placard(208, 'Kidneys', 'A million tiny filters',
    'Each kidney is fist-sized and holds about a million filters like the one on the right. Together they pull around 180 litres of fluid out of your blood every day, then put about 99% of it straight back. What is left is roughly 1.5 litres of urine.',
    SYS.urinary);

  // --- 7 Bones and muscles ----------------------------------------------------
  organ('arm-muscles', 242, -17, 32, { scale: 2.9, sink: 0.95, accent: SYS.skeletal, radius: 9.5 });
  organ('human-skeleton', 242, 10, 34, { scale: 4.2, sink: 1.5, accent: SYS.skeletal, radius: 9 });
  placard(242, 'Bones and muscles', 'Muscles can only pull',
    'So they work in pairs: the biceps bends your elbow and the triceps straightens it. An adult has 206 bones, and bone is alive. It can mend itself after a break, and the red marrow inside some bones makes your blood cells.',
    SYS.skeletal);

  // --- 8 Inside a cell --------------------------------------------------------
  organ('animal-cell', 276, -13, 41, { scale: 2.7, accent: SYS.cellular, radius: 12, height: 1.1 });
  organ('dna-helix', 276, 14, 33, { scale: 2.4, sink: 0.4, accent: SYS.cellular, radius: 7.5, motion: { kind: 'spin', speed: 0.5 } });
  placard(276, 'One cell', 'Thirty-seven trillion of these',
    'Every organ here is built from cells like this one. The purple ball is the nucleus, and it holds the DNA: about two metres of it in a cell like this. The orange capsules are mitochondria, where the energy from your food is released.',
    SYS.cellular);

  // --- 9 The micro-sub ---------------------------------------------------------
  // It lies across the view with 24 clear feet ahead of it, which is what its program needs.
  const sub = seen(318, -17, 27);
  items.push(prop('micro-sub', ...sub, { rotY: facing(...sub, ...seen(318, 60, 40)) }));
  placard(318, 'Your ride', 'Shrunk down and injected',
    'A 1966 film imagined a submarine and its crew miniaturised and injected into a patient. That part is still fiction, but swallowable pill-sized cameras have been photographing the inside of real intestines since 2001.',
    SYS.voyage);
  standing('activity-board', 318, -58, 21, {
    options: {
      number: 2,
      accent: '#0f7d8c',
      title: 'Launch the micro-sub',
      target: 'Click the submarine → Program.',
      steps: [
        ctrlStep('forever'),
        ctrlStep('repeat 30 times', 1),
        moveStep('move forward 0.8 feet', 2),
        moveStep('rotate 180 degrees', 1),
        ctrlStep('repeat 30 times', 1),
        moveStep('move forward 0.8 feet', 2),
        moveStep('rotate 180 degrees', 1),
      ],
      tip: 'Twenty-four feet out and back. Swallowable pill-sized cameras have been doing the real version of this trip since 2001 — no crew, but a very long journey.',
    },
  });

  items.push(...browserStation(12, 104, { faceX: 0, faceZ: 108 }));
  items.push(orb(...at(180, 24), 9, ORB_WARM));

  const stop = (title, icon, color, bearing, target, lookY, extra = {}) => ({ title, icon, color, view: view(bearing, target, lookY), ...extra });
  return {
    theme: 'voyage',
    spawn: { x: 0, z: 108, yaw: 0 },
    items,
    trail: {
      title: 'Fantastic Voyage',
      surface: 'glow',
      color: 0x3a2f6e,
      trim: 0xff6f86,
      posts: 'white',
      floorAt: () => 0.06,
      ground: '#4b4585',
      features: [
        { x: 0, z: 18, w: 232, d: 290, color: '#6a5fa8' },
        { x: HEART.x, z: HEART.z, r: 20, color: '#e0455f' },
        { x: 0, z: 141, w: 15, d: 30, color: '#b03a4e' },
      ],
      loop: true,
      via: [[27, 82], [24, 100], [14, 114], [5, 113]],
      stops: [
        stop('The Heart', '❤️', SYS.circulatory, 0, [HEART.x, HEART.z], 17, { side: 1 }),
        stop('The Lungs', '🫁', SYS.respiratory, 72, at(72, 94), 13),
        stop('The Brain', '🧠', SYS.nervous, 106, at(106, 94), 10),
        stop('Eyes and Ears', '👁️', SYS.nervous, 140, at(140, 94), 8),
        stop('Stomach and Gut', '🍎', SYS.digestive, 174, at(174, 94), 9),
        stop('The Kidneys', '💧', SYS.urinary, 208, at(208, 92), 9),
        stop('Bones and Muscles', '🦴', SYS.skeletal, 242, at(242, 95), 9),
        stop('Inside a Cell', '🧬', SYS.cellular, 276, at(276, 95), 10),
        stop('The Micro-Sub', '🤿', SYS.voyage, 318, sub, 5),
      ],
    },
  };
}
