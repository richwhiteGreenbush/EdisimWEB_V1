<?php
declare(strict_types=1);

/*
 * The numbers stats.php shows, as JSON, for the Inventorium Labs admin hub
 * (inventoriumlabs.com/admin/), which lives on a different hosting account and so cannot open
 * stats.sqlite itself. Read-only: nothing here writes, and nothing here is new data -- every
 * figure is an aggregate this site already keeps (lib/stats.php), plus row COUNTS from the
 * world galleries, the website feedback box and the two Wonderhall museums.
 *
 * WHAT IT NEVER SENDS: a world's file, a feedback message or email, a museum exhibit's text, a
 * client error's text, or any hash. Counts and closed-list labels only. Gallery world titles are
 * the one string that crosses, and they are already public on the gallery.
 *
 * AUTH: a bearer token, compared with hash_equals. The token is EWD_STATS_EXPORT_TOKEN (set it in
 * lib/config.local.php) or the first line of data/stats-export.token. With neither, this file
 * answers 404 as if it were not here, so deploying it changes nothing until a token is set.
 *
 *   GET /worlds/stats-export.php?days=30     Authorization: Bearer <token>
 */

require_once __DIR__ . '/lib/config.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/stats.php';
require_once __DIR__ . '/lib/feedback.php';

function ewd_export_out(int $status, array $body): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex');
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function ewd_export_token(): string
{
    if (defined('EWD_STATS_EXPORT_TOKEN') && is_string(EWD_STATS_EXPORT_TOKEN)) {
        return trim(EWD_STATS_EXPORT_TOKEN);
    }
    $file = EWD_DATA_DIR . '/stats-export.token';
    if (is_file($file)) {
        return trim((string)strtok((string)file_get_contents($file), "\n"));
    }
    return '';
}

$token = ewd_export_token();
if (strlen($token) < 24) {
    ewd_export_out(404, ['error' => 'not found']);
}
$auth = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
$given = preg_match('/^Bearer\s+(\S+)$/i', $auth, $m) ? $m[1] : (string)($_SERVER['HTTP_X_IL_TOKEN'] ?? '');
if ($given === '' || !hash_equals($token, $given)) {
    usleep(300000);
    ewd_export_out(401, ['error' => 'unauthorised']);
}
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    ewd_export_out(405, ['error' => 'GET only']);
}

$days = (int)($_GET['days'] ?? 30);
if (!in_array($days, [7, 30, 90, 365], true)) {
    $days = 30;
}
$from = gmdate('Y-m-d', time() - $days * 86400);
$prev = gmdate('Y-m-d', time() - 2 * $days * 86400);

/** Run $fn, and on any failure put the message in $errors under $key and return $fallback. */
$errors = [];
$safe = static function (string $key, callable $fn, $fallback = null) use (&$errors) {
    try {
        return $fn();
    } catch (Throwable $e) {
        $errors[$key] = $e->getMessage();
        return $fallback;
    }
};

// ---- Traffic -------------------------------------------------------------------------------
$traffic = $safe('traffic', static function () use ($days, $from, $prev): array {
    $db = ewd_stats_db();
    $before = array_fill_keys(ewd_stats_kinds(), 0);
    $q = $db->prepare('SELECT kind, SUM(hits) AS hits FROM page_hits WHERE day >= ? AND day < ? GROUP BY kind');
    $q->execute([$prev, $from]);
    foreach ($q->fetchAll() as $r) {
        $before[$r['kind']] = (int)$r['hits'];
    }
    $daily = [];
    foreach (ewd_stats_daily($days) as $day => $kinds) {
        $daily[] = ['day' => $day] + array_map('intval', $kinds);
    }
    usort($daily, static fn ($a, $b) => strcmp($a['day'], $b['day']));
    return [
        'totals'    => ewd_stats_totals($days),
        'before'    => $before,
        'daily'     => $daily,
        'top_pages' => array_map(static fn ($r) => ['path' => $r['path'], 'hits' => (int)$r['hits']], ewd_stats_top_paths($days, 'page', 40)),
        'entry'     => array_map(static fn ($r) => ['path' => $r['path'], 'hits' => (int)$r['hits']], ewd_stats_top_paths($days, 'visit', 20)),
        'referrers' => array_map(static fn ($r) => ['host' => $r['referrer'], 'hits' => (int)$r['hits']], ewd_stats_referrers($days, 30)),
    ];
}, []);

