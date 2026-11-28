// SHARE MY WORLD and SHARE MY STAGE (per Rich, 2026-11-28): the one dialog the 3D app, HiFi and
// Edusim Stages all use. It uploads the file the app would save to /worlds/shared.php, which keeps
// it under an unguessable 12-character id, and gives back a link ANYONE can open. The link is not
// listed anywhere (lib/shared.php says what the server keeps, and docs/privacy.html says it to
// schools). Nothing leaves the computer until the student presses "Create my link".
//
// The three ways to share are Rich's: copy the link, Facebook (a plain link to its share page, so
// no Facebook script ever loads), and Instagram, which has no way to post a link from a web page:
// on a phone or tablet the system share sheet offers it, anywhere else the link is copied to paste
// into a story or a bio. Facebook and Instagram are for people 13 and older and most students are
// younger, so the dialog says to ask a grown-up first (Rich's choice).
//
// The student's browser keeps each link's unshare key (localStorage `edusim.shares`), so "Stop
// sharing" works with no account. The dialog is DOM with its own styles, injected once, so it looks
// the same inside every app that imports it.

const STORE = 'edusim.shares';
const ID_PATTERN = /^[A-Za-z0-9]{12}$/;
export const SHARED_PARAM = 'shared';

// The endpoint, ROOT-relative: /app/, /hifi/ and /stages/ are siblings of /worlds/ on one origin,
// so it is same-origin from all three (the WORLD_LINK_BASE rule).
export const SHARE_ENDPOINT = '/worlds/shared.php';

// MY SHARED LINKS: every link this browser made, from all three apps, on one gallery page. Same
// origin, so it reads the same localStorage list. It opens in a new tab, so the world stays open.
export const MY_LINKS_URL = '/worlds/my-links.php';
const MY_LINKS_A = `<a class="sh-all" href="${MY_LINKS_URL}" target="_blank" rel="noopener">See all my shared links</a>`;

function readShares() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE) || '[]');
    return Array.isArray(list) ? list.filter((s) => s && ID_PATTERN.test(s.id)) : [];
  } catch {
    return [];
  }
}

function writeShares(list) {
  try { localStorage.setItem(STORE, JSON.stringify(list.slice(0, 50))); } catch { /* storage blocked: unsharing then needs a teacher */ }
}

export function pageUrlFor(id) {
  return new URL(`${SHARE_ENDPOINT}?id=${id}`, location.origin).href;
}

// The id this page was opened with (?shared=<id>), or null. It is stripped from the address first,
// for the reason WorldLink.js gives: opening replaces what is open, and a refresh must not do it again.
export function takeSharedId() {
  let params;
  try { params = new URLSearchParams(location.search); } catch { return null; }
  const raw = params.get(SHARED_PARAM);
  if (!raw || !ID_PATTERN.test(raw)) return null;
  params.delete(SHARED_PARAM);
  const q = params.toString();
  try { history.replaceState(null, '', location.pathname + (q ? `?${q}` : '') + location.hash); } catch { /* survivable */ }
  return raw;
}

// The shared file's text. An id, never an address, so a link can only open something shared here.
export async function fetchShared(id) {
  if (!ID_PATTERN.test(id)) throw new Error('That is not a share link.');
  let res;
  try {
    res = await fetch(`${SHARE_ENDPOINT}?id=${id}&raw=1`, { credentials: 'omit' });
  } catch {
    throw new Error('Could not reach Edusim to open that link.');
  }
  if (res.status === 404) throw new Error('That link has stopped working. Its maker may have stopped sharing it.');
  if (!res.ok) throw new Error('Edusim could not send that shared work.');
  return res.text();
}

