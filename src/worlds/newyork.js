import { prop, model, block, facing, ctrlStep, moveStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// 1940's New York -- Broadway at Times Square, summer 1949
// ---------------------------------------------------------------------------

// Modelled from a colour photograph of Times Square looking north, taken while "The
// Barkleys of Broadway" was on at Loew's State -- which dates it to the summer of 1949.
//
// The whole layout is one avenue running north (-Z) with a single cross street, and every
// number below hangs off three lines:
//
//   * the ROADWAY is x = -17..17, the SIDEWALKS x = +/-17..27, the BUILDING FACES x = +/-27.
//   * a west-side building faces east, so it is placed at x = -(27 + depth/2) with
//     rotY = +PI/2; an east-side one mirrors that with -PI/2. CityProps authors every
//     building and vehicle facing +Z.
//   * anything standing ON the sidewalk is placed at y = WALK, because the sidewalk is a
//     6in slab of its own and the terrain is underneath it. Vehicles get y = ROAD.
//
// A 54ft gap between facades is narrower than the real Broadway and that is deliberate.
// The camera's 70 degree fov is VERTICAL -- a 16:9 screen sees about 51 degrees either
// side -- so at the true width the marquee across the street sits outside the frame and a
// student arrives looking at empty road. At 54ft it fills the left of the view on arrival,
// which is what the photograph does.
//
// The scale reference throughout is the crowd in that photograph: no people are modelled
// anywhere in this world, but every height here is set against the ones in the picture. The
// cab roof is chest-high, the marquee clears the sidewalk by two of them, and the Bond statues
// stand four storeys up.
const NY_WALK = 0.5; // top of the sidewalk slab -- see cityStreet()
const NY_ROAD = 0.12; // top of the asphalt slab

// The student arrives on a paved square that closes the south end of the block, on the centre
// line, so the whole avenue is the first view: both marquees, two cars coming, and BOND at the
// head of it. Nobody stands in traffic to see it, and the map and the stage have somewhere to be.
const NY_SPAWN = { x: 0, z: 84, yaw: 0 };
const SQUARE = { from: 56, to: 104 };

// The lamp line: three feet in from the kerb, which clears the shop awnings overhead and
// still lets the crook hang its lamp four feet out over the roadway.
const NY_WEST_WALK = -20;
const NY_EAST_WALK = 20;

const floorAt = (x, z) => {
  const side = Math.abs(x);
  if (side < 17) return z > SQUARE.from && z < SQUARE.to ? 0.7 : 0.3;
  return side < 27 && z > -85 && z < 105 && !(z > -59 && z < -25) ? NY_WALK : 0;
};

export default function newYorkLayout() {
  const items = [];
  const west = (depth) => -(27 + depth / 2);
  const east = (depth) => 27 + depth / 2;
  const W = Math.PI / 2; // a west-side building turns its face east
  const E = -Math.PI / 2;

  // --- the street ------------------------------------------------------------------------
  // Offset to z = 10 so the single cross street lands at world z = -42 and the block the
  // student spawns in is the long one. `crossings` are in the prop's own frame.
  items.push(
    prop('city-street', 0, 10, {
      options: { length: 190, roadWidth: 34, walkWidth: 10, crossings: [-52], seed: 5 },
    })
  );

  items.push(prop('plaza-paving', 0, (SQUARE.from + SQUARE.to) / 2, {
    y: 0.36, options: { width: 34.4, depth: SQUARE.to - SQUARE.from, tone: 2, bands: 0, seed: 57 },
  }));

  // --- primary model 2: the Barkleys of Broadway theatre --------------------------------
  // On the left of the arrival view, 84ft up the block.
  items.push(prop('broadway-theatre', west(30), 0, { rotY: W, options: { width: 48, depth: 30, height: 96, seed: 15 } }));

  // --- primary model 3: BOND ---------------------------------------------------------------
  // Squarely at the head of the avenue, across the cross street, so the whole view
  // terminates on it. Its face lands at z = -70; the roadway and the sidewalk behind that
  // line run on under the building, which costs nothing and saves cutting the slab.
  items.push(prop('bond-building', 0, -86, { options: { width: 54, depth: 32, seed: 27 } }));

  // --- the rest of the west side ------------------------------------------------------------
  items.push(prop('storefront-row', west(18), 42, {
    rotY: W,
    options: { length: 32, depth: 18, height: 24, shops: ['DRUGS', 'HABERDASHER', 'LUNCHEONETTE'], seed: 33 },
  }));
  items.push(prop('city-building', west(28), 78, {
    rotY: W,
    options: { width: 36, depth: 28, height: 62, style: 'brick', seed: 44 },
  }));
  // The Hotel Astor's copper mansard, showing past BOND's left shoulder.
  items.push(prop('city-building', -45, -84, {
    rotY: W,
    options: { width: 46, depth: 36, height: 74, style: 'mansard', seed: 51 },
  }));
  items.push(prop('city-building', -66, -44, {
    rotY: W,
    options: { width: 36, depth: 30, height: 68, style: 'stone', seed: 58 },
  }));

  // --- the east side --------------------------------------------------------------------------
  items.push(prop('theatre-front', east(26), 4, {
    rotY: E,
    options: {
      width: 44, depth: 26, height: 52, wallColor: 0xa4906f,
      marqueeFace: '#a8202b',
      marqueeLines: [
        { text: 'HOME OF THE BRAVE', size: 0.34, color: '#f7f1de' },
        { text: 'PRODUCED BY STANLEY KRAMER  ·  RELEASED THRU UNITED ARTISTS', size: 0.12, color: '#ffd766' },
      ],
      bladeText: 'ASTOR',
      bladeFace: '#123a6b',
      bladeHeight: 22,
      seed: 19,
    },
  }));
  items.push(prop('storefront-row', east(18), 44, {
    rotY: E,
    options: { length: 30, depth: 18, height: 26, shops: ['CAFETERIA', 'HATS', 'SHOE REPAIR'], seed: 62 },
  }));
  items.push(prop('city-building', east(30), 80, {
    rotY: E,
    options: { width: 34, depth: 30, height: 70, style: 'stone', seed: 66 },
  }));
  // The distant setback tower, showing past BOND's right shoulder.
  items.push(prop('city-building', 47, -82, {
    rotY: E,
    options: { width: 40, depth: 40, height: 124, style: 'setback', seed: 71 },
  }));
  items.push(prop('city-building', 62, -44, {
    rotY: E,
    options: { width: 36, depth: 30, height: 66, style: 'brick', seed: 74 },
  }));

  // --- background skyline ------------------------------------------------------------------------
  // Taller than everything on the block, and set well back, so they read as the next
  // streets over rather than as this one. Without them the sky comes down to the rooftops
  // and a 400ft ground plane reads as a film set.
  // `detail: 'far'` on every one of these. A window a student can walk up to is worth a
  // frame, a mullion, a transom, a moulded sill and a lintel; one on the next street over
  // at a hundred and thirty feet is worth its reveal and a sill, and nothing else survives
  // the distance anyway. Eight towers multiply that difference by eight.
  for (const [x, z, w, d, h, style, seed] of [
    [-80, 26, 44, 44, 118, 'setback', 81],
    [-76, -14, 40, 40, 96, 'stone', 84],
    [-94, 84, 48, 48, 128, 'setback', 87],
    [80, 22, 42, 42, 104, 'stone', 90],
    [88, -14, 38, 38, 88, 'brick', 93],
    [92, 82, 44, 44, 112, 'setback', 96],
    [-30, 128, 46, 40, 92, 'stone', 99],
    [34, 132, 42, 40, 84, 'brick', 102],
  ]) {
    items.push(prop('city-building', x, z, { options: { width: w, depth: d, height: h, style, detail: 'far', seed } }));
  }

  // --- primary model 4: the street lights -----------------------------------------------------
  // The crook reaches along the prop's +X, so a west-side lamp needs no rotation and an
  // east-side one is turned through 180 degrees to hang its lamp over the roadway.
  //
  // Two placement rules, both found by an overlap sweep rather than by eye:
  //
  //  * They stand at x = +/-20, three feet in from the kerb, NOT at 22. The shop awnings
  //    reach out to x = 22 at 11ft up, so a lamp on the 22 line grows straight through
  //    one -- and the awning hides the crook, which is the whole point of the object.
  //  * NOTHING between z = -20 and z = 23. That band is the two theatre marquees, which
  //    project 8-9ft over the sidewalk at 11-19ft up; a 21ft lamp post inside one goes
  //    through the roof of it. The block is well lit by the marquees themselves anyway.
  //
  // Only two carry a real PointLight -- see the note in bishopCrookLamp(). The rest are
  // lit glass, which is all that reads from 60ft in daylight, and it keeps this world off
  // a dozen point lights on a machine that has to pay for each one per fragment.
  for (const [z, lit] of [[90, false], [32, true], [-72, false]]) {
    items.push(prop('bishop-crook-lamp', NY_WEST_WALK, z, { y: NY_WALK, options: { light: lit } }));
    items.push(prop('bishop-crook-lamp', NY_EAST_WALK, z, { y: NY_WALK, rotY: Math.PI, options: { light: lit } }));
  }

  // --- primary model 1: the yellow taxi, and the traffic around it -----------------------------
  // Traffic keeps right: southbound cars are on the west side and come toward the student,
  // northbound ones are on the east and go away. Six vehicles is enough to read as traffic, and
  // each one costs as much as a small building.
  //
  // Activity 1's cab. It has twenty clear feet in front of it, to the edge of the square.
  items.push(prop('taxi-cab', -12.4, 24, { y: NY_ROAD, options: { fleetNumber: '2-B-71', seed: 7 } }));
  // Activity 2's cab, stopped outside the theatre. Its copies land at x = -4, 5 and 14, so
  // nothing else stands across the road at z = -10.
  items.push(prop('taxi-cab', -13, -10, { y: NY_ROAD, options: { fleetNumber: '4-A-19', seed: 11 } }));

  // The two-tone sedan in the foreground of the photograph -- cream over red.
  items.push(prop('sedan-car', -4.4, 33, { y: NY_ROAD, options: { bodyColor: 0xb8342a, topColor: 0xe6dcc2, seed: 5 } }));
  items.push(prop('sedan-car', 4.6, 10, { y: NY_ROAD, rotY: Math.PI, options: { bodyColor: 0x232a38, seed: 9 } }));
  items.push(prop('city-bus', 13, 36, { y: NY_ROAD, rotY: Math.PI, options: { route: '7  BROADWAY', seed: 4 } }));

  // A cab that never stops: east through the crossing, round, and back again, for as long as
  // anybody watches. Eighteen short glides and turns make each U-turn a circle five feet in
  // radius, so its lanes are ten feet apart and it comes back to exactly where it began.
  const uTurn = () => block('repeat', { count: 18 }, [
    block('glide', { feet: 0.873, seconds: 0.11, ease: 'straight' }), block('rotate', { degrees: 10 }),
  ]);
  items.push(prop('taxi-cab', -8, -37, {
    y: NY_ROAD, rotY: Math.PI / 2, homeFromRecord: true, options: { fleetNumber: '1-C-08', seed: 13 },
    program: [block('forever', {}, [
      block('glide', { feet: 32, seconds: 4, ease: 'straight' }), uTurn(),
      block('glide', { feet: 32, seconds: 4, ease: 'straight' }), uTurn(),
    ])],
  }));

  // --- street furniture ---------------------------------------------------------------------------
  // ONE signal, on the east corner of the crossing. The south side of this block is
  // theatre frontage end to end, and a 17ft signal head standing on it ends up inside the
  // Barkleys marquee; the west corner is where the way home stands.
  items.push(prop('traffic-signal', 20, -62, { y: NY_WALK }));
  items.push(prop('street-sign', 25.4, -23.4, { y: NY_WALK, rotY: -0.3, options: { street: 'W 45 ST', notice: 'NO STANDING' } }));
  items.push(prop('fire-hydrant', 25, 54, { y: NY_WALK }));
  items.push(prop('newsstand', -24, 68, { y: NY_WALK, rotY: W }));
  // On the square rather than the sidewalk, which it filled from the kerb to the shop windows.
  items.push(prop('subway-entrance', -11.5, 98, { y: 0.7, rotY: Math.PI, options: { label: 'SUBWAY' } }));

  // Painted wall advertising, hung on the facades either side. Mounted just clear of the
  // face line (x = +/-26.6) and turned to match the wall it hangs on.
  items.push(prop('wall-sign', 26.6, 6, {
    y: 34, rotY: E,
    options: { width: 22, height: 7, face: '#7d1c26', lines: [
      { text: 'ASTORIA', size: 0.42, color: '#ffd766' },
      { text: '4 BIG ACTS  ·  DANCING NIGHTLY', size: 0.16, color: '#f7f1de' },
    ] },
  }));
  items.push(prop('wall-sign', -26.6, 78, {
    y: 32, rotY: W,
    options: { width: 20, height: 6.5, face: '#14355e', lines: [
      { text: 'TWO TROUSER SUITS', size: 0.28, color: '#f7f1de' },
      { text: '$38.50', size: 0.36, color: '#ffd766' },
    ] },
  }));
  items.push(prop('wall-sign', 26.6, 80, {
    y: 30, rotY: E,
    options: { width: 20, height: 6, face: '#1d4a2e', lines: [
      { text: 'TIMES SQ. CAFETERIA', size: 0.3, color: '#f7f1de' },
      { text: 'OPEN ALL NIGHT', size: 0.2, color: '#ffd766' },
    ] },
  }));

  // --- the way home -----------------------------------------------------------------------------------
  // The return half of the pair in the Library. A one-way door would strand a student here
  // with only the menu to get out, and the menu is exactly what this world is not in.
  // On the corner under BOND, not beside the spawn: a door home right where you arrive is a
  // door most students press before they have seen anything.
  items.push(prop('world-portal', -21.4, -67, {
    y: NY_WALK,
    rotY: 0.12,
    options: {
      title: 'THE LIBRARY',
      subtitle: 'Back to the reading room — the billboard behind the building brings you here again',
      world: 'library',
      accent: '#1f6b8a',
      width: 11,
      height: 6.4,
      postHeight: 11.5,
    },
  }));

  // --- placards, each at its own stop ------------------------------------------------------------
  const placard = (x, z, vx, vz, options) => items.push(prop('info-placard', x, z, { y: floorAt(x, z), rotY: facing(x, z, vx, vz), options }));
  placard(-8.2, 54, -1, 58, {
    eyebrow: 'At the curb',
    title: 'Why the cabs are yellow',
    body: 'A Chicago cab owner read a study saying yellow was the easiest colour to pick out at a distance, and painted his whole fleet. New York followed. This one is about 17 feet long — a foot longer than a modern taxi, and a foot taller.',
  });
  placard(17.9, 0.6, 24.4, 6, {
    eyebrow: 'Summer 1949',
    title: 'What is playing',
    body: '"The Barkleys of Broadway" put Fred Astaire and Ginger Rogers back together after ten years apart, and it was the only film they made in colour. On this side of the street, "Home of the Brave" had opened in May.',
  });
  placard(24, -16.5, 20, -8, {
    eyebrow: 'Straight ahead',
    title: 'The BOND sign',
    body: 'Two stone figures four storeys up, a lit disc between them, and letters you could read from six blocks away. Times Square was already the brightest place in America — the signs were lit in broad daylight, which is why they are lit here too.',
  });
  placard(8.8, 83.5, 1.6, 70.8, {
    eyebrow: 'Look up',
    title: "The bishop's crook",
    body: 'Cast iron, twenty-one feet to the curl, with the lamp hung out over the roadway so the light lands on the street and not on the sidewalk. New York put up thousands of them from the 1890s; a few hundred are still standing.',
  });

  // --- the two programming activities ---------------------------------------------------------------
  // Both target objects a student can actually PICK: the cabs are separate records from the
  // street they stand on.
  items.push(
    activity(-23, 36, {
      number: 1,
      y: NY_WALK,
      rotY: facing(-23, 36, -1, 58),
      accent: '#e0a022',
      title: 'Send the yellow cab down Broadway and back',
      target: 'Click the taxi stopped in the road → Program.',
      steps: [
        ctrlStep('forever'),
        ctrlStep('repeat 20 times', 1),
        moveStep('move forward 1 feet', 2),
        moveStep('rotate 180 degrees', 1),
        ctrlStep('repeat 20 times', 1),
        moveStep('move forward 1 feet', 2),
        moveStep('rotate 180 degrees', 1),
      ],
      tip: 'Both loops say the same thing, because move forward follows whichever way the cab is pointing right now — and the rotate 180 in the middle is what turns it round. Try wait 0.05 seconds inside a loop to slow it to a crawl.',
    })
  );
  items.push(
    activity(-23.4, 4.6, {
      number: 2,
      y: NY_WALK,
      rotY: facing(-23.4, 4.6, -4, 16),
      accent: '#c1272d',
      title: 'Fill the avenue with cabs',
      target: 'Click the taxi outside the theatre → Program.',
      steps: [
        ctrlStep('repeat 3 times'),
        ctrlStep('duplicate 9 ft away', 1),
        ctrlStep('wait 0.5 seconds', 1),
      ],
      tip: 'Duplicate always drops the copy to the EAST, so the rank marches away from you across the road. Each copy comes out a little further along, which is why three of them do not land in a heap. The copies do not duplicate themselves — that is on purpose.',
    })
  );

  items.push(...browserStation(13, 81.5, { faceX: NY_SPAWN.x, faceZ: NY_SPAWN.z, y: 0.7 }));

  // Down Broadway, in the gap at the south end of the block: the tallest building in the world in
  // 1949, eleven streets away.
  items.push(model('empire-state-building', 4, 186, { square: true, rotY: Math.PI, scale: 3.4 }));

  return {
    theme: 'newyork', spawn: { ...NY_SPAWN }, items,
    trail: {
      surface: false, posts: 'metal', loop: true, floorAt, ground: '#c9c4b8',
      features: [
        { x: 0, z: 10, w: 34, d: 190, color: '#7d8088' }, { x: 0, z: -42, w: 78, d: 34, color: '#7d8088' },
        { x: 0, z: 80, w: 34, d: 48, color: '#ddd6c8' },
        { x: -42, z: 0, w: 30, d: 48, color: '#a8adc4' }, { x: 40, z: 4, w: 26, d: 44, color: '#c99b93' },
        { x: 0, z: -86, w: 54, d: 32, color: '#b9a98c' },
        { x: -36, z: 42, w: 18, d: 32, color: '#a9a08e' }, { x: 36, z: 44, w: 18, d: 30, color: '#a9a08e' },
        { x: -41, z: 78, w: 28, d: 36, color: '#b98c7c' }, { x: 42, z: 80, w: 30, d: 34, color: '#a9a08e' },
      ],
      via: [[-3, 68]],
      stops: [
        { title: 'The Yellow Cab', icon: '🚕', view: [-1, 58, -11, 30, 3], via: [[1.5, 68]], side: 1 },
        { title: 'The Picture Palace', icon: '🎬', view: [24.4, 6, -27, 2, 15], via: [[12, 58], [22.4, 52], [22.4, 30]], post: [15.4, 11.6], pin: [-28, 0] },
        { title: 'The BOND Sign', icon: '💡', view: [20, -8, -2, -70, 34], via: [[23, -1]], post: [18.2, -18], pin: [0, -72] },
        { title: 'Back to the Library', icon: '🚪', view: [-20.5, -48, -21.4, -67, 7], via: [[21.6, -14], [21, -22.8], [-17, -23.6], [-20.5, -30]], post: [-14.8, -57] },
        { title: 'Fill the Avenue', icon: '🚖', view: [-4, 16, -14, -6, 3], via: [[-18.4, -28], [-18, 1]], post: [-1.5, 5] },
        { title: 'Down Broadway', icon: '🏙️', view: [1.6, 70.8, 4, 110, 21], via: [[1.4, 24], [1.2, 41], [-2.4, 47]], post: [-5.5, 84], pin: [4, 104] },
      ],
    },
  };
}
