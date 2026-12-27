import { prop, model, block, facing, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Cologne Cathedral
// ---------------------------------------------------------------------------

// The west front seen across the Domplatte, which is the only view of this building that
// shows both spires at once and is the one every photograph is taken from.
//
// THE SPAWN IS 150FT OUT, and that number is set by HEIGHT, not by taste -- the same
// arithmetic Red Square needed: about (H - 5) / tan(35) of run-up, less the pitch a student naturally
// uses. At 150ft they fill the view from top to bottom, which for this building is the right answer:
// it is meant to be overwhelming.
//
// The trail is one loop round the square: the spires, the crane on the west side, up to the great door,
// the flying buttresses on the east side, and home past the old town.
export default function cologneLayout() {
  const items = [];
  const SP = { x: 0, z: 150 };
  const card = (x, z, tx, tz, accent, eyebrow, title, body) => prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, accent, body } });

  items.push(prop('domplatte', 0, 18, { options: { width: 270, depth: 330, seed: 35 } }));

  // --- The hero -----------------------------------------------------------
  // `facing() + PI`, NOT `facing()`: this building is 154ft deep and its front is at the OTHER end. The
  // west front sits at local z ~ 0 and the nave runs away from it in +Z, so pointed at the spawn by the
  // usual rule, students arrived twenty-five feet from the apse.
  //
  // 148ft, not the 172 a straight 1/3 gives, because at a true third the spires could never be
  // seen whole from anywhere in the world. The placard carries the real 515ft either way.
  items.push(prop('cologne-cathedral', 0, -6, {
    rotY: facing(0, -6, SP.x, SP.z) + Math.PI,
    options: { length: 150, height: 148, navWidth: 28, seed: 5 },
  }));
  items.push(card(-14.5, 91, -2, 104, '#5f6f8a', '515 feet tall in real life', 'Why the spires have holes in them',
    'They are openwork: a lattice of carved stone ribs with nothing filling the gaps. That is not decoration but engineering — a solid stone spire this tall would be far too heavy for the tower beneath it, and it would catch the wind like a sail. Stand where you can see sky through one and you are looking at the reason it is still standing.'));

  // --- The animated object ------------------------------------------------
  // The restoration crane, slewing. A crane is the one piece of plant that turns about the VERTICAL,
  // which is the only axis the `rotate` block drives, and it is genuinely characteristic: there has been
  // scaffolding somewhere on this cathedral continuously since it was finished, and the local saying is
  // that the world ends when the work does. It stands far enough out for its arm to clear the towers.
  //
  // 0.25 degrees a step is 0.125 a FRAME, because `forever` yields once per pass on top of
  // the yield from `rotate` -- so about 7.5 degrees a second, a full slew in 48 seconds.
  items.push(prop('restoration-crane', -76, 4, {
    options: { height: 66, jib: 40, seed: 15 },
    program: [block('forever', {}, [block('rotate', { degrees: 0.25 })])],
  }));
  items.push(prop('scaffold-bay', -38, -42, { rotY: Math.PI / 2, options: { width: 30, height: 44, depth: 5, seed: 25 } }));
  items.push(card(-62, 45.5, -46, 52, '#c8923c', 'Always being mended', 'The black is not dirt any more',
    'Cologne’s sandstone reacts with rain and air to grow a dark crust, and the building has been almost black for a century. Cleaning it does not last — the crust simply reforms — and in places the crust is now protecting the stone underneath. So the restoration you can see happening never really ends: masons work their way round the building replacing what has decayed, and by the time they reach the end they start again.'));

  items.push(card(-13, 29, -4, 42, '#7d7c76', 'Begun in 1248, finished in 1880', 'Six hundred and thirty-two years',
    'The foundation stone went down in 1248. Work stopped around 1560 with the choir finished and the south tower a stump with a medieval crane left standing on it — and that crane stayed there, visible over the city, for nearly three hundred years. Building restarted in 1842 using the original drawings, which had survived, and finished in 1880. For four years afterwards it was the tallest building in the world.'));

  items.push(card(58, -7.5, 62, 8, '#4f7a8a', 'Follow the push', 'Flying buttresses',
    'The heavy stone ceiling pushes the walls outward. The half arches you see lean in and push back, and carry that force down to the thick piers and into the ground. So the walls do not have to be thick, and the builders could fill them with huge windows of coloured glass.'));

  // --- A book made by hand ------------------------------------------------
  items.push(model('illuminated-manuscript', 78, 48, { rotY: facing(78, 48, 62, 54), y: 0 }));
  items.push(card(67.5, 42.5, 62, 54, '#8a3a2c', 'Before printing', 'Written and painted by hand',
    'When the cathedral was begun, every book was copied out by hand, one letter at a time, and the best ones were painted with real gold. A great church kept a library of them. One big book could take a team of people years to make.'));

  // --- The old town, ringing the square -----------------------------------
  // Ordinary buildings, and their job is entirely comparative. Out at 105-135 they ring the square
  // instead of framing the arrival like two cliffs.
  const PAINT = [0xe8b84a, 0xd9745c, 0x8fb8cf, 0xf0e2c0, 0xe0a0a0, 0x9cbf8c, 0xe6cf9a];
  [[106, 62], [109, 80], [108, 98], [102, 116], [90, 132], [74, 146], [56, 157], [-56, 157], [-74, 146], [-90, 132], [-102, 116], [-109, 98], [-111, 80], [-111, 62]].forEach(([x, z], i) => {
    items.push(prop('altstadt-house', x, z, { rotY: facing(x, z, 0, 62), options: { width: 17, height: 34 + ((i * 7) % 3) * 4, depth: 18, color: PAINT[i % PAINT.length], seed: 45 + i } }));
  });
  items.push(card(73.5, 90.5, 60, 94, '#d9745c', 'These houses are life size', 'How tall is tall?',
    'The cathedral here has been shrunk to less than a third, so that you can see all of it. The houses have not. One is about 40 feet tall. At its true height of 515 feet, the cathedral is as tall as 13 of these houses stacked on top of each other.'));

  // The railway bridge over the Rhine really is right behind the cathedral.
  items.push(prop('rhine-bridge', 10, -184, { options: { span: 96, spans: 3, rise: 26, seed: 55 } }));

  // Trees round the square, and beyond it where the bare ground would show.
  [[-84, 74, 20], [86, 44, 18], [-66, 108, 18], [44, 128, 18], [-42, 132, 18], [-96, -40, 26], [-104, -76, 28], [-90, -112, 25], [92, -20, 24], [100, -56, 28], [94, -92, 26], [78, -128, 25], [-72, -138, 26], [138, 20, 27], [-140, 26, 27], [142, -30, 28], [-144, -20, 28], [30, 176, 25], [-28, 178, 25]].forEach(([x, z, h], i) => {
    items.push(prop('shade-tree', x, z, { rotY: i * 1.3, options: { height: h, seed: 300 + i * 5, leafColor: i % 4 === 1 ? 0x7c9a3e : 0x5a8a3e } }));
  });
  [[-72, 84], [78, 112]].forEach(([x, z]) => items.push(prop('bench', x, z, { rotY: facing(x, z, 0, 60), options: { length: 6 } })));
  [[-38, 86], [34, 72], [-34, 18], [40, 30]].forEach(([x, z], i) => items.push(prop('lamp-post', x, z, { options: { height: 14, lit: false, seed: 60 + i } })));

  items.push(...browserStation(-24, 132, { faceX: SP.x, faceZ: SP.z }));

  return {
    theme: 'cologne', spawn: { ...SP, yaw: 0, pitch: 0.17 }, items,
    trail: {
      surface: 'pavers', color: 0xa8685a, posts: 'metal', loop: true, floorAt: () => 0.1, ground: '#d8d4ca',
      features: [
        { x: 0, z: -4, w: 58, d: 26, color: '#6f6e6a' }, { x: 0, z: -72, w: 60, d: 120, color: '#8a8984' }, { x: 0, z: -82, w: 78, d: 18, color: '#8a8984' },
        { x: 10, z: -184, w: 300, d: 16, color: '#7fa79a' }, { x: 104, z: 92, w: 18, d: 70, color: '#dd8a6a' }, { x: -108, z: 92, w: 18, d: 70, color: '#dd8a6a' },
      ],
      via: [[40, 124], [16, 146]],
      stops: [
        { title: 'Spires of Stone Lace', icon: '⛪', view: [-2, 104, 0, -6, 62], pin: [0, 4] },
        { title: 'Always Mending', icon: '🏗️', view: [-46, 52, -70, 2, 40], via: [[-20, 80]], pin: [-74, 6] },
        { title: 'The Great Door', icon: '🚪', view: [-4, 42, 0, 2, 26], via: [[-22, 46]], pin: [0, 22] },
        { title: 'Flying Buttresses', icon: '🏹', view: [62, 8, 22, -48, 22], via: [[28, 32]], pin: [40, -40] },
        { title: 'Books Made by Hand', icon: '📖', view: [62, 54, 78, 48, 3], via: [[62, 32]] },
        { title: 'The Old Town', icon: '🏘️', view: [60, 94, 105, 90, 15] },
      ],
    },
  };
}
