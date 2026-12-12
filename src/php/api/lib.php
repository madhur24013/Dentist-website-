<?php
declare(strict_types=1);

// Shared code for the booking API, the patient cancel page, the reminder job and the
// admin panel. Requires PHP 8.0+ with the PDO SQLite extension (standard on Hostinger
// and cPanel hosts). Never served on its own.

if (PHP_SAPI !== 'cli' && realpath((string) ($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }

const REASONS = [
    'dental-checkup-and-cleaning' => 'Checkup and cleaning',
    'tooth-pain' => 'Tooth pain',
    'root-canal-treatment' => 'Root canal',
    'tooth-fillings' => 'Fillings',
    'dental-implants' => 'Implants',
    'crowns-bridges-and-dentures' => 'Crowns, bridges or dentures',
    'braces-and-clear-aligners' => 'Braces or aligners',
    'teeth-whitening-and-cosmetic-dentistry' => 'Whitening and cosmetic',
    'childrens-dentistry' => "Child's visit",
    'tooth-extraction-and-wisdom-teeth' => 'Extraction or wisdom tooth',
    'gum-treatment' => 'Gum problems',
    'not-sure' => 'Not sure yet',
];
const PATIENTS = ['Myself', 'Family member', 'Child'];
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const ACTIVE = ['pending', 'confirmed'];
const SOURCES = ['website' => 'Website', 'phone' => 'Phone call', 'walk-in' => 'Walk-in', 'whatsapp' => 'WhatsApp', 'other' => 'Other'];
const DURATIONS = [15, 30, 45, 60, 90, 120];
const SCHEMA = 2;

// ---------- configuration ----------
// api/schedule.php is written by the website build (hours, holidays, durations) and
// api/config.php holds this clinic's own settings. config.php wins where both set a value.
function cfg(): array
{
    static $c = null;
    if ($c !== null) return $c;
    $file = __DIR__ . '/config.php';
    $conf = is_file($file) ? (array) require $file : [];
    $sched = is_file(__DIR__ . '/schedule.php') ? (array) require __DIR__ . '/schedule.php' : [];
    if ($conf === []) return $c = [];
    $c = array_merge($sched, $conf);
    $c['closed_dates'] = array_values(array_unique(array_merge((array) ($sched['closed_dates'] ?? []), (array) ($conf['closed_dates'] ?? []))));
    $c['durations'] = array_merge((array) ($sched['durations'] ?? []), (array) ($conf['durations'] ?? []));
    return $c;
}

function configured(): bool { return cfg() !== []; }
function clinic_name(): string { return (string) (cfg()['clinic_name'] ?? 'The clinic'); }
function site_url(): string { return rtrim((string) (cfg()['site_url'] ?? ''), '/'); }

// ---------- responses ----------
// Work that should not delay the visitor (emails, cleanup) runs after the response
// is sent when the server supports it (PHP-FPM and LiteSpeed both do).
$GLOBALS['after_response'] = [];
function after_response(callable $fn): void { $GLOBALS['after_response'][] = $fn; }

function json_out(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
    header('X-Robots-Tag: noindex');
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    run_after_response();
    exit;
}

function run_after_response(): void
{
    $jobs = $GLOBALS['after_response'];
    if (!$jobs) return;
    $GLOBALS['after_response'] = [];
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
    else { while (ob_get_level() > 0) ob_end_flush(); flush(); }
    ignore_user_abort(true);
    foreach ($jobs as $fn) {
        try { $fn(); } catch (Throwable $e) { error_log('[booking] after response: ' . $e->getMessage()); }
    }
}

// ---------- time ----------
function tz(): DateTimeZone { return new DateTimeZone((string) (cfg()['timezone'] ?? 'Asia/Kolkata')); }
function now(): DateTimeImmutable { return new DateTimeImmutable('now', tz()); }
function today(): string { return now()->format('Y-m-d'); }
function to_min(string $hm): int { [$h, $m] = array_map('intval', explode(':', $hm) + [0, 0]); return $h * 60 + $m; }
function hm(int $min): string { return sprintf('%02d:%02d', intdiv($min, 60), $min % 60); }
function valid_hm(string $s): bool { return (bool) preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $s); }

function nice_date(string $ymd): string
{
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $ymd, tz());
    return $d ? $d->format('D, j M Y') : $ymd;
}

