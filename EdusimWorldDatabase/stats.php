<?php
declare(strict_types=1);

/*
 * The numbers, for whoever runs the site. Behind the same password as the teacher tools.
 *
 * It is behind a password not because the data is sensitive -- it could not be, by
 * construction: see lib/stats.php -- but because an open dashboard is an invitation to
 * anyone who finds the URL, and traffic figures for a small project are nobody else's
 * business. The login is the existing admin one, reused rather than reinvented, so there
 * is one password on this deployment and not two.
 *
 * The six figures across the top are the six the marketing plan asks to be measured, in
 * the order it asks for them. Anything not on that list is deliberately absent -- a
 * dashboard that shows everything is one nobody reads.
 */

require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/layout.php';
require_once __DIR__ . '/lib/admin.php';
require_once __DIR__ . '/lib/stats.php';
require_once __DIR__ . '/lib/feedback.php';

$action = (string)($_POST['action'] ?? '');

if ($action === 'login') {
    if (!ewd_csrf_ok()) {
        ewd_flash('error', 'That form expired. Try again.');
    } elseif (ewd_admin_login((string)($_POST['password'] ?? ''))) {
        ewd_redirect('stats.php');
    } else {
        ewd_login_delay();
        ewd_flash('error', 'That password is not right.');
    }
    ewd_redirect('stats.php');
}

