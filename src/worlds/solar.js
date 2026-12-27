import { prop, model, facing, ctrlStep, moveStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Solar System Walkthrough
// ---------------------------------------------------------------------------

// SIZE and DISTANCE are on two different scales here, and saying so is half the exhibit.
// One scale cannot do both: at a scale where Jupiter is walk-around-able, Neptune is a hundred
// miles away, and at a scale where all eight fit in a 390ft world, Earth is a grain of
// sand. So the planets are sized faithfully AGAINST EACH OTHER -- Jupiter really is 11
// Earths wide out here, and that comparison is the single most valuable thing in the world
// -- while the walk between them is compressed. Every marker prints the real distance,
// which is what stops the compression from teaching something false.
//
// Earth's radius is 1.6ft; every other body is that times its true ratio to Earth.
export default function solarLayout() {
  const items = [];
  const E = 1.6;
  const placard = (x, z, tx, tz, options) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options }));

  // The Sun, 46ft ahead of the spawn: the arrival view. Its own point light is what
  // actually lights the inner planets, which is why they are grouped near it.
  //
  // NOT to the size scale, and the placard says so outright. At Earth = 1.6ft the Sun
  // would be 175ft across and would BE the world. A model that quietly shrinks the Sun
  // teaches that the Sun is a bit bigger than Jupiter, which is the one thing about it
  // nobody should come away believing.
  items.push(prop('sun-model', 0, 104, { options: { radius: 9, seed: 3 } }));
  placard(-5.4, 114.5, 0, 129, {
    eyebrow: 'Not to scale — everything else is',
    title: 'The Sun',
    accent: '#e09030',
    body:
      '865,000 miles across, and 99.86% of all the mass in the solar system. If it were built to the same scale as the planets along this walk it would be 175ft wide and you could not see past it. It is a star, and an average one.',
  });
  items.push(model('sun-cutaway', 18, 107, { rotY: facing(18, 107, 0, 129) }));

  // --- The walkway --------------------------------------------------------
  // Eight segments rather than one 300ft slab: the frustum can drop most of it, and a
  // student walking the length passes a visible joint every few seconds, which is what
  // gives the distance a sense of being travelled rather than teleported.
  // It starts behind the Sun; the glowing trail brings a student round to it.
  items.push(prop('orbit-walk', 0, 82, { options: { length: 18, width: 9, seed: 5 } }));
  for (let i = 1; i < 8; i++) {
    items.push(prop('orbit-walk', 0, 92 - i * 38, { options: { length: 38, width: 9, seed: 5 + i } }));
  }

  // --- The eight planets --------------------------------------------------
  // z positions are a compressed walk, not a scale distance. Each entry carries the two
  // real numbers the placards and markers print. `see` is the stop each is looked at from.
  // The giants hang clear of the ground, and Saturn is turned so its rings rise over the walk.
  const planets = [
    { kind: 'mercury', z: 76,   r: 0.383, tilt: 0.03,  see: [0, 90],  au: '0.39 AU', mi: '36 million miles',
      title: 'Mercury', body: '3,032 miles across. The smallest planet, and the fastest — a year here is 88 days. It has almost no atmosphere, so its day side is 800°F and its night side is -290°F.' },
    { kind: 'venus',   z: 50,   r: 0.949, tilt: 177.4, see: [0, 66],  au: '0.72 AU', mi: '67 million miles',
      title: 'Venus', body: '7,521 miles across — almost exactly Earth’s size. You cannot see its surface: it is wrapped in cloud that traps heat so well the ground is 870°F, hotter than Mercury. It also spins backwards, and slower than it orbits.' },
    { kind: 'earth',   z: 22,   r: 1.0,   tilt: 23.4,  see: [0, 36],  au: '1 AU',    mi: '93 million miles',
      title: 'Earth', body: '7,926 miles across. The only place known to have liquid water on its surface — and the only planet here whose colour comes from being alive. Its 23° tilt is what gives it seasons.',
      moons: [{ kind: 'moon', radius: 0.273 * 1.6 }] },
    { kind: 'mars',    z: -4,   r: 0.532, tilt: 25.2,  see: [0, 8],   au: '1.52 AU', mi: '142 million miles',
      title: 'Mars', body: '4,212 miles across. Red because its soil is rusted iron. It has the tallest volcano in the solar system, Olympus Mons, and a canyon four times deeper than the Grand Canyon.',
      moons: [{ kind: 'rock', radius: 0.12 }, { kind: 'rock', radius: 0.09 }] },
    { kind: 'jupiter', z: -56,  r: 11.21, tilt: 3.1,   see: [3, -26], au: '5.2 AU',  mi: '484 million miles', noPlinth: true, y: 3,
      title: 'Jupiter', body: '86,881 miles across — every other planet in the solar system would fit inside it with room to spare. It is a ball of gas with no surface to stand on. The red spot is a storm wider than Earth that has been blowing for at least 190 years.',
      moons: [{ kind: 'rock', radius: 0.29 * 1.6 }, { kind: 'moon', radius: 0.25 * 1.6 }, { kind: 'rock', radius: 0.41 * 1.6 }, { kind: 'moon', radius: 0.38 * 1.6 }] },
    { kind: 'saturn',  z: -114, r: 9.45,  tilt: 26.7,  see: [0, -74], au: '9.5 AU',  mi: '889 million miles', rings: true, noPlinth: true, y: 3.5, turn: Math.PI,
      title: 'Saturn', body: '72,367 miles across, and light enough to float in water if you had a bath big enough. The rings are 170,000 miles wide and only about 30ft thick — a sheet of ice and rock as thin as a house is tall.',
      moons: [{ kind: 'moon', radius: 0.404 * 1.6 }] },
    { kind: 'uranus',  z: -152, r: 4.01,  tilt: 97.8,  see: [0, -132], au: '19.2 AU', mi: '1.8 billion miles', noPlinth: true, y: 1.5,
      title: 'Uranus', body: '31,518 miles across. Look at how it is tipped: Uranus orbits lying on its side, so each pole spends 42 years in sunlight and 42 in darkness. Voyager 2 flew past in 1986 and photographed a nearly featureless blue-green ball.',
      moons: [{ kind: 'rock', radius: 0.124 * 1.6 }] },
    { kind: 'neptune', z: -178, r: 3.88,  tilt: 28.3,  see: [0, -150], au: '30.1 AU', mi: '2.8 billion miles', noPlinth: true, y: 1.5, mark: 17,
      title: 'Neptune', body: '30,599 miles across. The windiest place known — storms here run at 1,200 mph. It is so far out that one of its years is 165 of ours: it has completed a single orbit since it was discovered in 1846.',
      moons: [{ kind: 'moon', radius: 0.212 * 1.6 }] },
  ];

  planets.forEach((p, i) => {
    // Planets alternate sides of the walkway so a student passes between them rather than
    // walking round a line of them, and so the small inner four are never hidden behind
    // the giants.
    const side = i % 2 === 0 ? -1 : 1;
    const offset = p.r > 5 ? 20 : p.r > 2 ? 11 : 7;
    items.push(
      prop('planet-model', side * offset, p.z, {
        y: p.y || 0,
        rotY: p.turn || 0,
        options: {
          kind: p.kind,
          radius: p.r * E,
          tilt: p.tilt,
          rings: !!p.rings,
          plinth: !p.noPlinth,
          seed: 11 + i * 7,
          moons: p.moons || [],
        },
      }),
    );
    // Placard on the walkway side of its planet and short of it, turned to where it is read from.
    const px = side * (p.r > 5 ? 9 : p.r > 2 ? 7.5 : 8.8);
    const pz = p.z + (p.r > 5 ? 19 : p.r > 2 ? 9 : 4.5);
    placard(px, pz, p.see[0], p.see[1], { eyebrow: p.mi, title: p.title, accent: '#7fb4ff', body: p.body });
    // Distance marker across the deck from its planet.
    items.push(prop('distance-marker', -side * 5.6, p.z + (p.mark ?? -3), { rotY: side * 0.45, options: { label: p.au, sub: p.mi } }));
  });

  // --- Between Mars and Jupiter -------------------------------------------
  // Deliberately sparse. The belt in every film is a boulder field you dodge; the real one
  // averages about a million miles between rocks, so a student who leaves thinking it is
  // crowded has learned something false.
  items.push(prop('asteroid-belt', -30, -24, { scale: 1.7, options: { count: 16, spread: 13, seed: 31 } }));
  items.push(prop('asteroid-belt', 28, -26, { scale: 1.7, options: { count: 20, spread: 12, seed: 37 } }));
  placard(8, -17, 0, 8, {
    eyebrow: 'Between Mars and Jupiter',
    title: 'The asteroid belt',
    accent: '#9c9186',
    body:
      'Look how much empty space there is. Films show the belt as a boulder field you have to dodge; in reality the rocks average about a million miles apart, and every spacecraft that has flown through has done so without aiming for a gap.',
  });

  // --- Dwarf planets ------------------------------------------------------
  // Ceres in the belt, Pluto out past Neptune. Both carry the reclassification, which is
  // the thing students most often ask about.
  items.push(prop('planet-model', 19, -20, { options: { kind: 'ceres', radius: 0.074 * E * 4, tilt: 4, seed: 61 } }));
  placard(15.5, -14, 0, 8, { eyebrow: 'Dwarf planet · 1.8 AU', title: 'Ceres', accent: '#9c9186',
    body: '590 miles across and the largest object in the asteroid belt — it holds about a third of the belt’s entire mass by itself. Shown here at four times its true size, or you could not see it.' });
  // Inside WORLD_BOUND_RADIUS (195ft), so the last stop on the walk is one a student can reach.
  items.push(prop('planet-model', -9, -182, { rotY: 0.55, options: { kind: 'pluto', radius: 0.186 * E * 2, tilt: 122, seed: 67 } }));
  placard(-4.6, -182, 0, -167, { eyebrow: 'Dwarf planet · 39 AU', title: 'Pluto', accent: '#c8b8a0',
    body: 'Reclassified in 2006 — not because it shrank, but because we found others like it out here and needed a word for the group. It is smaller than our Moon. Shown at twice true size.' });

  // Past the last planet, on its way out.
  items.push(model('voyager-probe', 0, -212, { y: 9, rotY: facing(0, -212, 0, -167), motion: { kind: 'float', speed: 0.5 } }));
  placard(1.2, -190, 0, -167, { eyebrow: 'Still going', title: 'Voyager', accent: '#c8b8a0',
    body: 'Two Voyagers were launched in 1977 and flew past the giant planets. Voyager 1 is the most distant human-made object. Each carries a golden record of sounds and images from Earth. Unlike everything else here, this one is nearly life size: its dish really is 12 feet across.' });

  // --- Comets -------------------------------------------------------------
  // The tail always points AWAY from the Sun, whichever way the comet is travelling. A comet is
  // authored facing the Sun with its tails behind it, so turning it to face the Sun is the whole rule.
  items.push(prop('comet', -32, 50, { rotY: facing(-32, 50, 0, 104), options: { length: 20, seed: 41 } }));
  items.push(prop('comet', 46, -66, { rotY: facing(46, -66, 0, 104), options: { length: 22, seed: 47 } }));
  placard(-12, 65, 0, 63, { eyebrow: 'Which way does a tail point?', title: 'Comets', accent: '#9fd8ff',
    body: 'Away from the Sun — always. The tail is not exhaust; it is dust and gas being pushed off the comet by sunlight and the solar wind. On the way back out, a comet travels tail-first.' });

  items.push(...browserStation(-9, 124, { faceX: 0, faceZ: 150 }));

  // --- Programming challenges ---------------------------------------------
  items.push(
    activity(19, -48, {
      number: 1,
      rotY: facing(19, -48, 3, -26),
      accent: '#c2861f',
      title: 'Spin Jupiter',
      target: 'Click Jupiter → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('rotate 12 degrees', 1),
        ctrlStep('wait 0.05 seconds', 1),
      ],
      tip: 'Jupiter turns once every 10 hours — the shortest day of any planet, even though it is the biggest. Try the same script on Venus: a real Venus day is 243 Earth days, so slow it right down to 1 degree and a 2 second wait.',
    }),
  );

  // `glide` takes negative feet, so the comet backs out the way it came with its tails still
  // pointing away from the Sun, which is the thing its placard says a comet does.
  items.push(
    activity(-19, 40, {
      number: 2,
      rotY: facing(-19, 40, 0, 63),
      accent: '#3d8bf2',
      title: 'Send a comet in and back out',
      target: 'Click the comet near the Sun → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('glide 40 feet over 2 seconds', 1),
        moveStep('glide -40 feet over 6 seconds', 1),
        ctrlStep('wait 3 seconds', 1),
      ],
      tip: 'A real comet moves fastest when it is closest to the Sun and crawls when it is far away, which is why it spends most of its life out in the cold. Make the wait much longer and you have modelled that.',
    }),
  );

  const dot = (x, z, r, color) => ({ x, z, r, color });
  return {
    theme: 'solar', spawn: { x: 0, z: 150, yaw: 0 }, items,
    trail: {
      surface: 'glow', posts: 'metal', ground: '#26304f', title: 'Solar System Walk',
      features: [
        dot(0, 104, 9, '#ffb03a'), dot(-20, -56, 18, '#d9a878'), dot(20, -114, 34, '#8c8468'), dot(20, -114, 15, '#ead9a8'),
        dot(-10, -152, 6.4, '#a6dbe0'), dot(10, -178, 6.2, '#4f82e0'),
      ],
      stops: [
        { title: 'The Sun', icon: '☀️', view: [0, 129, 1, 104, 9.5], pin: [-14, 112], side: -1 },
        { title: 'Mercury & Venus', icon: '🌕', view: [0, 90, 0, 58, 4.4], via: [[-13, 125], [-18, 113], [-15, 101], [-7, 94]], pin: [0, 66] },
        { title: 'A Comet', icon: '☄️', view: [0, 63, -30, 57, 9], pin: [-32, 53], side: -1 },
        { title: 'Earth', icon: '🌍', view: [0, 36, -1, 10, 4.6], pin: [-7, 22] },
        { title: 'Mars & Asteroids', icon: '🪨', view: [0, 8, 8, -28, 5], pin: [10, -8], post: [-5.6, -3] },
        { title: 'Jupiter', icon: '🟠', view: [3, -26, -20, -56, 15], pin: [-20, -56], side: -1 },
        { title: 'Saturn', icon: '🪐', view: [0, -72, 18, -114, 17], pin: [20, -114] },
        { title: 'Uranus & Neptune', icon: '🔵', view: [0, -130, 0, -164, 7], pin: [0, -150] },
        { title: 'Pluto & Beyond', icon: '🛰️', view: [0, -167, -1, -196, 7.5], pin: [-11, -184], post: [6, -185] },
      ],
    },
  };
}
