import * as THREE from 'three';
import { buildWorld, applyWorldTheme, setSunPhase } from './SceneSetup.js';
import { PlayerController } from './PlayerController.js';
import { Menu } from './Menu.js';
import { PlacedRegistry } from './PlacedRegistry.js';
import { ImportManager } from './ImportManager.js';
import { DrawTool } from './DrawTool.js';
import { WorldStore } from './WorldStore.js';
import { ObjectMenu } from './ObjectMenu.js';
import { exportWorldToFile, readWorldFile, worldPayloadText, parseWorldPayload } from './WorldFile.js';
import { openShareDialog, pictureFrom, takeSharedId, fetchShared } from './share/ShareDialog.js';
import { TouchNav } from './TouchNav.js';
import { ProgramManager } from './ProgramManager.js';
import { ProgramEditor } from './ProgramEditor.js';
import { PlayIconManager } from './PlayIcon.js';
import { MarkerTrail } from './MarkerTrail.js';
import { SpeechBubbleManager } from './SpeechBubble.js';
import { placeLightOrb } from './LightOrb.js';
import { WebBrowserManager, placeWebBrowser } from './WebBrowserPanel.js';
import { youtubeEmbedUrl } from './WebUrl.js';
import { askForUrl } from './UrlPrompt.js';
import { buildPresetWorldRecords } from './WorldPresets.js';
import { duplicatePlacedObject } from './Duplicator.js';
import { VRView } from './VRView.js';
import { placePrimitive } from './Primitives.js';
import { ConstructionManager } from './ConstructionManager.js';
import { PrimitiveMenu } from './PrimitiveMenu.js';
import { ModelDatabase } from './ModelDatabase.js';
import { WorldDatabase } from './WorldDatabase.js';
import { BuildGizmo } from './BuildGizmo.js';
import { Motion } from './Motion.js';
import { tickWind, uniforms as windUniforms, setWind } from './Wind.js';
import { Cinema, arrivalRig, flyRig } from './Cinema.js';
import { configureStages3D } from './stages3d/StageObject.js';
import { installStagesLink, takeStagesToken } from './stages3d/link.js';
import { isIntroRecord } from './stages3d/intros.js';
import { installPortals, doorwaySpawn, HUB_WORLD } from './portals/Portals.js';
import { PhotoMode } from './PhotoMode.js';
import { SettingsPanel } from './SettingsPanel.js';
import { EYE_HEIGHT, PALETTE_SWATCHES, DEFAULT_THEME, BOOT_WORLD, WORLD_GALLERY_URL } from './config.js';
import { takeLinkedWorldId, fetchLinkedWorld, linkedInspectModelId } from './WorldLink.js';
import { MODEL_BY_ID } from './models/catalog.js';
import { reducedMotion } from './Settings.js';
import { enableBuildStats, setStatsWorld } from './BuildStats.js';
import { wireMicrobit } from './microbit/wire3d.js';
import { installTrail } from './trail/Trail.js';

// `?studio` opens the Social Media Studio (src/studio/) instead of the app's own boot: the
// same scene and worlds, with a director on the camera and an MP4 exporter. Read first,
// because it changes what boots and whether anything is saved.
const studioMode = new URLSearchParams(window.location.search).has('studio');
let studio = null;

// `?inspect=animal-cell` opens one model in a space of its own (src/InspectSpace.js). Read here for
// the same reason: nothing is rehydrated or saved, so the student's own world is never touched.
const inspectModelId = studioMode ? null : linkedInspectModelId((id) => MODEL_BY_ID.has(id));
let inspect = null;

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, EYE_HEIGHT, 6);

const { ground } = buildWorld(scene);
const player = new PlayerController(camera, canvas, ground);
const programManager = new ProgramManager();
const registry = new PlacedRegistry(scene, programManager);
// One spring for the whole app. Assigned onto the registry rather than injected because
// PlacedRegistry.add() is the single funnel every placement goes through, and that is
// where a placed object gets its arrival. buildGizmo does not exist yet -- it is attached
// below, and nothing animates before a frame is drawn.
const motion = new Motion({ registry, programManager });
registry.motion = motion;
const groundHeightAt = (x, z) => player.groundHeightAt(x, z);
const touchNav = new TouchNav({ player });
const webBrowserManager = new WebBrowserManager({
  scene,
  camera,
  canvas,
  onEditClick: (id, clientX, clientY) => objectMenu.open(id, clientX, clientY),
});

