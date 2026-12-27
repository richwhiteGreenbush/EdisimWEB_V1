import {
  prop, model, orb, facing, ctrlStep, moveStep, lookStep, activity, browserStation, ORB_WARM,
} from './kit.js';

// ---------------------------------------------------------------------------
// Red Square
// ---------------------------------------------------------------------------

// Moscow in winter. St Basil's at the south end, the Kremlin wall and Lenin's tomb down
// the west side, GUM down the east, the History Museum closing the north.
//
// The square is really 1,090ft long and that will not fit, so the buildings are brought in
// to about 200ft apart. That is the right thing to compress: nobody remembers the square's
// proportions, and everybody remembers the domes.
//
// The trail goes down the Kremlin side to the cathedral and comes back up past the shops.
export default function redSquareLayout() {
  const items = [];
  // The spawn is 220ft back from the cathedral, and that distance is set by its HEIGHT
  // rather than by how much room the square needs. At 155ft tall and 196ft away, the tent
  // roof and the top three domes -- the whole reason to build this world -- sat above the
  // top of the frame on arrival. The camera's 70 degree fov is vertical, so 35 degrees is
  // all there is above the horizon, and 220ft is what brings the finial inside it.
  const SP = { x: 0, z: 120 };
  const card = (x, z, tx, tz, accent, eyebrow, title, body) => prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, accent, body } });

  // --- St Basil's ---------------------------------------------------------
  // `radius` is the plan across the eight chapels, and it was 34 at first, which made the
  // cathedral half as wide as it is tall. The real building is about two thirds as wide as
  // high -- it is a squat, crowded, top-heavy thing, and stretched thin it turns into a
  // generic spire.
  items.push(prop('st-basils', 0, -100, { options: { height: 155, radius: 44, seed: 5 } }));
  items.push(card(-12, 21, 2, 36, '#c8452f', 'Nine churches on one foundation', "St Basil's Cathedral",
    'Eight chapels arranged as an eight-pointed star around a ninth in the middle, each with its own dome — and no two domes are alike. Ivan the Terrible had it built in 1561 to mark a victory. The story that he blinded the architect so it could never be repeated is almost certainly untrue: the same man went on to build something else.'));

  // --- The Kremlin side ---------------------------------------------------
  // The wall runs the length of the west side, with the Spasskaya tower on the square and
  // smaller towers at each end. It is pulled IN to x = -74, so that the tower with the clock and the
  // ruby star is inside the arrival frame: a 16:9 screen only sees about 51 degrees either side.
  items.push(prop('kremlin-wall', -74, -34, { rotY: Math.PI / 2, options: { length: 86, height: 26, depth: 12, seed: 7 } }));
  items.push(prop('kremlin-wall', -74, 66, { rotY: Math.PI / 2, options: { length: 78, height: 26, depth: 12, seed: 9 } }));
  items.push(prop('kremlin-tower', -74, 0, { rotY: Math.PI / 2, options: { height: 130, base: 18, clock: true, star: true, seed: 11 } }));
  items.push(prop('kremlin-tower', -74, 112, { rotY: Math.PI / 2, options: { height: 104, base: 15, clock: false, star: true, seed: 13 } }));
  items.push(prop('kremlin-tower', -74, -84, { rotY: Math.PI / 2, options: { height: 88, base: 13, clock: false, star: false, seed: 17 } }));
  items.push(prop('kremlin-cathedrals', -156, 62, { rotY: Math.PI / 2, options: { height: 112, seed: 21 } }));
  // The tomb stands in front of the wall and not of the tower, so that each can be seen whole.
  items.push(prop('lenin-mausoleum', -53, 60, { rotY: Math.PI / 2, options: { width: 40, height: 24, depth: 26, seed: 13 } }));
  items.push(card(-28, 86, -12, 82, '#a04a40', 'Red and black granite', "Lenin's Mausoleum",
    'A stepped pyramid, deliberately low, so the leaders standing on the roof to watch a parade were level with the crowd rather than above it. The dark bands are labradorite, which is nearly black and flashes blue when the light catches it. Lenin himself had asked to be buried beside his mother.'));
  items.push(card(-23, -9, -10, 4, '#a8503c', 'The clock is 20 feet across', 'The Spasskaya Tower',
    'The gate tower on the square, and the one the chimes come from at New Year. The ruby star on top went up in 1937, replacing a double-headed imperial eagle. It is real glass, lit from inside, and it turns in the wind. The white upper stage was added more than 100 years after the brick underneath it, which is why the two do not match.'));

  // --- The nine domes, set down where they can be looked at ----------------
  const D = { x: 12, z: -10 }, back = [0, 4, 1, 5, 2], front = [6, 3, 7, 8];
  const spot = (deg, dist) => [D.x + Math.cos(deg * Math.PI / 180) * dist, D.z + Math.sin(deg * Math.PI / 180) * dist];
  back.forEach((which, i) => { const [x, z] = spot(-46 + i * 17, 35); items.push(prop('onion-dome', x, z, { rotY: facing(x, z, D.x, D.z), options: { which, height: 11, plinth: 4.4 } })); });
  front.forEach((which, i) => { const [x, z] = spot(-37.5 + i * 17, 26); items.push(prop('onion-dome', x, z, { rotY: facing(x, z, D.x, D.z), options: { which, height: 8.4, plinth: 1.6 }, ...(which === 3 ? { motion: { kind: 'spin', speed: 0.4 } } : {}) })); });
  items.push(card(27.5, 6, 12, -10, '#2e5fa8', 'It was white for a hundred years', 'The domes',
    'The colour is not original. The cathedral stood white with gold domes until the 1680s, and the spirals, chevrons and facets were painted on later. Nobody is certain why. The shape is not borrowed either — the tall tent roof in the middle is Russian, and you will not find it on a Byzantine church.'));

  // --- GUM ----------------------------------------------------------------
  items.push(prop('gum-store', 82, 26, { rotY: -Math.PI / 2, options: { length: 190, height: 46, depth: 34, seed: 17 } }));
  items.push(card(29, 28, 14, 38, '#8c3f2c', 'A shopping arcade under glass', 'GUM',
    'Built in 1893 with an iron and glass roof over three parallel arcades — the same engineering as a railway station, put to shopping. Under the Soviet Union it was the state department store, and for a long stretch it was mostly queues. The fountain in the middle is where Muscovites still arrange to meet.'));
  items.push(prop('xmas-snow-spruce', 44, 52, { options: { height: 26, radius: 8, seed: 7, lights: true, snow: 0.6 } }));

  // --- The whole city, and why the square is called what it is ------------
  items.push(model('moscow-diorama', 38, 80, { rotY: facing(38, 80, 22, 78), scale: 0.85 }));
  items.push(card(29, 66, 22, 78, '#c8452f', 'Krasnaya Ploshchad', 'Why "Red" Square?',
    'Not because of the bricks. The Russian word for red, krasnaya, once also meant beautiful, so this was the Beautiful Square. On the model you can see that the whole city grew outward from here, in rings, with the Kremlin fortress in the middle.'));

  // --- The north end ------------------------------------------------------
  items.push(prop('history-museum', 0, 156, { rotY: Math.PI, options: { length: 120, height: 62, depth: 40, seed: 19 } }));

  // --- The square ---------------------------------------------------------
  items.push(prop('square-paving', -2, 30, { options: { width: 76, depth: 176, snowy: true, seed: 23 } }));
  [[-52, 96, 13, 1.5], [56, 100, 15, 1.4], [-46, -52, 14, 0.4], [52, -62, 13, 2.6], [-50, 26, 12, 1.55], [36, 124, 9, 0.2]].forEach(([x, z, l, r], i) => {
    items.push(prop('snow-drift', x, z, { rotY: r, options: { length: l, height: 2, seed: 700 + i * 7 } }));
  });
  // Blue spruces line the foot of the Kremlin wall, as they really do; birches stand beyond the museum.
  [[-62, 34], [-62, 24], [-62, 87], [-62, -20], [-62, -34], [-62, -48], [-62, -62]].forEach(([x, z], i) => {
    items.push(prop('xmas-snow-spruce', x, z, { options: { height: 15 + (i % 3) * 2, radius: 4.4, seed: 30 + i, detail: 'far', snow: 0.8 } }));
  });
  [[-78, 146], [-90, 160], [78, 150], [92, 164], [96, 142], [-70, 178], [70, 182], [-96, -110], [-78, -136], [84, -96], [102, -122], [64, -150], [-44, -168], [30, -172]].forEach(([x, z], i) => {
    items.push(prop('birch-tree', x, z, { options: { height: 22 + (i % 4) * 2, bare: true, seed: 800 + i * 5 } }));
  });
  // Activity 2 copies one of these, so they are records of their own. Unlit: it is daytime.
  [[-30, 104], [-27, 44], [-29, -24], [46, 118], [40, 64], [30, -40]].forEach(([x, z], i) => {
    items.push(prop('lamp-post', x, z, { options: { height: 15, lit: false, seed: 900 + i } }));
  });
  items.push(prop('xmas-falling-snow', 0, 10, { options: { radius: 120, height: 60, count: 4200, seed: 94 } }));

  items.push(...browserStation(-8, 106, { faceX: SP.x, faceZ: SP.z }));

  // --- Programming challenges ---------------------------------------------
  items.push(
    activity(21, 18.5, {
      number: 1, rotY: facing(21, 18.5, 2, 36), accent: '#c8452f',
      title: 'Raise the cathedral out of the snow',
      target: "Click St Basil's → Program.",
      steps: [
        moveStep('move up by 40 feet'),
        ctrlStep('wait 1 seconds'),
        ctrlStep('repeat 20 times'),
        moveStep('move up by -2 feet', 1),
        ctrlStep('wait 0.1 seconds', 1),
        lookStep('say home'),
      ],
      tip: 'Twenty steps of two feet is forty feet, so it lands exactly back where it started. Change the 20 or the -2 and it will not — that arithmetic is the whole trick, and it is the same one that puts a lift on the right floor.',
    }),
  );
  items.push(
    activity(-32, 50, {
      number: 2, rotY: facing(-32, 50, -12, 82), accent: '#2e5fa8',
      title: 'A parade past the tomb',
      target: 'Click a lamp post on the square → Program.',
      steps: [
        ctrlStep('forever'),
        ctrlStep('duplicate 12 ft away', 1),
        moveStep('glide 20 feet over 2 seconds', 1),
        lookStep('change color to blue', 1),
        ctrlStep('wait 1 seconds', 1),
      ],
      tip: 'Duplicate is the only block whose effect leaves its own object, and the copies do NOT inherit it — otherwise one lamp post would become a thousand in about four seconds. Take the forever out and use repeat 5 times instead to line up exactly five.',
    }),
  );

  // Two lights, both tucked inside something: the cathedral porch and the arch of the great shop.
  items.push(orb(0, -46, 22, ORB_WARM));
  items.push(orb(62, 26, 9, ORB_WARM));

  return {
    theme: 'redsquare', spawn: { ...SP, yaw: Math.atan2(-(0 - SP.x), -(-104 - SP.z)) }, items,
    trail: {
      surface: 'pavers', color: 0xc0604c, posts: 'metal', mapSide: 1, loop: true, floorAt: (x, z) => (Math.abs(x + 2) < 38 && z > -58 && z < 118 ? 0.1 : 0), ground: '#e4edf6',
      features: [
        { x: -2, z: 30, w: 76, d: 176, color: '#b9bcc2' }, { x: 0, z: -100, r: 50, color: '#d2553f' }, { x: -74, z: 14, w: 14, d: 200, color: '#b8553f' },
        { x: 82, z: 26, w: 34, d: 190, color: '#eadfc8' }, { x: 0, z: 156, w: 120, d: 40, color: '#b8553f' }, { x: -53, z: 60, w: 26, d: 40, color: '#7a4a44' },
      ],
      via: [[22, 113], [8, 125]],
      stops: [
        { title: "Lenin's Tomb", icon: '🧱', view: [-12, 82, -50, 60, 10], via: [[0, 100]], pin: [-53, 60] },
        { title: "St Basil's", icon: '⛪', view: [2, 36, 0, -100, 58], pin: [0, -90] },
        { title: 'The Clock Tower', icon: '⭐', view: [-10, 4, -74, 0, 52], pin: [-74, 0] },
        { title: 'Nine Domes', icon: '🧅', view: [D.x, D.z, ...spot(-12, 30), 8] },
        { title: 'The Glass Shops', icon: '🛍️', view: [14, 38, 66, 27, 18], via: [[13, 10], [13, 24]], pin: [82, 26] },
        { title: 'The Beautiful Square', icon: '🗺️', view: [22, 78, 38, 80, 2] },
        { title: 'The History Museum', icon: '🏛️', view: [27, 98, 2, 140, 20], via: [[17, 90]], pin: [0, 156] },
      ],
    },
  };
}
