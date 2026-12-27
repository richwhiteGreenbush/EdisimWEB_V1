// The Park: Franklin Park, the last and largest of Olmsted's Emerald Necklace, on a summer morning.
//
// One loop, clockwise from the gate seen from above: fountain, nature centre, pond, UNDER the arch bridge,
// bandstand, maple, bear dens, ball field, meadow, playground. The print book sends students through the
// gate, up the straight path to the bandstand, left to the bridge and through it to the pond, so those
// four keep that arrangement whatever else moves.
import {
  prop, model, orb, facing, activity, browserStation, block, ctrlStep, moveStep, lookStep, ORB_WARM, ORB_WHITE,
} from './kit.js';
import { terrainHeightAt } from '../SceneSetup.js';
import { WORLD_THEMES } from '../config.js';

export default function parkLayout() {
  const items = [];
  const ground = (x, z) => terrainHeightAt(WORLD_THEMES.park, x, z);
  // The hill under something wide, so it can lie on it: see drapeOf() in props/park/ParkKit.js.
  const drape = (x, z, rotY, size, n) => {
    const h = [], y = ground(x, z), c = Math.cos(rotY), s = Math.sin(rotY);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * size, b = (j / (n - 1) - 0.5) * size;
      h.push(+(ground(x + a * c + b * s, z - a * s + b * c) - y).toFixed(2));
    }
    return { size, n, h };
  };
  // Feet to lift something so that the ground is nowhere above its base within `r`.
  const clear = (x, z, r) => { let top = -99; for (let i = 0; i < 60; i++) { const a = i * 2.4, q = r * Math.sqrt(i / 60); top = Math.max(top, ground(x + Math.cos(a) * q, z + Math.sin(a) * q)); } return +(top - ground(x, z)).toFixed(2); };
  const placard = (x, z, tx, tz, eyebrow, title, body, accent = '#4d7a3c') => items.push(prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, body, accent } }));
  const tree = (kind, x, z, height, seed, detail) => items.push(prop(kind, x, z, { rotY: seed % 6, options: { height, seed, ...(detail ? { detail } : {}) } }));

  // --- The gate and the walk up to the fountain ------------------------------------------------
  items.push(prop('park-gate', 0, -2, { options: { name: 'FRANKLIN PARK', opening: 16 } }));
  items.push(...browserStation(-15, 26, { faceX: 0, faceZ: 34 }));
  for (const [x, z, seed] of [[-19, -17, 5], [19, -17, 31], [-23, -30, 37], [26, -36, 43], [21, -50, 12]]) tree('flowering-tree', x, z, 16 + (seed % 3), seed);

  const F = [0, -38];
  items.push(prop('stone-fountain', ...F, { y: 0.1, options: { radius: 7 } }));
  items.push(prop('park-plaza', ...F, { options: { radius: 14.5, inner: 7.2 } }));
  const beds = [[0xe0315a, 0xf4a3bd, 0xffffff, 0xc2183f], [0xf6c234, 0xf28a2e, 0xffffff, 0xe2483d], [0x7a63d8, 0xe2aede, 0xffffff, 0x4560c8], [0xe2483d, 0xf6c234, 0xf7a8c6, 0xffffff]];
  [[-13.6, -51.6], [13.6, -51.6], [-13.6, -24.4], [13.6, -24.4]].forEach(([x, z], i) => items.push(prop('flower-bed', x, z, { rotY: (x * (z - F[1]) > 0 ? 1 : -1) * Math.PI / 4 + Math.PI / 2, options: { width: 4.4, depth: 10, seed: 7 + i, palette: beds[i] } })));
  for (const [x, z] of [[-11.6, -38], [11.6, -38]]) items.push(prop('bench', x, z, { rotY: facing(x, z, ...F) }));
  for (const [x, z] of [[-17.5, -38], [17.5, -38], [-6.4, -55.6], [6.4, -55.6]]) items.push(prop('lamp-post', x, z, { options: { height: 10, lit: false } }));
  for (const [x, z, seed] of [[-12, -7.5, 3], [12, -7.5, 9]]) items.push(prop('flower-bed', x, z, { options: { width: 11, depth: 4, seed, palette: beds[seed % 4] } }));
  for (const z of [-17.8, -59.5, -72.4]) items.push(prop('path-stones', 0, z, { options: { length: 12.8, width: 6.5, seed: 17 - Math.round(z) } }));
  placard(-8.6, -17.4, 0, -13, 'Welcome', 'A park built for everyone', 'Frederick Law Olmsted designed parks like this one in the 1880s so that city families with no garden of their own still had somewhere green to go. It was a radical idea.', '#b8433c');
  placard(8.6, -17.4, 0, -13, 'The Emerald Necklace', 'A chain of green', 'This park is the last bead on a 7-mile chain of connected parks. Olmsted linked them so you could walk from the city centre to open country without leaving green space.', '#2f7a55');

  // --- Nature centre, with Under the Sea behind it ---------------------------------------------
  const N = [-74, -6], nv = [-31, -12];
  const nTurn = facing(...N, ...nv);
  items.push(prop('nature-centre', ...N, { rotY: nTurn, y: Math.max(0, clear(...N, 17) - 0.9) }));
  placard(-47, -19.5, ...nv, 'Nature centre', 'Start your visit here', 'Maps, trail guides and restrooms. Rangers here can tell you what is blooming, nesting or migrating in the park this week.', '#2f5a43');
  items.push(model('pond-ecosystem', -58, -31, { rotY: facing(-58, -31, ...nv), scale: 0.85 }));
  items.push(model('beehive-cutaway', -44, 14, { rotY: facing(-44, 14, ...nv), scale: 0.6 }));
  items.push(model('bald-eagle', -53, 2, { rotY: facing(-53, 2, ...nv) }));
  for (const [x, z] of [[-59, -17.5], [-57, 7.5]]) items.push(prop('planter', x, z, { rotY: nTurn, options: { size: 2.6 } }));
  // The door to Under the Sea stands behind the building, face to its back wall. Finding it is the point.
  const bx = -Math.sin(nTurn), bz = -Math.cos(nTurn);
  const S = [N[0] + bx * 33, N[1] + bz * 33];
  items.push(prop('world-portal', +S[0].toFixed(1), +S[1].toFixed(1), {
    rotY: nTurn,
    options: { title: 'UNDER THE SEA', subtitle: 'A tropical coral reef, thirty feet down — walk the sand under a shark, meet a moray and an octopus', world: 'sea', accent: '#1f8fb4', face: '#0d2b3e' },
  }));

  // --- The pond, with the Overlook shelter across the water ------------------------------------
  const P = [-74, -64], pv = [-57, -48], pondY = clear(...P, 15.5);
  items.push(prop('park-pond', ...P, { y: pondY, options: { radius: 15, seed: 23, geese: false, open: +Math.atan2(pv[1] - P[1], pv[0] - P[0]).toFixed(2) } }));
  items.push(prop('pond-geese', -72, -62, { y: +(pondY + ground(...P) - ground(-72, -62)).toFixed(2), rotY: 0.75, options: { spread: 4.5 } }));
  const wet = (x, z, dy = 0) => +(pondY + ground(...P) - ground(x, z) + dy).toFixed(2);
  items.push(prop('great-blue-heron', -80.5, -54.5, { y: wet(-80.5, -54.5, 0.05), rotY: 1.9 }));
  items.push(prop('pond-dragonflies', -66, -55, { y: wet(-66, -55, 0.6), options: { count: 3, radius: 6 } }));
  placard(-66.5, -45, ...pv, 'Scarboro Pond', 'A whole food web', 'Sun feeds algae, algae feed insects and tadpoles, those feed the fish and frogs, and the heron at the far bank eats those. Pull out one link and the rest wobble.', '#23708f');
  items.push(activity(-53.2, -61, {
    number: 1, rotY: facing(-53.2, -61, -55, -49), accent: '#2f8f5b',
    title: 'Send the geese out for a paddle',
    target: 'Click a goose → Program. (They are one object, so they paddle together.)',
    steps: [
      ctrlStep('forever'), ctrlStep('repeat 20 times', 1), moveStep('move forward 0.3 feet', 2),
      ctrlStep('repeat 20 times', 1), moveStep('move forward -0.3 feet', 2),
    ],
    tip: 'Out six feet, back six feet, over and over. Drop a wait 0.1 seconds inside each loop to slow them to a proper glide — geese are never in a hurry.',
  }));
  const O = [-104, -84];
  items.push(prop('park-pavilion', ...O, { rotY: facing(...O, ...P), y: Math.max(0, clear(...O, 13) - 0.6) }));
  items.push(prop('picnic-set', -96, -58, { rotY: 1.2 }));
  placard(-91, -76, -84, -84, 'The Overlook', 'Reading a landscape', 'Almost nothing here is accidental. Trees were planted to frame some views and hide others, and the ground was reshaped so the park feels bigger than it is.', '#7a5a34');

  // --- Under the bridge to the bandstand -------------------------------------------------------
  const B = [-28, -68];
  items.push(prop('stone-arch-bridge', ...B, { rotY: Math.PI / 2, y: 0.2, options: { span: 14, width: 8, banks: 21 } }));
  // What the upper level was for: something from the 1870s, going over your head.
  items.push(model('penny-farthing', -28, -66.5, { rotY: 0, y: +(ground(...B) - ground(-28, -66.5) + 10.05).toFixed(2) }));
  placard(-39.5, -74.4, -45, -62, 'Separate ways', 'Why the path goes under', 'Olmsted kept walkers, riders and carriages on separate levels so they never had to cross. It is the same idea as a motorway junction, invented for a park in the 1870s.', '#7a5a34');

  const D = [0, -92], dv = [0, -60];
  items.push(prop('bandstand', ...D));
  const deck = (x, z) => +(ground(...D) - ground(x, z) + 1.74).toFixed(2);
  for (const [id, x, z, scale] of [['drum-kit', 0, -95, 0.9], ['tuba', -4.4, -91.6, 0.85], ['trumpet', 4.2, -91, 0.95]]) items.push(model(id, x, z, { y: deck(x, z), rotY: facing(x, z, ...dv), scale }));
  placard(-9.4, -73.5, ...dv, 'The bandstand', 'Why it is shaped like that', 'The domed roof and raised deck bounce sound outward and down, so a band with no microphones can still be heard across the lawn. Try standing at different distances.', '#b8433c');
  for (const [x, z] of [[-12.5, -66], [12.5, -66]]) items.push(prop('bench', x, z, { rotY: facing(x, z, 0, -92), options: { length: 6 } }));

  // --- The big maple, to grow ------------------------------------------------------------------
  const M = [35, -82], mv = [29, -57];
  // A red-leaved maple, so it is the one tree in the park nobody can mistake.
  items.push(prop('red-maple', ...M, { rotY: 0.4 }));
  items.push(activity(24, -73.5, {
    number: 2, rotY: facing(24, -73.5, ...mv), accent: '#c2521f',
    title: 'Grow the maple from a sapling',
    target: 'Click the big maple tree → Program.',
    steps: [lookStep('set size to 25 %'), ctrlStep('repeat 12 times'), lookStep('change size by 12 %', 1), ctrlStep('wait 0.2 seconds', 1)],
    tip: 'Two size blocks, and they are not the same. "set size to" always measures from how big the tree was when you pressed play, so it starts from a sapling every time. "change size by" builds on whatever size it is NOW — which is why 12% of a big tree is more than 12% of a small one, and why it speeds up as it goes. That is what growth really does.',
  }));
  placard(40, -69.5, ...mv, 'Trees', 'How to tell them apart', 'Start with the leaf: is it one blade or many leaflets? Then the edge — smooth, toothed or lobed? Two questions will get you most of the way to a name.', '#4d7a3c');
  items.push(model('tree-trunk-section', 45, -78, { rotY: facing(45, -78, ...mv), scale: 0.8 }));

  // --- The bear dens and the puddingstone ------------------------------------------------------
  const K = [66, -102], kv = [55, -66];
  items.push(prop('bear-dens', ...K, { rotY: facing(...K, ...kv), y: clear(...K, 12) * 0.5 }));
  placard(68, -80.5, ...kv, 'Historic structure', 'The bear dens', 'Bears really lived behind these bars, from 1912 until the 1950s. We know far more now about what animals need, and no accredited zoo would build this today.', '#7a5a34');
  items.push(prop('puddingstone-outcrop', 42, -100, { rotY: 0.5, options: { size: 9, seed: 13 } }));
  placard(46.5, -82, ...kv, 'Geology', 'Roxbury puddingstone', 'Look closely: this rock is made of thousands of rounded pebbles glued together. It formed from ancient gravel about 600 million years ago, and it is Massachusetts’ state rock.', '#7a4a5a');

  // --- The Playstead ---------------------------------------------------------------------------
  const Y = [101, -64], yTurn = -1.125, yv = [121, -43];
  items.push(prop('ball-field', ...Y, { rotY: yTurn, options: { baseline: 30, drape: drape(...Y, yTurn, 150, 26) } }));
  placard(116.5, -51, ...yv, 'The Playstead', 'Room to run', 'Olmsted set aside 60 flat acres purely for games. Before public parks, most city kids had nowhere to play but the street.', '#2f7a55');

  // --- The meadow ------------------------------------------------------------------------------
  const W = [81, 14], wv = [96, -7];
  const patch = (x, z, radius, count, seed, palette) => items.push(prop('wildflowers', x, z, { options: { radius, count, seed, tall: 1.6, drape: drape(x, z, 0, radius * 2.2, 7), ...(palette ? { palette } : {}) } }));
  patch(W[0], W[1], 13, 420, 11, [0xf6c234, 0xffffff, 0xe2483d, 0x5f7fe0, 0xf28ab4]);
  patch(W[0] + 19, W[1] + 8, 9, 200, 12);
  patch(W[0] - 4, W[1] - 16, 9, 220, 13, [0xffffff, 0xf6c234, 0xf4a3bd, 0x8f6fe0]);
  // Monarchs and tiger swallowtails: the two a child would really meet in a Boston meadow.
  for (const [species, x, z, seed] of [['monarch', 88, 1, 5], ['swallowtail', 84, 8, 9], ['monarch', 80, -2, 14], ['swallowtail', 90, 9, 21], ['monarch', 76, 6, 33], ['swallowtail', 86, -5, 41], ['monarch', 93, 4, 52]]) items.push(prop('butterfly', x, z, { options: { species, seed, size: 1.7, detail: 'far', pose: 'fly', range: 8, ceiling: 7, floor: 3 } }));
  placard(87.5, -12.5, ...wv, 'Pollinator meadow', 'Left long on purpose', 'This grass is cut once a year, not weekly. Bees, butterflies and beetles need flowers that are allowed to finish blooming — a mown lawn feeds almost nothing.', '#b06a1f');

  // --- The playground --------------------------------------------------------------------------
  const G = [38, 6], gv = [60, 33], gTurn = facing(...G, ...gv);
  items.push(prop('playground', ...G, { rotY: gTurn, options: { drape: drape(...G, gTurn, 38, 9) } }));
  placard(51.5, 32, ...gv, 'The playground', 'Swings are physics', 'A swing is a pendulum. Its rhythm depends on the length of the chain, not on how heavy you are — which is why the long swings feel slower than the short ones.', '#2f6fa8');
  items.push(prop('picnic-set', 68, 48, { rotY: 0.5 }), prop('bench', 30, 28, { rotY: facing(30, 28, ...G) }));
  items.push(prop('drinking-fountain', 47, 38, { rotY: 0.6 }));

  // --- Overhead --------------------------------------------------------------------------------
  // Three feet and a degree and a half at a time: a slow circle about 230 feet across.
  items.push(model('montgolfier-balloon', 78, -168, {
    y: 62, rotY: -1.35, scale: 1.1, homeFromRecord: true, programQuiet: true,
    program: [block('forever', {}, [block('glide', { feet: 3, seconds: 1, ease: 'straight' }), block('rotate', { degrees: 1.5 })])],
  }));
  items.push(prop('bird-flock', -6, -92, { options: { count: 13, radius: 52, height: 48, span: 4.6, seed: 4, kind: 'dove' } }));

  // --- Planting --------------------------------------------------------------------------------
  // Olmsted hid the city behind trees. Near ones are full trees; the ring is the cheap kind.
  for (const [kind, x, z, h, seed] of [
    ['shade-tree', -33, 22, 24, 4], ['shade-tree', 34, 62, 23, 9], ['shade-tree', -14, -108, 26, 14], ['conifer-tree', 20, -106, 27, 19], ['conifer-tree', 13, -112, 23, 24],
    ['conifer-tree', -30, -114, 28, 2], ['shade-tree', -47, -92, 25, 26], ['conifer-tree', -62, -96, 26, 6], ['shade-tree', -112, -50, 25, 33], ['conifer-tree', -104, -34, 24, 10],
    ['shade-tree', 58, -34, 24, 21], ['shade-tree', 44, -24, 22, 15],
  ]) tree(kind, x, z, h, seed);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + 0.1, r = 1 + ((i * 7) % 5) * 0.075;
    const x = 18 + Math.cos(a) * 146 * r, z = -30 + Math.sin(a) * 116 * r;
    if (Math.hypot(x, z) > 192 || (x > 104 && z < -48 && z > -140) || Math.hypot(x, z - 34) < 44 || Math.hypot(x - S[0], z - S[1]) < 17) continue;
    tree(i % 3 === 1 ? 'conifer-tree' : 'shade-tree', +x.toFixed(1), +z.toFixed(1), 24 + ((i * 5) % 5) * 2.4, 100 + i * 13, 'far');
  }
  // Behind the outfield they stand further off.
  for (const [x, z, h, s] of [[168, -84, 28, 3], [160, -108, 30, 8], [142, -124, 27, 13], [120, -132, 30, 4], [172, -58, 29, 11], [98, -128, 28, 6]]) tree(s % 2 ? 'shade-tree' : 'conifer-tree', x, z, h, s, 'far');

  // --- Lights, where it is really dark ---------------------------------------------------------
  items.push(orb(-26, -68, 7.4, ORB_WARM), orb(0, -92, 9.6, ORB_WARM), orb(O[0], O[1], 8.4, ORB_WHITE), orb(+(K[0] + 0.5).toFixed(1), K[1] - 1, 6, ORB_WARM));

  return {
    theme: 'park', spawn: { x: 0, z: 34, yaw: 0 }, items,
    trail: {
      surface: 'gravel', width: 5.5, posts: 'timber', mapSide: -1, ground: '#a9cf74', loop: true,
      features: [
        { x: P[0], z: P[1], r: 15, color: '#6fb7d6' }, { x: W[0], z: W[1], r: 16, color: '#f0d36a' }, { x: G[0], z: G[1], r: 17, color: '#d98a5f' },
        { x: 0, z: -38, r: 14, color: '#dfd3bb' }, { x: 122, z: -78, w: 44, d: 44, turn: 0.4, color: '#cf9a68' },
      ],
      via: [[50, 42], [34, 46], [16, 45]],
      stops: [
        { title: 'Fountain Garden', icon: '⛲', view: [0, -12, 0, -38, 6], pin: F },
        { title: 'Nature Centre', icon: '🏡', view: [...nv, N[0], N[1], 8], via: [[-14, -9]], pin: N },
        { title: 'The Pond', icon: '🦆', view: [...pv, P[0], P[1], 1], via: [[-33, -28], [-44, -43]], pin: P },
        { title: 'The Bandstand', icon: '🎺', view: [...dv, D[0], D[1], 8], via: [[-47.5, -53], [-44, -63], [-37, -68], [-28, -68], [-14, -65]], pin: D },
        { title: 'The Big Maple', icon: '🍁', view: [...mv, M[0], M[1], 10], pin: M },
        { title: 'The Bear Dens', icon: '🐻', view: [...kv, K[0] + 4, K[1], 6], pin: K },
        { title: 'The Playstead', icon: '⚾', view: [...yv, 128, -74, 2], via: [[74, -52], [92, -36], [108, -34]], pin: [122, -78] },
        { title: 'Butterfly Meadow', icon: '🦋', view: [...wv, 82, 8, 2.5], pin: W },
        { title: 'The Playground', icon: '🛝', view: [...gv, G[0], G[1], 4], via: [[112, 6], [111, 26], [94, 40], [74, 38]], pin: G },
      ],
    },
  };
}
