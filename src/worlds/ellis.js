import {
  prop, block, facing, ctrlStep, moveStep, lookStep, activity,
} from './kit.js';

// ---------------------------------------------------------------------------
// Ellis Island
// ---------------------------------------------------------------------------

// 1907 -- the busiest year the station ever had: 1,004,756 people. The world is the
// harbour approach, because arriving is the part of the story that is actually about
// arriving, and the trail walks it in the order a passenger did: the ship, the building, the
// baggage, the inspection line.
//
// What this world must not do is make it look grand. The Main Building is handsome and
// the Registry Room is enormous, but the experience was a queue, a numbered tag pinned to
// your coat, a doctor looking you over for a few seconds, and a chalk letter on your
// shoulder if something was wrong. So the baggage stands in the open on the dock and
// the inspection line has an iron rail.
const QUAY = -34; // the west edge of the dock; the harbour starts here

export default function ellisLayout() {
  const items = [];
  const SP = { x: 0, z: 112 };
  const placard = (x, z, [vx, vz], options) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, vx, vz), options }));

  // The harbour, both sides. Open water is the same problem whichever world needs it.
  items.push(prop('water-body', QUAY - 66, 12, { options: { width: 132, depth: 204, seed: 23, shore: false } }));
  items.push(prop('water-body', 112, 0, { options: { width: 130, depth: 210, seed: 27, shore: false } }));

  // --- 1. The ship -------------------------------------------------------------------------
  // She lies short of the quay with her bow in, and the pier runs out beside her. Activity 1 brings her
  // the last twenty-eight feet alongside: her bow stops four feet from the stone.
  const SHIP = [-28, 104];
  items.push(prop('ferry-pier', QUAY - 24, 88, { rotY: Math.PI / 2, options: { length: 46, width: 16, seed: 23 } }));
  items.push(prop('steamship', -117, 63, { rotY: Math.PI / 2, options: { length: 100, funnels: 2, seed: 17 } }));
  placard(-29.5, 93.5, SHIP, {
    eyebrow: 'How you got here', title: 'Steerage', accent: '#24262b',
    body: 'First and second class passengers were inspected in their cabins and walked straight off at Manhattan. Only steerage came to Ellis Island. Steerage was below the waterline at the stern, over the propellers — a fortnight in the noisiest, roughest berth on the ship, for about $30.',
  });
  items.push(
    activity(-22, 85, {
      number: 1, rotY: facing(-22, 85, ...SHIP), accent: '#a8593c',
      title: 'Bring the ship in to the pier',
      target: 'Click the big steamship → Program.',
      steps: [
        ctrlStep('repeat 14 times'),
        moveStep('move forward 2 feet', 1),
        ctrlStep('wait 0.4 seconds', 1),
      ],
      tip: 'Two feet at a time, with a pause — a ship this size comes alongside at walking pace and stops by reversing its engines. Try 12 ft with no wait and you will see why they do not.',
    }),
  );

  // --- 2. The Main Building -------------------------------------------------------------------
  const BUILDING = [3, 88];
  items.push(prop('ellis-main-building', 0, 12, { options: { width: 76, depth: 36, height: 27, seed: 5 } }));
  placard(-4, 80, BUILDING, {
    eyebrow: '1892 – 1954', title: 'The Main Building', accent: '#a8593c',
    body: 'Twelve million people came through this door. On the busiest single day, 17 April 1907, 11,747 were processed. Red brick with limestone trim and four copper domes — and for most arrivals this was the first American building they ever saw, from the deck of a ship.',
  });

  // --- 3. The baggage -------------------------------------------------------------------------
  const BAGGAGE = [12, 74];
  items.push(prop('baggage-pile', 26, 61, { rotY: 0.3, options: { count: 30, spread: 10, seed: 29 } }));
  items.push(prop('baggage-pile', 37, 74, { rotY: -0.4, options: { count: 22, spread: 7, seed: 33 } }));
  placard(16.4, 66, BAGGAGE, {
    eyebrow: 'Everything they owned', title: 'The baggage', accent: '#6b4a2c',
    body: 'You could bring what you could carry. People arrived with a trunk, or a bundle tied in a sheet, and left it in a heap on this dock while they were examined. Some never got it back. The photographs of the baggage room are the ones that carry the weight of the whole place.',
  });

  // --- 4. The inspection line -------------------------------------------------------------------
  const LINE = [4, 60];
  items.push(prop('inspection-line', -6, 43, { rotY: 0.1, options: { length: 28, seed: 31 } }));
  items.push(prop('manifest-board', -11, 51.5, { rotY: facing(-11, 51.5, ...LINE), options: { ship: 'SS PRINZESSIN', date: '17 APRIL 1907', souls: '1,806', seed: 37 } }));
  placard(2.6, 51, LINE, {
    eyebrow: 'Six seconds a person', title: 'The line inspection', accent: '#3a3f45',
    body: 'Doctors watched you walk up the stairs — that was the first test, and you never knew it was happening. At the top they looked at your eyes with a buttonhook for trachoma. A chalk letter on your coat meant a second look: E for eyes, H for heart, X for suspected mental illness. About 2% were sent back.',
  });

  // --- 5. Liberty across the water ----------------------------------------------------------------
  // About half a mile off, which at this distance makes her a silhouette -- and the
  // silhouette is the whole thing: raised arm, seven-ray crown, tablet, huge pedestal.
  const LIBERTY = [-29, 60];
  items.push(prop('statue-of-liberty', -132, -68, { rotY: 0.9, options: { scale: 0.5, seed: 11 } }));
  placard(-32.4, 51, LIBERTY, {
    eyebrow: 'Look at her feet', title: 'The broken chain', accent: '#74b09a',
    body: 'Almost nobody sees it, because you cannot from the ground: she is stepping out of a broken shackle. The statue was a gift from France marking the end of slavery as much as independence. The seven rays of her crown stand for the seven continents and seas.',
  });
  items.push(
    activity(-19, 48, {
      number: 2, rotY: facing(-19, 48, ...LIBERTY), accent: '#74b09a',
      title: 'Make the ship signal, and Liberty answer',
      target: 'Two stacks. Give the first to the STEAMSHIP, the second to the Statue of Liberty.',
      steps: [
        ctrlStep('forever'),
        lookStep('say land ahead', 1),
        ctrlStep('wait 6 seconds', 1),
        ctrlStep('when an object says land ahead'),
        lookStep('change color to #ffd27f', 1),
        ctrlStep('wait 2 seconds', 1),
        lookStep('change color to #7fd4c4', 1),
      ],
      tip: 'Two objects, two stacks, one message. "when an object says" does not care WHICH object spoke, so give the same listening stack to the Main Building as well and both answer at once. Liberty really was a dull brown when she arrived — copper turns green as it weathers, and it took about thirty years.',
    }),
  );

  // --- The rest of the harbour --------------------------------------------------------------------
  // A smaller steamer works up and down the east channel for ever, past the end of the building. Each
  // half circle is eighteen short glides and turns, twelve feet in radius.
  const comeAbout = () => block('repeat', { count: 18 }, [block('glide', { feet: 2.094, seconds: 1, ease: 'straight' }), block('rotate', { degrees: 10 })]);
  items.push(prop('steamship', 126, 20, {
    rotY: Math.PI, homeFromRecord: true, options: { length: 78, funnels: 1, seed: 47 },
    program: [block('forever', {}, [
      block('glide', { feet: 80, seconds: 40, ease: 'straight' }), comeAbout(),
      block('glide', { feet: 80, seconds: 40, ease: 'straight' }), comeAbout(),
    ])],
  }));
  items.push(prop('ferry-pier', 50, 92, { rotY: Math.PI, options: { length: 40, width: 14, seed: 45 } }));
  items.push(prop('capitol-flag-pole', 19, 47, { options: { height: 30, seed: 41 } }));

  // Lamps carry no light: this is a bright cold morning, and a PointLight is the most expensive thing an
  // integrated GPU is asked for here.
  [[-17, 72], [24, 90], [-30, 44], [31, 48]].forEach(([x, z], i) => items.push(prop('lamp-post', x, z, { options: { height: 13, seed: 100 + i, lit: false } })));
  items.push(prop('bench', -12, 68, { rotY: facing(-12, 68, 0, 20), options: { length: 5 } }));
  [[-26, 128], [28, 126], [36, 108], [-14, 132]].forEach(([x, z], i) => {
    items.push(prop('shade-tree', x, z, { options: { height: 20 + (i % 2) * 5, seed: 200 + i * 9, leafColor: 0x4c6b3a } }));
  });

  return {
    theme: 'ellis', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'pavers', ground: '#b4babd',
      features: [
        { x: -100, z: 12, w: 132, d: 204, color: '#8fbbd6' }, { x: 112, z: 0, w: 130, d: 210, color: '#8fbbd6' },
        { x: 0, z: 13, w: 78, d: 42, color: '#c0705a' },
        { x: -58, z: 88, w: 46, d: 16, color: '#a08a68' }, { x: 50, z: 92, w: 14, d: 40, color: '#a08a68' },
        { x: -117, z: 63, w: 100, d: 28, color: '#4a4f57' },
        { x: -132, z: -68, r: 30, color: '#9ccbb5' },
      ],
      stops: [
        { title: 'The Steamship', icon: '🚢', view: [...SHIP, -96, 64, 20], via: [[-9, 111]], side: 1 },
        { title: 'The Main Building', icon: '🏛️', view: [...BUILDING, 0, 36, 17], via: [[-24, 95], [-12, 91]], post: [10.4, 78.4] },
        { title: 'The Baggage', icon: '🧳', view: [...BAGGAGE, 28, 62, 4], via: [[1.5, 80], [5.5, 74]], side: -1 },
        { title: 'The Inspection Line', icon: '🩺', view: [...LINE, -5, 40, 5], via: [[9, 67]], side: 1 },
        { title: 'Lady Liberty', icon: '🗽', view: [...LIBERTY, -132, -68, 58], via: [[-8, 60]], post: [-39, 53], pin: [-60, 20] },
      ],
    },
  };
}
