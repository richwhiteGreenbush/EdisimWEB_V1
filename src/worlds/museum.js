import {
  prop, model, block, ctrlStep, moveStep, lookStep, activity, browserStation, facing,
} from './kit.js';
import { MUSEUM } from '../props/halls/MuseumHall.js';

// ---------------------------------------------------------------------------
// The Museum
// ---------------------------------------------------------------------------
//
// One walk through seven rooms and out again, with no doubling back: up the middle to the great hall, then
// round the building by the left. Positions are the building's own (see MUSEUM in props/halls/MuseumHall.js),
// whose floor is at ground level because a student walks on the terrain.

const PAINTINGS = [
  {
    style: 'destijl',
    title: 'Composition in Primary Colours',
    artistLine: 'De Stijl · 1920s',
    body: 'Only straight lines, right angles, black, white, and red-yellow-blue. Artists stripped painting down to its simplest possible parts.',
  },
  {
    style: 'nightsky',
    title: 'Village Under Turning Stars',
    artistLine: 'Post-Impressionism · 1880s',
    body: 'Thick, visible brushstrokes that swirl. These painters cared more about feeling and movement than about copying exactly what the eye sees.',
  },
  {
    style: 'ukiyoe',
    title: 'Great Swell Before the Mountain',
    artistLine: 'Ukiyo-e woodblock · 1830s',
    body: 'Carved into wood, then printed. Flat areas of colour and bold outlines — a Japanese style that later reshaped European painting.',
  },
  {
    style: 'pointillist',
    title: 'Afternoon on the Riverbank',
    artistLine: 'Pointillism · 1880s',
    body: 'Every colour here is separate dots. Your eye blends them into new colours — the same trick a phone screen uses with red, green and blue pixels.',
  },
  {
    style: 'colorfield',
    title: 'Three Warm Fields',
    artistLine: 'Colour Field · 1950s',
    body: 'No people, no places, no objects. Just enormous soft-edged rectangles of colour, meant to be stood close to and felt.',
  },
  {
    style: 'geometric',
    title: 'Improvisation in Circles',
    artistLine: 'Abstract art · 1910s',
    body: 'The first paintings that showed nothing at all from the real world. Shape, colour and line became the subject themselves.',
  },
];

// Where each picture hangs: on which wall, how far along it, how big, in what frame.
const HUNG = {
  nightsky: { wall: 'W', at: 24.5, width: 8.4, height: 6, y: 8.2 },
  ukiyoe: { wall: 'W', at: 38, width: 6, height: 4.4, y: 7.6 },
  pointillist: { wall: 'W', at: 10.6, width: 6, height: 4.4, y: 7.6 },
  destijl: { wall: 'S', at: -66, width: 5, height: 5, y: 7.8, frame: 'plain', frameColor: 0x23211f },
  geometric: { wall: 'S', at: -47, width: 6.6, height: 5, y: 7.8, frame: 'plain', frameColor: 0xc9a06a },
  colorfield: { wall: 'N', at: -40.5, width: 6, height: 6.4, y: 8.3, frame: 'plain', frameColor: 0x5b2a1c },
};

// Four points where there was one, so a bend in a carpet is a curve.
const smooth = (p) => p.flatMap((q, i) => (i === p.length - 1 ? [q] : [0, 0.25, 0.5, 0.75].map((t) => {
  const a = p[Math.max(0, i - 1)], b = p[i + 1], c = p[Math.min(p.length - 1, i + 2)];
  return [0, 1].map((e) => Math.round((0.5 * (2 * q[e] + (b[e] - a[e]) * t + (2 * a[e] - 5 * q[e] + 4 * b[e] - c[e]) * t * t + (3 * q[e] - a[e] - 3 * b[e] + c[e]) * t ** 3)) * 100) / 100);
})));

