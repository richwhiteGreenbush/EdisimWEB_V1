import { prop, model, facing, ctrlStep, moveStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// The Water Cycle
// ---------------------------------------------------------------------------

// The design problem here is that a water cycle is a LOOP, and a loop is the one thing a
// 3D landscape does not naturally show. Stand in a real valley and you see a sea, a cloud
// and a river; you do not see that they are the same water going round. So the big labelled
// arrows are the exhibit, and everything else exists to give the arrows something to connect.
//
// Seen from the arrival the whole valley IS the diagram: water goes up out of the sea on the
// right, travels left as cloud, falls on the mountains, and comes back along the stream to
// the sea. The top arrows point left and the bottom one points right. The trail then walks the
// same loop, on the near side of the stream the whole way, so that it never has to cross it.
const CLOUD_BASE = 50; // every cloud forms where the rising air gets cold enough, which is one height

export default function waterCycleLayout() {
  const items = [];
  const cloud = (x, z, options) => items.push(prop('cumulus-cloud', x, z, { y: CLOUD_BASE - options.height * 0.1, absoluteY: true, rotY: Math.PI / 2, options }));
  // `by` is where the student reads it from.
  const placard = (x, z, by, eyebrow, title, accent, body) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, by[0], by[1]), options: { eyebrow, title, accent, body } }));
  const arrow = (x, z, y, rotY, options) => items.push(prop('cycle-arrow', x, z, { y, rotY, options }));

  const SEA_VIEW = [33, 66], CLOUD_VIEW = [16, 42], RAIN_VIEW = [-16, 40], HILL_VIEW = [-50, 34], UNDER_VIEW = [-74, 52], TREE_VIEW = [-52, 82], WHOLE_VIEW = [12, 121];

  // --- 1. The sea, and evaporation ----------------------------------------
  items.push(prop('water-body', 80, 18, { options: { width: 84, depth: 70, seed: 23, round: true } }));
  items.push(prop('vapour-column', 62, 30, { y: 0.5, options: { height: 22, radius: 4, seed: 17 } }));
  items.push(prop('vapour-column', 76, 8, { y: 0.5, options: { height: 26, radius: 4.6, seed: 19 } }));
  items.push(prop('vapour-column', 86, 32, { y: 0.5, options: { height: 20, radius: 3.8, seed: 21 } }));
  arrow(56, 4, 0, Math.PI, { span: 26, rise: 16, label: 'EVAPORATION', sub: 'the sun lifts water as invisible vapour', color: 0x3d8bf2 });
  placard(36.5, 47.5, SEA_VIEW, 'Stage 1', 'Evaporation', '#3d8bf2',
    'The sun heats the surface and water leaves it as a gas. You cannot see water vapour — the wisps here stand in for something genuinely invisible. About 90% of the water in the air came off the oceans this way; the rest came out of plants.');

  // --- 2. Condensation: the clouds ----------------------------------------
  cloud(24, -58, { size: 48, height: 22, seed: 7 });
  cloud(78, -84, { size: 40, height: 18, seed: 13 });
  cloud(-108, -92, { size: 42, height: 18, seed: 11 });
  arrow(16, -26, 20, Math.PI, { span: 24, rise: 14, label: 'CONDENSATION', sub: 'vapour cools and turns back into droplets', color: 0x7a5fd0 });
  placard(9.5, 26.5, CLOUD_VIEW, 'Stage 2', 'Condensation', '#7a5fd0',
    'Air cools as it rises. Cold air holds less vapour, so at a certain height the water turns back into liquid droplets around specks of dust — and that is a cloud. Look at the bottoms: they are all flat, and all at the same height. That height is where the air got cold enough.');
  items.push(
    activity(25, 21, {
      number: 1,
      rotY: facing(25, 21, ...CLOUD_VIEW),
      accent: '#3d8bf2',
      title: 'Send a cloud across the sky',
      target: 'Click the big white cloud → Program.',
      steps: [ctrlStep('forever'), moveStep('glide 90 feet over 20 seconds', 1), moveStep('go back to start', 1)],
      tip: 'Weather really does travel — in most of the world, west to east. Add a second cloud running at a different speed and you have the thing that makes forecasting hard: they do not all move together.',
    }),
  );

  // --- 3. Precipitation ---------------------------------------------------
  // The rain hangs under the dark cloud, which is the one that is raining. A cloud only rains
  // when its droplets have collided into drops too heavy to stay up, and making exactly one
  // cloud dark and exactly that one rain is how the world says so.
  cloud(-64, -34, { size: 46, height: 20, seed: 27, dark: true });
  items.push(prop('water-rain-curtain', -64, -34, { y: 6, absoluteY: true, options: { radius: 16, height: 62, count: 540, seed: 13 } }));
  arrow(-42, -14, 8, Math.PI, { span: 24, rise: 13, label: 'PRECIPITATION', sub: 'drops get too heavy to stay up', color: 0x2f9e8f });
  placard(-18.5, 24, RAIN_VIEW, 'Stage 3', 'Precipitation', '#2f9e8f',
    'A cloud droplet is far too small to fall — it would take days to reach the ground and would evaporate first. Rain happens when about a million of them collide and merge into one drop. Higher up and colder, the same process makes snow and hail.');
  items.push(
    activity(-37, 33, {
      number: 2,
      rotY: facing(-37, 33, ...RAIN_VIEW),
      accent: '#2f9e8f',
      title: 'Make the rain fall',
      target: 'Click the grey rain under the dark cloud → Program.',
      steps: [
        ctrlStep('forever'),
        ctrlStep('repeat 20 times', 1),
        moveStep('move up by -1 feet', 2),
        ctrlStep('wait 0.05 seconds', 2),
        moveStep('go back to start', 1),
      ],
      tip: 'Fall a bit at a time, then jump back to the top — which is exactly how a cartoon makes endless rain out of one drawing. "go back to start" is what resets it, and it remembers where the rain was when you pressed play. Change -1 to -3 and it becomes a downpour.',
    }),
  );

  // --- 4. Collection: the mountains, the snowpack and the stream -----------
  items.push(prop('mountain-peak', -22, -82, { options: { height: 78, radius: 54, seed: 29, snowline: 0.52 } }));
  items.push(prop('mountain-peak', -98, -66, { options: { height: 40, radius: 34, seed: 33, snowline: 0.62 } }));
  items.push(prop('mountain-peak', 52, -122, { options: { height: 46, radius: 44, seed: 37, snowline: 0.58 } }));
  items.push(prop('mountain-peak', 122, -92, { options: { height: 34, radius: 36, seed: 41, snowline: 0.7 } }));
  // Down off the big mountain and into the west side of the sea.
  items.push(prop('stream-course', 3, -6, { rotY: 0.86, options: { length: 84, drop: 8, width: 6, seed: 31, bends: 3 } }));
  arrow(-4, 13, 0, -0.71, { span: 26, rise: 11, label: 'COLLECTION', sub: 'rivers carry it back to the sea', color: 0x2f6ea8 });
  items.push(model('glacier-block', -39, 11, { rotY: facing(-39, 11, ...HILL_VIEW) }));
  placard(-56, 19, HILL_VIEW, 'Stage 4', 'Collection and runoff', '#8a93a8',
    'Snow on a mountain is water in storage — sometimes for months, sometimes for thousands of years. When it melts it runs downhill, gathers into streams and rivers, and heads back to the sea. Look at where the snow stops: that line is where it is cold enough for snow to survive the summer.');

  // --- 5. What happens underground ----------------------------------------
  // The stage every poster leaves out, and the one that explains wells and springs.
  items.push(prop('groundwater-cutaway', -116, 48.5, { rotY: facing(-116, 48.5, ...UNDER_VIEW), options: { width: 24, height: 10, depth: 8, seed: 37 } }));
  items.push(model('limestone-cave', -106.4, 72, { rotY: facing(-106.4, 72, ...UNDER_VIEW) }));
  placard(-91.3, 57, UNDER_VIEW, 'Where the rest of it goes', 'Groundwater', '#a08a63',
    'Not all rain runs off. Much of it soaks down through soil and porous rock until it reaches a layer water cannot pass, and collects there. That is the water table, and it is where a well gets its water. It moves — but slowly: a few feet a day, not a few feet a second.');

  // --- 6. Transpiration ----------------------------------------------------
  // Trees breathing water out of their leaves.
  [[-94, 106], [-82, 120], [-106, 94], [-98, 126], [-114, 112], [-68, 130], [-84, 138]].forEach(([x, z], i) => {
    items.push(prop('shade-tree', x, z, { options: { height: 22 + (i % 3) * 4, seed: 60 + i * 5 } }));
  });
  items.push(prop('vapour-column', -92, 106, { y: 19, absoluteY: true, options: { height: 14, radius: 3, seed: 43, tint: 0xdaf0e2 } }));
  items.push(prop('vapour-column', -81, 119, { y: 21, absoluteY: true, options: { height: 12, radius: 2.6, seed: 45, tint: 0xdaf0e2 } }));
  arrow(-75.6, 103.7, 0, facing(-75.6, 103.7, ...TREE_VIEW), { span: 20, rise: 12, label: 'TRANSPIRATION', sub: 'plants breathe water out too', color: 0x4e9c3f });
  placard(-57, 97.2, TREE_VIEW, 'Stage 5', 'Transpiration', '#4e9c3f',
    'Plants pull water up from their roots and let it out through tiny pores in their leaves. One large oak moves about 40,000 gallons a year — a whole forest can put more water into the air than a lake of the same size.');

  // --- 7. All of it at once -------------------------------------------------
  items.push(model('water-cycle-diorama', 35.6, 144, { rotY: facing(35.6, 144, ...WHOLE_VIEW) }));
  items.push(model('hydroelectric-dam', 46, 129.6, { rotY: facing(46, 129.6, ...WHOLE_VIEW) }));
  placard(28.8, 118, WHOLE_VIEW, 'One loop', 'The same water, round again', '#2f6ea8',
    'Follow the five arrows all the way round and you finish where you started. That is what makes it a cycle: nothing is used up, and the same water goes round again. This model shows the whole loop at once. The dam beside it borrows the river on its way down, to make electricity.');

  items.push(...browserStation(13, 97, { faceX: 0, faceZ: 100 }));

  // --- Filling out the valley ---------------------------------------------
  // Conifers round the mountains' feet, where the snowline and the treeline both matter.
  [[24, -44], [34, -56], [14, -54], [30, -72], [46, -66], [-68, -78], [-78, -88], [-84, -28], [-94, -20], [-110, -30], [-122, -22], [90, -56], [104, -60], [76, -58]].forEach(([x, z], i) => {
    items.push(prop('conifer-tree', x, z, { options: { height: 20 + (i % 3) * 5, seed: 300 + i * 7 } }));
  });
  // Wildflowers on the wet meadow beside the stream: where the water is is where the flowers
  // are, which is the cycle's point made without a placard.
  items.push(prop('wildflowers', -2, 34, { options: { radius: 9, count: 130, seed: 401 } }));
  items.push(prop('wildflowers', 44, 74, { options: { radius: 7, count: 90, seed: 403 } }));
  items.push(prop('wildflowers', -34, 66, { options: { radius: 10, count: 130, seed: 407 } }));
  items.push(prop('moon-rocks', -20, -10, { options: { count: 8, spread: 12, colors: [0x6e6a5e, 0x8a8274, 0x5c5a52], seed: 501 } }));
  items.push(prop('moon-rocks', 24, 10, { options: { count: 7, spread: 9, colors: [0x7a7566, 0x66625a, 0x918a7c], seed: 503 } }));

  return {
    theme: 'watercycle', spawn: { x: 0, z: 100, yaw: 0 }, items,
    trail: {
      surface: 'gravel', posts: 'timber', ground: '#7fae5c', loop: true,
      features: [
        { x: 80, z: 18, r: 40, color: '#4d9bd6' }, { x: -22, z: -82, r: 50, color: '#a9a294' }, { x: -22, z: -82, r: 20, color: '#ffffff' },
        { x: -98, z: -66, r: 32, color: '#a9a294' }, { x: 52, z: -122, r: 40, color: '#a9a294' }, { x: 3, z: -6, w: 8, d: 84, turn: 0.86, color: '#4d9bd6' }, { x: -86, z: 110, r: 24, color: '#4f8a3a' },
      ],
      stops: [
        { title: 'Evaporation', icon: '☀️', view: [...SEA_VIEW, 66, 22, 7], pin: [58, 44], via: [[1, 80], [12, 69]] },
        { title: 'Condensation', icon: '☁️', view: [...CLOUD_VIEW, 20, -58, 30], pin: [20, 0] },
        { title: 'Precipitation', icon: '🌧️', view: [...RAIN_VIEW, -58, -34, 24], pin: [-50, -20] },
        { title: 'Collection', icon: '🏔️', view: [...HILL_VIEW, -24, -50, 18], pin: [-30, -30], via: [[-30, 48], [-45, 45]] },
        { title: 'Groundwater', icon: '💧', view: [...UNDER_VIEW, -106, 54, 5], pin: [-104, 54] },
        { title: 'Transpiration', icon: '🌳', view: [...TREE_VIEW, -80, 106, 9], pin: [-84, 104], via: [[-66, 70]] },
        { title: 'The Whole Cycle', icon: '🔄', view: [...WHOLE_VIEW, 34, 136, 5], pin: [32, 134], via: [[-26, 98], [-12, 116]] },
      ],
    },
  };
}
