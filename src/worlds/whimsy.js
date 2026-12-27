import {
  prop, block, orb, facing, ctrlStep, moveStep, lookStep, activity, browserStation, ORB_WARM, ORB_ROSE,
} from './kit.js';

// ---------------------------------------------------------------------------
// Whimsical World
// ---------------------------------------------------------------------------

// A storybook landscape laid out around FIVE CODING CHALLENGES.
//
// The carousel is dead ahead and already turning, and the trail makes one ring round it: a stop for each
// challenge, with the board standing beside the thing it is about and the stop's number the same as the
// challenge's. The carousel itself comes last, because its challenge is to open a program that is already
// running, and by then a student has written four.
export default function whimsyLayout() {
  const items = [];
  const SP = { x: 0, z: 78 };

  // --- The hero, animated -------------------------------------------------
  // A carousel is the one elaborate model in this app that `rotate` can drive properly,
  // because it turns about the vertical -- see the note at the top of WhimsyProps.
  //
  // 0.5 degrees is 0.25 a FRAME: `forever` yields once per pass on top of the yield from
  // `rotate`, so one turn of the loop costs two frames. About 15 degrees a second, a full
  // turn in 24 -- a fairground carousel pace rather than a washing machine.
  items.push(prop('carousel', 0, 0, {
    options: { radius: 13, horses: 8, seed: 3 },
    program: [block('forever', {}, [block('rotate', { degrees: 0.5 })])],
  }));
  items.push(prop('stepping-stones', 0, 40, { options: { count: 7, spacing: 5.5, hue: 0x4fc3d9, seed: 111 } }));

  // --- The four things waiting to be told what to do ------------------------
  items.push(prop('hot-air-balloon', -46, 22, { y: 3, options: { height: 24, hue: 0xf2545b, seed: 51 } }));
  items.push(prop('wind-up-toy', -58, -26, { rotY: facing(-58, -26, -38, -14), options: { height: 7, hue: 0x4fc3d9, seed: 61 } }));
  items.push(prop('mushroom-house', 2, -66, { rotY: facing(2, -66, 0, -38), options: { height: 15, hue: 0xf2545b, seed: 11 } }));
  items.push(prop('giant-flower', 56, -22, { rotY: facing(56, -22, 39, -12), options: { height: 13, hue: 0xe86bb5, seed: 71 } }));

  // --- FIVE CODING CHALLENGES ---------------------------------------------
  // `move forward` and `glide` follow the object's own +Z, so a `rotate` between them genuinely steers --
  // which is what makes challenge 2 close a square exactly. `move up by` is the one motion block that is
  // NOT relative to facing.
  items.push(activity(-35, 20, {
    number: 1,
    title: 'Fly the balloon',
    target: 'the red hot-air balloon',
    rotY: facing(-35, 20, -27, 40),
    accent: '#f2545b',
    steps: [
      ctrlStep('forever'),
      moveStep('move up by 0.4 feet', 1),
      ctrlStep('wait 0.1 seconds', 1),
      moveStep('move up by -0.4 feet', 1),
      ctrlStep('wait 0.1 seconds', 1),
    ],
    tip: 'Up is always up, whichever way a thing is pointing — that is the one movement block that ignores facing. Make the two numbers different and the balloon drifts away.',
  }));

  items.push(activity(-42, -30, {
    number: 2,
    title: 'Walk the wind-up toy in a square',
    target: 'the blue wind-up toy',
    rotY: facing(-42, -30, -36, -12),
    accent: '#4fc3d9',
    steps: [
      ctrlStep('forever'),
      ctrlStep('repeat 4 times', 1),
      moveStep('glide 12 feet over 3 seconds', 2),
      moveStep('rotate 90 degrees', 2),
    ],
    tip: '360 divided by 4 is 90, which is why it comes back to exactly where it started. Try repeat 3 with rotate 120, or repeat 6 with rotate 60.',
  }));

  items.push(activity(15, -56, {
    number: 3,
    title: 'Grow the toadstool',
    target: 'the red mushroom house',
    rotY: facing(15, -56, 4, -39),
    accent: '#f2a541',
    steps: [
      ctrlStep('forever'),
      lookStep('change size by 8 %', 1),
      ctrlStep('wait 0.4 seconds', 1),
      lookStep('change size by -8 %', 1),
      ctrlStep('wait 0.4 seconds', 1),
    ],
    tip: 'Plus 8 then minus 8 does NOT come back to the same size — each one is a percentage of whatever it is now. Watch it slowly shrink, then work out why.',
  }));

  items.push(activity(54, -7, {
    number: 4,
    title: 'Make the flower change colour',
    target: 'the pink giant flower',
    rotY: facing(54, -7, 38, -8),
    accent: '#e86bb5',
    steps: [
      ctrlStep('forever'),
      lookStep('change color to 🟣', 1),
      ctrlStep('wait 1 seconds', 1),
      lookStep('change color to 🟡', 1),
      ctrlStep('wait 1 seconds', 1),
    ],
    tip: 'Add a third colour and a third wait and you have a traffic light. Take the waits out and see what happens — it is still working, just too fast to see.',
  }));

  items.push(activity(24, 9, {
    number: 5,
    title: 'Speed up the carousel',
    target: 'the carousel itself',
    rotY: facing(24, 9, 28, 28),
    accent: '#7a6ff0',
    steps: [
      ctrlStep('forever'),
      moveStep('rotate 0.5 degrees', 1),
    ],
    tip: 'This one is ALREADY running — click the carousel and choose Program to read it. Change 0.5 to 6 and hold on. A negative number turns it the other way.',
  }));

  // --- Scenery ------------------------------------------------------------
  // Everything tall stands outside the ring, so the open middle belongs to the carousel.
  items.push(prop('rainbow-arch', 0, -96, { y: 1, options: { span: 84, bands: 7, thickness: 1.8 } }));
  items.push(prop('mushroom-house', -78, 2, { rotY: 1.4, options: { height: 19, hue: 0x7a6ff0, seed: 12 } }));
  items.push(prop('mushroom-house', 40, -56, { rotY: -0.6, options: { height: 13, hue: 0xf2a541, seed: 13 } }));
  items.push(prop('mushroom-house', 64, 44, { rotY: -1.9, options: { height: 16, hue: 0x4fc3d9, seed: 14 } }));
  items.push(prop('spiral-tower', -62, -66, { options: { height: 34, hue: 0x7a6ff0, seed: 101 } }));
  items.push(prop('spiral-tower', 78, -48, { options: { height: 27, hue: 0x4fc3d9, seed: 102 } }));

  for (const [x, z, h, hue, seed] of [
    [-22, -52, 20, 0x6fcf72, 21], [-70, 36, 22, 0x4fc3d9, 23], [66, 6, 19, 0xe86bb5, 24], [-34, 62, 16, 0x6fcf72, 25],
    [36, 60, 18, 0xf2a541, 26], [-84, -28, 21, 0xf7d154, 22], [24, -80, 18, 0xe86bb5, 27], [-48, 84, 20, 0xf7d154, 28], [58, 78, 22, 0x6fcf72, 29],
  ]) {
    items.push(prop('lollipop-tree', x, z, { options: { height: h, hue, seed } }));
  }

  for (const [x, z, r, hue, seed] of [
    [-62, 50, 4.5, 0x7a6ff0, 81], [50, 26, 3.5, 0x4fc3d9, 82], [-34, -58, 5.0, 0xe86bb5, 83], [62, -36, 4.0, 0xf7d154, 84], [-22, 92, 3, 0xf2a541, 85],
  ]) {
    items.push(prop('gumdrop-rock', x, z, { options: { radius: r, hue, seed } }));
  }

  for (const [x, z, h, hue, seed] of [[-66, 12, 11, 0xf7d154, 72], [70, -24, 10, 0x7a6ff0, 73], [64, -10, 8.5, 0xf2a541, 74], [-12, -74, 9, 0x4fc3d9, 75]]) {
    items.push(prop('giant-flower', x, z, { rotY: facing(x, z, 0, 0), options: { height: h, hue, seed } }));
  }

  // Floating islands and clouds, up in the air. absoluteY: a thing that hovers has nothing
  // to do with the height of the ground under it.
  items.push(prop('floating-island', -74, -20, { y: 44, absoluteY: true, motion: { kind: 'bob', speed: 0.25 }, options: { radius: 11, hue: 0x6fcf72, seed: 41 } }));
  items.push(prop('floating-island', 66, -70, { y: 50, absoluteY: true, motion: { kind: 'bob', speed: 0.3 }, options: { radius: 8, hue: 0x4fc3d9, seed: 42 } }));
  for (const [x, z, y, w, seed] of [[-34, -80, 60, 20, 91], [40, -96, 66, 16, 92], [-60, 40, 62, 22, 93], [84, 10, 58, 18, 94]]) {
    items.push(prop('cloud-puff', x, z, { y, absoluteY: true, motion: { kind: 'float', speed: 0.3 }, options: { width: w, seed } }));
  }

  // --- Words --------------------------------------------------------------
  items.push(
    prop('welcome-board', 24, 48, {
      rotY: facing(24, 48, 8, 62),
      options: {
        eyebrow: '🎠  WHIMSICAL WORLD',
        lead: 'Five things here are waiting to be told what to do.',
        lines: ['Find the five ⚡ boards.', 'The carousel is already running.'],
        footnote: 'Click anything, choose Program, and change a number',
      },
    }),
  );
  items.push(...browserStation(13, 75, { faceX: SP.x, faceZ: SP.z }));

  items.push(orb(0, 0, 10, ORB_WARM));
  items.push(orb(4, -58, 8, ORB_ROSE));

  return {
    theme: 'whimsy', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'pavers', color: 0xffb7d0, trim: 0xe86bb5, posts: 'white', loop: true, via: [[45, 47], [33, 76], [14, 90]], ground: '#a5e07e',
      features: [
        { x: 0, z: 0, r: 13, color: '#f7d154' }, { x: -46, z: 22, r: 7, color: '#f2545b' }, { x: -58, z: -26, r: 6, color: '#4fc3d9' },
        { x: 2, z: -66, r: 8, color: '#f2545b' }, { x: 56, z: -22, r: 6, color: '#e86bb5' },
      ],
      stops: [
        { title: 'The Balloon', icon: '🎈', view: [-26, 45, -45, 22, 12], side: -1, via: [[-1, 61]] },
        { title: 'The Wind-Up Toy', icon: '🤖', view: [-37, -10, -56, -25, 4], via: [[-26, 14]], side: -1 },
        { title: 'The Toadstool', icon: '🍄', view: [0, -37, 2, -66, 8], side: -1, via: [[-24, -34]] },
        { title: 'The Giant Flower', icon: '🌸', view: [37, -11, 56, -21, 7], side: -1, via: [[24, -32]] },
        { title: 'The Carousel', icon: '🎠', view: [28, 30, 0, 0, 7], side: -1, via: [[38, 12]] },
      ],
    },
  };
}