// Constructed HERE, ahead of PlayIconManager and ObjectMenu, and the order is
// load-bearing: all three register their own pointerdown/pointerup pair on this same
// canvas/window, and they run in registration order within a single event dispatch. A
// hammer click has to be able to stopImmediatePropagation() away from the two later
// listeners, or ObjectMenu's raycast finds nothing where the icon floats and closes the
// panel this one just opened. (Same story as the web browser panel's edit icon.)
const constructionManager = new ConstructionManager({
  scene,
  camera,
  canvas,
  registry,
  onHammerClick: (id, clientX, clientY) => primitiveMenu.open(id, clientX, clientY),
});

// Shared by the Load World menu and by the first-visit boot below.
// buildPresetWorldRecords applies the world's theme first and then reads each object's
// ground height off the freshly reshaped terrain -- so it has to run before
// loadFromRecords, and the player is only moved once the new ground exists under them.
// `except` names props to leave out: an Edusim Stages project converted into My World arrives
// without My World's three building signboards, which are about a different activity and would
// stand between the student and their stage (src/stages3d/link.js).
// `from` is the world a student has walked back from: they step out of its portal, not in at the gate.
async function loadPresetWorld(name, { except = [], intro = true, from = null } = {}) {
  const built = buildPresetWorldRecords(name, { groundHeightAt });
  const { label } = built;
  const doorway = name === HUB_WORLD ? doorwaySpawn(built.records, from) : null;
  const spawn = doorway || built.spawn;
  // `intro: false` leaves out the world's intro stage (src/stages3d/intros.js): a world built round a
  // student's own converted project should have only their stage in it.
  const records = built.records.filter((r) => !(r.kind === 'preset-prop' && except.includes(r.prop)) && (intro || !isIntroRecord(r)));
  await worldStore.loadFromRecords(records);
  setStatsWorld(`preset:${name}`);
  player.resetTo(spawn);
  // The world ARRIVES rather than cutting. Every preset in this project is composed
  // around one arrival frame -- the notes for each of them argue about the angle at
  // length -- and until now that frame was delivered as a hard cut. The swoop ends
  // exactly on it, and arrivalRig returns null when the student has asked for no camera
  // movement, so this is also how that preference is honoured.
  const swoop = doorway ? null : arrivalRig(cinema, spawn);
  if (swoop) cinema.take('Arrival', swoop);
  // Anything with `when this world opens` on it starts now -- while the camera is still
  // flying in, which is exactly when a student should see it happen.
  programManager.broadcast('start');
  lastSunPhase = null;
  return label;
}

// Opening a world out of the gallery, from the World Database or a ?world= link. Everything that
// can fail happens before loadFromRecords wipes anything, so a failure throws with the student's
// world untouched.
//
// The rest is what it takes to arrive in the middle of a session rather than at boot, and it
// matches loadPresetWorld: nothing from the old world (a rig on an object about to stop existing,
// a build gizmo, a floating menu, a sun dragged to dusk, an ant's-eye view) carries across.
async function openGalleryWorld(id) {
  const records = await fetchLinkedWorld(id);
  await arriveInWorld(records, `gallery:${id}`);
}

// A world a student shared with Share My World (?shared=<id>): the same arrival, from the share
// endpoint. The fetch and the parse both happen before anything is wiped.
async function openSharedWorld(id) {
  const records = parseWorldPayload(await fetchShared(id));
  await arriveInWorld(records, 'shared');
}

function leaveWorld() {
  cinema.release();
  buildGizmo.deactivate();
  objectMenu.close();
  primitiveMenu.close();
  setSunPhase(null);
  lastSunPhase = null;
  menu.resetSunSlider();
  player.setEyeHeight(EYE_HEIGHT);
}

async function arriveInWorld(records, statsLabel) {
  leaveWorld();
  const spawn = await worldStore.loadFromRecords(records);
  setStatsWorld(statsLabel);
  // Stand them where the world says, and at the app's own default spot if it does not say --
  // which is every world file exported before spawns existed. Moving them at all is not
  // optional: they may be standing 150ft out in the fog of a world that no longer exists.
  player.resetTo(spawn || undefined);
  const swoop = arrivalRig(cinema, spawn || undefined);
  if (swoop) cinema.take('Arrival', swoop);
  programManager.broadcast('start');
}

