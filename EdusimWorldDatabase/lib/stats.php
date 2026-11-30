<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

/*
 * Edusim — first-party page counting, stored as AGGREGATES ONLY.
 *
 * The counterpart to docs/assets/edusim-analytics.js. See the long note at the top of
 * that file for why this site counts its own traffic instead of loading somebody else's
 * script; this file is the half that has to be true for the claim to hold.
 *
 * THE TABLE IS THE PRIVACY GUARANTEE, and that is the whole design. There is no event
 * row, no session row, no visitor row and no IP column anywhere below — the only thing
 * a request can do is add 1 to a counter keyed by (day, kind, path, referrer host).
 * That shape cannot be de-anonymised later by anyone, including us: given the finished
 * table there is no query that reconstructs who read what in which order, because the
 * ordering was never written down. A schema that stores events and promises not to look
 * at them is a promise; a schema with nowhere to put an event is a fact.
 *
 * IT IS A SEPARATE SQLITE FILE FROM THE WORLD GALLERY, deliberately. This is the only
 * endpoint in the app that any visitor can write to without a form, a CSRF token or a
 * rate limit, so it is the one an abusive script would reach for. Pointed at
 * worlds.sqlite, a flood would contend for write locks with — and could bloat the file
 * holding — every world a student has ever shared. Pointed at its own file, the worst
 * available outcome is a fat stats table and a `rm`.
 */

ewd_define('EWD_STATS_DB_FILE', EWD_DATA_DIR . '/stats.sqlite');

// Distinct referrer hosts accepted per day before everything else is bucketed as
// 'other'. Referrer is the one dimension a client controls freely, so it is the one
// that can grow the table without bound: (day, kind, path) are all small closed sets,
// but a script can invent a new hostname on every request. Past this many the counts
// stay correct and only the attribution blurs, which is the right thing to lose.
ewd_define('EWD_STATS_MAX_REFERRERS_PER_DAY', 400);

// The same idea for build detail. Every word in a row is off a fixed list, but a script can
// still invent a new ORDER of them on every request, so past this many rows in a day the
// counts keep landing and the new ones read `other`.
ewd_define('EWD_STATS_MAX_BUILD_ROWS_PER_DAY', 1500);

// Longer than any signature src/BuildStats.js writes, whose block count it caps.
ewd_define('EWD_STATS_MAX_PROGRAM_LENGTH', 700);
// The same cap for the Edusim Stages counters below.
ewd_define('EWD_STATS_MAX_STAGES_ROWS_PER_DAY', 1500);

function ewd_stats_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    if (!is_dir(EWD_DATA_DIR) && !@mkdir(EWD_DATA_DIR, 0775, true) && !is_dir(EWD_DATA_DIR)) {
        throw new RuntimeException('Cannot create directory: ' . EWD_DATA_DIR);
    }

    $pdo = new PDO('sqlite:' . EWD_STATS_DB_FILE, null, null, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    $pdo->exec('PRAGMA journal_mode = WAL');
    $pdo->exec('PRAGMA busy_timeout = 3000');
    // NORMAL rather than FULL: a counter is allowed to lose the last few increments to a
    // power cut. Paying a full fsync per page view for data of this consequence would be
    // the most expensive thing on the server.
    $pdo->exec('PRAGMA synchronous = NORMAL');

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS page_hits (
            day      TEXT    NOT NULL,   -- UTC date, YYYY-MM-DD
            kind     TEXT    NOT NULL,   -- visit | page | app | built
            path     TEXT    NOT NULL,
            referrer TEXT    NOT NULL DEFAULT "",
            hits     INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (day, kind, path, referrer)
         ) WITHOUT ROWID'
    );
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_page_hits_day ON page_hits (day)');
    // The detail under `built`. Same shape, same guarantee: a counter and nothing else.
    // `program` is '' on a row that counts an object being placed.
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS build_counts (
            day     TEXT    NOT NULL,   -- UTC date, YYYY-MM-DD
            world   TEXT    NOT NULL,
            object  TEXT    NOT NULL,
            program TEXT    NOT NULL DEFAULT "",
            hits    INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (day, world, object, program)
         ) WITHOUT ROWID'
    );

    // Edusim Stages, and Stages inside the 3D apps (per Rich, 2026-11-29). Same shape, same
    // guarantee: a counter keyed by four words, each off a fixed list (ewd_stats_clean_stages()).
    // `app` is which app counted it: stages | 3d | hifi.
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS stages_counts (
            day   TEXT    NOT NULL,   -- UTC date, YYYY-MM-DD
            app   TEXT    NOT NULL,
            event TEXT    NOT NULL,
            item  TEXT    NOT NULL,
            hits  INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (day, app, event, item)
         ) WITHOUT ROWID'
    );
    return $pdo;
}

