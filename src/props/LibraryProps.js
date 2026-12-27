import * as THREE from 'three';
import {
  standard, mesh, box, group, mergedMesh, canvasTexture, classicalColumn, pediment, seededRandom, randomIn, relief,
} from '../PropKit.js';
import { photoMap } from '../SurfaceTextures.js';

// "The Library" -- a large public library laid out the way a real one is: a reading
// room ringed by arcaded windows, stack aisles labelled with their Dewey Decimal
// ranges, reading tables, a circulation desk, and a card catalog.

// Wood, with its own colour map ALSO wired in as the bump map. Grain is relief -- the
// same tile that draws the darker lines can just as well sink them, and reusing one
// texture in two material slots costs nothing (dispose() is idempotent).
function woodMat(repeatX, repeatY, roughness = 0.6, base) {
  const map = woodTexture(repeatX, repeatY, base);
  return standard({ map, bumpMap: map, bumpScale: 0.45, roughness });
}

function woodTexture(repeatX, repeatY, base = '#8a5a30', grain = 'rgba(60,35,15,0.35)') {
  const texture = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    const rng = seededRandom(5150);
    ctx.strokeStyle = grain;
    for (let i = 0; i < 70; i++) {
      ctx.lineWidth = randomIn(rng, 0.6, 2.6);
      const y = randomIn(rng, 0, h);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x / 22 + i) * 2.4);
      ctx.stroke();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

// A run of wall with arched window openings punched through it: sill course, piers
// between the openings, an arch head over each, and a lintel course above.
//
// Built from solids rather than one extruded shape-with-holes so the window reveals
// have real depth and nothing depends on triangulating a hole path. The whole masonry
// run then merges to ONE vertex-colored mesh and the glazing to a second, which is
// what keeps a five-walled hall at a handful of draw calls instead of ~350 -- the per
// block color jitter that comes with vertex coloring also reads as coursed stone for
// free, which a single tiled texture across the merged UVs could not have done.
function arcadeWall({ length, height, thickness, baseColor = 0x9c7a63, bays = 4, sill = 3.4, windowTop = 10.5, seed = 2 }) {
  const rng = seededRandom(seed);
  const stoneParts = [];
  const glassParts = [];

  const base = new THREE.Color(baseColor);
  const jitter = () => {
    const shade = base.clone();
    const k = randomIn(rng, 0.86, 1.14);
    shade.setRGB(shade.r * k, shade.g * k, shade.b * k);
    return shade.getHex();
  };

  const stone = (w, h, d, x, y, z = 0) =>
    stoneParts.push({ geometry: new THREE.BoxGeometry(w, h, d), position: [x, y, z], color: jitter() });

  const bayWidth = length / bays;
  const openWidth = bayWidth * 0.5;
  const pierWidth = bayWidth - openWidth;
  const archRadius = openWidth / 2;
  const archBase = windowTop - archRadius;

  // Sill course and lintel course, laid as individual blocks so the jitter shows.
  const courseBlocks = Math.max(6, Math.round(length / 2.5));
  for (let i = 0; i < courseBlocks; i++) {
    const w = length / courseBlocks;
    const x = -length / 2 + w * (i + 0.5);
    stone(w * 0.99, sill, thickness, x, sill / 2);
    stone(w * 0.99, height - windowTop, thickness, x, (height + windowTop) / 2);
  }

  // Piers between and outside the openings.
  for (let i = 0; i <= bays; i++) {
    const edge = i === 0 || i === bays;
    const w = edge ? pierWidth / 2 : pierWidth;
    const x = -length / 2 + i * bayWidth + (i === 0 ? w / 2 : i === bays ? -w / 2 : 0);
    const courses = 4;
    for (let c = 0; c < courses; c++) {
      const h = (windowTop - sill) / courses;
      stone(w, h * 0.99, thickness, x, sill + h * (c + 0.5));
    }
  }

  for (let i = 0; i < bays; i++) {
    const cx = -length / 2 + bayWidth * (i + 0.5);

    // Arch head: voussoir blocks stepped around the semicircle.
    const voussoirs = 9;
    for (let v = 0; v < voussoirs; v++) {
      const angle = (Math.PI * (v + 0.5)) / voussoirs;
      stoneParts.push({
        geometry: new THREE.BoxGeometry(0.42, 0.62, thickness),
        rotation: [0, 0, angle - Math.PI / 2],
        position: [cx + Math.cos(angle) * (archRadius + 0.28), archBase + Math.sin(angle) * (archRadius + 0.28), 0],
        color: jitter(),
      });
    }
    // Spandrel fill between the arch crown and the lintel course.
    stone(openWidth + 0.9, windowTop - (archBase + archRadius) + 0.1, thickness, cx, (windowTop + archBase + archRadius) / 2);

    glassParts.push({
      geometry: new THREE.BoxGeometry(openWidth, archBase - sill, thickness * 0.3),
      position: [cx, (archBase + sill) / 2, 0],
      color: 0xcfe4f2,
    });
    glassParts.push({
      geometry: new THREE.CylinderGeometry(archRadius, archRadius, thickness * 0.3, 16, 1, false, 0, Math.PI),
      rotation: [Math.PI / 2, 0, 0],
      position: [cx, archBase, 0],
      color: 0xcfe4f2,
    });

    // Muntins, so the glass reads as a real divided-light window.
    for (let m = 1; m < 3; m++) {
      stoneParts.push({
        geometry: new THREE.BoxGeometry(0.09, archBase - sill, thickness * 0.55),
        position: [cx - openWidth / 2 + (openWidth * m) / 3, (archBase + sill) / 2, 0],
        color: 0x4a3b2a,
      });
    }
    for (let m = 1; m < 4; m++) {
      stoneParts.push({
        geometry: new THREE.BoxGeometry(openWidth, 0.09, thickness * 0.55),
        position: [cx, sill + ((archBase - sill) * m) / 4, 0],
        color: 0x4a3b2a,
      });
    }
  }

  const masonry = mergedMesh(stoneParts, { roughness: 0.95 });
  const glazing = mergedMesh(glassParts, {
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.34,
  });
  glazing.castShadow = false;

  return group(masonry, glazing);
}