// Where the day's named moments sit on the 0..1 scrub, and the phase we were last at, so
// an event can fire on the CROSSING. `broadcast` already walks both block hats and
// JavaScript hats, so a whenWorld block and a JS whenSaid('sunset') both hear these.
const SUN_EVENTS = [
  [0.2, 'sunrise'],
  [0.5, 'noon'],
  [0.72, 'sunset'],
  [0.92, 'night'],
];
let lastSunPhase = null;

const loadWorldInput = document.createElement('input');
loadWorldInput.type = 'file';
loadWorldInput.accept = '.json';
loadWorldInput.style.display = 'none';
loadWorldInput.addEventListener('change', async () => {
  const file = loadWorldInput.files[0];
  loadWorldInput.value = '';
  if (!file) return;
  try {
    const records = await readWorldFile(file);
    const spawn = await worldStore.loadFromRecords(records);
    setStatsWorld('file');
    // Move them ONLY if the file says where to stand.
    //
    // This used to never move anybody, on the grounds that the student chose the file
    // while standing somewhere and moving them would be rude. That reasoning rested on a
    // world file carrying no spawn -- with nowhere better to put them, leaving them put
    // was the least-wrong option. Now that a file can say, honouring it is plainly better:
    // loading one replaces the entire world, so wherever they were standing was in a place
    // that no longer exists.
    //
    // Files without a spawn still behave exactly as before, which is every world anybody
    // has already saved or been sent.
    if (spawn) player.resetTo(spawn);
    menu.toast(`Loaded world with ${records.length} object${records.length === 1 ? '' : 's'}.`, { tone: 'success' });
  } catch (err) {
    console.error('Failed to load world file:', err);
    menu.toast(err.message || 'Could not load that world file.', { tone: 'error' });
  }
});
document.body.appendChild(loadWorldInput);

