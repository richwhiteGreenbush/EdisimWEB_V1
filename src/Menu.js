import { PRIMITIVE_SHAPES, SHAPE_LABELS } from './Primitives.js';
import { ICONS, HAZEL, iconInner } from './MenuIcons.js';
import { isTouchFirst, walkPicture } from './TouchNav.js';

// THE MENU IS A BAR OF PICTURE BUTTONS ACROSS THE TOP, per Rich (2026-12-26). It replaced a dark
// column of eleven text rows behind a "☰ Menu" button, which a child had to open and then read.
//
//   left:  Help (Hazel)  Worlds  Models  Build  Look        what can I do here
//   right: Save  Share  More                                what about the world I have made
//
// Everything the old menu did is still here, and each thing is at most two presses away:
//   Build  the four shapes, then what used to be Load Object, then 2D Stage (was Create Stage)
//   Look   photo, fly, VR, the three sizes, the time of day
//   More   open a saved world, settings, hide the buttons, clear this world
//
// A tray is ONE row under the bar and nothing nests, so most of the world stays in view while a
// student builds. One tray is open at a time, and a press on the world closes it.
//
// The tooltips name the old buttons on purpose: copies of the print book already sold say Create
// Model and Load Object, and cannot be changed. Boards inside worlds are handled by MenuWords.js.
//
// `#menu` holds all of it, because everything that hides the menu (photo mode, VR, the studio, the
// inspect space, HiFi's ?ui=0 and the capture tools) does so by that id.

