import { prop, model, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Inside an Animal Cell
// ---------------------------------------------------------------------------

// Laid out as a TOUR, in the order a protein is made: the nucleus dead ahead, where the instructions
// are; the ER beside it, where they are read; the Golgi, which packs what is built; and the membrane,
// where it leaves. Then the mitochondrion that pays for all of it, the small parts, and three whole
// cells to compare. An organelle diagram has no natural front, so without an imposed order a student
// arrives in a soup of blobs and has no idea which one they are meant to look at first.
//
// The five big ones are at ONE SCALE with each other, about six million times life size, and the
// floating name plates give the real sizes. The whole cells at the last stop are models at a scale of
// their own, and their placard says so.
export default function cellLayout() {
  const items = [];
  const NUCLEUS = [0, -34];
  const S1 = [0, 22], S2 = [54, 16], S3 = [56, 48], S4 = [26, 52], S5 = [-34, 62], S6 = [-58, 4], S7 = [-34, -22];
  const to = (x, z, view) => facing(x, z, view[0], view[1]);
  const tag = (x, z, y, view, name, realSize, job, accent, width = 12) => items.push(prop('organelle-tag', x, z, { rotY: to(x, z, view), y, options: { name, realSize, job, width, accent } }));
  const placard = (x, z, view, title, body) => items.push(prop('info-placard', x, z, { rotY: to(x, z, view), options: { title, body } }));

  // --- The cell boundary --------------------------------------------------
  // It is what stops this reading as organelles standing in an open field -- a cell's
  // defining feature is that it HAS an edge. Ten sections, bent to one circle.
  const WALL_R = 108, SPAN = 70;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, x = Math.cos(a) * WALL_R, z = Math.sin(a) * WALL_R;
    items.push(prop('membrane-wall', x, z, { rotY: facing(x, z, 0, 0), options: { span: SPAN, height: 20, curve: (WALL_R - Math.sqrt(WALL_R ** 2 - (SPAN / 2) ** 2)) / SPAN, seed: 9 + i } }));
  }
  items.push(prop('marine-snow', 0, 0, { options: { radius: 96, height: 60, count: 900, seed: 7 } }));

  // --- 1. The nucleus ------------------------------------------------------
  // Turned so its opening faces the arrival: the whole reason it is cut open is to be looked into.
  items.push(prop('cell-nucleus', ...NUCLEUS, { rotY: to(...NUCLEUS, [0, 74]), options: { radius: 25, pores: 30, seed: 3 } }));
  // The name goes BESIDE it, not in front: over the opening it would hide the nucleolus and the chromatin.
  tag(-24, -4, 9, S1, 'Nucleus', 'really about 6 µm across', 'Holds the DNA · controls the cell', '#c79ae8', 13);
  placard(-9.4, 9.1, S1, 'The nucleus',
    'The biggest thing in the cell and the one in charge. The purple shell is a DOUBLE membrane — look for the gold rings, which are nuclear pores: the doorways that let messages out to the ribosomes. The dark ball inside is the nucleolus, where ribosomes are built. The loose pink threads are chromatin — not neat X-shaped chromosomes, because those only exist while a cell is dividing.');

  // --- 2. The ER, against the nucleus ----------------------------------------
  // Close up to it on purpose: the rough ER is CONTINUOUS with the nuclear envelope, and
  // putting it across the room would quietly teach that they are unrelated.
  items.push(prop('rough-er', 32.5, -22, { rotY: to(32.5, -22, NUCLEUS), options: { width: 30, depth: 17, sheets: 5, seed: 12 } }));
  items.push(prop('smooth-er', 63, -26, { rotY: 0.4, options: { extent: 12, strands: 9, seed: 21 } }));
  tag(39, -10, 20, S2, 'Rough ER', 'sheets about 50 nm thick', 'Builds and folds proteins', '#6f9ee0');
  tag(63, -26, 16, S2, 'Smooth ER', 'tubes about 60 nm across', 'Makes fats · no ribosomes', '#d9c07a', 10);
  placard(40.6, 7.2, S2, 'Why "rough"?',
    'The blue beads all over it. Each one is a ribosome — the machine that reads the instructions from the nucleus and builds a protein from them. Nothing else makes it rough. Notice the sheets run right up to the nucleus: the rough ER is joined to the nuclear envelope, so a message has almost no distance to travel.');

  // --- 3. Golgi --------------------------------------------------------------
  items.push(prop('golgi-body', 82.5, 22.2, { rotY: to(82.5, 22.2, S3), options: { width: 24, sacs: 6, seed: 17 } }));
  tag(84, 21, 19.5, S3, 'Golgi Body', 'really about 1.5 µm wide', 'Packs and ships proteins', '#5fd0cf');
  placard(63.9, 35.2, S3, 'The post office',
    'Proteins arrive from the ER at the bottom of the stack, get finished and labelled as they move up it, and leave from the top wrapped in a bubble — one of the little green vesicles pinching off the edges. The stack is curved, always; that dish shape is how you tell a Golgi from anything else in a picture.');
  // The vesicle the challenge moves. Its own record, sitting just off the Golgi's shipping side and
  // pointed at the membrane panel, so `move forward` sends it the right way with no rotate needed first.
  const PANEL = [46, 86];
  items.push(prop('transport-vesicle', 77.8, 42, { rotY: to(77.8, 42, PANEL), options: { radius: 3, cargo: 8, seed: 41 } }));
  items.push(activity(82, 53, {
    number: 1,
    title: 'Ship the protein out',
    target: 'the green transport vesicle by the Golgi',
    rotY: to(82, 53, S3),
    accent: '#2f9c8f',
    steps: [
      ctrlStep('repeat 12 times'),
      moveStep('move forward 4 feet', 1),
      ctrlStep('wait 0.3 seconds', 1),
      lookStep('change size by -4 %', 1),
    ],
    tip: 'It is already pointing at the cell membrane, so it travels the real route a finished protein takes: Golgi → vesicle → wall. Shrinking as it goes is what happens when it fuses and empties.',
  }));

  // --- 4. The membrane, as a slice --------------------------------------------
  items.push(prop('membrane-panel', ...PANEL, { rotY: to(...PANEL, S4), options: { width: 32, height: 14, columns: 18, seed: 5 } }));
  tag(47, 88, 15.5, S4, 'Cell Membrane', 'really about 8 nm thick', 'Decides what gets in and out', '#f0d68c', 13);
  placard(44.6, 59.3, S4, 'Two layers, tails inward',
    'This is a slice through the wall you can see curving away all around you, blown up much larger again. Every gold ball is the water-loving head of one phospholipid and the two strands under it are its water-hating tails — which is why they point at each other in the middle. The blue barrels are channel proteins: the doors. Nothing crosses this wall by accident.');

  // --- 5. Mitochondrion ---------------------------------------------------------
  items.push(prop('mitochondrion', -68, 41, { rotY: to(-68, 41, S5), options: { length: 34, radius: 7.5, cristae: 12, seed: 8 } }));
  tag(-70, 40, 18, S5, 'Mitochondrion', 'really about 2 µm long', 'Releases energy from food', '#f2a05c');
  placard(-49.8, 60, S5, 'The powerhouse',
    'It is cut open lengthwise so you can see the folds. Those folds are called cristae, and they are the point: folding the inner membrane back and forth packs an enormous surface area into a tiny space, and that surface is where energy is actually released. A muscle cell has thousands of these. A skin cell has far fewer.');
  items.push(activity(-59.7, 66.4, {
    number: 2,
    title: 'Make the powerhouse pulse',
    target: 'the big orange mitochondrion',
    rotY: to(-59.7, 66.4, S5),
    accent: '#d4633c',
    steps: [
      ctrlStep('forever'),
      lookStep('change size by 6 %', 1),
      ctrlStep('wait 0.4 seconds', 1),
      lookStep('set size to 100 %', 1),
      ctrlStep('wait 0.4 seconds', 1),
    ],
    tip: 'Mitochondria really do change shape — they stretch, split and join up all day. Change the 6 to 20 and watch it get out of hand.',
  }));

  // --- 6. The small parts ---------------------------------------------------------
  items.push(prop('centriole-pair', -84, 0, { rotY: to(-84, 0, S6) - 0.25, options: { length: 8, radius: 2.6 } }));
  tag(-85, 0, 9, S6, 'Centrioles', 'about 0.5 µm long', 'Pull chromosomes apart', '#b9c6d6', 10);
  placard(-73, 4.9, S6, 'Nine sets of three',
    'Count the tubes around one barrel: nine groups of three, every time, in every animal cell anybody has ever looked at. The two barrels sit at right angles to each other. When the cell divides, these move to opposite ends and haul the chromosomes apart.');
  // Free ribosomes, clustered rather than scattered -- about half of a cell's ribosomes really are loose
  // in the cytosol. The tag is the honesty label: everything else here is at one scale and these are not.
  for (const [x, z, s] of [[-80, -13, 1], [-85, -15, 2], [-82, -19, 3]]) items.push(prop('free-ribosome', x, z, { rotY: s, options: { radius: 1.5 + (s % 2) * 0.3 } }));
  tag(-86, -17, 6.5, S6, 'Free Ribosomes', 'really 25 nm — shown much bigger', 'Build proteins loose in the cytosol', '#6f9ee0');
  items.push(prop('lysosome', -73, -27, { options: { radius: 5, seed: 30 } }));
  tag(-74, -29, 11.5, S6, 'Lysosome', 'about 0.5 µm', 'Digests worn-out parts', '#e88ab8', 9);

  // --- 7. Whole cells ----------------------------------------------------------------
  items.push(model('plant-cell', -63.4, -34.6, { rotY: to(-63.4, -34.6, S7) }));
  items.push(model('animal-cell', -57.7, -43.5, { rotY: to(-57.7, -43.5, S7) }));
  items.push(model('bacterium-cell', -48.5, -50.5, { rotY: to(-48.5, -50.5, S7) }));
  placard(-50.8, -24.7, S7, 'Three kinds of cell',
    'You have been walking round inside a cell like the one in the middle, shrunk about six million times. The whole of it would really be a fifth the width of a human hair. A plant cell has a rigid wall outside its membrane, and chloroplasts that make food from sunlight. A bacterium is a single cell with no nucleus at all. These three models are not to one scale: a bacterium is far smaller than the others.');

  // --- The rest of the cytosol ----------------------------------------------------------
  items.push(prop('mitochondrion', -90, 22, { rotY: 1.5, options: { length: 24, radius: 5.6, cristae: 9, seed: 14 } }));
  items.push(prop('mitochondrion', 22, -88, { rotY: 0.2, options: { length: 26, radius: 6, cristae: 9, seed: 15 } }));
  items.push(prop('lysosome', -26, -84, { options: { radius: 4, seed: 31 } }));
  for (const [x, z, y, r, seed] of [[24, 34, 7, 2, 42], [-24, 34, 9, 1.8, 43], [-44, -4, 8, 2.2, 44], [80, 2, 9, 2, 45], [-16, 84, 7, 2, 46], [38, 30, 11, 1.7, 47]]) items.push(prop('transport-vesicle', x, z, { y, motion: { kind: 'bob', speed: 0.5 }, options: { radius: r, cargo: 6, seed } }));
  // Cytoskeleton in the open spaces: thin, high and off the path, structure rather than subject.
  for (const [x, z, r, seed] of [[-52, -72, 1.3, 57], [84, -18, 1.3, 58], [8, -78, 0.1, 59], [-88, 66, 0.9, 55], [84, 66, -0.9, 56]]) items.push(prop('cytoskeleton-strand', x, z, { rotY: r, y: 3, options: { length: 46, radius: 0.22, seed } }));

  items.push(...browserStation(11, 68, { faceX: 0, faceZ: 74 }));

  return {
    theme: 'cell', spawn: { x: 0, z: 74, yaw: 0 }, items,
    trail: {
      surface: 'glow', posts: 'white', color: '#41607c', trim: '#8fe3d6', ground: '#7f9cb8', loop: true, title: 'the Cell', kiosk: [11, 68],
      features: [
        { x: 0, z: -34, r: 25, color: '#8f63c4' }, { x: 0, z: -34, r: 9, color: '#4a2470' }, { x: 32.5, z: -22, w: 14, d: 28, turn: 0.4, color: '#d9a552' }, { x: 63, z: -26, r: 11, color: '#e9cf86' },
        { x: 82.5, z: 22, r: 10, color: '#3fb0a6' }, { x: -68, z: 41, w: 14, d: 30, turn: -0.55, color: '#e0693f' }, { x: 46, z: 86, w: 28, d: 5, turn: -0.5, color: '#e8c25c' }, { x: -73, z: -27, r: 5, color: '#c65a90' },
      ],
      stops: [
        { title: 'The Nucleus', icon: '🟣', view: [...S1, 0, -34, 18], pin: NUCLEUS },
        { title: 'Rough & Smooth ER', icon: '🧵', view: [...S2, 44, -22, 9], pin: [48, -20], post: [61.8, 3.2], via: [[28, 24]] },
        { title: 'The Golgi Body', icon: '📦', view: [...S3, 86, 26, 9], pin: [80, 26], side: -1, via: [[45, 32]] },
        { title: 'The Cell Membrane', icon: '🚪', view: [...S4, 46, 86, 8], pin: [44, 82], side: 1 },
        { title: 'Mitochondrion', icon: '🔋', view: [...S5, -68, 42, 8], pin: [-66, 42], side: 1, via: [[14, 84], [2, 93], [-18, 86]] },
        { title: 'The Small Parts', icon: '⚙️', view: [...S6, -84, -14, 7], pin: [-80, -10], post: [-59.8, -10.9], via: [[-36, 32]] },
        { title: 'Other Cells', icon: '🦠', view: [...S7, -58, -54, 5], pin: [-56, -42] },
      ],
      via: [[-28, 6], [-24, 40], [-19, 65]],
    },
  };
}