// Every menu action, keyed by id, in one place. There are now TWO menus driving these
// -- the DOM bar across the top and VRMenu's in-scene panel -- and the keys here are the
// row ids VRMenu emits. Extracted rather than duplicated so that "Load Object > Light
// Orb" cannot come to mean two slightly different things depending on which menu the
// student happened to be looking at.
const menuActions = {
  import: () => importManager.openFilePicker(),
  draw: () => drawTool.open(),
  lightOrb: () => {
    const color = PALETTE_SWATCHES[registry.count % PALETTE_SWATCHES.length];
    const { record } = placeLightOrb({ scene, camera, registry, groundHeightAt, color });
    worldStore.saveObject(record);
    menu.toast('Light orb placed!', { tone: 'success' });
  },
  webBrowser: () => {
    const { record } = placeWebBrowser({ scene, camera, registry, groundHeightAt, webBrowserManager, worldStore });
    worldStore.saveObject(record);
    menu.toast('Web browser placed — some sites block being embedded.', { tone: 'success' });
  },
  // A video is a browser panel whose address is already right, which is the only thing
  // that makes it work: youtube.com/watch sends X-Frame-Options and will not frame, and
  // a blocked frame gives the parent page nothing to detect -- so the rewrite has to
  // happen here, before the panel exists, rather than being diagnosed afterwards.
  youTube: async () => {
    menu.close();
    const typed = await askForUrl({
      title: 'Paste a YouTube link',
      hint: 'Any YouTube address works — the one from the address bar, a Share link, or a Shorts link. '
        + 'It becomes a panel you can watch, move and resize like anything else you place.',
      placeholder: 'https://www.youtube.com/watch?v=…',
      confirmLabel: 'Add video',
    });
    if (typed === null) return;
    const url = youtubeEmbedUrl(typed);
    if (!url) {
      menu.toast('That does not look like a YouTube video link — try copying it again.', { tone: 'error' });
      return;
    }
    const { record } = placeWebBrowser({ scene, camera, registry, groundHeightAt, webBrowserManager, worldStore, url });
    worldStore.saveObject(record);
    menu.toast('Video placed — click it to play.', { tone: 'success' });
  },
  createPrimitive: async (shape) => {
    try {
      const { record } = await placePrimitive({ shape, scene, camera, registry, groundHeightAt });
      worldStore.saveObject(record);
      menu.toast('Shape added — click the hammer above it to build.', { tone: 'success' });
    } catch (err) {
      console.error('Failed to place a build shape:', err);
      menu.toast('Could not add that shape.', { tone: 'error' });
    }
  },
  modelDatabase: () => {
    menu.close();
    modelDatabase.open();
  },
  worldDatabase: () => {
    menu.close();
    worldDatabase.open();
  },
  // Share My World (src/share/ShareDialog.js): the file Save World would download, uploaded only
  // when the student presses Create my link, plus a picture of what they are looking at.
  shareWorld: () => {
    if (registry.count === 0) {
      menu.toast('Build something first, then share it.');
      return;
    }
    openShareDialog({
      what: 'world',
      edition: 'app',
      getData: () => worldPayloadText([...registry.items.values()].map((item) => item.record).filter(Boolean)),
      // The renderer keeps no drawing buffer, so the picture is drawn from a frame rendered in the
      // same task (PhotoMode's rule).
      getPicture: () => {
        renderer.render(scene, camera);
        return pictureFrom(renderer.domElement, { label: '🌍 Made in Edusim' });
      },
    });
  },
  saveWorld: async () => {
    if (registry.count === 0) {
      menu.toast('Nothing to save yet.');
      return false;
    }
    try {
      const records = [...registry.items.values()].map((item) => item.record).filter(Boolean);
      await exportWorldToFile(records);
      worldStore.setChanged(false);
      menu.toast('World saved — check your downloads.', { tone: 'success' });
      return true;
    } catch (err) {
      console.error('Failed to save world:', err);
      menu.toast('Could not save the world.', { tone: 'error' });
      return false;
    }
  },
  loadWorldFile: () => loadWorldInput.click(),
  loadPreset: (name, { from = null } = {}) => {
    menu.close();
    menu.toast('Building the world…');
    leaveWorld();
    return loadPresetWorld(name, { from })
      .then((label) => menu.toast(`${label} is ready — walk in and take a look.`, { tone: 'success' }))
      .catch((err) => {
        console.error(`Failed to load preset world "${name}":`, err);
        menu.toast('Could not build that world.', { tone: 'error' });
      });
  },
  // --- Looking at the world -----------------------------------------------------
  photo: () => {
    menu.close();
    photoMode.open();
  },
  fly: () => {
    menu.close();
    if (!cinema.take('Fly', flyRig(cinema))) return;
    menu.toast('Look up and press forward to climb. Esc to come back down.');
  },
  // `null` means "back to normal". EYE_HEIGHT itself is never written -- it is the
  // calibration point every prop in this project is sized against.
  eyeHeight: (feet) => {
    if (vrView.active) {
      // VRView reads EYE_HEIGHT in two places and VRMenu bakes its header anchor from it
      // at MODULE LOAD, so a runtime height leaves the in-scene VR menu hanging five feet
      // over a two-inch person's head. Gated off rather than made to agree.
      menu.toast('Come out of the headset view to change your size.', { tone: 'error' });
      return;
    }
    player.setEyeHeight(feet ?? EYE_HEIGHT);
    if (feet === null) menu.toast('Back to your own size.');
    else if (feet < 1) menu.toast('You are four inches tall. Go and look at the grass.', { tone: 'success' });
    else menu.toast('You are twenty-two feet tall.', { tone: 'success' });
  },
  // Null puts the world back to the light its author composed it for.
  sunPhase: (phase) => {
    const before = lastSunPhase;
    setSunPhase(phase);
    lastSunPhase = phase;
    if (phase === null) {
      menu.toast('Back to this world\u2019s own time of day.');
      return;
    }
    // Fire world events on the CROSSING, not on the value, or dragging the slider through
    // dusk broadcasts "sunset" on every one of the sixty input events that gesture
    // produces -- and each of those would restart every lamp in the world.
    if (before === null || before === undefined) return;
    for (const [at, event] of SUN_EVENTS) {
      if ((before < at && phase >= at) || (before > at && phase <= at)) {
        programManager.broadcast(event);
      }
    }
  },
  settings: () => {
    menu.close();
    settingsPanel.open();
  },

  clear: async () => {
    if (registry.count === 0) {
      menu.toast('Nothing to clear yet.');
      return;
    }
    // It asks first, since nothing here can be undone. In a headset the VR menu has already asked.
    if (!vrView.active && !(await menu.askClear({ save: menuActions.saveWorld }))) return;
    // A rig pointed at an object in a world that is about to stop existing.
    cinema.release();
    registry.clear();
    playIconManager.clear();
    markerTrail.clear();
    microbitLink?.release();
    programManager.clearWorldVars();
    speechBubbles.clear();
    webBrowserManager.clear();
    buildGizmo.deactivate();
    await worldStore.clearAll();
    setStatsWorld('cleared');
    // The theme is carried by a record, and clearing removed it -- so put the sky,
    // terrain and lighting back to the default world rather than leaving the player
    // standing on grey lunar hills under a black sky with nothing on them.
    applyWorldTheme(DEFAULT_THEME);
    menu.toast('World cleared.', { tone: 'success' });
  },
};

