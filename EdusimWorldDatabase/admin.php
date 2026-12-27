<?php
declare(strict_types=1);

/*
 * Teacher tools: approve, hide and delete shared worlds.
 *
 * Three states, and the middle one is the point of the page:
 *
 *   pending   -- waiting to be checked (only when EWD_REQUIRE_APPROVAL is on)
 *   published -- in the gallery
 *   hidden    -- taken out of the gallery but NOT deleted
 *
 * Hiding exists because "this one is not appropriate" and "this one should not exist"
 * are different judgements, and a teacher making the first one at speed should not have
 * to make the second irreversibly. Delete is still there, and it removes both files.
 */

require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/layout.php';
require_once __DIR__ . '/lib/admin.php';
require_once __DIR__ . '/lib/shared.php';
require_once __DIR__ . '/lib/feedback.php';

$action = (string)($_POST['action'] ?? '');

// ---------------------------------------------------------------------------
// First-run setup: no password has been chosen yet.
// ---------------------------------------------------------------------------

if (!ewd_admin_configured()) {
    $generated = null;
    if ($action === 'setup' && ewd_csrf_ok()) {
        $password = (string)($_POST['password'] ?? '');
        if (strlen($password) < 8) {
            ewd_flash('error', 'Choose a password of at least 8 characters.');
        } else {
            $generated = password_hash($password, PASSWORD_DEFAULT);
        }
    }

    ewd_header(['title' => 'Set up teacher tools']);
    ?>
    <main class="section">
      <div class="wrap">
        <div class="panel login-panel" style="max-width:640px;">
          <h1 style="font-size:1.6rem;">Set up the teacher tools</h1>
          <p class="hint">
            No password has been set yet, so nobody can reach the moderation queue. Choose
            one below and this page will print the line to add to your configuration —
            the password itself is never written anywhere, only a scrambled copy of it.
          </p>

          <?php if ($generated !== null): ?>
            <div class="flash flash-success" style="margin:18px 0;">Password accepted. Two steps left:</div>
            <ol class="load-steps" style="font-size:1rem;">
              <li>
                Create the file
                <span class="inline-code">lib/config.local.php</span> with exactly this in it:
              </li>
            </ol>
            <div class="keybox" style="white-space:pre;font-size:0.86rem;">&lt;?php
define('EWD_ADMIN_PASSWORD_HASH', '<?= e($generated) ?>');</div>
            <ol class="load-steps" style="font-size:1rem;" start="2">
              <li>Reload this page and log in.</li>
            </ol>
            <p class="hint" style="margin-top:14px;">
              While you are in that file, it is worth overriding
              <span class="inline-code">EWD_IP_SALT</span> with a random string of your
              own, and setting <span class="inline-code">EWD_REQUIRE_APPROVAL</span> to
              <span class="inline-code">true</span> if worlds should be checked before
              they appear.
            </p>
          <?php else: ?>
            <form method="post" action="admin.php" style="margin-top:20px;">
              <?= ewd_csrf_field() ?>
              <input type="hidden" name="action" value="setup" />
              <div class="field">
                <label for="password">Choose a teacher password</label>
                <input type="password" id="password" name="password" required minlength="8"
                       autocomplete="new-password" />
                <p class="hint">At least 8 characters. Everyone with the tools shares this one.</p>
              </div>
              <div class="form-actions">
                <button class="btn btn-primary" type="submit">Make the hash</button>
                <a class="btn btn-ghost" href="index.php">Back to the gallery</a>
              </div>
            </form>
          <?php endif; ?>
        </div>
      </div>
    </main>
    <?php
    ewd_footer();
    exit;
}

// ---------------------------------------------------------------------------
// Login / logout
// ---------------------------------------------------------------------------

if ($action === 'login') {
    if (!ewd_csrf_ok()) {
        ewd_flash('error', 'That form expired. Try again.');
    } elseif (ewd_admin_login((string)($_POST['password'] ?? ''))) {
        ewd_flash('success', 'Signed in.');
        ewd_redirect('admin.php');
    } else {
        ewd_login_delay();
        ewd_flash('error', 'That password is not right.');
    }
    ewd_redirect('admin.php');
}