/**
 * The four things worth counting, and nothing else.
 *
 * `visit`  — one per browser session, whatever it then reads. The denominator.
 * `page`   — one per page view. Which pages are pulling their weight.
 * `app`    — a session that got as far as opening the app. The activation event the
 *            marketing plan's first metric is defined against.
 * `built`  — a session that placed something in the world. The one that separates
 *            somebody who looked from somebody who used it.
 *
 * A closed list rather than a free string: an open `kind` is an open column, and an
 * open column is a place a future feature quietly starts storing something personal.
 */
function ewd_stats_kinds(): array
{
    return ['visit', 'page', 'app', 'built'];
}

/**
 * Normalise a client-supplied path to something safe to key a row on.
 *
 * A query string is dropped entirely and never stored. That is not tidiness: the app is
 * opened as `/app/?world=24`, and a world id is the least of what a URL on this site can
 * carry — the gallery's own manage-key links put a delete key in the query string. A
 * counter has no business holding either.
 */
function ewd_stats_path(string $raw): string
{
    $raw = trim($raw);
    if ($raw === '') {
        return '/';
    }
    $cut = strcspn($raw, '?#');
    $raw = substr($raw, 0, $cut);
    if ($raw === '' || $raw[0] !== '/') {
        $raw = '/' . $raw;
    }
    // Anything outside this set is not a path this site serves, so it is either a bug or
    // somebody probing. Collapsing rather than rejecting keeps one bad request from
    // discarding a legitimate count that arrived in the same body.
    $raw = preg_replace('#[^A-Za-z0-9/._~-]#', '', $raw) ?? '/';
    $raw = preg_replace('#/{2,}#', '/', $raw) ?? '/';
    return substr($raw, 0, 120);
}

/** A referrer is reduced to a bare hostname; the client already did this, and the
 *  server does not trust it to have. */
function ewd_stats_referrer(string $raw): string
{
    $raw = strtolower(trim($raw));
    if ($raw === '') {
        return '';
    }
    if (!preg_match('/^[a-z0-9.-]{1,80}$/', $raw)) {
        return 'other';
    }
    return $raw;
}

function ewd_stats_record(string $kind, string $path, string $referrer): void
{
    if (!in_array($kind, ewd_stats_kinds(), true)) {
        return;
    }

    $db  = ewd_stats_db();
    $day = gmdate('Y-m-d');
    $ref = ewd_stats_referrer($referrer);

    // The referrer cap. Checked only when there IS a referrer, so the ordinary case —
    // direct traffic, which is most of it — costs no extra query at all.
    if ($ref !== '' && $ref !== 'other') {
        $seen = $db->prepare('SELECT 1 FROM page_hits WHERE day = ? AND referrer = ? LIMIT 1');
        $seen->execute([$day, $ref]);
        if (!$seen->fetchColumn()) {
            $count = $db->prepare('SELECT COUNT(DISTINCT referrer) FROM page_hits WHERE day = ? AND referrer != ""');
            $count->execute([$day]);
            if ((int)$count->fetchColumn() >= EWD_STATS_MAX_REFERRERS_PER_DAY) {
                $ref = 'other';
            }
        }
    }

    $sql = 'INSERT INTO page_hits (day, kind, path, referrer, hits) VALUES (?, ?, ?, ?, 1)
            ON CONFLICT (day, kind, path, referrer) DO UPDATE SET hits = hits + 1';
    $db->prepare($sql)->execute([$day, $kind, ewd_stats_path($path), $ref]);
}

