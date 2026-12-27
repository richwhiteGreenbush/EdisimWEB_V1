import * as THREE from 'three';
import {
  standard,
  mesh,
  box,
  group,
  canvasTexture,
  classicalColumn,
  pediment,
  seededRandom,
  randomIn,
  relief,
} from '../PropKit.js';
import { photoMap } from '../SurfaceTextures.js';

// The first Museum's building. The world is laid out in `museum-great-hall` now (halls/MuseumHall.js), but
// this key is inside every copy saved before that, so it stays as it was. The sculptures and pictures below
// are rebuilt in place, under the keys they have always had.
export {
  museumPedestal, sculptureKnot, sculptureFigure, sculptureBust, sculptureCrystals, sculptureMobile, sculptureRings, framedPainting, velvetRope,
} from './halls/Sculptures.js';

// Polished marble is nearly smooth, so its relief is deliberately faint -- just enough
// veining and tool-marking to stop a 50ft wall of it reading as a single flat fill.
const MARBLE = () => standard({ color: 0xf1ede3, roughness: 0.34, metalness: 0.02, ...relief('stone', { seed: 11, repeat: 4, strength: 0.2 }) });
const STONE = () => standard({ color: 0xe4dfd2, roughness: 0.72, ...relief('stone', { seed: 13, repeat: 3 }) });

function tiledTexture(repeatX, repeatY, size, draw) {
  const texture = canvasTexture(size, size, draw);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

function marbleFloorTexture(repeat) {
  return tiledTexture(repeat, repeat, 256, (ctx, w) => {
    const half = w / 2;
    ctx.fillStyle = '#efe9dc';
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#c8c1b2';
    ctx.fillRect(0, 0, half, half);
    ctx.fillRect(half, half, half, half);

    // Veining: few, faint, and drawn as long smooth curves in one direction. Short
    // many-segment polylines at higher alpha (the obvious first try) read as pencil
    // scribble on the floor rather than as stone.
    const rng = seededRandom(7);
    ctx.strokeStyle = 'rgba(126,120,110,0.16)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      ctx.lineWidth = randomIn(rng, 0.6, 1.6);
      ctx.beginPath();
      let x = randomIn(rng, -20, w);
      let y = randomIn(rng, 0, w);
      ctx.moveTo(x, y);
      for (let s = 0; s < 3; s++) {
        const nx = x + randomIn(rng, 55, 95);
        const ny = y + randomIn(rng, -26, 26);
        ctx.quadraticCurveTo(x + 40, y + randomIn(rng, -18, 18), nx, ny);
        x = nx;
        y = ny;
      }
      ctx.stroke();
    }
  });
}

// ---------------------------------------------------------------------------
// The gallery building
// ---------------------------------------------------------------------------

