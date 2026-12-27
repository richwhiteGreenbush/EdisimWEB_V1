import {
  prop, facing, ctrlStep, moveStep, activity,
} from './kit.js';

// ---------------------------------------------------------------------------
// The Delta River Boat
// ---------------------------------------------------------------------------

// A sternwheel packet at a Mississippi landing, about 1870, at golden hour.
//
// The boat IS the world; everything else gives it somewhere to be. So it is built at close
// to true size -- a middling packet was around 180ft and this one is 130 -- and it is the
// one object a student is meant to walk the whole length of. Nothing tall stands between it and the
// place they arrive: the trail goes along the bank from her chimneys to her wheel.
export default function deltaLayout() {
  const items = [];
  const SP = { x: 0, z: 88 };
  const placard = (x, z, [vx, vz], options) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, vx, vz), options }));

  // --- The river ----------------------------------------------------------
  // Wide, and running across the world rather than away from it, so the boat is seen
  // broadside -- which is the only angle that shows a sternwheeler what it is. It has room to the west for
  // activity 1, which takes her ninety feet downriver.
  items.push(prop('water-body', 0, -52, { options: { width: 390, depth: 134, seed: 23, shore: false } }));

  // --- The boat -----------------------------------------------------------
  // y: -3 sinks the hull INTO the river. Seated on the terrain like every other prop, the
  // boat's flat bottom sat a clear foot above the water plane and the whole 45ft steamer
  // read as hovering -- which the wide overhanging guards only made worse, since from the
  // bank you then see straight under them. A packet drew about four feet loaded, and
  // putting that four feet below the surface is what makes it float rather than hover.
  items.push(prop('paddle-steamer', -4, -30, { y: -3, rotY: -1.45, options: { length: 130, name: 'DELTA QUEEN', seed: 5 } }));

  // --- 1. The swamp ----------------------------------------------------------
  // Cypress behind the levee, on both sides, and never across the middle.
  const SWAMP = [-26, 70];
  const cypress = [
    [-58, 60, 44], [-72, 42, 38], [-50, 78, 40], [-84, 66, 34], [-62, 92, 36],
    [64, 70, 42], [104, 40, 36], [48, 84, 38], [92, 72, 34], [66, 100, 36],
    [-96, 88, 30], [116, 66, 32],
  ];
  cypress.forEach(([x, z, h], i) => {
    items.push(prop('cypress-tree', x, z, { options: { height: h, seed: 200 + i * 11, moss: i % 4 !== 0 } }));
  });
  placard(-34.6, 65, SWAMP, {
    eyebrow: 'Not a moss, and not a parasite', title: 'Spanish moss', accent: '#9a9a7c',
    body: 'It is an air plant, related to the pineapple. It takes nothing from the tree — it only sits there, living on rain and dust. It is not Spanish either: French settlers called it "Spanish beard" as an insult, and the Spanish called it "French hair" straight back.',
  });

  // --- 2. The chimneys ----------------------------------------------------------
  const CHIMNEYS = [-37, 24];
  placard(-41.5, 15.6, CHIMNEYS, {
    eyebrow: 'Look how tall they are', title: 'The chimneys', accent: '#33312c',
    body: 'Not decoration: the height is what makes the draught that keeps the fires hot enough. They stand forward because the boilers are forward and the engines are aft, driving the wheel through long pitman arms. The fluted crowns were the one place an owner could show off.',
  });

  // --- 3. The landing --------------------------------------------------------
  const LANDING = [0, 58];
  items.push(prop('levee-landing', 0, 22, { options: { width: 50, seed: 17 } }));
  items.push(prop('cotton-bales', -20, 40, { rotY: 0.3, options: { count: 15, seed: 11 } }));
  items.push(prop('cotton-bales', 25, 41, { rotY: -0.4, options: { count: 10, seed: 13 } }));
  placard(-6.2, 50, LANDING, {
    eyebrow: 'What the boat came for', title: 'Cotton', accent: '#bdb096',
    body: 'A bale weighed about 500lb and a big packet carried thousands. The whole river economy ran on it, and before 1865 that economy ran on enslaved labour — the boats, the landings and the bales are all part of that history and cannot honestly be shown without it.',
  });
  items.push(
    activity(17, 48.5, {
      number: 1, rotY: facing(17, 48.5, ...LANDING), accent: '#9a3226',
      title: 'Cast off and head downriver',
      target: 'Click the steamboat → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('glide 90 feet over 12 seconds', 1),
        moveStep('go back to start', 1),
        ctrlStep('wait 2 seconds', 1),
      ],
      tip: 'Now compare the two movement blocks. "move forward" jumps the whole distance at once; "glide" spreads it over the seconds you give it, so a boat this size stops teleporting and starts steaming. Downstream a packet made 15 mph and upstream barely 5 — try 12 seconds one way and 36 the other.',
    }),
  );

  // --- 4. The wheel ----------------------------------------------------------
  const WHEEL = [47, 20];
  placard(43.6, 11.4, WHEEL, {
    eyebrow: 'A sternwheel packet on the Mississippi, about 1870', title: 'Why the wheel is at the back', accent: '#9a3226',
    body: 'A sidewheeler is faster and turns better; a sternwheeler is narrower and can work water a sidewheeler cannot. On the upper Mississippi that mattered more than speed. These boats drew about four feet loaded — the old joke was that they could run on a heavy dew.',
  });

  // --- 5. Mark twain, and the pirogues ---------------------------------------------
  // Both lie along the bank with twenty clear feet of water ahead of them, which is what activity 2 uses.
  const DEPTH = [86, 30];
  items.push(prop('pirogue', 79, 9, { rotY: Math.PI / 2, options: { length: 14, seed: 29 } }));
  items.push(prop('pirogue', 104, 1, { rotY: -Math.PI / 2 - 0.2, options: { length: 12, seed: 31 } }));
  items.push(prop('channel-marker', 95, -9, { options: { height: 14, red: false, seed: 33 } }));
  items.push(prop('channel-marker', -78, 2, { options: { height: 15, red: true, seed: 31 } }));
  placard(90.4, 20.6, DEPTH, {
    eyebrow: 'Mark twain', title: 'Two fathoms', accent: '#5f5040',
    body: 'A leadsman swung a weighted line and called the depth. "Mark twain" meant two fathoms — twelve feet — just enough water to be safe. Samuel Clemens was a licensed river pilot before he was a writer, and took the call for his pen name.',
  });
  items.push(
    activity(74, 21, {
      number: 2, rotY: facing(74, 21, ...DEPTH), accent: '#6b5842',
      title: 'Pole the pirogue across',
      target: 'Click one of the little dug-out boats → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('move forward 20 feet', 1), ctrlStep('wait 2 seconds', 1),
        moveStep('rotate 180 degrees', 1),
        moveStep('move forward 20 feet', 1), ctrlStep('wait 2 seconds', 1),
        moveStep('rotate 180 degrees', 1),
      ],
      tip: 'A pirogue is dug from a single cypress log and draws a few inches, so it goes where the steamboat cannot. Because move forward follows the way it points, you can give it four sides instead of two: repeat 4 times holding move forward and rotate 90 degrees.',
    }),
  );

  // --- The bank ----------------------------------------------------------------
  items.push(prop('reed-bed', -60, 16, { options: { radius: 9, count: 100, seed: 37 } }));
  items.push(prop('reed-bed', -16, 13, { options: { radius: 5, count: 40, seed: 39 } }));
  items.push(prop('reed-bed', 64, 13, { options: { radius: 6, count: 60, seed: 41 } }));
  items.push(prop('reed-bed', 122, 14, { options: { radius: 9, count: 90, seed: 43 } }));
  items.push(prop('moon-rocks', -84, 14, { options: { count: 8, spread: 11, colors: [0x7d7466, 0x5f5a4e, 0x8e8778], seed: 501 } }));
  items.push(prop('wildflowers', -14, 100, { options: { radius: 8, count: 110, seed: 601 } }));
  items.push(prop('wildflowers', 34, 60, { options: { radius: 7, count: 90, seed: 603 } }));
  [[-40, 104], [32, 104], [40, 66]].forEach(([x, z], i) => {
    items.push(prop('shade-tree', x, z, { options: { height: 24 + (i % 2) * 5, seed: 400 + i * 7, leafColor: 0x5e8040 } }));
  });
  items.push(prop('bench', -10, 66, { rotY: facing(-10, 66, -6, 0), options: { length: 5 } }));

  return {
    theme: 'delta', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'soil', ground: '#b5b56e',
      features: [
        { x: 0, z: -52, w: 390, d: 134, color: '#7fb0b6' },
        { x: -4, z: -30, w: 128, d: 34, turn: -0.12, color: '#f3ead6' }, { x: 56, z: -37, w: 26, d: 26, turn: -0.12, color: '#c0453a' },
        { x: 0, z: 26, w: 48, d: 34, color: '#a08358' },
        { x: -70, z: 68, r: 30, color: '#7f9a55' }, { x: 84, z: 76, r: 34, color: '#7f9a55' },
      ],
      stops: [
        { title: 'The Cypress Swamp', icon: '🌳', view: [...SWAMP, -66, 62, 15], via: [[-13, 85]], side: 1 },
        { title: 'The Chimneys', icon: '🔥', view: [...CHIMNEYS, -38, -26, 24], via: [[-27, 54], [-37, 40]], side: 1 },
        { title: 'The Cotton Landing', icon: '☁️', view: [...LANDING, -3, -30, 14], via: [[-39, 32], [-37, 47], [-22, 59]], post: [7.6, 49.4] },
        { title: 'The Paddle Wheel', icon: '🎡', view: [...WHEEL, 54, -37, 11], via: [[14, 60], [34, 56], [44, 40]], side: 1 },
        { title: 'Mark Twain', icon: '📏', view: [...DEPTH, 92, -8, 5], via: [[52, 34], [70, 36]], side: 1 },
      ],
    },
  };
}
