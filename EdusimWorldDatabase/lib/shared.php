<?php
declare(strict_types=1);

/*
 * SHARE MY WORLD and SHARE MY STAGE (per Rich, 2026-11-28): a student's own Edusim world (from
 * /app/ or /hifi/) or Edusim Stages project (from /stages/), stored here under an unguessable id so
 * a link can open it. ANYONE WITH THE LINK can open it; it is NOT listed in either gallery, the
 * Stages Project Database, the sitemap or any search, and robots are told not to index it.
 *
 * This is the one place student work reaches the server, and only when the student presses
 * "Create my link". docs/privacy.html and the IT brief say exactly what is kept; change them with
 * this file. What is kept: the file the app would have saved, the title the student typed, a
 * picture of the stage or world, a UTC time, the same one-way IP hash the gallery uses for rate
 * limiting, and a HASH of the unshare key. Never a name, an email, an account or an IP in the clear.
 *
 * The student's browser keeps the unshare key (localStorage `edusim.shares`), so "Stop sharing"
 * works without an account. Anyone can press Report on the shared page; a report is emailed to
 * Inventorium Lab and the teacher tools (admin.php?view=shared) can take a link down.
 *
 * Its own SQLite file, like feedback, so nothing here can touch the galleries' tables.
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/worldfile.php';
require_once __DIR__ . '/feedback.php';

ewd_define('EWD_SHARED_DB_FILE', EWD_DATA_DIR . '/shared.sqlite');
ewd_define('EWD_SHARED_DIR', EWD_DATA_DIR . '/shared');
ewd_define('EWD_SHARED_MAX_BYTES', 16 * 1024 * 1024);
ewd_define('EWD_SHARED_MAX_PICTURE', 900 * 1024);
ewd_define('EWD_SHARED_MAX_TITLE', 60);
// A whole school shares one IP, so these stop a script, not a class.
ewd_define('EWD_SHARED_PER_HOUR', 60);
ewd_define('EWD_SHARED_PER_DAY', 300);

// The editions a share can come from, and where its link opens.
const EWD_SHARED_EDITIONS = [
    'app'    => ['kind' => 'world', 'open' => '../app/',    'name' => 'Edusim',        'what' => 'world'],
    'hifi'   => ['kind' => 'world', 'open' => '../hifi/',   'name' => 'Edusim HiFi',   'what' => 'world'],
    'stages' => ['kind' => 'stage', 'open' => '../stages/', 'name' => 'Edusim Stages', 'what' => 'stage'],
];

/** 12 letters and digits: about 71 bits, so a link cannot be guessed or walked. */
const EWD_SHARED_ID = '/^[A-Za-z0-9]{12}$/';

function ewd_shared_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    foreach ([EWD_DATA_DIR, EWD_SHARED_DIR] as $dir) {
        if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new RuntimeException('Cannot create directory: ' . $dir);
        }
    }
    $pdo = new PDO('sqlite:' . EWD_SHARED_DB_FILE, null, null, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 3000');
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS shared (
            id          TEXT    PRIMARY KEY,           -- the 12-character link id
            edition     TEXT    NOT NULL,              -- app | hifi | stages
            title       TEXT    NOT NULL DEFAULT "",
            bytes       INTEGER NOT NULL DEFAULT 0,
            has_picture INTEGER NOT NULL DEFAULT 0,
            created_at  TEXT    NOT NULL,              -- UTC, ISO 8601
            opens       INTEGER NOT NULL DEFAULT 0,
            reports     INTEGER NOT NULL DEFAULT 0,
            key_hash    TEXT    NOT NULL,              -- sha256 of the unshare key, never the key
            ip_hash     TEXT    NOT NULL DEFAULT ""
        )'
    );
    $pdo->exec('CREATE INDEX IF NOT EXISTS shared_ip_time ON shared (ip_hash, created_at)');
    return $pdo;
}

function ewd_shared_random(int $n, string $alphabet): string
{
    $out = '';
    $max = strlen($alphabet) - 1;
    for ($i = 0; $i < $n; $i++) {
        $out .= $alphabet[random_int(0, $max)];
    }
    return $out;
}

/** Writes a new file whole, or throws; a half-written share must never be served. */
function ewd_shared_write(string $path, string $contents): void
{
    $tmp = $path . '.tmp' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $contents, LOCK_EX) !== strlen($contents) || !rename($tmp, $path)) {
        @unlink($tmp);
        throw new RuntimeException('Could not store the shared file.');
    }
}

