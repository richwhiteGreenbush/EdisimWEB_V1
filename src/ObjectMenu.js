import * as THREE from 'three';
import { STICKERS, refreshSticker } from './Motion.js';
import { orbitRig, rideRig, driveRig, canZoomTo, zoomTo } from './Cinema.js';
import { applyColorTint } from './ColorTint.js';
import { PALETTE_SWATCHES } from './config.js';
import { cleanVariableName } from './BlockDefs.js';
import { isValidName } from './textcode/commands.js';

const CLICK_MOVE_THRESHOLD = 6; // px -- beyond this, a mousedown->mouseup is a look-drag, not a click
const CLICK_TIME_THRESHOLD = 500; // ms

export class ObjectMenu {
  constructor({ scene, camera, domElement, registry, menu, worldStore, programEditor, cinema, modelDatabase, onPortalClick, onTrailClick }) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.registry = registry;
    this.menu = menu;
    this.worldStore = worldStore;
    this.programEditor = programEditor;
    this.cinema = cinema;
    this.onPortalClick = onPortalClick;
    this.onTrailClick = onTrailClick; // set by trail/Trail.js

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.downPos = null;
    this.downTime = 0;
    this.activeId = null;

    this.modelDatabase = modelDatabase;
    this.panel = document.createElement('div');
    this.panel.id = 'object-menu';
    this.panel.hidden = true;
    document.body.appendChild(this.panel);

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onOutsideClick = this.onOutsideClick.bind(this);