function long_date(string $ymd): string
{
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $ymd, tz());
    return $d ? $d->format('l, j F Y') : $ymd;
}

function nice_time(string $hm): string
{
    $m = to_min($hm);
    $h = intdiv($m, 60);
    return sprintf('%d:%02d %s', (($h + 11) % 12) + 1, $m % 60, $h < 12 ? 'AM' : 'PM');
}

// Any real calendar date, with no window limit (admin use).
function parse_date(string $d): ?DateTimeImmutable
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) return null;
    $dt = DateTimeImmutable::createFromFormat('!Y-m-d', $d, tz());
    return ($dt && $dt->format('Y-m-d') === $d) ? $dt : null;
}

// A date patients may book: from today to the end of the booking window.
function valid_date(string $d): ?DateTimeImmutable
{
    $dt = parse_date($d);
    if (!$dt) return null;
    $first = now()->setTime(0, 0);
    $last = $first->modify('+' . (days_ahead() - 1) . ' days');
    return ($dt < $first || $dt > $last) ? null : $dt;
}

// ---------- schedule ----------
function step(): int { return max(5, (int) (cfg()['slot_minutes'] ?? 30)); }
function lead(): int { return max(0, (int) (cfg()['lead_minutes'] ?? 60)); }
function days_ahead(): int { return max(1, (int) (cfg()['days_ahead'] ?? 30)); }
function capacity(): int { return max(1, (int) (cfg()['slot_capacity'] ?? 1)); }

/** @return array<int, array{0:int,1:int}> sessions in minutes from midnight */
function sessions(): array
{
    return array_map(static fn ($s) => [to_min((string) $s[0]), to_min((string) $s[1])], (array) (cfg()['sessions'] ?? [['10:00', '14:00'], ['17:00', '21:00']]));
}

// Start times on the slot grid inside opening hours (for a standard slot).
function slot_times(): array
{
    $out = [];
    foreach (sessions() as [$a, $b]) for ($t = $a; $t + step() <= $b; $t += step()) $out[] = hm($t);
    return $out;
}

function reason_duration(string $reason): int
{
    $d = (int) (cfg()['durations'][$reason] ?? 0);
    return $d > 0 ? $d : step();
}

function weekday_open(DateTimeImmutable $d): bool
{
    return in_array((int) $d->format('N'), array_map('intval', (array) (cfg()['open_days'] ?? [1, 2, 3, 4, 5, 6])), true);
}

// Whole day closed: not an opening day, a holiday from the website or config, or a whole-day block.
function day_closed(string $date, ?array $blocks = null): bool
{
    $d = parse_date($date);
    if (!$d || !weekday_open($d) || in_array($date, (array) cfg()['closed_dates'], true)) return true;
    foreach ($blocks ?? blocks_on($date) as $b) if ($b['start'] === '') return true;
    return false;
}

function slot_past(string $date, int $start): bool
{
    $n = now();
    if ($date !== $n->format('Y-m-d')) return $date < $n->format('Y-m-d');
    return $start < ((int) $n->format('G')) * 60 + (int) $n->format('i') + lead();
}

function within_hours(int $start, int $dur): bool
{
    foreach (sessions() as [$a, $b]) if ($start >= $a && $start + $dur <= $b) return true;
    return false;
}

// ---------- database ----------
function protect_dir(string $dir): void
{
    if (!is_file("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\n<IfModule !mod_authz_core.c>\n  Deny from all\n</IfModule>\n");
    if (!is_file("$dir/index.html")) @file_put_contents("$dir/index.html", '');
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $dir = (string) (cfg()['data_dir'] ?? (__DIR__ . '/data'));
    if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) throw new RuntimeException('Cannot create data directory');
    protect_dir($dir);
    $pdo = new PDO('sqlite:' . $dir . '/bookings.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 5000');
    $pdo->exec('PRAGMA journal_mode = WAL');
    $pdo->exec('PRAGMA foreign_keys = ON');
    if ((int) $pdo->query('PRAGMA user_version')->fetchColumn() < SCHEMA) migrate($pdo);
    return $pdo;
}