if ($action === 'logout' && ewd_csrf_ok()) {
    ewd_admin_logout();
    ewd_flash('success', 'Signed out.');
    ewd_redirect('index.php');
}

if (!ewd_is_admin()) {
    ewd_header(['title' => 'Teacher tools']);
    ?>
    <main class="section">
      <div class="wrap">
        <div class="panel login-panel">
          <h1 style="font-size:1.5rem;">Teacher tools</h1>
          <p class="hint">
            Approving, hiding and removing shared worlds. Students do not need this — they
            get a key of their own for the world they shared.
          </p>
          <form method="post" action="admin.php" style="margin-top:18px;">
            <?= ewd_csrf_field() ?>
            <input type="hidden" name="action" value="login" />
            <div class="field">
              <label for="password">Password</label>
              <input type="password" id="password" name="password" required autocomplete="current-password" />
            </div>
            <div class="form-actions">
              <button class="btn btn-primary" type="submit">Sign in</button>
              <a class="btn btn-ghost" href="index.php">Back to the gallery</a>
            </div>
          </form>
        </div>
      </div>
    </main>
    <?php
    ewd_footer();
    exit;
}

// ---------------------------------------------------------------------------
// Moderation actions -- every one is a POST with a CSRF token
// ---------------------------------------------------------------------------

if (in_array($action, ['approve', 'hide', 'publish', 'delete', 'spotlight', 'unspotlight'], true)) {
    if (!ewd_csrf_ok()) {
        ewd_flash('error', 'That request expired. Try again.');
        ewd_redirect('admin.php');
    }
    $targetId = (int)($_POST['id'] ?? 0);
    $world = ewd_find_world($targetId);
    if (!$world) {
        ewd_flash('error', 'That world is not there any more.');
        ewd_redirect('admin.php');
    }

    switch ($action) {
        case 'approve':
        case 'publish':
            ewd_set_status($targetId, 'published');
            ewd_flash('success', '“' . $world['title'] . '” is now in the gallery.');
            break;
        case 'hide':
            ewd_set_status($targetId, 'hidden');
            ewd_flash('success', '“' . $world['title'] . '” has been hidden. Nothing was deleted.');
            break;
        case 'delete':
            ewd_delete_world($targetId);
            ewd_flash('success', '“' . $world['title'] . '” has been deleted, with its screenshot and world file.');
            break;
        case 'spotlight':
            // Setting one spotlight clears the previous one by construction: it is a
            // single setting row holding a single id, not a flag on each world.
            ewd_set_setting('spotlight_world_id', (string)$targetId);
            ewd_flash('success', '“' . $world['title'] . '” is now the world spotlight on the gallery front page.');
            break;
        case 'unspotlight':
            ewd_set_setting('spotlight_world_id', null);
            ewd_flash('success', 'The world spotlight has been cleared.');
            break;
    }
    // Redirect back to the same filter the teacher was looking at, so working through a
    // queue does not throw them back to the top of the list after every click.
    ewd_redirect('admin.php?status=' . eu((string)($_POST['return_status'] ?? 'any')));
}

// ---------------------------------------------------------------------------
// Website feedback (lib/feedback.php): every message the popup sent, kept here as well as emailed,
// because a message from a web server can land in spam with nothing to show it was sent. Deleting
// one is how "ask us to delete it" on the privacy page is honoured.
// ---------------------------------------------------------------------------

if ($action === 'feedback_delete') {
    if (!ewd_csrf_ok()) {
        ewd_flash('error', 'That request expired. Try again.');
        ewd_redirect('admin.php?view=feedback');
    }
    ewd_feedback_db()->prepare('DELETE FROM feedback WHERE id = ?')->execute([(int)($_POST['id'] ?? 0)]);
    ewd_flash('success', 'That message has been deleted.');
    ewd_redirect('admin.php?view=feedback');
}

// ---------------------------------------------------------------------------
// Shared links (lib/shared.php): every world and stage a student shared with Share My World or
// Share My Stage, reported ones first. Taking one down deletes its file and picture for good.
// ---------------------------------------------------------------------------