const menu = new Menu({
  onImportClick: menuActions.import,
  onDrawClick: menuActions.draw,
  onLightOrbClick: menuActions.lightOrb,
  onWebBrowserClick: menuActions.webBrowser,
  onYouTubeClick: menuActions.youTube,
  onCreatePrimitiveClick: menuActions.createPrimitive,
  onModelDatabaseClick: menuActions.modelDatabase,
  onWorldDatabaseClick: menuActions.worldDatabase,
  onSaveWorldClick: menuActions.saveWorld,
  onShareWorldClick: menuActions.shareWorld,
  onLoadWorldClick: menuActions.loadWorldFile,
  onPhotoClick: menuActions.photo,
  onFlyClick: menuActions.fly,
  onEyeHeightClick: menuActions.eyeHeight,
  onSunPhaseChange: menuActions.sunPhase,
  onSettingsClick: menuActions.settings,
  getEyeHeight: () => player.eyeHeight,
  onClearClick: menuActions.clear,
  onVRClick: async () => {
    // Close the tray first: the menu is hidden while VR is on, and one left open would
    // reappear the moment the student comes back out. The stretch gizmo goes for a
    // stronger reason -- its Done chip is a DOM overlay and is hidden in VR, so a
    // gizmo left running would strand a blue box in the world with no way to dismiss it.
    menu.close();
    buildGizmo.deactivate();
    try {
      await vrView.toggle();
    } catch (err) {
      console.error('VR view failed:', err);
      menu.toast('Could not start the VR view on this device.', { tone: 'error' });
    }
    menu.setVRActive(vrView.active);
  },
});

// The camera rig. Constructed after `menu` because it toasts through it, and before
// ObjectMenu, which hands it to its Camera sub-page. vrView does not exist yet -- it is
// attached below, and take() is the only thing that reads it.
const cinema = new Cinema({ camera, player, registry, menu });

const markerTrail = new MarkerTrail({
  scene,
  onNotice: (message) => menu.toast(message),
});
// Assigned rather than injected, for the reason ProgramManager's own note gives: it is
// constructed at the very top of this file, before the scene exists.
programManager.marker = markerTrail;

const playIconManager = new PlayIconManager({ scene, camera, domElement: canvas, registry, programManager, menu });
const speechBubbles = new SpeechBubbleManager({ scene, registry, camera });

const worldStore = new WorldStore({ scene, registry, menu, programManager, playIconManager, webBrowserManager, speechBubbles, markerTrail });
worldStore.onChanged = () => menu.setUnsaved(worldStore.hasChanges);
// The studio films preset worlds one after another; none of that may overwrite the world
// this browser has saved. See WorldStore.persistent.
if (studioMode || inspectModelId) worldStore.persistent = false;

// The BBC micro:bit (src/microbit/): its hub into the block runner, its pill for worlds that use
// one, and letting go of it when a world is replaced. Not in the studio or the inspect space.
const microbitLink = studioMode || inspectModelId ? null
  : wireMicrobit({ programManager, worldStore, toast: (message) => menu.toast(message) });

const modelDatabase = new ModelDatabase({ scene, camera, player, registry, worldStore, menu, groundHeightAt });
const worldDatabase = new WorldDatabase({
  menu,
  worldStore,
  galleryUrl: WORLD_GALLERY_URL,
  openWorld: openGalleryWorld,
  saveWorld: menuActions.saveWorld,
  loadWorldFile: menuActions.loadWorldFile,
});

const photoMode = new PhotoMode({
  scene, camera, renderer, registry, worldStore, menu, player, groundHeightAt, cinema,
});
const settingsPanel = new SettingsPanel({
  onChange: (name) => {
    // Turning motion off mid-lesson has to take effect on the objects already moving.
    // Stickers check reducedMotion() every frame and put themselves back to rest, so the
    // only thing left to do is stop any one-shot that is in flight.
    if (name === 'motion') motion.clear();
  },
});