function migrate(PDO $pdo): void
{
    $pdo->exec('BEGIN IMMEDIATE');
    try {
        $v = (int) $pdo->query('PRAGMA user_version')->fetchColumn();
        if ($v < 1) {
            $pdo->exec(<<<'SQL'
                CREATE TABLE IF NOT EXISTS bookings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    ref TEXT NOT NULL UNIQUE,
                    date TEXT NOT NULL,
                    time TEXT NOT NULL,
                    reason TEXT NOT NULL,
                    name TEXT NOT NULL,
                    phone TEXT NOT NULL,
                    patient TEXT NOT NULL,
                    notes TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'pending',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    ip_hash TEXT NOT NULL DEFAULT ''
                )
            SQL);
            $pdo->exec('CREATE INDEX IF NOT EXISTS idx_slot ON bookings (date, time, status)');
            $pdo->exec('CREATE TABLE IF NOT EXISTS hits (k TEXT NOT NULL, t INTEGER NOT NULL)');
            $pdo->exec('CREATE INDEX IF NOT EXISTS idx_hits ON hits (k, t)');
            $pdo->exec('CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
        }
        if ($v < 2) {
            $cols = array_column($pdo->query('PRAGMA table_info(bookings)')->fetchAll(), 'name');
            $add = [
                'source' => "TEXT NOT NULL DEFAULT 'website'",
                'duration' => 'INTEGER NOT NULL DEFAULT 30',
                'email' => "TEXT NOT NULL DEFAULT ''",
                'created_by' => "TEXT NOT NULL DEFAULT ''",
                'reminder_email_at' => "TEXT NOT NULL DEFAULT ''",
                'reminder_wa_at' => "TEXT NOT NULL DEFAULT ''",
            ];
            foreach ($add as $col => $def) if (!in_array($col, $cols, true)) $pdo->exec("ALTER TABLE bookings ADD COLUMN $col $def");
            $pdo->exec('CREATE INDEX IF NOT EXISTS idx_ref_phone ON bookings (ref, phone)');
            $pdo->exec(<<<'SQL'
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT NOT NULL UNIQUE,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL DEFAULT '',
                    role TEXT NOT NULL DEFAULT 'staff',
                    pass_hash TEXT NOT NULL,
                    active INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL,
                    last_login TEXT NOT NULL DEFAULT ''
                )
            SQL);
            $pdo->exec(<<<'SQL'
                CREATE TABLE IF NOT EXISTS blocks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    start TEXT NOT NULL DEFAULT '',
                    end TEXT NOT NULL DEFAULT '',
                    note TEXT NOT NULL DEFAULT '',
                    created_by TEXT NOT NULL DEFAULT '',
                    created_at TEXT NOT NULL
                )
            SQL);
            $pdo->exec('CREATE INDEX IF NOT EXISTS idx_blocks ON blocks (date)');
            $pdo->exec('CREATE TABLE IF NOT EXISTS tokens (hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL)');
            $pdo->exec('CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, ref TEXT NOT NULL DEFAULT \'\', detail TEXT NOT NULL DEFAULT \'\')');
        }
        $pdo->exec('PRAGMA user_version = ' . SCHEMA);
        $pdo->exec('COMMIT');
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->exec('ROLLBACK');
        throw $e;
    }
}

function setting(string $k, ?string $set = null): ?string
{
    if ($set !== null) {
        db()->prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')->execute([$k, $set]);
        return $set;
    }
    $st = db()->prepare('SELECT v FROM settings WHERE k = ?');
    $st->execute([$k]);
    $v = $st->fetchColumn();
    return $v === false ? null : (string) $v;
}

function secret(): string
{
    $s = setting('secret');
    if (!$s) $s = setting('secret', bin2hex(random_bytes(32)));
    return $s;
}