function ewd_shared_file(string $id, string $ext): string
{
    return EWD_SHARED_DIR . '/' . $id . '.' . $ext;
}

function ewd_shared_find(string $id): ?array
{
    if (!preg_match(EWD_SHARED_ID, $id)) {
        return null;
    }
    $q = ewd_shared_db()->prepare('SELECT * FROM shared WHERE id = ?');
    $q->execute([$id]);
    $row = $q->fetch();
    return $row ?: null;
}

function ewd_shared_rate_ok(string $ipHash): bool
{
    $db = ewd_shared_db();
    $count = static function (string $since) use ($db, $ipHash): int {
        $q = $db->prepare('SELECT COUNT(*) FROM shared WHERE ip_hash = ? AND created_at >= ?');
        $q->execute([$ipHash, $since]);
        return (int)$q->fetchColumn();
    };
    return $count(gmdate('c', time() - 3600)) < EWD_SHARED_PER_HOUR
        && $count(gmdate('c', time() - 86400)) < EWD_SHARED_PER_DAY;
}

/** The file must be what the app itself saves: a world file, or a Stages project file. */
function ewd_shared_check_payload(string $edition, string $data): ?string
{
    if (EWD_SHARED_EDITIONS[$edition]['kind'] === 'world') {
        $r = ewd_inspect_world_json($data);
        return $r['ok'] ? null : $r['error'];
    }
    $p = json_decode($data, true);
    if (!is_array($p) || ($p['format'] ?? '') !== 'edusim-stages' || !is_array($p['project'] ?? $p['targets'] ?? null)) {
        return 'That is not an Edusim Stages project.';
    }
    return null;
}

/** A JPEG data URL from the app, decoded and checked, or '' for none. */
function ewd_shared_picture(string $dataUrl): string
{
    if (!preg_match('#^data:image/jpeg;base64,([A-Za-z0-9+/=]+)$#', $dataUrl, $m)) {
        return '';
    }
    $bytes = base64_decode($m[1], true);
    if ($bytes === false || strlen($bytes) > EWD_SHARED_MAX_PICTURE || substr($bytes, 0, 3) !== "\xFF\xD8\xFF") {
        return '';
    }
    return $bytes;
}

