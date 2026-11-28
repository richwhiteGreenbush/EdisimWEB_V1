<?php
declare(strict_types=1);

/*
 * SHARE MY WORLD / SHARE MY STAGE. lib/shared.php does the work and says what is kept.
 *
 *   POST application/json {action: 'share', edition, title, data, picture}  -> {ok, id, key}
 *   POST application/json {action: 'unshare', id, key}                       -> {ok}
 *   POST application/json {action: 'report', id, reason}                    -> {ok}
 *   POST application/json {action: 'mine', items: [{id, key}]}              -> {ok, items} (my-links.php)
 *   GET  ?id=<id>            the page a shared link opens: a picture and an Open button
 *   GET  ?id=<id>&raw=1      the file itself, for /app/, /hifi/ or /stages/ ?shared=<id>
 *   GET  ?id=<id>&pic=1      the picture, also the link's preview on Facebook
 *
 * Same-origin JSON only for the POSTs: a cross-origin form cannot send application/json without a
 * preflight, and this endpoint answers none (feedback.php's guard).
 */

require_once __DIR__ . '/lib/shared.php';

header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');

function ewd_shared_json(int $status, array $body): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
    $type = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
    if (strpos($type, 'application/json') !== 0) {
        ewd_shared_json(415, ['ok' => false, 'error' => 'type']);
    }
    $raw = (string)file_get_contents('php://input', false, null, 0, EWD_SHARED_MAX_BYTES * 2);
    $in = json_decode($raw, true);
    if (!is_array($in)) {
        ewd_shared_json(ewd_post_exceeded_limit() ? 413 : 400, ['ok' => false, 'error' => ewd_post_exceeded_limit() ? 'size' : 'json']);
    }
    try {
        $action = (string)($in['action'] ?? '');
        $result = match ($action) {
            'share' => ewd_shared_create($in),
            'unshare' => ewd_shared_unshare($in),
            'report' => ewd_shared_report($in),
            'mine' => ewd_shared_mine($in),
            default => ['ok' => false, 'error' => 'action', 'status' => 400],
        };
    } catch (Throwable $e) {
        ewd_shared_json(500, ['ok' => false, 'error' => 'server']);
    }
    $status = $result['status'] ?? 200;
    unset($result['status']);
    ewd_shared_json($result['ok'] ? 200 : $status, $result);
}

$id = (string)($_GET['id'] ?? '');
$row = null;
try {
    $row = ewd_shared_find($id);
} catch (Throwable $e) {
    $row = null;
}

if (isset($_GET['raw'])) {
    if (!$row || !is_file(ewd_shared_file($row['id'], 'json'))) {
        ewd_shared_json(404, ['ok' => false, 'error' => 'gone']);
    }
    ewd_shared_db()->prepare('UPDATE shared SET opens = opens + 1 WHERE id = ?')->execute([$row['id']]);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    readfile(ewd_shared_file($row['id'], 'json'));
    exit;
}

if (isset($_GET['pic'])) {
    if (!$row || !$row['has_picture'] || !is_file(ewd_shared_file($row['id'], 'jpg'))) {
        http_response_code(404);
        exit;
    }
    header('Content-Type: image/jpeg');
    header('Cache-Control: public, max-age=86400');
    readfile(ewd_shared_file($row['id'], 'jpg'));
    exit;
}

// --- the page a link opens ----------------------------------------------------------------------

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
if (!$row) {
    http_response_code(404);
}
$ed = $row ? EWD_SHARED_EDITIONS[$row['edition']] : null;
$what = $ed ? $ed['what'] : 'world';
$title = $row ? ($row['title'] !== '' ? $row['title'] : ($what === 'stage' ? 'A stage made in Edusim Stages' : 'A world made in Edusim')) : 'This link has stopped working';
$pageUrl = $row ? ewd_abs_url('shared.php?id=' . $row['id']) : '';
$picUrl = $row && $row['has_picture'] ? ewd_abs_url('shared.php?id=' . $row['id'] . '&pic=1') : 'https://edusim3dweb.com/assets/edusim-social.jpg';
$openUrl = $row ? $ed['open'] . '?shared=' . $row['id'] : '../';
$desc = $row ? ($what === 'stage'
    ? 'A game, story or animation a student made with blocks in Edusim Stages. Open it, press the green flag, then look inside.'
    : 'A 3D world a student built in Edusim. Open it and walk around inside it.') : '';