/*
 * BUILD DETAIL: which world, which kind of object, what a program is made of.
 *
 * THE SERVER DOES NOT TRUST THE CLIENT TO HAVE LEFT OUT WHAT A STUDENT WROTE. Nothing below
 * stores a client's string: each value is checked against lib/stats-vocab.php, generated from
 * the app's own tables, and anything not on it becomes `other`. So a program's say text, its
 * numbers or its source cannot land here even from a modified client, because there is no
 * accepted value that could hold them. A gallery id is the one number kept, and it is public.
 */
function ewd_stats_build_kinds(): array
{
    return ['placed', 'programmed'];
}

function ewd_stats_vocab(): array
{
    static $vocab = null;
    if ($vocab === null) {
        $raw = require __DIR__ . '/stats-vocab.php';
        $vocab = [
            'words'   => array_flip($raw['words']),
            'shapes'  => array_flip($raw['shapes']),
            'props'   => array_flip($raw['props']),
            'catalog' => array_flip($raw['catalog'] ?? []),
            'presets' => $raw['presets'],
            'stages_projects' => $raw['stages_projects'] ?? [],
            'stages_blocks'   => $raw['stages_blocks'] ?? [],
        ];
    }
    return $vocab;
}

function ewd_stats_clean_world(string $raw): string
{
    if (in_array($raw, ['file', 'cleared', 'unknown'], true)) {
        return $raw;
    }
    if (preg_match('/^gallery:([1-9][0-9]{0,8})$/', $raw)) {
        return $raw;
    }
    if (str_starts_with($raw, 'preset:') && isset(ewd_stats_vocab()['presets'][substr($raw, 7)])) {
        return $raw;
    }
    return 'other';
}

function ewd_stats_clean_object(string $raw): string
{
    $kinds = ['model', 'built-model', 'image', 'gif', 'balloon', 'light-orb', 'web-browser',
              'startup-library', 'startup-tree', 'startup-billboard', 'startup-llama', 'stages-project'];
    if (in_array($raw, $kinds, true)) {
        return $raw;
    }
    $vocab = ewd_stats_vocab();
    if (str_starts_with($raw, 'shape:') && isset($vocab['shapes'][substr($raw, 6)])) {
        return $raw;
    }
    if (str_starts_with($raw, 'prop:') && isset($vocab['props'][substr($raw, 5)])) {
        return $raw;
    }
    if (str_starts_with($raw, 'catalog:') && isset($vocab['catalog'][substr($raw, 8)])) {
        return $raw;
    }
    return 'other';
}

function ewd_stats_clean_program(string $raw): string
{
    if ($raw === '' || strlen($raw) > EWD_STATS_MAX_PROGRAM_LENGTH) {
        return 'other';
    }
    if (!preg_match('/^(js:)?[A-Za-z(),.]*$/', $raw)) {
        return 'other';
    }
    $js   = str_starts_with($raw, 'js:');
    $body = $js ? substr($raw, 3) : $raw;
    $body = preg_replace_callback('/[A-Za-z]+/', static function (array $m): string {
        return isset(ewd_stats_vocab()['words'][$m[0]]) ? $m[0] : 'other';
    }, $body) ?? 'other';
    return ($js ? 'js:' : '') . $body;
}

