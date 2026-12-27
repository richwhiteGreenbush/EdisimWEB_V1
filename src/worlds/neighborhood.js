import { prop, model, block, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// The Neighborhood -- a mid-century model town seen down its own Main Street
// ---------------------------------------------------------------------------

// North is -Z. The spawn stands on the grass at the south mouth of Main Street looking straight up
// it: trolley rails converging on the Town Hall cupola 235ft away, the shops mid-block,
// the brick skyline and the rock hill at the back. The trail has no surface of its own: THE SIDEWALKS ARE
// THE TRAIL, so nothing may stand on the walking line (x -16 up Main's west side, z -40 along Maple). The street grid is ONE prop with the
// whole network baked into world coordinates (see NB_STREET in NeighborhoodProps.js),
// so it is placed at the origin, unrotated, and every drive program's corners are
// written against the same lane numbers the grid was drawn with:
//   Main x=+-6 lanes, track x=0; Maple z=-26; Orchard z=-96; Elm x=-74; Oak x=74.
//
// The moving things arrive already moving (the monorail rule): the trolley shuttles
// Main Street forward and BACKWARD (glide takes negative feet, exactly like the
// television trolley), and the green sedan drives around the Oak Street block on lane
// centres with a right-angle turn at each corner.
export default function neighborhoodLayout() {
  const items = [];
  const SP = { x: 0, z: 76 };
  const face = (x, z) => facing(x, z, SP.x, SP.z);
  const WALK = 0.5;   // sidewalk top -- furniture standing on concrete takes y: WALK
  const ROAD = 0.3;   // asphalt top -- cars ride here
  const RAIL = 0.36;  // rail top -- the trolley rides here

  // --- the street, and everything that moves on it ---------------------------
  items.push(prop('nb-street-grid', 0, 0, { options: {} }));
  items.push(prop('nb-trolley', 0, 26, {
    y: RAIL, rotY: Math.PI,
    program: [
      block('forever', {}, [
        block('glide', { feet: 148, seconds: 15 }),
        block('wait', { seconds: 2.5 }),
        block('glide', { feet: -148, seconds: 15 }),
        block('wait', { seconds: 2.5 }),
      ]),
    ],
  }));
  // The green sedan laps the block bounded by Main, Orchard, Oak and Maple, on the
  // correct side of every street: north on Main's east lane, east on Orchard's south
  // lane, south on Oak's west lane, west on Maple's north lane. Corners at (7,-32),
  // (7,-102), (68,-102), (68,-32); legs 70 and 61 feet.
  items.push(prop('nb-car', 7, -32, {
    y: ROAD, rotY: Math.PI,
    options: { seed: 71, style: 'sedan', colour: 0x4b7c4e, roofColour: 0xece6d6 },
    program: [
      block('forever', {}, [
        block('glide', { feet: 70, seconds: 7 }),
        block('rotate', { degrees: -90 }),
        block('glide', { feet: 61, seconds: 6 }),
        block('rotate', { degrees: -90 }),
        block('glide', { feet: 70, seconds: 7 }),
        block('rotate', { degrees: -90 }),
        block('glide', { feet: 61, seconds: 6 }),
        block('rotate', { degrees: -90 }),
      ]),
    ],
  }));
  // Parked cars. None on the moving cars' lanes: the van's delivery run is Main's east
  // lane from z=30 to z=-10, the sedan's lap is listed above, the trolley owns x=0.
  items.push(prop('nb-car', 9, 30, { y: ROAD, rotY: Math.PI, options: { seed: 72, style: 'van', colour: 0xece6d6, roofColour: 0xb03430 } }));
  items.push(prop('nb-car', -38, -105.6, { y: ROAD, rotY: -Math.PI / 2, options: { seed: 73, style: 'coupe', colour: 0xc3c7ca, roofColour: 0x2c2f33 } }));
  items.push(prop('nb-car', 38, -15.7, { y: ROAD, rotY: Math.PI / 2, options: { seed: 74, style: 'sedan', colour: 0x4e8a8c, roofColour: 0xece6d6 } }));
  items.push(prop('nb-car', -44, -15.7, { y: ROAD, rotY: Math.PI / 2, options: { seed: 75, style: 'wagon', colour: 0xc2a06c, roofColour: 0x6d4c36 } }));
  items.push(prop('nb-car', 83.3, -60, { y: ROAD, rotY: Math.PI, options: { seed: 76, style: 'coupe', colour: 0xa23a30, roofColour: 0xf1eddf } }));
  items.push(prop('nb-car', -68, -32, { y: ROAD, rotY: Math.PI, options: { seed: 77, style: 'sedan', colour: 0x305080, roofColour: 0xc3c7ca } }));
  items.push(prop('nb-car', 73, 56, { rotY: -2.1, options: { seed: 78, style: 'pickup', colour: 0xa23a30, whitewall: false } }));

  // --- arrival: the welcome, the screen, the first challenge -------------------
  const VAN = [16.4, 46];
  items.push(prop('welcome-board', -25, 50, {
    rotY: face(-25, 50),
    options: {
      eyebrow: 'A BEAUTIFUL DAY IN THIS NEIGHBORHOOD',
      lines: ['WON’T YOU BE', 'MY NEIGHBOR?'],
      lead: 'The trolley is running, the shops are open, and a green sedan is driving itself around the block. Walk up Main Street and meet everybody.',
      footnote: 'Every car here can be programmed — the challenge boards show you how.',
      accent: '#e0b054',
      face: '#31404e',
    },
  }));
  // At the crossing itself, on the lawn, turned to the stop the trolley is watched from. The guide card's third
  // project is about what it says.
  items.push(prop('standing-sign', 20, 0, {
    rotY: facing(20, 0, -16, 32),
    options: { lines: ['TROLLEY CROSSING'], subtitle: 'look both ways · drive friendly', width: 6.5, face: '#31404e', accent: '#e0b054' },
  }));
  items.push(...browserStation(25, 44, {
    faceX: SP.x, faceZ: SP.z,
    url: 'https://en.wikipedia.org/wiki/Mister_Rogers%27_Neighborhood',
  }));
  items.push(activity(17.6, 24, {
    number: 1,
    rotY: facing(17.6, 24, ...VAN),
    title: 'Speedy delivery!',
    target: 'Click the delivery van parked at the curb, press Program, and send it up the street:',
    steps: [
      moveStep('glide 40 feet over 5 seconds'),
      lookStep('say Speedy delivery!'),
      ctrlStep('wait 2 seconds'),
      moveStep('go back to start'),
    ],
    tip: 'glide follows the way the van is facing. Try a longer glide — 100 feet reaches the shops — and add more say blocks for more deliveries.',
    accent: '#8e2420',
  }));
  // The second challenge is seen from the lawn inside the corner of Elm and Maple, with the blue sedan parked
  // at the curb. Its lap goes round that lawn's own block: north 58 up Elm from (-68, -32), east 62 on Orchard,
  // south 58 down Main, west 62 back along Maple's north lane.
  const LAP = [-50, -48];
  items.push(activity(-61.6, -45.6, {
    number: 2,
    rotY: facing(-61.6, -45.6, ...LAP),
    title: 'Drive around the block',
    target: 'Click the blue sedan at the corner, press Program, and drive it around the block:',
    steps: [
      ctrlStep('repeat 2 times'),
      moveStep('glide 58 feet over 6 seconds', 1),
      moveStep('rotate -90 degrees', 1),
      moveStep('glide 62 feet over 6 seconds', 1),
      moveStep('rotate -90 degrees', 1),
    ],
    tip: 'Minus 90 turns the car to the RIGHT. Four right turns is a full block — two glides and two turns, repeated twice, brings it home. The green sedan runs the same idea; open its program and read it.',
    accent: '#305080',
  }));

  // --- the south blocks: school west, farm east -------------------------------
  items.push(prop('nb-modern-school', -54, 30, { rotY: Math.PI / 2, options: { seed: 21 } }));
  items.push(prop('flag-pole', -36, 14, { options: { height: 22 } }));
  items.push(prop('nb-house', -33, 26, { rotY: Math.PI / 2, options: { seed: 22, storeys: 1, colour: 0x93aa7c, roofColour: 0x585e66, ridgeAxis: 'z', porch: false } }));
  items.push(model('red-barn', 60, 28, { scale: 0.8 }));
  items.push(model('dairy-cow', 42, 46, { rotY: 0.9 }));
  items.push(model('dairy-cow', 80, 48, { rotY: -1.2 }));
  items.push(prop('nb-tractor', 56, 54, { rotY: -0.7, options: { seed: 24 } }));
  items.push(prop('nb-picket-fence', 84, 40, { options: { seed: 25, length: 18 } }));

  // --- the mid blocks: houses at Maple, shops up Main --------------------------
  items.push(prop('nb-house', -32, 2, { rotY: Math.PI, options: { seed: 26, colour: 0xdfa83e, roofColour: 0xa23a2c, ridgeAxis: 'z', shutters: 0xf3f0e6 } }));
  items.push(prop('nb-picket-fence', -32, 10.6, { options: { seed: 27, length: 17 } }));
  items.push(prop('nb-house', 34, 3, { rotY: Math.PI, options: { seed: 28, colour: 0xb23a30, roofColour: 0x70747a, doorCol: 0x3c5a8b } }));
  items.push(prop('nb-picket-fence', 34, 11, { options: { seed: 29, length: 17 } }));
  items.push(prop('nb-house', 34, 26, { rotY: -Math.PI / 2, options: { seed: 30, colour: 0xb9bdc0, roofColour: 0x42444a, ridgeAxis: 'z', doorCol: 0x8e2f28 } }));
  items.push(prop('nb-house', -104, 2, { rotY: Math.PI, options: { seed: 31, storeys: 1, colour: 0x8093c5, roofColour: 0x585e66, shutters: 0xf3f0e6 } }));

  items.push(prop('nb-shop', -31, -52.5, { rotY: Math.PI / 2, options: { seed: 32, width: 16, colour: 0xdfa83e, sign: 'MUSIC SHOP', awning: 0x51795b, doorCol: 0x3e6648 } }));
  items.push(prop('nb-shop', -31, -69.5, { rotY: Math.PI / 2, options: { seed: 33, width: 16, colour: 0xeee2c8, sign: 'BAKERY', awning: 0xc23b3b, awningStripe: 0xf3f0e6, doorCol: 0x8e2f28 } }));
  items.push(prop('nb-shop', 31, -52.5, { rotY: -Math.PI / 2, options: { seed: 34, width: 16, colour: 0x8093c5, sign: 'BOOK SHOP', doorCol: 0x3c5a8b, shutters: 0xf3f0e6 } }));
  items.push(prop('nb-shop', 31, -69.5, { rotY: -Math.PI / 2, options: { seed: 35, width: 16, colour: 0x93aa7c, sign: 'TOY STORE', awning: 0xdfa83e, doorCol: 0x8e2f28 } }));

  // --- the outer villages ------------------------------------------------------
  items.push(prop('nb-chapel', -106, -68, { rotY: Math.PI / 2, options: { seed: 36 } }));
  items.push(prop('nb-house', -104, -51, { options: { seed: 37, storeys: 1, colour: 0xf1eddf, roofColour: 0x4c6851, porch: false } }));
  items.push(prop('nb-colonial', 105, -58, { rotY: -Math.PI / 2, options: { seed: 38 } }));
  items.push(prop('nb-motel', 106, 16, { rotY: -Math.PI / 2, options: { seed: 39 } }));
  items.push(prop('nb-house', 122, -90, { rotY: -Math.PI / 2, options: { seed: 40, colour: 0xc2a06c, roofColour: 0x6d4c36, ridgeAxis: 'z' } }));

  // --- the back skyline --------------------------------------------------------
  items.push(prop('nb-factory', -114, -130, { options: { seed: 41 } }));
  items.push(prop('nb-brick-block', -38, -130, { options: { seed: 42, storeys: 4, width: 34, depth: 26, sign: 'PUBLIC SCHOOL No. 1', lit: 0.4 } }));
  items.push(prop('nb-red-block', 36, -128, { options: { seed: 43 } }));
  items.push(prop('nb-brick-block', 114, -128, { options: { seed: 44, storeys: 2, width: 40, depth: 26, storefronts: true, entrance: false, colour: 0x7d4234, lit: 0.5 } }));
  items.push(prop('nb-tower-hall', 0, -162, { options: { seed: 45 } }));
  items.push(prop('nb-rock-hill', 58, -162, { options: { seed: 46, width: 56, height: 26 } }));

  // --- street furniture --------------------------------------------------------
  for (const [lx, lz] of [[-13.2, -4], [13.2, 12], [-13.2, -66], [13.2, -64], [-13.2, -140], [13.2, -128]]) {
    items.push(prop('lamp-post', lx, lz, { y: WALK, options: { lit: false } }));
  }
  items.push(prop('nb-stop-sign', 13.9, -10, { y: WALK, options: { seed: 47 } }));
  items.push(prop('nb-stop-sign', -13.3, -42, { y: WALK, rotY: Math.PI, options: { seed: 48 } }));
  items.push(prop('nb-stop-sign', 13.9, -80, { y: WALK, options: { seed: 49 } }));
  items.push(prop('nb-stop-sign', -13.3, -112, { y: WALK, rotY: Math.PI, options: { seed: 50 } }));
  items.push(model('fire-hydrant', 13.2, 10, { y: WALK }));
  items.push(model('fire-hydrant', -13.2, -76, { y: WALK }));
  items.push(prop('nb-mailbox', 13.4, 4, { y: WALK, rotY: -Math.PI / 2, options: { seed: 51 } }));
  items.push(prop('bench', -13.3, -70, { y: WALK, rotY: Math.PI / 2 }));
  items.push(prop('bench', 13.8, -46, { y: WALK, rotY: -Math.PI / 2 }));
  items.push(prop('bench', -31, 41, { rotY: Math.PI / 2 }));
  items.push(prop('flower-bed', -23, 40, { options: { seed: 52, width: 8, depth: 4 } }));
  items.push(prop('flower-bed', 27, 42, { options: { seed: 53, width: 7, depth: 4 } }));
  items.push(prop('flower-bed', -46, 12, { options: { seed: 54, width: 9, depth: 4 } }));
  items.push(prop('picnic-set', -40, 52, {}));
  items.push(prop('nb-hedge', -31, -44.2, { options: { seed: 55, length: 12 } }));
  items.push(prop('nb-hedge', 31, -44.2, { options: { seed: 56, length: 12 } }));
  items.push(prop('nb-hedge', -97, -60, { options: { seed: 57, length: 10 } }));

  // --- planting: street trees, autumn corners, backdrop -----------------------
  const tree = (x, z, variant, seed, height = 24) => items.push(prop('nb-tree', x, z, { rotY: (seed % 7) * 0.9, options: { seed, variant, height } }));
  const conifer = (x, z, seed, height = 20) => items.push(prop('nb-conifer', x, z, { options: { seed, height } }));
  // Main Street verges
  tree(-27, 54, 'green', 81, 21);
  tree(-23, 12, 'autumn', 82, 20);
  tree(29, 48, 'green', 83, 20);
  tree(23, 10, 'gold', 84, 20);
  tree(-21.5, -6, 'green', 85, 20);
  tree(21.5, -34.5, 'autumn', 86, 20);
  tree(-21, -80, 'gold', 87, 22);
  tree(21, -84, 'green', 88, 23);
  tree(-20.5, -100, 'green', 89, 21);
  tree(20.5, -104, 'autumn', 90, 22);
  // Maple Street
  tree(-60, -6, 'green', 91, 24);
  tree(-90, 3, 'autumn', 92, 22);
  tree(-124, -46, 'green', 93, 25);
  tree(50, -6, 'green', 94, 23);
  tree(98, -6, 'autumn', 95, 22);
  tree(124, -46, 'gold', 96, 24);
  tree(-124, -10, 'gold', 97, 22);
  tree(124, -12, 'green', 98, 24);
  // Orchard Street and the villages
  tree(-48, -75, 'autumn', 99, 21);
  tree(48, -76, 'green', 100, 22);
  tree(-120, -47, 'green', 101, 24);
  tree(-122, -88, 'gold', 102, 21);
  tree(96, -78, 'autumn', 103, 22);
  tree(120, -70, 'green', 104, 23);
  // Houses and yards
  tree(-46, -4, 'green', 105, 25);
  tree(46, 8, 'autumn', 106, 22);
  tree(-36, 48, 'green', 107, 23);
  tree(76, 26, 'gold', 108, 23);
  tree(96, 36, 'green', 109, 24);
  tree(-70, 20, 'autumn', 110, 23);
  tree(-92, 12, 'green', 111, 25);
  tree(120, -104, 'green', 112, 23);
  // Backdrop bands at the rim
  conifer(-80, -148, 121, 24);
  conifer(-58, -152, 122, 20);
  conifer(-26, -152, 123, 22);
  conifer(26, -150, 124, 21);
  conifer(88, -144, 125, 23);
  conifer(96, -136, 126, 19);
  conifer(-140, -110, 127, 22);
  conifer(140, -60, 128, 21);
  tree(-134, -136, 'green', 113, 26);
  tree(-60, -146, 'autumn', 114, 23);
  tree(132, -110, 'gold', 115, 24);
  tree(140, 16, 'green', 116, 25);
  tree(-140, 30, 'autumn', 117, 24);
  tree(-136, -74, 'green', 118, 25);
  tree(140, -22, 'green', 119, 23);
  tree(70, -110, 'green', 120, 22);

  const onWalk = (x, z) => Math.abs(x) > 11.9 && ((Math.abs(x) < 18 && z < 55 && z > -148) || (Math.abs(x) < 110 && [-41, -11, -111, -81].some((at) => Math.abs(z - at) < 3.1)) || (Math.abs(Math.abs(x) - 74) > 12 && Math.abs(Math.abs(x) - 74) < 18.1 && z < -38 && z > -132));
  const street = (x, z, w, d) => ({ x, z, w, d, color: '#8d9095' });

  return {
    theme: 'neighborhood', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: false, posts: 'metal', loop: true, ground: '#b7d694', floorAt: (x, z) => (onWalk(x, z) ? WALK : 0),
      features: [
        street(0, -46, 24, 202), street(0, -26, 264, 24), street(0, -96, 220, 24), street(-74, -85, 24, 94), street(74, -62, 24, 140),
        { x: 0, z: -47, w: 5, d: 186, color: '#c9a24a' },
        { x: 60, z: 28, w: 24, d: 32, color: '#c0392b' }, { x: 0, z: -162, w: 28, d: 22, color: '#a4452f' },
        { x: -114, z: -130, w: 46, d: 30, color: '#a4452f' }, { x: -38, z: -130, w: 34, d: 28, color: '#a4452f' }, { x: 36, z: -128, w: 32, d: 26, color: '#b8342c' },
        { x: -31, z: -61, w: 20, d: 34, color: '#e3b65a' }, { x: 31, z: -61, w: 20, d: 34, color: '#8f9fd0' },
        { x: -54, z: 30, w: 26, d: 50, color: '#cfc8b8' }, { x: 34, z: 3, w: 18, d: 18, color: '#b23a30' }, { x: -32, z: 2, w: 18, d: 18, color: '#dfa83e' },
      ],
      via: [[-46, -41.3], [-20, -41.3], [-16, -36], [-16, 40], [-12, 50], [0, 55]],
      stops: [
        { title: 'Speedy Delivery', icon: '🚚', view: [...VAN, 11.5, 28, 4], via: [[2, 60], [8, 51]], post: [21, 36] },
        { title: 'The Red Barn', icon: '🐄', view: [36, 68, 58, 44, 9], via: [[24, 58]], side: 1 },
        { title: 'The Trolley', icon: '🚋', view: [-16, 32, -4, 4, 4], via: [[18, 55], [2, 52], [-13, 46]], post: [-20.6, 19.6] },
        { title: 'Main Street Shops', icon: '🧸', view: [-16, -45, 24, -65, 7], via: [[-16, -20]], post: [-13.3, -55.5] },
        { title: 'Town Hall', icon: '🕰️', view: [-16, -116, 0, -156, 16], via: [[-16, -80]], post: [-16.4, -126.5] },
        { title: 'The Trolley Works', icon: '🏭', view: [-92, -80, -117, -118, 12], via: [[-18, -111], [-54, -111], [-59, -96], [-64, -81]], post: [-102, -83] },
        { title: 'Round the Block', icon: '🚙', view: [...LAP, -68, -32, 3], via: [[-64, -80], [-58, -72], [-56, -56]], post: [-51.5, -39.4] },
      ],
    },
  };
}
