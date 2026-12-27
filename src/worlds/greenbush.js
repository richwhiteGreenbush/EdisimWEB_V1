import {
  prop, model, orb, facing, ctrlStep, moveStep, activity, browserStation, ORB_WARM, ORB_WHITE,
} from './kit.js';

// ---------------------------------------------------------------------------
// Greenbush Science Center
// ---------------------------------------------------------------------------

// The Greenbush Science Center in Girard, Kansas -- the education service centre this whole
// app is built at -- modelled from a photograph of its front elevation, with the exhibit
// hall behind the door built out as a place a student can actually walk into.
//
// THE ARRIVAL IS THE PHOTOGRAPH. The spawn stands in the parking lot 92ft back with the
// whole 146ft frontage in view: the tower's left edge sits 33 degrees off the sightline and
// the far gable 41, both inside the ~51 a 16:9 screen sees, and the tall vault's ridge is
// 18 degrees up against a 35 degree half-fov. The door is 12 degrees left of the sightline, between the map
// and the stage, and nothing may stand in front of it.
//
// THE TRAIL GOES THROUGH THE OPEN DOOR and round the hall once, clockwise from the left wall, out by the
// same door. Each stop is one wall or one corner, so a student is never asked to look at two things in a line.
export default function greenbushLayout() {
  const items = [];
  const SP = { x: 0, z: 92 };
  const face = (x, z) => facing(x, z, SP.x, SP.z);

  // --- the building -------------------------------------------------------
  items.push(prop('science-center', 0, 0, { options: { seed: 7 } }));

  // --- the site -----------------------------------------------------------
  items.push(prop('parking-lot', 10, 56, { options: { seed: 37, width: 172, depth: 66, bays: 16 } }));
  items.push(prop('plaza-paving', 4, 19, { options: { seed: 38, width: 156, depth: 12, tone: 2, bands: 9 } }));

  // The row of clipped boxwood along the tower wall, which is the most recognisable piece of
  // landscaping in the photograph, plus a pair either side of the door.
  for (let i = 0; i < 5; i++) {
    items.push(prop('clipped-shrub', -58 + i * 5.2, 4.2, { options: { seed: 41 + i, radius: 1.75 + (i % 2) * 0.2 } }));
  }
  items.push(prop('clipped-shrub', -32.5, 5.5, { options: { seed: 51, radius: 2.4, hue: 0x2f5030 } }));
  items.push(prop('clipped-shrub', -7.5, 5.5, { options: { seed: 52, radius: 2.4, hue: 0x2f5030 } }));

  items.push(prop('monument-sign', -54, 34, { rotY: face(-54, 34), options: { seed: 43, width: 11, height: 6.4 } }));
  items.push(prop('flag-pole', 46, 34, { options: { seed: 47, height: 30 } }));

  // Planting. Kansas stock and reused builders: the shade tree is the Park's, the cherry and
  // the maple are Seattle's, and the big conifer at the right end of the photograph is a
  // Douglas fir standing in for the spruce that is actually there. Reuse across worlds is
  // the house pattern -- moonCrater serves Mars, dustDevil serves Dinosaur Island.
  items.push(prop('shade-tree', -84, 34, { options: { height: 26, seed: 61 } }));
  items.push(prop('shade-tree', 100, 44, { options: { height: 23, seed: 62 } }));
  items.push(prop('douglas-fir', 102, -4, { options: { seed: 63, height: 38, radius: 9 } }));
  items.push(prop('flowering-cherry', -92, 60, { options: { seed: 64, height: 20, spread: 14 } }));
  items.push(prop('flowering-cherry', 108, 64, { options: { seed: 65, height: 19, spread: 13 } }));
  items.push(prop('japanese-maple', -88, 86, { options: { seed: 66, height: 15, spread: 11 } }));

  items.push(prop('flower-bed', -36, 12.5, { options: { seed: 71, width: 13, depth: 5.5 } }));
  items.push(prop('flower-bed', 40, 12, { options: { seed: 72, width: 15, depth: 5.5 } }));
  items.push(prop('flower-bed', 60, 11, { options: { seed: 73, width: 14, depth: 5.5 } }));
  items.push(prop('rhododendron-bed', -70, 22, { options: { seed: 74, radius: 6.5, bushes: 7 } }));
  items.push(prop('rhododendron-bed', 88, 22, { options: { seed: 75, radius: 6.5, bushes: 7 } }));
  items.push(prop('wildflowers', -100, 30, { options: { seed: 76, radius: 12, count: 130 } }));
  items.push(prop('wildflowers', 116, 30, { options: { seed: 77, radius: 11, count: 120 } }));

  items.push(prop('lamp-post', -40, 42, { options: { height: 17, lit: false } }));
  items.push(prop('lamp-post', 60, 42, { options: { height: 17, lit: false } }));
  items.push(prop('bench', 50, 20.5, { rotY: Math.PI, options: {} }));

  const plinth = (x, z, accent, label, sub, radius = 3.2, y = undefined) =>
    prop('exhibit-plinth', x, z, { y, options: { seed: 300 + Math.round(x + z), radius, accent, label, sub } });

  // The front terrace: four exhibits that belong under the sky, along the brick wall right of the door.
  items.push(plinth(1, 17, '#1aa79c', 'Armillary Sphere', 'How the sky was measured'));
  items.push(prop('armillary-sphere', 1, 17, { y: 2.1, scale: 0.85, options: { seed: 85 } }));
  items.push(prop('chart-table', 7.7, 19.4, { y: 0.1, options: { seed: 82 } }));
  items.push(prop('science-rocket', 14, 16.5, { options: { seed: 86, colour: 0xe8e5dc } }));
  items.push(model('mars-rover', 27, 18, { rotY: -0.5 }));

  // --- inside the hall ----------------------------------------------------
  //
  // The hall runs x -34..36 by z -4..-46 with a 12ft doorway and a 19ft ceiling.

  // Left wall: electricity and swinging steel.
  items.push(plinth(-28.5, -10, '#8a5cf5', 'Plasma Globe', 'Electricity you can see'));
  items.push(prop('plasma-globe', -28.5, -10, { y: 2.1, options: { seed: 11, radius: 2.4, height: 3.8 } }));
  items.push(plinth(-28.5, -17.5, '#3d8bf2', "Newton's Cradle", 'Momentum, conserved'));
  items.push(model('newtons-cradle', -28.5, -17.5, { y: 2.1, rotY: Math.PI / 2 }));
  items.push(model('van-de-graaff', -29.5, -25, { rotY: Math.PI / 2, scale: 1.15 }));

  // Just inside the door on the right: what living things are made of.
  items.push(plinth(-6, -14, '#3fb37f', 'DNA', 'The molecule that carries the instructions'));
  items.push(prop('dna-helix', -6, -14, { y: 2.1, scale: 0.62, options: { seed: 83 } }));
  items.push(model('animal-cell', -5, -21.4, { rotY: -Math.PI / 2 }));

  // THE FIVE ROBOTS, along the back wall facing the door -- the robotics bay. They are the
  // Robot Challenge Field's own model reused at the same 6.4ft, which is deliberate: a
  // student who has met them there meets them again here, and Greenbush teaches robotics.
  // The violet one, at the end, has a clear square of floor beside it: challenge 3 drives it round that.
  ['cyan', 'coral', 'lime', 'amber', 'violet'].forEach((skin, i) => {
    items.push(prop('robot', -26 + i * 7.2, -42, { options: { seed: 500 + i, skin, height: 6.4 } }));
  });

  items.push(prop('robotic-arm', -31.6, -30.4, { rotY: Math.PI / 2, scale: 0.3, options: { seed: 88 } }));

  // Back right corner: chemistry.
  items.push(model('periodic-table', 22, -43.2));
  items.push(prop('lab-bench', 32.2, -38.4, { rotY: -Math.PI / 2, options: { seed: 19, length: 9.6 } }));

  // Right wall: the planets, then the wind.
  items.push(model('solar-system-orrery', 29, -22.5, { scale: 0.95 }));
  items.push(prop('turbine-demo', 30.5, -10.5, { rotY: -Math.PI / 2, options: { seed: 29, height: 13, blade: 4.6 } }));

  // The middle of the room: the pendulum, which is the one thing here that never stops.
  items.push(model('foucault-pendulum', 9, -18, { scale: 0.8 }));

  // Interior lighting. ORB_LIGHT_DISTANCE gives a decay-2 falloff nearly spent at ~12ft, so
  // these hang at 9ft rather than up at the vault -- at ceiling height the floor sits at the
  // very edge of the cone.
  items.push(orb(-20, -20, 10, ORB_WARM));
  items.push(orb(1, -9, 10, ORB_WHITE));
  items.push(orb(24, -14, 10, ORB_WARM));
  items.push(orb(-22, -35, 10, ORB_WHITE));
  items.push(orb(0, -33, 10, ORB_WARM));
  items.push(orb(22, -35, 10, ORB_WHITE));

  // --- words --------------------------------------------------------------
  const FRONT = [-6, 60];
  items.push(prop('welcome-board', -28, 32, {
    rotY: facing(-28, 32, ...FRONT),
    options: {
      eyebrow: '⚛️  GREENBUSH SCIENCE CENTER',
      lead: 'Girard, Kansas — walk in through the front door.',
      lines: ['Fifteen exhibits and five robots, inside and out.', 'Everything here can be programmed.'],
      footnote: 'The doorway under the curved canopy is open — walk straight in',
    },
  }));
  items.push(prop('info-placard', -11.4, 50.6, {
    rotY: facing(-11.4, 50.6, ...FRONT),
    options: {
      eyebrow: 'ABOUT THIS BUILDING',
      title: 'Two thirds of the real thing',
      body: 'The real Science Center has about 220 feet of frontage. This one has 146, because the world is only 390 feet across and you have to be able to stand back far enough to see all of it. Everything else — the twin barrel vaults, the tower, the canopy — is where it really is.',
      accent: '#1f5c4a',
    },
  }));
  items.push(...browserStation(10, 80, { faceX: SP.x, faceZ: SP.z }));

  // --- three coding challenges, all on exhibits ---------------------------
  const ROBOTS = [-12.5, -20];
  const SKY = [16.8, -26];
  const WIND = [14.5, -9.4];
  items.push(activity(23.5, -15.6, {
    number: 1,
    title: 'Turn the wind turbine',
    target: 'the demonstration turbine by the right wall',
    rotY: facing(23.5, -15.6, ...WIND),
    accent: '#3fb37f',
    steps: [ctrlStep('forever'), moveStep('rotate 2 degrees', 1)],
    tip: 'The number is degrees per turn of the loop, not per second. A real turbine turns much slower than you expect — try 0.5, then try 20 and see which one looks right.',
  }));
  items.push(activity(32, -30.2, {
    number: 2,
    title: 'Set the planets going',
    target: 'the brass orrery by the right wall',
    rotY: facing(32, -30.2, ...SKY),
    accent: '#f2a541',
    steps: [
      ctrlStep('forever'),
      moveStep('rotate 0.6 degrees', 1),
      ctrlStep('wait 0.05 seconds', 1),
    ],
    tip: 'Take the wait out and it spins far too fast to read. Put it back and change it instead of the angle — that is the difference between how far it turns and how often.',
  }));
  items.push(activity(-29.8, -39.5, {
    number: 3,
    title: 'Drive a robot out of the bay',
    target: 'the violet robot, at the right end of the row',
    rotY: facing(-29.8, -39.5, ...ROBOTS),
    accent: '#22b3cc',
    steps: [
      ctrlStep('repeat 4 times'),
      moveStep('move forward 6 feet', 1),
      moveStep('rotate 90 degrees', 1),
      moveStep('go back to start'),
    ],
    tip: '360 divided by 4 is 90, so it comes back to the corner it started from — and `go back to start` then puts it exactly where it was parked. Try repeat 3 with rotate 120.',
  }));

  // The poured lot, the plaza in front of the door, and the hall's own slab.
  const floorAt = (x, z) => {
    if (z < -3) return 0.08;
    if (z < 25 && z > 13) return 0.22;
    return z > 22 && z < 90 && x > -76 && x < 96 ? 0.38 : 0;
  };

  return {
    theme: 'greenbush', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'pavers', width: 4.6, posts: 'metal', loop: true, floorAt, ground: '#a9c47f',
      features: [
        { x: 10, z: 56, w: 172, d: 66, color: '#a7a7a3' }, { x: 4, z: 19, w: 156, d: 12, color: '#d9d4c6' },
        { x: 1, z: -25, w: 70, d: 42, color: '#f3ead8' }, { x: -50, z: -12, w: 30, d: 30, color: '#b5583c' },
        { x: 58, z: -12, w: 44, d: 30, color: '#b5583c' }, { x: -20, z: 4, w: 14, d: 16, color: '#3f7f63' },
      ],
      via: [[-5, -8.7], [-12, -9.2], [-18.4, -9.4], [-19.4, -6], [-19.4, 14], [2, 74]],
      stops: [
        { title: 'The Front Terrace', icon: '🚀', view: [...FRONT, -3, 14, 10], side: 1 },
        { title: 'Sparks and Swings', icon: '⚡', view: [-14.5, -17, -29, -17, 6], via: [[-21.8, 24], [-21.8, -6], [-15.5, -12]], post: [-22.4, -9.5] },
        { title: 'Cells and DNA', icon: '🧬', view: [-20.5, -18, -5, -18.4, 6], post: [-11.5, -11.9] },
        { title: 'The Robot Bay', icon: '🤖', view: [...ROBOTS, -12.4, -42, 4], post: [-2.4, -30.8] },
        { title: 'The Elements', icon: '🧪', view: [18, -28, 22.4, -44, 5.5], via: [[-10.5, -25.5], [-7, -26.7], [4, -26.7]], post: [13.4, -39] },
        { title: 'The Planets', icon: '🪐', view: [...SKY, 30, -25, 5], post: [25.9, -33] },
        { title: 'Wind Power', icon: '🌬️', view: [...WIND, 30.5, -10.5, 8], post: [23.5, -7.2] },
        { title: 'The Pendulum', icon: '🕰️', view: [0.5, -9, 9, -18, 8], post: [1.6, -16] },
      ],
    },
  };
}