function ewd_stats_record_build(string $kind, string $world, string $object, string $program): void
{
    if (!in_array($kind, ewd_stats_build_kinds(), true)) {
        return;
    }

    $world   = ewd_stats_clean_world($world);
    $object  = ewd_stats_clean_object($object);
    $program = $kind === 'programmed' ? ewd_stats_clean_program($program) : '';

    $db  = ewd_stats_db();
    $day = gmdate('Y-m-d');

    $seen = $db->prepare('SELECT 1 FROM build_counts WHERE day = ? AND world = ? AND object = ? AND program = ?');
    $seen->execute([$day, $world, $object, $program]);
    if (!$seen->fetchColumn()) {
        $rows = $db->prepare('SELECT COUNT(*) FROM build_counts WHERE day = ?');
        $rows->execute([$day]);
        if ((int)$rows->fetchColumn() >= EWD_STATS_MAX_BUILD_ROWS_PER_DAY) {
            $world   = 'other';
            $object  = 'other';
            $program = $program === '' ? '' : 'other';
        }
    }

    $sql = 'INSERT INTO build_counts (day, world, object, program, hits) VALUES (?, ?, ?, ?, 1)
            ON CONFLICT (day, world, object, program) DO UPDATE SET hits = hits + 1';
    $db->prepare($sql)->execute([$day, $world, $object, $program]);
}

/** Build detail for the last $days days: day => list of rows, busiest first. */
function ewd_stats_build_days(int $days = 30): array
{
    $db = ewd_stats_db();
    $from = gmdate('Y-m-d', time() - max(1, $days) * 86400);
    $rows = $db->prepare(
        'SELECT day, world, object, program, hits FROM build_counts WHERE day >= ?
          ORDER BY day DESC, hits DESC, world, object, program'
    );
    $rows->execute([$from]);

    $out = [];
    foreach ($rows->fetchAll() as $r) {
        $out[$r['day']][] = $r;
    }
    return $out;
}

/** The titles of the gallery worlds these rows name, read only when somebody opens the page.
 *  An empty result is fine: a row then reads "World #44" rather than breaking the page. */
function ewd_stats_gallery_titles(array $buildDays): array
{
    $ids = [];
    foreach ($buildDays as $rows) {
        foreach ($rows as $r) {
            if (str_starts_with((string)$r['world'], 'gallery:')) {
                $ids[(int)substr((string)$r['world'], 8)] = true;
            }
        }
    }
    if (!$ids) {
        return [];
    }
    try {
        $marks = implode(',', array_fill(0, count($ids), '?'));
        $query = ewd_db()->prepare("SELECT id, title FROM worlds WHERE id IN ($marks)");
        $query->execute(array_keys($ids));
        $titles = [];
        foreach ($query->fetchAll() as $row) {
            $titles[(int)$row['id']] = (string)$row['title'];
        }
        return $titles;
    } catch (Throwable $e) {
        return [];
    }
}

function ewd_stats_world_label(string $world, array $titles): string
{
    if (str_starts_with($world, 'gallery:')) {
        $id = (int)substr($world, 8);
        return $titles[$id] ?? ('World #' . $id);
    }
    if (str_starts_with($world, 'preset:')) {
        return ewd_stats_vocab()['presets'][substr($world, 7)] ?? substr($world, 7);
    }
    return [
        'file'    => 'A world file',
        'cleared' => 'A cleared world',
        'unknown' => 'Saved in the browser',
    ][$world] ?? 'Other';
}

function ewd_stats_object_label(string $object): string
{
    if (str_starts_with($object, 'shape:')) {
        return ucfirst(substr($object, 6));
    }
    if (str_starts_with($object, 'prop:')) {
        return 'World object: ' . substr($object, 5);
    }
    if (str_starts_with($object, 'catalog:')) {
        return 'Model Database: ' . substr($object, 8);
    }
    return [
        'model'             => 'Imported 3D model',
        'built-model'       => 'Rendered model',
        'image'             => 'Image',
        'gif'               => 'Animated GIF',
        'balloon'           => 'Drawn balloon',
        'light-orb'         => 'Light orb',
        'web-browser'       => 'Browser panel',
        'startup-library'   => 'World object: little library',
        'startup-tree'      => 'World object: maple tree',
        'startup-billboard' => 'World object: billboard',
        'startup-llama'     => 'World object: llama',
        'stages-project'    => 'Edusim Stages project',
    ][$object] ?? 'Other';
}

/** Reads a signature back for a person: blocks as written, JavaScript as a list of calls. */
function ewd_stats_program_label(string $program): string
{
    if (str_starts_with($program, 'js:')) {
        $calls = substr($program, 3);
        return $calls === '' ? 'JavaScript, no Edusim commands' : 'JavaScript: ' . str_replace(',', ', ', $calls);
    }
    return $program === 'other' ? 'Other' : 'Blocks: ' . str_replace(',', ', ', $program);
}

