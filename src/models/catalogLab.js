// The Model Database cards for The Laboratory's building and equipment (per Rich, 2026-11-28).
// Data only, like catalog.js, which spreads these into MODELS. Ids are PERSISTED: add only.
const UP3 = ['3-5', '6-8', '9-12'];
const UP6 = ['6-8', '9-12'];

export const LAB_EQUIPMENT_MODELS = [
  // --- Chemistry -----------------------------------------------------------------------
  {
    id: 'bunsen-burner', title: 'Bunsen Burner and Tripod', category: 'lab', prop: 'lab-bunsen-burner', scale: 4,
    grades: UP3, subjects: ['chemistry', 'science skills'],
    aliases: ['burner', 'flame', 'tripod', 'gauze', 'heating', 'gas tap', 'blue flame', 'boiling', 'laboratory'],
    blurb: 'A Bunsen burner with a blue flame under a tripod and wire gauze, heating a beaker of water until it bubbles.',
    facts: [
      'Opening the air hole lets in more air, which turns a yellow, sooty flame into a hotter blue one.',
      'The hottest part of a blue flame is just above the tip of the bright inner cone.',
      'The wire gauze spreads the heat out, so the glass is not heated in one small spot.',
    ],
    realSize: 'A burner about 5 inches tall under a tripod about 8 inches tall', shownAt: 'Enlarged about 4 times',
    tryThis: 'Find the air hole on the burner’s collar. What would happen to the flame if it were closed?',
    answer: 'With less air the flame turns yellow, cooler and sooty.',
  },
  {
    id: 'test-tube-rack', title: 'Test Tube Rack (pH Colours)', category: 'lab', prop: 'lab-test-tube-rack', scale: 5,
    grades: UP3, subjects: ['chemistry', 'science skills'],
    aliases: ['test tubes', 'universal indicator', 'ph', 'acid', 'alkali', 'base', 'neutral', 'indicator', 'test tube holder', 'rack'],
    blurb: 'Six test tubes of universal indicator in a wooden rack, from red for acid to purple for alkali, with a seventh in its holder.',
    facts: [
      'Universal indicator is a mixture of several indicators, so it changes through a whole range of colours across the pH scale.',
      'Acids turn it red or orange, a neutral solution green, and alkalis blue or purple.',
      'pH 7 is neutral, and each step on the pH scale is a tenfold change in acidity.',
    ],
    realSize: 'Test tubes about 6 inches long in a rack about 9 inches wide', shownAt: 'Enlarged about 5 times',
    tryThis: 'Order the tubes from most acidic to most alkaline. Which one is neutral?',
    answer: 'pH 1 (red) is the most acidic and pH 13 (purple) the most alkaline. The green pH 7 tube is neutral.',
  },
  {
    id: 'titration-setup', title: 'Titration Set-Up', category: 'lab', prop: 'lab-titration-stand', scale: 1.6,
    grades: UP6, subjects: ['chemistry', 'science skills'],
    aliases: ['titration', 'burette', 'buret', 'conical flask', 'end point', 'potassium permanganate', 'retort stand', 'clamp stand', 'concentration', 'stopcock'],
    blurb: 'A burette of purple potassium permanganate clamped over a conical flask on a white tile, with a drop falling at the end point.',
    facts: [
      'A titration finds the concentration of a solution by adding another solution of known concentration until the reaction is just complete.',
      'Potassium permanganate is deep purple and acts as its own indicator: the first drop that is not used up turns the flask pale pink.',
      'A real 50 mL burette is marked every 0.1 mL. This one is marked every 0.5 mL so the marks can be seen.',
    ],
    realSize: 'A stand about 2 1/2 feet tall holding a 50 mL burette', shownAt: 'Enlarged about 1.6 times',
    tryThis: 'Read the burette at the bottom of the liquid. How much has been added if it started at 0?',
    answer: 'About 12 mL.',
  },
  {
    id: 'hot-plate-stirrer', title: 'Hot Plate Magnetic Stirrer', category: 'lab', prop: 'lab-hot-plate-stirrer', scale: 3,
    grades: UP3, subjects: ['chemistry', 'science skills'],
    aliases: ['hot plate', 'magnetic stirrer', 'stir bar', 'stirring', 'copper sulfate', 'thermometer', 'dissolving', 'heating', 'beaker'],
    blurb: 'A hot plate stirrer warming blue copper sulfate solution in a beaker while a white stir bar spins on the bottom.',
    facts: [
      'A magnet turning under the plate spins the stir bar inside the beaker, so the liquid is stirred without anything reaching into it.',
      'Stir bars are coated in PTFE (Teflon), which almost nothing sticks to or reacts with.',
      'The top can stay hot enough to burn after it is switched off, so many hot plates have a warning light that stays on until it cools.',
    ],
    realSize: 'About 7 inches across the top', shownAt: 'Enlarged about 3 times',
    tryThis: 'Watch the stir bar. Why can a magnet under the plate turn it through the glass?',
    answer: 'A magnetic field passes through glass and water, so the turning magnet drags the bar’s own magnet round with it.',
  },
  {
    id: 'benchtop-centrifuge', title: 'Benchtop Centrifuge', category: 'lab', prop: 'lab-centrifuge', scale: 2.5,
    grades: UP6, subjects: ['biology', 'chemistry', 'physics'],
    aliases: ['centrifuge', 'rotor', 'spin', 'separate', 'blood', 'plasma', 'red blood cells', 'density', 'sediment'],
    blurb: 'A centrifuge whose lid closes, whose rotor spins up and stops, and whose eight tubes show blood separated into plasma and red cells.',
    facts: [
      'Spinning pushes denser material to the bottom of each tube, so red blood cells settle below the yellow plasma.',
      'Tubes are loaded in balanced opposite pairs, or the spinning rotor shakes violently.',
      'The lid stays locked while the rotor turns and opens only after it has stopped.',
    ],
    realSize: 'About 15 inches wide', shownAt: 'Enlarged about 2.5 times',
    tryThis: 'Watch a whole cycle. When is the lid allowed to open, and why?',
    answer: 'Only once the rotor has stopped, because a spinning rotor could hurt someone.',
  },
  {
    id: 'fume-hood', title: 'Fume Hood', category: 'lab', prop: 'lab-fume-hood', scale: 1,
    grades: UP3, subjects: ['chemistry', 'science skills', 'safety'],
    aliases: ['fume cupboard', 'fume cabinet', 'sash', 'ventilation', 'exhaust', 'fumes', 'flammable cabinet', 'safety', 'laboratory'],
    blurb: 'A floor-standing fume hood six feet wide, with its glass sash raised, an airflow monitor, and cabinets for flammables and corrosives.',
    facts: [
      'A fan pulls air in through the front opening and out up the duct, carrying fumes away from the person working.',
      'Air usually enters the front at about 100 feet per minute, which the monitor on the side checks.',
      'The glass sash is a shield: work with it as low as you can, and never above the marked maximum height.',
    ],
    realSize: 'About 6 feet wide and 9 feet tall to the top of its duct', shownAt: 'Real size',
    tryThis: 'Find the sticker that marks how high the sash may go. Why should the opening stay small?',
    answer: 'A small opening keeps the sash between your face and the fumes, and keeps the air pulling inward.',
  },
  // --- Physics -------------------------------------------------------------------------
  {
    id: 'air-track', title: 'Linear Air Track', category: 'lab', prop: 'lab-air-track', scale: 1.3, pictureElevation: 22,
    grades: UP6, subjects: ['physics'],
    aliases: ['glider', 'collision', 'momentum', 'friction', 'photogate', 'elastic collision', 'velocity', 'newton', 'air cushion'],
    blurb: 'A two-metre air track where two equal gliders collide: the moving one stops and the still one moves off.',
    facts: [
      'Air blown out of rows of tiny holes floats the gliders on a thin cushion, which almost removes friction.',
      'When a moving glider hits an identical still one and they bounce cleanly apart, the first stops and the second moves off at the same speed.',
      'A photogate times how long the glider’s flag takes to pass through a light beam. Speed is the flag’s length divided by that time.',
    ],
    realSize: 'A track about 2 metres (6 1/2 feet) long', shownAt: 'Enlarged about 1.3 times',
    tryThis: 'The flag is 0.2 feet long and the timer reads 0.167 seconds. How fast was the glider moving?',
    answer: 'About 1.2 feet per second (0.2 divided by 0.167).',
  },
  {
    id: 'hookes-law-spring', title: 'Hooke’s Law Spring', category: 'lab', prop: 'lab-hookes-law', scale: 1.6,
    grades: UP6, subjects: ['physics', 'math'],
    aliases: ['hooke', 'spring', 'extension', 'force', 'elastic', 'slotted masses', 'newton', 'stretch', 'elastic limit'],
    blurb: 'A spring hanging from a clamp stand, stretched by three 100 g slotted masses, with a pointer against a half-metre rule.',
    facts: [
      'Hooke’s law says the stretch of a spring is proportional to the force on it, as long as it is not stretched past its elastic limit.',
      'Robert Hooke published it in 1678 in Latin as "ut tensio, sic vis": as the extension, so the force.',
      'On Earth, a 100 gram mass pulls down with a force of about 1 newton.',
    ],
    realSize: 'A stand about 2 feet tall with a half-metre rule', shownAt: 'Enlarged about 1.6 times',
    tryThis: 'If one more 100 g mass stretched the spring another 4 cm, how far would the next one stretch it?',
    answer: 'Another 4 cm, as long as the spring stays within its elastic limit.',
  },
  {
    id: 'oscilloscope', title: 'Oscilloscope and Signal Generator', category: 'lab', prop: 'lab-oscilloscope', scale: 1,
    grades: UP6, subjects: ['physics', 'engineering'],
    aliases: ['oscilloscope', 'scope', 'signal generator', 'sine wave', 'frequency', 'hertz', 'voltage', 'waveform', 'electronics'],
    blurb: 'An oscilloscope on a lab cart, drawing the moving sine wave a signal generator feeds it at 1,000 hertz.',
    facts: [
      'An oscilloscope draws a graph of voltage, up the screen, against time, across it.',
      'Here each square across is 200 microseconds, so ten squares are 2 milliseconds, which is two cycles of a 1,000 Hz wave.',
      'Frequency is the number of cycles each second, measured in hertz.',
    ],
    realSize: 'A lab cart about 3 feet tall', shownAt: 'Real size',
    tryThis: 'Each square up the screen is 1 volt. Count from the middle line to a peak. What is the peak voltage?',
    answer: 'About 2.5 volts.',
  },
  {
    id: 'ripple-tank', title: 'Ripple Tank', category: 'lab', prop: 'lab-ripple-tank', scale: 1.5, pictureElevation: 30,
    grades: UP6, subjects: ['physics'],
    aliases: ['waves', 'interference', 'wavelength', 'diffraction', 'water waves', 'strobe', 'crest', 'trough', 'dipper'],
    blurb: 'A tray of water on legs where two dippers make circular ripples that cross and interfere, shown as bright lines on the screen below.',
    facts: [
      'Where two crests meet the water rises higher, and where a crest meets a trough the two cancel and the water stays calm.',
      'The lamp shines down through the water, and each crest focuses the light into a bright line on the screen underneath.',
      'A strobe flashing at nearly the same rate as the waves makes them seem to move slowly, which is how the moving pattern can be watched.',
    ],
    realSize: 'A tray about 2 feet square on legs about 1 foot high', shownAt: 'Enlarged about 1.5 times',
    tryThis: 'Find the lines of calm water fanning out between the two dippers. How many can you count?',
  },
  {
    id: 'electromagnet', title: 'Electromagnet', category: 'lab', prop: 'lab-electromagnet', scale: 4,
    grades: UP3, subjects: ['physics', 'engineering'],
    aliases: ['electromagnet', 'coil', 'magnet', 'magnetism', 'iron core', 'current', 'battery', 'switch', 'paper clips', 'electricity'],
    blurb: 'An iron bolt wound with copper wire, wired to two D cells and a knife switch, holding a chain of paper clips.',
    facts: [
      'A current flowing through a coil of wire makes a magnetic field, and an iron core inside it makes the field much stronger.',
      'More turns of wire, or more current, make a stronger electromagnet.',
      'Switch the current off and the iron loses almost all of its magnetism, so the paper clips drop.',
    ],
    realSize: 'A board about 13 inches long', shownAt: 'Enlarged about 4 times',
    tryThis: 'How could you make this electromagnet pick up more paper clips?',
    answer: 'Wind more turns of wire on the bolt, or add another cell for more current.',
  },
  {
    id: 'lab-safety-station', title: 'Lab Safety Station', category: 'lab', prop: 'lab-safety-station', scale: 1,
    grades: ['K-2', '3-5', '6-8', '9-12'], subjects: ['science skills', 'safety', 'chemistry'],
    aliases: ['safety', 'eyewash', 'eye wash', 'goggles', 'fire extinguisher', 'first aid', 'fire blanket', 'safety signs', 'lab rules'],
    blurb: 'A panel with an eyewash, safety goggles, a fire blanket, a first-aid kit and a fire extinguisher, each under its own safety sign.',
    facts: [
      'If a chemical gets in your eyes, rinse them at the eyewash for at least 15 minutes and tell an adult.',
      'An ABC extinguisher works on fires of ordinary materials (A), flammable liquids (B) and electrical equipment (C).',
      'Safety sign colours have meanings: green marks safety equipment, red marks fire equipment, and blue tells you something you must do.',
    ],
    realSize: 'About 4 1/2 feet wide and 7 feet tall', shownAt: 'Real size',
    tryThis: 'Name each thing on the panel and say when you would use it.',
  },
];

