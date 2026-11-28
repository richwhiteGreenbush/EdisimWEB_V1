import { PRIMITIVE_SHAPES, SHAPE_LABELS } from './Primitives.js';

export class Menu {
  constructor({
    onImportClick,
    onDrawClick,
    onLightOrbClick,
    onWebBrowserClick,
    onYouTubeClick,
    onCreatePrimitiveClick,
    onModelDatabaseClick,
    onWorldDatabaseClick,
    onClearClick,
    onSaveWorldClick,
    onShareWorldClick,
    onLoadWorldClick,
    onLoadPresetClick,
    onVRClick,
    onPhotoClick,
    onFlyClick,
    onEyeHeightClick,
    onSunPhaseChange,
    onSettingsClick,
  }) {
    this.root = document.createElement('div');
    this.root.id = 'menu';

    this.toggleBtn = document.createElement('button');
    this.toggleBtn.type = 'button';
    this.toggleBtn.id = 'menu-toggle';
    this.toggleBtn.className = 'menu-btn';
    this.toggleBtn.title = 'Menu';
    this.toggleBtn.addEventListener('click', () => this.toggle());

    this.panel = document.createElement('div');
    this.panel.id = 'menu-panel';
    this.panel.hidden = true;

    // The top level reads in the order a student actually needs it: "Load World" (go
    // somewhere), "Create Model" (make something there), then Clear World and the VR
    // toggle. "Load Object" is no longer top-level -- it is a dropdown INSIDE Create
    // Model, because importing a model, drawing a balloon, dropping a light orb and
    // hanging a browser panel are all the same job as building a shape: putting a thing
    // of your own into the world.
    //
    // Two levels of group, therefore, tracked separately. `setGroupOpen` closes every
    // other top-level group so the panel never shows two trees at once; a NESTED group
    // must not take part in that, or opening it would close the parent it lives inside
    // and hide itself along with it.
    this.groups = [];
    this.nestedGroups = [];

    // Kept as a field: main.js flips it via setImportEnabled() while a load is running.
    this.importBtn = this._button(
      'Import',
      'Add a model (.gltf/.glb/.obj) or image (.png/.jpg/.gif) — or drag files anywhere onto the window'
    );
    this.importBtn.addEventListener('click', () => onImportClick?.());

    const drawBtn = this._button('Draw', 'Freehand-sketch a shape that inflates into a 3D balloon figure');
    drawBtn.addEventListener('click', () => onDrawClick?.());

    const lightOrbBtn = this._button('Light Orb', 'Place a glowing orb of light in front of you');
    lightOrbBtn.addEventListener('click', () => onLightOrbClick?.());

    const webBrowserBtn = this._button(
      'Web Browser',
      'Place a live, interactive web page in front of you — some sites block being embedded'
    );
    webBrowserBtn.addEventListener('click', () => onWebBrowserClick?.());

    // A video panel is a browser panel with its address already filled in, so it sits
    // next to Web Browser rather than anywhere else. It exists as its own button because
    // the link a student has in their hand -- the youtube.com/watch one out of the
    // address bar -- will not frame, and pasting it into the panel's own bar would give
    // them a blank rectangle with nothing to explain it. This asks for the link, rewrites
    // it to the embeddable form, and says so if it was not a video link at all.
    const youTubeBtn = this._button(
      'YouTube Video',
      'Paste a YouTube link and hang the video in front of you as a panel you can watch'
    );
    youTubeBtn.addEventListener('click', () => onYouTubeClick?.());

    const loadObject = this._group(
      'Load Object',
      'Add something to the world in front of you',
      [this.importBtn, drawBtn, lightOrbBtn, webBrowserBtn, youTubeBtn],
      { nested: true }
    );

    // Create Model: each button drops one construction piece in front of the student.
    // Built from PRIMITIVE_SHAPES so the shape list lives in exactly one place.
    const shapeButtons = PRIMITIVE_SHAPES.map((shape) => {
      const btn = this._button(
        SHAPE_LABELS[shape],
        `Add a ${SHAPE_LABELS[shape].toLowerCase()} to build with — click the hammer above it to change it`
      );
      btn.addEventListener('click', () => onCreatePrimitiveClick?.(shape));
      return btn;
    });

    // The four shapes come first because they are what this group is for; Load Object
    // follows as a dropdown of its own. Its toggle AND its panel are handed over as
    // ordinary children -- _group() appends whatever it is given and only tags the
    // buttons, which is what lets one group sit inside another with no other plumbing.
    const createModel = this._group(
      'Create Model',
      'Build your own model out of simple shapes, then render it into one object',
      [...shapeButtons, loadObject.toggle, loadObject.panel]
    );

    // CREATE STAGE, per Rich (2026-11-28): straight above Create Model, the 2D way to make
    // something. It opens Edusim Stages (/stages/, a sibling of /app/ and /hifi/) in a NEW TAB,
    // so the student's world stays open behind it, and a stage converted with Open in Edusim
    // arrives in a tab of its own. Resolved against this page, so it works from either edition.
    const createStageBtn = this._button(
      'Create Stage',
      'Open Edusim Stages: make a game, story or animation with blocks, then turn it into a 3D world'
    );
    createStageBtn.classList.add('menu-btn-stage');
    createStageBtn.addEventListener('click', () => {
      this.closeGroups();
      this.setCollapsed(true);
      window.open(new URL('../stages/', location.href).href, '_blank', 'noopener');
    });

    // Above Create Model, because it answers the same question with less work: "I need a
    // heart in this world" is a search away, where building one is an afternoon. It opens a
    // panel, not a dropdown, because a hundred pictures do not fit in this column.
    const modelDatabaseBtn = this._button(
      'Model Database',
      'Browse and search ready-made educational models, and place them in this world'
    );
    modelDatabaseBtn.classList.add('menu-btn-models');
    modelDatabaseBtn.addEventListener('click', () => {
      this.closeGroups();
      onModelDatabaseClick?.();
    });

    // THE LOAD WORLD DROPDOWN IS GONE, and with it the short list of presets it held. The
    // World Database is the way into a world now: every published one, searchable, against
    // the four this menu could ever show. It opens a panel for the same reason the Model
    // Database beneath it does, and it replaced Get More Worlds, which left the app for a
    // new tab to do the same job.
    //
    // WHAT THE DROPDOWN COST, stated because it is easy to rediscover as a bug: there is no
    // "fresh copy of the boot world" button here. The Park in the World Database is that.
    // `loadPreset` stays wired up regardless, because world portals call it.
    //
    // The tooltip names the old button on purpose. The print book says Get More Worlds, and
    // copies already sold cannot be changed.
    const worldDatabaseBtn = this._button(
      'World Database',
      'Browse and search ready-made worlds, and open one here (this used to be Get More Worlds)'
    );
    worldDatabaseBtn.classList.add('menu-btn-worlds');
    worldDatabaseBtn.addEventListener('click', () => {
      this.closeGroups();
      onWorldDatabaseClick?.();
    });

    // The .json file pair, save above load. They wear their own COLOUR rather than a
    // quieter version of the ordinary button -- these two are a different kind of action
    // entirely. Every other button in this menu changes what is on screen; these move a
    // world between people, and one of them changes nothing on screen at all. Both halves
    // have to be here: a student who can only load a file can receive someone else's world
    // but never send their own.
    const saveWorldBtn = this._button(
      'Save World',
      'Download this world as a file — keep it, or send it to someone else to open'
    );
    saveWorldBtn.classList.add('menu-btn-file');
    saveWorldBtn.addEventListener('click', () => {
      this.closeGroups();
      onSaveWorldClick?.();
    });

    // SHARE MY WORLD, per Rich (2026-11-28): straight after the file pair, because it is the same
    // job done with a link instead of a file. It opens src/share/ShareDialog.js, and nothing leaves
    // the computer until the student presses "Create my link" there.
    const shareWorldBtn = this._button(
      'Share My World',
      'Make a link to this world that anyone can open: friends, your teacher, anyone'
    );
    shareWorldBtn.classList.add('menu-btn-share');
    shareWorldBtn.addEventListener('click', () => {
      this.closeGroups();
      this.setCollapsed(true);
      onShareWorldClick?.();
    });

    const loadWorldFileBtn = this._button(
      'Load World File',
      'Open a world file you saved earlier, or one someone sent you — this replaces everything currently placed'
    );
    loadWorldFileBtn.classList.add('menu-btn-file');
    loadWorldFileBtn.addEventListener('click', () => {
      this.closeGroups();
      onLoadWorldClick?.();
    });

    // LOOK AROUND. Everything about how you SEE the world, behind one door -- the same
    // argument Create Model makes about everything you put INTO it. Without a group these
    // would be four more top-level rows in a menu whose whole design note is that it is
    // short enough to read.
    const photoBtn = this._button(
      'Take a Photo',
      'Hide everything and frame a picture — save it, or hang it up in the world where you took it'
    );
    photoBtn.addEventListener('click', () => {
      this.closeGroups();
      onPhotoClick?.();
    });

    const flyBtn = this._button(
      'Fly Around',
      'Lift off the ground and fly — look up and press forward to climb. Esc to come back down'
    );
    flyBtn.addEventListener('click', () => {
      this.closeGroups();
      onFlyClick?.();
    });

    // Three sizes rather than a slider: a slider invites a student to sit at 2.7ft, which
    // is nothing in particular. Ant, person and giant are three places worth standing.
    const sizeRow = document.createElement('div');
    sizeRow.className = 'menu-size-row';
    for (const [label, feet, title] of [
      ['🐜 Ant', 0.3, 'See the world from four inches off the ground'],
      ['🧍 Me', null, 'Back to normal — five feet tall'],
      ['🗿 Giant', 22, 'Tower over the whole world'],
    ]) {
      const btn = this._button(label, title);
      btn.classList.add('menu-size-btn');
      btn.addEventListener('click', () => {
        this.closeGroups();
        onEyeHeightClick?.(feet);
      });
      sizeRow.appendChild(btn);
    }

    // TIME OF DAY. A slider rather than a draggable sun, and deliberately: a slider is
    // operable by keyboard and by touch, and dragging a disc in the sky is neither. It
    // also does not have to fight PlayerController for the pointer -- the look-drag is
    // registered on the canvas at boot, and stopImmediatePropagation from a later listener
    // on the same element cannot suppress an earlier one, which is why BuildGizmo has to
    // use capture-phase window listeners for its own grabs.
    //
    // What it teaches is the whole reason it is here: the sun visibly swings, and every
    // shadow in the world swings with it.
    const sunWrap = document.createElement('label');
    sunWrap.className = 'menu-slider';
    const sunLabel = document.createElement('span');
    sunLabel.textContent = 'Time of day';
    this.sunSlider = document.createElement('input');
    this.sunSlider.type = 'range';
    this.sunSlider.min = '0';
    this.sunSlider.max = '1';
    this.sunSlider.step = '0.01';
    this.sunSlider.value = '0.5';
    this.sunSlider.title = 'Drag to move the sun across the sky and watch the shadows swing';
    this.sunSlider.addEventListener('input', () => onSunPhaseChange?.(Number(this.sunSlider.value)));
    sunWrap.append(sunLabel, this.sunSlider);

    const sunReset = this._button('Back to this world\u2019s own time', 'Undo the time of day and put the world back to the light its author gave it');
    sunReset.classList.add('menu-subtle');
    sunReset.addEventListener('click', () => {
      this.sunSlider.value = '0.5';
      onSunPhaseChange?.(null);
    });

    const lookAround = this._group(
      'Look Around',
      'See this world another way — from the air, from an ant\u2019s eye, or through a camera',
      [photoBtn, flyBtn, sizeRow, sunWrap, sunReset]
    );

    this.clearBtn = this._button('Clear World', 'Remove everything you have placed');
    this.clearBtn.addEventListener('click', () => onClearClick?.());

    this.vrBtn = this._button(
      'VR Headset View',
      'Split the screen into a left-eye and right-eye image for a VR headset — uses a connected headset if it finds one'
    );
    this.vrBtn.classList.add('menu-btn-vr');
    this.vrBtn.addEventListener('click', () => onVRClick?.());

    // Last, and deliberately quiet. It is the only row nobody needs on a first visit and
    // the only one somebody might need urgently -- a student who feels unwell wants the
    // motion switch, and wants it findable rather than pretty.
    this.settingsBtn = this._button(
      'Settings',
      'Turn movement, head bob and camera fly-arounds down or off'
    );
    this.settingsBtn.classList.add('menu-btn-settings');
    this.settingsBtn.addEventListener('click', () => {
      this.closeGroups();
      onSettingsClick?.();
    });

    const hint = document.createElement('div');
    hint.className = 'menu-hint';
    hint.textContent = 'Arrow keys to walk & turn · drag to look';

    // The file pair, then the two databases side by side, then Create Model carrying Load
    // Object inside it, then the whole-session actions. loadObject's own toggle and panel are
    // NOT appended here; they are already inside createModel's panel.
    this.panel.append(
      saveWorldBtn,
      loadWorldFileBtn,
      shareWorldBtn,
      worldDatabaseBtn,
      modelDatabaseBtn,
      createStageBtn,
      createModel.toggle,
      createModel.panel,
      lookAround.toggle,
      lookAround.panel,
      this.clearBtn,
      this.vrBtn,
      this.settingsBtn,
      hint
    );
    this.root.append(this.toggleBtn, this.panel);
    document.body.appendChild(this.root);

    this.toastHost = document.createElement('div');
    this.toastHost.id = 'toast-host';
    document.body.appendChild(this.toastHost);

    this.setCollapsed(true);
  }