/** Totals per kind for the last $days days, newest day first. */
function ewd_stats_daily(int $days = 30): array
{
    $db = ewd_stats_db();
    $from = gmdate('Y-m-d', time() - max(1, $days) * 86400);
    $rows = $db->prepare(
        'SELECT day, kind, SUM(hits) AS hits FROM page_hits WHERE day >= ? GROUP BY day, kind ORDER BY day DESC'
    );
    $rows->execute([$from]);

    $out = [];
    foreach ($rows->fetchAll() as $r) {
        $out[$r['day']][$r['kind']] = (int)$r['hits'];
    }
    return $out;
}

/** The busiest paths over the last $days days, for one kind. */
function ewd_stats_top_paths(int $days = 30, string $kind = 'page', int $limit = 40): array
{
    $db = ewd_stats_db();
    $from = gmdate('Y-m-d', time() - max(1, $days) * 86400);
    $rows = $db->prepare(
        'SELECT path, SUM(hits) AS hits FROM page_hits
          WHERE day >= ? AND kind = ? GROUP BY path ORDER BY hits DESC LIMIT ?'
    );
    $rows->execute([$from, $kind, max(1, $limit)]);
    return $rows->fetchAll();
}

/** Referring hosts over the last $days days. Direct traffic (no referrer) is excluded
 *  rather than shown as a blank row -- it is the majority and would swamp the list. */
function ewd_stats_referrers(int $days = 30, int $limit = 30): array
{
    $db = ewd_stats_db();
    $from = gmdate('Y-m-d', time() - max(1, $days) * 86400);
    $rows = $db->prepare(
        'SELECT referrer, SUM(hits) AS hits FROM page_hits
          WHERE day >= ? AND referrer != "" GROUP BY referrer ORDER BY hits DESC LIMIT ?'
    );
    $rows->execute([$from, max(1, $limit)]);
    return $rows->fetchAll();
}

/** Totals per kind over the window, which is what the six headline numbers are built
 *  from. */
function ewd_stats_totals(int $days = 30): array
{
    $db = ewd_stats_db();
    $from = gmdate('Y-m-d', time() - max(1, $days) * 86400);
    $rows = $db->prepare('SELECT kind, SUM(hits) AS hits FROM page_hits WHERE day >= ? GROUP BY kind');
    $rows->execute([$from]);

    $out = array_fill_keys(ewd_stats_kinds(), 0);
    foreach ($rows->fetchAll() as $r) {
        $out[$r['kind']] = (int)$r['hits'];
    }
    return $out;
}

/*
 * ---------------------------------------------------------------------------------------
 * EDUSIM STAGES (per Rich, 2026-11-29)
 *
 * What a session did in Edusim Stages, and with stages in the 3D apps, as (day, app, event,
 * item) counters. Each browser session counts a given (event, item) once (Stages/src/stats.js
 * and src/BuildStats.js), so a number is "sessions that did this", never "times".
 *
 *   opened   item: an official project id, or new | file | shared | from-3d | resumed
 *   created  item: blank   -- a new project that got its first change
 *   edited   item: an official project id (a remix), or own
 *   flag     item: an official project id, own or blank -- the green flag was pressed
 *   block    item: a Stages block type, from the scripts when the flag was pressed
 *   to3d     item: <layout>-<size>, e.g. set-life -- Convert to 3D World
 *   back3d   item: app | hifi -- Back to 3D world
 *   in3d     item: intro:<world key> | project | played-intro | played-project |
 *                  edit-intro | edit-project | converted-<layout>-<size>   (the 3D apps)
 *
 * Every word is checked against a fixed list (lib/stats-vocab.php, generated from the code by
 * tools/build-stats-vocab.mjs); anything else is stored as `other`. No project text, title,
 * sprite name or script is ever sent: a block TYPE is a word from the block table.
 * ---------------------------------------------------------------------------------------
 */

