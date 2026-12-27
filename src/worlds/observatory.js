import {
  prop, model, block, orb, facing, ctrlStep, moveStep, activity, browserStation, ORB_WARM, ORB_WHITE,
} from './kit.js';

// ---------------------------------------------------------------------------
// Telescope Observatory
// ---------------------------------------------------------------------------

// A working observatory at dusk, modelled from photographs: a ribbed silver dome on a
// corrugated drum with its shutter open, and a 36-inch reflector standing under the slit.
//
// THE DOME AND THE TELESCOPE SHARE A ROTATION RATE, and that is the world's one big idea.
// They are separate objects with separate programs, both `forever { rotate 0.05 }`, so they
// turn together and the open slit stays in front of the tube -- which is what a dome is FOR,
// and something no placard says nearly as well. Change one and they come apart, which is
// itself worth discovering.
//
// The drum's door and the dome's slit are both authored on the +Z face, but they are given
// DIFFERENT yaws on purpose: the door faces the arrival so a student can walk in, while the
// dome and the telescope are turned 26 degrees off it. A building whose door and shutter line
// up perfectly is a building that looks like one object.
export default function observatoryLayout() {
  const items = [];
  const SP = { x: 0, z: 92 };
  // Everything on the ground faces the stop it is read from.
  const at = (name, x, z, [vx, vz], options, extra = {}) => items.push(prop(name, x, z, { rotY: facing(x, z, vx, vz), options, ...extra }));
  const FRONT = [0, 64], INSIDE = [-5, 37], WEATHER = [-22, 52], STUDENT = [-36, 28], RADIO = [18, -22], SPACE = [50, 8], GARDEN = [44, 66];

  // A 30ft dome, not the 26ft the first pass had. The building was the right size for a real
  // 36-inch and the wrong size for this app: with a 13ft interior radius a student who walks in
  // is already at the telescope, with no room anywhere to stand back and see the whole
  // instrument. Two extra feet of radius is what makes it a room rather than a cupboard.
  const DOME = { x: 0, z: 26, radius: 15, wall: 12, aim: 0.45 };

  // --- The building -------------------------------------------------------
  // 66ft from the spawn. The dome's top is 25ft up, which is 17 degrees from eye height, and
  // the drum is 26ft wide -- about 23 degrees. It fills the arrival frame without needing the
  // student to look up, which for a building whose whole interest is at the top is the number
  // that matters.
  items.push(prop('observatory-drum', DOME.x, DOME.z, {
    rotY: 0, // the door faces +Z, straight back at the spawn
    options: { radius: DOME.radius, wallHeight: DOME.wall, seed: 7 },
  }));
  items.push(prop('observatory-dome', DOME.x, DOME.z, {
    y: DOME.wall, rotY: DOME.aim,
    options: { radius: DOME.radius + 0.4, shutter: 0.30, seed: 9 },
    program: [block('forever', {}, [block('rotate', { degrees: 0.05 })])],
  }));
  items.push(prop('great-telescope', DOME.x, DOME.z, {
    rotY: DOME.aim,
    options: { aperture: 3.6, elevation: 38, latitude: 31, seed: 13 },
    program: [block('forever', {}, [block('rotate', { degrees: 0.05 })])],
  }));
  // The gallery round the inside, with its gap over the doorway so nothing crosses the way in.
  items.push(prop('dome-catwalk', DOME.x, DOME.z, {
    rotY: 0, options: { radius: DOME.radius - 0.8, height: 8.2, gap: 0.42, seed: 17 },
  }));
  items.push(prop('control-desk', -8.5, 17.5, { rotY: facing(-8.5, 17.5, DOME.x, DOME.z), options: { width: 7.6, seed: 23 } }));

  // --- The rest of the site, in the order the trail goes round it ----------
  items.push(prop('observatory-wing', 30, 34, { rotY: 0, options: { length: 34, width: 14, height: 9.5, seed: 29 } }));
  items.push(model('weather-station', -45.7, 48.1, { rotY: facing(-45.7, 48.1, ...WEATHER) }));
  at('all-sky-camera', -33.5, 44, WEATHER, { height: 5.5, seed: 53 });
  at('student-dome', -44, -2, STUDENT, { radius: 7, wallHeight: 7.5, seed: 31 });
  at('radio-dish', 48, -20, RADIO, { radius: 8, seed: 59 }, { program: [block('forever', {}, [block('rotate', { degrees: 0.09 })])] });
  items.push(model('hubble-telescope', 83.1, -8.6, { y: 3, rotY: facing(83.1, -8.6, ...SPACE), motion: { kind: 'float', speed: 0.4 } }));
  items.push(model('james-webb-telescope', 80.5, 13.5, { rotY: facing(80.5, 13.5, ...SPACE) }));
  at('dobsonian-telescope', 27, 65, GARDEN, { tubeLength: 5.4, elevation: 52, seed: 37 });
  items.push(model('galileo-telescope', 25.4, 71, { rotY: facing(25.4, 71, ...GARDEN) }));
  items.push(model('newtons-reflector', 27.5, 58, { rotY: facing(27.5, 58, ...GARDEN) }));

  // The trail runs past the building; these flagstones are the way in to it.
  items.push(prop('path-stones', 0, 52, { options: { length: 15, width: 5, seed: 23 } }));

  // --- Vegetation ---------------------------------------------------------
  for (const [x, z, h, seed] of [[-66, 30, 14, 41], [66, 44, 12, 42], [-66, -26, 15, 43]]) {
    items.push(prop('mesquite-tree', x, z, { options: { height: h, seed } }));
  }
  for (const [x, z, r, seed] of [[-23, 34, 2.8, 44], [18, 49, 2.4, 45], [-24, 74, 2.2, 46], [30, -2, 3.0, 47]]) {
    items.push(prop('desert-shrub', x, z, { options: { radius: r, seed } }));
  }
  for (const [x, z, seed] of [[-17, 41, 48], [57, 58, 49], [-62, 60, 50]]) {
    items.push(prop('dry-grass', x, z, { options: { radius: 1.8, height: 2.4, blades: 26, seed } }));
  }

  // --- The sky ------------------------------------------------------------
  // Orion is hung where the telescope is actually POINTING -- 0.45 radians east of north at
  // 38 degrees up, which is behind the student. The control screen inside says the target is
  // M42, the nebula in Orion's sword, so a student who reads the screen and then walks out and
  // turns round is looking at the thing the dome is looking at. That agreement is the reason
  // these numbers are written as one set rather than picked twice.
  items.push(prop('sky-constellation', 65, 227, {
    y: 122, absoluteY: true, rotY: facing(65, 227, SP.x, SP.z),
    options: { figure: 'orion', span: 90, tilt: 0.663, roll: -0.2, seed: 26 },
  }));
  items.push(prop('sky-star', -52, 214, {
    y: 96, absoluteY: true, rotY: facing(-52, 214, SP.x, SP.z),
    options: { magnitude: 1.98, spectral: 'F', size: 3.0, label: 'POLARIS', sub: 'the dome’s own north', tilt: 0.60 },
  }));
  // Faint, not the full band: at dusk the sky is still bright enough that the Milky Way is
  // only just beginning to show, and a blazing galaxy over a lit horizon is the one thing that
  // would give the time of day away as invented.
  items.push(prop('milky-way', 0, 30, {
    y: 172, absoluteY: true, rotY: Math.PI / 2,
    options: { length: 440, width: 108, tilt: 0.85, opacity: 0.3, seed: 82 },
  }));
  // A waxing gibbous Moon, ahead and to the right at 33 degrees. Its painted terminator puts
  // the dark limb on its right, so the lit side faces the sunset away to the left -- which is
  // where this theme's sun is, and the only arrangement that is not quietly wrong.
  items.push(prop('moon-in-sky', 95, -55, {
    y: 118, absoluteY: true, options: { radius: 14, seed: 92 },
  }));

  // --- Words --------------------------------------------------------------
  items.push(...browserStation(13, 89, { faceX: SP.x, faceZ: SP.z }));

  items.push(prop('info-placard', -6.8, 49.5, {
    rotY: facing(-6.8, 49.5, ...FRONT),
    options: {
      title: 'Why a dome turns',
      body: 'A dome is not a roof, it is a shield with one gap in it. The telescope has to see out, but the wind must not get in — moving air shakes a 36-inch mirror enough to smear every star into a blur. So the dome carries a single slit, rides on wheels round a circular track, and follows the telescope all night. Everything else stays shut. Watch this one: it is turning at the same rate as the telescope inside it, which is why the slit stays in front of the tube instead of drifting off it.',
    },
  }));
  items.push(prop('info-placard', -7.4, 28.1, {
    rotY: facing(-7.4, 28.1, ...INSIDE),
    options: {
      title: 'Nobody looks through it',
      body: 'There is no eyepiece on this telescope and no chair at the top of it. The light goes to a camera cooled to well below freezing, and the astronomer sits at the desk inside reading numbers off a screen — often in another building, sometimes in another country. That is not laziness: a camera can stare at one faint galaxy for an hour and add up every photon, and an eye cannot add anything up at all. The eye is still the better instrument for one job, which is enjoying it.',
    },
  }));
  items.push(prop('info-placard', 1.6, 33.4, {
    rotY: facing(1.6, 33.4, ...INSIDE),
    options: {
      title: 'How much more it sees than you do',
      body: 'A dark-adapted pupil is about 7 millimetres across. This mirror is 36 inches — 914 millimetres — and light-gathering goes with AREA, so it collects roughly seventeen thousand times as much light as one eye. That is the difference between seeing four thousand stars and seeing a hundred million. The mirror is glass with a coating of aluminium a few hundred atoms thick, and it is a shallow bowl, not a lens: big lenses sag under their own weight, which is why every large telescope built in the last century has been a mirror.',
    },
  }));
  items.push(prop('info-placard', -34.5, 54, {
    rotY: facing(-34.5, 54, ...WEATHER),
    options: {
      title: 'Why observatories live on dry hills',
      body: 'Air is the enemy. Every warm patch of it between the mirror and the star bends the light a little differently, and the result is a star that boils instead of sitting still — which is all twinkling actually is. So sites are chosen high, dry and far from cities: less air overhead, less water vapour in it, no streetlights. The vents round the bottom of this dome are opened hours before dark so the whole building cools to the outside temperature. A dome even a couple of degrees warm than the night air ruins its own view.',
    },
  }));

  items.push(prop('info-placard', 66.8, 5.4, {
    rotY: facing(66.8, 5.4, ...SPACE),
    options: {
      title: 'Above the air altogether',
      body: 'Two that got away from the air completely. Hubble, the silver tube with the wings, was launched in 1990, and astronauts visited it five times to repair and upgrade it. The James Webb telescope launched on December 25, 2021, and orbits the Sun about a million miles from Earth. Its 21-foot mirror is made of 18 six-sided, gold-coated segments, and a sunshield the size of a tennis court keeps it cold, since it sees heat in the form of infrared light.',
    },
  }));
  items.push(prop('info-placard', 32.6, -13.4, {
    rotY: facing(32.6, -13.4, ...RADIO),
    options: {
      title: 'Not all astronomy is done with light',
      body: 'This dish collects radio waves instead. It works like the mirror under the big dome: a shallow bowl that gathers what falls on it and brings it all to one point out in front.',
    },
  }));

  // --- Two programming challenges -----------------------------------------
  items.push(activity(14.1, 44.6, {
    number: 1,
    title: 'Turn the dome',
    target: 'the silver dome overhead',
    rotY: facing(14.1, 44.6, ...FRONT),
    accent: '#6f9bd1',
    steps: [
      ctrlStep('forever'),
      moveStep('rotate 0.05 degrees', 1),
    ],
    tip: 'It is ALREADY running, and so is the telescope, on exactly the same number. Click the dome, choose Program, and change 0.05 to 3 — then watch the slit run away from the telescope and leave it staring at the inside of the roof. Now you know why the two are wired together.',
  }));

  items.push(activity(29.6, 48, {
    number: 2,
    title: 'Sweep the sky with the little telescope',
    target: 'the wooden Dobsonian in the middle',
    rotY: facing(29.6, 48, ...GARDEN),
    accent: '#d9b45f',
    steps: [
      ctrlStep('forever'),
      moveStep('rotate 12 degrees', 1),
      ctrlStep('wait 1 seconds', 1),
    ],
    tip: 'Thirty steps of 12 degrees is a full circle, so it comes back to where it started. Real observers do exactly this — sweep, stop, look, sweep — because a telescope only sees a patch of sky the width of your little fingernail.',
  }));

  // --- Furniture and light ------------------------------------------------
  items.push(prop('bench', 40, 77, { rotY: facing(40, 77, 24, 60), options: { length: 5, woodColor: 0x6b5a3f } }));
  items.push(prop('red-lamp', 7.5, 45, { options: { height: 9, seed: 123 } }));

  // ALL THREE ORBS ARE INSIDE THE DOME, and there is none out on the site at all. The shutter
  // lets some sky in and the shell casts no shadow, but a 30-degree slit at dusk is nowhere near
  // enough to read a room by -- and the interior is the whole reason this building has a door,
  // so it gets the entire lighting budget. Outdoors there is a hooded red lamp and that is
  // deliberate: an observatory site at night IS dark, and every real one keeps it that way.
  //
  // They hang at 10-11ft, not up at the dome's springing: ORB_LIGHT_DISTANCE with decay 2 is
  // nearly spent by 12ft, so a light at the top of a dome leaves the floor at the edge of its
  // own cone and the telescope in silhouette.
  items.push(orb(10, 21, 10, ORB_WARM));
  items.push(orb(-10, 31, 10, ORB_WHITE));
  items.push(orb(0, 38, 11, ORB_WARM));

  return {
    theme: 'observatory', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'gravel', posts: 'metal', ground: '#8f8664', title: 'Prairie Ridge Observatory', loop: true, via: [[36, 78], [22, 97], [8, 99]],
      features: [
        { x: 0, z: 26, r: 15, color: '#d5dbe2' }, { x: 30, z: 34, w: 34, d: 14, color: '#b39a72' },
        { x: -44, z: -2, r: 7, color: '#d5dbe2' }, { x: 48, z: -20, r: 7, color: '#eef1f5' },
      ],
      stops: [
        { title: 'The Big Dome', icon: '🏛️', view: [...FRONT, 0, 26, 12.5], pin: [0, 42], post: [-8.4, 54] },
        // Through the door. The path goes on past it, so nobody has to walk back over it.
        { title: 'The Telescope', icon: '🔭', view: [...INSIDE, 1, 27, 9], pin: [0, 22], post: [4.2, 35.1], offPath: true },
        { title: 'Watching Weather', icon: '🌦️', view: [...WEATHER, -46, 48, 6], pin: [-44, 48], post: [-33.6, 58.2] },
        { title: 'Student Dome', icon: '🧑‍🎓', view: [...STUDENT, -44, -2, 7], pin: [-44, -2], side: -1 },
        { title: 'Radio Dish', icon: '📡', view: [...RADIO, 48, -20, 10], pin: [48, -20], side: -1, via: [[-28, 6], [-14, -14]] },
        { title: 'Space Telescopes', icon: '🛰️', view: [...SPACE, 84, 4, 7], pin: [88, 0], post: [61.8, 17.3], via: [[31, -10]] },
        { title: 'Telescope Garden', icon: '🌙', view: [...GARDEN, 22, 62, 5], pin: [27, 62], post: [32.1, 73.4], via: [[56, 24], [54, 46]] },
      ],
    },
  };
}
