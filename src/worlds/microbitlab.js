import { PAD as MB_PAD, TABLE as MB_TABLE, SEISMO as MB_SEISMO } from '../props/MicrobitProps.js';
import {
  roverProgram, shakerProgram as mbShakerProgram, followProgram as mbFollowProgram,
  penProgram as mbPenProgram, clearProgram as mbClearProgram, BOARD_STEPS as MB_BOARDS,
} from '../props/MicrobitPrograms.js';
import { programSteps } from '../BlockKit.js';
import { prop, model, block, facing, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// micro:bit Lab
// ---------------------------------------------------------------------------

// The two 3D micro:bit projects (edusim-microbit-plan.md, section 6) in one outdoor engineering yard:
// Tilt Rover on the left, nearer, and Shake Table on the right, further down the avenue, with a giant
// micro:bit closing the avenue as the landmark. Props in src/props/MicrobitProps.js, programs in
// src/props/MicrobitPrograms.js, checked by tools/lib/microbit-projects/3d-world.mjs.
//
// ITS OWN WORLD, per Rich (decision E): its welcome board has to START with "plug in your board", and
// an existing world should not change for students who have none.
//
// THE WELCOME BOARD IS A GATEWAY OVER THE AVENUE, not a sign beside it. Every bearing a sign could
// stand at from the spawn is one a station stands at too, and a board on posts at eye height hides
// whatever is behind it. Raised to 10-15ft, 20ft ahead, it sits 13 to 24 degrees above the horizon and
// everything in the yard is visible under it.
//
// Each bench is watched from in front of its middle, far enough back that the boards behind it can be read.
export default function microbitLabLayout() {
  const items = [];
  const SP = { x: 0, z: 72 };
  const ROVER_PAD = { x: -25, z: 34 };
  const TABLE_AT = { x: 28, z: 2 };
  const SEISMO_AT = { x: 50, z: 2 };

  const blocks = (x, z, number, title, steps, caption, accent) => {
    items.push(prop('block-board', x, z, { options: { number, title, steps, caption, accent } }));
  };
  const placard = (x, z, tx, tz, eyebrow, title, body, accent) => {
    items.push(prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, body, accent, width: 3.4, height: 3.6 } }));
  };
  const teal = '#0f9fa8';

  items.push(prop('mb-lab-yard', 0, 0, {
    options: { avenueWidth: 14, from: 70, to: -34, aprons: [{ x: 37, z: 1, w: 66, d: 22 }] },
  }));

  // --- arrival ---------------------------------------------------------------
  items.push(prop('welcome-board', 0, 52, {
    rotY: facing(0, 52, SP.x, SP.z),
    options: {
      eyebrow: 'micro:bit LAB',
      lines: [
        'Plug in your micro:bit, then press the',
        'micro:bit button (bottom right) → Connect.',
        'No board? Open the on-screen micro:bit.',
      ],
      footnote: 'Tilt it to drive the rover. Shake it to shake the table.',
      face: '#0d3d44', accent: '#7fe3e8', width: 15, height: 5, postHeight: 15.4,
    },
  }));
  items.push(...browserStation(16, 59, { faceX: SP.x, faceZ: SP.z, url: 'https://edusim3dweb.com/guide/microbit.html' }));
  // The landmark, closing the avenue.
  items.push(prop('mb-giant-microbit', 2, -26, { rotY: facing(2, -26, SP.x, SP.z) }));
  // One button wipes every marker line in the world, the rover's and the seismograph's.
  items.push(prop('mb-clear-button', 8.5, 27, { rotY: facing(8.5, 27, SP.x, SP.z), program: mbClearProgram(), programIdle: true }));

  // --- 1. TILT ROVER -----------------------------------------------------------
  // The pad faces the gate, so the robot does too: its face is the model, and the figure-eight's
  // crossing, where it starts, is the middle of the pad.
  items.push(prop('mb-rover-pad', ROVER_PAD.x, ROVER_PAD.z, { options: { seed: 7, accent: teal } }));
  // y = PAD.top: the robot's lobes are tangent to its own origin plane (RobotProps).
  items.push(prop('robot', ROVER_PAD.x, ROVER_PAD.z, {
    y: MB_PAD.top,
    options: { seed: 410, skin: 'cyan', height: 4.8 },
    program: roverProgram(), programIdle: true, homeFromRecord: true, objectName: 'rover',
  }));
  // The boards stand along the pad's back edge, facing the gate: a student driving the rover reads
  // them past it, and walks onto the pad to read them close.
  const rz = ROVER_PAD.z - MB_PAD.width / 2 - 4;
  blocks(-41, rz, 1, 'Steering is seven blocks', MB_BOARDS.steer(),
    'Tilt right and roll is positive. 0 - roll makes turn negative, and a negative rotate turns RIGHT.', teal);
  blocks(-31.2, rz, 2, 'The pen is two buttons', MB_BOARDS.buttons(),
    'Press the green ▶ over the robot first: the buttons only listen while it runs.', teal);
  items.push(activity(-22.2, rz, {
    number: 1, accent: teal,
    title: 'Drive the figure-eight',
    target: 'Press the green ▶ over the robot, then steer with the micro:bit:',
    steps: [
      { cat: 'microbit', text: 'tilt forward: go   ·   tilt back: reverse' },
      { cat: 'microbit', text: 'tilt right: turn right   ·   left: turn left' },
      { cat: 'microbit', text: 'button A: pen down   ·   button B: pen up' },
    ],
    tip: 'Start on the white bar: round the left loop, through the crossing, round the right one. Press ▶ again to bring the robot home.',
  }));
  items.push(activity(-14.6, rz, {
    number: 2, accent: teal,
    title: 'Draw your initials',
    target: 'Pen down for each stroke, pen up to move between them:',
    steps: [
      { cat: 'microbit', text: 'button A: pen down, then tilt to draw' },
      { cat: 'microbit', text: 'button B: pen up, then drive to the next letter' },
      { cat: 'look', text: 'CLEAR (the red button) wipes every mark' },
    ],
    tip: 'The white ticks along the front of the pad are 2 feet apart. How tall did your letters come out? Steering gently is harder than steering hard.',
  }));
  items.push(activity(-7, rz, {
    number: 3, accent: teal,
    title: 'Now let it drive itself',
    target: 'Drive a square by hand. Then click the robot, press Program and add these ABOVE the forever loop:',
    steps: programSteps([block('markerDown'), block('repeat', { count: 4 }, [block('moveForward', { feet: 8 }), block('rotate', { degrees: -90 })])]),
    tip: 'Press Save and the robot draws a square on its own before you take over. -90 turns right; 90 turns left. Which square is neater, and why?',
  }));

  // --- 2. SHAKE TABLE ----------------------------------------------------------
  // Everything on the table is authored along the deck's own Z (the way `move forward` goes) and turned
  // a quarter, so it shakes ACROSS the view from the avenue: sideways movement reads, movement toward a
  // student does not. The followers come BEFORE the shaker in the record order, so their hats are
  // listening when it gives the cue (the Hall of Light's rule).
  const side = Math.PI / 2;
  const deckY = MB_TABLE.railTop;
  const onDeck = deckY + MB_TABLE.deckTop;
  items.push(prop('shake-table-deck', TABLE_AT.x, TABLE_AT.z, {
    y: deckY, rotY: side, program: mbFollowProgram(), programQuiet: true, homeFromRecord: true, objectName: 'deck',
  }));
  const BUILDINGS = [['tower', 'tower', 0x4f8fd6], ['block', 'flats', 0xc4673f], ['house', 'house', 0xf0e2b6]];
  BUILDINGS.forEach(([style, name, color], i) => {
    items.push(prop('mb-model-building', TABLE_AT.x + MB_TABLE.spots[i], TABLE_AT.z, {
      y: onDeck, rotY: side, options: { style, color, seed: 60 + i },
      program: mbFollowProgram(), programQuiet: true, homeFromRecord: true, objectName: name,
    }));
  });
  // The pen, standing on the seismograph's first line. Turned a quarter so its forward runs along the
  // paper and its tip (+X) points at it; the marker draws at its origin plus the tube's radius.
  items.push(prop('mb-seismo-pen', SEISMO_AT.x + MB_SEISMO.left, SEISMO_AT.z + MB_SEISMO.paperZ + 0.25, {
    y: MB_SEISMO.firstRow - 0.125, rotY: side, program: mbPenProgram(), programQuiet: true, homeFromRecord: true, objectName: 'pen',
  }));
  items.push(prop('mb-seismograph', SEISMO_AT.x, SEISMO_AT.z, { options: { accent: teal } }));
  items.push(prop('shake-table', TABLE_AT.x, TABLE_AT.z, { options: { accent: teal } }));
  // The shaker last: it shares `shake` and then says the cue. Its own object at the end of the table,
  // so its green arrow floats over the motor rather than among the buildings.
  items.push(prop('mb-shaker', TABLE_AT.x + MB_TABLE.length / 2 - 1, TABLE_AT.z, {
    options: { accent: teal }, program: mbShakerProgram(), programIdle: true, objectName: 'shaker',
  }));

  blocks(9, TABLE_AT.z, 3, 'The shaker reads the micro:bit', MB_BOARDS.shaker(),
    'Lying still, a micro:bit already reads 1024: that is gravity, 1 g. Take it away and what is left is the shaking.', teal);
  items.push(activity(64, TABLE_AT.z, {
    number: 4, accent: teal,
    title: 'Give one building a base isolator',
    target: 'Click the blue tower, press Program and change isolation from 1 to 0.5:',
    steps: MB_BOARDS.isolated(),
    tip: 'Save, press the green ▶ on the shaker and shake hard. Which moves less, the tower or the flats? Real isolators are rubber bearings under a building.',
  }));
  // The two placards stand IN the row, in the gaps between the exhibits: out in front they hid the
  // seismograph's paper from anyone standing back far enough to see the whole bench.
  placard(15.1, 4, 15.1, 30, 'HOW HARD DOES THE GROUND SHAKE?', 'Measured in g',
    'Shaking is measured against gravity, 1 g. Felt indoors by many: about 0.003 to 0.03 g. Light damage: about 0.1 to 0.2 g. Northridge, 1994: 1.82 g. Japan, 2011: 2.7 g. The strongest ever measured, Japan 2008: over 4 g.', teal);
  placard(40.8, 4, 40.8, 30, 'THE HONEST PART', 'A model of a seismograph',
    'Shaking a micro:bit is not how the ground moves in an earthquake. This bench is a model of how a seismograph turns motion into a record: the table moves, and the pen writes down how far. The numbers are the micro:bit\'s, in milli-g.', teal);

  // Beside the model, the real thing it copies: a weight that stays still while the frame shakes.
  items.push(model('seismograph', 76, 5, { rotY: facing(76, 5, 54, 28) }));
  // At the landmark: how a chip like the micro:bit's counts, and a robot built round sensors like its own.
  items.push(model('binary-counter', -14.5, -25, { rotY: facing(-14.5, -25, 0, -1) }));
  items.push(model('helper-robot', 14, -27, { rotY: facing(14, -27, 0, -1), scale: 1.6 }));

  // --- planting, outside everything --------------------------------------------
  [[-62, 62], [-66, 6], [-52, -34], [66, 44], [96, -8], [46, -40], [-24, -52], [22, -62], [-100, 40], [108, 38], [-14, 118], [40, 112]].forEach(([x, z], i) => {
    items.push(prop(i % 3 === 1 ? 'flowering-tree' : i % 6 === 5 ? 'conifer-tree' : 'shade-tree', x, z, {
      rotY: i * 1.3, options: { seed: 500 + i, height: 22 + (i * 5) % 8, detail: 'far', ...(i % 6 === 0 ? { leafColor: 0xc06a2c } : {}) },
    }));
  });
  items.push(prop('flower-bed', -34, 8, { options: { seed: 521, width: 10, depth: 5 } }));
  items.push(prop('flower-bed', 14, 48, { options: { seed: 522, width: 10, depth: 5 } }));

  // NO LIGHT ORBS: a bright morning yard with nothing roofed in it, where an orb reads as a glowing
  // ball hanging beside the exhibits rather than as light (Robot Challenge World's rule).
  const trail = {
    surface: false, // the yard is paved
    posts: 'metal',
    ground: '#a9cf86',
    features: [
      { x: 0, z: 18, w: 14, d: 104, color: '#d5d8da' },
      { x: 37, z: 1, w: 66, d: 22, color: '#d5d8da' },
      { x: ROVER_PAD.x, z: ROVER_PAD.z, w: 35, d: 21, color: teal },
      { x: TABLE_AT.x, z: TABLE_AT.z, w: 20, d: 8, color: '#f2c230' },
      { x: SEISMO_AT.x, z: SEISMO_AT.z, w: 15, d: 3, color: '#f4f4ef' },
    ],
    loop: true,
    via: [[-3, 10], [0, 30]],
    stops: [
      { title: 'Tilt Rover', icon: '🤖', view: [-25, 61, -25, 30], post: [-34, 51.5] },
      { title: 'Shake Table', icon: '🏢', view: [28, 35, 28, 2, 5], via: [[-13, 51], [-2, 45]], side: -1 },
      { title: 'The Seismograph', icon: '📈', view: [54, 28, 52, 2, 5], post: [45, 18.8] },
      { title: 'The Giant micro:bit', icon: '⚡', view: [-1.5, -2, 2, -26, 6.5], via: [[40, 27], [24, 16], [10, 14], [-3, 10]] },
    ],
  };

  return { theme: 'microbitlab', spawn: { ...SP, yaw: 0 }, items, trail };
}