/** Stores one share. Returns ['ok' => true, 'id', 'key'] or ['ok' => false, 'error', 'status']. */
function ewd_shared_create(array $in): array
{
    $edition = (string)($in['edition'] ?? '');
    if (!isset(EWD_SHARED_EDITIONS[$edition])) {
        return ['ok' => false, 'error' => 'edition', 'status' => 400];
    }
    $data = (string)($in['data'] ?? '');
    if ($data === '' || strlen($data) > EWD_SHARED_MAX_BYTES) {
        return ['ok' => false, 'error' => 'size', 'status' => 413];
    }
    $problem = ewd_shared_check_payload($edition, $data);
    if ($problem !== null) {
        return ['ok' => false, 'error' => 'payload', 'message' => $problem, 'status' => 422];
    }
    $title = ewd_feedback_line((string)($in['title'] ?? ''), EWD_SHARED_MAX_TITLE);
    $picture = ewd_shared_picture((string)($in['picture'] ?? ''));
    $ipHash = ewd_ip_hash();
    if (!ewd_shared_rate_ok($ipHash)) {
        return ['ok' => false, 'error' => 'too_many', 'status' => 429];
    }
    $db = ewd_shared_db();
    do {
        $id = ewd_shared_random(12, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789');
    } while (ewd_shared_find($id) !== null);
    $key = bin2hex(random_bytes(16));
    ewd_shared_write(ewd_shared_file($id, 'json'), $data);
    if ($picture !== '') {
        ewd_shared_write(ewd_shared_file($id, 'jpg'), $picture);
    }
    $db->prepare('INSERT INTO shared (id, edition, title, bytes, has_picture, created_at, key_hash, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
       ->execute([$id, $edition, $title, strlen($data), $picture !== '' ? 1 : 0, gmdate('c'), hash('sha256', $key), $ipHash]);
    return ['ok' => true, 'id' => $id, 'key' => $key];
}

function ewd_shared_delete(string $id): void
{
    ewd_shared_db()->prepare('DELETE FROM shared WHERE id = ?')->execute([$id]);
    foreach (['json', 'jpg'] as $ext) {
        $f = ewd_shared_file($id, $ext);
        if (is_file($f)) {
            @unlink($f);
        }
    }
}

/** Stop sharing: only with the key the student's browser was given. */
function ewd_shared_unshare(array $in): array
{
    $row = ewd_shared_find((string)($in['id'] ?? ''));
    if (!$row) {
        return ['ok' => true]; // already gone, which is what was wanted
    }
    $key = (string)($in['key'] ?? '');
    if (!preg_match('/^[a-f0-9]{32}$/', $key) || !hash_equals($row['key_hash'], hash('sha256', $key))) {
        return ['ok' => false, 'error' => 'key', 'status' => 403];
    }
    ewd_shared_delete($row['id']);
    return ['ok' => true];
}

/**
 * MY SHARED LINKS (my-links.php): the state of the links this browser made. Each item must carry
 * the key the browser was given, so the opens count goes only to whoever made the link. Nothing
 * new is learned about the student: the list itself never leaves their browser except as these
 * id/key pairs, and none of it is stored.
 */
function ewd_shared_mine(array $in): array
{
    $items = $in['items'] ?? null;
    if (!is_array($items)) {
        return ['ok' => false, 'error' => 'items', 'status' => 400];
    }
    $out = [];
    foreach (array_slice($items, 0, 50) as $item) {
        $id = (string)($item['id'] ?? '');
        $key = (string)($item['key'] ?? '');
        if (!preg_match(EWD_SHARED_ID, $id)) {
            continue;
        }
        $row = ewd_shared_find($id);
        if (!$row) {
            $out[] = ['id' => $id, 'state' => 'gone'];
            continue;
        }
        if (!preg_match('/^[a-f0-9]{32}$/', $key) || !hash_equals($row['key_hash'], hash('sha256', $key))) {
            $out[] = ['id' => $id, 'state' => 'key'];
            continue;
        }
        $out[] = [
            'id'      => $id,
            'state'   => 'live',
            'edition' => $row['edition'],
            'title'   => $row['title'],
            'created' => $row['created_at'],
            'opens'   => (int)$row['opens'],
            'picture' => (bool)$row['has_picture'],
        ];
    }
    return ['ok' => true, 'items' => $out];
}

/** Anyone viewing the page can report it; Inventorium Lab is emailed and can take it down. */
function ewd_shared_report(array $in): array
{
    $row = ewd_shared_find((string)($in['id'] ?? ''));
    if (!$row) {
        return ['ok' => true];
    }
    $why = ewd_feedback_text((string)($in['reason'] ?? ''));
    $db = ewd_shared_db();
    $db->prepare('UPDATE shared SET reports = reports + 1 WHERE id = ?')->execute([$row['id']]);
    if (function_exists('mail')) {
        $page = 'https://edusim3dweb.com/worlds/shared.php?id=' . $row['id'];
        $body = "Someone reported a shared " . EWD_SHARED_EDITIONS[$row['edition']]['what'] . " on Edusim.\n\n"
            . 'Link:    ' . $page . "\n"
            . 'Title:   ' . $row['title'] . "\n"
            . 'Shared:  ' . $row['created_at'] . " (UTC)\n"
            . 'Reports: ' . ((int)$row['reports'] + 1) . "\n\n"
            . "Reason given:\n" . ($why !== '' ? $why : '(none)') . "\n\n"
            . "Take it down from the teacher tools: https://edusim3dweb.com/worlds/admin.php?view=shared\n";
        $headers = ['From: Edusim Website <' . EWD_FEEDBACK_FROM . '>', 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8'];
        try {
            @mail(EWD_FEEDBACK_TO, '=?UTF-8?B?' . base64_encode('Edusim: a shared link was reported') . '?=', $body, implode("\r\n", $headers), '-f' . EWD_FEEDBACK_FROM);
        } catch (Throwable $e) {
            // Kept in the table either way; admin.php shows the report count.
        }
    }
    return ['ok' => true];
}

function ewd_shared_recent(int $limit = 200): array
{
    $q = ewd_shared_db()->prepare('SELECT * FROM shared ORDER BY reports DESC, created_at DESC LIMIT ?');
    $q->execute([$limit]);
    return $q->fetchAll();
}
