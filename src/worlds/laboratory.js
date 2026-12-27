import { LAB_SPOTS } from '../props/LabBuildingProps.js';
import { prop, model, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// The Laboratory (per Rich, 2026-11-28)
// ---------------------------------------------------------------------------

// A walk-in school science laboratory (src/props/LabBuildingProps.js) with chemistry and physics
// apparatus on its benches and floor (src/props/LabEquipmentProps.js). Every piece of equipment is
// also a Model Database card (src/models/catalogLab.js), so a student can place more of it anywhere.
//
// The building stands at the origin facing +Z; the spawn is 74ft out on its axis, where the whole
// 90ft facade and the open door sit inside the ~51 degree half-frame (the building helper measured
// it). Bench tools are a few inches tall at true size, so they stand on the back-row islands
// enlarged by the record's scale, and the welcome board says so; the front-row islands are left
// clear for a student's own experiments. Positions come from the building's own LAB_SPOTS. The trail goes
// in at the door, down the east wall, and back along the aisle between the two rows, one bench at a time.
export default function laboratoryLayout() {
  const items = [];
  const SP = { x: 0, z: 74 };
  // Where each bench is read from: the middle of the aisle in front of it.
  const VIEWS = {
    safety: [31, 21, 41.8, 23.5, 4],
    track: [33.5, -5, 42.7, -5.1, 3.8],
    hood: [32.5, -20, 41.8, -22, 4.6],
    waves: [26.5, -2.9, 26.5, -11.7, 4.2],
    spin: [9.5, -2.9, 9.5, -11.7, 4.2],
    drop: [-9.5, -2.9, -9.5, -11.7, 4.2],
    heat: [-26.5, -2.9, -26.5, -11.7, 4.2],
    spark: [-13, 9.5, -22, 17, 4.6],
  };
  const B = LAB_SPOTS;
  const at = (label) => B.bench.find((s) => s.label === label) || B.floor.find((s) => s.label === label);
  const onBench = (name, label, scale, extra = {}) => {
    const s = at(label);
    items.push(prop(name, s.x, s.z, { y: B.benchTop, rotY: s.yaw, scale, ...extra }));
  };
  const onFloor = (name, label, scale = 1, extra = {}) => {
    const s = at(label);
    items.push(prop(name, s.x, s.z, { rotY: s.yaw, scale, ...extra }));
  };

  items.push(prop('lab-building', 0, 0, { options: { seed: 31, lights: 3 } }));

  // Chemistry on the west islands, physics on the east ones.
  onBench('lab-bunsen-burner', 'island back row far west, middle', 2.5);
  onBench('lab-test-tube-rack', 'island back row far west, aisle end', 2.5, { objectName: 'tubes' });
  onBench('lab-titration-stand', 'island back row west, middle', 1.5);
  onBench('lab-hot-plate-stirrer', 'island back row west, aisle end', 2);
  onBench('lab-centrifuge', 'island back row east, middle', 1.6, { objectName: 'centrifuge' });
  onBench('lab-electromagnet', 'island back row east, aisle end', 2.5);
  onBench('lab-hookes-law', 'island back row far east, middle', 1.5);
  onBench('lab-ripple-tank', 'island back row far east, aisle end', 1);
  // The air track is 7ft long, so it runs along the east wall bench between that bench's two spots.
  const e1 = at('east wall bench, back');
  const e2 = at('east wall bench, front');
  items.push(prop('lab-air-track', e1.x, (e1.z + e2.z) / 2, { y: B.benchTop, rotY: e1.yaw }));
  onFloor('lab-fume-hood', 'against the east wall, back corner (a fume hood)');
  onFloor('lab-safety-station', 'against the east wall, by the door (a safety station)');
  onFloor('lab-oscilloscope', 'open floor, east, near the door');

  // One placard per stop. It stands beside its bench, in the gap at the end of the island, so nothing
  // comes between the student and the tools.
  const placard = (x, z, view, eyebrow, title, body, accent) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, ...VIEWS[view]), options: { eyebrow, title, body, accent } }));
  placard(-21.6, -8.4, 'heat', 'Chemistry', 'Heat and colour',
    'A Bunsen burner heats the beaker on the tripod: open its air hole for a hotter, blue flame. The test tubes hold an indicator, red in acid and purple in alkali.', '#e0455f');
  placard(-4.6, -8.4, 'drop', 'Chemistry', 'Drop by drop',
    'In a titration the burette adds liquid one drop at a time until the colour changes. The hot plate stirs its beaker with a spinning magnet that never touches the liquid.', '#f2a541');
  placard(4.6, -8.4, 'spin', 'Physics', 'Spin and attract',
    'A centrifuge spins tubes so the denser part settles to the bottom, and its lid stays shut while it spins. An electromagnet is a coil of wire round iron: switch on the current and it picks up paper clips.', '#3d8bf2');
  placard(21.6, -8.4, 'waves', 'Physics', 'Forces and waves',
    'Double the weight on the spring and it stretches twice as far: Hooke\'s law. In the ripple tank two sets of waves overlap into a pattern: interference.', '#8a5cf5');

  placard(39.2, 28, 'safety', 'Before you start', 'Know where this is',
    'Green signs mark safety equipment and red signs mark fire equipment. If a chemical gets in your eyes, rinse them at the eyewash for at least 15 minutes and tell an adult.', '#2f9e5b');
  placard(40.2, -10.4, 'track', 'Physics', 'Almost no friction',
    'Air blown out of tiny holes floats the gliders. When the moving one hits an identical one standing still, the first stops and the second moves off at almost the same speed.', '#1aa79c');
  placard(37.6, -25.8, 'hood', 'Chemistry', 'It pulls the fumes away',
    'A fan draws air in through the front and out up the duct, so fumes are carried away from the person working. The glass sash is a shield: work with it as low as you can.', '#e0455f');

  // The open floor by the door, where there is room for something as tall as a grown-up.
  const spark = at('open floor, west, near the door');
  items.push(model('van-de-graaff', spark.x, spark.z, { y: B.inside.floor, rotY: facing(spark.x, spark.z, ...VIEWS.spark) }));
  placard(-14.8, 21.5, 'spark', 'Physics', 'A Van de Graaff generator',
    'A moving rubber belt carries electric charge up the column to the metal dome. Like charges push each other apart, so the charge spreads out over the outside of the dome.', '#f2c230');

  // The two challenges stand behind the island they are about, past the end where the way is clear.
  items.push(activity(18.6, -16.6, {
    y: B.inside.floor,
    number: 1, title: 'Spin the centrifuge', target: 'The centrifuge, on the purple bench in front of you',
    steps: [ctrlStep('forever'), moveStep('rotate 15 degrees', 1)],
    tip: 'Click the centrifuge, press Program and snap these together. A real centrifuge spins thousands of times a minute.',
    rotY: facing(18.6, -16.6, ...VIEWS.spin), accent: '#3d8bf2',
  }));
  items.push(activity(-17.4, -16.6, {
    y: B.inside.floor,
    number: 2, title: 'Indicator colours', target: 'The test tube rack, on the bench in front of you',
    steps: [ctrlStep('repeat 3 times'), lookStep('change color to red', 1), ctrlStep('wait 1 seconds', 1), lookStep('change color to purple', 1), ctrlStep('wait 1 seconds', 1)],
    tip: 'Red for acid, purple for alkali: that is what universal indicator does. Can you add green for neutral?',
    rotY: facing(-17.4, -16.6, ...VIEWS.heat), accent: '#e0455f',
  }));

  // Outside: the welcome board to the left of the door, and trees that frame the building.
  items.push(prop('welcome-board', -21, 43, {
    rotY: facing(-21, 43, -4, 58),
    options: {
      eyebrow: '🧪  THE LABORATORY',
      lead: 'Step inside and explore',
      lines: ['Chemistry and', 'physics experiments!'],
      footnote: 'The bench tools are shown bigger than life so you can see them. Click any of them to program it.',
    },
  }));
  items.push(...browserStation(15, 56, { faceX: SP.x, faceZ: SP.z }));
  for (const [kind, x, z, height, seed] of [
    ['shade-tree', -72, 30, 24, 3], ['flowering-tree', -66, 62, 16, 5], ['conifer-tree', -80, -24, 26, 7],
    ['shade-tree', 74, 24, 22, 9], ['flowering-tree', 66, 60, 15, 11], ['conifer-tree', 82, -30, 25, 13],
  ]) items.push(prop(kind, x, z, { options: { height, seed } }));

  // The floor is tiled and the aisles lead, so no path is laid over it.
  const { x0, x1, z0, floor } = B.inside;
  const trail = {
    surface: false,
    posts: 'metal',
    floorAt: (x, z) => (x > x0 && x < x1 && z > z0 && z < B.door.z ? floor : 0),
    ground: '#b7d79a',
    features: [
      { x: 0, z: 0, w: 91, d: 61, color: '#f1f2ee' },
      { x: 0, z: 36, w: 20, d: 11, color: '#c9ccd0' },
      ...B.bench.filter((s) => /, middle$/.test(s.label) && /^island/.test(s.label)).map((s) => ({
        x: s.x, z: s.z, w: 12, d: 5, color: /back/.test(s.label) ? (s.x < 0 ? '#f2a541' : '#8a5cf5') : '#9fb6c6',
      })),
    ],
    loop: true,
    via: [[0, 24], [0, 44]],
    stops: [
      { title: 'Safety First', icon: '🥽', view: VIEWS.safety, via: [[0, 44], [0, 27], [6, 22.5]], post: [39.5, 16.5] },
      { title: 'The Air Track', icon: '💨', view: VIEWS.track, via: [[33.5, 10], [37, 2]], post: [40.2, 0.6] },
      { title: 'The Fume Hood', icon: '🧪', view: VIEWS.hood, via: [[36.4, -11], [36.4, -17]], post: [40.6, -15.2] },
      { title: 'Forces and Waves', icon: '🌊', view: VIEWS.waves, via: [[36.4, -17], [36.4, -8]], post: [31.6, -16.4] },
      { title: 'Spin and Attract', icon: '🧲', view: VIEWS.spin, post: [3.2, -15.6] },
      { title: 'Drop by Drop', icon: '💧', view: VIEWS.drop, post: [-3.2, -15.6] },
      { title: 'Heat and Colour', icon: '🔥', view: VIEWS.heat, via: [[-18, -3.4]], post: [-33.6, -15.6] },
      { title: 'Van de Graaff', icon: '⚡', view: VIEWS.spark, via: [[-21.8, -3.8], [-19.5, 0.5], [-19.5, 6]], post: [-25.3, 9.4] },
    ],
  };

  return { theme: 'laboratory', spawn: { ...SP, yaw: 0 }, items, trail };
}