// Open-fronted neoclassical gallery: solid back and side walls to hang paintings on,
// a six-column portico across the front so students can see and walk straight in, and
// a beam-and-skylight roof so real sunlight reaches the art inside.
export function museumHall({ width = 44, depth = 34, wallHeight = 15 } = {}) {
  const marble = MARBLE();
  const stone = STONE();
  const trim = standard({ color: 0xd9d2c2, roughness: 0.6 });
  const g = group();

  const halfW = width / 2;
  const halfD = depth / 2;
  const wall = 1;

  // Stylobate: three steps wrapping the front, with the platform the building sits on.
  for (let i = 0; i < 3; i++) {
    const inset = i * 0.9;
    g.add(box(width + 5 - inset * 2, 0.5, depth + 5 - inset * 2, stone, 0, 0.25 + i * 0.5, 0));
  }
  const floorY = 1.5;

  // Photographed marble for the surface, the drawn checker for the JOINTS.
  //
  // Splitting the two this way is the point of the whole flat-surface pass. A photo
  // gives real stone the thing procedural drawing cannot fake -- variation at several
  // scales at once, so the floor still looks like something when a student stands on it
  // and looks straight down. The canvas texture keeps its job as the bump map, where its
  // one genuine strength (knowing exactly where the tile joints are) turns into real
  // grooves the light catches.
  //
  // `color` still carries the marble's tint and the photo is neutralized against it, so
  // a missing texture file leaves a plain cream floor with grooved joints rather than a
  // white void -- and so the gallery's colour stays a decision made here in code.
  const floorTexture = marbleFloorTexture(8);
  g.add(
    mesh(
      new THREE.BoxGeometry(width - wall * 2, 0.2, depth - wall * 2),
      standard({
        // The photo is composited UNDER the drawn checker, not swapped for it. A
        // checkerboard floor is a checkerboard because of its colour, so demoting the
        // canvas to bump alone would have thrown the pattern away and left grooves.
        //
        // A much lower neutralize than the other floors, and this is the general rule:
        // the strength has to be set against how much the OVERLAY needs to stay
        // readable. The library's boards and the Mars deck plate can take 0.85 because
        // their overlays are low-contrast seams. Here the overlay is the entire design
        // of the floor, and at 0.85 a high-contrast blue-grey marble buried the
        // checkerboard completely -- the gallery floor came out looking like camouflage.
        map: photoMap('marble.jpg', { repeat: 8, neutralize: 0.3, overlay: floorTexture.image }),
        bumpMap: floorTexture,
        bumpScale: 0.35,
        roughness: 0.28,
        metalness: 0.05,
      }),
      0,
      floorY + 0.1,
      0
    )
  );

  // Back + side walls.
  g.add(box(width, wallHeight, wall, marble, 0, floorY + wallHeight / 2, -halfD + wall / 2));
  g.add(box(wall, wallHeight, depth, marble, -halfW + wall / 2, floorY + wallHeight / 2, 0));
  g.add(box(wall, wallHeight, depth, marble, halfW - wall / 2, floorY + wallHeight / 2, 0));

  // Front portico: six columns on the +Z face, carrying an entablature and pediment.
  const columnHeight = wallHeight - 2;
  for (let i = 0; i < 6; i++) {
    const column = classicalColumn(columnHeight, 0.85, marble);
    column.position.set(-halfW + 3 + i * ((width - 6) / 5), floorY, halfD - 1.6);
    g.add(column);
  }

  const entabY = floorY + columnHeight;
  g.add(box(width, 1.1, 4.2, trim, 0, entabY + 0.55, halfD - 1.6));
  g.add(box(width + 1.2, 0.7, 4.8, stone, 0, entabY + 1.45, halfD - 1.6));

  const gable = pediment(width + 1.2, 5, 4.8, stone);
  gable.position.set(0, entabY + 1.8, halfD - 1.6);
  g.add(gable);

  // Frieze band along the top of the three solid walls, tying them to the portico.
  g.add(box(width, 0.9, wall + 0.5, trim, 0, floorY + wallHeight - 0.45, -halfD + wall / 2));
  g.add(box(wall + 0.5, 0.9, depth, trim, -halfW + wall / 2, floorY + wallHeight - 0.45, 0));
  g.add(box(wall + 0.5, 0.9, depth, trim, halfW - wall / 2, floorY + wallHeight - 0.45, 0));

  // Roof: exposed beams plus tinted skylight panels between them. Deliberately
  // translucent so the directional sun still reaches the sculptures below.
  const beam = standard({ color: 0xbfb8a8, roughness: 0.7 });
  const glass = standard({
    color: 0xdcf0ff,
    roughness: 0.1,
    metalness: 0,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });
  const roofY = floorY + wallHeight + 0.2;
  for (let i = 0; i <= 7; i++) {
    g.add(box(0.6, 0.7, depth, beam, -halfW + (i * width) / 7, roofY, 0));
  }
  g.add(box(width, 0.5, 0.6, beam, 0, roofY, 0));
  const skylight = mesh(new THREE.PlaneGeometry(width - 2, depth - 2), glass, 0, roofY + 0.4, 0);
  skylight.rotation.x = -Math.PI / 2;
  skylight.castShadow = false;
  g.add(skylight);

  return g;
}
