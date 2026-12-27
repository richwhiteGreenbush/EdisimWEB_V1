import { prop, model, block, orb, facing, browserStation, ORB_WARM } from './kit.js';

// ---------------------------------------------------------------------------
// A Rabbit's Den
// ---------------------------------------------------------------------------

// A warren in a downland bank, at about 4x life size. The cut bank closes the view from the spawn, with
// the alert rabbit out on the turf in front of it, and the trail loops out past the bank and home through
// the meadow.
export default function warrenLayout() {
  const items = [];
  const SP = { x: 0, z: 84 };

  // --- 1. The rabbit --------------------------------------------------------
  // Sitting up, which is the pose that shows every field mark at once: ears up, haunch
  // clear of the body line, the long hind foot flat on the ground, eye high on the side.
  items.push(prop('rabbit', -9, 44, {
    rotY: facing(-9, 44, 6, 60) + 0.55, options: { length: 5.4, pose: 'sit', seed: 7 },
  }));
  items.push(prop('info-placard', -13.5, 48.5, {
    rotY: facing(-13.5, 48.5, -2, 56),
    options: {
      title: 'Built to be prey',
      body: 'Almost every part of a rabbit is about not being eaten. Its eyes sit high on the SIDES of its head, so it can see nearly all the way round without turning — the blind spot is directly in front of its nose, which is why it uses those long whiskers to judge gaps. The ears turn independently. The white tail is a signal: flashed while running, it tells every other rabbit in the field to bolt.',
    },
  }));
  items.push(
    prop('welcome-board', 24, 60, {
      rotY: facing(24, 60, 6, 66),
      options: {
        eyebrow: '🐇  A RABBIT’S DEN',
        lead: 'Everything here is about four times life size.',
        lines: ['The bank is cut open.', 'Look inside for the nest.'],
        footnote: 'A real rabbit is about sixteen inches nose to tail',
      },
    }),
  );

  // --- 2. What the bank is made of --------------------------------------------
  items.push(model('soil-profile', 46, 26, { rotY: facing(46, 26, 31, 40) }));
  items.push(model('mushroom-mycelium', 33, 20, { rotY: facing(33, 20, 30, 38), scale: 0.8 }));

  // --- 3. The bank, cut open -------------------------------------------------
  items.push(prop('warren-cutaway', 0, -14, { options: { width: 46, height: 21, depth: 15, seed: 11 } }));
  items.push(prop('info-placard', -13, 14, {
    rotY: facing(-13, 14, 4, 28),
    options: {
      title: 'Inside the warren',
      body: 'A warren is dug, not found. The wide tunnels are runs, and the small blind ones are bolt holes — escape shafts that stop just under the surface so a rabbit can burst out of the ground anywhere. The chamber low down is the nest: the doe lines it with grass and with fur pulled from her own chest, then blocks the entrance with soil every time she leaves.',
    },
  }));
  items.push(orb(-12, 6, 7, ORB_WARM));

  // One at home, standing in the main run where the cut has opened it.
  items.push(prop('rabbit', 2, -7.5, { y: 6.95, rotY: Math.PI / 2, options: { length: 4.4, pose: 'feed', seed: 19 } }));

  // --- 4. The burrow mouth, and two kits ----------------------------------------
  items.push(prop('burrow-entrance', -44, 8, { rotY: 0.7, options: { radius: 3.6, seed: 21 } }));
  items.push(prop('rabbit', -37, 9, { rotY: 0.9, options: { length: 5.2, pose: 'kit', seed: 13 } }));
  items.push(prop('rabbit', -46, 15, { rotY: 1.9, options: { length: 5.2, pose: 'kit', seed: 17 } }));
  items.push(prop('burrow-entrance', 60, 4, { rotY: -0.6, options: { radius: 3.0, seed: 22 } }));
  items.push(prop('chalk-boulder', -56, 4, { options: { radius: 3.2, seed: 81 } }));

  // --- 5. Dinner ------------------------------------------------------------------
  // A second adult feeding, so the two poses can be compared.
  items.push(prop('rabbit', -68, 40, {
    rotY: facing(-68, 40, -54, 42) + 0.9, options: { length: 5.0, pose: 'feed', seed: 9 },
  }));
  items.push(prop('meadow-flowers', -72, 46, { options: { radius: 8, count: 44, seed: 41 } }));
  items.push(prop('meadow-clump', -84, 34, { options: { radius: 9, count: 260, height: 2.8, seed: 31 } }));

  // --- 6. The butterfly ---------------------------------------------------------
  // `glide` because it is the one block that spans TIME -- `move forward` teleports, and a
  // butterfly jumping 10ft at a stroke reads as a glitch rather than as flight.
  items.push(prop('butterfly', -30, 72, {
    y: 5.5, homeFromRecord: true,
    // `butterfly` is the Butterfly Garden's animal, which wanders its own patch of air: a small patch here,
    // or its program's square is lost in it.
    options: { species: 'monarch', size: 3, seed: 71, range: 1.6, floor: 0, ceiling: 1.5 },
    program: [
      block('forever', {}, [
        block('repeat', { count: 4 }, [
          block('glide', { feet: 14, seconds: 6 }),
          block('rotate', { degrees: 90 }),
        ]),
      ]),
    ],
  }));
  items.push(prop('meadow-flowers', -36, 80, { options: { radius: 9, count: 56, seed: 42 } }));

  // --- The meadow's edges ---------------------------------------------------------
  for (const [x, z, seed] of [[44, 62, 32], [-24, 104, 33], [28, 106, 34], [76, 24, 35]]) {
    items.push(prop('meadow-clump', x, z, { options: { radius: 9, count: 260, height: 2.8, seed } }));
  }
  items.push(prop('meadow-flowers', 14, 34, { options: { radius: 5, count: 24, seed: 43 } }));
  items.push(prop('bramble-thicket', 66, -14, { options: { radius: 9, canes: 18, seed: 51 } }));
  items.push(prop('bramble-thicket', -92, 62, { options: { radius: 9, canes: 18, seed: 52 } }));
  items.push(prop('hawthorn-tree', -64, -16, { options: { height: 23, seed: 61 } }));
  for (const [x, z, height, seed] of [
    [78, 44, 21, 62], [92, 6, 25, 63], [58, -54, 24, 64], [10, -66, 26, 65], [-36, -58, 23, 66], [-98, 14, 24, 67], [-88, 96, 22, 68], [70, 96, 23, 69],
  ]) items.push(prop('hawthorn-tree', x, z, { options: { height, seed } }));

  items.push(...browserStation(13, 81, { faceX: SP.x, faceZ: SP.z }));

  return {
    theme: 'warren', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'soil', loop: true, ground: '#a8cf72',
      features: [
        { x: 0, z: -14, w: 92, d: 18, color: '#b98f5e' }, { x: -72, z: 44, r: 10, color: '#f0d45a' }, { x: -34, z: 78, r: 11, color: '#f2b0c4' },
        { x: 48, z: 26, r: 7, color: '#8d6a48' }, { x: -44, z: 8, r: 5, color: '#8d6a48' },
      ],
      stops: [
        { title: 'Always on Watch', icon: '🐇', view: [-1, 55, -9, 44, 2.8] },
        { title: 'Under the Grass', icon: '🍄', view: [30, 40, 44, 26, 3.6], side: -1 },
        { title: 'Inside the Warren', icon: '🕳️', view: [4, 27, 0, -7, 9] },
        { title: 'The Burrow Mouth', icon: '🐾', view: [-32, 20, -42, 9.5, 1.6] },
        { title: 'Rabbit Food', icon: '🌼', view: [-58, 42, -69, 40, 2] },
        { title: 'Butterfly Circuit', icon: '🦋', view: [-41, 62, -34, 76, 5.4], via: [[-52, 54]] },
      ],
    },
  };
}
