import {
  prop, model, block, ctrlStep, moveStep, activity, browserStation, facing,
} from './kit.js';
import { LIBRARY } from '../props/halls/LibraryHall.js';

// ---------------------------------------------------------------------------
// The Library
// ---------------------------------------------------------------------------
//
// In at the front, through the reading room, then round the building by the left and out at the side.
// Positions are the building's own (see LIBRARY in props/halls/LibraryHall.js), whose floor is at ground
// level because a student walks on the terrain.

// The full Dewey Decimal top level: ten bays of shelves in Find a Book, a colour to each.
const DEWEY = [
  ['000–099', 'GENERAL & COMPUTERS'],
  ['100–199', 'PHILOSOPHY'],
  ['200–299', 'RELIGION'],
  ['300–399', 'SOCIAL SCIENCES'],
  ['400–499', 'LANGUAGE'],
  ['500–599', 'SCIENCE'],
  ['600–699', 'TECHNOLOGY'],
  ['700–799', 'ARTS & SPORTS'],
  ['800–899', 'LITERATURE'],
  ['900–999', 'HISTORY & GEOGRAPHY'],
];

// How people have put words down, in the order it happened.
const WRITING = [
  { id: 'cuneiform-tablet', date: 'over 5,000 years ago', what: 'pressed into clay', high: 1.6, title: 'Clay Tablet', body: 'In Mesopotamia, scribes pressed a cut reed into wet clay. Many early tablets are lists of grain and sheep.' },
  { id: 'rosetta-stone', date: '196 BCE', what: 'carved in stone', high: 0.6, title: 'Rosetta Stone', body: 'One message in three scripts. In 1822 it helped Champollion read Egyptian hieroglyphs again.' },
  { id: 'illuminated-manuscript', date: 'the Middle Ages', what: 'copied by hand', high: 0.4, title: 'Handmade Book', body: 'Every word was copied with a pen, and one book could take many months. The bright pictures often used real gold.' },
  { id: 'printing-press', date: 'around 1450', what: 'printed with type', high: 0.4, title: 'Printing Press', body: 'Gutenberg’s metal letters could be used again and again. Korean printers had metal type even earlier, by 1377.' },
  { id: 'typewriter', date: 'the 1870s', what: 'typed on keys', high: 1.8, title: 'Typewriter', body: 'Each key swings a metal letter against an inked ribbon. Its QWERTY keys are still on your computer.' },
];