function ewd_stats_stages_apps(): array
{
    return ['stages', '3d', 'hifi'];
}

function ewd_stats_stages_events(): array
{
    return ['opened', 'created', 'edited', 'flag', 'block', 'to3d', 'back3d', 'in3d'];
}

function ewd_stats_stages_layouts(): array
{
    $out = [];
    foreach (['set', 'board'] as $layout) {
        foreach (['small', 'life', 'huge'] as $size) {
            $out[] = $layout . '-' . $size;
        }
    }
    return $out;
}

/** An item for an event, or 'other' if it is not on that event's list. */
function ewd_stats_clean_stages(string $event, string $item): string
{
    $v = ewd_stats_vocab();
    $project = isset($v['stages_projects'][$item]);
    switch ($event) {
        case 'opened':
            return $project || in_array($item, ['new', 'file', 'shared', 'from-3d', 'resumed'], true) ? $item : 'other';
        case 'created':
            return $item === 'blank' ? $item : 'other';
        case 'edited':
            return $project || $item === 'own' ? $item : 'other';
        case 'flag':
            return $project || in_array($item, ['own', 'blank'], true) ? $item : 'other';
        case 'block':
            return isset($v['stages_blocks'][$item]) ? $item : 'other';
        case 'to3d':
            return in_array($item, ewd_stats_stages_layouts(), true) ? $item : 'other';
        case 'back3d':
            return in_array($item, ['app', 'hifi'], true) ? $item : 'other';
        case 'in3d':
            if (in_array($item, ['project', 'played-intro', 'played-project', 'edit-intro', 'edit-project'], true)) {
                return $item;
            }
            if (str_starts_with($item, 'intro:') && isset($v['presets'][substr($item, 6)])) {
                return $item;
            }
            if (str_starts_with($item, 'converted-') && in_array(substr($item, 10), ewd_stats_stages_layouts(), true)) {
                return $item;
            }
            return 'other';
    }
    return 'other';
}

function ewd_stats_record_stages(string $app, string $event, string $item): void
{
    if (!in_array($app, ewd_stats_stages_apps(), true) || !in_array($event, ewd_stats_stages_events(), true)) {
        return;
    }
    $item = ewd_stats_clean_stages($event, substr($item, 0, 80));
    $db  = ewd_stats_db();
    $day = gmdate('Y-m-d');
    $seen = $db->prepare('SELECT 1 FROM stages_counts WHERE day = ? AND app = ? AND event = ? AND item = ?');
    $seen->execute([$day, $app, $event, $item]);
    if (!$seen->fetchColumn()) {
        $rows = $db->prepare('SELECT COUNT(*) FROM stages_counts WHERE day = ?');
        $rows->execute([$day]);
        if ((int)$rows->fetchColumn() >= EWD_STATS_MAX_STAGES_ROWS_PER_DAY) {
            $item = 'other';
        }
    }
    $sql = 'INSERT INTO stages_counts (day, app, event, item, hits) VALUES (?, ?, ?, ?, 1)
            ON CONFLICT (day, app, event, item) DO UPDATE SET hits = hits + 1';
    $db->prepare($sql)->execute([$day, $app, $event, $item]);
}

/** [app][event][item] => sessions, over the last $days days. */
function ewd_stats_stages(int $days = 30): array
{
    $db = ewd_stats_db();
    $from = gmdate('Y-m-d', time() - max(1, $days) * 86400);
    $rows = $db->prepare(
        'SELECT app, event, item, SUM(hits) AS hits FROM stages_counts WHERE day >= ?
          GROUP BY app, event, item ORDER BY hits DESC'
    );
    $rows->execute([$from]);
    $out = [];
    foreach ($rows->fetchAll() as $r) {
        $out[$r['app']][$r['event']][$r['item']] = (int)$r['hits'];
    }
    return $out;
}

/*
 * The overview per app: for each of the three apps, sessions that started there (`visit`,
 * keyed by the page the session began on), that opened it (`app`) and that built something
 * (`built`), over this period and the one before it, plus a day-by-day series for the trend.
 */