if ($action === 'shared_delete') {
    if (!ewd_csrf_ok()) {
        ewd_flash('error', 'That request expired. Try again.');
        ewd_redirect('admin.php?view=shared');
    }
    $sid = (string)($_POST['id'] ?? '');
    if (preg_match(EWD_SHARED_ID, $sid)) {
        ewd_shared_delete($sid);
    }
    ewd_flash('success', 'That link has been taken down.');
    ewd_redirect('admin.php?view=shared');
}

if ((string)($_GET['view'] ?? '') === 'shared') {
    $links = ewd_shared_recent(300);
    ewd_header(['title' => 'Shared links']);
    ?>
    <main class="section">
      <div class="wrap">
        <div class="admin-bar">
          <h1 style="margin:0;font-size:1.6rem;">Shared links</h1>
          <a class="chip" href="admin.php">← Worlds</a>
          <span class="hint" style="margin:0;">Worlds and stages students shared by link. Not listed anywhere. Reported ones first; each report is also emailed to <?= e(EWD_FEEDBACK_TO) ?>.</span>
        </div>
        <?php if (!$links): ?>
          <div class="empty">
            <span class="icon" aria-hidden="true">🔗</span>
            <h3>Nothing shared yet</h3>
            <p>Worlds and stages shared with Share My World and Share My Stage will appear here.</p>
          </div>
        <?php else: ?>
          <?php foreach ($links as $l): ?>
            <article class="side-card" style="margin:0 0 14px;padding:14px 18px;display:flex;gap:16px;align-items:center;flex-wrap:wrap;">
              <?php if ((int)$l['has_picture']): ?><img src="<?= e('shared.php?id=' . $l['id'] . '&pic=1') ?>" alt="" width="190" height="100" style="border-radius:8px;object-fit:cover;" /><?php endif; ?>
              <div style="flex:1;min-width:220px;">
                <strong><?= e($l['title'] !== '' ? $l['title'] : '(no title)') ?></strong>
                <p class="hint" style="margin:4px 0;"><?= e(EWD_SHARED_EDITIONS[$l['edition']]['name'] ?? $l['edition']) ?> · <?= e($l['created_at']) ?> UTC · <?= e(ewd_bytes((int)$l['bytes'])) ?> · opened <?= (int)$l['opens'] ?> times
                  <?php if ((int)$l['reports']): ?> · <strong style="color:#a3324a;">reported <?= (int)$l['reports'] ?> times</strong><?php endif; ?></p>
                <a href="<?= e('shared.php?id=' . $l['id']) ?>" target="_blank" rel="noopener">Open its page ↗</a>
              </div>
              <form method="post" action="admin.php" onsubmit="return confirm('Take this link down for good? Its file and picture are deleted.');">
                <?= ewd_csrf_field() ?>
                <input type="hidden" name="action" value="shared_delete" />
                <input type="hidden" name="id" value="<?= e($l['id']) ?>" />
                <button class="btn btn-danger btn-sm" type="submit">Take down</button>
              </form>
            </article>
          <?php endforeach; ?>
        <?php endif; ?>
      </div>
    </main>
    <?php
    ewd_footer();
    exit;
}