// Visitor IPs are never stored in plain text, only as a keyed hash.
function ip_hash(): string { return hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0', secret()); }

function rate_limited(string $bucket, int $max, int $window): bool
{
    $pdo = db();
    $k = $bucket . ':' . ip_hash();
    $t = time();
    $st = $pdo->prepare('SELECT COUNT(*) FROM hits WHERE k = ? AND t > ?');
    $st->execute([$k, $t - $window]);
    if ((int) $st->fetchColumn() >= $max) return true;
    $pdo->prepare('INSERT INTO hits (k, t) VALUES (?, ?)')->execute([$k, $t]);
    return false;
}

function audit(string $actor, string $action, string $ref = '', string $detail = ''): void
{
    try {
        db()->prepare('INSERT INTO audit (at, actor, action, ref, detail) VALUES (?, ?, ?, ?, ?)')
            ->execute([now()->format('c'), $actor, $action, $ref, clean_text($detail, 300)]);
    } catch (Throwable $e) {
        error_log('[booking] audit: ' . $e->getMessage());
    }
}

// ---------- availability ----------
function blocks_on(string $date): array
{
    $st = db()->prepare('SELECT * FROM blocks WHERE date = ? ORDER BY start');
    $st->execute([$date]);
    return $st->fetchAll();
}

/** Active bookings on a day as [start, end] minute ranges. */
function busy_on(string $date, int $excludeId = 0): array
{
    $st = db()->prepare("SELECT id, time, duration FROM bookings WHERE date = ? AND status IN ('pending', 'confirmed') AND id != ?");
    $st->execute([$date, $excludeId]);
    $out = [];
    foreach ($st as $r) { $s = to_min((string) $r['time']); $out[] = [$s, $s + max(5, (int) $r['duration'])]; }
    return $out;
}

/** Why a time range cannot be booked: '' when free, otherwise 'closed', 'blocked' or 'full'. */
function range_problem(string $date, int $start, int $dur, array $busy, array $blocks): string
{
    if (day_closed($date, $blocks)) return 'closed';
    $end = $start + $dur;
    foreach ($blocks as $b) {
        if ($b['start'] === '') return 'closed';
        if (to_min($b['start']) < $end && to_min($b['end']) > $start) return 'blocked';
    }
    $cap = capacity();
    for ($t = $start; $t < $end; $t += 5) {
        $n = 0;
        foreach ($busy as [$s, $e]) if ($s <= $t && $t < $e) $n++;
        if ($n >= $cap) return 'full';
    }
    return '';
}

/** Every start time on the grid for a booking of $dur minutes, with availability. */
function slots_for(string $date, int $dur, int $excludeId = 0): array
{
    $busy = busy_on($date, $excludeId);
    $blocks = blocks_on($date);
    $closed = day_closed($date, $blocks);
    $out = [];
    foreach (sessions() as [$a, $b]) {
        for ($t = $a; $t + step() <= $b; $t += step()) {
            $why = $closed ? 'closed' : ($t + $dur > $b ? 'too_late' : (slot_past($date, $t) ? 'past' : range_problem($date, $t, $dur, $busy, $blocks)));
            $out[] = ['time' => hm($t), 'available' => $why === '', 'why' => $why];
        }
    }
    return $out;
}

// ---------- bookings ----------
function new_ref(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $ref = 'MDC-';
    for ($i = 0; $i < 6; $i++) $ref .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    return $ref;
}

function normalise_phone(string $raw): string
{
    $p = preg_replace('/\D/', '', $raw) ?? '';
    if (strlen($p) === 14 && str_starts_with($p, '0091')) $p = substr($p, 4);
    if (strlen($p) === 12 && str_starts_with($p, '91')) $p = substr($p, 2);
    if (strlen($p) === 11 && str_starts_with($p, '0')) $p = substr($p, 1);
    return $p;
}

function valid_phone(string $p): bool { return (bool) preg_match('/^[6-9]\d{9}$/', $p); }
function valid_name(string $n): bool { return (bool) preg_match("/^\p{L}[\p{L}\p{M} .'-]{1,59}$/u", $n); }
function clean_name(string $n): string { return preg_replace('/\s+/u', ' ', trim($n)) ?? ''; }
function nice_phone(string $p): string { return $p === '' ? '' : '+91 ' . substr($p, 0, 5) . ' ' . substr($p, 5); }

function clean_text(string $s, int $max): string
{
    $s = preg_replace('/[^\P{C}\n]/u', '', $s) ?? '';   // drop control characters except new lines
    $s = trim(preg_replace("/\n{3,}/", "\n\n", $s) ?? '');
    return function_exists('mb_substr') ? mb_substr($s, 0, $max) : substr($s, 0, $max);
}

function booking_by_id(int $id): ?array
{
    $st = db()->prepare('SELECT * FROM bookings WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: null;
}

/**
 * Creates a booking inside a write lock so two people cannot take the last place at once.
 * $override lets staff book outside hours or over capacity.
 * @return array{ok:bool, error?:string, ref?:string, id?:int}
 */
function create_booking(array $b, bool $override = false, bool $oneActivePerDay = false): array
{
    $pdo = db();
    $pdo->exec('BEGIN IMMEDIATE');
    try {
        $start = to_min($b['time']);
        if (!$override) {
            if (!within_hours($start, (int) $b['duration'])) { $pdo->exec('ROLLBACK'); return ['ok' => false, 'error' => 'outside_hours']; }
            $why = range_problem($b['date'], $start, (int) $b['duration'], busy_on($b['date']), blocks_on($b['date']));
            if ($why !== '') { $pdo->exec('ROLLBACK'); return ['ok' => false, 'error' => $why === 'full' ? 'slot_taken' : $why]; }
        }
        if ($oneActivePerDay && $b['phone'] !== '') {
            $st = $pdo->prepare("SELECT COUNT(*) FROM bookings WHERE date = ? AND phone = ? AND status IN ('pending', 'confirmed')");
            $st->execute([$b['date'], $b['phone']]);
            if ((int) $st->fetchColumn() > 0) { $pdo->exec('ROLLBACK'); return ['ok' => false, 'error' => 'duplicate']; }
        }
        $stamp = now()->format('c');
        $ins = $pdo->prepare('INSERT INTO bookings (ref, date, time, duration, reason, name, phone, email, patient, notes, status, source, created_by, created_at, updated_at, ip_hash)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $ref = '';
        for ($i = 0; $i < 5; $i++) {
            $ref = new_ref();
            try {
                $ins->execute([$ref, $b['date'], $b['time'], (int) $b['duration'], $b['reason'], $b['name'], $b['phone'], $b['email'] ?? '', $b['patient'], $b['notes'] ?? '',
                    $b['status'] ?? 'pending', $b['source'] ?? 'website', $b['created_by'] ?? '', $stamp, $stamp, $b['ip_hash'] ?? '']);
                break;
            } catch (PDOException $e) {
                if ($i === 4) throw $e;
            }
        }
        $id = (int) $pdo->lastInsertId();
        $pdo->exec('COMMIT');
        return ['ok' => true, 'ref' => $ref, 'id' => $id];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->exec('ROLLBACK');
        throw $e;
    }
}

/** Moves or edits a booking with the same checks as a new one (the booking itself is ignored). */
function update_booking(int $id, array $b, bool $override = false): array
{
    $pdo = db();
    $pdo->exec('BEGIN IMMEDIATE');
    try {
        $old = booking_by_id($id);
        if (!$old) { $pdo->exec('ROLLBACK'); return ['ok' => false, 'error' => 'not_found']; }
        $moved = $old['date'] !== $b['date'] || $old['time'] !== $b['time'] || (int) $old['duration'] !== (int) $b['duration'];
        $activeNow = in_array($b['status'], ACTIVE, true);
        if ($activeNow && !$override && ($moved || !in_array($old['status'], ACTIVE, true))) {
            $start = to_min($b['time']);
            if (!within_hours($start, (int) $b['duration'])) { $pdo->exec('ROLLBACK'); return ['ok' => false, 'error' => 'outside_hours']; }
            $why = range_problem($b['date'], $start, (int) $b['duration'], busy_on($b['date'], $id), blocks_on($b['date']));
            if ($why !== '') { $pdo->exec('ROLLBACK'); return ['ok' => false, 'error' => $why === 'full' ? 'slot_taken' : $why]; }
        }
        $pdo->prepare('UPDATE bookings SET date = ?, time = ?, duration = ?, reason = ?, name = ?, phone = ?, email = ?, patient = ?, notes = ?, status = ?, source = ?, updated_at = ?,
            reminder_email_at = CASE WHEN ? THEN \'\' ELSE reminder_email_at END, reminder_wa_at = CASE WHEN ? THEN \'\' ELSE reminder_wa_at END WHERE id = ?')
            ->execute([$b['date'], $b['time'], (int) $b['duration'], $b['reason'], $b['name'], $b['phone'], $b['email'], $b['patient'], $b['notes'], $b['status'], $b['source'],
                now()->format('c'), $moved ? 1 : 0, $moved ? 1 : 0, $id]);
        $pdo->exec('COMMIT');
        return ['ok' => true, 'moved' => $moved, 'old' => $old];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->exec('ROLLBACK');
        throw $e;
    }
}

function set_status(int $id, string $status): ?array
{
    $old = booking_by_id($id);
    if (!$old || !in_array($status, STATUSES, true)) return null;
    db()->prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?')->execute([$status, now()->format('c'), $id]);
    return $old;
}

function booking_error_message(string $code): string
{
    return match ($code) {
        'slot_taken' => 'That time is already full. Choose another time, or tick "Book even if full" to double book.',
        'blocked' => 'That time is blocked in the calendar. Choose another time, remove the block, or tick "Book even if full".',
        'closed' => 'The clinic is closed on that day. Choose another day, or tick "Book even if full".',
        'outside_hours' => 'That time is outside opening hours or runs past closing. Choose another time, or tick "Book even if full".',
        'duplicate' => 'This mobile number already has a request for that day.',
        'not_found' => 'That booking no longer exists.',
        default => 'Something went wrong. Please try again.',
    };
}

// ---------- requests ----------
// Reject cross site requests. Browsers send Origin on POST and Sec-Fetch-Site on all modern requests.
function check_origin(): void
{
    $site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
    if ($site !== '' && !in_array($site, ['same-origin', 'none'], true)) json_out(403, ['ok' => false, 'error' => 'forbidden']);
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') return;
    if ($origin === self_origin() || in_array($origin, (array) (cfg()['allowed_origins'] ?? []), true)) return;
    json_out(403, ['ok' => false, 'error' => 'forbidden']);
}

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}

function self_origin(): string { return (is_https() ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? ''); }

// Base URL for links in emails: the configured site address, else the current host.
function base_url(): string { return site_url() ?: self_origin(); }

function json_body(): array
{
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) json_out(415, ['ok' => false, 'error' => 'unsupported_media_type']);
    $in = json_decode((string) file_get_contents('php://input', false, null, 0, 8192), true);
    if (!is_array($in)) json_out(400, ['ok' => false, 'error' => 'bad_json']);
    return $in;
}

function h(?string $s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function wa_link(string $phone, string $text): string { return 'https://wa.me/91' . rawurlencode($phone) . '?text=' . rawurlencode($text); }

// ---------- maintenance: data retention, expired tokens, reminders ----------
// Runs at most every 15 minutes, from cron.php, the admin panel and after API responses.
function maintenance(bool $force = false): array
{
    $done = ['purged' => 0, 'reminders' => 0];
    $last = (int) (setting('maintenance_at') ?? 0);
    if (!$force && time() - $last < 900) return $done;
    setting('maintenance_at', (string) time());
    $pdo = db();
    $keep = max(30, (int) (cfg()['retention_days'] ?? 365));
    $cut = now()->modify("-{$keep} days")->format('Y-m-d');
    $st = $pdo->prepare('DELETE FROM bookings WHERE date < ?');
    $st->execute([$cut]);
    $done['purged'] = $st->rowCount();
    $pdo->prepare('DELETE FROM audit WHERE at < ?')->execute([now()->modify("-{$keep} days")->format('c')]);
    $pdo->prepare('DELETE FROM blocks WHERE date < ?')->execute([now()->modify('-60 days')->format('Y-m-d')]);
    $pdo->prepare('DELETE FROM tokens WHERE expires < ?')->execute([time()]);
    $pdo->prepare('DELETE FROM hits WHERE t < ?')->execute([time() - 86400]);
    if ($done['purged']) audit('system', 'purge', '', "Deleted {$done['purged']} bookings dated before $cut");
    if (function_exists('send_reminders')) $done['reminders'] = send_reminders();
    return $done;
}