function ewd_stats_apps(): array
{
    return [
        '/app/'    => 'Edusim 3D',
        '/hifi/'   => 'Edusim HiFi',
        '/stages/' => 'Edusim Stages',
    ];
}

function ewd_stats_app_overview(int $days = 30): array
{
    $db = ewd_stats_db();
    $days = max(1, $days);
    $from = gmdate('Y-m-d', time() - $days * 86400);
    $prev = gmdate('Y-m-d', time() - 2 * $days * 86400);
    $out = [];
    foreach (ewd_stats_apps() as $path => $label) {
        $row = ['label' => $label, 'now' => [], 'before' => [], 'series' => []];
        foreach (['visit', 'app', 'built'] as $kind) {
            $q = $db->prepare('SELECT COALESCE(SUM(hits), 0) FROM page_hits WHERE kind = ? AND path LIKE ? AND day >= ?');
            $q->execute([$kind, $path . '%', $from]);
            $row['now'][$kind] = (int)$q->fetchColumn();
            $q = $db->prepare('SELECT COALESCE(SUM(hits), 0) FROM page_hits WHERE kind = ? AND path LIKE ? AND day >= ? AND day < ?');
            $q->execute([$kind, $path . '%', $prev, $from]);
            $row['before'][$kind] = (int)$q->fetchColumn();
        }
        // One value per day, oldest first, zeros included, so the trend line is to scale.
        $q = $db->prepare('SELECT day, kind, SUM(hits) AS hits FROM page_hits WHERE kind IN ("app", "built") AND path LIKE ? AND day >= ? GROUP BY day, kind');
        $q->execute([$path . '%', $from]);
        $byDay = [];
        foreach ($q->fetchAll() as $r) {
            $byDay[$r['day']][$r['kind']] = (int)$r['hits'];
        }
        for ($i = $days; $i >= 0; $i--) {
            $d = gmdate('Y-m-d', time() - $i * 86400);
            $row['series']['app'][] = $byDay[$d]['app'] ?? 0;
            $row['series']['built'][] = $byDay[$d]['built'] ?? 0;
        }
        $out[$path] = $row;
    }
    return $out;
}

/** A small inline SVG trend line: `opened` as a filled area, `built` as a line on top. */
function ewd_stats_sparkline(array $opened, array $built, string $colour): string
{
    $w = 220;
    $h = 44;
    $n = max(2, count($opened));
    $max = max(1, max($opened ?: [0]), max($built ?: [0]));
    $pt = static function (array $values) use ($w, $h, $n, $max): string {
        $out = [];
        foreach (array_values($values) as $i => $v) {
            $out[] = round($i * ($w - 2) / ($n - 1) + 1, 1) . ',' . round($h - 2 - ($v / $max) * ($h - 6), 1);
        }
        return implode(' ', $out);
    };
    $area = $pt($opened);
    return '<svg class="spark" viewBox="0 0 ' . $w . ' ' . $h . '" width="' . $w . '" height="' . $h . '" role="img" aria-label="Daily trend">'
        . '<polygon points="1,' . ($h - 2) . ' ' . $area . ' ' . ($w - 1) . ',' . ($h - 2) . '" fill="' . $colour . '" fill-opacity="0.22" />'
        . '<polyline points="' . $area . '" fill="none" stroke="' . $colour . '" stroke-width="2" />'
        . '<polyline points="' . $pt($built) . '" fill="none" stroke="#1e2a3a" stroke-width="1.5" stroke-dasharray="3 3" />'
        . '</svg>';
}

/** "+12%", "−30%", "new" or "—", for a number against the period before it. */
function ewd_stats_change(int $now, int $before): array
{
    if ($before === 0) {
        return $now === 0 ? ['—', 'flat'] : ['new', 'up'];
    }
    $pct = (int)round(($now - $before) / $before * 100);
    if ($pct === 0) {
        return ['±0%', 'flat'];
    }
    return [($pct > 0 ? '+' : '−') . abs($pct) . '%', $pct > 0 ? 'up' : 'down'];
}
