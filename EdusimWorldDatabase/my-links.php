<?php
declare(strict_types=1);

/*
 * MY SHARED LINKS: every world and stage this browser has shared with Share My World or Share My
 * Stage, with Open, Copy link and Stop sharing. A portfolio with no account.
 *
 * The list is the browser's own (localStorage `edusim.shares`, written by src/share/ShareDialog.js
 * in /app/, /hifi/ and /stages/). This page is on the same origin, so it reads the same list. The
 * server is asked only for each link's state, with the key that proves the link is this browser's
 * (shared.php, action `mine`), and it keeps nothing about the asking. So the page itself is static:
 * the server renders no student content into it.
 */

require_once __DIR__ . '/lib/layout.php';

header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-cache');

ewd_header([
    'title' => 'My shared links',
    'description' => 'The worlds and stages you have shared from this browser.',
]);
ewd_hero(
    'Your portfolio',
    'My shared links',
    'Every world and stage you have shared from <strong>this browser</strong>, in one place. Open one, copy its link again, or stop sharing it.'
);
?>
<style>
  .ml-wrap { padding: 34px 0 60px; }
  .ml-note { background: #fff4d6; border: 2px solid var(--orange); border-radius: var(--radius-sm); padding: 12px 16px; margin: 0 0 24px; line-height: 1.5; }
  .ml-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 22px; }
  .ml-card { background: #fff; border: 3px solid var(--ink); border-radius: var(--radius-md); overflow: hidden; display: flex; flex-direction: column; box-shadow: 6px 6px 0 var(--accent, var(--green)); }
  .ml-card.is-stage { --accent: var(--blue); }
  .ml-card.is-hifi { --accent: var(--purple); }
  .ml-card.is-gone { --accent: #c9ced8; opacity: 0.8; }
  .ml-pic { display: block; width: 100%; aspect-ratio: 1200 / 630; object-fit: cover; background: linear-gradient(135deg, #4da3ec, #8a5cf5); border-bottom: 3px solid var(--ink); }
  .ml-card.is-gone .ml-pic { background: #e6e9ef; }
  .ml-body { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
  .ml-kind { align-self: flex-start; font: 700 0.78rem Fredoka, sans-serif; letter-spacing: 0.05em; text-transform: uppercase; padding: 2px 10px; border-radius: 999px; border: 2px solid var(--ink); background: color-mix(in srgb, var(--accent, var(--green)) 22%, #fff); }
  .ml-title { font: 700 1.2rem/1.2 Fredoka, sans-serif; margin: 2px 0 0; overflow-wrap: anywhere; }
  .ml-meta { color: var(--ink-soft); font-size: 0.92rem; margin: 0; }
  .ml-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 8px; }
  .ml-actions button, .ml-actions a { padding: 7px 13px; border-radius: 999px; border: 2px solid var(--ink); background: #fff; color: var(--ink); font: 700 0.92rem Fredoka, sans-serif; text-decoration: none; cursor: pointer; }
  .ml-actions .ml-open { background: var(--orange); }
  .ml-actions .ml-stop { color: #a3324a; border-color: #a3324a; }
  .ml-actions .ml-stop.is-sure { background: #a3324a; color: #fff; }
  .ml-msg { min-height: 1.2em; font-weight: 800; font-size: 0.9rem; color: #2f8a46; margin: 0; }
  .ml-msg.is-err { color: #a3324a; }
  .ml-empty { text-align: center; padding: 30px 10px; }
  .ml-empty h2 { font: 700 1.6rem Fredoka, sans-serif; margin: 0 0 8px; }
  .ml-empty .hero-cta-row { justify-content: center; margin-top: 16px; display: flex; flex-wrap: wrap; gap: 12px; }
  .ml-fine { color: var(--ink-soft); font-size: 0.92rem; margin-top: 30px; line-height: 1.5; }
</style>

<main class="ml-wrap">
  <div class="wrap">
    <p class="ml-note">🛡️ This list is kept <strong>on this computer only</strong>, in this browser. On another computer, or after the browser's data is cleared,
      it will be empty. The links themselves keep working.</p>
    <p class="ml-msg" id="ml-status" aria-live="polite"></p>
    <div class="ml-grid" id="ml-grid"></div>
    <div class="ml-empty" id="ml-empty" hidden>
      <h2>Nothing shared yet</h2>
      <p>When you press <strong>Share My World</strong> in Edusim or <strong>Share My Stage</strong> in Edusim Stages, the link will show up here.</p>
      <div class="hero-cta-row">
        <a class="btn btn-primary" href="../app/">Open Edusim</a>
        <a class="btn btn-green" href="../stages/">Open Edusim Stages</a>
      </div>
    </div>
    <p class="ml-fine">Anyone with one of these links can open it. Changes you make after sharing are not in the link: share again to make a new one.
      Stopping a link deletes the shared copy from Edusim for good; your own work on your computer is not touched.</p>
  </div>
</main>

<script>
(function () {
  var STORE = 'edusim.shares';
  var ID = /^[A-Za-z0-9]{12}$/;
  var EDITIONS = {
    app: { label: 'Edusim world', cls: '', noun: 'world' },
    hifi: { label: 'HiFi world', cls: 'is-hifi', noun: 'world' },
    stages: { label: 'Stage', cls: 'is-stage', noun: 'stage' }
  };
  var grid = document.getElementById('ml-grid');
  var empty = document.getElementById('ml-empty');
  var status = document.getElementById('ml-status');
  var storageOk = true;

  function read() {
    try {
      var list = JSON.parse(localStorage.getItem(STORE) || '[]');
      return Array.isArray(list) ? list.filter(function (s) { return s && ID.test(s.id); }) : [];
    } catch (e) {
      storageOk = false;
      return [];
    }
  }
  function write(list) {
    try { localStorage.setItem(STORE, JSON.stringify(list.slice(0, 50))); } catch (e) { /* blocked */ }
  }
  function forget(id) { write(read().filter(function (s) { return s.id !== id; })); }
  function pageUrl(id) { return new URL('shared.php?id=' + id, location.href).href; }
  function post(body) {
    return fetch('shared.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit' })
      .then(function (r) { return r.json(); });
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function when(ms) {
    try { return new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; }
  }
  function copy(text, msg) {
    var ok = function () { msg.className = 'ml-msg'; msg.textContent = 'Link copied!'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { window.prompt('Copy this link:', text); });
    else window.prompt('Copy this link:', text);
  }

  function card(s, info) {
    var ed = EDITIONS[s.edition] || EDITIONS.app;
    var state = info ? info.state : 'unknown';
    var gone = state === 'gone' || state === 'key';
    var c = el('article', 'ml-card ' + ed.cls + (gone ? ' is-gone' : ''));
    if (!gone && info && info.picture) {
      var img = el('img', 'ml-pic');
      img.alt = '';
      img.loading = 'lazy';
      img.src = 'shared.php?id=' + s.id + '&pic=1';
      c.appendChild(img);
    } else {
      c.appendChild(el('div', 'ml-pic'));
    }
    var b = el('div', 'ml-body');
    b.appendChild(el('span', 'ml-kind', ed.label));
    var title = (info && info.title) || s.title || ('A ' + ed.noun + ' shared ' + when(s.at));
    b.appendChild(el('h2', 'ml-title', title));
    var meta = s.at ? 'Shared ' + when(s.at) : '';
    if (state === 'live') meta += (meta ? ' · ' : '') + (info.opens === 0 ? 'Not opened yet' : info.opens === 1 ? 'Opened once' : 'Opened ' + info.opens + ' times');
    if (state === 'gone') meta = 'This link has stopped working. It was stopped, or a teacher took it down.';
    if (state === 'key') meta = 'This browser cannot manage this link any more.';
    b.appendChild(el('p', 'ml-meta', meta));
    var msg = el('p', 'ml-msg');
    msg.setAttribute('aria-live', 'polite');
    var row = el('div', 'ml-actions');
    if (!gone) {
      var open = el('a', 'ml-open', '▶ Open');
      open.href = pageUrl(s.id);
      open.target = '_blank';
      open.rel = 'noopener';
      row.appendChild(open);
      var cp = el('button', '', '📋 Copy link');
      cp.type = 'button';
      cp.addEventListener('click', function () { copy(pageUrl(s.id), msg); });
      row.appendChild(cp);
      var stop = el('button', 'ml-stop', 'Stop sharing');
      stop.type = 'button';
      var timer = null;
      stop.addEventListener('click', function () {
        // Two presses, because stopping cannot be undone and the button sits beside Copy.
        if (!stop.classList.contains('is-sure')) {
          stop.classList.add('is-sure');
          stop.textContent = 'Press again to stop';
          msg.className = 'ml-msg is-err';
          msg.textContent = 'The link will stop working for everyone.';
          timer = setTimeout(function () { stop.classList.remove('is-sure'); stop.textContent = 'Stop sharing'; msg.textContent = ''; }, 5000);
          return;
        }
        clearTimeout(timer);
        stop.disabled = true;
        post({ action: 'unshare', id: s.id, key: s.key }).then(function (out) {
          if (!out || !out.ok) throw new Error();
          forget(s.id);
          c.remove();
          status.className = 'ml-msg';
          status.textContent = 'Stopped. “' + title + '” no longer works.';
          if (!grid.children.length) empty.hidden = false;
        }).catch(function () {
          stop.disabled = false;
          msg.className = 'ml-msg is-err';
          msg.textContent = 'That did not work. Check the internet connection and try again.';
        });
      });
      row.appendChild(stop);
    } else {
      var rm = el('button', '', 'Remove from my list');
      rm.type = 'button';
      rm.addEventListener('click', function () { forget(s.id); c.remove(); if (!grid.children.length) empty.hidden = false; });
      row.appendChild(rm);
    }
    b.appendChild(row);
    b.appendChild(msg);
    c.appendChild(b);
    return c;
  }

  function render(list, infos) {
    grid.innerHTML = '';
    list.forEach(function (s) { grid.appendChild(card(s, infos ? infos[s.id] : null)); });
    empty.hidden = list.length > 0;
  }

  var list = read();
  if (!storageOk) {
    status.className = 'ml-msg is-err';
    status.textContent = 'This browser is blocking saved site data, so it cannot keep a list of your links.';
    return;
  }
  render(list, null);
  if (!list.length) return;
  status.textContent = 'Checking your links…';
  post({ action: 'mine', items: list.map(function (s) { return { id: s.id, key: s.key }; }) }).then(function (out) {
    if (!out || !out.ok) throw new Error();
    var infos = {};
    out.items.forEach(function (i) { infos[i.id] = i; });
    render(list, infos);
    status.textContent = '';
  }).catch(function () {
    status.className = 'ml-msg is-err';
    status.textContent = 'Could not check your links just now, so the list may include some that have stopped.';
  });
})();
</script>
<?php
ewd_footer();
