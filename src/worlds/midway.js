import {
  MOON_G, MARS_G, DROP, CANNON, TARGET_RANGE, TRACK, CARTS, COASTER, BUMPER, PENDULUM, SWING, dropFormula,
  cannonFormula, trackFormula, coasterFormula, bumperFormula, pendulumFormula, swingFormula,
  coasterSlopeLength,
} from '../props/MidwayModel.js';
import {
  dropProgram, cannonProgram, barrelProgram, trackProgram, coasterProgram, energyBarProgram,
  bumperControlProgram, bumperCarA, bumperCarB, pendulumProgram, swingHubProgram, swingChairProgram,
  wheelProgram, BOARD_STEPS as MIDWAY_BOARDS,
} from '../props/MidwayPrograms.js';
import { MW, CANNON_PIVOT_Y, PENDULUM_PIVOT_Y, WHEEL_HUB_Y, ENERGY_FULL } from '../props/MidwayProps.js';
import {
  prop, model, facing, ctrlStep, moveStep, lookStep, mathStep, activity, browserStation,
} from './kit.js';

export default function midwayLayout() {
  const items = [];
  const SP = { x: 0, z: 165 };
  // Where each ride is watched from: on the avenue, side on, so the whole of a fall, an arc or a swing is
  // one view. Boards stand past the ends of a ride and face its spot.
  const VIEWS = {
    drop: [-4, 124, -36, 92, 13],
    cannon: [-10, 82, 38, 81],
    track: [10, 38, -38, 37],
    coaster: [-8, 1, 42, 1, 8],
    bumper: [12, -30, -48, -30],
    swing: [-9, -79, 42, -80, 8],
    wheel: [0, -100, 0, -160, 38],
  };
  // Everything that moves goes back to where it was placed when its program restarts.
  const exhibit = (name, x, z, opts) => items.push(prop(name, x, z, { homeFromRecord: true, ...opts }));

  const placard = (x, z, tx, tz, eyebrow, title, body, accent) => {
    items.push(prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, body, accent, width: 3.4, height: 4.2 } }));
  };
  const blocks = (x, z, tx, tz, number, title, steps, caption, accent) => {
    items.push(prop('block-board', x, z, { rotY: facing(x, z, tx, tz), options: { number, title, steps, caption, accent } }));
  };

  items.push(prop('mw-midway-path', 0, 0));

  // --- arrival ---------------------------------------------------------------
  items.push(prop('welcome-board', -25, 131, {
    rotY: facing(-25, 131, ...VIEWS.drop),
    options: {
      eyebrow: "NEWTON'S MIDWAY",
      lead: 'Every ride here is a physics model, running in blocks.',
      lines: ['Click a ride. Press Program. Change a number.', 'Predict first, then press Save and measure.'],
      footnote: 'In this lab, 1 foot of the world is 1 metre. There is no air resistance.',
    },
  }));
  items.push(...browserStation(16, 146, {
    faceX: SP.x, faceZ: SP.z, url: 'https://edusim3dweb.com/worlds/world.php?slug=newton-s-midway#lesson-card',
  }));

  // --- 1. FREE FALL ----------------------------------------------------------
  const drop = dropFormula();
  items.push(prop('mw-drop-tower', -36, 92, { rotY: facing(-36, 92, -6, 120) }));
  {
    // The car rides the rails on the tower's front.
    const yaw = facing(-36, 92, -6, 120);
    exhibit('mw-drop-car', -36 + Math.sin(yaw) * 4.2, 92 + Math.cos(yaw) * 4.2, { rotY: yaw, program: dropProgram() });
  }
  blocks(-30, 118, -4, 124, 1, 'Time goes by one dt at a time', MIDWAY_BOARDS.drop(),
    'Click the car, press Program, change a green number.', MW.drop);
  placard(-12, 109.5, -4, 124, 'EVERYTHING FALLS AT THE SAME RATE', 'Time to fall a height h',
    `t = square root of (2h / g). From ${DROP.height} m that is ${drop.time.toFixed(2)} s, at ${drop.speed.toFixed(1)} m/s. Mass is not in it. Try g = ${MOON_G} for the Moon and ${MARS_G} for Mars.`, MW.drop);
  items.push(prop('mw-drop-post', -26, 74, { rotY: facing(-26, 74, -6, 92) }));
  items.push(prop('mw-test-ball', -26, 74, { y: 10, absoluteY: true, options: { base: 0x2f6fd6 }, homeFromRecord: true }));
  items.push(activity(-20, 66, {
    number: 1,
    rotY: facing(-20, 66, -4, 92),
    title: 'Drop the blue ball from 10 m',
    target: 'Click the blue ball (no green arrow), press Program:',
    steps: [
      mathStep('set y to 10'),
      mathStep('set v to 0'),
      ctrlStep('repeat until y ≤ 0'),
      mathStep('set v to v − 0.2', 1),
      mathStep('set dy to v × 0.02', 1),
      mathStep('set y to y + dy', 1),
      moveStep('move up by dy feet', 1),
    ],
    tip: '0.2 is g × dt: 9.8 × 0.02, near enough. Pick each name from the little arrow.',
    accent: MW.drop,
  }));

  // --- 2. PROJECTILES --------------------------------------------------------
  const shot = cannonFormula();
  const FIRE_X = 38;
  const FIRE_Z = 100;
  // Down-range is -Z. A prop's local +X points there at a yaw of +90 degrees.
  items.push(prop('mw-range-deck', FIRE_X, FIRE_Z, { rotY: Math.PI / 2, options: { length: 62, ring: TARGET_RANGE } }));
  items.push(prop('mw-ruler-wall', FIRE_X + 6.2, FIRE_Z, {
    rotY: -Math.PI / 2, options: { length: 62, step: 5, height: 6, reverse: true, accent: MW.cannon },
  }));
  items.push(prop('mw-cannon-base', FIRE_X, FIRE_Z, { rotY: Math.PI / 2, y: 0 }));
  // The shot comes first: it shares `angle`, and the barrel reads it on its very first frame.
  // Rotated to face down-range, because `move forward` follows the shot's own +Z.
  exhibit('mw-test-ball', FIRE_X, FIRE_Z, { y: CANNON_PIVOT_Y, absoluteY: true, rotY: Math.PI, program: cannonProgram() });
  exhibit('mw-cannon-barrel', FIRE_X, FIRE_Z, { y: CANNON_PIVOT_Y, absoluteY: true, rotY: Math.PI / 2, program: barrelProgram() });
  blocks(20, 102.5, -10, 82, 2, 'Split the speed in two', MIDWAY_BOARDS.cannon(),
    'Click the ball. Change speed or angle. Save fires it.', MW.cannon);
  placard(18, 49, -8, 78, 'TWO MOTIONS AT ONCE', 'How far a shot goes',
    `Range = v squared x sin(2 x angle) / g. At ${CANNON.speed} m/s and ${CANNON.angle} degrees: ${shot.range.toFixed(1)} m, up to ${shot.top.toFixed(1)} m high. Press the green arrow again to draw another arc beside it.`, MW.cannon);
  items.push(activity(18, 60, {
    number: 2,
    rotY: facing(18, 60, -10, 82),
    title: `Land in the ring at ${TARGET_RANGE} m`,
    target: 'Click the yellow-and-black ball, press Program:',
    steps: [
      mathStep('set angle to 45'),
      mathStep('set speed to ?'),
      ctrlStep('press Save and watch where it lands'),
    ],
    tip: 'Work the speed out from the formula before you press Save. It takes one try if you do.',
    accent: MW.cannon,
  }));

  // --- 3. FORCE AND MASS -----------------------------------------------------
  const TRACK_Z = 58;
  const LANES = [-30, -38, -46];
  // Local +Z of the track runs down it, and down it is -Z here.
  items.push(prop('mw-test-track', -38, TRACK_Z, { rotY: Math.PI, options: { length: TRACK.length, lanes: 3, laneWidth: 8 } }));
  items.push(prop('mw-ruler-wall', -52.5, TRACK_Z, {
    rotY: Math.PI / 2, options: { length: TRACK.length + 2, step: 5, height: 5, accent: MW.track },
  }));
  CARTS.forEach((mass, i) => {
    exhibit('mw-test-cart', LANES[i], TRACK_Z, {
      y: 0.15,
      rotY: Math.PI,
      options: { plates: i + 1, mass, body: [0xc9352c, 0xe8b52c, 0x2b5fb8][i] },
      program: trackProgram({ mass }),
    });
  });
  blocks(-21, 11, 6, 36, 3, 'a = F / m', MIDWAY_BOARDS.track(),
    'Click a cart. Change force, mass or mu.', MW.track);
  {
    const quick = trackFormula({ mass: CARTS[0] });
    const heavy = trackFormula({ mass: CARTS[2] });
    placard(-13, 13.5, 4, 32, 'SAME PUSH, DIFFERENT MASS', 'Four times the mass',
      `${TRACK.force} N on ${CARTS[0]} kg gives ${quick.a} m/s squared. On ${CARTS[2]} kg it gives ${heavy.a} m/s squared. Time them over ${TRACK.length} m. Then set mu to ${TRACK.mu} and see what friction takes.`, MW.track);
  }

  // --- 4. ENERGY -------------------------------------------------------------
  const ride = coasterFormula();
  const POD_X = 42;
  const POD_Z = 0;
  const slopeRad = (COASTER.slope * Math.PI) / 180;
  items.push(prop('mw-coaster-track', POD_X, POD_Z, { rotY: -Math.PI / 2 }));
  // The pod lives at the bottom of the V and its first move is the chain lift, up the +Z slope.
  exhibit('mw-coaster-pod', POD_X, POD_Z, { y: 1 + 1.5 * (1 / Math.cos(slopeRad) - 1), absoluteY: true, rotY: Math.PI, program: coasterProgram() });
  // Behind the track, so the car and its energy are one view from the midway.
  const ENERGY = { x: 62, z: 0, yaw: -Math.PI / 2 };
  items.push(prop('mw-energy-frame', ENERGY.x, ENERGY.z, { rotY: ENERGY.yaw }));
  [
    { name: 'PE', color: 0x2b5fb8, across: -7.33 },
    { name: 'KE', color: 0xc9352c, across: 0 },
    { name: 'heat', color: 0xe08a1e, across: 7.33 },
  ].forEach(({ name, color, across }) => {
    items.push(prop('mw-energy-bar', ENERGY.x + Math.cos(ENERGY.yaw) * across, ENERGY.z - Math.sin(ENERGY.yaw) * across, {
      y: -ENERGY_FULL, absoluteY: true, rotY: ENERGY.yaw, options: { color }, program: energyBarProgram({ name, fullHeight: ENERGY_FULL }),
    }));
  });
  blocks(18, 24, -8, 1, 4, 'Speed from energy', MIDWAY_BOARDS.coaster(),
    'Click the round pod. Change height (up to 18), mu or mass.', MW.coaster);
  placard(21, -18, -8, 1, 'ENERGY ONLY CHANGES FORM', 'What the drop is worth',
    `m g h = one half m v squared, so v = square root of (2 g h). A ${COASTER.height} m drop gives ${ride.bottomSpeed.toFixed(1)} m/s, and mass cancels. The track's slope is ${COASTER.slope} degrees and ${coasterSlopeLength().toFixed(0)} m long to that height.`, MW.coaster);

  // --- 5. MOMENTUM -----------------------------------------------------------
  const crash = bumperFormula();
  const ARENA = { x: -48, z: -30 };
  const HALF = BUMPER.start / 2;
  items.push(prop('mw-bumper-arena', ARENA.x, ARENA.z));
  // The scoreboard owns the numbers, so it has to come first: the cars read what it shares.
  exhibit('mw-scoreboard', -46, -62, {
    rotY: facing(-46, -62, -6, -20),
    options: {
      title: 'CLICK ME TO CHANGE THE CRASH',
      lines: ['m1, m2: the two masses (kg)', 'u1, u2: their speeds, toward each other (m/s)', 'e: 1 bounces, 0 sticks together', 'Both cars read what this board works out.'],
      accent: MW.bumper,
    },
    program: bumperControlProgram(),
  });
  exhibit('mw-bumper-car', ARENA.x, ARENA.z + HALF, { y: 0.43, rotY: Math.PI, options: { body: 0xc9352c, letter: 'A', mass: BUMPER.m1 }, program: bumperCarA() });
  exhibit('mw-bumper-car', ARENA.x, ARENA.z - HALF, { y: 0.43, rotY: 0, options: { body: 0x2b5fb8, letter: 'B', mass: BUMPER.m2 }, program: bumperCarB() });
  blocks(-20, -60, 10, -32, 5, 'Add up the momentum', MIDWAY_BOARDS.bumper(),
    'Click the scoreboard. Change a mass, a speed or e.', MW.bumper);
  placard(-17, -4, 6, -24, 'THE LAW', 'No outside force, no change',
    `A's ${BUMPER.m1} x ${BUMPER.u1} less B's ${BUMPER.m2} x ${BUMPER.u2} is ${crash.before} kg m/s before, and the same after. Set e to 0: momentum still holds, but motion energy falls from ${crash.keBefore} J to ${bumperFormula({ e: 0 }).keAfter.toFixed(0)} J.`, MW.bumper);
  items.push(activity(-18, -86, {
    number: 3,
    rotY: facing(-18, -86, -4, -60),
    title: 'Add a third car, watching',
    target: 'Click the green car, press Program:',
    steps: [
      ctrlStep('when an object says go'),
      mathStep('set t to 0', 1),
      ctrlStep('repeat until t ≥ tHit', 1),
      mathStep('set dx to u1 × 0.02', 2),
      moveStep('move forward dx feet', 2),
      mathStep('change t by 0.02', 2),
      lookStep('say Bang!', 1),
    ],
    tip: 'It uses the numbers the scoreboard shares. Change u1 there, and this car changes too.',
    accent: MW.bumper,
  }));
  items.push(prop('mw-bumper-car', -36, -84, { y: 0.43, rotY: Math.PI, options: { body: 0x2f9e5b, letter: 'YOU', mass: 200 }, homeFromRecord: true }));

  items.push(model('newtons-cradle', -17, -14, { rotY: facing(-17, -14, ...VIEWS.bumper), scale: 1.8 }));

  // --- 6. SWINGING AND TURNING -----------------------------------------------
  const T = pendulumFormula();
  const lean = swingFormula();
  const SWING_AT = { x: 42, z: -104 };
  items.push(prop('mw-pendulum-frame', 42, -56, { rotY: -Math.PI / 2 }));
  exhibit('mw-pendulum-arm', 42, -56, { y: PENDULUM_PIVOT_Y, absoluteY: true, rotY: -Math.PI / 2, program: pendulumProgram() });
  blocks(22, -51, -9, -79, 6, 'Swing back toward the middle', MIDWAY_BOARDS.pendulum(),
    'Click the boat. Change length (up to 14) or angle.', MW.swing);
  placard(22, -72, -9, -79, 'THE FORMULA', 'What sets the period',
    `T = 2 pi x square root of (L / g), for small swings. L = ${PENDULUM.length} m gives ${T.toFixed(2)} s. The weight of the boat is not in it. Compare ${PENDULUM.angle} degrees with 5 degrees and see how good "small" has to be.`, MW.swing);
  items.push(prop('mw-swing-tower', SWING_AT.x, SWING_AT.z));
  // The hub comes first: every chair reads the lean and the turn it shares.
  exhibit('mw-swing-hub', SWING_AT.x, SWING_AT.z, { y: 18, absoluteY: true, program: swingHubProgram() });
  [0, 1, 2, 3, 4, 5].forEach((i) => {
    exhibit('mw-swing-chair', SWING_AT.x, SWING_AT.z, {
      y: 18, absoluteY: true, rotY: (i / 6) * Math.PI * 2,
      options: { color: [0x2b5fb8, 0xc9352c, 0xe8b52c, 0x2f9e5b, 0xa24ccf, 0xe0702c][i], length: SWING.length },
      program: swingChairProgram(),
    });
  });
  placard(22, -88, -9, -79, 'THE FORCE TOWARD THE MIDDLE', 'Why the chains lean',
    `cos(lean) = g / (w squared x L). Going round in ${SWING.period} s on ${SWING.length} m chains, the lean is ${lean.angle.toFixed(1)} degrees and the chair runs ${lean.radius.toFixed(1)} m out. Click the cap on top and change the period.`, MW.swing);

  // A pendulum that swings by itself, between the two that run on blocks.
  items.push(model('foucault-pendulum', 58, -80, { rotY: facing(58, -80, -9, -80) }));

  // --- the wheel at the end of the midway ------------------------------------
  items.push(prop('mw-ferris-frame', 0, -160));
  items.push(prop('mw-ferris-wheel', 0, -160, { y: WHEEL_HUB_Y, absoluteY: true, program: wheelProgram() }));

  // --- the fairground --------------------------------------------------------
  [
    { x: -72, z: 138, r: 8, a: 0xd6453a }, { x: 72, z: 138, r: 9, a: 0x2b5fb8 },
    { x: -84, z: 60, r: 10, a: 0x2f9e5b }, { x: 84, z: 60, r: 8, a: 0xa24ccf },
    { x: -92, z: -30, r: 9, a: 0xe08a1e }, { x: 92, z: -24, r: 10, a: 0xd6453a },
    { x: -66, z: -110, r: 11, a: 0x2b5fb8 }, { x: 74, z: -128, r: 9, a: 0xe08a1e },
    { x: -42, z: -146, r: 8, a: 0xd0397f }, { x: 42, z: -150, r: 8, a: 0x2f9e5b },
  ].forEach(({ x, z, r, a }) => {
    items.push(prop('mw-fair-tent', x, z, { options: { radius: r, wall: r * 0.75, a } }));
  });
  [152, 134].forEach((z, i) => { // strung where no ride is watched through them
    items.push(prop('mw-bunting', 0, z, { options: { span: 44, height: 18, flags: 26, seed: 3 + i } }));
  });
  [[-96, 118], [100, 110], [-110, 18], [112, 12], [-100, -80], [104, -92], [-120, 90], [122, 70]].forEach(([x, z], i) => {
    items.push(prop(i % 2 ? 'flowering-tree' : 'shade-tree', x, z, {
      rotY: i * 1.3, options: { seed: 50 + i, height: 24 + (i * 3) % 7, detail: 'far', ...(i % 4 === 0 ? { leafColor: 0xc06a2c } : {}) },
    }));
  });

  // The avenue is the path, so nothing is laid over it.
  const trail = {
    surface: false,
    posts: 'white',
    ground: '#a9cf86',
    features: [
      { x: 0, z: 0, w: 40, d: 350, color: '#d9c7a0' },
      { x: 38, z: 69, w: 11, d: 62, color: MW.cannon },
      { x: -38, z: 37, w: 25, d: 52, color: MW.track },
      { x: 42, z: 0, w: 8, d: 64, color: MW.coaster },
      { x: -48, z: -30, w: 53, d: 53, color: MW.bumper },
      { x: 42, z: -104, r: 14, color: MW.swing },
      { x: 0, z: -160, w: 78, d: 14, color: '#c9d4dd' },
    ],
    stops: [
      { title: 'Drop Tower', icon: '🗼', view: VIEWS.drop, color: MW.drop },
      { title: 'The Big Cannon', icon: '🎯', view: VIEWS.cannon, via: [[3, 108]], post: [13.5, 107], color: MW.cannon },
      { title: 'Test Track', icon: '🏁', view: VIEWS.track, post: [0, 47], color: MW.track },
      { title: 'Coaster Hill', icon: '🎢', view: VIEWS.coaster, via: [[-5, 20]], post: [2, -8], color: MW.coaster },
      { title: 'Bumper Cars', icon: '🚗', view: VIEWS.bumper, via: [[-9, -16], [0, -29]], post: [2, -21], color: MW.bumper },
      { title: 'Swing Rides', icon: '🎠', view: VIEWS.swing, post: [1, -88], pin: [42, -80], color: MW.swing },
      { title: 'The Big Wheel', icon: '🎡', view: VIEWS.wheel, via: [[-8.5, -93]] },
    ],
  };

  return { theme: 'midway', spawn: { ...SP, yaw: 0 }, items, trail };
}