export const LAB_BUILDING_MODELS = [
  {
    id: 'school-laboratory', title: 'School Science Laboratory', category: 'lab', prop: 'lab-building', scale: 1, seat: true,
    pictureElevation: 16,
    grades: ['K-2', '3-5', '6-8', '9-12'], subjects: ['chemistry', 'physics', 'science'],
    aliases: ['laboratory', 'lab', 'science lab', 'classroom', 'chemistry lab', 'physics lab', 'lab bench', 'safety shower', 'eyewash', 'building', 'school'],
    blurb: 'A bright school science lab you can walk into, with island benches, sinks, gas taps, shelves of chemicals and a safety shower.',
    facts: [
      'A school lab has an emergency safety shower and an eyewash station so a chemical splash can be rinsed off at once.',
      'The gas taps on a lab bench feed Bunsen burners. The flame was popularised by Robert Bunsen in the 1850s.',
      'Lab benches are usually topped with resin, which stands up to acids, heat and spills better than wood.',
      'The periodic table on the wall arranges the 118 known elements by atomic number.',
    ],
    realSize: 'This one is about 90 feet by 60 feet with a 15-foot ceiling. Real school labs are smaller: the National Science Teaching Association recommends about 60 square feet per student in a combined lab and classroom',
    shownAt: 'Life size. It is roomier than most school labs so there is space to walk between the benches',
    tryThis: 'Walk in through the open doors. Find the safety shower, the exit sign and the sink nearest to where you would work.',
  },
];