  _button(label, title) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menu-btn';
    btn.textContent = label;
    if (title) btn.title = title;
    return btn;
  }

  // A button that expands to reveal its own list of actions. The label is stored
  // separately from the button's text because the text carries the ▸/▾ marker and gets
  // rewritten every time the group opens or closes.
  //
  // `children` may hold another group's toggle and panel, which is how Load Object sits
  // inside Create Model. Only BUTTONS are tagged as sub-items: a nested group's panel is
  // a div, and giving it a button's styling would draw a box round the whole subtree.
  _group(label, title, children, { nested = false } = {}) {
    const toggle = this._button(`${label} ▸`, title);
    if (nested) toggle.classList.add('menu-subitem-group');

    const panel = document.createElement('div');
    panel.className = nested ? 'menu-submenu menu-submenu-nested' : 'menu-submenu';
    panel.hidden = true;
    for (const child of children) {
      if (child.tagName === 'BUTTON') child.classList.add('menu-subitem');
      panel.appendChild(child);
    }

    const group = { label, toggle, panel, nested };
    if (nested) {
      this.nestedGroups.push(group);
      toggle.addEventListener('click', () => this.setNestedOpen(group, panel.hidden));
    } else {
      this.groups.push(group);
      toggle.addEventListener('click', () => this.setGroupOpen(group, panel.hidden));
    }
    return group;
  }

  _paintToggle(group, isOpen) {
    group.panel.hidden = !isOpen;
    group.toggle.textContent = `${group.label} ${isOpen ? '▾' : '▸'}`;
    group.toggle.classList.toggle('menu-btn-open', isOpen);
  }

  // Opens `group` and closes every other one. Passing null (see closeGroups) closes
  // them all, since no group can match.
  //
  // Nested groups always collapse with it: whichever top-level tree is being shown, a
  // sub-dropdown left open inside a hidden one would spring back the next time its
  // parent opened, in a state the student did not leave it in.
  setGroupOpen(group, open) {
    for (const candidate of this.nestedGroups) this._paintToggle(candidate, false);
    for (const candidate of this.groups) this._paintToggle(candidate, open && candidate === group);
  }

  // The same one-at-a-time rule among nested groups, without touching their parent.
  setNestedOpen(group, open) {
    for (const candidate of this.nestedGroups) this._paintToggle(candidate, open && candidate === group);
  }

  closeGroups() {
    this.setGroupOpen(null, false);
  }

  setCollapsed(collapsed) {
    this.panel.hidden = collapsed;
    this.toggleBtn.textContent = collapsed ? '☰ Menu' : '✕ Close';
    this.root.classList.toggle('menu-collapsed', collapsed);
    if (collapsed) this.closeGroups();
  }

  toggle() {
    this.setCollapsed(!this.panel.hidden);
  }

  // A new world starts at its own hour, so the slider has to stop claiming otherwise.
  resetSunSlider() {
    this.sunSlider.value = '0.5';
  }

  setImportEnabled(enabled) {
    this.importBtn.disabled = !enabled;
  }

  // The VR button doubles as the way back out, so its label has to track the state --
  // including when the headset itself ends the session, which never touches this menu.
  setVRActive(active) {
    this.vrBtn.textContent = active ? 'Exit VR Headset View' : 'VR Headset View';
    this.vrBtn.classList.toggle('menu-btn-open', active);
  }

  toast(message, { tone = 'info', duration = 4000 } = {}) {
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    el.textContent = message;
    this.toastHost.appendChild(el);
    requestAnimationFrame(() => el.classList.add('toast-visible'));
    setTimeout(() => {
      el.classList.remove('toast-visible');
      setTimeout(() => el.remove(), 300);
    }, duration);
  }
}
