import { prop, model, block, facing, ctrlStep, moveStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Inside a Twister
// ---------------------------------------------------------------------------

// A supercell over wheat country, with the tornado about 120ft out, a little left of the
// middle of the first view, the wrecked farmhouse in front of it and the barn beyond.
//
// WHY NOT DEAD AHEAD: at that distance a 94ft column with a 200ft cloud deck over it fills the
// whole frame, and a student arrives looking at grey. Offset, they get the funnel, the lit wheat
// beside it and the wrecked farm in one view -- which is the photograph this world is modelled on.
//
// The trail goes out along the chasers' side and comes back past the damage, so that by the time a
// student is standing in front of the funnel they have seen how it is measured and what it did.
export default function twisterLayout() {
  const items = [];
  const TORNADO = { x: -42, z: -18 };
  const placard = (x, z, by, title, body, accent) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, by[0], by[1]), options: { title, body, ...(accent && { accent }) } }));

  const CAR = [28, 74], RADAR = [78, 46], BARN = [58, 10], HOUSE = [24, 42], FUNNEL = [-22, 58], LINE = [-62, 92], STORM = [-26, 112];

  // --- The funnel, turning -------------------------------------------------
  // The program ships ON the record, so it is already rotating when the world finishes
  // loading -- nobody has to find it and press play. It is an ordinary program: a student
  // can click the funnel, open it, read it and change the number.
  //
  // 0.6 degrees, which is 0.3 a FRAME and not 0.6 -- `forever` yields once per pass over
  // its children on top of the yield from `rotate` itself, so one turn of the loop costs
  // two frames. That is deliberate in the runner (it is what stops a `forever` holding an
  // empty body from spinning the tab to a halt) and it silently halves the rate of every
  // program written like this one. Measured rather than assumed: 120 ticks gave 21 degrees.
  //
  // The result is about 18 degrees a second, one rotation every 20 seconds. Slow, as asked.
  // Much faster and the helical ribs alias into a flicker instead of reading as a turn.
  items.push(prop('tornado-funnel', TORNADO.x, TORNADO.z, {
    options: { height: 94, topRadius: 22, waistRadius: 5.4, seed: 11 },
    program: [block('forever', {}, [block('rotate', { degrees: 0.6 })])],
  }));

  // The storm above it. absoluteY, because a cloud deck has nothing to do with the height
  // of the ground under it -- seated on the terrain it would ripple with the hills.
  items.push(prop('supercell-base', TORNADO.x, TORNADO.z, { y: 104, absoluteY: true, options: { span: 210, thickness: 17, wallCloud: true, seed: 21 } }));
  // A second, higher deck further back, so the sky has depth rather than one flat lid.
  items.push(prop('supercell-base', 66, -120, { y: 124, absoluteY: true, options: { span: 170, thickness: 14, wallCloud: false, seed: 26 } }));

  // Rain trailing behind the storm, on the far side of the funnel from the sun -- which is
  // where it actually falls, and it keeps the curtain from washing out the lit wheat.
  items.push(prop('rain-curtain', 34, -92, { rotY: 0.35, options: { width: 90, height: 62, seed: 33 } }));
  items.push(prop('rain-curtain', -6, -110, { rotY: -0.2, options: { width: 70, height: 55, seed: 34 } }));

  // --- 1. The chasers -------------------------------------------------------
  // Parked to the right of the arrival, facing the storm.
  items.push(prop('chase-vehicle', 43.8, 50.9, { rotY: facing(43.8, 50.9, TORNADO.x, TORNADO.z) + 0.55, options: { length: 15, width: 6.4 } }));
  items.push(model('weather-station', 60, 58, { rotY: facing(60, 58, ...CAR) }));
  items.push(prop('storm-probe', 48, 62.5, {}));
  items.push(prop('storm-probe', 36, 61, {}));
  placard(31.1, 58.3, CAR, 'Measuring the wind',
    'An anemometer measures wind speed from how quickly its cups spin. One is turning on top of this truck, and another on the weather station beside it. The white box with slatted sides lets air through and keeps sunlight off the thermometers inside. The low yellow pods are left in a storm\'s path, to measure it from underneath.');

  // --- 2. The radar ----------------------------------------------------------
  items.push(prop('doppler-truck', 98.2, 18.6, { rotY: facing(98.2, 18.6, TORNADO.x, TORNADO.z) + 0.35, options: { length: 18, width: 7, dishRadius: 6.2 } }));
  items.push(prop('ef-scale-board', 107.5, 33.7, { rotY: facing(107.5, 33.7, ...RADAR), options: { width: 12, postHeight: 2.6, highlight: 4 } }));
  placard(81.9, 29.5, RADAR, 'How the speed is measured',
    'This truck is a Doppler on Wheels, and it measures the spin from a safe distance. Radar does not see wind — it sees rain and debris. The dish sends a pulse and listens for what comes back, and the returning signal is squeezed slightly higher in pitch by anything moving toward it and lower by anything moving away. Both at once, right next to each other, means something is turning. That signature is what puts a tornado warning on a phone.');

  // --- 3 & 4. The farm in the path --------------------------------------------
  items.push(prop('prairie-barn', 24, -14, { rotY: 0.62, options: { width: 26, depth: 18, wallH: 12, lean: 0.09, seed: 51 } }));
  items.push(prop('grain-silo', 3.5, -3, { rotY: 0.4, options: { height: 25, radius: 5, seed: 61 } }));
  items.push(prop('farm-windmill', 22, 10, { rotY: 0.9, options: { height: 26, blades: 16, seed: 71 } }));
  placard(42.1, 12.2, BARN, 'Read the damage',
    'The house lost its roof and the wall facing the storm; the barn is still standing but leaning. That difference is how damage surveyors assign a rating after a tornado has gone — nobody measures the wind directly, so the wreckage IS the measurement. Look at the chart by the trucks.');

  // The house is torn from the end nearest the storm's track back to the end that stood.
  items.push(prop('wrecked-farmhouse', -6, 26, { rotY: -0.35, options: { width: 24, depth: 17, wallH: 10, seed: 44 } }));
  // Debris trailing from the funnel toward the farm.
  for (const [x, z, r, seed] of [[-26, 4, 13, 91], [-16, 12, 10, 92], [10, 30, 8, 93], [6, 12, 8, 94], [-36, -4, 14, 95]]) {
    items.push(prop('debris-field', x, z, { options: { radius: r, count: 24, seed } }));
  }
  items.push(activity(13.5, 18.2, {
    number: 2,
    title: 'Fly the debris',
    target: 'any plank in a debris field',
    rotY: facing(13.5, 18.2, ...HOUSE),
    accent: '#8a6a3c',
    steps: [
      ctrlStep('forever'),
      moveStep('move up by 1 feet', 1),
      moveStep('rotate 25 degrees', 1),
      ctrlStep('wait 0.1 seconds', 1),
      moveStep('move up by -0.6 feet', 1),
    ],
    tip: 'Up more than down, so it climbs while it tumbles. Swap the numbers around and you have something being sucked into the ground instead.',
  }));

  // --- 5. In front of it -------------------------------------------------------
  placard(-30.7, 43.4, FUNNEL, 'What you are looking at',
    'This is an EF4, and it is turning: watch the ribs. Nothing here can hurt you, so walk right up to it. The funnel is not made of dust — it is CLOUD. Air spiralling inward drops in pressure, the water in it condenses, and that is what turns the column white enough to see. The brown at the bottom is the only part that is dirt. If the pressure is not low enough to condense, a tornado is completely invisible until it picks something up.');
  items.push(activity(-38.5, 43.5, {
    number: 1,
    title: 'Speed the twister up',
    target: 'the tornado itself',
    rotY: facing(-38.5, 43.5, ...FUNNEL),
    accent: '#5b6270',
    steps: [
      ctrlStep('forever'),
      moveStep('rotate 0.6 degrees', 1),
    ],
    tip: 'This program is ALREADY running on it — click the funnel and choose Program to see it. Change 0.6 to 5 and it becomes a violent one. Try a negative number: real tornadoes in this hemisphere almost always turn one way.',
  }));

  // --- 6. The power line ----------------------------------------------------------
  // Snapped where the funnel crossed it. The poles nearest the tornado are broken and the far
  // ones are not -- a line of identical poles teaches nothing, a line that fails at one end
  // shows exactly how wide the damage path was.
  for (let i = 0; i < 7; i++) items.push(prop('power-pole', -88 - i * 1.5, -20 + i * 23, { rotY: Math.PI / 2 + 0.07, options: { height: 22, broken: i < 4, seed: 101 + i, ...(i > 3 && { wire: i === 4 ? 'down' : 23 }) } }));
  for (const [x, z, seed] of [[-77, 34, 121], [-70, 20, 122], [-101, 38, 123], [-64, 2, 124]]) items.push(prop('snapped-tree', x, z, { options: { height: 15, seed } }));
  placard(-72.3, 81.1, LINE, 'Where the path went',
    'The poles nearest the twister are snapped, and the ones further away still stand. Follow the line with your eyes and you can see how wide the path of the damage was. Look at the trees as well: the branches that are left all point the way the wind was going.');

  // --- 7. Where they come from --------------------------------------------------------
  items.push(model('thunderstorm-cutaway', -38.8, 139.1, { rotY: facing(-38.8, 139.1, ...STORM), scale: 1.15 }));
  items.push(model('hurricane-model', -57, 131, { rotY: facing(-57, 131, ...STORM) }));
  placard(-26.5, 131, STORM, 'Two kinds of storm',
    'A tornado hangs from a thunderstorm like this one. Warm, damp air rising fast is what builds the cloud, and as it cools its water vapor turns to droplets and ice, giving off heat that keeps it rising. A hurricane is a different storm altogether: often hundreds of miles across, drawing its energy from warm ocean water, with a calm eye in the middle and the strongest winds in the eyewall around it.');

  items.push(...browserStation(13, 96, { faceX: 0, faceZ: 96 }));

  // --- Landscape -----------------------------------------------------------
  // The theme's own ground is already gold, so the wheat only has to give it depth where a student
  // stands: big stands of it, kept off the path, off the boards and out of the way of the exhibits.
  const stops = [
    { title: 'Storm Chasers', icon: '🚙', view: [...CAR, 54, 50, 5], pin: [46, 54], via: [[14, 87]] },
    { title: 'Doppler Radar', icon: '📡', view: [...RADAR, 104, 26, 6], pin: [98, 24], via: [[40, 80], [66, 66]] },
    { title: 'The Leaning Barn', icon: '🏚️', view: [...BARN, 24, -14, 8], pin: [26, -12], via: [[74, 22]] },
    { title: 'Wrecked Farmhouse', icon: '🏠', view: [...HOUSE, -6, 26, 6], pin: [-4, 27], side: -1, via: [[50, 30]] },
    { title: 'The Twister', icon: '🌪️', view: [...FUNNEL, -42, -18, 22], pin: [TORNADO.x, TORNADO.z], via: [[6, 58]] },
    { title: 'The Power Line', icon: '⚡', view: [...LINE, -90, 36, 7], pin: [-90, 48], post: [-63.8, 76.1], via: [[-42, 64]] },
    { title: 'Inside a Storm', icon: '⛈️', view: [...STORM, -48, 135, 6], pin: [-46, 134], via: [[-46, 104]] },
  ];
  const line = [[0, 96], ...stops.flatMap((s) => [...(s.via || []), s.view.slice(0, 2)]), [0, 96]];
  const gap = (x, z, [ax, az], [bx, bz]) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
  };
  const things = items.filter((i) => !['supercell-base', 'rain-curtain', 'debris-field'].includes(i.prop)).map((i) => [i.x, i.z, i.prop === 'tornado-funnel' ? 22 : i.prop === 'wrecked-farmhouse' || i.prop === 'prairie-barn' ? 18 : i.model ? 11 : 6]);
  const sights = stops.map((s) => [s.view.slice(0, 2), s.pin]);
  let seed = 81;
  for (const [x, z, r] of [
    [-2, 66, 12], [-22, 80, 12], [54, 76, 14], [84, 74, 16], [112, 62, 18], [120, 6, 18], [92, -14, 18], [66, -34, 20], [24, -52, 22], [-14, -52, 18], [-84, -40, 22], [-116, 0, 18], [-118, 40, 18], [-126, 84, 18], [-104, 116, 18],
    [-76, 104, 15], [-70, 140, 16], [6, 128, 16], [36, 112, 18], [72, 102, 18], [34, 142, 18], [-6, 156, 16], [106, 100, 20], [-60, -70, 22], [56, -76, 24], [6, -88, 24], [102, -58, 24], [-110, -80, 24], [-34, 84, 9], [-6, 116, 9], [48, 28, 7], [-46, 26, 9],
  ]) {
    const clear = line.slice(1).every((b, i) => gap(x, z, line[i], b) > r + 4) && things.every(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) > r + tr - 1) && sights.every(([a, b]) => gap(x, z, a, b) > r + 1);
    seed += 1;
    if (clear) items.push(prop('wheat-patch', x, z, { options: { radius: r, count: r * 28, height: 3.5, seed } }));
  }
  for (const [x, z, s] of [[-26, 71, 111], [66, 78, 112], [90, 60, 113], [70, -8, 114], [-104, 62, 115], [48, -32, 116]]) items.push(prop('hay-bale', x, z, { rotY: s * 0.7, options: { radius: 2.4, width: 3.6, seed: s } }));

  return {
    theme: 'twister', spawn: { x: 0, z: 96, yaw: 0.2 }, items,
    trail: {
      surface: 'gravel', posts: 'timber', ground: '#c2a24e', loop: true, title: 'Twister Country', kiosk: [14, 103],
      features: [
        { x: TORNADO.x, z: TORNADO.z, r: 22, color: '#5d6573' }, { x: TORNADO.x, z: TORNADO.z, r: 9, color: '#363c47' },
        { x: 24, z: -14, w: 26, d: 18, turn: 0.62, color: '#a8402f' }, { x: -6, z: 26, w: 24, d: 17, turn: -0.35, color: '#f0e9d8' }, { x: 3.5, z: -3, r: 5, color: '#c3c9d0' },
      ],
      stops,
    },
  };
}