const importManager = new ImportManager({
  scene,
  camera,
  groundHeightAt,
  menu,
  registry,
  onPlaced: (record) => worldStore.saveObject(record),
});

const drawTool = new DrawTool({
  scene,
  camera,
  groundHeightAt,
  menu,
  registry,
  onPlaced: (record) => worldStore.saveObject(record),
});

const programEditor = new ProgramEditor({ registry, worldStore, programManager, menu, playIconManager });

const objectMenu = new ObjectMenu({
  scene,
  camera,
  domElement: canvas,
  registry,
  menu,
  worldStore,
  programEditor,
  cinema,
  modelDatabase,
  // Clicking a world-portal billboard runs the same action Load World does. It is the
  // only way to reach a preset marked `hidden` -- 1940's New York is reachable from the
  // billboard behind the Library and from nowhere else.
  // A walk-in portal (props/pavilion/Portal.js) carries the student up to it and through.
  onPortalClick: (name, object3D) => (object3D.userData.portalGate && portals ? portals.enter(object3D) : menuActions.loadPreset(name)),
});
// Walking through a portal: the student's own steps, watched against every gate in the world.
const portals = studioMode || inspectModelId ? null : installPortals({
  registry, player, cinema, menu, worldStore,
  saveWorld: menuActions.saveWorld,
  travel: (name, options) => menuActions.loadPreset(name, options),
  openWorlds: menuActions.worldDatabase,
});
// The map, the numbered posts and the Map control, in any world that has a trail.
const trail = studioMode || inspectModelId ? null : installTrail({ registry, objectMenu, cinema, player, menu });

const buildGizmo = new BuildGizmo({
  scene,
  camera,
  canvas,
  registry,
  worldStore,
  groundHeightAt,
  constructionManager,
});

const primitiveMenu = new PrimitiveMenu({ registry, menu, worldStore, buildGizmo, modelDatabase, groundHeightAt });

// The gizmo is the other thing that can own an object's transform, and Motion must never
// fight it -- a spring running on a piece the student has under their thumb is a stutter
// that reads as a bug in the gizmo.
motion.attach({ buildGizmo });

// The "duplicate" block's effect, handed over now that both the registry and the world
// store exist. ProgramManager is built at the top of this file because PlacedRegistry
// takes it as a constructor argument, so it cannot be given these up front -- and it
// does not need to be, since nothing calls this until a program is actually running.
programManager.onDuplicate = (id, offset) => duplicatePlacedObject({ id, offset, registry, worldStore, menu, groundHeightAt });
// The `say` block's visible half. The broadcast half -- waking every `when an object
// says` hat in the world -- is ProgramManager's own job and needs nothing from here.
programManager.onSay = (id, object3D, text) => speechBubbles.show(id, object3D, text);

// A JavaScript program's runtime errors reach the student as a toast. Blocks cannot fail
// this way -- every block is valid by construction -- but hand-typed code can, and the
// console is not somewhere a student looks.
programManager.onScriptError = (id, err) =>
  menu.toast(`JavaScript error: ${err?.message || err}`, { tone: 'error' });
programManager.onProgramWarning = (id, message) => menu.toast(message, { tone: 'error' });

// `?world=24` on the address opens that world out of the gallery. Read -- and stripped
// from the url -- BEFORE anything is built, so the boot world is never built just to be
// thrown away a moment later, and so a refresh cannot replay the link. See WorldLink.js.
const linkedWorldId = studioMode || inspectModelId ? null : takeLinkedWorldId();
const sharedWorldId = studioMode || inspectModelId || linkedWorldId ? null : takeSharedId();

// Edusim Stages: a project converted to a 3D world arrives as /app/?from-stages=<token>, read and
// stripped here for the same reason as ?world= above. The stage itself is src/stages3d/.
const stagesToken = studioMode || inspectModelId ? null : takeStagesToken();
configureStages3D({ camera, cinema, domElement: canvas, menu, registry, programManager });
const stagesLink = studioMode || inspectModelId ? null : installStagesLink({
  registry, worldStore, menu, camera, groundHeightAt, loadPresetWorld,
  beforeLoad: () => { cinema.release(); buildGizmo.deactivate(); objectMenu.close(); primitiveMenu.close(); },
});

