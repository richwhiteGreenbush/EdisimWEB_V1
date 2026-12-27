import {
  prop, model, orb, block, facing, ctrlStep, moveStep, activity, browserStation, ORB_ROSE,
} from './kit.js';

// ---------------------------------------------------------------------------
// On Mars
// ---------------------------------------------------------------------------
//
// The first town on Mars, at work. The dome is the hub: every stop on the loop can see it, so a student who gets
// lost walks back to it. Buildings stand on the flat middle of the plain and everything else uses the hills:
// the helicopters have one, the lookout has one, and the solar field climbs a third.
//
// Every floor here is at ground level, because the student walks on the terrain and never on a prop.

const DOME = [0, -14];

// Feet ahead and to the right of someone standing at `view` and looking at `look`.
function spots([x, z], [lx, lz]) {
  const d = Math.hypot(lx - x, lz - z), fx = (lx - x) / d, fz = (lz - z) / d;
  return (ahead, right = 0) => [x + fx * ahead - fz * right, z + fz * ahead + fx * right];
}

export default function marsLayout() {
  const items = [];
  const put = (name, x, z, toward, options = {}, extra = {}) => items.push(prop(name, x, z, { rotY: toward == null ? 0 : typeof toward === 'number' ? toward : facing(x, z, ...toward), options, ...extra }));
  const fact = (x, z, view, eyebrow, title, body) => put('info-placard', x, z, view, { eyebrow, title, body });

  items.push(...browserStation(-13, 57.5, { faceX: 0, faceZ: 60 }));

  // --- 1 The Dome, dead ahead ---------------------------------------------------------------------------------
  const GATE = [-9, 37], ARCH = [0, 10];
  {
    const at = spots(GATE, ARCH);
    put('habitation-dome', ...DOME, 0, { label: 'MARS BASE ONE' });
    put('astronaut', -9.5, 19.5, [-4, 56], { suit: 'mars', world: 'mars', pose: 'wave' });
    fact(...at(11.5, 11.5), GATE, 'Why the dome', 'The air is the problem', 'Outside, the pressure is under 1% of Earth\'s — so low that the water in your blood would boil. The dome is not for warmth. It is holding an atmosphere in.');
  }

  // --- 2 Life Inside: round the wall, everything facing the garden in the middle --------------------------------
  const FLOOR = [0, 2.5];
  {
    // Degrees round from the front door, toward +X.
    const round = (deg, r) => { const a = (deg * Math.PI) / 180; return [DOME[0] + Math.sin(a) * r, DOME[1] + Math.cos(a) * r]; };
    put('mars-dome-garden', ...DOME);
    put('hydroponic-rack', ...round(-72, 18), DOME, { seed: 5 });
    put('hydroponic-rack', ...round(-104, 18), DOME, { seed: 11 });
    put('command-console', ...round(-145, 15.6), DOME);
    put('life-support-rack', ...round(145, 17.4), DOME);
    put('bunk-pod', ...round(103, 17.6), DOME);
    put('bunk-pod', ...round(74, 17.6), DOME);
    put('bench', ...round(36, 16.5), DOME);
    fact(...round(-46, 15.5), FLOOR, 'The grow bay', 'Dinner under pink light', 'No soil — the roots sit in nutrient water. The lights are magenta because plants mostly use the red and blue parts of sunlight; much of the green is reflected, which is why leaves look green.');
    fact(...round(122, 14.6), FLOOR, 'Life support', 'Oxygen out of thin air', 'Martian air is 95% carbon dioxide. Split CO₂ and you get carbon monoxide and the oxygen you breathe. NASA really did this on Mars in 2021, with a machine the size of a toaster.');
  }

  // --- 3 Greenhouse -----------------------------------------------------------------------------------------------
  const ROWS = [-33, 24], GLASS = [-60, 5];
  {
    const at = spots(ROWS, GLASS);
    // A building on a slope stands on the high side of it; its footings go down past the low side.
    put('greenhouse-tunnel', ...GLASS, ROWS, { length: 26, radius: 7, seed: 9 }, { y: 0.45 });
    items.push(orb(...at(38, 0), 5.4, ORB_ROSE));
    put('astronaut', ...at(17.5, 6.6), ROWS, { suit: 'mars', world: 'mars', pose: 'carry' });
    fact(...at(12, -7.6), ROWS, 'The greenhouse', 'Farming without soil', 'Martian dirt contains perchlorates, which are poisonous to us. Crops here are grown in trays of water instead — and every plant also helps recycle the air.');
  }

  // --- 4 Helicopter Hill: one flying by itself, one on the pad to program ------------------------------------------
  const HILL = [-60, -84], PAD = [-85, -96];
  {
    const at = spots(HILL, PAD);
    put('landing-pad', ...PAD, HILL, { radius: 6 });
    items.push(prop('scout-copter', ...PAD, { rotY: facing(...PAD, ...HILL) + 0.3, y: 0.18, options: { rotorSpan: 8 } }));
    put('landing-pad', ...at(43, -15), HILL, { radius: 5 });
    // Up, hold, down, hold. It always goes home to its pad first, whatever moment the world was saved at.
    items.push(prop('scout-copter', ...at(43, -15), {
      rotY: facing(...at(43, -15), ...HILL) - 0.4, y: 0.18, options: { rotorSpan: 8 }, homeFromRecord: true, programQuiet: true,
      program: [block('forever', {}, [
        block('wait', { seconds: 3 }), block('repeat', { count: 120 }, [block('moveUp', { feet: 0.1 })]),
        block('wait', { seconds: 4 }), block('repeat', { count: 120 }, [block('moveUp', { feet: -0.1 })]),
      ])],
    }));
    put('astronaut', ...at(23, 9.5), PAD, { suit: 'mars', world: 'mars', pose: 'stand' });
    fact(...at(13.5, -3), HILL, 'The scout', 'First flight on another world', 'The air here is 1% as thick as Earth\'s, so the blades have to spin about 2,400 times a minute — five times a helicopter at home — to find anything to push against.');
    items.push(activity(...at(16.5, 13.5), {
      number: 2, rotY: facing(...at(16.5, 13.5), ...HILL), accent: '#1f6b8a',
      title: 'Fly the scout copter',
      target: 'Click the helicopter on the big pad → Program.',
      steps: [
        ctrlStep('forever'), ctrlStep('repeat 10 times', 1), moveStep('move up by 0.4 feet', 2), ctrlStep('wait 0.1 seconds', 2),
        ctrlStep('repeat 10 times', 1), moveStep('move up by -0.4 feet', 2), ctrlStep('wait 0.1 seconds', 2),
      ],
      tip: 'Up four feet, then back down — a negative number in move up goes down. On Mars getting off the ground is the hard part: the air is so thin the blades have almost nothing to push against.',
    }));
  }

  // --- 5 Jezero Lookout ------------------------------------------------------------------------------------------------
  const LOOKOUT = [-8, -146], FAR = [-52, -240];
  {
    const at = spots(LOOKOUT, FAR);
    items.push(model('jezero-crater', ...at(26, 2.5), { rotY: facing(...at(26, 2.5), ...LOOKOUT) }));
    fact(...at(11, -7.6), LOOKOUT, 'On the horizon', 'The biggest volcano anywhere', 'Olympus Mons is about 16 miles high and as wide as Arizona — but its slopes are so gentle that standing on it, you would never know you were on a mountain.');
    put('astronaut', ...at(21, -13), FAR, { suit: 'mars', world: 'mars', pose: 'stand', phase: 2 });
  }

  // --- 6 Ice Mine ---------------------------------------------------------------------------------------------------------
  const MINE = [40, -108], DRILL = [68, -114];
  {
    const at = spots(MINE, DRILL);
    put('ice-drill-rig', ...DRILL, MINE);
    fact(...at(12, -7.4), MINE, 'The drill', 'There is ice under your feet', 'Buried water ice covers much of Mars. It is drinking water, it is breathable oxygen, and split into hydrogen and oxygen it is rocket fuel for the trip home.');
    put('astronaut', ...at(18.5, 8.6), at(27, 5), { suit: 'mars', world: 'mars', pose: 'kneel' });
  }

  // --- 7 Rover Garage -------------------------------------------------------------------------------------------------------
  const YARD = [32, -2], GARAGE = [70, -13];
  {
    const at = spots(YARD, GARAGE);
    put('rover-garage', ...GARAGE, YARD, {}, { y: 0.55 });
    items.push(model('mars-rover', ...at(39, 0.5), { rotY: facing(...at(39, 0.5), ...YARD) + 0.45, y: 0.65 }));
    put('crew-rover', ...at(24, 11), facing(...at(24, 11), ...YARD) + 0.35, { number: '2' });
    fact(...at(12, -7.6), YARD, 'The rover', 'Wheels made of metal', 'About 10 feet long — twice your height. The wheels are milled from aluminium, because rubber goes brittle at −100°F and would fall apart in the near-vacuum.');
    items.push(activity(...at(18, -14.5), {
      number: 1, rotY: facing(...at(18, -14.5), ...YARD), accent: '#c2521f',
      title: 'Send the rover out on survey',
      target: 'Click the big six-wheeled rover, number 2 → Program.',
      steps: [
        ctrlStep('forever'), ctrlStep('repeat 20 times', 1), moveStep('move forward 0.4 feet', 2), ctrlStep('wait 0.1 seconds', 2), moveStep('rotate 180 degrees', 1),
        ctrlStep('repeat 20 times', 1), moveStep('move forward 0.4 feet', 2), ctrlStep('wait 0.1 seconds', 2), moveStep('rotate 180 degrees', 1),
      ],
      tip: 'Real Mars rovers crawl. Curiosity averages about 100 feet an HOUR, because every step has to be checked from Earth first — and Earth is up to 22 light-minutes away.',
    }));
  }

  // --- 8 Power Field: rows of panels climbing a slope that faces the Sun ------------------------------------------------------
  const FIELD = [70, 52], ARRAY = [86, 14];
  {
    const at = spots(FIELD, ARRAY);
    for (const [a, r, panels] of [[24, -9, 2], [26, 7, 2], [37, -5, 3], [40, 16, 3], [51, 6, 3]]) put('lunar-solar-array', ...at(a, r), Math.PI - 0.12, { panels, width: 6.4, height: 5, dust: 'mars' });
    put('astronaut', ...at(17.5, -5), at(24, -8), { suit: 'mars', world: 'mars', pose: 'stand', phase: 4 });
    fact(...at(11, -8.4), FIELD, 'Power', 'Sunlight, and a dust problem', 'Mars gets less than half the sunlight Earth does, and dust settling on the panels steals more. Planet-wide dust storms can dim the sky for months at a time.');
  }

  // --- the rest of the town -----------------------------------------------------------------------------------------------------
  put('comms-relay', 45, -46, [0, 60]);
  put('mars-lander', -46, 66, [-20, 44]);
  put('weather-mast', 27, 42, [0, 60]);
  put('crew-rover-circuit', 2, -86, null, { radius: 17, ground: 'mars', x: 2, z: -86, number: '1' });
  put('dust-devil', -104, -52, null, { height: 52, radius: 7, wander: 16 });
  put('dust-devil', 132, -76, null, { height: 40, radius: 5.5, seed: 8, wander: 20 });
  items.push(prop('phobos-in-sky', 120, -205, { y: 128, absoluteY: true, options: { radius: 8 } }));

  // --- the land -------------------------------------------------------------------------------------------------------------------
  put('mars-horizon', 0, 0, null, { ground: 'mars' });
  for (const [x, z, radius, seed] of [[-104, 30, 19, 3], [106, -92, 21, 7], [-112, -124, 17, 11], [30, 112, 16, 17]]) put('mars-crater', x, z, null, { radius, rimHeight: 1.8, seed });
  for (const [x, z, count, spread, scale, seed] of [
    [-38, -44, 8, 6, 0.7, 31], [30, 74, 7, 7, 0.8, 37], [-88, -30, 11, 11, 1.4, 41], [-30, -112, 9, 8, 1.0, 43], [94, -56, 10, 10, 1.3, 47], [16, -176, 8, 8, 1.3, 53], [-94, 74, 10, 10, 1.4, 59],
  ]) put('mars-rocks', x, z, null, { count, spread, scale, seed });

  return {
    theme: 'mars',
    spawn: { x: 0, z: 60, yaw: 0 },
    items,
    trail: {
      title: 'Mars Base One', surface: 'marsdust', posts: 'metal', ground: '#c98a5e', loop: true, mapSide: 1, via: [[36, 60]],
      features: [
        { x: DOME[0], z: DOME[1], r: 22, color: '#e6e0d4' }, { x: -104, z: 30, r: 17, color: '#a8683f' }, { x: 106, z: -92, r: 19, color: '#a8683f' }, { x: -112, z: -124, r: 15, color: '#a8683f' },
        { x: 2, z: -86, r: 17, color: '#b8764a' },
      ],
      stops: [
        { title: 'The Dome', icon: '🔴', view: [...GATE, ...ARCH, 8], via: [[1, 48]], pin: DOME, post: [-13.4, 26] },
        { title: 'Life Inside', icon: '🛏️', view: [...FLOOR, 0, -24, 5], offPath: true, post: [7, -5.4], pin: [0, 12] },
        { title: 'Greenhouse', icon: '🍅', view: [...ROWS, ...GLASS, 4], post: spots(ROWS, GLASS)(9, 6) },
        { title: 'Helicopter Hill', icon: '🚁', view: [...HILL, ...PAD, 7], via: [[-27, 9], [-34, -14], [-46, -52]], post: spots(HILL, PAD)(9, -6.4) },
        { title: 'Jezero Lookout', icon: '🌋', view: [...LOOKOUT, ...FAR, 24], via: [[-44, -118]], pin: [-24, -176], post: spots(LOOKOUT, FAR)(9, 7) },
        { title: 'Ice Mine', icon: '🧊', view: [...MINE, ...DRILL, 6.5], post: spots(MINE, DRILL)(9.4, 8), via: [[22, -130]] },
        { title: 'Rover Garage', icon: '🛞', view: [...YARD, ...GARAGE, 5], via: [[36, -80], [32, -48], [33, -24]] },
        { title: 'Power Field', icon: '☀️', view: [...FIELD, ...ARRAY, 5], via: [[44, 22]] },
      ],
    },
  };
}