$accent = $what === 'stage' ? '#4c97ff' : '#3fb37f';
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="noindex, nofollow" />
<title><?= e($title) ?> — shared with Edusim</title>
<?php if ($row): ?>
<meta property="og:type" content="website" />
<meta property="og:url" content="<?= e($pageUrl) ?>" />
<meta property="og:title" content="<?= e($title) ?>" />
<meta property="og:description" content="<?= e($desc) ?>" />
<meta property="og:image" content="<?= e($picUrl) ?>" />
<meta name="twitter:card" content="summary_large_image" />
<?php endif; ?>
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@500;700;800&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; font-family: Nunito, system-ui, sans-serif; color: #1e2a3a;
    background: linear-gradient(180deg, #4da3ec 0%, #9fcdec 60%, #5892bb 100%); display: grid; place-items: center; padding: 24px 14px; }
  .card { width: min(760px, 100%); background: #fffdf7; border: 3px solid #1e2a3a; border-radius: 26px; box-shadow: 9px 9px 0 <?= $accent ?>; overflow: hidden; }
  .pic { display: block; width: 100%; height: auto; aspect-ratio: 1200 / 630; object-fit: cover; background: <?= $accent ?>; border-bottom: 3px solid #1e2a3a; }
  .body { padding: 20px 24px 22px; }
  .kicker { display: inline-block; padding: 4px 12px; border-radius: 999px; background: color-mix(in srgb, <?= $accent ?> 22%, #fff); border: 2px solid #1e2a3a; font: 700 0.85rem Fredoka, sans-serif; letter-spacing: 0.04em; text-transform: uppercase; }
  h1 { font: 700 clamp(1.6rem, 4.5vw, 2.3rem)/1.15 Fredoka, sans-serif; margin: 12px 0 6px; }
  p { margin: 6px 0; line-height: 1.5; }
  .open { display: inline-block; margin: 14px 0 6px; padding: 14px 26px; border-radius: 999px; border: 3px solid #1e2a3a; background: #f2a541; color: #1e2a3a; font: 700 1.25rem Fredoka, sans-serif; text-decoration: none; box-shadow: 0 5px 0 #1e2a3a; }
  .open:hover { transform: translateY(-2px); }
  .share { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .share a, .share button { padding: 8px 14px; border-radius: 999px; border: 2px solid #1e2a3a; background: #fff; font: 700 0.95rem Fredoka, sans-serif; color: #1e2a3a; text-decoration: none; cursor: pointer; }
  .fine { font-size: 0.85rem; color: #5d6474; margin-top: 16px; }
  .report { background: none; border: 0; padding: 0; color: #a3324a; font: inherit; text-decoration: underline; cursor: pointer; }
  .msg { font-weight: 700; color: #2f8a46; min-height: 1.2em; }
</style>
</head>
<body>
<main class="card">
<?php if ($row): ?>
  <?php if ($row['has_picture']): ?><img class="pic" src="<?= e('shared.php?id=' . $row['id'] . '&pic=1') ?>" alt="A picture of the shared <?= e($what) ?>" width="1200" height="630" /><?php endif; ?>
  <div class="body">
    <span class="kicker"><?= $what === 'stage' ? '🎭 Made in Edusim Stages' : '🌍 Made in ' . e($ed['name']) ?></span>
    <h1><?= e($title) ?></h1>
    <p><?= e($desc) ?> Free, in your browser, with no account.</p>
    <a class="open" href="<?= e($openUrl) ?>">▶ Open it in <?= e($ed['name']) ?></a>
    <div class="share" aria-label="Share this link">
      <button type="button" data-copy>📋 Copy link</button>
      <a href="https://www.facebook.com/sharer/sharer.php?u=<?= rawurlencode($pageUrl) ?>" target="_blank" rel="noopener noreferrer">Share on Facebook</a>
      <button type="button" data-instagram>Share on Instagram</button>
    </div>
    <p class="msg" aria-live="polite"></p>
    <p class="fine">Shared by its maker with a link. It is not listed anywhere, so only people with the link can find it.
      Opening it in <?= e($ed['name']) ?> replaces what is open there, so save your own work first.
      <button type="button" class="report" data-report>Report a problem with this <?= e($what) ?></button></p>
  </div>
<?php else: ?>
  <div class="body">
    <span class="kicker">🔗 Edusim</span>
    <h1>This link has stopped working</h1>
    <p>Its maker may have stopped sharing it. You can still make your own: Edusim is free, in your browser, with no account.</p>
    <a class="open" href="../">Visit Edusim</a>
  </div>
<?php endif; ?>
</main>
<?php if ($row): ?>
<script>
  (function () {
    var url = <?= json_encode($pageUrl) ?>;
    var msg = document.querySelector('.msg');
    function copy(done) {
      var ok = function () { msg.textContent = done; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () { prompt('Copy this link:', url); });
      else prompt('Copy this link:', url);
    }
    document.querySelector('[data-copy]').addEventListener('click', function () { copy('Link copied. Paste it anywhere!'); });
    // Instagram has no way to post a link from a web page. On a phone or tablet the share sheet
    // offers Instagram; anywhere else the link is copied to paste into a story or a bio.
    document.querySelector('[data-instagram]').addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: <?= json_encode($title) ?>, url: url }).catch(function () {});
      } else {
        copy('Link copied. Open Instagram and paste it into your story or bio.');
      }
    });
    document.querySelector('[data-report]').addEventListener('click', function () {
      var reason = prompt('What is wrong with it? (Do not type anyone\'s name.)');
      if (reason === null) return;
      fetch('shared.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'report', id: <?= json_encode($row['id']) ?>, reason: reason }) })
        .then(function () { msg.textContent = 'Thank you. Edusim will look at it.'; })
        .catch(function () { msg.textContent = 'That did not send. Try again in a moment.'; });
    });
  })();
</script>
<?php endif; ?>
</body>
</html>