// ---- The three apps ------------------------------------------------------------------------
$apps = $safe('apps', static function () use ($days): array {
    $out = [];
    foreach (ewd_stats_app_overview($days) as $path => $row) {
        $out[] = ['path' => $path] + $row;
    }
    return $out;
}, []);

// ---- Build & Code detail -------------------------------------------------------------------
$builds = $safe('builds', static function () use ($from): array {
    $db = ewd_stats_db();
    $q = $db->prepare('SELECT world, object, program, SUM(hits) AS hits FROM build_counts WHERE day >= ? GROUP BY world, object, program');
    $q->execute([$from]);
    $rows = $q->fetchAll();
    $titles = ewd_stats_gallery_titles(['x' => $rows]);
    $objects = $worlds = $programs = [];
    $placed = $programmed = 0;
    foreach ($rows as $r) {
        $n = (int)$r['hits'];
        if ($r['program'] === '') {
            $placed += $n;
            $o = ewd_stats_object_label((string)$r['object']);
            $objects[$o] = ($objects[$o] ?? 0) + $n;
        } else {
            $programmed += $n;
            $p = ewd_stats_program_label((string)$r['program']);
            $programs[$p] = ($programs[$p] ?? 0) + $n;
        }
        $w = ewd_stats_world_label((string)$r['world'], $titles);
        $worlds[$w] = ($worlds[$w] ?? 0) + $n;
    }
    $top = static function (array $m, int $n): array {
        arsort($m);
        $out = [];
        foreach (array_slice($m, 0, $n, true) as $label => $hits) {
            $out[] = ['label' => (string)$label, 'hits' => $hits];
        }
        return $out;
    };
    return ['placed' => $placed, 'programmed' => $programmed,
            'objects' => $top($objects, 25), 'worlds' => $top($worlds, 25), 'programs' => $top($programs, 20)];
}, []);

// ---- Edusim Stages -------------------------------------------------------------------------
$stages = $safe('stages', static function () use ($days): array {
    $all = ewd_stats_stages($days);
    $vocab = ewd_stats_vocab();
    $byApp = [];
    foreach ($all as $app => $events) {
        foreach ($events as $event => $items) {
            $byApp[$app][$event] = array_sum($items);
        }
    }
    $st = $all['stages'] ?? [];
    $label = static fn (string $id): string => (string)($vocab['stages_projects'][$id] ?? $id);
    $list = static function (array $items, callable $name, int $n): array {
        arsort($items);
        $out = [];
        foreach (array_slice($items, 0, $n, true) as $k => $v) {
            $out[] = ['label' => $name((string)$k), 'hits' => (int)$v];
        }
        return $out;
    };
    return [
        'by_app'   => $byApp,
        'opened'   => $list($st['opened'] ?? [], $label, 20),
        'flag'     => $list($st['flag'] ?? [], $label, 20),
        'blocks'   => $list($st['block'] ?? [], static fn ($k) => $k, 25),
        'to3d'     => $list($st['to3d'] ?? [], static fn ($k) => $k, 6),
    ];
}, []);