// The reading room: stone-and-brick shell, arcaded windows on three sides, a columned
// entrance on the +Z face, and a clerestory band under the roof so daylight reaches
// the stacks. 16ft to the eaves -- about three times a 5ft student's height.
export function libraryHall({ width = 52, depth = 40, wallHeight = 16 } = {}) {
  const brickColor = 0xa8735a;
  const stone = standard({ color: 0xd9d2c1, roughness: 0.8, ...relief('stone', { seed: 5, repeat: 6 }) });
  const trim = standard({ color: 0xe6e0d0, roughness: 0.65, ...relief('stone', { seed: 7, repeat: 4, strength: 0.3 }) });
  const g = group();

  const halfW = width / 2;
  const halfD = depth / 2;
  const thickness = 1.1;

  for (let i = 0; i < 3; i++) {
    const inset = i * 0.9;
    g.add(box(width + 6 - inset * 2, 0.45, depth + 6 - inset * 2, stone, 0, 0.225 + i * 0.45, 0));
  }
  const floorY = 1.35;

  const grain = woodTexture(24, 18);
  g.add(
    mesh(
      new THREE.BoxGeometry(width - thickness * 2, 0.2, depth - thickness * 2),
      // Photographed boards over the drawn grain -- the photo carries the figure and
      // wear, the canvas keeps supplying the plank seams as bump. The tight repeat is
      // still the point: at 10x8 across a 50ft room each board is half a foot wide and
      // the floor reads as painted swirls rather than as timber.
      standard({
        map: photoMap('wood-floor.jpg', { repeat: 24, repeatY: 18, neutralize: 0.85, overlay: grain.image }),
        bumpMap: grain,
        bumpScale: 0.45,
        roughness: 0.55,
      }),
      0,
      floorY + 0.1,
      0
    )
  );

  // Back and side walls, arcaded.
  const back = arcadeWall({ length: width, height: wallHeight, thickness, baseColor: brickColor, bays: 5, seed: 11 });
  back.position.set(0, floorY, -halfD + thickness / 2);
  g.add(back);

  for (const side of [-1, 1]) {
    const wall = arcadeWall({ length: depth, height: wallHeight, thickness, baseColor: brickColor, bays: 4, seed: 12 });
    wall.position.set(side * (halfW - thickness / 2), floorY, 0);
    wall.rotation.y = Math.PI / 2;
    g.add(wall);
  }

  // Front wall: two arcaded wings flanking a 12ft entrance opening.
  const doorway = 12;
  const wingLength = (width - doorway) / 2;
  for (const side of [-1, 1]) {
    const wing = arcadeWall({ length: wingLength, height: wallHeight, thickness, baseColor: brickColor, bays: 2, seed: 13 });
    wing.position.set(side * (doorway / 2 + wingLength / 2), floorY, halfD - thickness / 2);
    g.add(wing);
  }
  g.add(box(doorway + 2, wallHeight - 12, thickness, stone, 0, floorY + wallHeight - (wallHeight - 12) / 2, halfD - thickness / 2));

  // Entrance portico.
  const columnHeight = 13;
  for (let i = 0; i < 4; i++) {
    const column = classicalColumn(columnHeight, 0.8, stone);
    column.position.set(-6 + i * 4, floorY, halfD + 3.4);
    g.add(column);
  }
  g.add(box(19, 1.2, 6, trim, 0, floorY + columnHeight + 0.6, halfD + 2.4));
  const gable = pediment(20, 4.2, 6.4, stone);
  gable.position.set(0, floorY + columnHeight + 1.2, halfD + 2.4);
  g.add(gable);

  // Cornice, clerestory band, and a roof built as an opaque perimeter frame around a
  // big glazed lantern.
  //
  // This is a LIGHTING requirement, not decoration. A solid roof slab leaves the whole
  // reading room in near-darkness: three.js has no light transmission through
  // translucent materials, so the only thing that decides whether the sun reaches the
  // floor is the shadow map. Anything with castShadow = false lets the sun straight
  // through. So the centre of the roof is glazed and shadow-exempt (the same trick the
  // museum's skylight uses) and daylight actually lands on the stacks.
  // The cornice must be a RING of four strips, not one slab spanning the footprint.
  // A slab is invisible from inside (you are looking at the roof above it) but it is a
  // shadow caster covering the entire building, so it silently cancels out every bit
  // of glazing above it and leaves the reading room in the dark.
  const corniceY = floorY + wallHeight + 0.5;
  const corniceW = 3;
  const outerW = width + 1.6;
  const outerD = depth + 1.6;
  g.add(box(outerW, 1, corniceW, trim, 0, corniceY, outerD / 2 - corniceW / 2));
  g.add(box(outerW, 1, corniceW, trim, 0, corniceY, -outerD / 2 + corniceW / 2));
  g.add(box(corniceW, 1, outerD - corniceW * 2, trim, outerW / 2 - corniceW / 2, corniceY, 0));
  g.add(box(corniceW, 1, outerD - corniceW * 2, trim, -outerW / 2 + corniceW / 2, corniceY, 0));

  const glazing = standard({
    color: 0xdff0ff,
    roughness: 0.1,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });
  const clerestory = box(width - 6, 2.4, depth - 6, glazing, 0, floorY + wallHeight + 2.2, 0);
  clerestory.castShadow = false;
  g.add(clerestory);

  // The glazed opening has to be GENEROUS, not a modest central skylight. The sun
  // comes in at an angle, so a beam entering the roof lands roughly (roof height above
  // the floor) / tan(sun elevation) further along -- with a 22ft drop that is 12ft or
  // more of horizontal travel. A small opening therefore puts its patch of daylight
  // against a wall and leaves the rest of the room in shadow, which is exactly how the
  // first version of this roof read: almost black inside.
  const roofY = floorY + wallHeight + 3.7;
  const slate = standard({ color: 0x4a5560, roughness: 0.85, ...relief('stone', { seed: 11, repeat: 8 }) });
  const frame = 3;
  const openW = width - 4 - frame * 2;
  const openD = depth - 4 - frame * 2;
  g.add(box(width - 4, 0.6, frame, slate, 0, roofY, (openD + frame) / 2));
  g.add(box(width - 4, 0.6, frame, slate, 0, roofY, -(openD + frame) / 2));
  g.add(box(frame, 0.6, openD, slate, (openW + frame) / 2, roofY, 0));
  g.add(box(frame, 0.6, openD, slate, -(openW + frame) / 2, roofY, 0));

  const lantern = mesh(new THREE.PlaneGeometry(openW, openD), glazing, 0, roofY + 0.15, 0);
  lantern.rotation.x = -Math.PI / 2;
  lantern.castShadow = false;
  g.add(lantern);

  // Structural glazing bars. Thin enough that their shadows read as detail on the
  // floor rather than as the roof being closed again.
  for (let i = 1; i < 7; i++) {
    g.add(box(0.35, 0.4, openD, slate, -openW / 2 + (openW * i) / 7, roofY + 0.25, 0));
  }
  g.add(box(openW, 0.45, 0.45, slate, 0, roofY + 0.3, 0));

  return g;
}

// Everything the library is furnished with is in halls/LibraryThings.js. The hall above is the old building,
// kept for the worlds that were saved with it.
export {
  bookshelf, readingTable, circulationDesk, cardCatalog, deweySign, libraryGlobe, bookCart, bookDrop, storyRug,
} from './halls/LibraryThings.js';