export default function libraryLayout() {
  const F = LIBRARY.floor;
  const { rooms: R } = LIBRARY;
  const items = [];
  const put = (key, x, z, extra = {}) => items.push(prop(key, x, z, { ...extra, y: F + (extra.y || 0) }));
  const show = (id, x, z, extra = {}) => items.push(model(id, x, z, { ...extra, y: F + (extra.y || 0) }));
  const label = (x, z, at, options) => put('hall-label', x, z, { rotY: facing(x, z, ...at), options });

  items.push(prop('library-grand-hall', 0, 0));
  items.push(prop('library-forecourt', 0, 63));
  items.push(...browserStation(13, 113, { faceX: 0, faceZ: 116 }));
  for (const s of [-1, 1]) items.push(prop('library-stone-owl', s * 10.6, 74, { rotY: s * -0.12, options: { height: 8.6 } }));
  items.push(prop('book-drop', 21, 69, { rotY: -0.3 }));
  items.push(prop('info-placard', 26, 69.6, { rotY: -0.4, options: {
    eyebrow: 'After hours',
    title: 'The book return',
    body: 'Libraries lend about 2 billion items a year in the US alone. Almost all of them come back — usually through a slot like this one.',
  } }));

  // 1. The Welcome Desk.
  const at1 = [-3, 55.5];
  put('circulation-desk', 16, 48.6, { rotY: facing(16, 48.6, ...at1) });
  label(8.6, 54, at1, { eyebrow: 'Start here', title: 'The Welcome Desk', body: 'Borrowing a book is free. Ask a librarian: they can find you anything in the building.', accent: '#8a5a1e' });
  put('library-cat-chair', 9.4, 41, { rotY: facing(9.4, 41, ...at1), scale: 1.3 });
  label(4.9, 42.2, at1, { eyebrow: 'Shh', title: 'The Library Cat', body: 'Cats have lived in libraries for a long time. They kept the mice away from the books.', accent: '#2f6f7a' });
  put('museum-bench', -17, 48.6);
  put('hall-clock', -29.8, 52.5, { rotY: Math.PI / 2, options: { height: 11 } });

  // 2. The Reading Room: ten long tables, and the sun coming in at the high windows.
  put('library-tables', 0, 0, { options: { at: [[12.8, 13], [12.8, 3], [12.8, -7], [12.8, -17], [12.8, -27], [12.8, -36], [-12.8, 13], [-12.8, 3], [-12.8, -25], [-12.8, -35]] } });
  items.push(prop('library-sunbeams', 0, 0, { options: { windows: [18.7, 7.4, -3.9, -15.2, -26.5].map((z) => [-31, 26.4, z]), dir: [0.585, -0.741, -0.328], length: 34 } }));
  label(-6.4, 23.6, [0, 31], { eyebrow: 'Look up', title: 'The Reading Room', body: 'Andrew Carnegie paid for more than 2,500 library buildings around the world. Many of them are still libraries today.', accent: '#23465e' });

  // 3. Story Corner.
  const at3 = [-40.5, -9.5];
  put('library-reading-tree', -62.5, -11, { rotY: facing(-62.5, -11, ...at3), options: { height: 12.8 } });
  put('story-rug', -52.6, -10, { rotY: Math.PI / 2 });
  for (const [from, to] of [[0.75, 2.4], [-0.75, -2.4]]) put('library-beanbags', -52.6, -10, { rotY: Math.PI / 2, options: { count: 3, radius: 6.6, from, to } });
  put('library-big-book', -51, 5.6, { rotY: facing(-51, 5.6, -43, -8) });
  label(-43.4, 3.2, at3, { eyebrow: 'Story corner', title: 'Reading Out Loud', body: 'Libraries began free story hours around 1900. Hearing a story is still a great way to learn new words.', accent: '#c8404f' });

  // 4. Maps and Globes. The ball is one object and its stand is another, so a program spins only the ball.
  const at4 = [-51.5, -40.5];
  const globe = { radius: 3, turn: 0, tilt: 0 };
  put('library-globe', -57.5, -57, { rotY: 0.3, options: { ...globe, part: 'stand' } });
  put('library-globe', -57.5, -57, { options: { ...globe, part: 'ball' }, program: [block('forever', {}, [block('rotate', { degrees: 0.4 })])], homeFromRecord: true });
  put('library-sea-chart', -53.5, R.maps.z0 + 0.12, { y: 3.9, options: { width: 22, height: 9.9 } });
  put('museum-pedestal', -67.4, -63.6, { rotY: facing(-67.4, -63.6, ...at4), options: { height: 1.4, width: 5, color: 0x7a5236 } });
  show('brass-astrolabe', -67.4, -63.6, { y: 1.4, rotY: facing(-67.4, -63.6, ...at4) });
  label(-62.8, -63.4, [-53, -46], { eyebrow: 'Medieval · Islamic world', title: 'Brass Astrolabe', body: 'A map of the stars you can hold. Sight one star along the back and you can work out the time.', accent: '#23465e' });
  label(-51.4, -52, at4, { eyebrow: 'Try it', title: 'Where in the World?', body: 'The red line is the equator. Lines across count north and south. Lines up and down count east and west.', accent: '#c0392b' });
  show('map-projection', -40, -66.4, { rotY: facing(-40, -66.4, -48, -50) });
  show('compass-rose', -39.6, -39.4, { rotY: facing(-39.6, -39.4, -46, -50) });
  label(-44.6, -62.4, [-49, -50], { eyebrow: 'Flat maps', title: 'Why Maps Stretch', body: 'Peel a globe and it will not lie flat. Africa is about 14 times bigger than Greenland. Does it look it?', accent: '#23465e' });
  items.push(activity(-66.6, -48.4, {
    number: 1,
    title: 'Give the globe a spin',
    target: 'the big GLOBE. It has a program already: open it',
    accent: '#1f6b8a',
    steps: [ctrlStep('forever'), moveStep('rotate 0.4 degrees', 1)],
    tip: 'Change 0.4 to 3. Which way does the real Earth turn: toward the east or the west?',
    rotY: facing(-66.6, -48.4, -54, -44),
    y: F,
  }));

  // 5. How Writing Began, oldest on the left.
  WRITING.forEach(({ id, date, high, title, body }, i) => {
    const x = (i - 2) * 9.8, z = -65.6;
    put('museum-pedestal', x, z, { options: { height: high, width: [4.6, 7.2, 8.4, 7, 5][i], depth: [3.6, 4.4, 5.2, 5.8, 5][i], color: 0xe2d3b4 } });
    show(id, x, z, { y: high, rotY: [0.1, 0.05, 0, -0.3, -0.12][i] });
    label(x + [2.9, 3.6, 4.4, 3.3, 2.6][i], z + 5.4, [x * 0.55, -48], { eyebrow: date, title, body, accent: '#7a4a24', width: 2.6 });
  });
  put('library-timeline', 0, R.writing.z0 + 0.1, { y: 10.6, options: { width: 49, height: 2.5, steps: WRITING.map(({ date, what }) => [date, what]) } });

  // 6. Find a Book.
  const at6 = [52.3, -43.5];
  put('library-dewey-headers', 52.3, -69.9, { y: 9.1, options: { ranges: DEWEY } });
  put('book-cart', 45, -62.4, { rotY: Math.PI / 2, options: { along: true }, homeFromRecord: true });
  put('card-catalog', 70.6, -45, { rotY: -Math.PI / 2 });
  label(67.4, -39.2, [60, -44], { eyebrow: 'Before computers', title: 'The Card Catalog', body: 'Every book had cards in these drawers: one for its title, one for its author, one for its subject.', accent: '#8a5a1e' });
  label(44, -57.6, at6, { eyebrow: 'How the shelves work', title: 'Dewey’s Numbers', body: 'Every subject has a number. Dinosaurs are 567.9. Soccer is 796.334. Learn yours and you can find it in most school libraries.', accent: '#3a86c4' });
  items.push(activity(66.6, -56.6, {
    number: 2,
    title: 'Send the book cart along the shelves',
    target: 'the BOOK CART',
    accent: '#8a5a1e',
    steps: [
      ctrlStep('forever'),
      moveStep('glide 15 feet over 4 seconds', 1),
      moveStep('rotate 180 degrees', 1),
      ctrlStep('wait 1 seconds', 1),
    ],
    tip: 'The cart comes back because rotate 180 turns it round. Can you change 15 so it reaches the very last shelf?',
    rotY: facing(66.6, -56.6, 55, -48),
    y: F,
  }));

  // 7. Science and Sound, with the way out ahead.
  const at7 = [51.5, -23];
  show('armillary-sphere', 63, -13, { scale: 0.84, rotY: facing(63, -13, ...at7), motion: { kind: 'spin', speed: 0.2 } });
  label(57.4, -8.6, at7, { eyebrow: 'Older than telescopes', title: 'Armillary Sphere', body: 'Each ring is a circle in the sky. Earth sits in the middle, where most people thought it belonged.', accent: '#2f6f4f' });
  put('museum-pedestal', 42.5, -8, { options: { height: 1.2, width: 5.6, color: 0x7a5236 } });
  show('edison-phonograph', 42.5, -8, { y: 1.2, rotY: facing(42.5, -8, ...at7) });
  label(46.6, -3.2, at7, { eyebrow: 'Edison · 1877', title: 'The First Player', body: 'A needle traces a groove and shakes. The shaking is the sound. No electricity at all.', accent: '#2f6f4f' });
  put('museum-pedestal', 64.5, 3.4, { options: { height: 1.4, width: 6.4, color: 0x7a5236 } });
  show('abacus', 64.5, 3.4, { y: 1.4, rotY: facing(64.5, 3.4, 53, -8) });
  label(58.8, 5.4, [53, -8], { eyebrow: 'Counting without paper', title: 'Abacus', body: 'Each rod is one place: ones, tens, hundreds. A bead above the bar counts five, and one below counts one.', accent: '#2f6f4f' });

  // The way out: round the front corner and back to the steps.
  const out = [[52, 3], [52, 12], [51.6, 20], [49, 29], [44.6, 38], [42, 48], [41.4, 58], [38, 64.6], [30, 66.2], [16, 66.2], [6, 66.2]];
  items.push(prop('trail-path', 0, 0, { absoluteY: true, options: { points: out, heights: out.map(() => [F, F]), surface: 'pavers', width: 5 } }));

  // --- the way into 1940's New York ---------------------------------------------------
  //
  // The billboard behind the building is the ONLY route to that world, so this sign is its door. Clicking it
  // loads the world: see worldPortal() in CommonProps.js and ObjectMenu.tryPick(). It faces back toward the
  // building, so a student who rounds a rear corner meets the face square on. It has no stop on the trail:
  // it is the library's secret, and the small sign by the side door is the only hint.
  items.push(
    prop('world-portal', 0, -97, {
      options: {
        title: "1940's NEW YORK",
        subtitle: 'Broadway at Times Square, summer 1949 — walk the street, ride under the marquees, look up at BOND',
        world: 'newyork',
        accent: '#c1272d',
      },
    })
  );
  for (const s of [-1, 1]) {
    items.push(prop('lamp-post', s * 17, -89, { options: { height: 10, lit: false } }));
    items.push(prop('planter', s * 21, -80));
    items.push(prop('bench', s * 11, -80, { rotY: Math.PI }));
    items.push(prop('shade-tree', s * 27, -108, { options: { seed: 30 + s * 9, height: 22 } }));
  }
  items.push(
    prop('standing-sign', 64, 24, {
      rotY: facing(64, 24, 51, 18),
      options: {
        lines: ['TIME TRAVEL EXHIBIT'],
        subtitle: 'BEHIND THE LIBRARY · WALK AROUND THE BUILDING',
        width: 9,
        height: 2.6,
        postHeight: 7,
        face: '#5c1f22',
        accent: '#e0b64c',
      },
    })
  );

  return {
    theme: 'library',
    spawn: { x: 0, z: 116, yaw: 0 },
    items,
    trail: {
      surface: 'carpet',
      color: 0x2f5f8c,
      width: 5,
      posts: 'metal',
      ground: '#b4d69a',
      floorAt: (x, z) => (z < 118 && z > 63 && Math.abs(x) < 13 ? 0.06 : z <= 63 && z > -73 && Math.abs(x) < 74 && (z < 13 || Math.abs(x) < 33) ? F : 0),
      features: [
        { x: 0, z: 91, w: 26, d: 56, color: '#e0d6c0' },
        { x: 0, z: 49, w: 64, d: 26, color: '#e8c49a' },
        { x: 0, z: -4, w: 64, d: 80, color: '#efe2c4' },
        { x: 0, z: -58, w: 64, d: 27, color: '#dcbc8c' },
        { x: -52.5, z: -10, w: 41, d: 43, color: '#f6d77a' },
        { x: -52.5, z: -52, w: 41, d: 40, color: '#8fb4c8' },
        { x: 52.5, z: -52, w: 41, d: 40, color: '#f4ecdc' },
        { x: 52.5, z: -10, w: 41, d: 43, color: '#a8c8ae' },
      ],
      stops: [
        { title: 'The Welcome Desk', icon: '🛎️', view: [-3, 55.5, 16, 48.6, 5], via: [[0, 76], [0, 64]], color: '#8a5a1e' },
        { title: 'The Reading Room', icon: '📖', view: [0, 31, 0, -43, 14], via: [[0, 45], [0, 37]], pin: [0, 0], color: '#23578c' },
        { title: 'Story Corner', icon: '🧸', view: [-40.5, -9.5, -62, -11, 5.5], via: [[0, 14], [-1, -2], [-7, -9.4], [-18, -10], [-32, -10]], color: '#d9433f' },
        { title: 'Maps and Globes', icon: '🌍', view: [-51.5, -40.5, -56, -60, 5.5], via: [[-41.5, -18], [-49, -25], [-52, -32]], color: '#2f7fa0' },
        { title: 'How Writing Began', icon: '✒️', view: [0, -47, 0, -66, 6.5], via: [[-45, -47.4], [-40.4, -54.4], [-32, -58], [-16, -52]], post: [15.3, -62.8], color: '#8a4a2a' },
        { title: 'Find a Book', icon: '🔎', view: [52.3, -43.5, 52.3, -70, 6], via: [[16, -52], [32, -58], [41, -55]], color: '#3f8f4f' },
        { title: 'Science and Sound', icon: '🔭', view: [51.5, -23, 53, 0, 5], via: [[52, -36], [52, -30]], color: '#7a4bb0' },
      ],
    },
  };
}