// The activation event the whole funnel is measured against: a session that got as far
// as the app itself. Fired here rather than left to the page counter in
// docs/assets/edusim-analytics.js, because that one counts a VISIT once per browser
// session across the whole site -- and the app is opened with target="_blank" from every
// link that leads to it, which browsers treat inconsistently for sessionStorage. An
// explicit count from inside the app is the only one that is reliably per-app-session.
//
// `?.` because the script is genuinely absent in `npm run dev` and for any visitor
// sending Do Not Track. Nothing below depends on it.
try {
  if (!studioMode) window.edusimCount?.('app', '/app/');
} catch (err) { /* counting must never delay the boot */ }
if (!studioMode && !inspectModelId) enableBuildStats();

if (inspectModelId) {
  // A lazy chunk, so the space costs a student's ordinary boot nothing at all.
  import('./InspectSpace.js')
    .then(({ openInspectSpace }) => openInspectSpace({
      id: inspectModelId, scene, renderer, camera, player, cinema, worldStore, registry,
    }))
    .then((space) => { inspect = space; })
    .catch((err) => {
      console.error('Could not open the inspect space:', err);
      menu.toast('Could not open that model.', { tone: 'error' });
    });
}

if (studioMode) {
  // Loaded only when asked for, so the studio costs a student's boot nothing at all. It
  // builds its own first world; nothing is rehydrated from IndexedDB.
  import('./studio/Studio.js')
    .then(({ Studio }) => {
      studio = new Studio({
        renderer, scene, camera, player, ground, registry, programManager, worldStore, cinema,
        markerTrail, speechBubbles, playIconManager, constructionManager, motion, menu, groundHeightAt,
        frame, animate,
        setAnimationLoop: (fn) => renderer.setAnimationLoop(fn),
      });
    })
    .catch((err) => {
      console.error('Could not open the Social Media Studio:', err);
      menu.toast('Could not open the studio.', { tone: 'error' });
    });
}

if (!studioMode && !inspectModelId) worldStore
  .rehydrateAll()
  .then(async () => {
    worldStore.onChanged(); // a world restored with unsaved work in it shows the red dot
    if (stagesToken) {
      await stagesLink.arrive(stagesToken).catch((err) => {
        console.error('Could not bring in the Stages project:', err);
        menu.toast('Could not bring in that project from Edusim Stages.', { tone: 'error' });
      });
      if (registry.count === 0) return loadPresetWorld(BOOT_WORLD);
      return;
    }
    if (linkedWorldId) {
      menu.toast('Opening the shared world…');
      await openGalleryWorld(linkedWorldId);
      menu.toast('Shared world opened — this replaced what was here before.', { tone: 'success' });
      return;
    }
    if (sharedWorldId) {
      menu.toast('Opening the shared world…');
      await openSharedWorld(sharedWorldId);
      menu.toast('Shared world opened — this replaced what was here before.', { tone: 'success' });
      return;
    }
    // First visit (or a cleared/evicted IndexedDB) drops the student straight into the
    // Park. The check is "nothing came back at all", not "no startup-* records came
    // back": every preset world is built from `preset-prop` records, so the narrower
    // check would rebuild the Park on top of whichever world they had last loaded.
    //
    // Once built, the Park is persisted like any other world, so a plain page refresh
    // restores whatever the student had actually done to it rather than resetting
    // their work. Menu > Load World > The Park is the deliberate way back to a fresh
    // copy.
    if (registry.count === 0) {
      return loadPresetWorld(BOOT_WORLD);
    }
  })
  .catch(async (err) => {
    console.error('World initialization failed:', err);
    if (linkedWorldId || sharedWorldId) {
      // The link is the only thing that failed. Leave the student somewhere rather than
      // on an empty plane: whatever was already saved has survived, because the failure
      // happened before loadFromRecords wiped anything.
      menu.toast(err?.message || 'Could not open that world.', { tone: 'error' });
      if (registry.count === 0) {
        await loadPresetWorld(BOOT_WORLD).catch(() => {});
      }
    }
  });

// Constructed after `menu` because its notices toast through it, and before the resize
// handler and animate loop, both of which hand it every frame/size change.
const vrView = new VRView({
  renderer,
  scene,
  camera,
  player,
  // The same actions the DOM menu runs. VRView's in-scene panel is the only menu a
  // headset can actually display, so it has to reach all of them.
  actions: menuActions,
  onNotice: ({ type, message }) => {
    if (type === 'exited') {
      // The headset's own menu button and the Esc key both leave without going through
      // the menu, so the button label has to be corrected from here.
      menu.setVRActive(false);
      menu.toast('Back to the normal view.');
      return;
    }
    if (message) menu.toast(message, { tone: 'success', duration: 6000 });
  },
});

