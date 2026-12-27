import { youtubeEmbedUrl } from '../WebUrl.js';
import { prop, model, block, facing, ctrlStep, moveStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Seattle Center
// ---------------------------------------------------------------------------

// The campus the 1962 World's Fair left behind. Three hero models -- the Space Needle, the
// International Fountain and the Monorail -- plus the Pacific Science Center, which is where
// the three coding challenges live.
//
// THE COMPOSITION IS ONE SIGHTLINE and everything hangs off it. A student spawns at the south
// end looking north up the campus axis: the fountain sits dead ahead at 118ft, the Needle
// rises 10 degrees to the left of it at 213ft, and the two together are the photograph
// everybody has seen. Nothing tall is allowed inside that cone. The trail is a ring round the fountain: the
// science center and its three challenges down the west side, the Needle at the top, glass, metal and the
// monorail down the east.
export default function seattleLayout() {
  const items = [];
  const SP = { x: 0, z: 140 };
  // Every sign faces the place its stop is seen from.
  const placard = (x, z, [vx, vz], options) => items.push(prop('info-placard', x, z, { rotY: facing(x, z, vx, vz), options }));

  // --- The three hero models ---------------------------------------------

  // 605ft in life, 151 here. At 213ft from the spawn it stands 35 degrees up, which fills the
  // arrival frame vertically without the student having to look up to find the top of it.
  items.push(prop('space-needle', -38, -72, { options: { seed: 62 } }));

  // The fountain is the world's middle, in both senses: it is the centre of the real campus
  // and it is the object the arrival sightline lands on. Its berm is 36ft, so it reads 35
  // degrees wide from the spawn -- big enough to be the destination, low enough that the
  // Needle clears it completely.
  items.push(prop('international-fountain', 0, 20, { options: { seed: 62 } }));

  // The guideway is placed at the ORIGIN with an unrotated path, so the control points below
  // are world coordinates and can be read straight off this map. A curving beam is worth the
  // trouble: the real line is all reverse curves and a straight one reads as a bridge.
  items.push(prop('monorail-guideway', 0, 0, {
    options: {
      seed: 62,
      height: 24,
      path: [[118, 24, -74], [106, 24, -26], [86, 24, 22], [70, 24, 70], [70, 24, 124]],
    },
  }));
  // On the beam, not on the ground: absoluteY at the deck height, and yawed to the path's own
  // tangent there. It arrives already running -- the carousel-and-twister mechanism -- so the
  // first thing a student sees moving in this world is a program, which no amount of signage
  // says as well. `move forward` follows the object's own +Z, and every prop in this project
  // is authored facing +Z, so the yaw below is also the direction of travel.
  items.push(prop('monorail-train', 86, 22, {
    y: 24, absoluteY: true, rotY: -0.36,
    options: { seed: 62, colour: 0xb4302c, cars: 2 },
    program: [block('forever', {}, [
      block('repeat', { count: 30 }, [block('moveForward', { feet: 1.6 })]),
      block('wait', { seconds: 1.5 }),
      block('goHome', {}),
      block('wait', { seconds: 2 }),
    ])],
  }));
  items.push(prop('monorail-station', 112, -58, {
    rotY: -0.245, options: { seed: 62, length: 46, height: 31 },
  }));

  // --- Pacific Science Center --------------------------------------------

  // Yamasaki's five arches, at 1/2.4. The row runs north-south (rotY = PI/2) so a student
  // walking west from the fountain meets them side-on, which is the view they are built for --
  // seen end-on they overlap into one white smear.
  items.push(prop('science-arches', -74, 30, {
    rotY: Math.PI / 2, options: { seed: 21, count: 5, height: 46, spacing: 15 },
  }));
  items.push(prop('science-pavilion', -98, 66, {
    rotY: 0.85, options: { seed: 23, width: 54, depth: 26, height: 15 },
  }));
  const ARCHES = [-39, 42];
  placard(-48.5, 37.8, ARCHES, {
    eyebrow: 'Pacific Science Center',
    title: 'Five arches, 110 feet tall',
    body: 'Minoru Yamasaki designed the US Science Pavilion for the 1962 World’s Fair. The arches are precast concrete lace — mostly sky. Built here at about two-fifths of full size.',
  });

  // The three challenge exhibits, on the lawn in front of the arches, one to a stop. Each is the TARGET
  // of the board beside it, and each teaches a different family of blocks.
  const ROCKET = [-17, 112];
  items.push(prop('science-rocket', -38, 103, { options: { seed: 35 } }));
  items.push(activity(-41, 114, {
    number: 3,
    title: 'Launch the rocket',
    target: 'the sounding rocket',
    accent: '#3d8bf2',
    rotY: facing(-41, 114, ...ROCKET),
    steps: [
      ctrlStep('repeat 20 times'),
      moveStep('move up by 2 feet', 1),
      ctrlStep('wait 1 seconds'),
      moveStep('go back to start'),
    ],
    tip: 'move up by is the one motion block that ignores which way a thing is facing — up is up. go back to start puts the rocket back on its stand.',
  }));

  // The rover starts on one corner of the ten-foot square challenge 2 drives it round, and the whole square is
  // clear lawn.
  const ROVER = [-37, 86];
  items.push(model('mars-rover', -66, 80, { square: true }));
  items.push(activity(-60, 100, {
    number: 2,
    title: 'Drive the rover in a square',
    target: 'the Mars rover',
    accent: '#3fb37f',
    rotY: facing(-60, 100, ...ROVER),
    steps: [
      ctrlStep('repeat 4 times'),
      moveStep('move forward 10 feet', 1),
      moveStep('rotate 90 degrees', 1),
    ],
    tip: '360 divided by 4 sides is 90. Try 3 sides and 120 degrees, or 6 and 60 — the rover comes back to exactly where it started every time.',
  }));

  const ORRERY = [-32, 68];
  items.push(model('solar-system-orrery', -52, 62, { scale: 1.4 }));
  items.push(activity(-47, 50, {
    number: 1,
    title: 'Make the planets orbit',
    target: 'the orrery',
    accent: '#f2a541',
    rotY: facing(-47, 50, ...ORRERY),
    steps: [
      ctrlStep('forever'),
      moveStep('rotate 2 degrees', 1),
    ],
    tip: 'A forever loop yields once itself and once for the block inside it, so this turns about 1 degree a frame, not 2. Change the number and watch the planets speed up.',
  }));

  // --- MoPOP, Chihuly and the Armory --------------------------------------

  items.push(prop('pop-museum', 62, -30, { rotY: -0.5, options: { seed: 41, scale: 1 } }));
  items.push(prop('chihuly-tower', 16, -50, { options: { seed: 43, height: 34, family: 'sun' } }));
  items.push(prop('chihuly-glasshouse', 42, -64, {
    rotY: -0.35, options: { seed: 45, length: 46, width: 26, height: 20 },
  }));
  items.push(prop('armory-hall', 80, 66, {
    rotY: -1.05, options: { seed: 47, length: 58, depth: 28, height: 19 },
  }));

  // --- Paving --------------------------------------------------------------
  // Two aprons: the one the student arrives on and the one between the fountain and the
  // Needle. A campus that is all lawn reads as a park, and this is a plaza.
  items.push(prop('plaza-paving', 0, 92, { options: { seed: 51, width: 54, depth: 44, tone: 0 } }));
  items.push(prop('plaza-paving', -8, -26, { options: { seed: 53, width: 96, depth: 42, tone: 1 } }));

  // --- Ornament ------------------------------------------------------------
  // Sonic Bloom: five 33ft steel flowers by Dan Corson, and the best answer this campus has to
  // "make it colourful" because that is literally what they are for.
  items.push(prop('sonic-bloom', 32, 96, { options: { seed: 55, count: 3, height: 22 } }));
  items.push(prop('sonic-bloom', 49, 57, { options: { seed: 57, count: 2, height: 19 } }));

  // --- Planting ------------------------------------------------------------
  // Douglas fir at the edges, because a 46ft conifer anywhere near the middle would compete
  // with the things this world is about; flowering colour close in, where it is walked past.
  items.push(prop('douglas-fir', -118, -6, { options: { seed: 61, height: 48, radius: 12 } }));
  items.push(prop('douglas-fir', -108, -54, { options: { seed: 63, height: 44, radius: 11 } }));
  items.push(prop('douglas-fir', 104, -78, { options: { seed: 65, height: 46, radius: 11.5 } }));
  items.push(prop('douglas-fir', -50, 140, { options: { seed: 67, height: 42, radius: 10.5 } }));
  items.push(prop('douglas-fir', -134, 42, { options: { seed: 69, height: 50, radius: 12 } }));
  items.push(prop('douglas-fir', -78, -98, { options: { seed: 70, height: 46, radius: 11 } }));
  items.push(prop('douglas-fir', 14, -112, { options: { seed: 72, height: 44, radius: 11 } }));
  items.push(prop('douglas-fir', 44, 142, { options: { seed: 74, height: 40, radius: 10 } }));
  // THE CHERRIES ARE OFF THE ARRIVAL SIGHTLINE, and this cost a rebuild to learn again. At
  // (-18, 112) one of them stood 28ft from the spawn with a 34ft crown: it subtended more
  // than 60 degrees and hid the Space Needle, the fountain and the welcome board between
  // them. A tree beats a landmark on ANGLE, not on size -- the same arithmetic that governs
  // where a sign goes -- so they are pushed out to the flanks where they frame the walk in
  // rather than block it.
  items.push(prop('flowering-cherry', -66, 122, { options: { seed: 71, height: 22, spread: 15 } }));
  items.push(prop('flowering-cherry', 56, 112, { options: { seed: 73, height: 20, spread: 14 } }));
  items.push(prop('japanese-maple', 58, 88, { options: { seed: 75, height: 15, spread: 11 } }));
  items.push(prop('japanese-maple', -92, 108, { options: { seed: 77, height: 14, spread: 10 } }));
  items.push(prop('rhododendron-bed', -14, 78, { options: { seed: 81, radius: 8, bushes: 5 } }));
  items.push(prop('rhododendron-bed', 30, 74, { options: { seed: 83, radius: 7.5, bushes: 5 } }));
  items.push(prop('rhododendron-bed', -56, 6, { options: { seed: 85, radius: 8.5, bushes: 6 } }));
  items.push(prop('rhododendron-bed', 68, 20, { options: { seed: 87, radius: 8, bushes: 5 } }));

  // --- Furniture --------------------------------------------------------------
  for (const [x, z] of [[-26, 48], [30, 46], [-43, 14]]) items.push(prop('bench', x, z, { rotY: facing(x, z, 0, 20) }));
  for (const [x, z] of [[14, 114], [14, 90]]) items.push(prop('lamp-post', x, z, { options: { lit: false } }));

  // --- The placards --------------------------------------------------------------
  // Each states the REAL dimension, because everything here is built small and a reduction that is not declared
  // is just a wrong number.
  const NEEDLE = [-32, -8];
  placard(-39.4, -13.6, NEEDLE, {
    eyebrow: 'On the 74 acres the 1962 World’s Fair left behind',
    title: '605 feet, built in 400 days',
    body: 'Raised for the 1962 fair and painted in four named colours: Astronaut White, Orbital Olive, Re-entry Red and Galaxy Gold. The roof went back to Galaxy Gold in 2012. Built here at one quarter size.',
  });
  const GLASS = [8, -22];
  placard(12.4, -31, GLASS, {
    eyebrow: 'Glass and pop culture',
    title: 'Chihuly, and Gehry’s metal',
    body: 'Dale Chihuly blows glass in colours paint cannot reach. Next door, Frank Gehry clad MoPOP in 21,000 shingles of gold, silver, purple, red and blue — and ran the monorail straight through it.',
  });
  const RAIL = [48, 20];
  placard(55.3, 13.2, RAIL, {
    eyebrow: 'The Monorail',
    title: 'Still running the 1962 trains',
    body: 'Alweg built two trains for the fair to carry people the mile to downtown in two minutes. They have run ever since — the oldest full-scale monorail still in daily service anywhere.',
  });
  const FOUNTAIN = [12, 68];
  placard(4, 62.4, FOUNTAIN, {
    eyebrow: 'International Fountain',
    title: 'A 220-foot bowl and 274 nozzles',
    body: 'The silver dome throws water up to 120 feet, choreographed to music. Rebuilt in 1995 to let people walk right down into the basin. Built here at one third size.',
  });

  // The video about the campus. The trail puts the screen in its own place beside the spawn.
  items.push(...browserStation(13, 137, {
    faceX: SP.x, faceZ: SP.z, url: youtubeEmbedUrl('https://www.youtube.com/watch?v=OMzEjtHOSnw'),
  }));

  // How far the paving stands above the grass.
  const paved = (x, z) => ((Math.abs(x) < 27 && z > 70 && z < 114) || (x > -56 && x < 40 && z > -47 && z < -5) ? 0.36 : 0);

  return {
    theme: 'seattle', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'pavers', posts: 'metal', loop: true, floorAt: paved, ground: '#9cc87e',
      features: [
        { x: 0, z: 92, w: 54, d: 44, color: '#d8d5cc' }, { x: -8, z: -26, w: 96, d: 42, color: '#d8d5cc' },
        { x: 0, z: 20, r: 36, color: '#6fa957' }, { x: 0, z: 20, r: 24, color: '#8fc8dd' },
        { x: -38, z: -72, r: 17, color: '#f2c14e' },
        { x: -74, z: 30, w: 24, d: 84, color: '#f1efe8' }, { x: -98, z: 66, w: 54, d: 26, turn: 0.85, color: '#f1efe8' },
        { x: 62, z: -30, w: 60, d: 40, turn: -0.5, color: '#a45fb0' }, { x: 42, z: -64, w: 40, d: 26, color: '#bcdde8' },
        { x: 80, z: 66, w: 58, d: 28, turn: -1.05, color: '#b5583c' },
      ],
      via: [[10, 92], [2, 122]],
      stops: [
        { title: 'Launch the Rocket', icon: '🚀', view: [...ROCKET, -38, 102, 10], via: [[1, 126], [-6, 118]], side: 1 },
        { title: 'Drive the Rover', icon: '🤖', view: [...ROVER, -62, 86, 3], via: [[-15, 101], [-28, 88]], side: 1 },
        { title: 'The Orrery', icon: '🪐', view: [...ORRERY, -52, 62, 5], side: -1 },
        { title: 'The Five Arches', icon: '⛪', view: [...ARCHES, -74, 36, 18], via: [[-31, 56]], side: 1 },
        { title: 'The Space Needle', icon: '🗼', view: [...NEEDLE, -38, -72, 54], via: [[-46, 26], [-44, 4]], side: 1 },
        { title: 'Glass and Metal', icon: '🎨', view: [...GLASS, 40, -44, 13], via: [[-20, -10], [-8, -20]], side: 1 },
        { title: 'The Monorail', icon: '🚝', view: [...RAIL, 92, 17, 21], via: [[13, -13], [28, -11], [42, 2]], side: 1 },
        { title: 'The Fountain', icon: '⛲', view: [...FOUNTAIN, -4, 20, 22], via: [[38, 44], [28, 62]], side: 1 },
      ],
    },
  };
}
