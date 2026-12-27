import { prop, model, block, facing, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Big Ben & Westminster
// ---------------------------------------------------------------------------

// The student arrives on the south bank looking north across the river, which is the view every
// photograph of this building is taken from -- the tower stands clear against sky with the
// Palace running away to the left and the bridge crossing on the right.
//
// The river cannot be walked round, so the trail goes out over it on a floating walkway and comes back
// farther along: that gives the three views nobody gets from the bank, and it says on a card that the
// walkway is ours and not London's.
export default function londonLayout() {
  const items = [];
  const SP = { x: 4, z: 120 };
  const card = (x, z, tx, tz, title, body, extra = {}) => prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), ...(extra.y ? { y: extra.y } : {}), options: { title, body, accent: extra.accent || '#1c3a78', ...(extra.eyebrow ? { eyebrow: extra.eyebrow } : {}) } });

  // --- The river, laid across the middle ----------------------------------
  // absoluteY: a water plane has nothing to do with the height of the ground under it, and
  // seated on the terrain it would ripple with the hills.
  items.push(prop('thames-water', 0, 44, { y: 0.4, absoluteY: true, options: { width: 400, depth: 98, seed: 31 } }));
  // The south wall is in pieces, with a gap where each end of the walkway comes ashore.
  for (const [x, length, seed] of [[-122, 146, 61], [-3, 64, 63], [49, 22, 64], [147, 114, 65]]) items.push(prop('embankment-wall', x, 94, { rotY: Math.PI, options: { length, height: 2.5, seed } }));
  items.push(prop('embankment-wall', -70, -7, { options: { length: 240, height: 4.6, seed: 62 } }));
  items.push(prop('embankment-wall', 144, -7, { options: { length: 110, height: 4.6, seed: 66 } }));
  items.push(prop('thames-pier', -3, 95, { options: { width: 78, reach: 60, seed: 81 } }));
  items.push(prop('domplatte', -62, 112.5, { y: 0, options: { width: 244, depth: 34, seed: 36 } }));

  // --- The hero -----------------------------------------------------------
  const TOWER = { x: -6, z: -34 };
  items.push(prop('elizabeth-tower', TOWER.x, TOWER.z, { options: { height: 144, base: 18, seed: 3 } }));
  // The Palace runs away to the WEST (left from the arrival), square to the river as it really is, and
  // ends in the Victoria Tower, at the same scale as everything else.
  items.push(prop('westminster-wing', -84, -30, { options: { bays: 10, bayWidth: 12, height: 40, depth: 26, seed: 12 } }));
  items.push(prop('victoria-tower', -164, -30, { options: { height: 166, base: 32, seed: 19 } }));

  // --- The bridge, and the bus going round and round on it -----------------
  items.push(prop('westminster-bridge', 78, 44, { rotY: Math.PI / 2, options: { span: 112, width: 26, arches: 7, deckY: 8.6, ramp: 44, seed: 27 } }));
  // `glide` rather than `move forward` because glide spans TIME -- it is the one block
  // that interpolates instead of teleporting. And it follows the object's own +Z, so the `rotate`
  // between legs genuinely steers it: right turns are rotate -90, and the bus goes up one side of the
  // bridge and down the other, on the LEFT of the road, as buses do in Britain.
  const side = (feet, seconds) => [block('glide', { feet, seconds }), block('rotate', { degrees: -90 })];
  items.push(prop('routemaster', 72.5, 86, {
    rotY: Math.PI, y: 8.55, homeFromRecord: true,
    options: { length: 13.5, width: 4.1, height: 7.2 },
    program: [block('forever', {}, [block('repeat', { count: 2 }, [...side(84, 14), ...side(11, 2.5)])])],
  }));

  // --- Words, each beside what it is about ----------------------------------
  items.push(card(-4, 97.2, 5, 106, 'Big Ben is a bell',
    'The name belongs to the great hour bell inside the belfry — 13.7 tonnes of it — and not to the tower, which was just called the Clock Tower until 2012. The bell cracked within weeks of being hung in 1859. Rather than recast it again they turned it slightly, fitted a lighter hammer, and left the crack; that is why its note is slightly off, and it has been ever since.', { eyebrow: 'Shown at about half size — the real tower is 316 feet' }));
  items.push(prop('phone-box', -54, 109, { rotY: facing(-54, 109, -38, 105), options: { height: 8.2, width: 3 } }));
  items.push(card(-50.5, 100.5, -38, 105, 'Red, so that you can find it',
    'Before mobile phones, you went to a box like this one to make a call. This kind was designed by Giles Gilbert Scott in 1935, and they stood all over Britain. They were painted bright red so that people could spot one easily.', { accent: '#c01f22' }));
  items.push(card(-49.5, 36, -40, 41, 'Why it looks medieval but is not',
    'The old Palace burned down in 1834. What replaced it is Victorian, finished in the 1860s — but Charles Barry and A.W.N. Pugin built it in the Perpendicular Gothic of four centuries earlier, on purpose, so that the new Parliament would look as though it had always been there. The square tower at the far end is slightly taller than the clock tower. Almost every detail you can see, including the bridge’s parapet, was designed to match a building that is younger than the railways.', { y: 1 }));
  items.push(card(-10.5, 30, -2, 36, 'Reading the clock',
    'Each of the four dials is 23 feet across and made of 312 pieces of opal glass. The minute hand is 14 feet long and travels about 118 miles a year. Look at the numerals: this clock uses IV, not the IIII most clock faces use. Under each dial runs the Latin line DOMINE SALVAM FAC REGINAM NOSTRAM VICTORIAM PRIMAM — "O Lord, keep safe our Queen Victoria the First".', { y: 1 }));
  items.push(card(29.5, 28, 34, 38, 'Seven arches of iron',
    'Westminster Bridge opened in 1862. It is painted green to match the seats in the House of Commons, the part of Parliament nearest to it. The next bridge up the river is red, like the seats in the House of Lords. Watch the bus: in Britain, traffic drives on the left. (This floating walkway is made up. Londoners use the bridge!)', { y: 1, accent: '#3f7a58' }));

  // --- On the south bank ----------------------------------------------------
  items.push(model('bridge-types', 50, 126, { rotY: facing(50, 126, 37, 108), y: 0 }));
  items.push(card(38.5, 120.5, 37, 108, 'Four ways to cross a river',
    'Blue parts are being squeezed and red parts are being stretched. Westminster Bridge is the third kind, an arch: the weight of the road squeezes the iron, and the arch passes the squeeze down into the stone piers.', { accent: '#3f7a58' }));

  items.push(prop('great-dial', 46, 172, { rotY: facing(46, 172, 26, 146), options: { size: 23, seed: 71 } }));
  items.push(model('pendulum-clock', 28.5, 166, { rotY: facing(28.5, 166, 26, 148), y: 0 }));
  items.push(card(22.5, 162, 26, 149, 'A clock kept on time by pennies',
    'This dial is the real size, and it shows the real time. The Great Clock is worked by a pendulum more than 14 feet long, like the small one in this wooden clock. To correct it, the clockmakers put old pennies on top of the pendulum. One penny makes the clock gain about two fifths of a second a day.'));

  items.push(model('london-diorama', -34, 156, { rotY: facing(-34, 156, -17, 146), y: 0 }));
  items.push(card(-21, 160, -17, 147, 'Find where you are',
    'This is all of the middle of London, with north at the back. Follow the river to find Parliament and its clock tower. The big wheel beside the bridge is the London Eye, which opened in 2000. On a clear day you can see for 25 miles from the top.'));

  // --- The rest of the city --------------------------------------------------
  items.push(prop('thames-wheel', 140, 116, { rotY: facing(140, 116, 10, 84), options: { height: 118 } }));
  items.push(prop('london-terrace', 124, -52, { rotY: -0.25, options: { houses: 4, width: 19, height: 40, kind: 'stone', seed: 95 } }));
  items.push(prop('london-terrace', 28, -96, { options: { houses: 5, width: 19, height: 36, kind: 'stone', seed: 96 } }));
  items.push(prop('london-terrace', 6, 194, { rotY: Math.PI, options: { houses: 5, width: 18, height: 34, seed: 97 } }));
  items.push(prop('london-terrace', -92, 178, { rotY: Math.PI - 0.42, options: { houses: 4, width: 18, height: 34, seed: 98 } }));
  items.push(prop('london-terrace', 104, 176, { rotY: Math.PI + 0.42, options: { houses: 3, width: 18, height: 34, seed: 99 } }));

  for (const [x, z, seed] of [[-24, 97.6, 41], [22, 97.6, 42], [-72, 97.6, 43], [-104, 97.6, 44]]) items.push(prop('embankment-lamp', x, z, { options: { height: 14, seed, lit: false } }));
  for (const [x, z, h, seed] of [[-66, 122, 30, 51], [-92, 116, 32, 52], [-120, 122, 30, 53], [-150, 114, 33, 54], [-62, 160, 27, 56], [72, 158, 26, 57], [-128, 152, 31, 58], [22, -40, 26, 59], [44, -48, 28, 60], [98, 158, 30, 61], [170, 80, 32, 62], [-30, -72, 30, 63]]) items.push(prop('plane-tree', x, z, { options: { height: h, seed } }));
  for (const x of [-84, -112]) items.push(prop('bench', x, 105, { rotY: Math.PI, options: { length: 6 } }));

  items.push(...browserStation(-16, 112, { faceX: SP.x, faceZ: SP.z }));

  const onPier = (x, z) => z < 95.5 && (Math.abs(Math.abs(x + 3) - 39) < 12 || z < 48);
  return {
    theme: 'london', spawn: { ...SP, yaw: 0, pitch: 0.15 }, items,
    trail: {
      surface: 'pavers', color: 0xb8674e, posts: 'metal', loop: true, mapSide: -1, ground: '#a9c48a',
      floorAt: (x, z) => (onPier(x, z) ? 1.03 : z < 99 && Math.abs(Math.abs(x + 3) - 39) < 7 ? 1.03 - (z - 95.5) * 0.26 : 0.1),
      features: [
        { x: 0, z: 44, w: 390, d: 98, color: '#7fb0bd' }, { x: -62, z: 112, w: 244, d: 32, color: '#d6d1c4' },
        { x: 78, z: 44, w: 26, d: 200, color: '#5f9c78' }, { x: -84, z: -30, w: 120, d: 26, color: '#d9c48e' },
        { x: -6, z: -34, w: 18, d: 18, color: '#c9a64a' }, { x: -164, z: -30, w: 32, d: 32, color: '#d9c48e' }, { x: 140, z: 116, r: 16, color: '#e6eaec' },
      ],
      via: [[-2, 140]],
      stops: [
        { title: 'The Clock Tower', icon: '🕰️', view: [5.5, 106, -6, -34, 68], post: [11.5, 97.4], pin: [-6, -20] },
        { title: 'Red Phone Box', icon: '☎️', view: [-38, 105, -54, 108, 4.5], via: [[-6, 102], [-20, 103]], side: 1 },
        { title: 'Parliament', icon: '🏛️', view: [-39, 40, -92, -20, 24], via: [[-42, 92], [-42, 60]], post: [-41, 29.5] },
        { title: 'Reading the Clock', icon: '🔢', view: [-2, 37, -6, -34, 74], via: [[-26, 35]], post: [4.5, 27.5] },
        { title: 'Westminster Bridge', icon: '🌉', view: [34, 38, 76, 34, 9], via: [[18, 35]], post: [43, 28] },
        { title: 'Four Bridges', icon: '🚚', view: [36, 107, 50, 126, 2.5], via: [[36, 60], [36, 92]] },
        { title: 'A Life-size Dial', icon: '⏰', view: [25, 146, 41, 168, 13], via: [[29, 122]], side: -1 },
        { title: 'London From Above', icon: '🗺️', view: [-15, 146, -34, 156, 2], via: [[8, 147]] },
      ],
    },
  };
}