const SHAPE_TITLE = (name) => `Add a ${name.toLowerCase()} to build with, then click the hammer above it to change it`;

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
    onVRClick,
    onPhotoClick,
    onFlyClick,
    onEyeHeightClick,
    onSunPhaseChange,
    onSettingsClick,
    // How tall the student is now, so Look can show which size is on. A getter, not a copy: a world
    // that opens puts them back to five feet without going through this menu.
    getEyeHeight,
  }) {
    this.getEyeHeight = getEyeHeight;
    this.onSunPhaseChange = onSunPhaseChange;

    this.root = this._el('<div id="menu" class="mb"></div>');
    this.bar = this._el('<div id="menu-bar"><div class="mb-set"></div><div class="mb-set"></div></div>');
    const [left, right] = this.bar.children;

    // --- the bar ----------------------------------------------------------------------------
    this.buttons = {};
    this.trays = {};
    this.openTray = null;
    left.append(
      this._barButton('help', 'Help', HAZEL, 'How to move, look and build', () => this.showHelp()),
      this._barButton('worlds', 'Worlds', ICONS.worlds,
        'Browse and search ready-made worlds, and open one here (this used to be World Database, and before that Get More Worlds)',
        () => onWorldDatabaseClick?.()),
      this._barButton('models', 'Models', ICONS.models,
        'Browse and search ready-made models, and place them in this world (this used to be Model Database)',
        () => onModelDatabaseClick?.()),
      this._barButton('build', 'Build', ICONS.build,
        'Make something of your own out of shapes, drawings, lights and pictures (this used to be Create Model)'),
      this._barButton('look', 'Look', ICONS.look,
        'See this world another way: take a photo, fly, change your size or the time of day (this used to be Look Around)'),
    );
    right.append(
      this._barButton('save', 'Save', ICONS.save,
        'Download this world as a file, to keep or to send to someone (this used to be Save World)',
        () => onSaveWorldClick?.()),
      // SHARE, per Rich (2026-11-28): the same job as Save, done with a link instead of a file. Nothing
      // leaves the computer until the student presses "Create my link" in the box it opens.
      this._barButton('share', 'Share', ICONS.share,
        'Make a link to this world that anyone can open: friends, your teacher, anyone',
        () => onShareWorldClick?.()),
      this._barButton('more', 'More', ICONS.more, 'Open a saved world, settings, hide the buttons, or start over'),
    );
    // A red dot while there is work that has not been saved to a file. setUnsaved() moves it.
    this.unsavedDot = this._el('<i class="mb-dot" hidden></i>');
    this.buttons.save.append(this.unsavedDot);

    // --- Build ------------------------------------------------------------------------------
    // The tray stays open after a shape or a light, because a build is several of them.
    // Kept as a field: main.js flips it through setImportEnabled() while a load is running.
    this.importBtn = this._tile('import', 'My file', ICONS.picture,
      'Add a model (.gltf/.glb/.obj) or picture (.png/.jpg/.gif) from this computer, or drag files onto the window',
      () => onImportClick?.());
    this._tray('build', [
      this._section('Shapes to build with', PRIMITIVE_SHAPES.map((shape) => this._tile(
        shape, SHAPE_LABELS[shape].replace('Tetrahedron', 'Tetra\u00adhedron'), ICONS[shape],
        SHAPE_TITLE(SHAPE_LABELS[shape]), () => onCreatePrimitiveClick?.(shape), { tint: '#fff3d2' },
      ))),
      this._section('Add to my world', [
        this._tile('draw', 'Draw', ICONS.draw, 'Sketch a shape and it puffs up into a 3D balloon',
          () => { this.close(); onDrawClick?.(); }),
        this._tile('light', 'Light', ICONS.orb, 'Place a glowing ball of light in front of you (a light orb)',
          () => onLightOrbClick?.()),
        this.importBtn,
        this._tile('web', 'Web page', ICONS.web, 'Hang a live web page in front of you. Some sites do not allow it',
          () => { this.close(); onWebBrowserClick?.(); }),
        // Its own button because the youtube.com/watch link a student has in their hand will not
        // frame. This asks for the link and rewrites it to the form that does.
        this._tile('youtube', 'YouTube', ICONS.video, 'Paste a YouTube link and watch it on a panel in this world',
          () => { this.close(); onYouTubeClick?.(); }),
      ]),
      // CREATE STAGE, per Rich (2026-11-28), now 2D Stage: Edusim Stages (/stages/, a sibling of /app/
      // and /hifi/) in a NEW TAB, so the student's world stays open behind it. Resolved against this
      // page, so it works from either edition.
      this._section('Make a game', [
        this._tile('stage', '2D Stage', ICONS.stage,
          'Open Edusim Stages in a new tab: make a game, story or animation with blocks, then turn it into a 3D world (this used to be Create Stage)',
          () => { this.close(); window.open(new URL('../stages/', location.href).href, '_blank', 'noopener'); },
          { tint: '#ffe1e6', corner: ICONS.out }),
      ]),
    ]);

    // --- Look -------------------------------------------------------------------------------
    this.vrBtn = this._tile('vr', 'VR', ICONS.vr,
      'Split the screen for a VR headset, or use a connected headset if there is one',
      () => { this.close(); onVRClick?.(); });
    // Three sizes rather than a slider: a slider invites a student to sit at 2.7ft, which is nothing
    // in particular. Ant, person and giant are three places worth standing.
    this.sizeTiles = [['ant', 'Ant', 0.3, 'See the world from four inches off the ground'],
      ['me', 'Me', null, 'Back to normal, five feet tall'],
      ['giant', 'Giant', 22, 'Tower over the whole world']].map(([id, label, feet, title]) => {
      const tile = this._tile(id, label, ICONS[id], title, () => { onEyeHeightClick?.(feet); this.paintSize(); });
      tile.feet = feet;
      return tile;
    });
    this._tray('look', [
      this._section('Fun ways to look', [
        this._tile('photo', 'Photo', ICONS.photo, 'Frame a picture, then save it or hang it up in the world',
          () => { this.close(); onPhotoClick?.(); }),
        this._tile('fly', 'Fly', ICONS.fly, 'Lift off the ground. Look up and go forward to climb',
          () => { this.close(); onFlyClick?.(); }),
        this.vrBtn,
      ]),
      this._section('My size', this.sizeTiles, 'mb-seg'),
      this._section('Time of day', [this._sunSlider(), this._tile('sun-reset', 'Put it back', ICONS.reset,
        'Put the world back to its own time of day', () => { this.resetSunSlider(); onSunPhaseChange?.(null); })]),
    ]);

    // --- More -------------------------------------------------------------------------------
    const helpRow = this._row('help', 'Help', 'How to move and build', HAZEL, '#fff', () => this.showHelp());
    helpRow.classList.add('mb-phone-only'); // on a phone the bar has no room for it
    this._tray('more', [
      helpRow,
      this._row('open', 'Open a saved world', 'From a file on this computer', ICONS.open, '#fff0d6',
        () => { this.close(); onLoadWorldClick?.(); },
        'Open a world file. It replaces everything in this world (this used to be Load World File)'),
      this._row('settings', 'Settings', 'Movement and comfort', ICONS.settings, '#eef4fb',
        () => { this.close(); onSettingsClick?.(); }, 'Turn movement, head bob and camera fly-arounds down or off'),
      this._row('hide', 'Hide the buttons', 'See the whole world', ICONS.hide, '#eef4fb', () => this.setHidden(true)),
      this._el('<hr>'),
      this._row('clear', 'Clear this world', 'Take everything away', ICONS.clear, '#ffe1e6',
        () => { this.close(); onClearClick?.(); }, 'Take everything out of this world. It asks first (this used to be Clear World)'),
    ]);

    this.showBtn = this._el(`<button type="button" class="mb-btn" id="menu-show" aria-label="Show the buttons">${ICONS.more}<b>Buttons</b></button>`);
    this.showBtn.addEventListener('click', () => this.setHidden(false));

    this.root.append(this.bar, ...Object.values(this.trays), this.showBtn);
    document.body.appendChild(this.root);

    // Escape closes the open tray and nothing else: capture phase, or the same press would also come
    // down from flying or leave the VR view.
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !this.openTray) return;
      e.stopImmediatePropagation();
      const from = this.buttons[this.openTray];
      this.close();
      from.focus();
    }, true);
    window.addEventListener('resize', () => this.openTray && this._place(this.openTray));
    document.addEventListener('pointerdown', (e) => {
      if (this.openTray && e.target.id === 'scene') this.close();
    }, true);

    this.toastHost = document.createElement('div');
    this.toastHost.id = 'toast-host';
    document.body.appendChild(this.toastHost);
  }

  // --- building the parts -------------------------------------------------------------------

  _el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  // Every button carries data-menu, which is what the check tools and the book's capture script
  // look for. Labels are for students and may change; these should not.
  _barButton(id, label, icon, title, onClick) {
    const btn = this._el(`<button type="button" class="mb-btn mb-${id}" data-menu="${id}">${icon}<b>${label}</b></button>`);
    btn.title = title;
    btn.addEventListener('click', () => {
      if (!onClick) return this.toggle(id);
      this.close();
      return onClick();
    });
    this.buttons[id] = btn;
    return btn;
  }

  _tile(id, label, icon, title, onClick, { tint, corner } = {}) {
    const btn = this._el(`<button type="button" class="mb-tile" data-menu="${id}">${icon}<b>${label}</b></button>`);
    btn.title = title;
    if (tint) btn.style.setProperty('--tint', tint);
    if (corner) {
      const mark = this._el(corner);
      mark.classList.add('mb-corner');
      btn.append(mark);
    }
    btn.addEventListener('click', () => onClick());
    return btn;
  }

  _row(id, label, sub, icon, tint, onClick, title) {
    const btn = this._el(`<button type="button" class="mb-row" data-menu="${id}" style="--tint:${tint}">${icon}<span><b>${label}</b><span>${sub}</span></span></button>`);
    if (title) btn.title = title;
    btn.addEventListener('click', () => onClick());
    return btn;
  }

  _section(heading, children, extra = '') {
    const el = this._el(`<div class="mb-sec ${extra}" role="group" aria-label="${heading}"><h3>${heading}</h3><div class="mb-tiles"></div></div>`);
    el.lastElementChild.append(...children);
    return el;
  }

  _tray(id, children) {
    const tray = this._el(`<div class="mb-tray" id="menu-${id}" hidden></div>`);
    tray.append(...children);
    this.trays[id] = tray;
    this.buttons[id].setAttribute('aria-expanded', 'false');
    this.buttons[id].setAttribute('aria-controls', tray.id);
  }

  // TIME OF DAY is a real range input under a painted sky, not a sun that has to be dragged: a
  // slider works from the keyboard and by touch, and it does not have to win the pointer from
  // PlayerController's look-drag.
  _sunSlider() {
    const wrap = this._el(`<div class="mb-sun">${ICONS.sun}<span>Morning</span><span>Night</span>
      <input type="range" min="0" max="1" step="0.01" value="0.5" aria-label="Time of day" title="Drag to move the sun across the sky and watch the shadows swing"></div>`);
    wrap.firstElementChild.classList.add('mb-orb');
    this.sunOrb = wrap.firstElementChild;
    this.sunSlider = wrap.querySelector('input');
    this.sunSlider.addEventListener('input', () => {
      this._paintSun();
      this.onSunPhaseChange?.(Number(this.sunSlider.value));
    });
    // Let go of it once it has been dragged, or the arrow keys would go on moving the sun instead of
    // the student. Tabbing to it still works.
    for (const type of ['pointerup', 'pointercancel']) this.sunSlider.addEventListener(type, () => this.sunSlider.blur());
    this._paintSun();
    return wrap;
  }

  _paintSun() {
    const phase = Number(this.sunSlider.value);
    this.sunOrb.style.left = `${10 + phase * 80}%`;
    this.sunOrb.style.top = `${62 - Math.sin(Math.PI * phase) * 33}%`;
  }

  // --- opening and closing ------------------------------------------------------------------

  toggle(id) {
    this.open(this.openTray === id ? null : id);
  }

  open(id) {
    this.openTray = id;
    for (const [name, tray] of Object.entries(this.trays)) {
      const on = name === id;
      tray.hidden = !on;
      this.buttons[name].classList.toggle('is-on', on);
      this.buttons[name].setAttribute('aria-expanded', String(on));
    }
    if (id === 'look') this.paintSize();
    if (id) this._place(id);
  }

  close() {
    if (this.openTray) this.open(null);
  }

  // Under its own button, inside the window, with the little point under the button's middle. A tray
  // that has wrapped onto two rows is closed up round what is in it. On a phone the stylesheet lays
  // it edge to edge and only the point is placed here.
  _place(id) {
    const tray = this.trays[id];
    const at = this.buttons[id].getBoundingClientRect();
    const middle = at.left + at.width / 2;
    const phone = window.innerWidth <= 560;
    tray.style.width = '';
    tray.style.left = '';
    if (!phone) {
      if (id !== 'more') {
        const right = Math.max(...[...tray.children].map((s) => s.getBoundingClientRect().right));
        const pad = parseFloat(getComputedStyle(tray).paddingRight) + 3;
        tray.style.width = `${Math.ceil(right - tray.getBoundingClientRect().left + pad)}px`;
      }
      const width = tray.offsetWidth;
      tray.style.left = `${Math.max(14, Math.min(window.innerWidth - width - 14, middle - Math.min(width / 2, 120)))}px`;
    }
    tray.style.setProperty('--point', `${middle - tray.getBoundingClientRect().left - 15}px`);
  }

  setHidden(hidden) {
    this.close();
    this.root.classList.toggle('is-away', hidden);
    (hidden ? this.showBtn : this.buttons.more).focus({ preventScroll: true });
  }

  // --- keeping up with the app --------------------------------------------------------------

  setUnsaved(unsaved) {
    this.unsavedDot.hidden = !unsaved;
    this.buttons.save.setAttribute('aria-label', unsaved ? 'Save. You have changes that are not saved' : 'Save');
  }

  paintSize() {
    const feet = this.getEyeHeight?.() ?? 5;
    const now = feet < 1 ? 'ant' : feet > 10 ? 'giant' : 'me';
    for (const tile of this.sizeTiles) {
      const on = tile.dataset.menu === now;
      tile.classList.toggle('is-on', on);
      tile.setAttribute('aria-pressed', String(on));
    }
  }

  // A new world starts at its own hour, so the slider has to stop claiming otherwise.
  resetSunSlider() {
    this.sunSlider.value = '0.5';
    this._paintSun();
  }

  setImportEnabled(enabled) {
    this.importBtn.disabled = !enabled;
  }

  // The VR button doubles as the way back out, so its label has to track the state -- including
  // when the headset itself ends the session, which never touches this menu.
  setVRActive(active) {
    this.vrBtn.querySelector('b').textContent = active ? 'Leave VR' : 'VR';
    this.vrBtn.classList.toggle('is-on', active);
  }

  // --- the two cards ------------------------------------------------------------------------

  // `answer(value)` closes the card. Escape and a press outside answer null. Capture phase and
  // stopImmediatePropagation, so that Escape is this card's alone (UrlPrompt.js's rule).
  _card(label, html, wire) {
    return new Promise((resolve) => {
      const veil = this._el(`<div class="mb mb-veil"><div class="mb-card" role="dialog" aria-modal="true" aria-label="${label}">${html}</div></div>`);
      const before = document.activeElement;
      const answer = (value) => {
        window.removeEventListener('keydown', onKey, true);
        veil.remove();
        before?.focus?.({ preventScroll: true });
        resolve(value);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          answer(null);
        } else if (e.key === 'Tab') {
          // Keep Tab inside the card, since what is behind it cannot be pressed.
          const stops = [...veil.querySelectorAll('button:not([hidden])')];
          const next = stops[(stops.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + stops.length) % stops.length];
          e.preventDefault();
          next.focus();
        } else if (e.code?.startsWith('Arrow')) {
          e.stopImmediatePropagation(); // no walking about behind it
        }
      };
      window.addEventListener('keydown', onKey, true);
      veil.addEventListener('click', (e) => e.target === veil && answer(null));
      document.body.append(veil);
      wire(veil, answer);
      veil.querySelector('button').focus({ preventScroll: true });
    });
  }

  showHelp() {
    this.close();
    const touch = isTouchFirst();
    return this._card('How to get around', `<h2>How to get around</h2>
      <div class="mb-how">
        <div style="--tint:#dff5e8">${walkPicture(touch)}<b>Walk</b><span>${touch ? 'Press the round arrows. Slide your thumb to turn.' : 'Press the arrow keys to walk and turn.'}</span></div>
        <div style="--tint:#ece4ff"><svg viewBox="0 0 120 92" aria-hidden="true"><g fill="none" stroke="#1e2a3a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 22h92M24 12L13 22l11 10M96 12l11 10-11 10"/></g><g transform="translate(36 32) scale(1.15)">${iconInner(ICONS.hand)}</g></svg><b>Look</b><span>Drag anywhere on the world.</span></div>
        <div style="--tint:#ffeccb"><svg viewBox="0 0 120 92" aria-hidden="true"><g transform="translate(14 2) scale(1.3)">${iconInner(ICONS.cube)}</g><g transform="translate(56 34) scale(1.1)">${iconInner(ICONS.hand)}</g></svg><b>Code it</b><span>${touch ? 'Tap' : 'Click'} anything, then pick Program.</span></div>
      </div>
      <div class="mb-go mb-go-middle"><button type="button" class="mb-big" style="--tint:var(--mb-green)">Let’s go!</button></div>`,
    (veil, answer) => {
      veil.querySelector('.mb-big').addEventListener('click', () => answer(true));
    });
  }

  // CLEARING ASKS FIRST, per Rich (2026-12-26). There is no undo in this app, and until now one press
  // took everything away. Resolves true only for "Clear it".
  //
  // `save` is the app's own Save, which resolves true once the file is on its way. The question then
  // stays up: a browser can still block or lose a download, so clearing is always its own press.
  askClear({ save }) {
    return this._askFirst({
      title: 'Clear this world?', text: 'Everything in it will go away, and you can’t get it back.',
      keep: 'Keep my world', go: `${ICONS.clear}Clear it`, tint: 'var(--mb-pink)', save,
    });
  }

  // Walking through a portal builds another world where this one was (src/portals/Portals.js). Asked only when
  // there is something of the student's own to lose. Resolves true to go.
  askLeave({ to, save }) {
    const name = String(to || 'another world').replace(/[&<>"]/g, '').replace(/^The /, 'the ');
    return this._askFirst({
      title: `Go to ${name}?`, text: 'You changed this world. Save it first, or your changes will go away.',
      keep: 'Stay here', go: `${ICONS.worlds}Go now`, tint: 'var(--mb-blue)', save,
    });
  }

  _askFirst({ title, text, keep, go, tint, save }) {
    this.close();
    return this._card(title, `<h2>${title}</h2>
      <p>${text}</p>
      <div class="mb-go">
        <button type="button" class="mb-big" data-answer="keep" style="--tint:var(--mb-green)">${keep}</button>
        <button type="button" class="mb-big" data-answer="save" style="--tint:var(--mb-yellow)">${ICONS.save}Save first</button>
        <button type="button" class="mb-big" data-answer="go" style="--tint:${tint}">${go}</button>
      </div>`,
    (veil, answer) => {
      const button = (name) => veil.querySelector(`[data-answer=${name}]`);
      button('keep').addEventListener('click', () => answer(false));
      button('go').addEventListener('click', () => answer(true));
      button('save').addEventListener('click', async () => {
        button('save').disabled = true;
        const saved = await save();
        button('save').disabled = false;
        if (!saved) return;
        veil.querySelector('p').textContent = 'Your world is saved. Look for the file in your downloads.';
        button('save').hidden = true;
        button('keep').focus();
      });
    }).then((value) => value === true);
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
