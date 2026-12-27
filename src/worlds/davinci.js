import { prop, model, facing, ctrlStep, moveStep, activity } from './kit.js';

// ---------------------------------------------------------------------------
// Leonardo da Vinci's Studio
// ---------------------------------------------------------------------------

// The workshop yard, with the machines built out of the notebooks at full size.
//
// The honest point of this world: NONE of the flying machines ever flew, and the placards
// say so. Leonardo's aerial screw could not have worked -- nothing counteracts its torque
// -- and no human has the power-to-weight ratio to flap a wing. Presenting them as working
// aircraft teaches something false about how engineering actually proceeds, which is by
// being wrong in interesting ways for a very long time. The cart, by contrast, DOES work:
// a replica was built in 2004 and it drove.
//
// The yard is walked as a loop, down its left side to the studio and back up its right, with the middle left
// open so the whole of it can be seen from the gate.
export default function davinciLayout() {
  const items = [];
  const SP = { x: 0, z: 74 };
  const placard = (x, z, [vx, vz], options) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, vx, vz), options }));

  // The workshop itself, at the head of the yard.
  items.push(prop('studio-building', 0, -34, { options: { width: 36, depth: 26, height: 21, seed: 47 } }));

  // --- 1. The cart -------------------------------------------------------------
  // It stands on one corner of the square activity 2 drives it round: twelve feet a side, north, west,
  // south and home. Nothing else stands inside that.
  const CART = [-7, 52];
  items.push(prop('vinci-cart', -26.5, 50, { rotY: Math.PI, options: { seed: 19 } }));
  placard(-16.2, 54.5, CART, {
    eyebrow: 'This one works', title: 'The self-propelled cart', accent: '#9a7a3c',
    body: 'Driven by two coiled springs, and steered by pegs set between the gear teeth — change the pegs and it drives a different path. That makes it programmable, which is why it is often called the first robot. A working replica was built in 2004 and it drove exactly as drawn.',
  });
  items.push(
    activity(-19.4, 36.8, {
      number: 2, rotY: facing(-19.4, 36.8, ...CART), accent: '#9a7a3c',
      title: 'Drive the cart, then turn it',
      target: 'Click the self-propelled cart → Program.',
      steps: [
        ctrlStep('repeat 4 times'),
        moveStep('move forward 12 feet', 1), ctrlStep('wait 1 seconds', 1),
        moveStep('rotate 90 degrees', 1), ctrlStep('wait 0.5 seconds', 1),
      ],
      tip: 'This is the closest thing here to what the real cart did: it drove a fixed path set by pegs in its gears. Move forward always goes the way the cart is pointing, so four turns of 90 degrees bring it home. Change the pegs: try repeat 6 with 60 degrees.',
    }),
  );

  // --- 2. The ornithopter ---------------------------------------------------------
  const WING = [-4, 24];
  items.push(prop('ornithopter', -27, 10, { rotY: 0.5, options: { span: 34, seed: 7, lean: 0.42 } }));
  placard(-10.4, 23.4, WING, {
    eyebrow: 'Most of these never worked — and that is the interesting part', title: 'The ornithopter', accent: '#8a6a42',
    body: 'A flapping-wing glider, framed like a bat rather than feathered like a bird — Leonardo studied bats because a membrane wing is something a person could actually build. It could not have worked: no human has the power to flap a wing that size. He was wrong for the right reasons, and the wing shape is very nearly a modern hang glider.',
  });

  // --- 3. Vitruvian Man, and the notebooks ---------------------------------------------
  const DRAWING = [-5, 3];
  items.push(prop('vitruvian-panel', -16, -14, { rotY: facing(-16, -14, ...DRAWING), options: { size: 9, seed: 23 } }));
  items.push(prop('codex-stand', -6.4, -9.5, { rotY: facing(-6.4, -9.5, ...DRAWING), options: { seed: 31, sketch: 'gears' } }));
  placard(-13.6, -2.4, DRAWING, {
    eyebrow: 'c. 1490', title: 'Vitruvian Man', accent: '#8a6a42',
    body: 'A drawing that is really an argument: a human body fits both a circle and a square, but not from the same centre. The square is centred on the body; the circle is centred on the navel. Leonardo solved a problem the Roman architect Vitruvius had posed fifteen centuries earlier.',
  });
  placard(-9.8, -5.4, DRAWING, {
    eyebrow: 'Why it reads backwards', title: 'Mirror writing', accent: '#6b5031',
    body: 'Leonardo wrote right to left in mirror image through all 13,000 surviving pages. He was left-handed, and writing that way stops the ink smudging under your hand — the simplest explanation is usually the right one. It was not a code: anyone with a mirror can read it.',
  });

  // --- 4. The easel ---------------------------------------------------------------------
  const EASEL = [8.6, 2];
  items.push(prop('easel-painting', 15.5, -12, { rotY: facing(15.5, -12, ...EASEL), options: { width: 5, height: 7, seed: 37 } }));
  items.push(prop('workbench', 26, -9, { rotY: -0.9, options: { length: 9, seed: 31 } }));
  placard(8.6, -8, EASEL, {
    eyebrow: 'Unfinished, like most of them', title: 'On the easel', accent: '#7a6448',
    body: 'Leonardo finished perhaps fifteen paintings in forty years. He left work half-done constantly, went back to the Mona Lisa for sixteen years, and never delivered it. What is on this easel is a blocked-in underpainting with the drawing still showing — which is what most of his panels actually looked like.',
  });

  // --- 5. The aerial screw ------------------------------------------------------------------
  const SCREW = [10, 24];
  items.push(prop('aerial-screw', 31, 14, { options: { height: 19, radius: 9, seed: 13 } }));
  placard(14.6, 17.4, SCREW, {
    eyebrow: 'Also never flew', title: 'The aerial screw', accent: '#b08d4a',
    body: 'Often called the first helicopter. Four people walk the capstan to spin a linen screw. It could not have lifted: nothing stops the whole machine spinning the opposite way, and the crew would have to run faster than anyone can. A real helicopter needs a tail rotor for exactly the reason this one fails.',
  });
  items.push(
    activity(24, 31, {
      number: 1, rotY: facing(24, 31, ...SCREW), accent: '#b08d4a',
      title: 'Turn the aerial screw',
      target: 'Click the big linen screw → Program.',
      steps: [ctrlStep('forever'), moveStep('rotate 8 degrees', 1), ctrlStep('wait 0.06 seconds', 1)],
      tip: 'Watch what does NOT happen: it turns, and it stays exactly where it is. That is the flaw — with nothing to push against, spinning the screw would just spin the machine the other way. A modern helicopter needs a tail rotor for precisely this reason.',
    }),
  );

  // --- 6. The war machines --------------------------------------------------------------------
  const WAR = [14, 47];
  items.push(prop('war-machine', 34, 46, { rotY: -1.1, options: { seed: 41 } }));
  items.push(model('trebuchet', 54, 38, { rotY: facing(54, 38, ...WAR) + 0.9 }));
  placard(23, 41, WAR, {
    eyebrow: 'Who paid for all this', title: 'The war machines', accent: '#6b5031',
    body: 'Leonardo wrote to the Duke of Milan offering himself as a military engineer, and listed painting last. The notebooks hold far more pages of catapults, bridges and cannon than of flying. Renaissance genius was funded by somebody, and it is worth knowing by whom.',
  });

  // --- The yard -----------------------------------------------------------
  // Clutter along the workshop wall, where a workshop keeps it, and water being lifted beside it.
  items.push(prop('workbench', -31, -16, { rotY: 0.6, options: { length: 11, seed: 29 } }));
  items.push(prop('codex-stand', 23, -1, { rotY: facing(23, -1, ...EASEL), options: { seed: 35, sketch: 'wing' } }));
  items.push(model('archimedes-screw', 36, -22, { square: true, rotY: -0.35 }));
  const treeSpots = [[-52, 36], [-54, 8], [62, 14], [-48, -24], [56, -26], [-46, 62], [48, 68], [-24, -62], [26, -64]];
  treeSpots.forEach(([x, z], i) => {
    items.push(prop('shade-tree', x, z, { options: { height: 21 + (i % 3) * 4, seed: 200 + i * 7, leafColor: 0x6a8a4a } }));
  });
  for (const [x, z] of [[-23, -17], [23, -18]]) items.push(prop('planter', x, z, { options: { size: 3.2, shrubColor: 0x6b8a4a } }));
  items.push(prop('flower-bed', -20, 68, { rotY: 0.3, options: { width: 9, depth: 4, seed: 605 } }));
  items.push(prop('flower-bed', 24, 62, { rotY: -0.3, options: { width: 9, depth: 4, seed: 607 } }));

  return {
    theme: 'davinci', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'flagstone', loop: true, ground: '#d6bf94',
      features: [
        { x: 0, z: -34, w: 40, d: 30, color: '#b5583c' },
        { x: -27, z: 10, w: 34, d: 14, turn: 0.5, color: '#c9a877' },
        { x: 31, z: 14, r: 9, color: '#efe6d0' }, { x: -32.5, z: 44, w: 15, d: 15, color: '#c9a877' },
        { x: 34, z: 46, w: 14, d: 12, color: '#a08058' }, { x: 54, z: 38, r: 9, color: '#a08058' },
      ],
      via: [[8, 54], [2, 60]],
      stops: [
        { title: 'The Robot Cart', icon: '⚙️', view: [...CART, -28, 45, 2], via: [[1, 60]], post: [-12.3, 41.8] },
        { title: 'The Ornithopter', icon: '🦇', view: [...WING, -27, 10, 4], via: [[-4, 38]], side: 1 },
        { title: 'Vitruvian Man', icon: '📜', view: [...DRAWING, -14, -13, 6], via: [[2, 13]], side: 1 },
        { title: 'On the Easel', icon: '🎨', view: [...EASEL, 16, -12, 4], side: 1 },
        { title: 'The Aerial Screw', icon: '🌀', view: [...SCREW, 31, 14, 9], via: [[9, 12]], side: 1 },
        { title: 'The War Machines', icon: '🏹', view: [...WAR, 38, 43, 5], via: [[8, 36]], side: 1 },
      ],
    },
  };
}
