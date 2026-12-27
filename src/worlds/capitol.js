import {
  prop, block, facing, ctrlStep, moveStep, lookStep, activity,
} from './kit.js';

// ---------------------------------------------------------------------------
// The U.S. Capitol
// ---------------------------------------------------------------------------

// The West Front, seen from the Mall, at a quarter of its real size.
//
// The lighting problem here is white marble against green lawn: white-on-white has no
// contrast of its own, so all the modelling has to come from SHADOW. Hence the `capitol`
// theme's cleanest, most neutral sun in the app (any warmth turns the whole building
// cream) and a high hemisphere fill, since a dome is a curved surface whose entire shaded
// half is lit by sky bounce alone.
const BUILDING_Z = -74;
const ROOF = 20; // the top of the building's walls, which is what the dome stands on

export default function capitolLayout() {
  const items = [];
  const SP = { x: 0, z: 150 };

  // Every sign faces the place its stop is seen from.
  const placard = (x, z, [vx, vz], options) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, vx, vz), options }));

  // The building and its dome. The dome is a SEPARATE object standing on the roof, so a student can
  // click and program it on its own.
  items.push(prop('capitol-west-front', 0, BUILDING_Z));
  items.push(prop('capitol-great-dome', 0, BUILDING_Z, { y: ROOF }));

  // The reflecting pool on the axis. A mirror doubles the height of whatever stands at the
  // end of it, which is why the Mall has one. Nothing stands on this line but the building.
  items.push(prop('reflecting-pool', 0, 78, { options: { length: 84, width: 24, seed: 17 } }));

  // --- 1. The Washington Monument -------------------------------------------------------------
  // Off the axis to the west so it can be seen alongside rather than behind. The colour change is real:
  // work stopped for 23 years over the Civil War and the marble they went back to never matched.
  const MONUMENT = [-30, 118];
  items.push(prop('washington-monument', -120, 96, { options: { height: 96, seed: 13 } }));
  placard(-41, 112, MONUMENT, {
    eyebrow: 'Look about a quarter of the way up', title: 'The Washington Monument', accent: '#d2cec2',
    body: 'The stone changes colour, and you can see the line from a mile off. Building stopped in 1854 when the money ran out, the Civil War came, and it stood as a stump for 23 years. When they finished it in 1884 the original quarry was gone and no other marble matched.',
  });

  // --- 2. The chamber, shown as a cutaway on the lawn since neither is enterable ------------------
  const CHAMBER = [-30, 62];
  items.push(prop('chamber-desks', -62, 30, { rotY: facing(-64, 30, ...CHAMBER) - 0.75, options: { rows: 5, seed: 19 } }));
  placard(-40.5, 58.5, CHAMBER, {
    eyebrow: 'A cutaway of the chamber', title: '435 and 100', accent: '#6b4a2c',
    body: 'The House has 435 voting members and the Senate 100 — two per state regardless of size, which is why Wyoming and California have the same Senate power. The desks face a rostrum, and members of the two parties sit on opposite sides of the centre aisle.',
  });

  // --- 3. The dome ------------------------------------------------------------------------------
  const DOME = [0, 29];
  placard(-7.6, 20.4, DOME, {
    eyebrow: 'Finished during the Civil War', title: 'The dome', accent: '#8a8578',
    body: 'Nearly nine million pounds of cast iron, built in rings and bolted together. Lincoln insisted the work continue through the war — "if people see the Capitol going on, it is a sign we intend the Union shall go on". It is not a hemisphere: it is markedly taller than it is wide, which is what separates it from every state house that copied it.',
  });
  placard(-2.4, 18, DOME, {
    eyebrow: 'On top, 19ft of bronze', title: 'The Statue of Freedom', accent: '#6e6a52',
    body: 'She wears a feathered helmet, not a liberty cap. Jefferson Davis — then Secretary of War, later president of the Confederacy — objected to the cap because it was the Roman symbol of a freed slave, and had it changed. The statue was cast by Philip Reid, who was himself enslaved.',
  });
  items.push(
    activity(-19, 15, {
      number: 1, rotY: facing(-19, 15, ...DOME), accent: '#8a8578',
      title: 'Raise the dome into place',
      target: 'Click the dome (not the building) → Program.',
      steps: [
        moveStep('move up by 30 feet'),
        ctrlStep('repeat 20 times'),
        moveStep('move up by -1.5 feet', 1),
        ctrlStep('wait 0.12 seconds', 1),
        lookStep('say the union shall go on'),
      ],
      tip: 'Lift it clear, then lower it onto the building a foot and a half at a time. The real dome went up in cast-iron rings hoisted by a derrick standing inside it, right through the Civil War — Lincoln insisted the work carry on. The dome and the building are separate objects here, which is why you can move one without the other.',
    }),
  );
  for (const [x, seed] of [[-27, 29], [27, 31]]) items.push(prop('capitol-flag-pole', x, -1, { options: { height: 28, seed } }));

  // --- 4. Statuary -- every state sends two ---------------------------------------------------------
  // Two ranks in an arc, all facing the place they are read from, with a clear lawn in front of them:
  // activity 2 marches one of them sixteen feet out onto it.
  const STATUES = [30, 62];
  const toward = Math.atan2(34, -32);
  [[-0.4, 32], [-0.24, 33], [-0.08, 33.5], [0.08, 33.5], [0.24, 33], [0.4, 32]].forEach(([turn, away], i) => {
    const x = STATUES[0] + Math.sin(toward + turn) * away;
    const z = STATUES[1] + Math.cos(toward + turn) * away;
    items.push(prop('statuary-figure', x, z, { rotY: facing(x, z, ...STATUES), options: { height: 12 + (i % 2), seed: 60 + i * 5, robe: i % 2 === 0 } }));
  });
  placard(38.4, 57.2, STATUES, {
    eyebrow: 'Two from every state', title: 'Statuary Hall', accent: '#6e6a52',
    body: 'Each state chooses two people to stand in the Capitol, and can swap them. States have been changing theirs — several have replaced Confederate figures since 2020. Who a place decides to put on a plinth is a live argument, not settled history.',
  });
  items.push(
    activity(44, 66, {
      number: 2, rotY: facing(44, 66, ...STATUES), accent: '#6e6a52',
      title: 'Send a statue on tour',
      target: 'Click any bronze statue → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('move forward 16 feet', 1), ctrlStep('wait 2 seconds', 1),
        moveStep('rotate 180 degrees', 1),
        moveStep('move forward 16 feet', 1), ctrlStep('wait 2 seconds', 1),
        moveStep('rotate 180 degrees', 1),
      ],
      tip: 'States really do swap theirs — several have been replaced in the last few years. Try changing the colour too: these are bronze, and bronze goes green outdoors, which is exactly what happened to the Statue of Liberty.',
    }),
  );

  // --- 5. The pool, and the geese who really do live on it ----------------------------------------------
  // Each swims a long oval for ever. Eighteen short glides and turns make a half circle four feet in radius.
  const uTurn = () => block('repeat', { count: 18 }, [block('glide', { feet: 0.698, seconds: 0.4, ease: 'straight' }), block('rotate', { degrees: 10 })]);
  [[4, 58, 0], [6, 73, 0], [-4, 98, Math.PI]].forEach(([x, z, rotY]) => {
    items.push(prop('canada-goose', x, z, {
      y: 0.9, rotY, homeFromRecord: true, options: { pose: 'swim', seed: 40 + z },
      program: [block('forever', {}, [
        block('glide', { feet: 40, seconds: 26, ease: 'straight' }), uTurn(),
        block('glide', { feet: 40, seconds: 26, ease: 'straight' }), uTurn(),
      ])],
    }));
  });

  // --- The Mall -----------------------------------------------------------
  // Elms in rows, which is what the Mall actually is: a formal allee, not scattered trees. The rows stand
  // back from the axis so that both wings can be seen from the far end of the pool.
  const elm = (x, z, i) => items.push(prop('shade-tree', x, z, { options: { height: 26 + (i % 3) * 3, seed: 300 + i * 7, leafColor: 0x4e7a3a } }));
  [[-60, 142], [-82, 136], [-58, 88], [-80, 76], [-100, 62], [-104, 134]].forEach(([x, z], i) => elm(x, z, i));
  [[60, 138], [62, 114], [64, 90], [84, 126], [86, 102], [86, 76], [104, 54], [106, 88]].forEach(([x, z], i) => elm(x, z, i + 8));
  for (const [x, z] of [[-16.6, 98], [16.6, 98], [-16.6, 71], [16.6, 71]]) items.push(prop('bench', x, z, { rotY: facing(x, z, 0, z), options: { length: 5 } }));
  for (const [x, z, i] of [[-17, 86, 0], [17, 86, 1], [-17, 56, 2], [17, 56, 3]]) items.push(prop('lamp-post', x, z, { options: { height: 12, seed: 400 + i, lit: false } }));
  items.push(prop('flower-bed', -26, -8, { options: { width: 14, depth: 5, seed: 601 } }));
  items.push(prop('flower-bed', 26, -8, { options: { width: 14, depth: 5, seed: 603 } }));

  return {
    theme: 'capitol', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'gravel', loop: true, ground: '#9dbb7c',
      features: [
        { x: 0, z: 78, w: 27, d: 87, color: '#86b4d2' },
        { x: 0, z: -72, w: 150, d: 50, color: '#efece2' }, { x: -74, z: -74, w: 39, d: 60, color: '#efece2' }, { x: 74, z: -74, w: 39, d: 60, color: '#efece2' },
        { x: 0, z: BUILDING_Z, r: 19, color: '#cfcabb' },
        { x: -120, z: 96, r: 13, color: '#efece2' },
        { x: -64, z: 30, r: 24, color: '#c9a57e' },
      ],
      via: [[11, 127], [2.4, 133]],
      stops: [
        { title: 'Washington Monument', icon: '🗼', view: [...MONUMENT, -120, 96, 44], via: [[1.4, 135], [-6, 127]], side: 1 },
        { title: 'The Chamber', icon: '⚖️', view: [...CHAMBER, -64, 30, 3], via: [[-24, 104], [-24, 76]], side: 1 },
        { title: 'The Great Dome', icon: '🏛️', view: [...DOME, 0, BUILDING_Z, 32], via: [[-22, 48], [-19, 34]], side: 1 },
        { title: 'Statuary Hall', icon: '🗽', view: [...STATUES, 62, 30, 6], via: [[18, 33], [23, 46]], post: [32.5, 50.5] },
        { title: 'The Reflecting Pool', icon: '🦢', view: [18.5, 122, -1, 60, 6], via: [[25, 76], [28.5, 104], [25, 118]], side: 1 },
      ],
    },
  };
}
