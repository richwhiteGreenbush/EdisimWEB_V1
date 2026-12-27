import { prop, block, orb, facing, browserStation, ORB_WARM, ORB_WHITE } from './kit.js';

// ---------------------------------------------------------------------------
// Space Station Survival
// ---------------------------------------------------------------------------

// A construction deck in low Mars orbit, laid out around FIVE BUILDING CHALLENGES.
//
// THE DECK IS A PLAN. Each challenge board stands beside a colour-coded bay painted on the
// plating, and the bay is where that build goes -- so "build a solar wing in bay 2" names
// somewhere a student can walk to and stand in. That is the difference between a build
// challenge and a suggestion, and it is what A Bug's Life's avenue of boards was reaching
// for without having anywhere to put the results.
//
// The middle of the deck is kept CLEAR for the same reason it is in My World: a fresh
// construction piece lands PRIMITIVE_SPAWN_DISTANCE (10ft) ahead of the student and spirals
// outward, so anything parked there is something to build around. Every finished module is
// pushed to the far side or the flanks.
export default function stationLayout() {
  const items = [];
  const SP = { x: 0, z: 86 };
  const HOME = [0, 42]; // the last stop, in the middle of the deck: the whole station against Mars

  // --- Mars ---------------------------------------------------------------
  // A 150ft sphere sunk so only its upper cap clears the deck. absoluteY and a large
  // negative y: that is what makes it a world being ORBITED rather than a ball parked next
  // to the station, and it is placed BEYOND the deck so the horizon of the planet and the
  // edge of the plating are not fighting for the same line.
  //
  // It is the animated object: a planet turning about its own vertical is exactly what
  // `rotate` drives. 0.08 degrees is 0.04 a FRAME (forever yields on top of rotate's own
  // yield), which is about 2.4 degrees a second -- one rotation in two and a half minutes.
  // Slow enough to be noticed rather than watched.
  //
  // ITS CENTRE HAS TO BE ABOVE THE DECK'S HORIZON, and that is not a framing preference,
  // it is the only arrangement that reads as a sphere. A flat deck with the eye 5ft above it
  // hides everything below about -2 degrees whatever size the deck is, so a planet centred
  // below that line is cut through ABOVE its own equator -- and a circle cut above its
  // equator is a dome. Every version that sat Mars low came out as a hill: at radius 150 and
  // 320ft it was a hill close up, at radius 400 and 780ft it was a hill 700ft wide.
  //
  // 340ft of radius at ~780ft away spans about 48 degrees across and sits with its centre
  // ~6 degrees UP, so the visible part runs from the deck edge to 28 degrees and curves back
  // in on both sides. The bottom third stays hidden behind the deck, which is what a real
  // window over a planet looks like, and the top clears the 35-degree half-fov with room.
  items.push(prop('mars-globe', 0, -690, {
    y: 86,
    absoluteY: true,
    options: { radius: 340, seed: 75 },
    program: [block('forever', {}, [block('rotate', { degrees: 0.08 })])],
  }));

  // --- The deck -----------------------------------------------------------
  items.push(prop('station-deck', 0, 10, { y: 0.06, absoluteY: true, options: { width: 230, depth: 230, seed: 45 } }));

  // --- The station itself, ringing the working area ------------------------
  items.push(prop('docking-node', 0, -46, { options: { radius: 8, seed: 15 } }));
  items.push(prop('station-module', -30, -46, {
    rotY: Math.PI / 2,
    options: { length: 40, radius: 6.5, bay: 'habitat', seed: 3 },
  }));
  items.push(prop('station-module', 30, -46, {
    rotY: Math.PI / 2,
    options: { length: 40, radius: 6.5, bay: 'lab', seed: 4 },
  }));
  items.push(prop('station-module', 0, -76, {
    options: { length: 34, radius: 6, bay: 'store', seed: 5 },
  }));
  items.push(prop('station-cupola', 0, -22, { options: { radius: 7.5, seed: 9 } }));

  items.push(prop('truss-segment', -62, -38, { rotY: Math.PI / 2, options: { length: 34, size: 6, bays: 5, seed: 33 } }));
  items.push(prop('truss-segment', 62, -38, { rotY: Math.PI / 2, options: { length: 34, size: 6, bays: 5, seed: 34 } }));
  items.push(prop('solar-array', -76, -48, { rotY: 0.2, options: { span: 46, width: 12, seed: 21 } }));
  items.push(prop('solar-array', 76, -48, { rotY: -0.2, options: { span: 46, width: 12, seed: 22 } }));
  items.push(prop('radiator-panel', -50, -74, { rotY: 0.4, options: { span: 28, width: 9, panels: 3, seed: 27 } }));
  items.push(prop('radiator-panel', 50, -74, { rotY: -0.4, options: { span: 28, width: 9, panels: 3, seed: 28 } }));
  items.push(prop('antenna-dish', -27, -26, { rotY: 0.5, options: { radius: 7, seed: 69 }, motion: { kind: 'spin', speed: 0.15 } }));
  items.push(prop('robotic-arm', 20, -30, { rotY: 0.71, options: { reach: 34, seed: 39 } }));

  // --- The human-scale things ---------------------------------------------
  items.push(prop('eva-suit', -17, 23, { rotY: facing(-17, 23, ...HOME), options: { height: 7.4, seed: 63 } }));
  // One of them is out for a walk.
  items.push(prop('eva-suit', 13, -8, { y: 13, rotY: facing(13, -8, 0, 86), options: { height: 7.2, seed: 64 }, motion: { kind: 'float', speed: 0.35 } }));

  for (const [x, z, bay, seed] of [[-72, 37, 'store', 57], [72, 11, 'power', 58], [-72, 7, 'lab', 59]]) {
    items.push(prop('cargo-pod', x, z, { rotY: seed * 0.4, options: { size: 7, bay, seed } }));
  }
  for (const [x, z, bay, seed] of [[-66, 66, 'lab', 81], [66, 48, 'habitat', 82], [38, 62, 'power', 83], [-42, -28, 'store', 84]]) {
    items.push(prop('supply-crate', x, z, { rotY: seed * 0.3, options: { size: 3.6, bay, seed } }));
  }

  // --- FIVE BUILDING BAYS + their boards -----------------------------------
  // Bay marking, then the board beside it. The bay's colour and the board's accent are the
  // same value, which is the whole point of colour-coding the deck.
  //
  // THE FIVE BAYS ARE A RING ROUND AN EMPTY MIDDLE, and the middle is empty on purpose.
  // Two separate rules force it. A fresh construction piece lands PRIMITIVE_SPAWN_DISTANCE
  // ahead of the student and spirals out from there, so anything in the middle is something
  // to build round -- the lesson My World and A Bug's Life each learned. And the arrival view
  // is the station against Mars: the first pass had bay 3 at (-2, 34), two degrees off the
  // sightline and 52ft out, where a 10.5ft board hid the entire station behind it.
  //
  // The trail runs 1, 2, 3 up the left and 4, 5 back down the right, so a bay's number and its
  // stop's are the same number. Each is read from `view`, with the painted square in front to build in.
  const BAYS = [
    { n: 1, bay: 'habitat', side: -1, row: 52, accent: '#3f8fd9' },
    { n: 2, bay: 'power', side: -1, row: 22, accent: '#f2b134' },
    { n: 3, bay: 'dock', side: -1, row: -8, accent: '#9a6fd9' },
    { n: 4, bay: 'lab', side: 1, row: -8, accent: '#4fbf7a' },
    { n: 5, bay: 'store', side: 1, row: 26, accent: '#e0553f' },
  ].map((b) => ({ ...b, x: b.side * 47, z: b.row + 11.5, view: [b.side * 28, b.row + 6, b.side * 49, b.row, 4.6] }));
  for (const b of BAYS) {
    items.push(prop('deck-bay', b.side * 50, b.row, { y: 0.06, absoluteY: true, rotY: b.side * -Math.PI / 2, options: { size: 20, bay: b.bay, number: b.n } }));
  }

  const CARD = { width: 10.5, height: 8.4, postHeight: 11, postColor: 0x9aa2ab };

  items.push(prop('tutorial-board', BAYS[0].x, BAYS[0].z, {
    rotY: facing(BAYS[0].x, BAYS[0].z, BAYS[0].view[0], BAYS[0].view[1]),
    options: {
      kicker: '🔧  BUILD IT · BAY 1',
      number: 1,
      title: 'A habitation module',
      intro: 'Press Build. Each piece lands in front of you in build yellow — click the hammer floating above it.',
      steps: [
        { lead: 'Body', text: 'A Cylinder. Drag a top corner until it is about 4× as long as it is wide, then lay it down with the rotate rings. White.' },
        { lead: 'Two end caps', text: 'A Sphere squashed to a shallow dome on each end. White.' },
        { lead: 'Colour band', text: 'A Cylinder, barely thicker than the body but very short, slid round the middle. Blue.' },
        { lead: 'A window', text: 'A small Cylinder pushed through the wall so both ends show. Pale blue.' },
        { lead: 'Connect, then Render', text: 'Join every piece to the body, then press Render Model.' },
      ],
      tip: 'The rotate rings turn about the WORLD axes and do not follow the piece — so the flat amber ring always spins it on the spot and the upright ones always tip it, whatever state it is already in.',
      accent: BAYS[0].accent,
      ...CARD,
    },
  }));

  items.push(prop('tutorial-board', BAYS[1].x, BAYS[1].z, {
    rotY: facing(BAYS[1].x, BAYS[1].z, BAYS[1].view[0], BAYS[1].view[1]),
    options: {
      kicker: '🔧  BUILD IT · BAY 2',
      number: 2,
      title: 'A solar array wing',
      intro: 'Look at the real ones out on the truss first. A wing is a mast, a spine, and a wide flat blanket of cells.',
      steps: [
        { lead: 'Mast', text: 'A Cylinder, tall and thin. Grey.' },
        { lead: 'Blanket', text: 'A Cube. Squash it almost flat, then stretch it long and wide. Dark blue.' },
        { lead: 'Second blanket', text: 'Duplicate is not a build tool — make another and lift it into place with the green handle so the two are level.' },
        { lead: 'Spine', text: 'A thin Cube running the length of each blanket, tucked under it.' },
        { lead: 'Connect, then Render', text: 'Join both wings to the mast and press Render Model.' },
      ],
      tip: 'To get both wings at the SAME height, build one, then raise the second with the green handle until its shadow lines up with the first.',
      accent: BAYS[1].accent,
      ...CARD,
    },
  }));

  items.push(prop('tutorial-board', BAYS[2].x, BAYS[2].z, {
    rotY: facing(BAYS[2].x, BAYS[2].z, BAYS[2].view[0], BAYS[2].view[1]),
    options: {
      kicker: '🔧  BUILD IT · BAY 3',
      number: 3,
      title: 'A docking node',
      intro: 'The hub in the middle of the station. A ball with a port sticking out of every side — walk round the real one and count them.',
      steps: [
        { lead: 'Hub', text: 'A Sphere, squashed very slightly so it is wider than it is tall. White.' },
        { lead: 'Four ports', text: 'A short fat Cylinder pushed half into the hub. One on each side — front, back, left, right.' },
        { lead: 'A fifth port', text: 'One more on top, pointing straight up.' },
        { lead: 'Target rings', text: 'A very thin Cylinder on the end of one port, a little wider than it. Purple.' },
        { lead: 'Connect, then Render', text: 'Join every port to the hub and press Render Model.' },
      ],
      tip: 'Root each port a little way INSIDE the hub rather than resting it on the surface — two curved surfaces touching at a point always leave a visible notch.',
      accent: BAYS[2].accent,
      ...CARD,
    },
  }));

  items.push(prop('tutorial-board', BAYS[3].x, BAYS[3].z, {
    rotY: facing(BAYS[3].x, BAYS[3].z, BAYS[3].view[0], BAYS[3].view[1]),
    options: {
      kicker: '🔧  BUILD IT · BAY 4',
      number: 4,
      title: 'A greenhouse lab',
      intro: 'Survival means growing food. Build a module you can see into — this one is mostly window.',
      steps: [
        { lead: 'Frame', text: 'Four thin Cubes standing as corner posts, with two more laid across the top.' },
        { lead: 'Glazing', text: 'A Cube squashed thin, hung on the OUTSIDE of the frame. Pale green. One per side.' },
        { lead: 'Roof', text: 'Two flat Cubes leaned against each other into a shallow peak.' },
        { lead: 'Racks inside', text: 'Two long thin Cubes stacked, green on top for the crop.' },
        { lead: 'Connect, then Render', text: 'Join it all to one corner post and press Render Model.' },
      ],
      tip: 'Hang the glass OUTSIDE the frame, not inside it. A box with panels tucked in disappears — you end up looking at a solid slab.',
      accent: BAYS[3].accent,
      ...CARD,
    },
  }));

  items.push(prop('tutorial-board', BAYS[4].x, BAYS[4].z, {
    rotY: facing(BAYS[4].x, BAYS[4].z, BAYS[4].view[0], BAYS[4].view[1]),
    options: {
      kicker: '🔧  BUILD IT · BAY 5',
      number: 5,
      title: 'Your own supply lander',
      intro: 'No steps for this one. Everything that reaches this station arrives on something — design it.',
      steps: [
        { lead: 'It needs legs', text: 'Three or four, splayed out. Anything that lands has a wide base or it falls over.' },
        { lead: 'It needs a tank', text: 'Round or capsule-shaped, and bigger than you think.' },
        { lead: 'It needs an engine', text: 'A Cone, point down, under the tank.' },
        { lead: 'Give it a colour code', text: 'Use one of the five bay colours so a crew knows what is inside.' },
        { lead: 'Then program it', text: 'Once it is rendered, click it and give it forever ▸ move up by 0.2 feet. Now it is landing — or leaving.' },
      ],
      tip: 'Build it in this bay, then walk back to the cupola and look at it from there. If you cannot tell what it is from fifty feet away, it needs a stronger silhouette, not more detail.',
      accent: BAYS[4].accent,
      ...CARD,
    },
  }));

  // --- Words --------------------------------------------------------------
  items.push(...browserStation(13, 83, { faceX: SP.x, faceZ: SP.z }));

  items.push(prop('info-placard', 9.5, 27, {
    rotY: facing(9.5, 27, ...HOME),
    options: {
      title: 'Why everything is white',
      body: 'Sunlight in orbit is fierce and there is no air to carry heat away, so a spacecraft cooks in the sun and freezes in shadow. White blankets reflect most of what hits them; the gold foil is many layers of thin plastic with vacuum between them, which is one of the best insulators there is. The big white panels out on the truss are radiators — they are turned EDGE-ON to the sun on purpose, so they can dump heat without collecting any.',
    },
  }));
  items.push(prop('info-placard', -39.2, 55.2, {
    rotY: facing(-39.2, 55.2, BAYS[0].view[0], BAYS[0].view[1]),
    options: {
      title: 'Reading the colours',
      body: 'Every module carries a band, and every bay on this deck is painted to match: blue for habitation, green for the labs, amber for power, red for stores, purple for docking. Real stations do this because in an emergency you have to know what you are looking at before you can read anything written on it. Build in the bay whose colour matches the job.',
    },
  }));

  items.push(prop('info-placard', 5, 25.4, {
    rotY: facing(5, 25.4, ...HOME),
    options: {
      title: 'Mars is a program',
      accent: '#d9713f',
      body: 'You are on a construction deck, in orbit over Mars, and the planet is turning below you. That is a program you can open: click Mars, choose Program, and read it. It goes round once in about two and a half minutes. Change the number and you change the length of its day.',
    },
  }));

  // Light. Deliberately sparse: hard shadows and near-black fill are what make hardware
  // look like hardware, and a scattering of warm orbs would undo the whole theme.
  items.push(orb(0, -34, 12, ORB_WHITE));
  items.push(orb(-64, 34, 9, ORB_WARM));
  items.push(orb(64, 40, 9, ORB_WARM));

  const stop = (b, title, icon, extra = {}) => ({ title, icon, view: b.view, pin: [b.side * 50, b.row], color: b.accent, side: -b.side, ...extra });
  return {
    theme: 'station', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'glow', color: 0x3a4250, posts: 'white', ground: '#39424f', title: 'Space Station Survival', loop: true,
      floorAt: () => 0.12, // the plating
      features: [
        ...BAYS.map((b) => ({ x: b.side * 50, z: b.row, w: 18, d: 18, color: b.accent })),
        { x: 0, z: -46, w: 96, d: 11, color: '#dfe3e8' }, { x: 0, z: -76, w: 11, d: 30, color: '#dfe3e8' }, { x: 0, z: -22, r: 7, color: '#6fa8dc' },
      ],
      stops: [
        stop(BAYS[0], 'Bay 1: Home', '🏠', { via: [[-15, 75]] }),
        stop(BAYS[1], 'Bay 2: Solar Power', '☀️'),
        stop(BAYS[2], 'Bay 3: Docking Node', '🟣'),
        stop(BAYS[3], 'Bay 4: Greenhouse', '🌱', { via: [[-8, 2], [10, 2]] }),
        stop(BAYS[4], 'Bay 5: Your Lander', '🚀'),
        { title: 'The Space Station', icon: '🛰️', view: [...HOME, 0, -30, 12], pin: [0, -30], side: -1, via: [[16, 40]] },
      ],
    },
  };
}
