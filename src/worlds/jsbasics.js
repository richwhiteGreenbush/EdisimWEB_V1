import { BEACON_DECK_Y } from '../props/JsBasicsProps.js';
import { prop, model, facing, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// JavaScript Basics -- the world that teaches the Program panel's JavaScript mode
// ---------------------------------------------------------------------------

// Five lessons round a loop, in order down the left side and back up the right, each one a board beside
// the machine that runs its code. The middle strip stays empty, because a fresh construction piece lands
// 10ft ahead of the student, and the Code Beacon closes the view at the far end. Every machine ships
// RUNNING, so the first thing anyone sees is code at work.
export default function jsbasicsLayout() {
  const items = [];
  const SP = { x: 0, z: 55 };

  // Where a student stands for each lesson, and what they look at. A lesson is laid out from here, in
  // feet ahead of that spot and to its right, so moving a stop moves its board and its machine together.
  const VIEWS = {
    line: [-10, 27, -24, 13],
    forever: [-14, -3, -31, -9],
    repeat: [-17, -29, -32, -42],
    wait: [18, -31, 34, -43],
    talk: [14, 11, 31, 15],
    beacon: [0, -16, 0, -72, 18],
  };
  const from = ([vx, vz, lx, lz]) => {
    const l = Math.hypot(lx - vx, lz - vz);
    const dx = (lx - vx) / l, dz = (lz - vz) / l;
    return {
      at: (ahead, right) => [vx + dx * ahead - dz * right, vz + dz * ahead + dx * right],
      yaw: Math.atan2(-dx, -dz), // turned to face the student
    };
  };
  const board = (view, ahead, right, options) => {
    const [x, z] = from(view).at(ahead, right);
    items.push(prop('code-board', x, z, { rotY: facing(x, z, view[0], view[1]), options }));
  };

  // Every machine here ships a TYPED program (`text`, compiled to blocks at build time), so
  // opening any of them shows the code a student is invited to read and change. This world
  // taught JavaScript until text coding replaced it; copies saved before that still carry
  // their JavaScript and still run it. The preset key stays `jsbasics` because it is persisted.

  // --- the hero: the Code Beacon and its separately-programmed lamp --------
  //
  // The lamp is its own object running `forever` / `rotate 2 degrees`, the observatory's
  // dome-and-telescope trick: the tower stands still, the light turns, and the placard
  // says exactly which two lines make that happen. absoluteY, because the lamp stands
  // on the tower's deck, not on the ground.
  items.push(prop('code-beacon', 0, -72, { options: { seed: 7 } }));
  items.push(prop('beacon-lamp', 0, -72, {
    y: BEACON_DECK_Y, absoluteY: true,
    options: { seed: 9, beam: 30 },
    text: 'forever\n    rotate 2 degrees\n',
    objectName: 'lamp',
  }));
  items.push(prop('info-placard', -7.5, -25, {
    rotY: facing(-7.5, -25, 0, -16),
    options: {
      eyebrow: 'THE CODE BEACON',
      title: 'The lamp is running code',
      body: 'The tower and the lamp are two separate objects. The lamp runs two lines: forever, then rotate 2 degrees. Click the glowing lens up in the lamp room, press Program, and the code is right there. Change the 2 and the beam changes speed.',
      accent: '#e3c93a',
    },
  }));

  // What the lamp, the robots and the stone all come down to: a counter that shows its bits turning over.
  items.push(model('binary-counter', -14, -46, { rotY: facing(-14, -46, 0, -16) }));
  items.push(prop('info-placard', -6.2, -42.5, {
    rotY: facing(-6.2, -42.5, 0, -16),
    options: {
      eyebrow: 'UNDER EVERY PROGRAM',
      title: 'It all ends up as 0s and 1s',
      body: 'Computers store everything as 0s and 1s, called bits, because a tiny switch is either off or on. This counter has eight of them, which is one byte, so it can count from 0 up to 255.',
      accent: '#e3c93a',
    },
  }));
  items.push(model('difference-engine', 15, -47, { rotY: facing(15, -47, 0, -16) }));

  // --- how to use the world, beside the first lesson -------------------------
  items.push(prop('welcome-board', -29, 33, {
    rotY: facing(-29, 33, VIEWS.line[0], VIEWS.line[1]),
    options: {
      eyebrow: '⚡ CODING BASICS',
      lead: 'Every machine here is running code you can read.',
      lines: ['Click a machine, press Program, pick Basic Beginner.', 'Five lessons line the path — easy first.'],
      footnote: 'Blocks, Basic Beginner and Basic Pro are three views of one program — switch any time',
    },
  }));
  items.push(...browserStation(10, 43, {
    faceX: SP.x, faceZ: SP.z, url: 'https://edusim3dweb.com/guide/coding.html',
  }));

  // --- lesson 1: one line, one action ----------------------------------------
  //
  // Three toy blocks, deliberately the least intimidating objects in the app: the first
  // program anyone writes here is one line, on a die.
  board(VIEWS.line, 16, -7.5, {
    number: 1,
    title: 'One line, one action',
    code: '# click a toy block, press Program,\n# pick Basic Beginner, then type:\nrotate 90 degrees',
    caption: 'Try it on the letter blocks beside this board.',
    accent: '#e3c93a',
    lang: 'text',
  });
  for (const [ahead, right, turn, letter, color] of [[14.5, 0.5, 0.25, 'G', 0xe3c93a], [18, 4, -0.2, 'O', 0x4d9fe0], [14, 5.5, -0.15, '!', 0xe0453c]]) {
    const { at, yaw } = from(VIEWS.line);
    items.push(prop('practice-block', ...at(ahead, right), { rotY: yaw + turn, options: { seed: 15 + 'GO!'.indexOf(letter), letter, color } }));
  }

  // --- lesson 2: forever ---------------------------------------------------
  board(VIEWS.forever, 16, -7.5, {
    number: 2,
    title: 'forever keeps going',
    code: 'forever\n    rotate 1.5 degrees',
    caption: 'The golden screw beside this board runs exactly this.',
    accent: '#74c043',
    lang: 'text',
  });
  items.push(prop('code-spinner', ...from(VIEWS.forever).at(16, 1.5), {
    options: { seed: 11 },
    text: 'forever\n    rotate 1.5 degrees\n',
  }));

  // --- lesson 3: repeat ----------------------------------------------------
  //
  // The robot has no program: writing this one is the exercise, and the pad's painted
  // square is the path the code actually traces, corner start and all -- the Robot
  // Challenge World's honesty rule. A glide with no ease word is straight, which is what
  // the JavaScript version did, so the square is the same square.
  board(VIEWS.repeat, 14.5, -12, {
    number: 3,
    title: 'repeat counts',
    code: 'repeat 4 times\n    glide 8 feet over 2 seconds\n    rotate 90 degrees',
    caption: 'Program the lime robot to drive its painted square.',
    accent: '#4d9fe0',
    lang: 'text',
  });
  const [padX, padZ] = from(VIEWS.repeat).at(20, 1);
  items.push(prop('robot-pad', padX, padZ, {
    options: { seed: 3, size: 13, accent: 0x74c043, mark: 'square', number: 3, name: 'LOOP', start: [-4, -4] },
  }));
  items.push(prop('robot', padX - 4, padZ - 4, { rotY: 0, y: 0.19, options: { seed: 21, skin: 'lime' } }));

  // --- lesson 4: wait ------------------------------------------------------
  board(VIEWS.wait, 16, -7.5, {
    number: 4,
    title: 'wait makes rhythm',
    code: 'forever\n    change color to red\n    wait 1 second\n    change color to blue\n    wait 1 second',
    caption: 'The mood stone has been breathing colour all day.',
    accent: '#c792ea',
    lang: 'text',
  });
  items.push(prop('mood-crystal', ...from(VIEWS.wait).at(15, 1.5), {
    options: { seed: 13 },
    text: 'forever\n    change color to red\n    wait 1 second\n    change color to yellow\n    wait 1 second\n    change color to blue\n    wait 1 second\n',
  }));

  // --- lesson 5: when an object says, and the two robots who never stop talking --
  //
  // Ping opens the conversation once; each robot answers the other after a polite spin.
  // The eternal chatter is the demonstration -- `say` and `when an object says` carrying a
  // message between two objects -- and the hats' no-re-entry guard is what keeps politeness
  // from becoming runaway. The board is the one lesson at Basic Pro: the same program with
  // its text in "quotes", which is the whole of the step up.
  board(VIEWS.talk, 15, -11.5, {
    number: 5,
    title: 'Objects can talk',
    code: 'when an object says "ping"\n    wait 1\n    say "pong"',
    caption: 'Ping and Pong. Basic Pro puts text in "quotes".',
    accent: '#f2971f',
    lang: 'text',
    level: 2,
  });
  const pair = from(VIEWS.talk);
  items.push(prop('robot', ...pair.at(19, -3), {
    rotY: pair.yaw + Math.PI / 2 - 0.3,
    options: { seed: 23, skin: 'cyan' },
    text: 'when an object says pong\n    wait 1.2 seconds\n    repeat 12 times\n        rotate 30 degrees\n    say ping\nwait 2 seconds\nsay ping\n',
    objectName: 'ping',
  }));
  items.push(prop('robot', ...pair.at(19, 3), {
    rotY: pair.yaw - Math.PI / 2 + 0.3,
    options: { seed: 24, skin: 'coral' },
    text: 'when an object says ping\n    wait 1.2 seconds\n    repeat 12 times\n        rotate -30 degrees\n    say pong\n',
    objectName: 'pong',
  }));

  // --- the patrol robot: it drives its square at the foot of the tower, in the first view --------
  items.push(prop('robot', -4, -59, {
    rotY: 0,
    options: { seed: 25, skin: 'violet' },
    text: 'forever\n    glide 8 feet over 2.5 seconds\n    rotate 90 degrees\n',
    objectName: 'patrol',
  }));

  // --- planting: beds close in, and a treeline that hides where the lawn ends ------------------
  items.push(prop('flowering-tree', -42, 42, { options: { seed: 31, height: 19 } }));
  items.push(prop('flowering-tree', 40, 36, { options: { seed: 32, height: 18 } }));
  items.push(prop('shade-tree', 48, -16, { options: { seed: 33, height: 24, leafColor: 0xc8622c } }));
  items.push(prop('shade-tree', -52, -18, { options: { seed: 34, height: 25 } }));
  items.push(prop('rhododendron-bed', -22, -64, { rotY: 0.6, options: { seed: 34 } }));
  items.push(prop('rhododendron-bed', 22, -64, { rotY: -0.5, options: { seed: 35 } }));
  items.push(prop('flower-bed', -33, 9, { rotY: 0.9, options: { seed: 36 } }));
  items.push(prop('flower-bed', 37, 28, { rotY: -0.9, options: { seed: 37 } }));
  for (const [i, [x, z]] of [[-62, -92], [-34, -112], [36, -110], [64, -88], [92, -34], [96, 22], [70, 78], [-70, 74], [-98, 24], [-92, -40], [-24, 112], [28, 110]].entries()) {
    items.push(prop(i % 3 === 1 ? 'conifer-tree' : 'shade-tree', x, z, { options: { seed: 40 + i, height: 26 + (i * 5) % 9, detail: 'far' } }));
  }

  const trail = {
    surface: 'pavers',
    ground: '#a5cf86',
    features: [
      { x: 0, z: -72, r: 9, color: '#e3c93a' },
      { x: padX, z: padZ, w: 13, d: 13, color: '#74c043' },
      { x: 0, z: 14, w: 14, d: 34, color: '#b9dd9c' },
    ],
    loop: true,
    via: [[1.5, 14], [0, 40]],
    stops: [
      { title: 'One Line', icon: '1️⃣', view: VIEWS.line, via: [[0, 40]] },
      { title: 'Forever', icon: '♾️', view: VIEWS.forever, via: [[-5.5, 12]] },
      { title: 'Repeat', icon: '🔁', view: VIEWS.repeat },
      { title: 'Wait', icon: '⏱️', view: VIEWS.wait },
      { title: 'Ping and Pong', icon: '💬', view: VIEWS.talk },
      { title: 'The Code Beacon', icon: '💡', view: VIEWS.beacon },
    ],
  };

  return { theme: 'jsbasics', spawn: { ...SP, yaw: 0 }, items, trail };
}
