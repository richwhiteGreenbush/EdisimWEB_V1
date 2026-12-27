import {
  GLOBE, SUN_BEARING, MOON, START_DAY, moonBearing, ORBIT_DAYS, SIDEREAL_DAYS, GAUGE as DAY_GAUGE,
  PERIHELION_MILES, APHELION_MILES, TILT, MILES, trueScale, GIRARD_LATITUDE, declination, noonHeight,
  dayLength, SOLSTICE_DAYS,
} from '../props/EarthSkyModel.js';
import {
  moonClockProgram, moonProgram, seasonDialProgram, daylightProgram, BOARD_STEPS as SKY_BOARDS,
} from '../props/EarthSkyPrograms.js';
import { SE, labSunPosition, DAYLIGHT_COLUMN_X } from '../props/EarthSkyProps.js';
import {
  prop, block, facing, ctrlStep, moveStep, lookStep, mathStep, activity, browserStation,
} from './kit.js';

// Stand on the Earth: moon phases and seasons with the student as the Earth, all in block code. Every
// figure comes from EarthSkyModel.js, and every moving thing's program from EarthSkyPrograms.js.
//
// The trail has no laid path, because one will not sit on a dome. Its first three stops are on the
// pole, each a turn further to the left, which is the order the phases come in. Then it goes down the
// night side to the seasons, and round the foot of the globe to the true scale.
export default function standOnEarthLayout() {
  const items = [];
  // THE SPAWN IS THE NORTH POLE, and the student is the Earth. They arrive facing the Sun, with the
  // new moon under it: turn left to go through the phases in their real order.
  const POLE = { x: 0, z: 0 };
  const SP = { x: 0, z: 0, yaw: SUN_BEARING + Math.PI };
  // A point `feet` from the pole, `degrees` to the student's left of where they arrive looking. So
  // 90 is under the first quarter moon, 180 the full moon and -90 the last quarter.
  const ahead = (degrees, feet) => {
    const a = SP.yaw + degrees * (Math.PI / 180);
    return { x: SP.x - Math.sin(a) * feet, z: SP.z - Math.cos(a) * feet };
  };
  const placard = (x, z, tx, tz, eyebrow, title, body, accent) => {
    items.push(prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, body, accent, width: 3.4, height: 4.2 } }));
  };
  const blocks = (x, z, tx, tz, number, title, steps, caption, accent) => {
    items.push(prop('block-board', x, z, { rotY: facing(x, z, tx, tz), options: { number, title, steps, caption, accent } }));
  };

  items.push(prop('se-earth-shell', 0, 0, { y: 0, absoluteY: true }));
  items.push(prop('se-floor-marks', 0, 0, { y: 0, absoluteY: true }));
  items.push(prop('se-moon-ring', 0, 0, { y: 0, absoluteY: true }));
  {
    const sun = labSunPosition();
    items.push(prop('se-lab-sun', sun.x, sun.z, { y: sun.y, absoluteY: true }));
  }

  // --- at the pole -------------------------------------------------------------
  {
    const at = ahead(62, 18);
    items.push(...browserStation(at.x, at.z, {
      faceX: POLE.x, faceZ: POLE.z, y: 0, url: 'https://edusim3dweb.com/worlds/world.php?slug=stand-on-the-earth#lesson-card',
    }));
  }
  // The clock owns the Moon's numbers, so it has to come before the Moon, which reads them. It stands
  // on the noon line, low enough that the new moon shows over it.
  {
    const at = ahead(0, 18);
    items.push(prop('se-moon-clock', at.x, at.z, { rotY: facing(at.x, at.z, POLE.x, POLE.z), program: moonClockProgram() }));
  }
  {
    const b = moonBearing(START_DAY);
    const x = Math.sin(b) * MOON.orbit;
    const z = Math.cos(b) * MOON.orbit;
    // A prop's forward is its +Z, so a quarter turn past the bearing lays that along the orbit.
    items.push(prop('se-moon', x, z, {
      y: MOON.y, absoluteY: true, rotY: b + Math.PI / 2, program: moonProgram(), homeFromRecord: true,
    }));
  }

  // Behind the student as they arrive, on the far side of the pole.
  blocks(...Object.values(ahead(-164, 24)), POLE.x, POLE.z, 1, 'How the Moon goes round', SKY_BOARDS.moon(),
    'Click the moving Moon, or the Moon Clock, and press Program.', SE.moon);
  {
    const a = ahead(168, 25);
    items.push(activity(a.x, a.z, {
      number: 1,
      rotY: facing(a.x, a.z, POLE.x, POLE.z),
      title: 'Hurry up the month',
      target: 'Click the Moon Clock, press Program:',
      steps: [mathStep('set dayStep to 0.2'), lookStep('Press Save. Watch the Moon.')],
      tip: 'Then try 0.01. Which phase comes after first quarter? Say it before the clock does.',
      accent: SE.moon,
    }));
    const b = ahead(-136, 25);
    items.push(activity(b.x, b.z, {
      number: 2,
      rotY: facing(b.x, b.z, POLE.x, POLE.z),
      title: 'Stop the Moon turning',
      target: 'Click the moving Moon, press Program:',
      steps: [moveStep('rotate turn degrees'), ctrlStep('Drag this block out. Press Save.')],
      tip: 'Where does it go? What is the turning doing for the Moon? Put it back and press Save.',
      accent: SE.moon,
    }));
  }
  placard(...Object.values(ahead(104, 19)), POLE.x, POLE.z, 'LOOK AT YOUR FEET', 'Half the Earth is lit',
    'You are on the North Pole, and the Sun is behind the moon you started at. Half the world has day and half has night, and the line between them runs under you here. The Moon is the same: half lit, always, whichever way you are looking at it. Eight moons, one Sun. None of it is to scale until the last stop.', SE.moon);
  placard(...Object.values(ahead(130, 19)), POLE.x, POLE.z, 'WHAT TIME IS IT THERE?', 'Read the ground',
    'Each moon stands over a time printed on the Earth. A first quarter moon is over 6 PM: it is highest at sunset. A full moon is over midnight, so it rises as the Sun sets.', SE.moon);
  placard(...Object.values(ahead(-72, 19)), POLE.x, POLE.z, 'NOT THE SHADOW', 'What phases are not',
    'The dark part of the Moon is not the Earth’s shadow. It is the Moon’s own night. The Earth’s shadow only reaches the Moon in an eclipse, and the Moon’s tilted orbit usually carries it past.', SE.moon);
  placard(...Object.values(ahead(-100, 19)), POLE.x, POLE.z, 'ONE FACE', 'Why we see one side',
    `It turns once each time it goes round, so the same face stays toward us. The far side gets just as much sun. Here one trip is ${ORBIT_DAYS} days new moon to new moon. The real Moon goes round in ${SIDEREAL_DAYS}: the extra two days are the Earth moving on round the Sun.`, SE.moon);

  // --- down at the foot of the globe: the seasons, on the far side from the Sun --
  const FOOT = { x: 0, z: 104 };

  // Sharing before reading: a program's start order is record order, so the dial comes first, then the
  // column that reads it, and the props read the column through their ticks.
  const DIAL_AT = { x: 0, z: 148 };
  items.push(prop('se-season-dial', DIAL_AT.x - 8, DIAL_AT.z - 8, {
    rotY: facing(DIAL_AT.x - 8, DIAL_AT.z - 8, FOOT.x, FOOT.z), program: seasonDialProgram(),
  }));
  items.push(prop('se-daylight-gauge', DIAL_AT.x + 3, DIAL_AT.z, { rotY: facing(DIAL_AT.x + 3, DIAL_AT.z, FOOT.x, FOOT.z) }));
  {
    const yaw = facing(DIAL_AT.x + 3, DIAL_AT.z, FOOT.x, FOOT.z);
    const c = {
      x: DIAL_AT.x + 3 + Math.cos(yaw) * DAYLIGHT_COLUMN_X + Math.sin(yaw) * 0.55,
      z: DIAL_AT.z - Math.sin(yaw) * DAYLIGHT_COLUMN_X + Math.cos(yaw) * 0.55,
    };
    items.push(prop('se-daylight-column', c.x, c.z, {
      y: -DAY_GAUGE.hours * DAY_GAUGE.feetPerHour, absoluteY: true, rotY: yaw, program: daylightProgram(), homeFromRecord: true,
    }));
  }
  blocks(13, 148, 0, 104, 3, 'The dial owns the day and the place', SKY_BOARDS.dial(),
    'Click the Season Dial, press Program, change a green number.', SE.season);
  blocks(-22, 151, 0, 104, 4, 'Working out the noon Sun', SKY_BOARDS.sky(),
    'This is in the gold column. Click it to open the whole program.', SE.season);

  // The orbit, east of the dial, and the bowl, west.
  const ORBIT_AT = { x: 62, z: 131 };
  items.push(prop('se-season-orrery', ORBIT_AT.x, ORBIT_AT.z));
  const BOWL_AT = { x: -62, z: 131 };
  items.push(prop('se-sky-bowl', BOWL_AT.x, BOWL_AT.z));

  const june = declination(SOLSTICE_DAYS.june);
  const december = declination(SOLSTICE_DAYS.december);
  const YEAR = [27, 178]; // where the orbit is looked at from, with the globe behind it
  placard(28, 164, ...YEAR, 'THE COMMON WRONG ANSWER', 'Not how close we are',
    `The Earth is closest to the Sun in early January: ${PERIHELION_MILES} million miles, against ${APHELION_MILES} in early July. If distance made the seasons, the whole world would have its summer together. Australia has summer when Kansas has winter.`, SE.season);
  placard(40.7, 169.7, ...YEAR, 'WATCH THE RED TIP', 'The axis never swings',
    `The Earth leans ${TILT} degrees and keeps leaning the same way all year. In June that tips the north toward the Sun; in December the same lean tips it away. The gold ring is the latitude of Kansas: see how much of it is lit.`, SE.season);
  placard(-52, 101, -40, 90, 'THE SAME THING FROM THE GROUND', 'High Sun, long day',
    `At Girard, Kansas the noon Sun stands ${Math.round(noonHeight(GIRARD_LATITUDE, june))} degrees up in June and ${Math.round(noonHeight(GIRARD_LATITUDE, december))} in December, with ${dayLength(GIRARD_LATITUDE, june).toFixed(1)} hours of daylight against ${dayLength(GIRARD_LATITUDE, december).toFixed(1)}. Stand at the stick and face south. Gold is June, pale blue March and September, blue December, white today.`, SE.season);

  // The challenges, in the order a student walks past them.
  const challenge = (number, x, z, tx, tz, title, target, steps, tip) => {
    items.push(activity(x, z, { number, rotY: facing(x, z, tx, tz), title, target, steps, tip, accent: SE.season }));
  };
  challenge(3, 14, 126.5, 0, 100, 'June and December',
    'Click the Season Dial, press Program:',
    [mathStep('set yearDay to 172'), mathStep('then 355'), mathStep('then 81')],
    'Read the gold column each time. Then set latitude to your own town.');
  challenge(4, -17.6, 124.5, 0, 100, 'Go somewhere else',
    'Change latitude on the Season Dial:',
    [mathStep('set latitude to 0'), mathStep('then -33.9'), mathStep('then 70')],
    'At 70 the column has no answer: acos only takes -1 to 1. Open it, and just before acos add: if x < -1, set x to -1. If x > 1, set x to 1.');
  items.push(prop('se-calendar-post', 0, 176, { rotY: facing(0, 176, 0, 148) }));
  challenge(5, 11, 178, 0, 158, 'Run the whole year',
    'The Calendar has no program. Click it and build:',
    [
      ctrlStep('repeat 365 times'),
      mathStep('change yearDay by 1', 1),
      mathStep('share yearDay', 1),
      ctrlStep('wait 0.05 seconds', 1),
    ],
    'Watch the Earth, the white path and the column. The Season Dial’s green arrow takes the day back.');

  // --- true scale, on the sunward side of the floor ------------------------------
  {
    const k = trueScale(1);
    const y = -150;
    const half = k.moonDistance / 2;
    items.push(prop('se-true-scale-earth', -half, y, { options: { radius: 1 } }));
    items.push(prop('se-true-scale-moon', half, y, { options: { radius: k.moonRadius } }));

    placard(-half + 4, y + 7, 0, 0, 'THE TRUE SCALE', 'An Earth one foot in radius',
      `Then the Moon is ${(k.moonRadius * 12).toFixed(1)} inches in radius and ${Math.round(k.moonDistance)} feet away, which is this gap. Almost every picture of the two gets that wrong, and so does the lab on the pole, to fit the world.`, SE.scale);
    placard(half - 4, y + 7, 0, 0, 'AND THE SUN?', `${Math.round(k.sunRadius)} feet in radius`,
      `At this scale the Sun is ${(k.sunDistance / 5280).toFixed(1)} miles away. Real sizes: Earth ${MILES.earthRadius.toLocaleString('en-US')} miles in radius, Moon ${MILES.moonRadius.toLocaleString('en-US')}, ${MILES.moonDistance.toLocaleString('en-US')} miles apart. The globe you stand on is ${GLOBE.radius} feet in radius.`, SE.scale);
  }

  const from = (degrees, feet) => Object.values(ahead(degrees, feet));
  return {
    theme: 'standonearth', spawn: SP, items,
    trail: {
      surface: false, posts: 'metal', ground: '#151b2e', title: 'Stand on the Earth', kiosk: from(62, 18),
      features: [
        { x: 0, z: 0, r: 88, color: '#2f7fc4' }, { x: 0, z: -78, r: 5, color: '#ffe9a8' },
        { x: ORBIT_AT.x, z: ORBIT_AT.z, r: 42, color: '#2b3350' }, { x: ORBIT_AT.x, z: ORBIT_AT.z, r: 6, color: '#ffd76a' },
        { x: BOWL_AT.x, z: BOWL_AT.z, r: 24, color: '#4d6fa0' },
      ],
      stops: [
        { title: 'Read the Moons', icon: '🌓', view: [...from(117, 4), ...from(117, 40), 11], pin: from(100, 34), post: from(82, 15) },
        { title: 'Program the Moon', icon: '🌕', view: [...from(-164, 3), ...from(-164, 40), 9], pin: from(-170, 40), post: from(-181.5, 26) },
        { title: 'Moon Mix-Ups', icon: '🌗', view: [...from(-86, 4), ...from(-86, 15), 4.6], pin: from(-80, 34), post: from(-86, 18) },
        { title: 'The Season Dial', icon: '🗓️', view: [0, 100, 0, 148, 12], pin: [0, 138], post: [10.5, 111], via: [from(146, 10), from(146, 26), [-32, 50], [-17, 86]] },
        { title: 'The Sky Bowl', icon: '🌞', view: [-40, 90, -62, 131, 12], pin: [-62, 131] },
        { title: 'Run the Year', icon: '📆', view: [0, 158, 2, 178, 4.6], pin: [0, 172], via: [[-30, 122], [-31, 156], [-14, 160]] },
        { title: 'Tilt Makes Seasons', icon: '🌎', view: [...YEAR, 62, 131, 8], pin: [62, 131], post: [42.5, 174], via: [[16, 160]] },
        { title: 'The Real Distances', icon: '📏', view: [0, -104, 0, -150, 4], pin: [0, -150], post: [2.9, -117.7], via: [[90, 165], [116, 124], [118, 40], [104, -40], [50, -98]] },
      ],
    },
  };
}