if ((string)($_GET['view'] ?? '') === 'feedback') {
    $messages = ewd_feedback_recent(300);
    ewd_header(['title' => 'Website feedback']);
    ?>
    <main class="section">
      <div class="wrap">
        <div class="admin-bar">
          <h1 style="margin:0;font-size:1.6rem;">Website feedback</h1>
          <a class="chip" href="admin.php">← Worlds</a>
          <span class="hint" style="margin:0;">Also emailed to <?= e(EWD_FEEDBACK_TO) ?> as each arrives.</span>
        </div>
        <?php if (!$messages): ?>
          <div class="empty">
            <span class="icon" aria-hidden="true">💬</span>
            <h3>No feedback yet</h3>
            <p>Messages from the website's "Help us share and improve Edusim" popup will appear here.</p>
          </div>
        <?php else: ?>
          <?php foreach ($messages as $m): ?>
            <article class="side-card" style="margin:0 0 14px;padding:16px 18px;">
              <p class="hint" style="margin:0 0 8px;">
                #<?= (int)$m['id'] ?> · <?= e($m['created_at']) ?> UTC · <?= e($m['page'] ?: '/') ?>
                <?php if ($m['topics'] !== ''): ?> · <?= e(implode(', ', array_map(static fn($t) => EWD_FEEDBACK_TOPICS[$t] ?? $t, explode(',', $m['topics'])))) ?><?php endif; ?>
                · <?= (int)$m['mailed'] ? 'emailed' : '<strong>not emailed</strong>' ?>
              </p>
              <div style="white-space:pre-wrap;"><?= e($m['message']) ?></div>
              <p style="margin:10px 0 0;">
                <?php if ($m['email'] !== ''): ?>
                  Reply to <a href="<?= e('mailto:' . $m['email']) ?>"><?= e($m['email']) ?></a> (said they are 18 or older)
                <?php else: ?>
                  <span class="hint">No email address.</span>
                <?php endif; ?>
              </p>
              <form method="post" action="admin.php" style="margin-top:8px;"
                    onsubmit="return confirm('Delete this message for good?');">
                <?= ewd_csrf_field() ?>
                <input type="hidden" name="action" value="feedback_delete" />
                <input type="hidden" name="id" value="<?= (int)$m['id'] ?>" />
                <button class="btn btn-danger btn-sm" type="submit">Delete</button>
              </form>
            </article>
          <?php endforeach; ?>
        <?php endif; ?>
      </div>
    </main>
    <?php
    ewd_footer();
    exit;
}

// ---------------------------------------------------------------------------
// The queue
// ---------------------------------------------------------------------------

$status = (string)($_GET['status'] ?? (EWD_REQUIRE_APPROVAL ? 'pending' : 'any'));
if (!in_array($status, ['any', 'pending', 'published', 'hidden'], true)) {
    $status = 'any';
}

$page = max(1, (int)($_GET['page'] ?? 1));
$result = ewd_list_worlds([
    'mainFirst' => false,
    'status'  => $status,
    'search'  => trim((string)($_GET['q'] ?? '')),
    'sort'    => $status === 'pending' ? 'oldest' : 'new',
    'page'    => $page,
    'perPage' => 24,
]);
$counts = ewd_count_by_status();
$spotlightId = (int)(ewd_setting('spotlight_world_id') ?? 0);

ewd_header(['title' => 'Teacher tools']);
?>