    this.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointerdown', this.onOutsideClick);
  }

  onOutsideClick(e) {
    if (this.panel.hidden) return;
    if (this.panel.contains(e.target)) return;
    this.close();
  }

  onPointerDown(e) {
    if (e.button !== 0) return;
    this.downPos = { x: e.clientX, y: e.clientY };
    this.downTime = performance.now();
  }

  onPointerUp(e) {
    if (e.button !== 0 || !this.downPos) return;
    const dx = e.clientX - this.downPos.x;
    const dy = e.clientY - this.downPos.y;
    const dist = Math.hypot(dx, dy);
    const dt = performance.now() - this.downTime;
    this.downPos = null;
    if (dist > CLICK_MOVE_THRESHOLD || dt > CLICK_TIME_THRESHOLD) return; // was a look-drag, not a click
    if (e.target !== this.domElement) return; // click landed on UI, not the world

    this.tryPick(e.clientX, e.clientY);
  }

  // True when the nearest thing under the pointer is a web browser panel's bezel. The
  // flag lives on the bezel mesh, which is the registered root, so resolveRoot gets there
  // from any descendant.
  isBehindPanel(hitObject) {
    const id = this.registry.resolveRoot(hitObject);
    return !!(id && this.registry.get(id)?.object3D?.userData?.isWebBrowser);
  }

  tryPick(clientX, clientY) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // Web browser panels are deliberately excluded here -- they're reachable only
    // through their own dedicated floating edit icon (see WebBrowserPanel.js), never
    // through a raycast click on the panel itself. That's not just a UX choice: the
    // CSS3D iframe layer sits on top of and normally consumes every click before it
    // ever reaches the canvas, but relying solely on that DOM-layer occlusion would
    // make "click the browser" -> "open the object menu" one real-browser rendering
    // quirk away from misfiring (iframes are notorious for inconsistent hit-testing
    // under CSS 3D transforms). Excluding the bezel from the pickable set here means
    // a stray hit can never open the menu, regardless of what the DOM layer does.
    //
    // Create Model's construction pieces are excluded for a related reason: until the
    // student renders them into a finished model they are parts, not objects, and this
    // menu's Program action applies to whole objects. They are reachable only through
    // their own floating hammer icon (ConstructionManager) -- and once rendered, the
    // model that replaces them carries no such flag and picks up normally.
    //
    // A PANEL IS OPAQUE TO CLICKS, which is why it is left IN the pickable set and
    // rejected after the fact rather than filtered out before the raycast. Filtered out,
    // the ray does not stop at the panel -- it carries straight on and returns whatever
    // is BEHIND it, so a click on a video's play button that reached the canvas opened
    // Size/Move/Program on the workbench standing behind the screen. That reads as the
    // panel itself having opened a menu, and it is worse than the bug the filter was
    // added to prevent. A panel hides what is behind it, so a click on one selects
    // nothing at all.
    // While an Edusim Stages project is being played, clicks belong to the project (its sprites
    // hear them as "when this sprite clicked"), not to this menu.
    if (document.body.classList.contains('stages-playing')) return;
    const pickable = this.registry.getRootObjects().filter((obj) => !obj.userData.isConstruction);
    const hits = this.raycaster.intersectObjects(pickable, true);
    if (!hits.length) {
      this.close();
      return;
    }
    if (this.isBehindPanel(hits[0].object)) {
      this.close();
      return;
    }

    const id = this.registry.resolveRoot(hits[0].object);
    if (!id) {
      this.close();
      return;
    }

    // A world portal is a DOOR, not an object: clicking it travels to the world it names
    // rather than opening Size/Move/Program on the signboard.
    //
    // The flag is read off the live object3D, which CommonProps.worldPortal() stamps when
    // it builds -- not off the record. That keeps the whole thing free of per-kind code:
    // a portal is an ordinary `preset-prop` record everywhere else in the app, so it
    // saves, exports to a world file, rehydrates and duplicates with nothing added, and
    // the flag comes back on every rebuild because the builder always sets it.
    //
    // The cost is that a portal cannot be resized, moved or programmed, since this is the
    // only path to that panel for a prop. That is the right trade for a door.
    const portal = this.registry.get(id)?.object3D;
    if (portal?.userData?.portalWorld) {
      this.close();
      this.onPortalClick?.(portal.userData.portalWorld, portal);
      return;
    }

    // The trail's map and its numbered posts take a student somewhere, for the same reason.
    const root = this.registry.get(id)?.object3D;
    if (this.onTrailClick && (root?.userData.trailMap || root?.userData.trailStop)) {
      this.close();
      this.onTrailClick(root, hits[0]);
      return;
    }

    this.open(id, clientX, clientY, { point: hits[0].point });
  }

  // `point` is where the click landed on the object, which is what Zoom To walks up to.
  // The web browser panel's edit icon opens this menu without one.
  open(id, clientX, clientY, { point } = {}) {
    this.activeId = id;
    this.focus = this.focusFor(id, point);
    this.panel.hidden = false;
    this.renderRoot();
    this.positionAt(clientX, clientY);
  }

  close() {
    this.panel.hidden = true;
    this.panel.innerHTML = '';
    this.activeId = null;
    this.focus = null;
  }

  // What Zoom To stands in front of (see zoomPose in Cinema.js).
  focusFor(id, point) {
    const object3D = this.registry.get(id)?.object3D;
    if (!object3D) return null;
    const box = new THREE.Box3().setFromObject(object3D);
    let anchor;
    let approach = null;
    if (object3D.userData.isWebBrowser) {
      // The middle of the screen, from the FRONT whichever side the student is on: a
      // panel is backface-hidden, so standing behind one shows nothing at all. Read off
      // the quaternion, not matrixWorld, which lags a frame behind an edit.
      anchor = box.isEmpty() ? object3D.position.clone() : box.getCenter(new THREE.Vector3());
      const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(object3D.quaternion);
      facing.y = 0;
      if (facing.lengthSq() > 1e-6) approach = facing.normalize();
    } else if (point) {
      anchor = point.clone();
    } else {
      anchor = box.isEmpty()
        ? object3D.position.clone()
        : box.clampPoint(this.camera.position, new THREE.Vector3());
    }
    return { id, object3D, offset: anchor.sub(object3D.position), approach };
  }

  startZoom() {
    const focus = this.focus;
    this.close();
    zoomTo(this.cinema, focus);
  }

  positionAt(clientX, clientY) {
    // Panel content is already rendered and unhidden by the time this runs, so
    // getBoundingClientRect() reflects final layout immediately -- clamping
    // synchronously (instead of deferring to a rAF) avoids a one-frame flash/jump
    // when opening near a screen edge.
    this.panel.style.left = `${clientX}px`;
    this.panel.style.top = `${clientY}px`;
    const rect = this.panel.getBoundingClientRect();
    const maxX = window.innerWidth - rect.width - 8;
    const maxY = window.innerHeight - rect.height - 8;
    this.panel.style.left = `${Math.max(8, Math.min(clientX, maxX))}px`;
    this.panel.style.top = `${Math.max(8, Math.min(clientY, maxY))}px`;
  }

  button(label, onClick, extraClass) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = extraClass ? `menu-btn ${extraClass}` : 'menu-btn';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  }

  renderRoot() {
    this.panel.innerHTML = '';
    const item = this.registry.get(this.activeId);
    // The title row carries the object's NAME, and the way to give it one. A name is what
    // `tell robot2 go` talks to, and it heads this object's Program panel. It lives in the
    // title rather than as a fifth row, because this panel is kept short on purpose.
    const titleRow = document.createElement('div');
    titleRow.className = 'om-title-row';
    const title = document.createElement('div');
    title.className = 'om-title';
    title.textContent = item?.record?.objectName || 'Object';
    const nameBtn = this.button(item?.record?.objectName ? 'Rename' : 'Name it', () => this.renderName(), 'om-name-btn');
    nameBtn.title = 'Give this object a name, so programs can talk to it';
    titleRow.append(title, nameBtn);
    this.panel.appendChild(titleRow);
    // Only offered from more than ZOOM_MIN_DISTANCE away. Up close it would move the
    // student a step or two, which is what the arrow keys are for. It goes first because
    // a click on something far away is, more often than not, "take me over there".
    if (canZoomTo(this.cinema, this.focus)) {
      this.panel.appendChild(this.button('🔍 Zoom To', () => this.startZoom(), 'om-zoom'));
    }
    // Size and Move are deliberately NOT here any more.
    //
    // They were the two actions that changed an object by typing a number into a form,
    // and both are now things you write instead: `set size to`, `change size by`, `move
    // forward`, `glide` and `go back to start`. Keeping a second, hidden way to do the
    // same jobs meant a student could resize something and then be unable to explain how,
    // and it made the programming tool look like the long way round rather than the point.
    if (item?.record?.kind === 'light-orb') {
      this.panel.appendChild(this.button('Color', () => this.renderColor()));
    }
    // An Edusim Stages project: play it here, or open its scripts in Stages. Its scripts are
    // Stages scripts, so they are edited there (plan: edusim-stages-to-3d-plan.md, decision A).
    const stage = item?.object3D?.userData?.stagesProject;
    if (stage) {
      this.panel.appendChild(this.button('\u25b6 Play', () => { this.close(); stage.play(); }, 'om-life'));
      if (stage.started) this.panel.appendChild(this.button('\u25a0 Stop', () => { this.close(); stage.stop(); }));
      this.panel.appendChild(this.button('\u270e Edit in Stages', () => { this.close(); stage.editInStages(); }));
    }
    if (item?.record?.kind === 'catalog-model' && this.modelDatabase) {
      this.panel.appendChild(this.button('About this model', () => {
        this.panel.innerHTML = '';
        this.modelDatabase.renderAbout(this.panel, item.record, { onBack: () => this.renderRoot() });
      }));
    }
    // Two sub-pages rather than eight buttons. This panel is read by an eight-year-old,
    // and the fastest way to make it unreadable is to keep adding rows to it -- so
    // everything about MOVING goes behind one door and everything about LOOKING behind
    // another, and the root panel stays four rows long.
    this.panel.appendChild(this.button('✨ Bring it to life', () => this.renderMotion(), 'om-life'));
    this.panel.appendChild(this.button('🎥 Camera', () => this.renderCamera(), 'om-camera'));
    this.panel.appendChild(this.button('Program', () => this.openProgramEditor()));
    this.panel.appendChild(this.button('Close', () => this.close(), 'om-close'));
  }

  // BRING IT TO LIFE. Six named motions, one tap each. This is the on-ramp for the child
  // who is not going to open the block editor on their first afternoon -- and because a
  // sticker is a property of a record rather than a program, it survives being duplicated
  // and travels inside a world file with no new code anywhere.
  renderMotion() {
    this.panel.innerHTML = '';
    const item = this.registry.get(this.activeId);
    if (!item) return this.close();

    const title = document.createElement('div');
    title.className = 'om-title';
    title.textContent = 'Bring it to life';
    this.panel.appendChild(title);

    const current = item.record?.motion?.kind || null;

    const grid = document.createElement('div');
    grid.className = 'om-grid';
    for (const sticker of STICKERS) {
      const btn = this.button(sticker.label, () => this.applyMotion(sticker.kind));
      btn.classList.add('om-sticker');
      btn.title = sticker.hint;
      if (sticker.kind === current) btn.classList.add('is-on');
      grid.appendChild(btn);
    }
    this.panel.appendChild(grid);

    // Speed matters more than it looks: the same wobble at 0.4 is a boat at anchor and at
    // 3 is a wasp. One number is the whole difference between six motions and eighteen.
    const wrap = document.createElement('label');
    wrap.className = 'om-field';
    const span = document.createElement('span');
    span.textContent = 'Speed';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0.2';
    slider.max = '3';
    slider.step = '0.1';
    slider.value = String(item.record?.motion?.speed ?? 1);
    slider.addEventListener('input', () => {
      if (!item.record?.motion) return;
      this.applyMotion(item.record.motion.kind, Number(slider.value), { keepOpen: true });
    });
    wrap.append(span, slider);
    this.panel.appendChild(wrap);

    this.panel.appendChild(this.button('Hold still', () => this.applyMotion(null), 'om-stop'));
    this.panel.appendChild(this.button('Back', () => this.renderRoot(), 'om-back'));
  }

  applyMotion(kind, speed, { keepOpen = false } = {}) {
    const item = this.registry.get(this.activeId);
    if (!item?.record) return this.close();
    const nextSpeed = Number.isFinite(speed) ? speed : (item.record.motion?.speed ?? 1);
    if (!kind) {
      delete item.record.motion;
    } else {
      item.record.motion = { kind, speed: nextSpeed };
    }
    // Re-attach live so the choice takes effect NOW rather than on the next reload -- and
    // through refreshSticker, which swaps only the sticker and leaves the record's own
    // tick (an animated GIF's canvas timer, say) alone.
    refreshSticker(item, item.record, item.object3D);
    this.worldStore?.saveObject(item.record);
    if (keepOpen) return;
    this.renderMotion();
  }

  // CAMERA. Forty-one worlds are composed for one viewpoint five feet off the ground;
  // these are the four ways to leave it. Every one of them costs zero draw calls, because
  // none of them adds a render -- they replace the one the app was already doing.
  renderCamera() {
    this.panel.innerHTML = '';
    const item = this.registry.get(this.activeId);
    if (!item) return this.close();

    const title = document.createElement('div');
    title.className = 'om-title';
    title.textContent = 'Camera';
    this.panel.appendChild(title);

    const go = (label, make, hint) => {
      const btn = this.button(label, () => {
        const rig = make();
        if (!rig) {
          this.menu?.toast('Cannot point the camera at that one.', { tone: 'error' });
          return;
        }
        this.cinema?.take(label, rig);
        this.close();
      });
      btn.title = hint;
      this.panel.appendChild(btn);
    };

    const id = this.activeId;
    go('Show me this', () => orbitRig(this.cinema, id),
       'Lifts the view up and turns the whole thing round in front of you.');
    go('Ride it', () => rideRig(this.cinema, id, { mode: 'chase' }),
       'Float above it while its program runs.');
    go('See what it sees', () => rideRig(this.cinema, id, { mode: 'eyes' }),
       'Look out of it, facing the way it faces.');
    go('Drive it', () => driveRig(this.cinema, id),
       'Steer it yourself with the arrow keys.');

    const note = document.createElement('div');
    note.className = 'om-note';
    note.textContent = 'Press Esc to come back.';
    this.panel.appendChild(note);

    this.panel.appendChild(this.button('Back', () => this.renderRoot(), 'om-back'));
  }

  // NAME. One field, checked as it is typed: a name is one word (letters, digits and _),
  // is not a word the text languages already use, and belongs to only one object in the world.
  renderName() {
    this.panel.innerHTML = '';
    const item = this.registry.get(this.activeId);
    const title = document.createElement('div');
    title.className = 'om-title';
    title.textContent = 'Name this object';
    this.panel.appendChild(title);

    const wrap = document.createElement('label');
    wrap.className = 'om-field om-field-name';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 16;
    input.spellcheck = false;
    input.autocapitalize = 'off';
    input.value = item?.record?.objectName || this.suggestName(item?.record);
    wrap.appendChild(input);
    this.panel.appendChild(wrap);

    const note = document.createElement('div');
    note.className = 'om-note';
    this.panel.appendChild(note);

    const row = document.createElement('div');
    row.className = 'om-row';
    const apply = this.button('Save name', () => this.applyName(input.value));
    row.appendChild(apply);
    if (item?.record?.objectName) row.appendChild(this.button('Remove name', () => this.applyName('')));
    this.panel.appendChild(row);
    this.panel.appendChild(this.button('Back', () => this.renderRoot(), 'om-back'));

    const check = () => {
      const clean = cleanVariableName(input.value);
      if (clean !== input.value) input.value = clean;
      const problem = this.nameProblem(clean);
      note.textContent = problem || (clean ? `Programs can now say \`tell ${clean} hello\`.` : 'One word, like robot2 or big_rock.');
      note.classList.toggle('om-note-bad', !!problem);
      apply.disabled = !!problem || !clean;
    };
    input.addEventListener('input', check);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !apply.disabled) this.applyName(input.value);
    });
    check();
    requestAnimationFrame(() => { input.focus(); input.select(); });
  }

  // A first suggestion from what the object is: `robot` for a robot prop, then `robot2`, …
  suggestName(record) {
    const base = cleanVariableName(String(record?.prop || record?.model || record?.shape || 'object').replace(/-/g, '_')).toLowerCase() || 'object';
    const safe = isValidName(base) ? base : `my_${base}`;
    let name = safe;
    for (let n = 2; this.nameTaken(name); n++) name = `${safe}${n}`;
    return name.slice(0, 16);
  }

  nameTaken(name) {
    const lower = name.toLowerCase();
    for (const [id, item] of this.registry.items || []) {
      if (id !== this.activeId && item.record?.objectName?.toLowerCase() === lower) return true;
    }
    return false;
  }

  nameProblem(name) {
    if (!name) return '';
    if (!isValidName(name)) return `"${name}" is a word Edusim already uses. Try another.`;
    if (this.nameTaken(name)) return `Another object is already called "${name}".`;
    return '';
  }

  applyName(raw) {
    const item = this.registry.get(this.activeId);
    if (!item) return this.close();
    const name = cleanVariableName(raw);
    if (name && this.nameProblem(name)) return;
    if (name) item.record.objectName = name;
    else delete item.record.objectName;
    this.worldStore?.saveObject(item.record);
    this.programEditor?.programManager?.setObjectName(this.activeId, name);
    this.menu?.toast(name ? `This object is now called "${name}".` : 'Name removed.', { tone: 'success' });
    this.renderRoot();
  }

  renderColor() {
    this.panel.innerHTML = '';
    const title = document.createElement('div');
    title.className = 'om-title';
    title.textContent = 'Glow Color';
    this.panel.appendChild(title);

    const item = this.registry.get(this.activeId);
    const wrap = document.createElement('label');
    wrap.className = 'om-field';
    const span = document.createElement('span');
    span.textContent = 'Color';
    const input = document.createElement('input');
    input.type = 'color';
    input.value = item?.record?.color || PALETTE_SWATCHES[0];
    wrap.append(span, input);
    this.panel.appendChild(wrap);

    const row = document.createElement('div');
    row.className = 'om-row';
    row.appendChild(this.button('Apply', () => this.applyColor(input.value)));
    this.panel.appendChild(row);

    this.panel.appendChild(this.button('Back', () => this.renderRoot(), 'om-back'));
  }


  applyColor(hex) {
    const item = this.registry.get(this.activeId);
    if (!item) return this.close();
    item.record.color = hex;
    applyColorTint(item.object3D, hex);
    this.worldStore?.saveObject(item.record);
    this.menu?.toast('Glow color updated.', { tone: 'success' });
    this.close();
  }

  openProgramEditor() {
    if (!this.programEditor) {
      this.menu?.toast('Programming objects is coming in a future update.');
      this.close();
      return;
    }
    const id = this.activeId;
    this.close();
    this.programEditor.open(id);
  }
}
