import { CABIN, TRAIN_R, TRAIN_STEP, TRAIN_TURN, TRAIN_CENTRE, TREE_TOP } from '../props/ChristmasProps.js';
import { prop, block, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// A Cabin Christmas
// ---------------------------------------------------------------------------

// A log cabin in a snowy spruce forest on Christmas Eve, built from a photograph of a decorated
// tree beside a fieldstone fireplace. See ChristmasProps.js for how it is made.
//
// THE ARRIVAL IS THE PHOTOGRAPH. The spawn stands inside, near the front wall, looking at the
// back of the room: the tree 24 degrees left against the big windows, the fire 18 degrees
// right, the fur rug and the sofa in the left foreground. Nothing tall stands between the
// spawn and either of them: the map stands to the right of the fire, and the stage and the web screen
// are beside the student rather than in front.
//
// The cabin is 36 x 28ft, x -18..18 and z -14..14, with the ridge running along x. The tree
// stands at (-6.5, -6.5), in front of the two big back windows, and the fireplace is set into
// the back wall at x = 8. The French doors between them open onto a deck; the front door
// behind the spawn opens onto the yard, the snowman, the sleigh and the lantern path. The trail goes out
// by the back, round the east side of the cabin, and ends at the far end of the lanterns looking back at it.
export default function christmasLayout() {
  const items = [];
  const SP = { x: 1, z: 10.5 };
  const TREE = { x: -6.5, z: -6.5 };

  // A tiny deterministic generator for the forest, so the world rebuilds identically.
  let state = 20251224;
  const rnd = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };

  // --- the cabin and what is in it -------------------------------------------------
  items.push(prop('xmas-cabin', 0, 0, { options: { seed: 51 } }));
  items.push(prop('xmas-deck', 0, 0, { options: { seed: 61 } }));
  items.push(prop('xmas-fireplace', 8, -CABIN.halfD, { options: { seed: 41 } }));
  items.push(prop('xmas-tree', TREE.x, TREE.z, { options: { seed: 11 } }));
  items.push(prop('xmas-star', TREE.x, TREE.z, {
    y: TREE_TOP - 0.15,
    // Already spinning when a student arrives: the easiest program to learn is one that is
    // running, and this one is two blocks long.
    program: [block('forever', {}, [block('rotate', { degrees: 2 })])],
  }));
  items.push(prop('xmas-gifts', TREE.x, TREE.z, { options: { seed: 21 } }));
  items.push(prop('xmas-train-track', TREE.x, TREE.z, { options: { radius: TRAIN_R } }));
  // The train starts on the track's west side heading +z, so its left -- the way a positive
  // rotate turns it -- points at the tree. It stands where the polygon its program walks has
  // its centre on the tree, which is not quite a radius away (see TRAIN_CENTRE).
  items.push(prop('xmas-toy-train', TREE.x - TRAIN_CENTRE[0], TREE.z - TRAIN_CENTRE[1], {
    options: { radius: TRAIN_R },
    homeFromRecord: true,
    objectName: 'train',
    program: [block('forever', {}, [
      block('moveForward', { feet: TRAIN_STEP }),
      block('rotate', { degrees: TRAIN_TURN }),
    ])],
  }));

  items.push(prop('xmas-fur-rug', -5.5, 4.5, { rotY: 0.15, options: { seed: 74 } }));
  items.push(prop('xmas-sofa', -14.6, 3, { rotY: Math.PI / 2, options: { seed: 71 } }));
  items.push(prop('xmas-cocoa-table', -10.2, 3.2, { rotY: Math.PI / 2, options: { seed: 73 } }));
  items.push(prop('xmas-armchair', 13.2, -4.5, { rotY: facing(13.2, -4.5, 6, -8) - 0.4, options: { seed: 72 } }));
  items.push(prop('xmas-chandelier', 0, -1, { y: 10.4, options: { drop: CABIN.ridge - 1.1 - 10.4 } }));

  items.push(...browserStation(10.5, 4, { faceX: SP.x, faceZ: SP.z }));

  // Activity 1 is inside, in the back-left corner beside the tree, where the train runs past it.
  // Shorter posts than outdoors: the ceiling here is thirteen feet.
  items.push(prop('activity-board', -15.6, -10.2, {
    rotY: 0.49, // turned to a reader standing clear of the tree
    options: {
      number: 1,
      title: 'Speed up the toy train',
      target: 'the train running round the tree',
      accent: '#c8161f',
      postHeight: 7.4,
      steps: [
        ctrlStep('forever'),
        moveStep(`move forward ${TRAIN_STEP * 2} feet`, 1),
        moveStep(`rotate ${TRAIN_TURN * 2} degrees`, 1),
      ],
      tip: `The train already runs this with ${TRAIN_STEP} and ${TRAIN_TURN}. Double BOTH numbers and it goes twice as fast on the same track. Double only one and watch it leave the rails.`,
    },
  }));

  // --- outside: the front yard -------------------------------------------------------
  const DOOR_X = 5;
  items.push(prop('xmas-snow-path', DOOR_X, CABIN.halfD + 30, { options: { length: 56, width: 5.2, seed: 92 } }));
  items.push(prop('xmas-lantern-row', DOOR_X, CABIN.halfD + 32, { options: { count: 6, spacing: 9, width: 8.4 } }));
  items.push(prop('xmas-snowman', -11, 32, {
    rotY: facing(-11, 32, 0, 24),
    objectName: 'snowman',
    options: { seed: 81 },
  }));
  // Trodden through the snow from the end of the deck to the lanterns.
  items.push(prop('xmas-snow-path', 13.5, -23.4, { rotY: Math.PI / 2, options: { length: 20, width: 4.6, seed: 94 } }));
  items.push(prop('xmas-snow-path', 26, -4, { options: { length: 36, width: 4.6, seed: 95 } }));
  items.push(prop('xmas-snow-path', 17, 19.5, { rotY: 2.0, options: { length: 20, width: 4.6, seed: 96 } }));
  items.push(prop('xmas-sleigh', -8, 53, { rotY: facing(-8, 53, 3, 46) + 0.7, options: { seed: 91 } }));
  items.push(prop('xmas-snow-spruce', 26, 38, { options: { height: 20, radius: 6, seed: 7, lights: true, snow: 0.6 } }));
  items.push(prop('xmas-star', 26, 38, { y: 20 * 0.94 + 0.3, scale: 1.6 }));

  items.push(prop('activity-board', -19, 27.5, {
    rotY: facing(-19, 27.5, -1, 24),
    options: {
      number: 2,
      title: 'Teach the snowman to dance',
      target: 'the snowman in the front yard',
      accent: '#1f7a45',
      steps: [
        ctrlStep('repeat 4 times'),
        moveStep('move forward 3 feet', 1),
        moveStep('rotate 90 degrees', 1),
        lookStep('say Merry Christmas!'),
      ],
      tip: '360 divided by 4 is 90, so he dances a square and ends where he started. Try repeat 8 with rotate 45, then put the whole thing inside a forever.',
    },
  }));

  items.push(prop('welcome-board', 25, 26, {
    rotY: facing(25, 26, 5, 34),
    options: {
      eyebrow: '🎄  A CABIN CHRISTMAS',
      lead: 'Christmas Eve in a log cabin in the snowy woods.',
      lines: ['The tree, the fire and the train are inside.', 'Everything here can be programmed.'],
      footnote: 'Go round the back: the French doors open onto the deck',
    },
  }));

  // --- snow drifts against the walls and across the clearing -------------------------------
  const mounds = [
    [-21, -4, 9, 4, 1.6], [33, 5, 8, 4, 1.4], [-12, 18.5, 10, 3.4, 1.2], [13, 16.4, 6, 2.4, 0.9],
    [-30, 12, 12, 7, 2.2], [38, -14, 14, 8, 2.4], [-14, 42, 9, 6, 1.6], [27, 58, 12, 7, 2.0],
    [-34, -30, 14, 9, 2.6], [12, -36, 10, 7, 2.0], [-40, 46, 14, 9, 2.4],
  ];
  for (const [x, z, w, d, h] of mounds) items.push(prop('xmas-snow-mound', x, z, { rotY: rnd() * Math.PI, options: { width: w, depth: d, height: h, seed: Math.round(x * 7 + z) } }));

  // --- the forest ---------------------------------------------------------------------
  // Dense behind the cabin, where the back windows look out; thinner round the yard, so the
  // lanterns, the snowman and the sleigh have a clearing to stand in. Near trees are built at
  // full detail and the rest at a third of it -- a tree planted fifty times costs fifty times.
  const clear = (x, z) =>
    (x > -27 && x < 34 && z > -32 && z < 22) || // cabin, deck and the way round
    (x > -36 && x < 34 && z > 14 && z < 70) || (Math.abs(x - 5) < 18 && z > 0 && z < 84) || // the yard
    Math.hypot(x - SP.x, z - SP.z) < 30;
  // The deck looks out at the Moon, so no tree tall enough to cover it stands on that line.
  const DECK = { x: -4, z: -19 }, MOON = { x: -210, z: -120, y: 84 };
  const ml = Math.hypot(MOON.x - DECK.x, MOON.z - DECK.z), mx = (MOON.x - DECK.x) / ml, mz = (MOON.z - DECK.z) / ml;
  const hidesMoon = (x, z, h, rad) => {
    const along = (x - DECK.x) * mx + (z - DECK.z) * mz, off = Math.abs((x - DECK.x) * mz - (z - DECK.z) * mx);
    return along > 0 && off < rad * 0.7 + 9 && h - 5 > along * 0.27;
  };
  const trees = [];
  let tries = 0;
  while (trees.length < 42 && tries < 4000) {
    tries++;
    const a = rnd() * Math.PI * 2;
    // Bias toward the back (-z), where the windows look.
    const back = Math.sin(a) < 0 ? 1 : 0.55;
    const r = 30 + Math.pow(rnd(), 0.8) * 140 * back + (1 - back) * 45;
    const x = Math.cos(a) * r; const z = Math.sin(a) * r;
    if (clear(x, z)) continue;
    const h = 26 + rnd() * 24;
    const rad = h * (0.24 + rnd() * 0.06);
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < (t.rad + rad) * 0.7)) continue;
    if (hidesMoon(x, z, h, rad)) continue;
    trees.push({ x, z, h, rad });
  }
  // a few deliberately placed close in, framing the windows and the yard
  for (const [x, z, h] of [[-8, -40, 34], [-36, -48, 30], [6, -44, 38], [-40, -14, 32], [41, 6, 30], [-44, 30, 28], [40, 40, 34]]) trees.push({ x, z, h, rad: h * 0.27 });
  for (const t of trees) {
    const near = Math.hypot(t.x, t.z) < 55;
    items.push(prop('xmas-snow-spruce', t.x, t.z, {
      rotY: rnd() * Math.PI * 2,
      options: { height: Math.round(t.h * 10) / 10, radius: Math.round(t.rad * 10) / 10, seed: Math.round(t.x * 13 + t.z * 7) & 0xffff, detail: near ? 'near' : 'far', snow: 1 },
    }));
  }

  // --- sky and weather ----------------------------------------------------------------
  // A full Moon low over the forest to the west-northwest, on the same side as the theme's
  // moonlight, seen from the deck and the left-hand windows.
  items.push(prop('moon-in-sky', MOON.x, MOON.z, { y: MOON.y, absoluteY: true, options: { radius: 13, seed: 93 } }));
  items.push(prop('xmas-falling-snow', 0, 0, { options: { radius: 130, height: 55, count: 9000 } }));

  return {
    theme: 'christmas', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: false, posts: 'timber', ground: '#e6eef8',
      map: [11.4, 2.6], intro: [-6.8, 11], kiosk: [-13.6, 10.4],
      features: [
        { x: 0, z: 0, w: 37, d: 29, color: '#b98350' }, { x: -7.6, z: -20, w: 22, d: 11, color: '#c9a878' },
        { x: -6.5, z: -6.5, r: 4, color: '#3f8f4f' }, { x: 26, z: 38, r: 5, color: '#3f8f4f' }, { x: -34, z: -30, r: 6, color: '#7fae8e' }, { x: 40, z: 6, r: 6, color: '#7fae8e' }, { x: -44, z: 30, r: 6, color: '#7fae8e' },
      ],
      stops: [
        { title: 'The Christmas Tree', icon: '🎄', view: [-1.6, 6, -6.5, -6.5, 6], post: [-9.4, 1] },
        { title: 'By the Fire', icon: '🔥', view: [3.2, 0.6, 8, -13, 4.6], post: [14.8, -9.4] },
        { title: 'The Snowy Deck', icon: '🌕', view: [-4, -19, -24, -29, 12], via: [[0.2, -5], [-0.6, -8.6], [-2.2, -13], [-2.6, -16]] },
        { title: 'The Snowman', icon: '⛄', view: [0, 24, -11, 32, 3.2], side: -1, via: [[1.5, -22.6], [13, -23.4], [25.4, -19], [26, 6], [20, 18.5]] },
        { title: 'Tree of Lights', icon: '✨', view: [6, 37, 26, 38, 8] },
        { title: 'Santa’s Sleigh', icon: '🛷', view: [4, 46, -8, 53, 2.8], side: -1 },
        { title: 'The Cabin at Night', icon: '🏡', view: [5, 66, 0, 12, 9] },
      ],
    },
  };
}