if (!ewd_is_admin()) {
    ewd_header(['title' => 'Traffic']);
    ?>
    <main class="section">
      <div class="wrap">
        <div class="panel login-panel">
          <h1 style="font-size:1.5rem;">Traffic</h1>
          <p class="hint">
            How many people opened the site, and which pages they opened. Same password as
            the teacher tools.
          </p>
          <form method="post" action="stats.php" style="margin-top:18px;">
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

// 7 / 30 / 90 rather than a free-text range: three buttons answer "is this week worse
// than last" and "is the 90-day plan working", which are the only two questions this
// page exists for.
$days = (int)($_GET['days'] ?? 30);
if (!in_array($days, [7, 30, 90], true)) {
    $days = 30;
}

$totals = ewd_stats_totals($days);
$daily  = ewd_stats_daily($days);
$pages  = ewd_stats_top_paths($days, 'page', 30);
$refs   = ewd_stats_referrers($days, 25);
// The website popup's messages (lib/feedback.php), read-only here and over the same range as the
// traffic. Deleting one stays on admin.php?view=feedback, the one place that changes them.
$feedback = ewd_feedback_since($days, 100);

// The per-app overview and Edusim Stages (lib/stats.php, per Rich, 2026-11-29).
$apps   = ewd_stats_app_overview($days);
$stages = ewd_stats_stages($days);
$vocab  = ewd_stats_vocab();
$stagesTitles = $vocab['stages_projects'];
$stagesBlocks = $vocab['stages_blocks'];
$presetNames  = $vocab['presets'];
$appColour = ['/app/' => '#3d8bf2', '/hifi/' => '#8a5cf5', '/stages/' => '#f2a541'];
$catColour = ['motion' => '#4c97ff', 'looks' => '#9966ff', 'sound' => '#cf63cf', 'events' => '#ffbf00',
              'control' => '#ffab19', 'sensing' => '#5cb1d6', 'operators' => '#3fae5a',
              'variables' => '#ff8c1a', 'pen' => '#0fbd8c'];
$sum = static fn (array $items): int => array_sum($items);
$st  = $stages['stages'] ?? [];
$official = static function (array $items) use ($stagesTitles): array {
    return array_filter($items, static fn ($k) => isset($stagesTitles[$k]), ARRAY_FILTER_USE_KEY);
};
// One row per official project that anything happened to, most opened first.
$projectRows = [];
foreach (['opened', 'flag', 'edited'] as $ev) {
    foreach ($official($st[$ev] ?? []) as $id => $n) {
        $projectRows[$id][$ev] = $n;
    }
}
uasort($projectRows, static fn ($a, $b) => ($b['opened'] ?? 0) <=> ($a['opened'] ?? 0));
$blocks = $st['block'] ?? [];
unset($blocks['other']);
arsort($blocks);
$byCategory = [];
foreach ($blocks as $type => $n) {
    $cat = explode('|', (string)($stagesBlocks[$type] ?? 'other|'), 2)[0];
    $byCategory[$cat] = ($byCategory[$cat] ?? 0) + $n;
}
arsort($byCategory);
// Stages in 3D worlds, per 3D app.
$in3d = [];
foreach (['3d' => 'Edusim 3D', 'hifi' => 'Edusim HiFi'] as $app => $label) {
    $items = $stages[$app]['in3d'] ?? [];
    $pick = static fn (string $prefix) => array_sum(array_filter($items, static fn ($k) => str_starts_with($k, $prefix), ARRAY_FILTER_USE_KEY));
    $in3d[$app] = [
        'label'     => $label,
        'intro'     => $pick('intro:'),
        'project'   => $items['project'] ?? 0,
        'played'    => ($items['played-intro'] ?? 0) + ($items['played-project'] ?? 0),
        'edit'      => ($items['edit-intro'] ?? 0) + ($items['edit-project'] ?? 0),
        'editIntro' => $items['edit-intro'] ?? 0,
        'converted' => $pick('converted-'),
        'back'      => $st['back3d'][$app === '3d' ? 'app' : 'hifi'] ?? 0,
    ];
}
$introWorlds = [];
foreach (['3d', 'hifi'] as $app) {
    foreach ($stages[$app]['in3d'] ?? [] as $k => $n) {
        if (str_starts_with($k, 'intro:')) {
            $introWorlds[substr($k, 6)] = ($introWorlds[substr($k, 6)] ?? 0) + $n;
        }
    }
}
arsort($introWorlds);

$buildDays   = ewd_stats_build_days($days);
$worldTitles = ewd_stats_gallery_titles($buildDays);
foreach (array_keys($buildDays) as $d) {
    $daily[$d] ??= [];
}
krsort($daily);

// The activation rate the plan's second metric is defined as: of the sessions that
// reached the app, how many actually built something. Guarded against a zero
// denominator, which is what every fresh install has.
$built = $totals['app'] > 0 ? round($totals['built'] / $totals['app'] * 100) : 0;

// Referring DOMAINS, not referred visits -- the plan's target is "15 referring domains,
// including 2 .edu", so the count of distinct hosts is the number, not their traffic.
$eduRefs = 0;
foreach ($refs as $r) {
    if (str_ends_with((string)$r['referrer'], '.edu')) {
        $eduRefs++;
    }
}

ewd_header(['title' => 'Traffic']);
?>

<main class="section">
  <div class="wrap">

    <h1 style="font-size:clamp(1.7rem,3.6vw,2.4rem);margin-bottom:6px;">Traffic</h1>
    <p class="hint" style="max-width:70ch;">
      Counted on this server, with no cookies, no identifiers and no IP addresses — see
      <a href="<?= e(EWD_SITE_URL) ?>privacy.html">the privacy page</a> for exactly what is
      and is not stored. Visitors who send Do&nbsp;Not&nbsp;Track or Global Privacy Control
      are not counted at all, so every figure here is a floor rather than a total.
    </p>

    <p style="margin:18px 0 26px;">
      <?php foreach ([7, 30, 90] as $d): ?>
        <a class="chip<?= $d === $days ? ' is-on' : '' ?>" href="stats.php?days=<?= $d ?>">Last <?= $d ?> days</a>
      <?php endforeach; ?>
    </p>

    <div class="stat-row">
      <div class="stat-box"><span class="v"><?= number_format($totals['visit']) ?></span><span class="k">Visits</span></div>
      <div class="stat-box"><span class="v"><?= number_format($totals['page']) ?></span><span class="k">Page views</span></div>
      <div class="stat-box"><span class="v"><?= number_format($totals['app']) ?></span><span class="k">Sessions that opened an app</span></div>
      <div class="stat-box"><span class="v"><?= number_format($totals['built']) ?></span><span class="k">Sessions that built something</span></div>
      <div class="stat-box"><span class="v"><?= $built ?>%</span><span class="k">Of those, sessions that built</span></div>
      <div class="stat-box"><span class="v"><?= count($refs) ?><?= $eduRefs ? ' <small>· ' . $eduRefs . ' .edu</small>' : '' ?></span><span class="k">Referring domains</span></div>
    </div>

    <!-- ===== 1. Overview, per app ===== -->
    <h2 id="apps" style="margin-top:34px;">By app</h2>
    <p class="hint" style="max-width:75ch;">
      Each app counted on its own: <strong>visits</strong> that started in it, sessions that
      <strong>opened</strong> it, and sessions that <strong>built</strong> something (placed or
      changed anything). The change is against the <?= $days ?> days before. The line is opened
      per day, and the dashed line built.
    </p>
    <div class="app-cards">
      <?php foreach ($apps as $path => $a):
        $rate = $a['now']['app'] > 0 ? round($a['now']['built'] / $a['now']['app'] * 100) : 0;
      ?>
        <section class="app-card" style="--c: <?= e($appColour[$path]) ?>;">
          <h3><?= e($a['label']) ?></h3>
          <dl>
            <?php foreach (['visit' => 'Visits', 'app' => 'Opened', 'built' => 'Built'] as $kind => $label):
              [$chg, $dir] = ewd_stats_change($a['now'][$kind], $a['before'][$kind]);
            ?>
              <div>
                <dt><?= e($label) ?></dt>
                <dd><?= number_format($a['now'][$kind]) ?> <span class="chg chg-<?= e($dir) ?>" title="<?= number_format($a['before'][$kind]) ?> in the <?= $days ?> days before"><?= e($chg) ?></span></dd>
              </div>
            <?php endforeach; ?>
            <div><dt>Built, of opened</dt><dd><?= $rate ?>%</dd></div>
          </dl>
          <?= ewd_stats_sparkline($a['series']['app'], $a['series']['built'], $appColour[$path]) ?>
        </section>
      <?php endforeach; ?>
    </div>

    <!-- ===== 2. Edusim Stages ===== -->
    <h2 id="stages" style="margin-top:38px;">Edusim Stages</h2>
    <p class="hint" style="max-width:75ch;">
      Sessions, not clicks: each session counts a thing once. Only names off a fixed list are
      stored, the official project ids and the block types. Never a title, a sprite, any text or
      a script.
    </p>
    <div class="stat-row">
      <div class="stat-box"><span class="v"><?= number_format($sum($st['opened'] ?? [])) ?></span><span class="k">Stages opened</span></div>
      <div class="stat-box"><span class="v"><?= number_format((int)($st['created']['blank'] ?? 0)) ?></span><span class="k">New stages created</span></div>
      <div class="stat-box"><span class="v"><?= number_format($sum($st['edited'] ?? [])) ?></span><span class="k">Stages changed (remixed or own)</span></div>
      <div class="stat-box"><span class="v"><?= number_format($sum($st['flag'] ?? [])) ?></span><span class="k">Green flag pressed</span></div>
      <div class="stat-box"><span class="v"><?= count($blocks) ?></span><span class="k">Different blocks used</span></div>
      <div class="stat-box"><span class="v"><?= number_format($sum($st['to3d'] ?? [])) ?></span><span class="k">Converted to a 3D world</span></div>
    </div>

    <div class="detail-grid" style="margin-top:22px;">
      <div>
        <h3>Official projects</h3>
        <?php if (!$projectRows): ?>
          <p class="hint">No official project opened in this period yet.</p>
        <?php else: ?>
          <table class="stat-table">
            <thead><tr><th>Project</th><th class="n">Opened</th><th class="n">Ran</th><th class="n">Changed</th><th class="n">Changed, of opened</th></tr></thead>
            <tbody>
              <?php foreach (array_slice($projectRows, 0, 30, true) as $id => $r):
                $o = (int)($r['opened'] ?? 0); $ed = (int)($r['edited'] ?? 0);
              ?>
                <tr>
                  <td><a href="<?= e(EWD_CANONICAL_ORIGIN . '/stages/?project=' . rawurlencode((string)$id)) ?>" target="_blank" rel="noopener noreferrer"><?= e((string)$stagesTitles[$id]) ?></a></td>
                  <td class="n"><?= number_format($o) ?></td>
                  <td class="n"><?= number_format((int)($r['flag'] ?? 0)) ?></td>
                  <td class="n"><?= number_format($ed) ?></td>
                  <td class="n"><?= $o > 0 ? round($ed / $o * 100) . '%' : '—' ?></td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
          <p class="hint" style="margin-top:8px;">Changed, of opened is the remix rate: a project opened and run but never changed may be one students do not yet dare to look inside.</p>
        <?php endif; ?>

        <h3 style="margin-top:26px;">Blocks used</h3>
        <?php if (!$blocks): ?>
          <p class="hint">No green flag pressed in this period yet.</p>
        <?php else:
          $top = max($blocks);
        ?>
          <div class="cat-row">
            <?php foreach ($byCategory as $cat => $n): ?>
              <span class="cat-chip" style="--c: <?= e($catColour[$cat] ?? '#999') ?>;"><?= e(ucfirst($cat)) ?> <b><?= number_format($n) ?></b></span>
            <?php endforeach; ?>
          </div>
          <ol class="block-bars">
            <?php foreach (array_slice($blocks, 0, 30, true) as $type => $n):
              [$cat, $words] = array_pad(explode('|', (string)($stagesBlocks[$type] ?? '|' . $type), 2), 2, '');
            ?>
              <li style="--c: <?= e($catColour[$cat] ?? '#999') ?>; --w: <?= round($n / $top * 100) ?>%;">
                <span class="bb-label"><?= e($words) ?></span><span class="bb-bar"></span><span class="bb-n"><?= number_format($n) ?></span>
              </li>
            <?php endforeach; ?>
          </ol>
          <p class="hint" style="margin-top:8px;">Sessions whose project held that block when the green flag was pressed, coloured by its category. Blocks missing here are the ones nobody is reaching for.</p>
        <?php endif; ?>
      </div>

      <aside>
        <div class="side-card">
          <h3>How stages were opened</h3>
          <ul class="meta-list">
            <?php foreach (['Project Database or a link' => $sum($official($st['opened'] ?? [])), 'A new project' => $st['opened']['new'] ?? 0,
                            'Their own, from last time' => $st['opened']['resumed'] ?? 0, 'A file from the computer' => $st['opened']['file'] ?? 0,
                            'A shared link' => $st['opened']['shared'] ?? 0, 'Edit in Stages, from a 3D world' => $st['opened']['from-3d'] ?? 0] as $k => $v): ?>
              <li><span class="k"><?= e($k) ?></span><span class="v"><?= number_format((int)$v) ?></span></li>
            <?php endforeach; ?>
          </ul>
        </div>

        <div class="side-card">
          <h3>Stages in 3D worlds</h3>
          <table class="stat-table">
            <thead><tr><th></th><th class="n">3D</th><th class="n">HiFi</th></tr></thead>
            <tbody>
              <?php foreach (['intro' => 'World intros shown', 'project' => 'Students’ stages shown', 'played' => '▶ Played in 3D',
                              'edit' => 'Opened in Stages from 3D', 'editIntro' => '… of them, an intro', 'converted' => 'Converted into a 3D world',
                              'back' => 'Back to 3D world'] as $k => $label): ?>
                <tr><td><?= e($label) ?></td><td class="n"><?= number_format($in3d['3d'][$k]) ?></td><td class="n"><?= number_format($in3d['hifi'][$k]) ?></td></tr>
              <?php endforeach; ?>
            </tbody>
          </table>
          <?php if ($introWorlds): ?>
            <h3 style="margin-top:16px;">Intros by world</h3>
            <ul class="meta-list">
              <?php foreach (array_slice($introWorlds, 0, 12, true) as $key => $n): ?>
                <li><span class="k"><?= e((string)($presetNames[$key] ?? $key)) ?></span><span class="v"><?= number_format($n) ?></span></li>
              <?php endforeach; ?>
            </ul>
          <?php endif; ?>
        </div>
      </aside>
    </div>

    <h2 style="margin-top:38px;">Site</h2>
    <div class="detail-grid" style="margin-top:34px;">
      <div>
        <h2>Pages</h2>
        <?php if (!$pages): ?>
          <p class="hint">Nothing counted yet. The counter starts the first time somebody opens a page after this went live.</p>
        <?php else: ?>
          <table class="stat-table">
            <thead><tr><th>Page</th><th>Views</th></tr></thead>
            <tbody>
              <?php foreach ($pages as $p): ?>
                <tr><td><?= e($p['path']) ?></td><td class="n"><?= number_format((int)$p['hits']) ?></td></tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        <?php endif; ?>

        <h2 style="margin-top:32px;">By day</h2>
        <?php if (!$daily): ?>
          <p class="hint">No days recorded yet.</p>
        <?php else: ?>
          <table class="stat-table">
            <thead><tr><th>Day</th><th>Visits</th><th>Pages</th><th>App</th><th>Built</th></tr></thead>
            <tbody>
              <?php foreach ($daily as $day => $k): ?>
                <tr>
                  <td><?= e($day) ?></td>
                  <td class="n"><?= number_format((int)($k['visit'] ?? 0)) ?></td>
                  <td class="n"><?= number_format((int)($k['page'] ?? 0)) ?></td>
                  <td class="n"><?= number_format((int)($k['app'] ?? 0)) ?></td>
                  <td class="n"><?= number_format((int)($k['built'] ?? 0)) ?></td>
                </tr>
                <?php if (!empty($buildDays[$day])):
                  $placedRows  = array_filter($buildDays[$day], static fn ($r) => $r['program'] === '');
                  $programRows = array_filter($buildDays[$day], static fn ($r) => $r['program'] !== '');
                ?>
                  <tr class="build-row">
                    <td colspan="5">
                      <details>
                        <summary>What was built: <?= count($placedRows) ?> <?= count($placedRows) === 1 ? 'object' : 'objects' ?>, <?= count($programRows) ?> <?= count($programRows) === 1 ? 'program' : 'programs' ?></summary>
                        <?php if ($placedRows): ?>
                          <table class="build-table">
                            <thead><tr><th>World</th><th>Object placed</th><th class="n">Sessions</th></tr></thead>
                            <tbody>
                              <?php foreach ($placedRows as $r): ?>
                                <tr>
                                  <td><?= e(ewd_stats_world_label((string)$r['world'], $worldTitles)) ?></td>
                                  <td><?= e(ewd_stats_object_label((string)$r['object'])) ?></td>
                                  <td class="n"><?= number_format((int)$r['hits']) ?></td>
                                </tr>
                              <?php endforeach; ?>
                            </tbody>
                          </table>
                        <?php endif; ?>
                        <?php if ($programRows): ?>
                          <table class="build-table">
                            <thead><tr><th>World</th><th>Object programmed</th><th>Program saved</th><th class="n">Sessions</th></tr></thead>
                            <tbody>
                              <?php foreach ($programRows as $r): ?>
                                <tr>
                                  <td><?= e(ewd_stats_world_label((string)$r['world'], $worldTitles)) ?></td>
                                  <td><?= e(ewd_stats_object_label((string)$r['object'])) ?></td>
                                  <td class="build-program"><?= e(ewd_stats_program_label((string)$r['program'])) ?></td>
                                  <td class="n"><?= number_format((int)$r['hits']) ?></td>
                                </tr>
                              <?php endforeach; ?>
                            </tbody>
                          </table>
                        <?php endif; ?>
                      </details>
                    </td>
                  </tr>
                <?php endif; ?>
              <?php endforeach; ?>
            </tbody>
          </table>
          <p class="hint" style="margin-top:10px;">
            Open a day to see what was built. A program shows the blocks or commands it uses,
            never its numbers, its text or its code. Days before this detail went live show only
            the total.
          </p>
        <?php endif; ?>

        <h2 id="feedback" style="margin-top:32px;">Website feedback</h2>
        <p class="hint" style="margin-top:0;">
          From the "Help us share and improve Edusim" popup, last <?= $days ?> days, newest first.
          Each is also emailed to <?= e(EWD_FEEDBACK_TO) ?>; one marked <strong>not emailed</strong>
          was refused by the server's mail system.
          <a href="admin.php?view=feedback">Delete messages →</a>
        </p>
        <?php if (!$feedback): ?>
          <p class="hint">No feedback in the last <?= $days ?> days.</p>
        <?php else: ?>
          <?php foreach ($feedback as $m): ?>
            <article class="side-card" style="margin:0 0 12px;padding:14px 16px;">
              <p class="hint" style="margin:0 0 6px;">
                #<?= (int)$m['id'] ?> · <?= e($m['created_at']) ?> UTC · <?= e($m['page'] ?: '/') ?>
                <?php $labels = ewd_feedback_topic_labels((string)$m['topics']); if ($labels !== ''): ?> · <?= e($labels) ?><?php endif; ?>
                · <?= (int)$m['mailed'] ? 'emailed' : '<strong>not emailed</strong>' ?>
              </p>
              <div style="white-space:pre-wrap;"><?= e($m['message']) ?></div>
              <?php if ($m['email'] !== ''): ?>
                <p style="margin:8px 0 0;">
                  Reply to <a href="<?= e('mailto:' . $m['email']) ?>"><?= e($m['email']) ?></a> (said they are 18 or older)
                </p>
              <?php endif; ?>
            </article>
          <?php endforeach; ?>
        <?php endif; ?>
      </div>

      <aside>
        <div class="side-card">
          <h3>Where they came from</h3>
          <?php if (!$refs): ?>
            <p class="hint" style="margin:0;">
              No referrals yet. Everything so far arrived directly — typed, bookmarked, or
              from a link in an app that strips the referrer, which most chat and email
              clients do.
            </p>
          <?php else: ?>
            <ul class="meta-list">
              <?php foreach ($refs as $r): ?>
                <li><span class="k"><?= e($r['referrer']) ?></span><span class="v"><?= number_format((int)$r['hits']) ?></span></li>
              <?php endforeach; ?>
            </ul>
          <?php endif; ?>
        </div>

        <div class="side-card">
          <h3>What these mean</h3>
          <ul class="meta-list">
            <li><span class="k">Visit</span><span class="v">One browser session</span></li>
            <li><span class="k">Page view</span><span class="v">One page opened</span></li>
            <li><span class="k">App</span><span class="v">Reached Edusim itself</span></li>
            <li><span class="k">Built</span><span class="v">Placed something in a world</span></li>
          </ul>
          <p class="hint" style="margin:12px 0 0;">
            A visit is counted once per browser session and never linked to another one.
            There is no way to tell from this data whether two visits were the same person,
            and that is deliberate.
          </p>
        </div>

        <div class="side-card">
          <h3>Teacher tools</h3>
          <p class="hint" style="margin:0;">
            <a href="admin.php">Approve, hide and remove shared worlds →</a>
          </p>
          <p class="hint" style="margin:8px 0 0;">
            <a href="#feedback">Website feedback (<?= count($feedback) ?> in <?= $days ?> days) ↓</a>
          </p>
        </div>
      </aside>
    </div>

  </div>
</main>

<?php ewd_footer(); ?>