// A picture for the link's preview: whatever canvas the app hands in, fitted into 1200 x 630 (the
// size Facebook shows) over a soft background, as a JPEG small enough for the server's limit.
export function pictureFrom(source, { label = '', fit = 'cover' } = {}) {
  try {
    const W = 1200;
    const H = 630;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#4da3ec');
    bg.addColorStop(1, '#8a5cf5');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const sw = source.width;
    const sh = source.height;
    if (sw && sh) {
      const k = fit === 'cover' ? Math.max(W / sw, H / sh) : Math.min((W - 80) / sw, (H - 80) / sh);
      const dw = sw * k;
      const dh = sh * k;
      g.drawImage(source, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
    if (label) {
      g.font = '700 34px "Fredoka", "Nunito", system-ui, sans-serif';
      const tw = g.measureText(label).width;
      g.fillStyle = 'rgba(30,42,58,0.82)';
      g.beginPath();
      g.roundRect(24, H - 76, tw + 40, 52, 26);
      g.fill();
      g.fillStyle = '#ffffff';
      g.textBaseline = 'middle';
      g.fillText(label, 44, H - 49);
    }
    let q = 0.85;
    let url = c.toDataURL('image/jpeg', q);
    while (url.length > 1.1e6 && q > 0.4) { q -= 0.15; url = c.toDataURL('image/jpeg', q); }
    return url;
  } catch {
    return null;
  }
}

const CSS = `
.sh-back { position: fixed; inset: 0; z-index: 48; display: grid; place-items: center; padding: 16px; background: rgba(16, 40, 63, 0.55); font-family: "Nunito", system-ui, sans-serif; }
.sh-box { width: min(560px, 100%); max-height: calc(100vh - 32px); overflow: auto; background: #fffdf7; color: #1e2a3a; border: 3px solid #1e2a3a; border-radius: 22px; box-shadow: 8px 8px 0 #f2a541; }
.sh-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 14px 18px; background: linear-gradient(90deg, #4c97ff, #8a5cf5); color: #fff; }
.sh-head h2 { margin: 0; font: 700 1.35rem "Fredoka", system-ui, sans-serif; }
.sh-x { border: 0; background: rgba(255,255,255,0.25); color: #fff; width: 34px; height: 34px; border-radius: 50%; font-size: 1.3rem; cursor: pointer; }
.sh-body { padding: 16px 18px 18px; }
.sh-body p { margin: 0 0 10px; line-height: 1.45; }
.sh-label { display: block; font-weight: 800; margin: 6px 0 4px; }
.sh-input { width: 100%; padding: 10px 12px; border: 2px solid #1e2a3a; border-radius: 12px; font: inherit; font-size: 1rem; background: #fff; color: #1e2a3a; }
.sh-safe { background: #fff4d6; border: 2px solid #f2a541; border-radius: 12px; padding: 8px 12px; font-size: 0.92rem; }
.sh-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.sh-btn { padding: 10px 16px; border-radius: 999px; border: 2.5px solid #1e2a3a; background: #fff; color: #1e2a3a; font: 700 1rem "Fredoka", system-ui, sans-serif; cursor: pointer; box-shadow: 0 3px 0 #1e2a3a; }
.sh-btn:hover { transform: translateY(-1px); }
.sh-btn:disabled { opacity: 0.6; cursor: wait; transform: none; }
.sh-main { background: #f2a541; }
.sh-fb { background: #1877f2; color: #fff; }
.sh-ig { background: linear-gradient(45deg, #f9a03f, #e1306c 55%, #833ab4); color: #fff; }
.sh-pic { display: block; width: 100%; border-radius: 12px; border: 2px solid #1e2a3a; margin: 4px 0 10px; }
.sh-msg { min-height: 1.3em; font-weight: 800; color: #2f8a46; margin-top: 8px; }
.sh-msg.is-err { color: #a3324a; }
.sh-note { font-size: 0.9rem; color: #445067; margin-top: 12px; }
.sh-link { background: none; border: 0; padding: 0; color: #a3324a; font: inherit; text-decoration: underline; cursor: pointer; }
.sh-mine { margin-top: 14px; border-top: 2px dashed #d9dfe8; padding-top: 10px; font-size: 0.92rem; }
.sh-mine li { display: flex; gap: 8px; align-items: center; justify-content: space-between; padding: 4px 0; }
.sh-mine ul { list-style: none; margin: 6px 0 0; padding: 0; }
.sh-all { color: #4c4fd6; font-weight: 800; }
.sh-mine-head { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
`;

function injectCss() {
  if (document.getElementById('sh-css')) return;
  const s = document.createElement('style');
  s.id = 'sh-css';
  s.textContent = CSS;
  document.head.appendChild(s);
}

const ERRORS = {
  size: 'This is too big to share by link. Try Save to your computer and send the file instead.',
  too_many: 'Lots of links have been made from this school today. Try again later.',
  payload: 'Edusim could not read this to share it.',
};

async function post(body) {
  let res;
  try {
    res = await fetch(SHARE_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit' });
  } catch {
    throw new Error('Could not reach Edusim. Check the internet connection and try again.');
  }
  let out = null;
  try { out = await res.json(); } catch { /* not JSON: a proxy page or no server */ }
  if (!out) throw new Error('Edusim could not make a link right now. Try again later.');
  if (!out.ok) throw new Error(ERRORS[out.error] || 'Edusim could not make a link right now. Try again later.');
  return out;
}

/**
 * what: 'world' | 'stage'; edition: 'app' | 'hifi' | 'stages'.
 * getData(): the file text the app would save. getPicture(): a JPEG data URL or null.
 */
export function openShareDialog({ what, edition, defaultTitle = '', getData, getPicture }) {
  injectCss();
  const noun = what === 'stage' ? 'stage' : 'world';
  const Noun = what === 'stage' ? 'Stage' : 'World';
  const back = document.createElement('div');
  back.className = 'sh-back';
  back.innerHTML = `<div class="sh-box" role="dialog" aria-modal="true" aria-label="Share My ${Noun}">
    <div class="sh-head"><h2>🔗 Share My ${Noun}</h2><button type="button" class="sh-x" aria-label="Close">×</button></div>
    <div class="sh-body"></div></div>`;
  document.body.appendChild(back);
  const body = back.querySelector('.sh-body');
  const prevFocus = document.activeElement;
  const close = () => { back.remove(); window.removeEventListener('keydown', onKey, true); prevFocus?.focus?.(); };
  // Only Escape is taken here. Typing in the name box is safe already: the 3D app's walking keys
  // and Stages' keys both ignore keys typed into a text field.
  const onKey = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
  };
  window.addEventListener('keydown', onKey, true);
  back.querySelector('.sh-x').addEventListener('click', close);
  back.addEventListener('pointerdown', (e) => { if (e.target === back) close(); });

  const mine = () => readShares().filter((s) => s.edition === edition);

  function copyText(text, msg, done) {
    const ok = () => { msg.classList.remove('is-err'); msg.textContent = done; };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(ok, () => window.prompt('Copy this link:', text));
    else window.prompt('Copy this link:', text);
  }

  async function unshare(s, msg) {
    try {
      await post({ action: 'unshare', id: s.id, key: s.key });
      writeShares(readShares().filter((x) => x.id !== s.id));
      return true;
    } catch (e) {
      if (msg) { msg.classList.add('is-err'); msg.textContent = e.message; }
      return false;
    }
  }

  function renderMine(container) {
    const list = mine();
    if (!list.length) {
      // Shared from another app (a stage, seen from the 3D app): no list here, but the page has it.
      if (readShares().length) container.insertAdjacentHTML('beforeend', `<p class="sh-note">${MY_LINKS_A}</p>`);
      return;
    }
    const box = document.createElement('div');
    box.className = 'sh-mine';
    box.innerHTML = `<div class="sh-mine-head"><strong>Your shared ${noun}s</strong>${MY_LINKS_A}</div><ul></ul>`;
    const ul = box.querySelector('ul');
    for (const s of list) {
      const li = document.createElement('li');
      li.innerHTML = `<span></span><span><button type="button" class="sh-link" data-copy>Copy</button> · <button type="button" class="sh-link" data-stop>Stop sharing</button></span>`;
      li.firstChild.textContent = s.title || `A ${noun} shared ${new Date(s.at).toLocaleDateString()}`;
      li.querySelector('[data-copy]').addEventListener('click', () => copyText(pageUrlFor(s.id), container.querySelector('.sh-msg'), 'Link copied.'));
      li.querySelector('[data-stop]').addEventListener('click', async () => {
        if (await unshare(s, container.querySelector('.sh-msg'))) li.remove();
      });
      ul.appendChild(li);
    }
    container.appendChild(box);
  }

  function step1() {
    body.innerHTML = `
      <p>Make a link to your ${noun}. <b>Anyone with the link can open it</b>: your friends, your teacher, your family, anyone you send it to.</p>
      <label class="sh-label" for="sh-name">Give your ${noun} a name</label>
      <input id="sh-name" class="sh-input" maxlength="60" autocomplete="off" placeholder="${what === 'stage' ? 'My Volcano Game' : 'My Space Station'}" />
      <p class="sh-safe" style="margin-top:12px;">🛡️ Don't use your full name, and don't put your address, school or other personal information in your ${noun}.</p>
      <div class="sh-row"><button type="button" class="sh-btn sh-main" data-go>🔗 Create my link</button><button type="button" class="sh-btn" data-cancel>Cancel</button></div>
      <p class="sh-msg" aria-live="polite"></p>`;
    const name = body.querySelector('#sh-name');
    name.value = defaultTitle && !/^untitled/i.test(defaultTitle) ? defaultTitle.slice(0, 60) : '';
    const go = body.querySelector('[data-go]');
    const msg = body.querySelector('.sh-msg');
    body.querySelector('[data-cancel]').addEventListener('click', close);
    go.addEventListener('click', async () => {
      go.disabled = true;
      msg.classList.remove('is-err');
      msg.textContent = 'Making your link…';
      try {
        const [data, picture] = await Promise.all([getData(), Promise.resolve(getPicture?.()).catch(() => null)]);
        const title = name.value.trim().slice(0, 60);
        const out = await post({ action: 'share', edition, title, data, picture: picture || '' });
        const entry = { id: out.id, key: out.key, edition, what, title, at: Date.now() };
        writeShares([entry, ...readShares()]);
        step2(entry, picture);
      } catch (e) {
        msg.classList.add('is-err');
        msg.textContent = e.message;
        go.disabled = false;
      }
    });
    renderMine(body);
    name.focus();
  }

  function step2(entry, picture) {
    const url = pageUrlFor(entry.id);
    body.innerHTML = `
      ${picture ? `<img class="sh-pic" alt="" src="${picture}" />` : ''}
      <p><b>Your link is ready!</b> Anyone with it can open your ${noun}.</p>
      <input class="sh-input" readonly aria-label="Your link" />
      <div class="sh-row">
        <button type="button" class="sh-btn sh-main" data-copy>📋 Copy link</button>
        <button type="button" class="sh-btn sh-fb" data-fb>Share on Facebook</button>
        <button type="button" class="sh-btn sh-ig" data-ig>Share on Instagram</button>
      </div>
      <p class="sh-msg" aria-live="polite"></p>
      <p class="sh-safe">👋 Ask a parent or teacher before you post on social media. Facebook and Instagram are for people 13 and older.</p>
      <p class="sh-note">Changed your mind? <button type="button" class="sh-link" data-stop>Stop sharing this link</button>. Changes you make from now on are not in this link: share again to make a new one. ${MY_LINKS_A}.</p>`;
    const input = body.querySelector('input');
    input.value = url;
    input.addEventListener('focus', () => input.select());
    const msg = body.querySelector('.sh-msg');
    body.querySelector('[data-copy]').addEventListener('click', () => copyText(url, msg, 'Link copied! Paste it in a message, an email or your class page.'));
    body.querySelector('[data-fb]').addEventListener('click', () => {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer,width=640,height=560');
    });
    body.querySelector('[data-ig]').addEventListener('click', () => {
      if (navigator.share && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        navigator.share({ title: entry.title || `My Edusim ${noun}`, url }).catch(() => {});
      } else {
        copyText(url, msg, 'Link copied! Open Instagram and paste it into your story or bio.');
      }
    });
    body.querySelector('[data-stop]').addEventListener('click', async () => {
      if (await unshare(entry, msg)) { msg.classList.remove('is-err'); msg.textContent = 'Stopped. That link no longer works.'; input.value = ''; }
    });
    input.select();
  }

  step1();
}
