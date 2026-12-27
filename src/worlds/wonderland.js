import { PERCH } from '../props/WonderProps.js';
import { prop, block, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Alice in Wonderland
// ---------------------------------------------------------------------------

// The book in the order it happens: Alice waves, the White Rabbit hurries past, the hole he goes down, the
// Cheshire Cat on his branch, the tea party, and the Queen's roses at the far end. Alice stands dead ahead
// of the spawn, and every character faces the spot the student stops at to look.
export default function wonderlandLayout() {
  const items = [];
  const SP = { x: 0, z: 62 };

  // --- 1. Alice ------------------------------------------------------------------
  items.push(prop('alice', -1, 27, { rotY: facing(-1, 27, 1, 44), options: { seed: 5 } }));
  // The signpost's arrows point at the real destinations: yaw is the world bearing of
  // each target from the post (an arrow points along its own +X, rotY-style).
  const POST = [-11, 29];
  const arrowYaw = (tx, tz) => Math.atan2(-(tz - POST[1]), tx - POST[0]);
  items.push(prop('wonder-signpost', ...POST, {
    options: {
      seed: 61,
      arrows: [
        { text: 'TEA PARTY', yaw: arrowYaw(-37, 5), tilt: 0.07, colour: 0x64c4b4 },
        { text: 'RABBIT HOLE', yaw: arrowYaw(48, 14), tilt: -0.09, colour: 0xd35f74 },
        { text: 'THE QUEEN’S ROSES', yaw: arrowYaw(0, -58), tilt: 0.05, colour: 0xe0455f },
        { text: 'THAT WAY', yaw: 4.1, tilt: -0.12, colour: 0xf2c94c },
      ],
    },
  }));
  items.push(prop('welcome-board', -21, 38, {
    rotY: facing(-21, 38, -2, 45),
    options: {
      eyebrow: 'CURIOUSER AND CURIOUSER',
      lines: ['WELCOME TO', 'WONDERLAND'],
      lead: 'Alice is waving hello. The White Rabbit is late. The Mad Hatter is pouring tea that never runs out, and the Cheshire Cat is fading in and out of his tree.',
      footnote: 'Every creature here can be programmed — two challenge boards in the garden show you how.',
      accent: '#e0a8d0',
      face: '#33254e',
    },
  }));
  items.push(...browserStation(13, 59.5, {
    faceX: SP.x, faceZ: SP.z,
    url: 'https://en.wikipedia.org/wiki/Alice%27s_Adventures_in_Wonderland',
  }));

  // --- 2. The White Rabbit ---------------------------------------------------------
  // He frets in place, and challenge 1 teaches a student to make him RUN: a circle 5.7ft in radius
  // (72 passes of forward 0.5 + rotate 5) hanging off his LEFT, which from here is x 22..34, z 21..33.
  // Nothing stands inside it.
  items.push(prop('white-rabbit', 22.5, 27, {
    rotY: 0, homeFromRecord: true,
    options: { seed: 13 },
    program: [
      block('forever', {}, [
        block('say', { text: "I'm late! I'm late!" }),
        block('wait', { seconds: 4 }),
      ]),
    ],
  }));
  items.push(activity(15, 19, {
    number: 1,
    rotY: facing(15, 19, 19, 40),
    title: 'Help the White Rabbit run',
    target: 'Click the White Rabbit, press Program, and give him legs:',
    steps: [
      ctrlStep('forever'),
      moveStep('move forward 0.5 feet', 1),
      moveStep('rotate 5 degrees', 1),
    ],
    tip: 'Little steps plus little turns run him in a circle. Try rotate 10 — the circle tightens. Keep his say blocks above the forever so he still complains.',
    accent: '#d23558',
  }));

  // --- 3. Down the hole -----------------------------------------------------------
  items.push(prop('rabbit-hole', 49, 13, { rotY: facing(49, 13, 40, 32), options: { seed: 53, width: 8.5 } }));
  items.push(prop('drink-me-table', 40, 15, { rotY: facing(40, 15, 40, 32), options: { seed: 67 } }));
  items.push(prop('wonder-flower', 58, 22, { rotY: facing(58, 22, 40, 32), options: { seed: 45, height: 6, petal: 0xe58ab4, heart: 0xf2c94c } }));

  // --- 4. The Cheshire Cat on his branch ----------------------------------------------
  // The tree turns its perch branch (authored along local +X) across the sightline; the cat sits AT the
  // branch's own exported local point, carried through the tree's yaw.
  const TREE = { x: 20, z: -27, rotY: Math.PI };
  items.push(prop('wonder-tree', TREE.x, TREE.z, {
    rotY: TREE.rotY, options: { seed: 37, height: 23, canopy: 'teal', perch: true },
  }));
  const catX = TREE.x + Math.sin(TREE.rotY + Math.PI / 2) * PERCH.x + Math.sin(TREE.rotY) * PERCH.z;
  const catZ = TREE.z + Math.cos(TREE.rotY + Math.PI / 2) * PERCH.x + Math.cos(TREE.rotY) * PERCH.z;
  items.push(prop('cheshire-cat', catX, catZ, {
    y: PERCH.y,
    rotY: facing(catX, catZ, 12, 0),
    options: { seed: 7, length: 6.3 },
    program: [
      block('forever', {}, [
        block('wait', { seconds: 2.5 }),
        block('setOpacity', { percent: 55 }),
        block('wait', { seconds: 0.4 }),
        block('setOpacity', { percent: 15 }),
        block('wait', { seconds: 1.2 }),
        block('setOpacity', { percent: 55 }),
        block('wait', { seconds: 0.4 }),
        block('setOpacity', { percent: 100 }),
      ]),
    ],
  }));
  items.push(activity(27, -18, {
    number: 2,
    rotY: facing(27, -18, 13, -2),
    title: 'Make the Cheshire Cat vanish',
    target: 'Click the cat on his branch, press Program, and write your own fade:',
    steps: [
      ctrlStep('forever'),
      lookStep('set opacity to 15 %', 1),
      ctrlStep('wait 1 seconds', 1),
      lookStep('set opacity to 100 %', 1),
      ctrlStep('wait 1 seconds', 1),
    ],
    tip: 'He already fades on his own — open his program and read it first. Opacity 15 is a ghost-cat; 0 is gone entirely, grin and all.',
    accent: '#8a5cf5',
  }));
  items.push(prop('wonder-sparkles', 18, -26, { options: { seed: 73, radius: 20 } }));
  items.push(prop('wonder-clock', 38, -36, { rotY: facing(38, -36, 12, 0), options: { seed: 71 } }));
  items.push(prop('mushroom-ring', 34, 2, { options: { seed: 33, radius: 3.4 } }));

  // --- 5. The mad tea party -------------------------------------------------------------
  // One table with its people round it, placed together: (right, back) in feet from the table, seen from
  // the side the student stops on.
  const TEA = { x: -37, z: 5, look: [-20, 10] };
  const front = facing(TEA.x, TEA.z, ...TEA.look);
  const seat = (right, back) => [TEA.x + Math.cos(front) * right - Math.sin(front) * back, TEA.z - Math.sin(front) * right - Math.cos(front) * back];
  const toTable = ([x, z]) => facing(x, z, TEA.x, TEA.z);
  items.push(prop('tea-table', TEA.x, TEA.z, { rotY: front, options: { seed: 17 } }));
  const hatter = seat(-0.6, 4.6);
  items.push(prop('mad-hatter', ...hatter, { rotY: facing(...hatter, ...TEA.look), options: { seed: 11 } }));
  for (const [right, back, options] of [
    [5.6, -3.4, { seed: 19, colour: 0x64c4b4 }], [-6.4, -2.4, { seed: 20, colour: 0xe0a8d0 }], [7.6, 2.4, { seed: 21, colour: 0xf2c94c, tall: true }],
  ]) {
    const at = seat(right, back);
    items.push(prop('tea-chair', ...at, { rotY: toTable(at), options }));
  }
  items.push(prop('wonder-tree', -53, -6, { rotY: 0.8, options: { seed: 38, height: 21, canopy: 'blossom' } }));
  items.push(prop('wonder-sparkles', -36, 4, { options: { seed: 74, radius: 17, count: 100 } }));
  items.push(prop('wonder-flower', -30, 23, { rotY: facing(-30, 23, -14, 14), options: { seed: 41, height: 6.5, petal: 0xe0455f, heart: 0xf2c94c } }));
  // The giant teacup spins all day -- one more program to open and change.
  items.push(prop('giant-teacup', -31, -16, {
    rotY: 0.3,
    options: { seed: 23, radius: 2.3, colour: 0xf0b8cc },
    program: [block('forever', {}, [block('rotate', { degrees: 0.8 })])],
  }));

  // --- the mushroom grove on the way round -----------------------------------------------
  items.push(prop('giant-mushroom', -40, -30, { options: { seed: 29, height: 7.5, capColour: 0xd0453e } }));
  items.push(prop('giant-mushroom', -34, -35, { rotY: 1.2, options: { seed: 30, height: 5, capColour: 0x3f9e8a } }));
  items.push(prop('giant-mushroom', -43, -37, { rotY: 2.4, options: { seed: 31, height: 4.2, capColour: 0xc8843c } }));
  items.push(prop('giant-mushroom', 46, -24, { rotY: 0.6, options: { seed: 32, height: 8, capColour: 0x8a5cc8 } }));
  items.push(prop('wonder-flower', -26, -42, { rotY: facing(-26, -42, -8, -24), options: { seed: 44, height: 8, petal: 0xf2a541, heart: 0xd23558 } }));
  items.push(prop('wonder-flower', 44, -8, { rotY: facing(44, -8, 13, -5), options: { seed: 42, height: 7.5, petal: 0x8a5cf5, heart: 0xf0993c } }));

  // --- 6. The Queen's rose garden ------------------------------------------------------------
  const QUEEN = [0, -36];
  const guard = (x, z) => facing(x, z, ...QUEEN);
  items.push(prop('heart-hedge', -14, -57, { rotY: 0.45, options: { seed: 47, length: 10 } }));
  items.push(prop('heart-hedge', 14, -58, { rotY: -0.35, options: { seed: 48, length: 10 } }));
  items.push(prop('heart-hedge', 0, -67, { rotY: 0.12, options: { seed: 49, length: 9 } }));
  items.push(prop('card-soldier', -5.5, -58, { rotY: guard(-5.5, -58), options: { seed: 59, suit: 'heart', rank: '2' } }));
  items.push(prop('card-soldier', 6, -60, { rotY: guard(6, -60), options: { seed: 60, suit: 'spade', rank: '5' } }));
  items.push(prop('card-soldier', 17, -51, { rotY: guard(17, -51), options: { seed: 62, suit: 'club', rank: '7' } }));
  items.push(prop('rose-bush', -10.5, -51, { options: { seed: 43, painted: true } }));
  items.push(prop('rose-bush', 3, -54, { rotY: 1.1, options: { seed: 46 } }));
  items.push(prop('rose-bush', 13, -66, { rotY: 2.3, options: { seed: 50 } }));
  items.push(prop('rose-bush', -20, -52, { rotY: 0.4, options: { seed: 51, painted: true } }));

  // --- the perimeter trees ----------------------------------------------------
  for (const [x, z, rotY, options] of [
    [-54, 34, 0.4, { seed: 81, height: 22, canopy: 'teal' }], [-60, -44, 2.1, { seed: 82, height: 26, canopy: 'teal' }],
    [64, 38, 4.2, { seed: 83, height: 20, canopy: 'teal' }], [48, -58, 1.1, { seed: 84, height: 24, canopy: 'blossom' }],
    [66, -8, 3.0, { seed: 85, height: 22, canopy: 'bare' }], [-30, -76, 5.0, { seed: 86, height: 25, canopy: 'blossom' }],
    [22, -84, 0.9, { seed: 87, height: 25, canopy: 'teal' }], [-34, 78, 2.7, { seed: 88, height: 22, canopy: 'blossom' }], [40, 74, 1.8, { seed: 89, height: 23, canopy: 'teal' }],
  ]) items.push(prop('wonder-tree', x, z, { rotY, options }));

  return {
    theme: 'wonderland', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'flagstone', color: 0xe6cfe6, trim: 0xb48ac0, posts: 'white', ground: '#a7dd8b',
      features: [
        { x: 20, z: -27, r: 9, color: '#57b8a8' }, { x: -53, z: -6, r: 9, color: '#f2b0cf' }, { x: -37, z: 5, w: 12, d: 6, turn: -1, color: '#fff3df' },
        { x: 0, z: -58, w: 40, d: 16, color: '#d8455c' }, { x: 49, z: 12, r: 6, color: '#8d6a48' },
      ],
      stops: [
        { title: 'Hello, Alice!', icon: '👋', view: [0.5, 40, -1, 27, 3.4] },
        { title: 'The White Rabbit', icon: '⌚', view: [20, 40, 21, 27, 2.6], post: [13.8, 31] },
        { title: 'Down the Hole', icon: '🕳️', view: [41, 29, 45, 14, 2.2], via: [[33, 40]] },
        { title: 'The Cheshire Cat', icon: '😸', view: [13, -5, 18, -27, 8], side: -1, via: [[33, 13]] },
        { title: 'The Mad Tea Party', icon: '🫖', view: [-20, 10, -37, 5, 3.4] },
        { title: 'The Queen’s Roses', icon: '🌹', view: [0, -39, 0, -58, 3.6], via: [[-17, -12]] },
      ],
    },
  };
}
