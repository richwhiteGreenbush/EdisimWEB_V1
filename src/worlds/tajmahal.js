import {
  prop, model, facing, ctrlStep, moveStep, lookStep, activity, browserStation,
} from './kit.js';

// ---------------------------------------------------------------------------
// The Taj Mahal
// ---------------------------------------------------------------------------

// The classic view: standing just inside the great gate, on the axis, with the canal
// running away to the plinth.
//
// The whole complex is a symmetry argument, so the BUILDINGS and the planting are written as mirrored
// pairs: if one of those has a single position here it is because it genuinely is on the centre line.
// The two garden exhibits (the cenotaphs and the inlay) are ours, and stand in the two front quarters.
// The trail goes up the east side of the water, across in front of the tomb, and back down the west.
export default function tajLayout() {
  const items = [];
  const SP = { x: 0, z: 132 };
  const TAJ_Z = -68;

  // --- The mausoleum ------------------------------------------------------
  items.push(prop('taj-mahal', 0, TAJ_Z, { options: { width: 75, height: 100, seed: 5 } }));

  // The four minarets, on the corners of the plinth. Each leans OUTWARD, which is what the
  // `rotY` is doing here: the builder tilts about its own local X, so turning the prop to
  // face the centre and then tipping it forward would lean it IN. Facing away is what
  // leans it out.
  const MIN = 64;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
    const x = sx * MIN;
    const z = TAJ_Z + sz * MIN;
    items.push(prop('taj-minaret', x, z, {
      rotY: facing(0, TAJ_Z, x, z),
      options: { height: 57, lean: 2, stages: 3, seed: 7 + i },
    }));
  });
  items.push(
    prop('info-placard', 48, 12, {
      rotY: facing(48, 12, 40, 26),
      options: {
        eyebrow: 'They lean on purpose', title: 'The four minarets', accent: '#c4bcaa',
        body: 'Each one tilts about two degrees away from the tomb. If an earthquake brought them down they would fall outward, away from the mausoleum — the same reasoning that puts a tree feller on the uphill side. They are also very slightly shorter than they look, because they are set on the plinth rather than beside it.',
      },
    }),
  );
  items.push(
    prop('info-placard', 14, 2.5, {
      rotY: facing(14, 2.5, 22, 12),
      options: {
        eyebrow: 'A tomb for one person', title: 'Why it was built', accent: '#a8503a',
        body: 'Shah Jahan built it for Mumtaz Mahal, who died in 1631 having their fourteenth child. It took more than twenty years, from 1632 to 1653, twenty thousand workers and a thousand elephants to haul the marble 200 miles from Makrana. He was deposed by his own son and spent his last eight years imprisoned in the fort downriver, where he could see it.',
      },
    }),
  );

  // --- The garden ---------------------------------------------------------
  // The charbagh: four quarters divided by water. The canal is the reason the building is
  // delivered twice, once in stone and once upside down.
  items.push(prop('charbagh-canal', 0, 66, { options: { length: 76, width: 10, jets: 5, seed: 17 } }));
  items.push(prop('charbagh-canal', 0, 9, { options: { length: 26, width: 10, jets: 3, seed: 19 } }));
  items.push(prop('charbagh-canal', 0, 28, { rotY: Math.PI / 2, options: { length: 62, width: 10, jets: 5, seed: 21 } }));

  // Cypresses in rows down the canal. Formal, evenly spaced, and dark: they are
  // architecture in a garden like this, not planting.
  //
  // They are set WIDE of the water and kept to one row a side: with more, the two things
  // they framed the view of were each other, and the mosque and the jawab -- the pair the
  // whole symmetry argument rests on -- were completely hidden behind them. They face the tomb, so the
  // activity's octagon curls out over the water.
  for (let i = 0; i < 6; i++) {
    for (const sx of [-1, 1]) {
      items.push(prop('garden-cypress', sx * 17, 44 + i * 12, { rotY: Math.PI, options: { height: 18 + (i % 3), seed: 300 + i * 5 + (sx > 0 ? 1 : 0) } }));
    }
  }

  // --- The flanking buildings --------------------------------------------
  // The mosque west, the jawab east. The jawab was never a mosque and has no mihrab: it
  // exists so the composition is symmetrical, which tells you what mattered here.
  items.push(prop('taj-mosque', -104, TAJ_Z, { rotY: Math.PI / 2, options: { width: 46, depth: 22, height: 26, seed: 13 } }));
  items.push(prop('taj-mosque', 104, TAJ_Z, { rotY: -Math.PI / 2, options: { width: 46, depth: 22, height: 26, seed: 14 } }));
  items.push(
    prop('info-placard', -70.9, -36.2, {
      rotY: facing(-70.9, -36.2, -57, -38),
      options: {
        eyebrow: 'One of these is not a mosque', title: 'The mosque and the jawab', accent: '#8e4130',
        body: 'The building on the west is a working mosque, facing Mecca. The one on the east is its mirror image and always has been empty — jawab means "answer". It was built purely so that the view has the same thing on both sides. Symmetry mattered more than function, and that is the argument of the whole complex.',
      },
    }),
  );

  // --- The gate -----------------------------------------------------------
  items.push(prop('taj-gateway', 0, 158, { rotY: Math.PI, options: { width: 62, height: 46, depth: 20, seed: 11 } }));
  items.push(
    prop('info-placard', -21.6, 110.5, {
      rotY: facing(-21.6, 110.5, -34, 104),
      options: {
        eyebrow: 'You are meant to arrive through it', title: 'The great gate', accent: '#a8503a',
        body: 'From outside, the gate hides the Taj completely. You walk through the arch and the whole building appears at once, framed and reflected. That is the design: the complex is arranged so the first view is a single event. Red sandstone here, white marble there — the colour change is doing the same work.',
      },
    }),
  );

  // --- Inside the tomb, brought out into the garden -----------------------
  // The real screens stand in an eight-sided ring round the two cenotaphs. Three sides are left off so
  // that they can be seen. Shah Jahan's really is off-centre: it is the only thing here that is.
  const T = { x: 66, z: 70 };
  for (let i = 0; i < 8; i++) {
    const a = facing(T.x, T.z, 40, 76) + (i * Math.PI) / 4;
    if (i === 0 || i === 1 || i === 7) continue;
    items.push(prop('marble-screen', T.x + Math.sin(a) * 11.6, T.z + Math.cos(a) * 11.6, { rotY: a, options: { width: 9.4, height: 7.4, seed: 23 + i } }));
  }
  const turn = facing(T.x, T.z, 40, 76);
  items.push(prop('cenotaph', T.x, T.z, { rotY: turn, options: { length: 8, width: 3.6, height: 4, ornate: false, seed: 29 } }));
  items.push(prop('cenotaph', T.x - Math.sin(turn) * 5.6, T.z - Math.cos(turn) * 5.6, { rotY: turn, options: { length: 9, width: 4, height: 4.6, ornate: true, seed: 31 } }));
  items.push(
    prop('info-placard', 50, 63, {
      rotY: facing(50, 63, 40, 76),
      options: {
        eyebrow: 'Both of these are empty', title: 'The cenotaphs', accent: '#c4bcaa',
        body: 'The two marble boxes under the dome are markers. The real graves are in a plain crypt below, unmarked and closed. Mumtaz\'s marker is dead centre; Shah Jahan\'s was squeezed in beside it after he died, and it is the ONLY thing in the entire building that is not symmetrical.',
      },
    }),
  );

  // --- Jewels in stone ----------------------------------------------------
  items.push(prop('taj-inlay-panel', -62, 56, { rotY: facing(-62, 56, -40, 64), options: { width: 9, height: 10, seed: 37 } }));
  items.push(
    prop('info-placard', -49, 68.5, {
      rotY: facing(-49, 68.5, -40, 64),
      options: {
        eyebrow: 'Not paint: stone', title: 'Flowers cut from gems', accent: '#2f5fa8',
        body: 'Every flower on the Taj is a jigsaw of real stones: red carnelian, blue lapis, green jade. Craftsmen cut each piece from a thin slice of stone, carved a hollow in the marble that fitted it exactly, and glued it in. Look for the middle line. Everything on the left has a partner on the right.',
      },
    }),
  );
  items.push(model('sitar', -52, 80, { rotY: facing(-52, 80, -36, 72) }));

  // --- Grounds ------------------------------------------------------------
  [[34, 100], [34, 48], [66, 98], [66, 36], [88, 70]].forEach(([x, z], i) => {
    for (const sx of [-1, 1]) items.push(prop('flower-bed', sx * x, z, { options: { width: 14, depth: 6, seed: 700 + i * 9 + (sx > 0 ? 4 : 0) } }));
  });
  [[92, 104], [96, 40], [118, 76], [126, 12], [58, 126], [112, 132], [140, -40], [138, -100], [104, -128], [60, -146], [22, -154]].forEach(([x, z], i) => {
    for (const sx of [-1, 1]) items.push(prop('shade-tree', sx * x, z, { rotY: i * 1.1 * sx, options: { height: 22 + (i % 3) * 4, seed: 900 + i * 7, leafColor: 0x5c8a3c } }));
  });

  items.push(...browserStation(-24, 122, { faceX: SP.x, faceZ: SP.z }));

  // --- Programming challenges ---------------------------------------------
  items.push(
    activity(62, 26, {
      number: 1, rotY: facing(62, 26, 40, 26), accent: '#c4bcaa',
      title: 'Straighten a minaret',
      target: 'Click any one of the four minarets → Program.',
      steps: [
        lookStep('say leaning'),
        ctrlStep('wait 1 seconds'),
        moveStep('move up by 14 feet'),
        ctrlStep('wait 1 seconds'),
        moveStep('move up by -14 feet'),
        lookStep('set opacity to 45 %'),
      ],
      tip: 'Lift one out of the row and the lean is obvious against the three that are left. Then set opacity to 45% and you can see the tomb straight through it. Put it back with set opacity to 100% — or with go back to start, which undoes everything at once.',
    }),
  );
  items.push(
    activity(-11.5, 98, {
      number: 2, rotY: facing(-11.5, 98, 0, 113), accent: '#a8503a',
      title: 'Send a cypress down the canal',
      target: 'Click a cypress beside the water → Program.',
      steps: [
        ctrlStep('repeat 8 times'),
        moveStep('glide 12 feet over 1.5 seconds', 1),
        lookStep('change size by -8 %', 1),
        moveStep('rotate 45 degrees', 1),
        moveStep('go back to start'),
      ],
      tip: 'It shrinks as it goes, so it looks like it is walking away from you. Go back to start puts it exactly where it began — position, turn and size all at once — which is the block to reach for whenever a program has made a mess.',
    }),
  );

  return {
    theme: 'tajmahal', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'pavers', color: 0xd8b49a, loop: true, ground: '#bcd68a',
      features: [
        { x: 0, z: TAJ_Z, w: 96, d: 96, color: '#f7f2e8' }, { x: 0, z: 50, w: 10, d: 108, color: '#6fb0c0' }, { x: 0, z: 28, w: 62, d: 10, color: '#6fb0c0' },
        { x: -104, z: TAJ_Z, w: 22, d: 46, color: '#c0705a' }, { x: 104, z: TAJ_Z, w: 22, d: 46, color: '#c0705a' }, { x: 0, z: 158, w: 62, d: 20, color: '#c0705a' },
      ],
      via: [[-20, 126], [-6, 141]],
      stops: [
        { title: 'The Long Pool', icon: '⛲', view: [0, 113, 0, TAJ_Z, 34], pin: [0, 84] },
        { title: 'Inside the Tomb', icon: '💎', view: [40, 76, T.x, T.z, 4], via: [[25, 104], [28, 86]] },
        { title: 'Leaning Towers', icon: '🗼', view: [40, 26, 64, -4, 24], via: [[46, 52]] },
        { title: 'The White Tomb', icon: '🕌', view: [22, 12, 0, -34, 30], pin: [0, TAJ_Z], side: 1 },
        { title: 'Matching Buildings', icon: '🪞', view: [-57, -38, -104, -72, 10], via: [[0, -11], [-30, -10], [-56, -14]], pin: [-104, TAJ_Z] },
        { title: 'Jewels in Stone', icon: '🌸', view: [-40, 64, -62, 56, 6], via: [[-76, -20], [-72, 8], [-50, 24]] },
        { title: 'The Great Gate', icon: '🚪', view: [-34, 104, 0, 158, 16], via: [[-30, 84]], pin: [0, 158] },
      ],
    },
  };
}
