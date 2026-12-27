import {
  prop, model, block, facing, ctrlStep, moveStep, activity, browserStation,
} from './kit.js';

// ---------------------------------------------------------------------------
// The Moon
// ---------------------------------------------------------------------------
//
// One landing site, walked as a loop: the lander, what its crew left, the ground they came for, and then what
// comes next. The Sun is low behind the arrival's right shoulder and the terrain is flat out to 42ft, so
// everything faces south, and the hills are natural ones: stop 5 stands on one and looks down into a hollow.

const EARTH = [-78, -170];

// Feet ahead and to the right of someone standing at `view` and looking at `look`.
function spots([x, z], [lx, lz]) {
  const d = Math.hypot(lx - x, lz - z), fx = (lx - x) / d, fz = (lz - z) / d;
  return (ahead, right = 0) => [x + fx * ahead - fz * right, z + fz * ahead + fx * right];
}

export default function moonLayout() {
  const items = [];
  const put = (name, x, z, toward, options = {}, extra = {}) => items.push(prop(name, x, z, { rotY: toward == null ? 0 : typeof toward === 'number' ? toward : facing(x, z, ...toward), options, ...extra }));
  const fact = (x, z, view, eyebrow, title, body) => put('info-placard', x, z, view, { eyebrow, title, body });

  items.push(...browserStation(-13, 55.5, { faceX: 0, faceZ: 58 }));

  // --- 1 The Lunar Module, dead ahead, with the Earth up beside it -----------------------------------------
  items.push(model('lunar-module', 0, -6, { rotY: 0, square: true }));
  put('astronaut', 13, 9, [6, 40], { pose: 'hop' });
  put('bootprint-trail', 2.4, 12, 2.9, { count: 9, seed: 5 });
  put('bootprint-trail', -3, 21, 0.35, { count: 9, seed: 13 });
  fact(4.6, 19.5, [-9, 31], 'Lunar Module', 'Two ships in one', 'Only the top half flew home. The gold foil is Kapton, wrapped on to keep the temperature steady between +250°F in sun and -280°F in shade.');

  // The Earth never moves in this sky, because the Moon keeps one face toward it. It does turn, and it ships
  // turning, so the board at stop 8 can ask a student to change the number.
  items.push(prop('earth-in-sky', ...EARTH, {
    y: 92, absoluteY: true, options: { radius: 27 }, programQuiet: true,
    program: [block('forever', {}, [block('rotate', { degrees: 0.06 })])],
  }));

  // --- 2 Flag and Footprints ---------------------------------------------------------------------------------
  const FLAG = [-32, 7], POLE = [-53, -3];
  {
    const at = spots(FLAG, POLE);
    put('lunar-flag', ...at(21, -6), FLAG);
    put('astronaut', ...at(18, 2.6), FLAG, { pose: 'salute', commander: true });
    put('lunar-plaque', ...at(11, -8.4), FLAG);
    put('bootprint-trail', ...at(6, 0.4), facing(...POLE, ...FLAG), { count: 8, seed: 8 });
    put('bootprint-trail', ...at(9.5, 4.8), facing(...POLE, ...FLAG) + 0.9, { count: 7, seed: 5 });
    fact(...at(12, -3.2), FLAG, 'The flag', 'It is not waving', 'No air means no wind. A rod along the top hem holds the flag out, and its ripples are creases from being packed so tightly. With no wind or rain, the prints left in 1969 could stay sharp for millions of years.');
  }

  // --- 3 Experiments ----------------------------------------------------------------------------------------
  const LAB = [-54, -33], BENCH = [-70, -42];
  {
    const at = spots(LAB, BENCH);
    put('alsep-station', ...at(16, -0.5), LAB, {}, { scale: 1.15 });
    put('astronaut', ...at(18.5, 6.4), at(17, 2), { pose: 'kneel' });
    fact(...at(11, -8.6), LAB, 'ALSEP', 'Experiments still running', 'The mirror panel here reflects laser beams straight back to Earth. Scientists still fire at it, and have measured the Moon drifting 1.5 inches farther away each year.');
  }

  // --- 4 The Lunar Rover: one parked to look at and program, one out driving ----------------------------------
  const GARAGE = [-41, -62], PARKED = [-51, -76];
  {
    const at = spots(GARAGE, PARKED);
    put('lunar-buggy', ...at(15.5, 0), facing(...PARKED, ...GARAGE) + 0.75);
    put('buggy-circuit', 1, -61, null, { radius: 17, ground: 'moon', x: 1, z: -61 });
    fact(...at(12.5, -8.6), GARAGE, 'Lunar Roving Vehicle', 'The Moon buggy', 'About 10 feet long — twice your height. Wheels of woven piano wire, because rubber tyres would crack in vacuum. Top speed: 8 mph.');
    items.push(activity(...at(17, 11.5), {
      number: 1, rotY: facing(...at(17, 11.5), ...GARAGE), accent: '#2f6bd6',
      title: 'Take the buggy out for rock samples',
      target: 'Click the parked Moon buggy → Program.',
      steps: [
        ctrlStep('forever'), ctrlStep('repeat 12 times', 1), moveStep('move forward 0.5 feet', 2), moveStep('rotate 180 degrees', 1),
        ctrlStep('repeat 12 times', 1), moveStep('move forward 0.5 feet', 2), moveStep('rotate 180 degrees', 1),
      ],
      tip: 'Six feet out, turn, six feet home. The real crews were never allowed to drive further than they could WALK back if it broke down — so keep your loops short.',
    }));
  }

  // --- 5 Crater Rim -------------------------------------------------------------------------------------------
  const RIM = [15, -143], rim = spots(RIM, [58, -150]);
  put('moon-crater-bowl', 58, -150, null, { radius: 29, crest: 2.6, seed: 3, ground: 'moon', x: 58, z: -150 });
  put('split-boulder', 20, -170, 0.7, { size: 6, seed: 4 });
  put('astronaut', ...rim(18, -5.6), [58, -150], { pose: 'stand' });
  fact(...rim(10, -7.6), RIM, 'Impact crater', 'Dug by one rock', 'A crater is the scar of a rock that hit from space. The rim is rubble the blast threw out. With no wind or rain to wear it down, it will stay here for millions of years.');

  // --- 6 Moon Base ----------------------------------------------------------------------------------------------
  const BASE = [56, -31], HOME = [70, -72];
  {
    const at = spots(BASE, HOME);
    put('moon-base', ...HOME, facing(...HOME, ...BASE));
    put('lunar-solar-array', ...at(33, 32), Math.PI + 0.25, { panels: 3 });
    put('astronaut', ...at(20, 1.2), BASE, { pose: 'carry', suit: 'mars', world: 'moon' });
    fact(...at(11.5, -6.5), BASE, 'What comes next', 'Living here', 'Soil heaped over the roof keeps out radiation. A lunar day lasts about 29.5 Earth days — two weeks of sun, then two weeks of night — so a real base has to store power for all of it.');
  }

  // --- 7 Launch Pad ----------------------------------------------------------------------------------------------
  const PAD = [56, 26], ROCKET = [122, 46];
  {
    const at = spots(PAD, ROCKET);
    items.push(model('spaceport-pad', ...ROCKET, { rotY: facing(...ROCKET, ...PAD) }));
    fact(...at(11, -5), PAD, 'An imagined pad', 'Easier to leave', 'Gravity here is one sixth as strong as on Earth, so a rocket needs much less fuel to get away. Press the green arrow to launch this one.');
  }

  // --- 8 Earth Lookout ---------------------------------------------------------------------------------------------
  const VIEW = [40, 48];
  {
    const at = spots(VIEW, EARTH);
    put('astronaut', ...at(17, -4.6), VIEW, { pose: 'wave', phase: 2 });
    fact(...at(12, -9.2), VIEW, 'Look up', 'Why the sky is black', 'The Moon has almost no atmosphere. With no air to scatter sunlight, the sky stays black even at noon — and the stars never twinkle.');
    items.push(activity(...at(17, 6.2), {
      number: 2, rotY: facing(...at(17, 6.2), ...VIEW), accent: '#b8471f',
      title: 'Spin the Earth faster',
      target: 'Click the Earth in the sky → Program. It is already turning. Make the number bigger.',
      steps: [ctrlStep('forever'), moveStep('rotate 0.5 degrees', 1)],
      tip: 'From here the Earth never rises and never sets — the Moon keeps one face toward us, so it just hangs there. It does still turn, though. One full spin every 24 hours.',
    }));
  }

  // --- the land ---------------------------------------------------------------------------------------------------
  put('moon-highlands', 0, 0, null, { ground: 'moon' });
  for (const [x, z, radius, seed] of [[-92, 34, 17, 3], [-112, -58, 20, 7], [-34, -118, 15, 17], [128, -72, 19, 23], [-20, 120, 18, 29]]) {
    put('moon-crater', x, z, null, { radius, rimHeight: 1.7 + (seed % 4) * 0.3, seed, rimColor: 0x8f8b81, floorColor: 0x6f6c64 });
  }
  for (const [x, z, count, spread, scale, seed] of [
    [-24, -10, 6, 5, 0.6, 31], [26, -12, 8, 7, 0.8, 37], [-78, -18, 10, 9, 1.2, 41], [-62, -92, 11, 10, 1.4, 43], [-18, 44, 5, 5, 0.5, 47],
    [-8, -168, 10, 10, 1.5, 53], [118, -28, 9, 8, 1.2, 59], [76, 58, 8, 8, 1.0, 61],
  ]) put('moon-rocks', x, z, null, { count, spread, scale, seed });

  return {
    theme: 'moon',
    spawn: { x: 0, z: 58, yaw: 0 },
    items,
    trail: {
      title: 'The Moon', surface: 'regolith', posts: 'metal', ground: '#8d8a82', loop: true, mapSide: 1,
      features: [
        { x: 58, z: -150, r: 29, color: '#6d6a63' }, { x: -92, z: 34, r: 15, color: '#7b7871' }, { x: -112, z: -58, r: 18, color: '#7b7871' }, { x: -34, z: -118, r: 13, color: '#7b7871' }, { x: 128, z: -72, r: 17, color: '#7b7871' },
      ],
      stops: [
        { title: 'The Lunar Module', icon: '🚀', view: [-9, 31, -2, -4, 9.5], via: [[0.5, 43]], post: [-12.8, 22.1] },
        { title: 'Flag and Footprints', icon: '👣', view: [...FLAG, ...POLE, 4.2], post: spots(FLAG, POLE)(9, 6.6) },
        { title: 'Experiments', icon: '🔬', view: [...LAB, ...BENCH, 2.2], via: [[-34, -14]], post: spots(LAB, BENCH)(9, 6.4) },
        { title: 'The Lunar Rover', icon: '🛞', view: [...GARAGE, ...PARKED, 2.8], via: [[-46, -48]], post: spots(GARAGE, PARKED)(8, -4.6) },
        { title: 'Crater Rim', icon: '☄️', view: [...RIM, 54, -150, -1], via: [[-27, -92], [-6, -128]] },
        { title: 'Moon Base', icon: '🏠', view: [...BASE, ...HOME, 7], via: [[13, -112], [30, -86], [32, -50]], post: spots(BASE, HOME)(9, 5.6) },
        { title: 'Launch Pad', icon: '🛰️', view: [...PAD, ...ROCKET, 27], pin: [98, 38] },
        { title: 'Earth Lookout', icon: '🌍', view: [...VIEW, ...EARTH, 62], pin: VIEW, post: spots(VIEW, EARTH)(8, 7) },
      ],
    },
  };
}