export default function museumLayout() {
  const F = MUSEUM.floor;
  const { rooms: R, centre: [CX, CZ] } = MUSEUM;
  const items = [];
  const put = (key, x, z, extra = {}) => items.push(prop(key, x, z, { ...extra, y: F + (extra.y || 0) }));
  const show = (id, x, z, extra = {}) => items.push(model(id, x, z, { ...extra, y: F + (extra.y || 0) }));
  // A label stands to the right of its exhibit and turns to where you stop.
  const label = (x, z, at, options) => put('hall-label', x, z, { rotY: facing(x, z, ...at), options });

  items.push(prop('museum-great-hall', 0, 0));
  items.push(prop('museum-forecourt', 0, 59));
  items.push(...browserStation(13, 107, { faceX: 0, faceZ: 110 }));

  // 1. The Great Hall: three dancers under a mobile that never stops, and a clock that keeps the time.
  put('museum-dance', CX, CZ);
  items.push(prop('museum-great-mobile', CX, CZ, { y: 12.8, options: { rod: 28.7 }, homeFromRecord: true }));
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; put('velvet-rope', CX + Math.sin(a) * 7.4, CZ + Math.cos(a) * 7.4, { rotY: a, options: { length: 6.4 } }); }
  label(2.9, 28.2, [0, 38], { eyebrow: 'Marble · in the classical style', title: 'The Ring Dance', body: 'The stone cloth streams back, so your eye makes the dancers move. Walk all the way round them.' });
  put('hall-clock', 24.1, 19, { rotY: -Math.PI / 2, options: { height: 11 } });
  items.push(activity(-19.6, 36.4, {
    number: 1,
    title: 'Spin the great mobile',
    target: 'the MOBILE hanging in the dome',
    accent: '#c93f7f',
    steps: [ctrlStep('forever'), moveStep('rotate 2 degrees', 1)],
    tip: 'Every arm balances at its own point. Try 6, then try minus 2.',
    rotY: facing(-19.6, 36.4, -6, 27),
    y: F,
  }));

  // 2. Paintings, each in the style of a movement.
  const hang = { W: (at) => [R.paintings.x0 + 0.17, at, Math.PI / 2], S: (at) => [at, R.paintings.z1 - 0.17, Math.PI], N: (at) => [at, R.paintings.z0 + 0.17, 0] };
  for (const painting of PAINTINGS) {
    const { wall, at, y, ...frame } = HUNG[painting.style];
    const [x, z, rotY] = hang[wall](at);
    items.push(prop('framed-painting', x, z, { y, rotY, options: { ...painting, ...frame } }));
  }
  put('museum-bench', -61, 35);
  label(-40.6, 34, [-46, 27], { eyebrow: 'Try this', title: 'How to look at art', body: 'Step back for the whole picture. Step close for the brush marks. Then ask: what did the artist leave out?', accent: '#a8332f' });

  // 3. Ancient Worlds.
  const at3 = [-50, -14];
  put('museum-case', -67, -28, { rotY: 0.9, options: { width: 6, depth: 4.4, height: 6, base: 1 } });
  show('cuneiform-tablet', -67, -28, { rotY: 0.9, y: 1 });
  label(-62.6, -23.4, at3, { eyebrow: 'Mesopotamia · over 5,000 years ago', title: 'Writing on Clay', body: 'Scribes pressed a cut reed into wet clay. Many of the oldest tablets are lists of grain and sheep.', accent: '#a5622a' });
  put('museum-pedestal', -57, -38, { options: { height: 0.8, width: 7.4, depth: 4.4 } });
  show('rosetta-stone', -57, -38, { rotY: 0.12, y: 0.8 });
  label(-51.6, -33.6, at3, { eyebrow: 'Egypt · 196 BCE', title: 'Rosetta Stone', body: 'One message in three scripts. It let people read Egyptian hieroglyphs again.', accent: '#a5622a' });
  put('museum-pedestal', -44, -38.5, { options: { height: 1.4, width: 5 } });
  show('greek-amphora', -44, -38.5, { rotY: -0.1, y: 1.4 });
  label(-39.2, -34.2, at3, { eyebrow: 'Ancient Greece', title: 'Greek Amphora', body: 'A jar with two handles for wine or oil. The figures were painted in slip that turned black in the kiln.', accent: '#a5622a' });
  put('museum-pedestal', -31.6, -38, { options: { height: 3.4, width: 2.4 } });
  put('sculpture-bust', -31.6, -38, { y: 3.4, rotY: -0.5 });
  label(-29, -33.6, [-38, -24], { eyebrow: 'Marble', title: 'Portrait Bust', body: 'Carved portraits like this are over 2,000 years old. Before photographs, this was how you remembered a face.', accent: '#a5622a' });

  // 4. Knights and Samurai, either side of the stained glass.
  put('museum-pedestal', -7.4, -37.6, { options: { height: 1, width: 5.4, color: 0xb7ab98 } });
  show('knight-armor', -7.4, -37.6, { rotY: 0.2, y: 1 });
  put('museum-pedestal', 7.4, -37.6, { options: { height: 1, width: 5.4, color: 0xb7ab98 } });
  show('samurai-armor', 7.4, -37.6, { rotY: -0.25, y: 1 });
  label(-2.4, -33.4, [-3, -20], { eyebrow: 'Europe', title: 'Knight in Plate', body: 'About 50 pounds, spread over the whole body. Plates overlap at each joint, so a knight could run and climb.', accent: '#7a3b22' });
  label(12.6, -33, [-3, -20], { eyebrow: 'Japan', title: 'Samurai Armour', body: 'Many small lacquered plates laced together with silk cord, so the armour bends. The crest told people who you were.', accent: '#7a3b22' });

  // 5. Asia and Africa.
  const at5 = [41, -23];
  put('museum-woven-cloth', 38, R.asia.z0 + 0.05, { y: 5 });
  put('museum-folding-screen', 57.6, -42);
  put('museum-pedestal', 38, -38.5, { options: { height: 1.4, width: 4.8 } });
  show('kora', 38, -38.5, { y: 1.4 });
  label(42.6, -34.6, at5, { eyebrow: 'West Africa', title: 'Kora', body: 'A large gourd and 21 strings. Griots play it, and keep history and stories alive in song.', accent: '#1f6f66' });
  put('museum-pedestal', 51.5, -38.8, { options: { height: 1.8, width: 4.6 } });
  show('ming-vase', 51.5, -38.8, { y: 1.8, motion: { kind: 'spin', speed: 0.35 } });
  label(56.4, -34.8, at5, { eyebrow: 'China · Ming dynasty', title: 'Porcelain Vase', body: 'The blue is cobalt, painted on before the glaze. The kiln then turns the clay hard, white and glassy.', accent: '#1f6f66' });
  put('museum-pedestal', 66.8, -35, { rotY: -0.7, options: { height: 1.2, width: 7, depth: 3.6 } });
  show('koto', 66.8, -35, { rotY: -0.7, y: 1.2 });
  label(64, -29.6, at5, { eyebrow: 'Japan', title: 'Koto', body: 'Thirteen strings, each on its own little bridge. Move the bridge and you change the note.', accent: '#1f6f66' });

  // 6. The Music Room.
  const at6 = [61, -3];
  show('grand-piano', 44, 3.6, { rotY: 0.55 });
  label(50.6, -2.2, at6, { eyebrow: 'Italy · about 1700', title: 'Grand Piano', body: 'Each key throws a felt hammer at its strings. The wall behind is a real tune: Beethoven’s Ode to Joy.', accent: '#2f4f8a' });
  put('museum-pedestal', 34, -5, { options: { height: 0.8, width: 4.6, color: 0xd8d2c6 } });
  show('concert-harp', 34, -5, { rotY: 0.9, y: 0.8 });
  label(40.6, -7.6, at6, { eyebrow: 'Strings', title: 'Concert Harp', body: '47 strings and seven pedals. The red strings are all Cs and the dark ones all Fs, so the player can find the way.', accent: '#2f4f8a' });

  // 7. The Artist's Studio, with the way out beside it.
  const at7 = [60, 27];
  put('museum-studio-bench', 43, R.studio.z0 + 0.05);
  put('museum-kick-wheel', 47.5, 31, { rotY: 0.9 });
  label(51.6, 26.4, at7, { eyebrow: 'Clay', title: 'The Potter’s Wheel', body: 'The heavy wheel at the bottom keeps it turning between kicks, so the pot comes out even and round.', accent: '#b0562a' });
  show('artists-easel', 33.5, 27.6, { rotY: 1.2 });
  put('museum-pedestal', 37, 35.4, { options: { height: 1.6, width: 3.6 } });
  put('sculpture-crystals', 37, 35.4, { y: 1.6, options: { height: 4 } });
  items.push(activity(43.8, 40.6, {
    number: 2,
    title: 'Make the glass change colour',
    target: 'the GLASS CRYSTALS',
    accent: '#2f86b8',
    steps: [
      ctrlStep('forever'),
      lookStep('change color to blue', 1),
      ctrlStep('wait 1 seconds', 1),
      lookStep('change color to red', 1),
      ctrlStep('wait 1 seconds', 1),
    ],
    tip: 'Which two colours look best together? The colour wheel on the easel can help.',
    rotY: facing(43.8, 40.6, 53, 30),
    y: F,
  }));

  // The way out: a second carpet, from the studio's own door round to the front steps. It is not a loop of
  // the trail, because two carpets on one floor flicker where they cross.
  const out = [[62, 28], [59, 32], [54, 37.5], [51.5, 44], [51.3, 52], [49.6, 58.6], [44, 63.6], [36, 65.2], [24, 65.4], [12, 65.4], [5.4, 65.4]];
  items.push(prop('trail-path', 0, 0, { absoluteY: true, options: { points: smooth(out), heights: smooth(out).map(() => [F, F]), surface: 'carpet', width: 5 } }));

  // Out in the garden, on the way back.
  items.push(prop('sculpture-rings', -38, 65, { options: { radius: 3.4 }, motion: { kind: 'spin', speed: 0.25 } }));
  items.push(prop('info-placard', -30, 69, { rotY: facing(-30, 69, -8, 88), options: { eyebrow: 'Outdoors', title: 'Three Rings', body: 'Outdoor sculpture has to survive rain, sun and wind. That is why so much of it is bronze or stainless steel.' } }));
  items.push(prop('museum-pedestal', 34, 72, { options: { height: 2.4, width: 3 } }), prop('sculpture-knot', 34, 72, { y: 2.4, options: { size: 1.5 } }));
  items.push(prop('info-placard', 28, 74.4, { rotY: facing(28, 74.4, 8, 90), options: { eyebrow: 'Outdoors', title: 'Bronze Knot', body: 'One continuous surface with no beginning or end. Walk all the way round it. Can you find a seam?' } }));

  return {
    theme: 'museum',
    spawn: { x: 0, z: 112, yaw: 0 },
    home: [0, 125], // in front of the hedge
    items,
    trail: {
      surface: 'carpet',
      width: 5,
      posts: 'metal',
      ground: '#b9d8a0',
      floorAt: (x, z) => (z < 115 && z > 59 && Math.abs(x) < 15 ? 0.06 : z <= 59 && z > -46 && Math.abs(x) < 76 ? F : 0),
      features: [
        { x: 0, z: 0, w: 152, d: 92, color: '#efe4cd' },
        { x: 0, z: 87, w: 30, d: 56, color: '#e3dac6' },
        { x: -50, z: 22.4, w: 47, d: 43, color: '#c96a66' },
        { x: -50, z: -22.4, w: 47, d: 43, color: '#e2b878' },
        { x: 0, z: -25.4, w: 50, d: 37, color: '#cdbfa6' },
        { x: 50, z: -28.4, w: 47, d: 31, color: '#78b0a8' },
        { x: 50, z: 3, w: 47, d: 28, color: '#8aa5d2' },
        { x: 50, z: 31.4, w: 47, d: 25, color: '#f4e6b8' },
        { x: 0, z: 19, r: 19, color: '#f9f4e6' },
      ],
      stops: [
        { title: 'The Great Hall', icon: '🏛️', view: [0, 38, 0, 19, 8.5], via: [[0, 70], [0, 50]], post: [7, 29.6], color: '#c93f7f' },
        { title: 'Paintings', icon: '🎨', view: [-48.5, 23, -73, 24.5, 7.2], via: [[-3, 32.5], [-11, 26], [-15, 19.6], [-30, 19]], post: [-58.4, 16.6], color: '#b3262e' },
        { title: 'Ancient Worlds', icon: '🏺', view: [-51, -13, -51, -38, 4.6], via: [[-53, 12], [-56, 4], [-55.6, -5]], post: [-58.6, -24.6], color: '#d08a2e' },
        { title: 'Knights and Samurai', icon: '⚔️', view: [-3, -19, 0, -38, 6.5], via: [[-44, -23], [-32, -26], [-18, -25]], post: [-9.4, -29.6], color: '#7a3b22' },
        { title: 'Asia and Africa', icon: '🐉', view: [43, -22.5, 52, -38, 5], via: [[12, -24.5], [30, -26]], post: [53.4, -27.4], color: '#1f8f82' },
        { title: 'The Music Room', icon: '🎵', view: [62, -4, 44, 3, 4.5], via: [[56, -19.5], [62, -14]], post: [54.4, 8.4], color: '#2f5fae' },
        { title: 'The Artist’s Studio', icon: '🖌️', view: [62, 28, 43, 26, 5], via: [[64.6, 6], [64.4, 18]], post: [53, 21.8], color: '#e0782a' },
      ],
    },
  };
}
