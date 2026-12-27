import { prop, block, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Simon in the Land of Chalk Drawings
// ---------------------------------------------------------------------------

// A bright meadow of drawings that came alive, entered -- as the story is entered --
// over a fence, which stands BEHIND the spawn so turning round explains how you got
// here. The world's one idea is the app's own idea: drawings become things (the
// Draw-to-balloon tool, invited by the easel and the tutorial board) and things can
// draw (the marker blocks, demonstrated live by the puppy and the rocket).
//
// The two marker performers draw their figure ONCE (a bounded repeat) and then keep
// moving forever WITHOUT the marker: a forever loop that never lifts the pen
// accumulates points until MARKER_MAX_POINTS stops the show with a toast, and an
// erase-per-lap variant would wipe out whatever the student is drawing elsewhere.
// Draw once, fly forever is the version with no failure mode.
// The trail is a drawing too: `chalk-path` instead of the kit's own path, through the same waypoints.
export default function chalkLayout() {
  const items = [];
  const SP = { x: 0, z: 62 };

  const orbit = (feet, degrees) => [
    block('moveForward', { feet }),
    block('rotate', { degrees }),
  ];

  // --- arrival: the fence behind, the story ahead --------------------------
  //
  // Both fence runs face the player (rotY PI -- a prop's front is its +Z), with the
  // climbing stile beside the gap at x = 0 the spawn implies you just came through.
  items.push(prop('chalk-fence', -14.2, 73, { rotY: Math.PI, options: { seed: 27, length: 23, stile: true } }));
  items.push(prop('chalk-fence', 14.2, 73, { rotY: Math.PI, options: { seed: 28, length: 23 } }));
  items.push(prop('chalk-signpost', 5.4, 69, { rotY: Math.PI + 0.25, options: { seed: 29 } }));
  items.push(...browserStation(13, 59.5, {
    faceX: SP.x, faceZ: SP.z, url: 'https://edusim3dweb.com/guide/builder.html',
  }));

  // --- 1. Simon ------------------------------------------------------------------
  items.push(prop('chalk-simon', -9, 33, { rotY: facing(-9, 33, 0, 45), options: { seed: 5 } }));
  items.push(prop('chalk-blackboard', -18, 36, { rotY: facing(-18, 36, -1, 45), options: { seed: 39 } }));

  // --- 2. The puppy, drawing ------------------------------------------------------
  // A positive rotate turns LEFT, so from (22, 24) facing +Z the circle (4.8ft in radius) and the
  // challenge's 8ft square both fall inside x 22..32, z 19..32. Nothing stands in there.
  items.push(prop('chalk-puppy', 22, 24, {
    rotY: 0, homeFromRecord: true,
    options: { seed: 3 },
    program: [
      block('markerColor', { color: '#e58ab4' }),
      block('markerDown'),
      block('repeat', { count: 60 }, orbit(0.5, 6)),
      block('markerUp'),
      block('forever', {}, orbit(0.5, 6)),
    ],
  }));
  items.push(activity(38, 26, {
    number: 1,
    rotY: facing(38, 26, 15, 40),
    title: 'Teach the puppy to draw a square',
    target: 'Click the chalk puppy, press Program, and swap its circle for this:',
    steps: [
      lookStep('marker color (blue)'),
      lookStep('marker down'),
      ctrlStep('repeat 4 times'),
      moveStep('move forward 8 feet', 1),
      moveStep('rotate 90 degrees', 1),
      lookStep('marker up'),
    ],
    tip: 'A circle is lots of tiny turns; a square is four BIG ones. Tidy up any time with one "erase all marks" block.',
    accent: '#e58ab4',
  }));

  // --- 3. The art show: where the Draw tool is taught ----------------------------------
  items.push(prop('chalk-easel', 33, -12, { rotY: facing(33, -12, 25, 4), options: { seed: 43 } }));
  items.push(prop('tutorial-board', 44, -5, {
    rotY: facing(44, -5, 26, 4),
    options: {
      kicker: '🎨  DRAW IT',
      title: 'Draw your own chalk creature',
      intro: 'Simon drew everything you can see. Your drawings come alive here too.',
      steps: [
        { lead: 'Open the drawing pad', text: 'Build ▸ Draw.' },
        { lead: 'Draw big and bold', text: 'Pick a colour, paint a creature that fills the pad. Use lots of colours — they all show up.' },
        { lead: 'Watch it come alive', text: 'Press Done. Your flat drawing puffs up into a 3D thing, right in front of you.' },
        { lead: 'Now make it DO something', text: 'Click it, press Program. forever + rotate spins it. Add the marker blocks and it draws, like the puppy.' },
      ],
      tip: 'This is exactly how the land works in the story: Simon draws something flat, climbs the fence, and finds it walking around.',
      accent: '#d94f41',
    },
  }));

  // --- 4. The train --------------------------------------------------------------------
  // The challenge's loop is 14.3ft in radius round (11, -47), to the train's left.
  items.push(prop('chalk-train', -2, -40, { rotY: 0.5, homeFromRecord: true, options: { seed: 33 } }));
  items.push(activity(-11, -33, {
    number: 2,
    rotY: facing(-11, -33, 1, -17),
    title: 'Drive the chalk train in a loop',
    target: 'Click the blue train, press Program, and build:',
    steps: [
      ctrlStep('forever'),
      moveStep('move forward 0.5 feet', 1),
      moveStep('rotate 2 degrees', 1),
    ],
    tip: 'Little steps plus little turns make a giant circle. Try rotate 4 — the loop shrinks. Put "marker down" in front and the train draws its own track.',
    accent: '#4f9fdd',
  }));

  // --- 5. The house, and 6. the rainbow over the way home ----------------------------------
  items.push(prop('chalk-house', -37, -14, { rotY: facing(-37, -14, -16, -8), options: { seed: 19 } }));
  items.push(prop('chalk-rainbow', 0, 6, { options: { seed: 7, radius: 15 } }));

  // The rocket ships drawing its own rainbow ring with the marker -- the book-cover image, live: it lays
  // one 360-degree six-colour arc under itself, lifts the pen, and flies that circle forever, hanging over
  // (0, -20) so that the rainbow arch frames it from the spawn. Everything under the flight path stays low.
  items.push(prop('chalk-rocket', 0, -33.4, {
    y: 21, absoluteY: true, rotY: -Math.PI / 2,
    options: { seed: 11 },
    program: [
      block('markerColor', { color: '#d94f41' }),
      block('markerDown'),
      ...['#d94f41', '#f0993c', '#e8ce54', '#77bd4e', '#4f9fdd', '#9a6fd0'].flatMap((color) => [
        block('markerColor', { color }),
        block('repeat', { count: 40 }, orbit(0.35, 1.5)),
      ]),
      block('markerUp'),
      block('forever', {}, orbit(0.35, 1.5)),
    ],
  }));

  // --- the meadow ----------------------------------------------------------------------
  for (const [x, z, seed, color, fruit] of [
    [-34, 12, 21, 0x76b84a, 0xd94f41], [48, 8, 22, 0xe89bc0, 0xd23558], [-54, -30, 24, 0xf2a23c, 0xf7f4ea], [-42, 40, 26, 0x9a6fd0, 0xe8ce54],
    [44, 48, 27, 0x4f9fdd, 0xf7f4ea], [34, -46, 28, 0x76b84a, 0xf0993c], [-30, -62, 29, 0xe89bc0, 0xf7f4ea], [62, -30, 30, 0xf2a23c, 0xd94f41], [-62, 6, 31, 0x76b84a, 0xe58ab4],
  ]) items.push(prop('chalk-tree', x, z, { options: { seed, color, fruit } }));
  items.push(prop('chalk-flowers', -20, 14, { options: { seed: 23 } }));
  items.push(prop('chalk-flowers', 24, -23, { rotY: 0.6, options: { seed: 25 } }));
  items.push(prop('chalk-flowers', -24, -24, { rotY: 1.6, options: { seed: 26 } }));
  items.push(prop('chalk-flowers', 6, 24, { rotY: 2.6, options: { seed: 27, count: 5 } }));
  // One butterfly circles the near flower patch; the other rests on the far one.
  items.push(prop('chalk-butterfly', -20, 14, {
    y: 5, homeFromRecord: true,
    options: { seed: 37, color: 0xe58ab4 },
    program: [block('forever', {}, orbit(0.22, 4))],
  }));
  items.push(prop('chalk-butterfly', 25.5, -22, { y: 2.6, rotY: 2.1, motion: { kind: 'bob', speed: 1 }, options: { seed: 38, color: 0x8ab4e5 } }));

  // --- the sky: all drawings ----------------------------------------------
  const face = (x, z) => facing(x, z, SP.x, SP.z);
  items.push(prop('chalk-sun', -30, -58, { y: 40, absoluteY: true, rotY: face(-30, -58), motion: { kind: 'sway', speed: 0.5 }, options: { seed: 9 } }));
  items.push(prop('chalk-cloud', 32, -58, { y: 32, absoluteY: true, rotY: 0.4, motion: { kind: 'float', speed: 0.4 }, options: { seed: 13 } }));
  items.push(prop('chalk-cloud', -58, -38, { y: 27, absoluteY: true, rotY: -0.5, options: { seed: 14, rain: true } }));
  items.push(prop('chalk-cloud', 60, 20, { y: 34, absoluteY: true, rotY: -1, motion: { kind: 'float', speed: 0.3 }, options: { seed: 15 } }));
  items.push(prop('chalk-bird', 12, -14, { y: 31, absoluteY: true, rotY: 0.7, motion: { kind: 'float', speed: 0.7 }, options: { seed: 17 } }));
  items.push(prop('chalk-bird', -18, -44, { y: 34, absoluteY: true, rotY: -0.5, motion: { kind: 'float', speed: 0.6 }, options: { seed: 18, span: 2.8 } }));
  // The kite sways on its string: the whole prop yaws about the spool, so the diamond
  // sweeps a slow circle overhead the way a kite rides wind -- and it is one more
  // program a student can open and change.
  items.push(prop('chalk-kite', 46, -24, {
    rotY: facing(46, -24, 0, 46),
    options: { seed: 31 },
    program: [block('forever', {}, [block('rotate', { degrees: 1 })])],
  }));

  const trail = {
    surface: false, posts: 'white', width: 4.6, ground: '#bfe39a',
    features: [
      { x: 27, z: 24, r: 5, color: '#f2a9cb' }, { x: 11, z: -47, r: 14, color: '#a9cdee' }, { x: -37, z: -14, r: 6, color: '#f0c98a' }, { x: 0, z: 6, w: 30, d: 3, color: '#e58ab4' },
    ],
    stops: [
      { title: 'Meet Simon', icon: '🖍️', view: [0, 45, -11, 33, 3.6], via: [[0.5, 55]] },
      { title: 'The Puppy’s Circle', icon: '🐶', view: [15, 38, 27, 24, 1.6] },
      { title: 'Draw Your Own', icon: '🎨', view: [25, 5, 38, -8, 3.6], side: -1, via: [[17, 22], [20, 12]] },
      { title: 'The Chalk Train', icon: '🚂', view: [1, -16, -3, -40, 3] },
      { title: 'The Chalk House', icon: '🏠', view: [-16, -8, -37, -14, 5] },
      { title: 'Under the Rainbow', icon: '🌈', view: [1, 26, 0, 0, 13], side: -1, via: [[-2, -2]] },
    ],
  };
  items.push(prop('chalk-path', 0, 0, {
    options: { points: [[SP.x, SP.z], ...trail.stops.flatMap((s) => [...(s.via || []), s.view.slice(0, 2)])], width: trail.width, seed: 51 },
  }));

  return { theme: 'chalk', spawn: { ...SP, yaw: 0 }, items, trail };
}