// take() refuses while a headset session is live: VRView builds its dolly from
// camera.position.y and player.yaw and the stereo path copies camera.quaternion outright,
// so a rig driving the camera would go straight into the headset at full amplitude.
cinema.attach({ vrView });

window.addEventListener('resize', () => {
  // The studio renders at the video's own size, not the window's.
  if (studioMode) {
    studio?.onResize();
    return;
  }
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  vrView.resize(window.innerWidth, window.innerHeight);
});

const timer = new THREE.Timer();
timer.connect(document);

if (import.meta.env.DEV) {
  window.__debug = {
    camera, player, renderer, scene, THREE, menu, registry, importManager, drawTool, stagesLink, cinema,
    microbit: microbitLink?.hub, trail, portals,
    worldStore, objectMenu, touchNav, programManager, programEditor, playIconManager, speechBubbles,
    webBrowserManager, vrView, constructionManager, primitiveMenu, markerTrail, buildGizmo,
    motion, cinema, photoMode, settingsPanel, windUniforms, setWind, modelDatabase, worldDatabase,
    get inspect() { return inspect; },
    // Every menu row, callable. `loadPreset` is the one that cannot be reached any other
    // way now that the menu lists no worlds at all: a preset is opened by a ?world= link
    // against the live gallery, which a checkout under development is not. Building the
    // records from a console `import()` is NOT the same thing -- under Vite that is a
    // separate module instance, so its applyWorldTheme writes to a SceneSetup whose scene
    // is null and every object is then grounded against the previous world's hills.
    menuActions,
  };
}

// renderer.setAnimationLoop rather than a bare requestAnimationFrame: inside a WebXR
// session the frames have to come from the XR device's own loop (at its refresh rate,
// with the pose for that frame attached), and this is what swaps the two over. Outside
// a session it is plain requestAnimationFrame, so nothing else changes.
function animate(timestamp) {
  timer.update(timestamp);
  frame(Math.min(timer.getDelta(), 0.1));
}

// One frame of the app, split out of animate() so the studio's exporter can step it on a
// virtual clock -- it stops the animation loop and calls this directly, 1/60s at a time.
// `render: false` advances everything without drawing, for the in-between frames a 30fps
// video does not keep.
function frame(dt, { render = true } = {}) {
  // A camera rig owns the eyes while it is running -- the same true/false arbitration
  // vrView.render() uses at the bottom of this function.
  if (!cinema.active) player.update(dt);
  // One uniform write for every swaying leaf in the world. Before registry.tick so the
  // wind and anything reading the camera this frame agree about where the student is.
  tickWind(dt, camera);
  registry.tick(dt, camera);
  inspect?.tick(dt, reducedMotion());
  motion.tick(dt);
  programManager.tick();
  // The studio's director: after programs have moved things this frame (a shot that
  // follows a rocket reads where the rocket now is), before the rig below.
  studio?.tick(dt);
  // AFTER the programs have moved things, and BEFORE webBrowserManager.tick(), which
  // renders the CSS3D layer itself and therefore wants the final camera. A ride that read
  // its subject before programManager.tick() would be exactly one frame stale -- invisible
  // under `glide`, eight feet of lag under `forever { moveForward 8 }`.
  cinema.tick(dt);
  portals?.tick(); // where the student now is, whoever moved them
  markerTrail.tick();
  playIconManager.tick();
  speechBubbles.tick();
  webBrowserManager.tick();
  constructionManager.tick();
  buildGizmo.tick();
  if (!render) return;
  studio?.beforeRender();
  // vrView draws the frame itself when a headset or stereo view is running.
  if (!vrView.render()) renderer.render(scene, camera);
  // IMMEDIATELY after the draw, in the same task. The renderer is built without
  // preserveDrawingBuffer, so a WebGL drawing buffer read from a click handler on a later
  // tick comes back as a black rectangle with no error at all. This is the only place a
  // photograph can legally be taken -- and the only place the studio can copy a frame.
  photoMode.afterRender();
  studio?.afterRender();
}
renderer.setAnimationLoop(animate);