// ---- Galleries (row counts; titles are public) ---------------------------------------------
$galleryStats = static function (PDO $db) use ($from): array {
    $s = $db->query("SELECT COUNT(*) AS total,
            SUM(status = 'published') AS published, SUM(status = 'pending') AS pending, SUM(status = 'hidden') AS hidden,
            COALESCE(SUM(downloads), 0) AS downloads, COALESCE(SUM(views), 0) AS views FROM worlds")->fetch();
    $n = $db->prepare('SELECT COUNT(*) FROM worlds WHERE created_at >= ?');
    $n->execute([$from]);
    $top = $db->query("SELECT id, title, views, downloads, created_at FROM worlds WHERE status = 'published'
                        ORDER BY views DESC LIMIT 10")->fetchAll();
    $daily = $db->prepare('SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS n FROM worlds WHERE created_at >= ? GROUP BY day ORDER BY day');
    $daily->execute([$from]);
    return [
        'total' => (int)$s['total'], 'published' => (int)$s['published'], 'pending' => (int)$s['pending'],
        'hidden' => (int)$s['hidden'], 'downloads' => (int)$s['downloads'], 'views' => (int)$s['views'],
        'new' => (int)$n->fetchColumn(),
        'daily_new' => array_map(static fn ($r) => ['day' => $r['day'], 'n' => (int)$r['n']], $daily->fetchAll()),
        'top' => array_map(static fn ($r) => ['id' => (int)$r['id'], 'title' => (string)$r['title'], 'views' => (int)$r['views'],
                                             'downloads' => (int)$r['downloads'], 'created' => substr((string)$r['created_at'], 0, 10)], $top),
    ];
};
$openSqlite = static function (string $file): PDO {
    if (!is_file($file)) {
        throw new RuntimeException('not found: ' . basename(dirname($file)) . '/' . basename($file));
    }
    $pdo = new PDO('sqlite:' . $file, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $pdo->exec('PRAGMA busy_timeout = 3000');
    return $pdo;
};
$galleries = [
    'worlds' => $safe('gallery', static fn () => $galleryStats(ewd_db())),
    'hifi'   => $safe('hifi_gallery', static function () use ($galleryStats, $openSqlite) {
        // /hifiworlds/ beside /worlds/ on the server; EdusimHiFiWorldDatabase/ beside this folder in the repo.
        foreach ([dirname(EWD_ROOT) . '/hifiworlds/data/worlds.sqlite', dirname(EWD_ROOT) . '/EdusimHiFiWorldDatabase/data/worlds.sqlite'] as $f) {
            if (is_file($f)) {
                return $galleryStats($openSqlite($f));
            }
        }
        throw new RuntimeException('HiFi gallery database not found');
    }),
];

// ---- Website feedback box (counts and topics only; never the messages or emails) -----------
$feedback = $safe('feedback', static function () use ($days): array {
    $rows = ewd_feedback_since($days, 5000);
    $topics = [];
    $adult = 0;
    foreach ($rows as $r) {
        $adult += (int)($r['adult'] ?? 0);
        foreach (array_filter(explode(',', (string)($r['topics'] ?? ''))) as $t) {
            $l = EWD_FEEDBACK_TOPICS[$t] ?? $t;
            $topics[$l] = ($topics[$l] ?? 0) + 1;
        }
    }
    arsort($topics);
    return ['messages' => count($rows), 'from_adults' => $adult, 'topics' => $topics];
}, []);

// ---- Wonderhalls ---------------------------------------------------------------------------
// Their pages load /assets/edusim-analytics.js, so their traffic is already in stats.sqlite
// under /wonderhalls/. Each museum's own database (exhibits, lessons, votes) sits outside the
// docroot in <home>/wonderhalls-api/<slug>/data/ on the server (deploy.sh).
$whTraffic = $safe('wonderhalls_traffic', static function () use ($from, $prev): array {
    $db = ewd_stats_db();
    $q = $db->prepare("SELECT kind, SUM(hits) FROM page_hits WHERE path LIKE '/wonderhalls/%' AND day >= ? AND day < ? GROUP BY kind");
    $sum = static function (string $a, string $b) use ($q): array {
        $q->execute([$a, $b]);
        return array_map('intval', $q->fetchAll(PDO::FETCH_KEY_PAIR));
    };
    $d = $db->prepare("SELECT day, kind, SUM(hits) AS hits FROM page_hits WHERE path LIKE '/wonderhalls/%' AND day >= ? GROUP BY day, kind ORDER BY day");
    $d->execute([$from]);
    $daily = [];
    foreach ($d->fetchAll() as $r) {
        $daily[$r['day']]['day'] = $r['day'];
        $daily[$r['day']][$r['kind']] = (int)$r['hits'];
    }
    $p = $db->prepare("SELECT path, SUM(hits) AS hits FROM page_hits WHERE path LIKE '/wonderhalls/%' AND kind = 'page' AND day >= ?
                        GROUP BY path ORDER BY hits DESC LIMIT 20");
    $p->execute([$from]);
    $r = $db->prepare("SELECT referrer, SUM(hits) AS hits FROM page_hits WHERE path LIKE '/wonderhalls/%' AND referrer != '' AND day >= ?
                        GROUP BY referrer ORDER BY hits DESC LIMIT 15");
    $r->execute([$from]);
    return [
        'totals' => $sum($from, '9999'), 'before' => $sum($prev, $from), 'daily' => array_values($daily),
        'top_pages' => array_map(static fn ($x) => ['path' => $x['path'], 'hits' => (int)$x['hits']], $p->fetchAll()),
        'referrers' => array_map(static fn ($x) => ['host' => $x['referrer'], 'hits' => (int)$x['hits']], $r->fetchAll()),
    ];
}, []);

$home = dirname((string)(realpath((string)($_SERVER['DOCUMENT_ROOT'] ?? '')) ?: EWD_ROOT), 2);
$museums = [];
foreach (['natural-history' => ['Natural History Museum', 'NaturalHistoryMuseum'], 'air-and-space' => ['Air and Space Museum', 'AirandSpaceMuseum']] as $slug => [$name, $repoDir]) {
    $museums[] = ['slug' => $slug, 'name' => $name] + (array)$safe('museum_' . $slug, static function () use ($slug, $repoDir, $home, $from, $openSqlite): array {
        $candidates = [
            $home . '/wonderhalls-api/' . $slug . '/data/museum.sqlite',
            dirname(EWD_ROOT) . '/WonderHalls/' . $repoDir . '/api/data/museum.sqlite',
        ];
        $file = '';
        foreach ($candidates as $c) {
            if (is_file($c)) {
                $file = $c;
                break;
            }
        }
        if ($file === '') {
            throw new RuntimeException('museum database not found');
        }
        $db = $openSqlite($file);
        $ex = $db->query("SELECT COUNT(*) AS total, SUM(status = 'visible') AS visible, SUM(status = 'hidden') AS hidden,
                                 SUM(status = 'deleted') AS deleted, SUM(parent_id IS NOT NULL) AS remixes FROM exhibits")->fetch();
        $newEx = $db->prepare('SELECT COUNT(*) FROM exhibits WHERE created_at >= ?');
        $newEx->execute([$from]);
        $les = $db->prepare('SELECT COUNT(*) AS total, SUM(created_at >= ?) AS new FROM lessons');
        $les->execute([$from]);
        $lessons = $les->fetch();
        $round = (string)($db->query('SELECT round FROM votes ORDER BY updated_at DESC LIMIT 1')->fetchColumn() ?: '');
        $tally = [];
        if ($round !== '') {
            $t = $db->prepare('SELECT candidate, COUNT(*) AS n FROM votes WHERE round = ? GROUP BY candidate ORDER BY n DESC');
            $t->execute([$round]);
            foreach ($t->fetchAll() as $row) {
                $tally[] = ['label' => (string)$row['candidate'], 'hits' => (int)$row['n']];
            }
        }
        $err = $db->query('SELECT COUNT(*) AS distinct_errors, COALESCE(SUM(count), 0) AS total, MAX(last_seen) AS last_seen FROM client_errors')->fetch();
        return [
            'ok' => true,
            'exhibits' => ['total' => (int)$ex['total'], 'visible' => (int)$ex['visible'], 'hidden' => (int)$ex['hidden'],
                           'deleted' => (int)$ex['deleted'], 'remixes' => (int)$ex['remixes'], 'new' => (int)$newEx->fetchColumn()],
            'lessons' => ['total' => (int)$lessons['total'], 'new' => (int)$lessons['new']],
            'reports' => (int)$db->query('SELECT COUNT(*) FROM reports')->fetchColumn(),
            'votes' => ['round' => $round, 'total' => array_sum(array_column($tally, 'hits')), 'tally' => $tally],
            'errors' => ['distinct' => (int)$err['distinct_errors'], 'total' => (int)$err['total'], 'last_seen' => (string)($err['last_seen'] ?? '')],
        ];
    }, ['ok' => false]);
}

ewd_export_out(200, [
    'version'      => 1,
    'source'       => 'edusim',
    'generated_at' => gmdate('c'),
    'days'         => $days,
    'traffic'      => $traffic,
    'apps'         => $apps,
    'builds'       => $builds,
    'stages'       => $stages,
    'galleries'    => $galleries,
    'feedback'     => $feedback,
    'wonderhalls'  => ['traffic' => $whTraffic, 'museums' => $museums],
    'errors'       => $errors,
    'php'          => PHP_VERSION,
]);
