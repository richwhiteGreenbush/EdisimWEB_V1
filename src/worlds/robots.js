import { prop, model, block, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// "Robot Challenge World" -- five robots, five programs, in an arena built for them.
//
// A giant robot waves from the stage in the middle. The path runs once round it, and every stop looks
// OUTWARD at its own place under the stands: the five challenge bays in order, each harder than the last,
// then the workshop, the gears and the Hall of Fame.

const C = { x: 0, z: 10 };
const PATH = 56; // feet from the stage's middle to the path
const PAD = 81; //  ... to the middle of a bay's pad
const RADIUS = 124;
const FLOOR = 0.11; // the arena floor's paint is this high at most

export default function robotLayout() {
  const items = [];

  // Every place here is a bearing round the stage: 0 is toward the way in, 90 is to the west.
  const at = (bearing, r) => {
    const a = (bearing * Math.PI) / 180;
    return [C.x - Math.sin(a) * r, C.z + Math.cos(a) * r];
  };
  // A place as it is seen from a stop: feet to the right of straight ahead, and feet ahead.
  const from = (stop, right, ahead) => {
    const [x, z] = at(stop, PATH + ahead), a = (stop * Math.PI) / 180;
    return [x - Math.cos(a) * right, z - Math.sin(a) * right];
  };
  const toStop = (stop) => ([x, z]) => facing(x, z, ...at(stop, PATH));
  const put = (name, stop, right, ahead, extra = {}) => {
    const p = from(stop, right, ahead);
    const { turn = 0, square, ...rest } = extra;
    // `square` faces straight back down the line of view, for anything built to stand in a row.
    const rotY = (square ? toStop(stop)(from(stop, 0, 60)) : toStop(stop)(p)) + turn;
    items.push(prop(name, ...p, { rotY, ...rest }));
  };
  const placard = (stop, options, right = -11, ahead = 13.5) => put('info-placard', stop, right, ahead, { options: { width: 2.8, ...options } });

  // The five machines, their pads and their challenges. ONE TABLE, because the robot's colour, the accent on
  // its pad, its gate, its board and the name on its plate all have to agree.
  const BAYS = [
    {
      skin: 'cyan', name: 'Blip', stop: 'Blip’s Lane', icon: '➡️', bearing: 45, accent: '#22b3cc', mark: 'line', start: [0, -4.5],
      title: 'Send Blip down the lane and back',
      target: 'the blue robot on pad 1',
      steps: [
        moveStep('move forward 9 feet'),
        ctrlStep('wait 1 seconds'),
        moveStep('go back to start'),
      ],
      tip: 'No loop at all — these three run once, top to bottom, and then stop. `go back to start` always means the exact spot the robot was standing in when you pressed play, however far it has wandered since.',
    },
    {
      skin: 'coral', name: 'Spark', stop: 'Spark’s Spin', icon: '🌀', bearing: 84, accent: '#e0453c', mark: 'spin', start: [0, 0],
      title: 'Spin Spark on the spot',
      target: 'the red robot on pad 2',
      steps: [
        ctrlStep('forever'),
        moveStep('rotate 4 degrees', 1),
      ],
      tip: 'The number is degrees per turn of the loop, not per second. Try 1, then try 20, then try -4 — and count the four painted ticks to see how far a quarter turn really is.',
    },
    {
      skin: 'lime', name: 'Turbo', stop: 'Turbo’s Square', icon: '🟩', bearing: 123, accent: '#74c043', mark: 'square', start: [-4, -4],
      title: 'Drive Turbo round the painted square',
      target: 'the green robot on pad 3',
      steps: [
        ctrlStep('forever'),
        ctrlStep('repeat 4 times', 1),
        moveStep('move forward 8 feet', 2),
        moveStep('rotate 90 degrees', 2),
      ],
      tip: '360 divided by 4 is 90, which is the whole reason Turbo lands back on the corner it started from. Try repeat 3 with rotate 120, or repeat 6 with rotate 60 — the paint on the pad is there to check yourself against.',
    },
    {
      skin: 'amber', name: 'Hopper', stop: 'Hopper’s Course', icon: '🐇', bearing: 162, accent: '#f2971f', mark: 'course', start: [-4.4, -4.4],
      title: 'Patrol the course, and hop at every corner',
      target: 'the orange robot on pad 4',
      steps: [
        ctrlStep('forever'),
        moveStep('move forward 8.8 feet', 1),
        moveStep('move up by 3 feet', 1),
        ctrlStep('wait 0.4 seconds', 1),
        moveStep('move up by -3 feet', 1),
        moveStep('rotate 90 degrees', 1),
      ],
      tip: '`move up by` is the ONE movement block that ignores which way a robot is facing — up is up whichever way it is pointing. Make the two numbers different and Hopper climbs away into the sky, which is worth doing once.',
    },
    {
      skin: 'violet', name: 'Echo', stop: 'Echo’s Signal', icon: '📣', bearing: 201, accent: '#8352d9', mark: 'signal', start: [0, 0],
      title: 'Make Echo wait for a signal from Hopper',
      target: 'the purple robot on pad 5',
      steps: [
        ctrlStep('on Echo:  when an object says  go'),
        ctrlStep('repeat 4 times', 1),
        moveStep('move forward 7 feet', 2),
        moveStep('rotate 90 degrees', 2),
        lookStep('on Hopper:  say  go'),
      ],
      tip: 'The hardest one, and the only one that needs TWO robots. `when an object says` is a hat — it does NOT run when you press play, it runs when any object anywhere in the world says that exact word. Build Echo first, then give Hopper a `say go` block and press play on Hopper.',
    },
  ];

  // --- The arena --------------------------------------------------------------
  const WORKSHOP = 244, GEARS = 283, FAME = 319;
  const zone = (bearing, r, color) => { const [x, z] = at(bearing, PAD); return { x: x - C.x, z: z - C.z, r, color }; };
  items.push(prop('arena-floor', C.x, C.z, {
    options: {
      radius: RADIUS,
      zones: [
        ...BAYS.map((b) => zone(b.bearing, 14.5, b.accent)),
        zone(WORKSHOP, 0, '#f59f22'),
        zone(GEARS, 0, '#4d9bff'),
        zone(FAME, 0, '#ffcf3a'),
      ],
    },
  }));
  items.push(prop('arena-stands', C.x, C.z, { options: { radius: RADIUS + 3 } }));
  items.push(prop('arena-rig', C.x, C.z, { options: { radius: RADIUS - 8 } }));
  items.push(prop('control-tower', ...at(222, 116), { rotY: facing(...at(222, 116), C.x, C.z) }));

  // The hero, on its stage, and the drone show that flies over it.
  items.push(prop('robot-stage', C.x, C.z, { options: { radius: 19 } }));
  items.push(prop('champion-robot', C.x, C.z, { y: 3.42, objectName: 'champion', options: { height: 40 } }));
  items.push(prop('drone-show', C.x, C.z - 70, { options: { size: 17, height: 91 } }));

  // The way in, behind the visitor.
  items.push(prop('fame-arch', 0, 127, { rotY: Math.PI, y: FLOOR, options: { span: 40, height: 18, text: 'ROBOT CHALLENGE WORLD' } }));

  // --- 1 to 5: the challenge bays ------------------------------------------------
  BAYS.forEach((bay, i) => {
    const [x, z] = at(bay.bearing, PAD);
    const rotY = facing(x, z, ...at(bay.bearing, PATH));
    // The pad takes the robot's own yaw, so the lane, the square and the course are painted in the frame the
    // robot actually drives in.
    items.push(prop('robot-pad', x, z, {
      rotY,
      y: FLOOR,
      options: { seed: 300 + i, size: 17, accent: bay.accent, mark: bay.mark, number: i + 1, name: bay.name, start: bay.start },
    }));
    // The robot stands where its own program starts, which for the closed paths is a CORNER of the painted
    // path rather than the middle of the pad. `rotY` turns that pad-local offset into world feet.
    const [lx, lz] = bay.start;
    const rx = x + lx * Math.cos(rotY) + lz * Math.sin(rotY);
    const rz = z - lx * Math.sin(rotY) + lz * Math.cos(rotY);
    // 0.19 is the pad's finished surface.
    items.push(prop('robot', rx, rz, { y: FLOOR + 0.19, rotY, options: { seed: 400 + i, skin: bay.skin, height: 6.4 } }));
    put('bay-gate', bay.bearing, 0, PAD - PATH + 12.5, { square: true, options: { number: i + 1, name: bay.name, mark: bay.mark, accent: bay.accent } });
    put('charge-dock', bay.bearing, 14.5, 27, { options: { accent: bay.accent } });
    const board = from(bay.bearing, -11.6, 14);
    items.push(activity(...board, {
      number: i + 1,
      title: bay.title,
      target: bay.target,
      steps: bay.steps,
      tip: bay.tip,
      accent: bay.accent,
      rotY: toStop(bay.bearing)(board),
    }));
  });
  // Something different beside each pad.
  put('parts-crate', 45, -14.5, 34, { turn: 0.4, options: { seed: 21, size: 3.6 } });
  put('parts-crate', 84, -14.5, 30, { turn: -0.3, options: { seed: 22, size: 3.2 } });
  for (const [r, a] of [[-10.4, 34.5], [-13, 30], [-14.6, 25]]) put('cone-marker', 123, r, a, { options: { seed: 51, height: 2.4 } });
  put('parts-crate', 162, -14, 30, { turn: 0.7, options: { seed: 23, size: 3.4 } });
  put('beacon-post', 201, -13.5, 30, { options: { seed: 43, height: 9, colour: 0x8352d9 } });
  put('info-placard', 45, -15.5, 5, {
    options: {
      width: 2.6,
      eyebrow: 'SCALE',
      title: 'Twelve times life size',
      body: 'A real classroom coding robot of this shape stands about 6 inches tall and weighs under a pound. These five are 6ft 5in — built big so you can walk round one and see what it is made of.',
      accent: '#3d8bf2',
    },
  });

  // --- 6 The workshop -------------------------------------------------------------
  put('robot-workshop', WORKSHOP, 0, 40, { square: true });
  put('robot-workcell', WORKSHOP, -8, 25, { square: true });
  put('tool-bench', WORKSHOP, 9, 30, { square: true, options: { seed: 61, length: 8, depth: 3.2 } });
  put('tool-bench', WORKSHOP, 20, 32, { square: true, options: { seed: 62, length: 8, depth: 3.2 } });
  put('parts-crate', WORKSHOP, 25.5, 27, { turn: 0.3, options: { seed: 24, size: 3.6 } });
  placard(WORKSHOP, {
    eyebrow: 'ROBOT ARM',
    title: 'The same steps, for ever',
    body: 'Reach down, close the grip, lift, turn, open the grip, go back. A factory robot arm runs a program in a loop, just like the five robots on the pads. Watch it twice, then say its steps out loud in order.',
    accent: '#f59f22',
  }, -11, 14);

  // --- 7 Gears that mesh -------------------------------------------------------------
  put('gear-wall', GEARS, -1, 24, { square: true, y: FLOOR });
  // Ships turning on an ordinary program, so a student can open it, read it and change the number.
  // `forever` takes a frame of its own, so 0.9 degrees here is 0.45 a frame.
  put('ball-run', GEARS, -18, 26, {
    options: { seed: 71, height: 11, turns: 2.2, radius: 3.0 },
    program: [block('forever', {}, [block('rotate', { degrees: -0.9 })])],
  });
  placard(GEARS, {
    eyebrow: 'GEARS',
    title: 'Count the teeth',
    body: 'Two gears that mesh always turn opposite ways. The teeth set the speed: the red gear has 12 teeth and the green one has 36, so red goes round three times while green goes round once. The spiral on the left is turned by a program. Click it and read it.',
    accent: '#4d9bff',
  });

  // --- 8 The Hall of Fame -----------------------------------------------------------
  put('fame-arch', FAME, 0, 36, { square: true, y: FLOOR });
  const fame = [
    // id, name on the plinth, feet right, feet ahead, plinth height and radius, the model's scale
    ['classroom-robot', 'Classroom Robot', -17, 31, 2.6, 3.7, 0.95, '#22b3cc'],
    ['helper-robot', 'Helper Robot', -9.4, 27, 2.2, 2.7, 1.55, '#74c043'],
    ['mars-rover', 'Mars Rover', -0.8, 33, 1.7, 6.0, 1.05, '#e8503f'],
    ['sweeper-robot', 'Street Sweeper', 7.8, 26.5, 1.8, 3.6, 1, '#f59f22'],
    ['delivery-drone', 'Delivery Drone', 13.6, 35, 3.6, 2.6, 1.3, '#8352d9'],
  ];
  for (const [id, name, right, ahead, height, radius, scale, accent] of fame) {
    put('fame-plinth', FAME, right, ahead, { y: FLOOR, options: { name, height, radius, accent } });
    const p = from(FAME, right, ahead);
    items.push(model(id, ...p, { scale, square: true, y: FLOOR + height + 0.05 + (id === 'delivery-drone' ? -6.6 : 0), rotY: toStop(FAME)(p) + (id === 'mars-rover' ? 0.6 : 0) }));
  }
  placard(FAME, {
    eyebrow: 'HALL OF FAME',
    title: 'Robots with real jobs',
    body: 'NASA’s Perseverance rover landed on Mars in February 2021. Small robots already carry parcels on some city streets, drones deliver medicine in some places, and robot vacuums clean many homes. The word “robot” comes from a 1920 Czech play by Karel Čapek.',
    accent: '#d99a1c',
  }, -11.5, 14);

  items.push(...browserStation(12, 98, { faceX: 0, faceZ: 102 }));

  const stop = (title, icon, color, bearing, ahead, lookY, extra = {}) => ({ title, icon, color, view: [...at(bearing, PATH), ...at(bearing, PATH + ahead), lookY], ...extra });
  return {
    theme: 'robots',
    spawn: { x: 0, z: 102, yaw: 0 },
    home: [0, 127], // under the arch they came in by
    items,
    trail: {
      title: 'Robot Challenge World',
      surface: 'glow',
      color: 0x33496b,
      trim: 0xffcf3a,
      posts: 'white',
      floorAt: () => 0.12,
      ground: '#c3ccd6',
      features: [
        { x: C.x, z: C.z, r: 19, color: '#e8503f' },
        ...BAYS.map((b) => { const [x, z] = at(b.bearing, PAD); return { x, z, r: 9, color: b.accent }; }),
      ],
      loop: true,
      via: [[27, 76], [24, 94], [14, 108], [5, 107]],
      stops: [
        ...BAYS.map((b, i) => stop(b.stop, b.icon, b.accent, b.bearing, PAD - PATH, 5, i ? {} : { via: [[0, 82], [-11, 67]] })),
        stop('Robot Workshop', '🔧', '#f59f22', WORKSHOP, 28, 7),
        stop('Gears That Mesh', '⚙️', '#4d9bff', GEARS, 27, 8),
        stop('Robot Hall of Fame', '🏆', '#d99a1c', FAME, 32, 7.5),
      ],
    },
  };
}