<main class="section">
  <div class="wrap">

    <div class="admin-bar">
      <h1 style="margin:0;font-size:1.6rem;">Teacher tools</h1>
      <?php foreach ([
          'any'       => 'Everything (' . array_sum($counts) . ')',
          'pending'   => 'Waiting (' . $counts['pending'] . ')',
          'published' => 'In the gallery (' . $counts['published'] . ')',
          'hidden'    => 'Hidden (' . $counts['hidden'] . ')',
      ] as $key => $label): ?>
        <a class="chip<?= $status === $key ? ' is-on' : '' ?>" href="<?= e('admin.php?status=' . eu($key)) ?>"><?= e($label) ?></a>
      <?php endforeach; ?>

      <a class="chip" href="admin.php?view=feedback">💬 Website feedback</a>
      <a class="chip" href="admin.php?view=shared">🔗 Shared links</a>

      <form class="spacer" method="post" action="admin.php">
        <?= ewd_csrf_field() ?>
        <input type="hidden" name="action" value="logout" />
        <button class="btn btn-ghost btn-sm" type="submit">Sign out</button>
      </form>
    </div>

    <form class="filter-bar" method="get" action="admin.php">
      <input type="hidden" name="status" value="<?= e($status) ?>" />
      <div class="filter-row">
        <div class="search-field">
          <label class="hp-field" for="q">Search</label>
          <input type="search" id="q" name="q" value="<?= e((string)($_GET['q'] ?? '')) ?>"
                 placeholder="Search names, builders, classes…" />
        </div>
        <button class="btn btn-primary btn-sm" type="submit">Search</button>
      </div>
      <?php if (!EWD_REQUIRE_APPROVAL): ?>
        <p class="hint" style="margin:14px 0 0;">
          Worlds appear in the gallery as soon as they are shared. To check them first, set
          <span class="inline-code">EWD_REQUIRE_APPROVAL</span> to
          <span class="inline-code">true</span> in <span class="inline-code">lib/config.local.php</span>.
        </p>
      <?php endif; ?>
    </form>

    <?php if (!$result['rows']): ?>
      <div class="empty">
        <span class="icon" aria-hidden="true">✅</span>
        <h3>Nothing here</h3>
        <p><?= $status === 'pending' ? 'No worlds are waiting to be checked.' : 'No worlds match.' ?></p>
      </div>
    <?php else: ?>
      <div class="world-grid">
        <?php foreach ($result['rows'] as $world): ?>
          <?php /* A plain cell, NOT another .world-card -- ewd_world_card() emits the
                   bordered card itself, and wrapping it in a second one draws a box
                   round a box. The actions sit under the card as their own strip. */ ?>
          <div class="admin-cell">
            <?php ewd_world_card($world, true); ?>
            <div class="admin-actions">
              <?php if ($world['status'] !== 'published'): ?>
                <form method="post" action="admin.php">
                  <?= ewd_csrf_field() ?>
                  <input type="hidden" name="action" value="publish" />
                  <input type="hidden" name="id" value="<?= (int)$world['id'] ?>" />
                  <input type="hidden" name="return_status" value="<?= e($status) ?>" />
                  <button class="btn btn-green btn-sm" type="submit">✓ Put in gallery</button>
                </form>
              <?php else: ?>
                <form method="post" action="admin.php">
                  <?= ewd_csrf_field() ?>
                  <input type="hidden" name="action" value="hide" />
                  <input type="hidden" name="id" value="<?= (int)$world['id'] ?>" />
                  <input type="hidden" name="return_status" value="<?= e($status) ?>" />
                  <button class="btn btn-ghost btn-sm" type="submit">Hide</button>
                </form>
                <?php /* Only offered for published worlds: a spotlight band on the front
                         page pointing at a hidden or pending world is a link to a 404 for
                         everyone but a teacher who is signed in. */ ?>
                <form method="post" action="admin.php">
                  <?= ewd_csrf_field() ?>
                  <input type="hidden" name="action" value="<?= $spotlightId === (int)$world['id'] ? 'unspotlight' : 'spotlight' ?>" />
                  <input type="hidden" name="id" value="<?= (int)$world['id'] ?>" />
                  <input type="hidden" name="return_status" value="<?= e($status) ?>" />
                  <button class="btn btn-ghost btn-sm" type="submit"><?= $spotlightId === (int)$world['id'] ? '★ In the spotlight' : '☆ Spotlight' ?></button>
                </form>
              <?php endif; ?>

              <a class="btn btn-ghost btn-sm" href="<?= e('world.php?id=' . (int)$world['id']) ?>">Open</a>

              <form method="post" action="admin.php"
                    onsubmit="return confirm('Delete this world for good? The screenshot and world file go too.');">
                <?= ewd_csrf_field() ?>
                <input type="hidden" name="action" value="delete" />
                <input type="hidden" name="id" value="<?= (int)$world['id'] ?>" />
                <input type="hidden" name="return_status" value="<?= e($status) ?>" />
                <button class="btn btn-danger btn-sm" type="submit">Delete</button>
              </form>
            </div>
          </div>
        <?php endforeach; ?>
      </div>

      <?php if ($result['pages'] > 1): ?>
        <nav class="pager">
          <?php for ($n = 1; $n <= $result['pages']; $n++): ?>
            <?php if ($n === $result['page']): ?>
              <span class="is-current"><?= $n ?></span>
            <?php else: ?>
              <a href="<?= e(ewd_url_with(['page' => $n], 'admin.php')) ?>"><?= $n ?></a>
            <?php endif; ?>
          <?php endfor; ?>
        </nav>
      <?php endif; ?>
    <?php endif; ?>

  </div>
</main>

<?php ewd_footer(); ?>
