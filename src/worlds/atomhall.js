import {
  TANK, GAUGE, SUBSTANCES, RADIUS_PM_PER_FOOT, EN_FEET_PER_UNIT, MOLECULE_SCALE, SALT, SALT_SCALE,
  particleHomes, particleWalls, enlargement, ionsInSaltGrain, elementBySymbol, towerHeight, TREND_EN,
} from '../props/AtomModel.js';
import {
  radiusButton, electronegativityButton, thermostatProgram, thermometerProgram, particleProgram,
  BOARD_STEPS as ATOM_BOARDS,
} from '../props/AtomPrograms.js';
import { AH, THERMOMETER_COLUMN_X } from '../props/AtomProps.js';
import { prop, model, facing, ctrlStep, lookStep, mathStep, activity, browserStation } from './kit.js';

export default function atomHallLayout() {
  const items = [];
  // THE SPAWN IS AT THE HELIUM CORNER, LOOKING TOWARD FRANCIUM, because atomic radius grows down and
  // to the left: from here the smallest atoms are at your feet and the city climbs away from you,
  // so every tower can be seen. From the usual place in front of the table's bottom edge the
  // tallest row hides all the others.
  const SP = { x: 147, z: -89, yaw: 2.2 };
  // Where each part of the hall is read from. None of them is on the table: nothing but the city stands there.
  const VIEWS = {
    helium: [120, -84, 40, -22, 9],
    shells: [146, -44, 168, -44, 5],
    tank: [137.5, 18, 165, 18, 8],
    garden: [67, 76, 67, 110, 6],
    salt: [-6, 77, -6, 118, 14],
    rings: [-86, 75.5, -78, 118, 14],
    francium: [-148, 74, -60, 30, 10],
    build: [-34, -72, -34, -90, 4.6],
  };
  const AT = Object.fromEntries(Object.entries(VIEWS).map(([name, [x, z]]) => [name, [x, z]])); // the spot alone
  const placard = (x, z, tx, tz, eyebrow, title, body, accent) => {
    items.push(prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, body, accent, width: 3.4, height: 4.2 } }));
  };
  const blocks = (x, z, tx, tz, number, title, steps, caption, accent) => {
    items.push(prop('block-board', x, z, { rotY: facing(x, z, tx, tz), options: { number, title, steps, caption, accent } }));
  };
  const button = (x, z, tx, tz, label, program, color) => {
    items.push(prop('ah-trend-button', x, z, {
      rotY: facing(x, z, tx, tz),
      options: { label, subtitle: 'Click the green arrow above me', color },
      program,
      programIdle: true,
    }));
  };

  items.push(prop('ah-hall-ring', 0, 0));
  items.push(prop('ah-table-floor', 0, 0));
  items.push(prop('ah-skyline', 0, 0));

  // --- arrival: the helium corner ---------------------------------------------
  const cs = elementBySymbol('Cs');
  const fluorine = elementBySymbol('F');
  items.push(prop('welcome-board', 151, -56, {
    rotY: facing(151, -56, SP.x, SP.z),
    options: {
      eyebrow: 'ATOM HALL',
      lead: 'The periodic table, built as a city you can walk through.',
      lines: ['A tower’s height is a number about its atom.', 'Walk the streets. Read the shopfronts.'],
      footnote: `Now: atomic radius. 1 ft of tower = ${RADIUS_PM_PER_FOOT} picometres, measured from the ground.`,
    },
  }));
  items.push(...browserStation(130, -98, {
    faceX: SP.x, faceZ: SP.z, url: 'https://edusim3dweb.com/worlds/world.php?slug=atom-hall#lesson-card',
  }));
  items.push(prop('ah-table-map', 90, -88, {
    rotY: facing(90, -88, ...AT.helium),
    options: {
      here: 'He',
      title: 'You are at helium, the top right corner',
      note: 'Look across the city toward francium, bottom left. That is the printed table seen from this corner.',
    },
  }));
  button(113, -73.5, ...AT.helium, 'ATOMIC RADIUS', radiusButton(), AH.skyline);
  button(106.5, -82, ...AT.helium, 'ELECTRONEGATIVITY', electronegativityButton(), AH.trend);

  // --- the francium corner ----------------------------------------------------
  // Electronegativity runs the other way, so its best view is from the opposite corner.
  items.push(prop('ah-table-map', -118, 83.5, {
    rotY: facing(-118, 83.5, ...AT.francium),
    options: {
      here: 'Fr',
      title: 'You are at francium, the bottom left corner',
      note: 'Press ELECTRONEGATIVITY, then look across toward fluorine at the top right.',
    },
  }));
  button(-137.5, 63.5, ...AT.francium, 'ATOMIC RADIUS', radiusButton(), AH.skyline);
  button(-136.4, 77.6, ...AT.francium, 'ELECTRONEGATIVITY', electronegativityButton(), AH.trend);
  placard(-142.4, 61.2, ...AT.francium, 'THE SECOND TREND', 'Electronegativity',
    `How hard an atom pulls on the electrons in a bond. Fluorine is the strongest at ${fluorine.en}, at ${Math.round(towerHeight(fluorine, TREND_EN))} ft. Cesium manages ${cs.en}. 1 unit is ${EN_FEET_PER_UNIT} ft of tower.`, AH.trend);
  placard(-137.3, 58.3, ...AT.francium, 'A DARK STUMP MEANS', 'No value, not zero',
    'He, Ne, Ar and Rn have no Pauling value, since they hardly ever bond. Past curium nobody has made enough atoms to measure.', AH.trend);

  // --- why the trends run the way they do, at the head of the east avenue, beside the atom they are about ---
  items.push(model('carbon-atom', 163, -47.4, { rotY: facing(163, -47.4, ...AT.shells), scale: 1.35 }));
  items.push(model('electron-orbitals', 169, -35, { rotY: facing(169, -35, ...AT.shells), square: true }));
  placard(157.1, -49.7, ...AT.shells, 'WHY DOWN IS BIGGER', 'New shells',
    `Each period adds a new shell of electrons, further out. Lithium is ${elementBySymbol('Li').radius} pm, cesium ${cs.radius} pm.`, AH.skyline);
  placard(160.5, -30, ...AT.shells, 'WHY ACROSS IS SMALLER', 'More pull, same shell',
    `Across a period the nucleus gains protons and the shell stays the same, so it is pulled in. Lithium is ${elementBySymbol('Li').radius} pm, fluorine ${fluorine.radius} pm.`, AH.skyline);

  // --- the states-of-matter lab, down the east avenue -----------------------------
  const LAB = { x: 165, z: 18 };
  const toward = { x: 136, z: 18 };
  const yaw = facing(LAB.x, LAB.z, toward.x, toward.z);
  const across = { x: Math.cos(yaw), z: -Math.sin(yaw) };
  const deep = { x: Math.sin(yaw), z: Math.cos(yaw) };
  const local = (x, z) => ({ x: LAB.x + across.x * x + deep.x * z, z: LAB.z + across.z * x + deep.z * z });
  items.push(prop('ah-tank', LAB.x, LAB.z, { rotY: yaw }));
  {
    // Sharing before reading: a program's start order is record order, so the thermostat comes
    // first, then the thermometer that reads it, then the particles that read the thermometer.
    const t = local(-10.5, 3);
    items.push(prop('ah-thermostat', t.x, t.z, { rotY: yaw, program: thermostatProgram() }));
    const g = local(11, 0);
    items.push(prop('ah-thermometer', g.x, g.z, { rotY: yaw }));
    const c = local(11 + THERMOMETER_COLUMN_X, 0.5);
    items.push(prop('ah-thermometer-column', c.x, c.z, {
      y: -GAUGE.full, absoluteY: true, rotY: yaw, program: thermometerProgram(), homeFromRecord: true,
    }));
  }
  for (const home of particleHomes()) {
    const at = local(home.x, home.z);
    items.push(prop('ah-particle', at.x, at.z, {
      y: TANK.floorY + home.y,
      absoluteY: true,
      // A prop's forward is its +Z. A quarter turn lays that along the tank's width.
      rotY: yaw + Math.PI / 2,
      program: particleProgram(particleWalls(home)),
      homeFromRecord: true,
      programQuiet: true,
    }));
  }
  {
    const at = local(-19, 4);
    items.push(prop('ah-burner', at.x, at.z, { rotY: yaw }));
  }
  {
    const a = local(-20, -0.5);
    blocks(a.x, a.z, toward.x, toward.z - 18, 1, 'The thermostat owns the number', ATOM_BOARDS.thermostat(),
      'Click the thermostat, press Program, change a green number.', AH.tank);
    const b = local(19, -0.5);
    blocks(b.x, b.z, toward.x, toward.z + 16, 2, 'Temperature becomes speed', ATOM_BOARDS.law(),
      'This is in the thermometer. Click the red column to open it.', AH.tank);
  }
  placard(153, 35.5, ...AT.tank, 'WHAT IS REALLY THERE', 'This is a model',
    'A rule says when these particles melt. Real ones have forces between them: they break free when moving fast enough. Heavier ones also move slower at the same temperature.', AH.tank);
  placard(154, 1.2, ...AT.tank, 'LOOK AT THE COLOUR', 'The particles never change',
    'A particle of water is the same particle in ice and in steam. All that changes is how it moves.', AH.tank);

  // The challenges stand round the tank, two on each side of the student, because every one of them is
  // answered by looking at it.
  const challenge = (number, x, z, title, target, steps, tip) => {
    items.push(activity(x, z, {
      number, rotY: facing(x, z, ...AT.tank), title, target, steps, tip, accent: AH.tank,
    }));
  };
  challenge(1, 152, -17, 'Find the edges',
    'Click the thermostat, press Program:',
    [mathStep('set temperature to 250'), mathStep('share temperature'), lookStep('Press Save. Watch the tank.')],
    'Try 250, 300, 400. Then close in: where exactly does it melt? Where does it boil?');
  challenge(2, 164, -17, 'Four times hotter',
    'Use the thermostat, and read the thermometer:',
    [mathStep('set temperature to 100'), mathStep('then 400'), mathStep('then 900')],
    'The thermometer says each speed. Temperature went up 9 times. How much did the speed go up, and why?');
  challenge(3, 164, 53, 'A different substance',
    'Change the two other numbers on the thermostat:',
    SUBSTANCES.filter((s) => s.name !== 'Water').slice(0, 2).concat(SUBSTANCES.filter((s) => s.name === 'Table salt'))
      .map((s) => mathStep(`${s.name}: melts ${s.melts}, boils ${s.boils}`)),
    'At 300 K, what state is each one in? Keep temperature at 300 and predict before you press Save.');
  challenge(4, 152, 53, 'Write the heater',
    'The burner has no program. Click it and build:',
    [
      mathStep('set temperature to 200'),
      ctrlStep('repeat until temperature ≥ 500'),
      mathStep('change temperature by 1', 1),
      mathStep('share temperature', 1),
      ctrlStep('wait 0.05 seconds', 1),
    ],
    'Sharing a newer temperature takes over from the thermostat. Press the thermostat’s green arrow to take it back.');

  // --- the molecule garden, south of the table --------------------------------------
  const garden = (kind, x, z, tx, tz, title, body) => {
    items.push(prop('ah-molecule', x, z, { rotY: facing(x, z, tx, tz), options: { kind } }));
    const dx = tx - x;
    const dz = tz - z;
    const d = Math.hypot(dx, dz) || 1;
    placard(x + (dx / d) * 11 + (dz / d) * 5, z + (dz / d) * 11 - (dx / d) * 5, tx, tz, 'WALK ROUND IT', title, body, AH.molecule);
  };
  placard(56.5, 88, ...AT.garden, 'THE MOLECULE GARDEN', `${Math.round(enlargement(MOLECULE_SCALE) / 1e9)} billion times life size`,
    'Every model here is built at that one scale, so you can compare them. Water is on your left, methane in the middle and ammonia on your right.', AH.molecule);
  garden('water', 90, 104, ...AT.garden, 'Water: 104.5°',
    'Two lone pairs on the oxygen, the pale lobes, push the hydrogens closer together than a tetrahedron’s 109.5°. The O–H bond is 0.096 nm.');
  garden('methane', 67, 106, ...AT.garden, 'Methane: 109.5°',
    'Four bonds and no lone pairs spread as far apart as they can in 3D. Flat on paper it looks like 90°. It is not.');
  garden('ammonia', 44, 104, ...AT.garden, 'Ammonia: 107°',
    'Three bonds and one lone pair, so a pyramid. Compare the angle with methane (no lone pairs) and water (two).');
  garden('carbonDioxide', 86, 135, ...AT.garden, 'Carbon dioxide: 180°',
    'Two double bonds and nothing on the carbon to bend them, so a straight line. Same formula shape as water, completely different molecule.');
  garden('ethanol', 49, 135, ...AT.garden, 'Ethanol',
    'Water with one hydrogen swapped for a carbon chain. That –OH is why it mixes with water, and why it melts and boils so differently from methane.');
  garden('benzene', -62, 100, ...AT.rings, 'Benzene',
    'Six carbons in a flat ring, and all six bonds are the same length: 0.139 nm, between a single and a double bond. The thin inner sticks show that.');
  garden('caffeine', -86, 136, ...AT.rings, 'Caffeine',
    'Twenty-four atoms, from PubChem’s computed shape. Red double bonds, blue nitrogens. Mostly flat, because of the two joined rings.');

  // --- the salt crystal -------------------------------------------------------
  const SALT_AT = { x: -6, z: 128 };
  items.push(prop('ah-salt-crystal', SALT_AT.x, SALT_AT.z, { rotY: Math.PI / 2 }));
  placard(-25, 98, ...AT.salt, 'WALK INTO THE OPEN HALF', 'There is no salt molecule',
    `Each sodium ion (purple) has six chloride neighbours (green), and each chloride six sodiums, without end. The lines are guides to the pattern, not bonds.`, AH.salt);
  placard(13, 98, ...AT.salt, 'TRUE SIZES', 'The packed half',
    `Here the ions touch at their real sizes: Na+ ${SALT.naRadius * 100} pm, Cl- ${SALT.clRadius * 100} pm. This model is ${(enlargement(SALT_SCALE) / 1e9).toFixed(1)} billion times life size, and has ${SALT.ionsPerEdge ** 3} ions. A 1 mm grain has about ${(ionsInSaltGrain() / 1e19).toFixed(1)} x 10^19.`, AH.salt);
  placard(23, 105, ...AT.salt, 'TIE IT TOGETHER', 'Why salt melts at 1074 K',
    'Pulling a crystal apart means fighting every neighbour’s charge at once. Water molecules only hold on to each other weakly. Now try salt’s numbers on the thermostat.', AH.salt);

  // --- one thing to build with your hands ---------------------------------------
  // The same atoms joined two ways, to look at before building.
  items.push(model('diamond-graphite', -23, -91, { rotY: facing(-23, -91, ...AT.build) }));
  items.push(prop('tutorial-board', -43, -87, {
    rotY: facing(-43, -87, ...AT.build),
    options: {
      kicker: 'BUILD IT',
      title: 'Make a water molecule',
      intro: 'Press Build.',
      steps: [
        { text: 'A red sphere for the oxygen, about 2 ft across.' },
        { text: 'Two small white spheres for the hydrogens.' },
        { text: 'Stretch two white cylinders for the bonds.' },
        { text: 'Use Rotate/Move Shape to open them to 104.5 degrees. Rotation snaps to 15, so get as close as you can.' },
        { text: 'Connect them all, then Render Model.' },
      ],
      tip: 'Walk to the real one in the Molecule Garden and compare.',
      accent: AH.molecule,
    },
  }));

  // The table's own floor leads, so no path is laid over it. After francium the way home is through the
  // streets: along the wide gap above the lanthanides, then north between two groups.
  const trail = {
    surface: false,
    posts: 'metal',
    ground: '#cfc7b6',
    features: [
      { x: 0, z: 1.4, w: 268, d: 143, color: '#e9e4d8' },
      { x: 0, z: -14, w: 250, d: 96, color: '#b7c9e6' },
      { x: 35, z: 56, w: 210, d: 24, color: '#e3bfd0' },
      { x: 165, z: 18, w: 10, d: 40, color: AH.tank },
      { x: -6, z: 129, w: 40, d: 40, color: AH.salt },
    ],
    loop: true,
    via: [[20, -77], [98, -76], [110, -78.5], [128, -79.5], [136, -82.5]],
    stops: [
      { title: 'The Helium Corner', icon: '🎈', view: VIEWS.helium, via: [[136, -82.5], [128, -79.5]], post: [116.5, -71.5], pin: [119, -56], color: AH.skyline },
      { title: 'Inside an Atom', icon: '⚛️', view: VIEWS.shells, via: [[128, -78.5], [135.5, -74], [140, -60]], post: [155.5, -53] },
      { title: 'States of Matter', icon: '🧊', view: VIEWS.tank, via: [[140, -20]], post: [151.5, 4], color: AH.tank },
      { title: 'The Molecule Garden', icon: '💧', view: VIEWS.garden, via: [[138, 60], [120, 77]], post: [75.6, 94], color: AH.molecule },
      { title: 'The Salt Crystal', icon: '🧂', view: VIEWS.salt, post: [-14.8, 86.5], color: AH.salt },
      { title: 'Big Molecules', icon: '☕', view: VIEWS.rings, post: [-93, 86] },
      { title: 'The Francium Corner', icon: '🏙️', view: VIEWS.francium, via: [[-118, 70.5], [-138, 69.5]], post: [-134.5, 73.6], pin: [-119, 28], color: AH.trend },
      { title: 'Build a Molecule', icon: '🔨', view: VIEWS.build, via: [[-152.5, 66], [-151.5, 50], [-138, 41], [-126, 38.5], [-40, 38.5], [-28, 30], [-28, -60]] },
    ],
  };

  return { theme: 'atomhall', spawn: SP, items, trail };
}
