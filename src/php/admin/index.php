<?php
declare(strict_types=1);
require dirname(__DIR__) . '/api/lib.php';
require dirname(__DIR__) . '/api/mail.php';

// Clinic admin panel.
// Staff sign in with their own account (owner or staff). They can see and manage
// appointment requests, add phone and walk-in bookings, move or cancel bookings,
// block holidays and busy times, send reminders, export a CSV and see simple
// insights. The owner also manages staff accounts.
// Security: per-user passwords (bcrypt), CSRF tokens on every change, login and
// reset throttling, 30 minute idle timeout, sessions end when a password changes.

header("Content-Security-Policy: default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');

ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_name('mdc_admin');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Strict']);
session_start();

const IDLE_SECONDS = 1800;
const MIN_PASSWORD = 10;

// ---------- small helpers ----------
function csrf(): string { return $_SESSION['csrf'] ??= bin2hex(random_bytes(32)); }
function csrf_ok(): bool { return is_string($_POST['csrf'] ?? null) && hash_equals(csrf(), $_POST['csrf']); }
function csrf_field(): string { return '<input type="hidden" name="csrf" value="' . h(csrf()) . '">'; }
function redirect(string $to = './'): void { header('Location: ' . $to, true, 303); exit; }
function post(string $k): string { return trim((string) ($_POST[$k] ?? '')); }
function flash(string $msg, string $kind = 'ok'): void { $_SESSION['flash'][] = [$kind, $msg]; }
function take_flash(): string
{
    $out = '';
    foreach ($_SESSION['flash'] ?? [] as [$kind, $msg]) $out .= '<p class="' . ($kind === 'ok' ? 'ok' : ($kind === 'warn' ? 'warn' : 'err')) . '" role="status">' . h($msg) . '</p>';
    unset($_SESSION['flash']);
    return $out;
}
function opt(array $options, string $current): string
{
    $o = '';
    foreach ($options as $v => $label) $o .= '<option value="' . h((string) $v) . '"' . ((string) $v === $current ? ' selected' : '') . '>' . h((string) $label) . '</option>';
    return $o;
}
function pw_ok(string $p): bool { return strlen($p) >= MIN_PASSWORD && strlen($p) <= 200; }
function fingerprint(array $u): string { return substr(hash_hmac('sha256', (string) $u['pass_hash'], secret()), 0, 24); }

function page(string $title, string $body, string $active = '', bool $narrow = false): void
{
    $u = current_user();
    $nav = '';
    if ($u) {
        $items = ['list' => 'Appointments', 'new' => 'New booking', 'blocks' => 'Block time', 'reminders' => 'Reminders', 'insights' => 'Insights'];
        if ($u['role'] === 'owner') $items['staff'] = 'Staff';
        foreach ($items as $k => $label) $nav .= '<a href="?view=' . $k . '"' . ($active === $k ? ' aria-current="page"' : '') . '>' . h($label) . '</a>';
        $nav = '<header class="top"><div class="brand"><span class="dot"></span>' . h(clinic_name()) . '</div>'
            . '<nav class="mainnav" aria-label="Admin">' . $nav . '</nav>'
            . '<form method="post" class="who"><a href="?view=account"' . ($active === 'account' ? ' aria-current="page"' : '') . ' title="My account">' . h($u['name']) . '</a>' . csrf_field() . '<input type="hidden" name="action" value="logout"><button class="btn sm ghost">Sign out</button></form></header>';
    }
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex, nofollow"><title>' . h($title) . ' · Clinic admin</title>'
        . '<link rel="icon" href="../favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="admin.css?v=2"></head>'
        . '<body><main class="' . ($narrow ? 'narrow' : 'wide') . '">' . $nav . take_flash() . $body . '</main></body></html>';
    exit;
}

// ---------- users ----------
function users_count(): int { return (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn(); }
function owners_active(): int { return (int) db()->query("SELECT COUNT(*) FROM users WHERE role = 'owner' AND active = 1")->fetchColumn(); }
function user_by_id(int $id): ?array { $st = db()->prepare('SELECT * FROM users WHERE id = ?'); $st->execute([$id]); return $st->fetch() ?: null; }
function user_by_login(string $login): ?array
{
    $login = strtolower(trim($login));
    if ($login === '') return null;
    $st = db()->prepare('SELECT * FROM users WHERE username = ? OR (email != \'\' AND lower(email) = ?) ORDER BY id LIMIT 1');
    $st->execute([$login, $login]);
    return $st->fetch() ?: null;
}
function current_user(): ?array
{
    static $u = false;
    if ($u !== false) return $u;
    $u = null;
    if (!empty($_SESSION['uid'])) {
        $row = user_by_id((int) $_SESSION['uid']);
        if ($row && (int) $row['active'] === 1 && hash_equals(fingerprint($row), (string) ($_SESSION['fp'] ?? ''))) $u = $row;
    }
    return $u;
}
function sign_in(array $u): void
{
    session_regenerate_id(true);
    $_SESSION['uid'] = (int) $u['id'];
    $_SESSION['fp'] = fingerprint($u);
    $_SESSION['seen'] = time();
    db()->prepare('UPDATE users SET last_login = ? WHERE id = ?')->execute([now()->format('c'), $u['id']]);
    audit($u['username'], 'sign_in');
}
function sign_out(): void { $_SESSION = []; session_regenerate_id(true); }
function valid_username(string $u): bool { return (bool) preg_match('/^[a-z0-9][a-z0-9._-]{2,29}$/', $u); }
function set_password(int $id, string $pass): void
{
    db()->prepare('UPDATE users SET pass_hash = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $id]);
    db()->prepare('DELETE FROM tokens WHERE user_id = ?')->execute([$id]);
}
function create_user(string $username, string $name, string $email, string $role, string $pass): int
{
    db()->prepare('INSERT INTO users (username, name, email, role, pass_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$username, $name, $email, $role, password_hash($pass, PASSWORD_DEFAULT), now()->format('c')]);
    return (int) db()->lastInsertId();
}

// ---------- not set up ----------
if (!configured()) {
    page('Not set up', '<h1>Booking is not set up yet</h1><p>Copy <code>api/config.sample.php</code> to <code>api/config.php</code> and fill it in. Until then the website sends booking requests on WhatsApp.</p>', '', true);
}

// An older version used one shared password. Turn it into an owner account called "admin".
if (users_count() === 0) {
    $legacy = (string) (cfg()['admin_password_hash'] ?? '') ?: (string) (setting('admin_hash') ?? '');
    if ($legacy !== '') {
        db()->prepare('INSERT INTO users (username, name, email, role, pass_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute(['admin', 'Clinic admin', '', 'owner', $legacy, now()->format('c')]);
        db()->prepare("DELETE FROM settings WHERE k = 'admin_hash'")->execute();
    }
}

$action = (string) ($_POST['action'] ?? '');
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'logout') { if (csrf_ok()) sign_out(); redirect('./'); }

// ---------- emergency recovery with reset_token from config.php ----------
if (isset($_GET['recover'])) {
    $token = (string) (cfg()['reset_token'] ?? '');
    $given = (string) $_GET['recover'];
    if (rate_limited('recover', 10, 900) || strlen($token) < 16 || !hash_equals($token, $given)) {
        page('Recovery', '<h1>Recovery link not valid</h1><p>Add a long random <code>reset_token</code> to <code>api/config.php</code>, then open <code>/admin/?recover=YOUR_TOKEN</code>.</p>', '', true);
    }
    $error = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && csrf_ok()) {
        $u = user_by_login(post('username'));
        if (!$u) $error = 'No account has that username or email.';
        elseif (!pw_ok((string) ($_POST['password'] ?? ''))) $error = 'Use at least ' . MIN_PASSWORD . ' characters.';
        elseif ($_POST['password'] !== ($_POST['confirm'] ?? '')) $error = 'The two passwords do not match.';
        else {
            set_password((int) $u['id'], (string) $_POST['password']);
            db()->prepare('UPDATE users SET active = 1 WHERE id = ?')->execute([$u['id']]);
            audit('recovery', 'password_reset', '', $u['username']);
            flash('Password updated for ' . $u['username'] . '. Now remove reset_token from config.php.');
            redirect('./');
        }
    }
    page('Recovery', '<h1>Reset a password</h1>' . ($error ? '<p class="err">' . h($error) . '</p>' : '')
        . '<form method="post" class="card">' . csrf_field()
        . '<label>Username or email<input name="username" autocomplete="username" required></label>'
        . '<label>New password<input type="password" name="password" autocomplete="new-password" minlength="' . MIN_PASSWORD . '" required></label>'
        . '<label>Repeat password<input type="password" name="confirm" autocomplete="new-password" minlength="' . MIN_PASSWORD . '" required></label>'
        . '<button class="btn">Save password</button></form>', '', true);
}

// ---------- first time setup ----------
if (users_count() === 0) {
    $token = (string) (cfg()['setup_token'] ?? '');
    $given = (string) ($_GET['setup'] ?? $_POST['setup'] ?? '');
    if ($given !== '' && rate_limited('setup', 10, 900)) page('Set up', '<h1>Too many attempts</h1><p>Wait 15 minutes and try again.</p>', '', true);
    if (strlen($token) < 16 || !hash_equals($token, $given)) {
        page('Set up', '<h1>Create the owner account</h1><p>Add a long random <code>setup_token</code> (16 characters or more) to <code>api/config.php</code>, then open <code>/admin/?setup=YOUR_TOKEN</code>.</p>', '', true);
    }
    $error = '';
    $v = ['name' => post('name'), 'username' => strtolower(post('username')), 'email' => strtolower(post('email'))];
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && csrf_ok()) {
        if (clean_text($v['name'], 60) === '') $error = 'Enter your name.';
        elseif (!valid_username($v['username'])) $error = 'Usernames use 3 to 30 lowercase letters, numbers, dots, dashes or underscores.';
        elseif ($v['email'] !== '' && !filter_var($v['email'], FILTER_VALIDATE_EMAIL)) $error = 'Enter a valid email, or leave it empty.';
        elseif (!pw_ok((string) ($_POST['password'] ?? ''))) $error = 'Use at least ' . MIN_PASSWORD . ' characters for the password.';
        elseif ($_POST['password'] !== ($_POST['confirm'] ?? '')) $error = 'The two passwords do not match.';
        else {
            $id = create_user($v['username'], clean_text($v['name'], 60), $v['email'], 'owner', (string) $_POST['password']);
            audit($v['username'], 'setup');
            sign_in(user_by_id($id));
            flash('Owner account created. Now remove setup_token from config.php.');
            redirect('./');
        }
    }
    page('Set up', '<h1>Create the owner account</h1><p class="muted">The owner can add staff accounts later.</p>' . ($error ? '<p class="err">' . h($error) . '</p>' : '')
        . '<form method="post" class="card">' . csrf_field() . '<input type="hidden" name="setup" value="' . h($given) . '">'
        . '<label>Your name<input name="name" value="' . h($v['name']) . '" autocomplete="name" required></label>'
        . '<label>Username<input name="username" value="' . h($v['username']) . '" autocomplete="username" pattern="[a-z0-9][a-z0-9._\-]{2,29}" required></label>'
        . '<label>Email <span class="opt">for password reset links</span><input type="email" name="email" value="' . h($v['email']) . '" autocomplete="email"></label>'
        . '<label>Password<input type="password" name="password" autocomplete="new-password" minlength="' . MIN_PASSWORD . '" required></label>'
        . '<label>Repeat password<input type="password" name="confirm" autocomplete="new-password" minlength="' . MIN_PASSWORD . '" required></label>'
        . '<button class="btn">Create account</button></form>', '', true);
}

// ---------- password reset from an emailed link ----------
if (isset($_GET['reset'])) {
    $raw = (string) $_GET['reset'];
    $st = db()->prepare('SELECT user_id FROM tokens WHERE hash = ? AND expires > ?');
    $st->execute([hash('sha256', $raw), time()]);
    $uid = (int) ($st->fetchColumn() ?: 0);
    $u = $uid ? user_by_id($uid) : null;
    if (!$u || (int) $u['active'] !== 1) page('Reset password', '<h1>This link has expired</h1><p>Reset links work once, for 30 minutes. <a href="?forgot">Send a new link</a>.</p>', '', true);
    $error = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && csrf_ok()) {
        if (!pw_ok((string) ($_POST['password'] ?? ''))) $error = 'Use at least ' . MIN_PASSWORD . ' characters.';
        elseif ($_POST['password'] !== ($_POST['confirm'] ?? '')) $error = 'The two passwords do not match.';
        else {
            set_password((int) $u['id'], (string) $_POST['password']);
            audit($u['username'], 'password_reset');
            sign_out();
            flash('Password changed. Sign in with your new password.');
            redirect('./');
        }
    }
    page('Reset password', '<h1>Choose a new password</h1><p class="muted">For ' . h($u['username']) . '</p>' . ($error ? '<p class="err">' . h($error) . '</p>' : '')
        . '<form method="post" class="card">' . csrf_field()
        . '<label>New password<input type="password" name="password" autocomplete="new-password" minlength="' . MIN_PASSWORD . '" required></label>'
        . '<label>Repeat password<input type="password" name="confirm" autocomplete="new-password" minlength="' . MIN_PASSWORD . '" required></label>'
        . '<button class="btn">Save password</button></form>', '', true);
}

// ---------- forgot password ----------
if (isset($_GET['forgot'])) {
    $sent = false;
    $error = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!csrf_ok()) $error = 'Your session expired. Please try again.';
        elseif (rate_limited('forgot', 5, 3600)) $error = 'Too many requests. Wait an hour, or ask the clinic owner to reset your password.';
        else {
            $u = user_by_login(post('login'));
            if ($u && (int) $u['active'] === 1 && $u['email'] !== '') {
                $raw = bin2hex(random_bytes(32));
                db()->prepare('INSERT INTO tokens (hash, user_id, expires) VALUES (?, ?, ?)')->execute([hash('sha256', $raw), $u['id'], time() + 1800]);
                $link = base_url() . '/admin/?reset=' . $raw;
                send_mail($u['email'], 'Reset your clinic admin password', "Hello {$u['name']},\n\nUse this link to choose a new password for the clinic admin panel. It works once, for 30 minutes:\n\n$link\n\nIf you did not ask for this, ignore this email. Your password stays the same.\n" . email_footer());
                audit($u['username'], 'reset_link');
            }
            $sent = true;
            usleep(300000);
        }
    }
    $body = $sent
        ? '<h1>Check your email</h1><p>If that account has an email address, a reset link is on its way. It works for 30 minutes.</p><p class="muted">No email on the account? Ask the clinic owner to reset your password from the Staff page.</p><p><a href="./">Back to sign in</a></p>'
        : '<h1>Forgot your password?</h1>' . ($error ? '<p class="err">' . h($error) . '</p>' : '')
            . '<form method="post" class="card">' . csrf_field() . '<label>Username or email<input name="login" autocomplete="username" required autofocus></label><button class="btn">Send reset link</button></form><p><a href="./">Back to sign in</a></p>';
    page('Forgot password', $body, '', true);
}

// ---------- session ----------
if (!empty($_SESSION['uid']) && (time() - (int) ($_SESSION['seen'] ?? 0)) > IDLE_SECONDS) { sign_out(); flash('You were signed out after 30 minutes without activity.', 'warn'); }
if (!empty($_SESSION['uid']) && !current_user()) sign_out();

// ---------- sign in ----------
if (!current_user()) {
    $error = '';
    $login = post('login');
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!csrf_ok()) $error = 'Your session expired. Please try again.';
        elseif (rate_limited('login', 5, 900)) $error = 'Too many attempts. Wait 15 minutes and try again.';
        else {
            $u = user_by_login($login);
            if ($u && (int) $u['active'] === 1 && password_verify((string) ($_POST['password'] ?? ''), (string) $u['pass_hash'])) {
                if (password_needs_rehash((string) $u['pass_hash'], PASSWORD_DEFAULT)) set_password((int) $u['id'], (string) $_POST['password']);
                sign_in(user_by_id((int) $u['id']));
                redirect('./');
            }
            $error = 'That username or password is not right.';
            usleep(400000);
        }
    }
    page('Sign in', '<div class="brand"><span class="dot"></span>' . h(clinic_name()) . '</div><h1>Sign in</h1>'
        . ($error ? '<p class="err">' . h($error) . '</p>' : '')
        . '<form method="post" class="card">' . csrf_field()
        . '<label>Username or email<input name="login" value="' . h($login) . '" autocomplete="username" required autofocus></label>'
        . '<label>Password<input type="password" name="password" autocomplete="current-password" required></label>'
        . '<button class="btn">Sign in</button></form><p><a href="?forgot">Forgot your password?</a></p>', '', true);
}

// ====================== signed in ======================
$me = current_user();
$_SESSION['seen'] = time();
$pdo = db();
maintenance();
$isOwner = $me['role'] === 'owner';
$view = (string) ($_GET['view'] ?? 'list');

// ---------- booking form helpers ----------
function booking_from_post(?array $old = null): array
{
    $b = [
        'date' => post('date'),
        'time' => post('time'),
        'duration' => (int) post('duration'),
        'reason' => post('reason'),
        'name' => clean_text(clean_name(post('name')), 60),
        'phone' => normalise_phone(post('phone')),
        'email' => strtolower(post('email')),
        'patient' => post('patient'),
        'notes' => clean_text((string) ($_POST['notes'] ?? ''), 500),
        'status' => post('status'),
        'source' => post('source'),
    ];
    if (!in_array($b['patient'], PATIENTS, true)) $b['patient'] = 'Myself';
    if (!array_key_exists($b['source'], SOURCES)) $b['source'] = $old['source'] ?? 'phone';
    if (!in_array($b['status'], STATUSES, true)) $b['status'] = 'confirmed';
    return $b;
}

function booking_problem(array $b): string
{
    if (!parse_date($b['date'])) return 'Choose a valid date.';
    if (!valid_hm($b['time'])) return 'Choose a valid time.';
    if (!in_array($b['duration'], DURATIONS, true)) return 'Choose how long the visit takes.';
    if (!array_key_exists($b['reason'], REASONS)) return 'Choose a reason for the visit.';
    if ($b['name'] === '') return "Enter the patient's name.";
    if ($b['phone'] !== '' && !valid_phone($b['phone'])) return 'Enter a 10 digit Indian mobile number, or leave it empty.';
    if ($b['email'] !== '' && !filter_var($b['email'], FILTER_VALIDATE_EMAIL)) return 'Enter a valid email address, or leave it empty.';
    return '';
}

function booking_form(array $b, string $error, ?int $id = null, bool $override = false): string
{
    $times = '';
    foreach (slot_times() as $t) $times .= '<option value="' . $t . '">' . nice_time($t) . '</option>';
    $durations = [];
    foreach (DURATIONS as $d) $durations[(string) $d] = $d < 60 ? "$d minutes" : ($d === 60 ? '1 hour' : ($d % 60 ? floor($d / 60) . ' h ' . ($d % 60) . ' min' : ($d / 60) . ' hours'));
    $statuses = $id ? array_combine(STATUSES, array_map('ucfirst', STATUSES)) : ['confirmed' => 'Confirmed', 'pending' => 'Pending (confirm later)'];
    $sources = SOURCES;
    if (!$id) unset($sources['website']);
    return ($error ? '<p class="err" role="alert">' . h($error) . '</p>' : '')
        . '<form method="post" class="card grid">' . csrf_field() . '<input type="hidden" name="action" value="save_booking">' . ($id ? '<input type="hidden" name="id" value="' . $id . '">' : '')
        . '<label>Date<input type="date" name="date" value="' . h($b['date']) . '" required></label>'
        . '<label>Time<input type="time" name="time" value="' . h($b['time']) . '" step="300" list="slot-times" required><datalist id="slot-times">' . $times . '</datalist></label>'
        . '<label>Length<select name="duration">' . opt($durations, (string) $b['duration']) . '</select></label>'
        . '<label>Reason<select name="reason">' . opt(REASONS, $b['reason']) . '</select></label>'
        . '<label>Patient name<input name="name" value="' . h($b['name']) . '" maxlength="60" required></label>'
        . '<label>Mobile <span class="opt">optional</span><input type="tel" name="phone" value="' . h($b['phone']) . '" inputmode="tel" maxlength="18" placeholder="98765 43210"></label>'
        . '<label>Email <span class="opt">optional, for confirmations</span><input type="email" name="email" value="' . h($b['email']) . '" maxlength="120"></label>'
        . '<label>Who is it for<select name="patient">' . opt(array_combine(PATIENTS, PATIENTS), $b['patient']) . '</select></label>'
        . '<label>How they booked<select name="source">' . opt($sources, $b['source']) . '</select></label>'
        . '<label>Status<select name="status">' . opt($statuses, $b['status']) . '</select></label>'
        . '<label class="full">Notes<textarea name="notes" rows="3" maxlength="500">' . h($b['notes']) . '</textarea></label>'
        . '<label class="check full"><input type="checkbox" name="override" value="1"' . ($override ? ' checked' : '') . '><span>Book even if this time is full, blocked or outside opening hours</span></label>'
        . ($id && $b['email'] !== '' ? '<label class="check full"><input type="checkbox" name="notify" value="1" checked><span>Email the patient if the time or status changes</span></label>' : '')
        . '<div class="full row-actions"><button class="btn">' . ($id ? 'Save changes' : 'Add booking') . '</button><a class="btn ghost" href="./">Cancel</a></div></form>';
}

function confirm_text(array $r): string
{
    return sprintf("Hello %s, this is %s. Your appointment on %s at %s is confirmed. Reference %s. See you soon.", explode(' ', $r['name'])[0], clinic_name(), nice_date($r['date']), nice_time($r['time']), $r['ref']);
}
function reminder_text(array $r): string
{
    return sprintf("Hello %s, a reminder from %s: your appointment is on %s at %s. Reference %s. Reply here if you need to change it.", explode(' ', $r['name'])[0], clinic_name(), nice_date($r['date']), nice_time($r['time']), $r['ref']);
}

// ---------- POST actions ----------
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrf_ok()) { flash('Your session expired. Please try again.', 'err'); redirect('./'); }
    $back = (string) ($_POST['back'] ?? './');
    if (!preg_match('/^\.\/(\?[A-Za-z0-9=&_%.+\-]*)?$/', $back)) $back = './';

    if ($action === 'status') {
        $id = (int) post('id');
        $status = post('status');
        $cur = booking_by_id($id);
        if ($cur && in_array($status, ACTIVE, true) && !in_array($cur['status'], ACTIVE, true)) {
            $why = range_problem($cur['date'], to_min($cur['time']), (int) $cur['duration'], busy_on($cur['date'], $id), blocks_on($cur['date']));
            if ($why !== '') flash("Heads up: {$cur['ref']} now overlaps a " . ($why === 'full' ? 'full' : 'blocked or closed') . ' time. Move it if needed.', 'warn');
        }
        $old = set_status($id, $status);
        if ($old) {
            audit($me['username'], 'status', $old['ref'], "{$old['status']} to $status");
            $new = booking_by_id($id);
            if ($status === 'confirmed' && $old['status'] !== 'confirmed') email_patient($new, 'confirmed');
            if ($status === 'cancelled' && $old['status'] !== 'cancelled') email_patient($new, 'cancelled');
            flash("{$old['ref']} is now $status.");
        }
        redirect($back);
    }

    if ($action === 'save_booking') {
        $id = (int) post('id');
        $old = $id ? booking_by_id($id) : null;
        if ($id && !$old) { flash('That booking no longer exists.', 'err'); redirect('./'); }
        $b = booking_from_post($old);
        $error = booking_problem($b);
        if (!$error) {
            $override = isset($_POST['override']);
            if ($old) {
                $r = update_booking($id, $b, $override);
                if ($r['ok']) {
                    $new = booking_by_id($id);
                    audit($me['username'], 'edit', $new['ref'], $r['moved'] ? "Moved from {$old['date']} {$old['time']} to {$b['date']} {$b['time']}" : 'Details updated');
                    if (isset($_POST['notify'])) {
                        if ($b['status'] === 'cancelled' && $old['status'] !== 'cancelled') email_patient($new, 'cancelled');
                        elseif ($r['moved'] && in_array($b['status'], ACTIVE, true)) email_patient($new, 'moved');
                        elseif ($b['status'] === 'confirmed' && $old['status'] !== 'confirmed') email_patient($new, 'confirmed');
                    }
                    flash("Saved {$new['ref']}: " . nice_date($b['date']) . ' at ' . nice_time($b['time']) . '.');
                    redirect('./?view=day&date=' . $b['date']);
                }
                $error = booking_error_message($r['error']);
            } else {
                $b['created_by'] = $me['username'];
                $r = create_booking($b, $override);
                if ($r['ok']) {
                    audit($me['username'], 'create', $r['ref'], SOURCES[$b['source']] . " {$b['date']} {$b['time']}");
                    $new = booking_by_id($r['id']);
                    if ($b['status'] === 'confirmed') email_patient($new, 'confirmed');
                    flash("Added {$r['ref']} for " . nice_date($b['date']) . ' at ' . nice_time($b['time']) . '.');
                    redirect('./?view=day&date=' . $b['date']);
                }
                $error = booking_error_message($r['error']);
            }
        }
        $_SESSION['form'] = ['b' => $b, 'error' => $error, 'override' => isset($_POST['override'])];
        redirect($id ? "./?view=edit&id=$id" : './?view=new');
    }

    if ($action === 'delete') {
        $old = booking_by_id((int) post('id'));
        if ($old) {
            db()->prepare('DELETE FROM bookings WHERE id = ?')->execute([$old['id']]);
            audit($me['username'], 'delete', $old['ref'], "{$old['name']}, {$old['date']} {$old['time']}");
            flash("Deleted {$old['ref']} permanently.");
        }
        redirect('./');
    }

    if ($action === 'add_block') {
        $date = post('date');
        $whole = isset($_POST['whole']);
        $start = $whole ? '' : post('start');
        $end = $whole ? '' : post('end');
        $note = clean_text(post('note'), 80);
        if (!parse_date($date)) flash('Choose a valid date.', 'err');
        elseif (!$whole && (!valid_hm($start) || !valid_hm($end) || to_min($start) >= to_min($end))) flash('Choose a start time before the end time, or tick Whole day.', 'err');
        else {
            db()->prepare('INSERT INTO blocks (date, start, end, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)')->execute([$date, $start, $end, $note, $me['username'], now()->format('c')]);
            audit($me['username'], 'block', '', "$date " . ($whole ? 'whole day' : "$start to $end") . ($note ? " ($note)" : ''));
            flash('Blocked ' . nice_date($date) . ($whole ? ', whole day.' : ', ' . nice_time($start) . ' to ' . nice_time($end) . '.'));
            $st = db()->prepare("SELECT ref, time, duration, name FROM bookings WHERE date = ? AND status IN ('pending','confirmed') ORDER BY time");
            $st->execute([$date]);
            $clash = array_filter($st->fetchAll(), static fn ($r) => $whole || (to_min($r['time']) < to_min($end) && to_min($r['time']) + (int) $r['duration'] > to_min($start)));
            if ($clash) flash(count($clash) === 1 ? '1 booking overlaps this block and was not changed: ' : count($clash) . ' bookings overlap this block and were not changed: ' . implode(', ', array_map(static fn ($r) => nice_time($r['time']) . ' ' . $r['name'] . ' (' . $r['ref'] . ')', $clash)) . '. Move or cancel ' . (count($clash) === 1 ? 'it' : 'them') . ' if needed.', 'warn');
        }
        redirect('./?view=blocks');
    }

    if ($action === 'remove_block') {
        $st = db()->prepare('SELECT * FROM blocks WHERE id = ?');
        $st->execute([(int) post('id')]);
        if ($bl = $st->fetch()) {
            db()->prepare('DELETE FROM blocks WHERE id = ?')->execute([$bl['id']]);
            audit($me['username'], 'unblock', '', "{$bl['date']} " . ($bl['start'] === '' ? 'whole day' : "{$bl['start']} to {$bl['end']}"));
            flash('Removed the block on ' . nice_date($bl['date']) . '.');
        }
        redirect('./?view=blocks');
    }

    if ($action === 'reminded') {
        $b = booking_by_id((int) post('id'));
        if ($b) {
            db()->prepare('UPDATE bookings SET reminder_wa_at = ? WHERE id = ?')->execute([now()->format('c'), $b['id']]);
            audit($me['username'], 'reminder', $b['ref'], 'WhatsApp reminder marked as sent');
        }
        redirect($back);
    }

    if ($action === 'change_password') {
        if (!password_verify((string) ($_POST['current'] ?? ''), (string) $me['pass_hash'])) flash('Your current password is not right.', 'err');
        elseif (!pw_ok((string) ($_POST['password'] ?? ''))) flash('Use at least ' . MIN_PASSWORD . ' characters.', 'err');
        elseif ($_POST['password'] !== ($_POST['confirm'] ?? '')) flash('The two new passwords do not match.', 'err');
        else {
            set_password((int) $me['id'], (string) $_POST['password']);
            $_SESSION['fp'] = fingerprint(user_by_id((int) $me['id']));
            audit($me['username'], 'password_change');
            flash('Password changed. Other devices signed in to this account are signed out.');
        }
        redirect('./?view=account');
    }

    if ($action === 'update_profile') {
        $email = strtolower(post('email'));
        $name = clean_text(post('name'), 60);
        if ($name === '') flash('Enter your name.', 'err');
        elseif ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) flash('Enter a valid email, or leave it empty.', 'err');
        else {
            db()->prepare('UPDATE users SET name = ?, email = ? WHERE id = ?')->execute([$name, $email, $me['id']]);
            flash('Profile saved.');
        }
        redirect('./?view=account');
    }

    // ----- owner only -----
    if (in_array($action, ['add_user', 'reset_user', 'toggle_user', 'role_user'], true)) {
        if (!$isOwner) { flash('Only the clinic owner can manage staff.', 'err'); redirect('./'); }
        if ($action === 'add_user') {
            $username = strtolower(post('username'));
            $name = clean_text(post('name'), 60);
            $email = strtolower(post('email'));
            $role = post('role') === 'owner' ? 'owner' : 'staff';
            if ($name === '') flash('Enter the name.', 'err');
            elseif (!valid_username($username)) flash('Usernames use 3 to 30 lowercase letters, numbers, dots, dashes or underscores.', 'err');
            elseif (user_by_login($username)) flash('That username is taken.', 'err');
            elseif ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) flash('Enter a valid email, or leave it empty.', 'err');
            elseif (!pw_ok((string) ($_POST['password'] ?? ''))) flash('Give a temporary password of at least ' . MIN_PASSWORD . ' characters.', 'err');
            else {
                create_user($username, $name, $email, $role, (string) $_POST['password']);
                audit($me['username'], 'add_user', '', "$username ($role)");
                flash("Account created for $name. Share the username and temporary password in person, and ask them to change it under My account.");
            }
        } else {
            $u = user_by_id((int) post('id'));
            if (!$u) redirect('./?view=staff');
            if ($action === 'reset_user') {
                if (!pw_ok((string) ($_POST['password'] ?? ''))) flash('Give a temporary password of at least ' . MIN_PASSWORD . ' characters.', 'err');
                else { set_password((int) $u['id'], (string) $_POST['password']); audit($me['username'], 'reset_user', '', $u['username']); flash("New temporary password set for {$u['username']}."); }
            }
            if ($action === 'toggle_user') {
                if ((int) $u['id'] === (int) $me['id']) flash('You cannot turn off your own account.', 'err');
                elseif ((int) $u['active'] === 1 && $u['role'] === 'owner' && owners_active() <= 1) flash('Keep at least one active owner.', 'err');
                else {
                    $to = (int) $u['active'] === 1 ? 0 : 1;
                    db()->prepare('UPDATE users SET active = ? WHERE id = ?')->execute([$to, $u['id']]);
                    audit($me['username'], $to ? 'enable_user' : 'disable_user', '', $u['username']);
                    flash(($to ? 'Turned on ' : 'Turned off ') . $u['username'] . '.');
                }
            }
            if ($action === 'role_user') {
                $role = $u['role'] === 'owner' ? 'staff' : 'owner';
                if ($role === 'staff' && owners_active() <= 1 && (int) $u['active'] === 1) flash('Keep at least one active owner.', 'err');
                else {
                    db()->prepare('UPDATE users SET role = ? WHERE id = ?')->execute([$role, $u['id']]);
                    audit($me['username'], 'role_user', '', "{$u['username']} to $role");
                    flash("{$u['username']} is now " . ($role === 'owner' ? 'an owner.' : 'staff.'));
                }
            }
        }
        redirect('./?view=staff');
    }
    redirect('./');
}

function booking_by_ref(string $ref): ?array
{
    $st = db()->prepare('SELECT * FROM bookings WHERE ref = ?');
    $st->execute([$ref]);
    return $st->fetch() ?: null;
}

// ---------- shared row rendering ----------
function booking_row(array $r, string $back): string
{
    $wa = $r['phone'] !== '' ? wa_link($r['phone'], $r['status'] === 'pending' ? confirm_text($r) : reminder_text($r)) : '';
    $actions = '';
    foreach (['confirmed' => 'Confirm', 'completed' => 'Done', 'cancelled' => 'Cancel', 'pending' => 'Reopen'] as $s => $label) {
        if ($s === $r['status']) continue;
        if ($s === 'pending' && !in_array($r['status'], ['cancelled', 'completed'], true)) continue;
        if ($s === 'completed' && $r['status'] === 'cancelled') continue;
        $actions .= '<form method="post">' . csrf_field() . '<input type="hidden" name="action" value="status"><input type="hidden" name="id" value="' . (int) $r['id'] . '"><input type="hidden" name="back" value="' . h($back) . '"><input type="hidden" name="status" value="' . h($s) . '"><button class="btn sm ' . h($s) . '">' . h($label) . '</button></form>';
    }
    $len = (int) $r['duration'] !== step() ? ' · ' . (int) $r['duration'] . ' min' : '';
    $src = $r['source'] !== 'website' ? '<span class="badge src">' . h(SOURCES[$r['source']] ?? $r['source']) . '</span>' : '';
    return '<article class="row s-' . h($r['status']) . '">'
        . '<div class="when"><b>' . h(nice_date($r['date'])) . '</b><span>' . h(nice_time($r['time'])) . h($len) . '</span></div>'
        . '<div class="who"><b>' . h($r['name']) . '</b><span>' . ($r['phone'] !== '' ? '<a href="tel:+91' . h($r['phone']) . '">' . h(nice_phone($r['phone'])) . '</a> · ' : '') . h($r['patient']) . '</span>' . ($r['email'] !== '' ? '<span>' . h($r['email']) . '</span>' : '') . '</div>'
        . '<div class="what"><b>' . h(REASONS[$r['reason']] ?? $r['reason']) . '</b>' . ($r['notes'] !== '' ? '<span>' . nl2br(h($r['notes'])) . '</span>' : '') . '</div>'
        . '<div class="meta"><span class="badge">' . h($r['status']) . '</span>' . $src . '<code>' . h($r['ref']) . '</code></div>'
        . '<div class="acts">' . ($wa ? '<a class="btn sm ghost" href="' . h($wa) . '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' : '') . $actions
        . '<a class="btn sm ghost" href="?view=edit&amp;id=' . (int) $r['id'] . '">Edit</a></div>'
        . '</article>';
}

// ---------- views ----------
if ($view === 'new' || $view === 'edit') {
    $id = $view === 'edit' ? (int) ($_GET['id'] ?? 0) : null;
    $row = $id ? booking_by_id($id) : null;
    if ($id && !$row) { flash('That booking no longer exists.', 'err'); redirect('./'); }
    $saved = $_SESSION['form'] ?? null;
    unset($_SESSION['form']);
    $b = $saved['b'] ?? ($row ?: ['date' => (string) ($_GET['date'] ?? today()), 'time' => (string) ($_GET['time'] ?? ''), 'duration' => step(), 'reason' => 'dental-checkup-and-cleaning',
        'name' => '', 'phone' => '', 'email' => '', 'patient' => 'Myself', 'notes' => '', 'status' => 'confirmed', 'source' => 'phone']);
    $title = $id ? 'Edit ' . $row['ref'] : 'New booking';
    $intro = $id
        ? '<p class="muted">Booked ' . h(SOURCES[$row['source']] ?? $row['source']) . ($row['created_by'] && $row['created_by'] !== 'website' ? ' by ' . h($row['created_by']) : '') . ' on ' . h(nice_date(substr($row['created_at'], 0, 10))) . '. <a href="?view=delete&amp;id=' . $id . '" class="danger">Delete this booking</a></p>'
        : '<p class="muted">Add phone, WhatsApp and walk-in appointments here so the website never offers the same time to someone else.</p>';
    page($title, "<h1>" . h($title) . "</h1>$intro" . booking_form($b, (string) ($saved['error'] ?? ''), $id, (bool) ($saved['override'] ?? false)), $id ? 'list' : 'new');
}

if ($view === 'delete') {
    $row = booking_by_id((int) ($_GET['id'] ?? 0));
    if (!$row) redirect('./');
    page('Delete booking', '<h1>Delete ' . h($row['ref']) . '?</h1><p>' . h($row['name']) . ', ' . h(nice_date($row['date'])) . ' at ' . h(nice_time($row['time'])) . '.</p>'
        . '<p class="warn">Deleting removes this request and the patient\'s details for good. To keep a record, cancel it instead. Delete when a patient asks for their information to be removed.</p>'
        . '<form method="post" class="row-actions">' . csrf_field() . '<input type="hidden" name="action" value="delete"><input type="hidden" name="id" value="' . (int) $row['id'] . '"><button class="btn danger-btn">Delete permanently</button><a class="btn ghost" href="?view=edit&amp;id=' . (int) $row['id'] . '">Keep it</a></form>', 'list', true);
}

if ($view === 'blocks') {
    $st = db()->prepare('SELECT * FROM blocks WHERE date >= ? ORDER BY date, start');
    $st->execute([today()]);
    $list = '';
    foreach ($st->fetchAll() as $bl) {
        $list .= '<li><div><b>' . h(nice_date($bl['date'])) . '</b><span>' . ($bl['start'] === '' ? 'Whole day' : h(nice_time($bl['start']) . ' to ' . nice_time($bl['end']))) . ($bl['note'] !== '' ? ' · ' . h($bl['note']) : '') . '</span></div>'
            . '<form method="post">' . csrf_field() . '<input type="hidden" name="action" value="remove_block"><input type="hidden" name="id" value="' . (int) $bl['id'] . '"><button class="btn sm ghost">Remove</button></form></li>';
    }
    $holidays = array_filter((array) cfg()['closed_dates'], static fn ($d) => $d >= today());
    sort($holidays);
    $hol = $holidays ? '<h2>Holidays from the website settings</h2><ul class="plain">' . implode('', array_map(static fn ($d) => '<li>' . h(long_date($d)) . '</li>', $holidays)) . '</ul>' : '';
    page('Block time', '<h1>Block time</h1><p class="muted">Holidays, leave, a conference or a busy afternoon. Blocked times disappear from the website calendar straight away.</p>'
        . '<form method="post" class="card grid">' . csrf_field() . '<input type="hidden" name="action" value="add_block">'
        . '<label>Date<input type="date" name="date" value="' . h(today()) . '" min="' . h(today()) . '" required></label>'
        . '<label class="check"><input type="checkbox" name="whole" value="1"><span>Whole day</span></label>'
        . '<label>From<input type="time" name="start" value="10:00" step="300"></label>'
        . '<label>To<input type="time" name="end" value="14:00" step="300"></label>'
        . '<label class="full">Note <span class="opt">only staff see this</span><input name="note" maxlength="80" placeholder="Doctor at a conference"></label>'
        . '<div class="full"><button class="btn">Block this time</button></div></form>'
        . '<h2>Upcoming blocks</h2>' . ($list ? '<ul class="blocks">' . $list . '</ul>' : '<p class="empty">No blocked times.</p>') . $hol, 'blocks');
}

if ($view === 'reminders') {
    $date = parse_date((string) ($_GET['date'] ?? '')) ? (string) $_GET['date'] : now()->modify('+1 day')->format('Y-m-d');
    $st = db()->prepare("SELECT * FROM bookings WHERE date = ? AND status IN ('pending','confirmed') ORDER BY time");
    $st->execute([$date]);
    $rows = '';
    foreach ($st->fetchAll() as $r) {
        $email = $r['email'] === '' ? 'No email given' : ($r['reminder_email_at'] !== '' ? 'Email reminder sent' : ($r['status'] === 'confirmed' ? 'Email reminder goes out automatically' : 'Confirm it to send an email reminder'));
        $wa = $r['phone'] !== '' ? '<a class="btn sm" href="' . h(wa_link($r['phone'], reminder_text($r))) . '" target="_blank" rel="noopener noreferrer">Send WhatsApp reminder</a>' : '<span class="muted">No mobile number</span>';
        $mark = $r['reminder_wa_at'] !== '' ? '<span class="badge ok-badge">WhatsApp sent</span>'
            : '<form method="post">' . csrf_field() . '<input type="hidden" name="action" value="reminded"><input type="hidden" name="id" value="' . (int) $r['id'] . '"><input type="hidden" name="back" value="./?view=reminders&amp;date=' . h($date) . '"><button class="btn sm ghost">Mark as sent</button></form>';
        $rows .= '<article class="row s-' . h($r['status']) . '"><div class="when"><b>' . h(nice_time($r['time'])) . '</b><span>' . h(ucfirst($r['status'])) . '</span></div>'
            . '<div class="who"><b>' . h($r['name']) . '</b><span>' . h(nice_phone($r['phone'])) . '</span></div><div class="what"><b>' . h(REASONS[$r['reason']] ?? $r['reason']) . '</b><span>' . h($email) . '</span></div>'
            . '<div class="meta"><code>' . h($r['ref']) . '</code></div><div class="acts">' . $wa . $mark . '</div></article>';
    }
    page('Reminders', '<h1>Reminders</h1><p class="muted">Patients who gave an email get a reminder automatically the day before. Use WhatsApp for everyone else.</p>'
        . '<form class="inline" method="get"><input type="hidden" name="view" value="reminders"><label>Day<input type="date" name="date" value="' . h($date) . '"></label><button class="btn sm ghost">Show</button></form>'
        . '<h2>' . h(long_date($date)) . '</h2><section class="list">' . ($rows ?: '<p class="empty">No appointments on this day.</p>') . '</section>', 'reminders');
}

if ($view === 'insights') {
    $since = now()->modify('-30 days')->format('c');
    $q = static function (string $sql, array $p = []) { $st = db()->prepare($sql); $st->execute($p); return $st; };
    $total = (int) $q('SELECT COUNT(*) FROM bookings WHERE created_at >= ?', [$since])->fetchColumn();
    $web = (int) $q("SELECT COUNT(*) FROM bookings WHERE created_at >= ? AND source = 'website'", [$since])->fetchColumn();
    $conf = (int) $q("SELECT COUNT(*) FROM bookings WHERE created_at >= ? AND status IN ('confirmed','completed')", [$since])->fetchColumn();
    $canc = (int) $q("SELECT COUNT(*) FROM bookings WHERE created_at >= ? AND status = 'cancelled'", [$since])->fetchColumn();
    $up = (int) $q("SELECT COUNT(*) FROM bookings WHERE date >= ? AND status IN ('pending','confirmed')", [today()])->fetchColumn();
    $bars = static function (array $rows, string $label): string {
        if (!$rows) return '<p class="empty">Nothing yet.</p>';
        $max = max(array_column($rows, 'c')) ?: 1;
        $o = '<table class="bars"><thead><tr><th scope="col">' . h($label) . '</th><th scope="col">Requests</th></tr></thead><tbody>';
        foreach ($rows as $r) $o .= '<tr><th scope="row">' . h((string) $r['k']) . '</th><td><progress max="' . (int) $max . '" value="' . (int) $r['c'] . '"></progress><span>' . (int) $r['c'] . '</span></td></tr>';
        return $o . '</tbody></table>';
    };
    $byReason = array_map(static fn ($r) => ['k' => REASONS[$r['k']] ?? $r['k'], 'c' => $r['c']], $q('SELECT reason AS k, COUNT(*) AS c FROM bookings WHERE created_at >= ? GROUP BY reason ORDER BY c DESC', [$since])->fetchAll());
    $bySource = array_map(static fn ($r) => ['k' => SOURCES[$r['k']] ?? $r['k'], 'c' => $r['c']], $q('SELECT source AS k, COUNT(*) AS c FROM bookings WHERE created_at >= ? GROUP BY source ORDER BY c DESC', [$since])->fetchAll());
    $days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    $byDay = array_map(static fn ($r) => ['k' => $days[(int) $r['k']], 'c' => $r['c']], $q("SELECT strftime('%w', date) AS k, COUNT(*) AS c FROM bookings WHERE created_at >= ? AND status != 'cancelled' GROUP BY k ORDER BY k", [$since])->fetchAll());
    $byHour = array_map(static fn ($r) => ['k' => nice_time(sprintf('%02d:00', (int) $r['k'])) . ' hour', 'c' => $r['c']], $q("SELECT CAST(substr(time, 1, 2) AS INTEGER) AS k, COUNT(*) AS c FROM bookings WHERE created_at >= ? AND status != 'cancelled' GROUP BY k ORDER BY k", [$since])->fetchAll());
    $log = '';
    foreach ($q('SELECT * FROM audit ORDER BY id DESC LIMIT 40')->fetchAll() as $a) {
        $log .= '<tr><td>' . h(nice_date(substr($a['at'], 0, 10)) . ', ' . substr($a['at'], 11, 5)) . '</td><td>' . h($a['actor']) . '</td><td>' . h(str_replace('_', ' ', $a['action'])) . '</td><td>' . h($a['ref']) . '</td><td>' . h($a['detail']) . '</td></tr>';
    }
    $rate = $total ? round($conf / $total * 100) : 0;
    page('Insights', '<h1>Insights</h1><p class="muted">Requests made in the last 30 days.</p>'
        . '<div class="stats five"><div><b>' . $total . '</b><span>Requests</span></div><div><b>' . $web . '</b><span>From the website</span></div><div><b>' . $rate . '%</b><span>Confirmed or done</span></div><div><b>' . $canc . '</b><span>Cancelled</span></div><div><b>' . $up . '</b><span>Upcoming now</span></div></div>'
        . '<div class="two"><section><h2>By reason</h2>' . $bars($byReason, 'Reason') . '</section><section><h2>How patients booked</h2>' . $bars($bySource, 'Source') . '</section>'
        . '<section><h2>Busiest days</h2>' . $bars($byDay, 'Day') . '</section><section><h2>Busiest times</h2>' . $bars($byHour, 'Time') . '</section></div>'
        . '<h2>Recent activity</h2><div class="tablewrap"><table class="log"><thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">What</th><th scope="col">Booking</th><th scope="col">Details</th></tr></thead><tbody>' . ($log ?: '<tr><td colspan="5">No activity yet.</td></tr>') . '</tbody></table></div>', 'insights');
}

if ($view === 'staff') {
    if (!$isOwner) redirect('./');
    $rows = '';
    foreach (db()->query('SELECT * FROM users ORDER BY active DESC, role, name')->fetchAll() as $u) {
        $self = (int) $u['id'] === (int) $me['id'];
        $rows .= '<article class="staff' . ((int) $u['active'] ? '' : ' off') . '"><div><b>' . h($u['name']) . ($self ? ' (you)' : '') . '</b><span>' . h($u['username']) . ($u['email'] ? ' · ' . h($u['email']) : '') . '</span><span>' . h(ucfirst($u['role'])) . ((int) $u['active'] ? '' : ' · turned off') . ' · last sign in ' . h($u['last_login'] ? nice_date(substr($u['last_login'], 0, 10)) : 'never') . '</span></div>'
            . '<div class="acts">'
            . '<form method="post" class="inline">' . csrf_field() . '<input type="hidden" name="action" value="reset_user"><input type="hidden" name="id" value="' . (int) $u['id'] . '"><input type="password" name="password" placeholder="New temporary password" minlength="' . MIN_PASSWORD . '" autocomplete="new-password" aria-label="New temporary password for ' . h($u['username']) . '" required><button class="btn sm ghost">Set password</button></form>'
            . ($self ? '' : '<form method="post">' . csrf_field() . '<input type="hidden" name="action" value="role_user"><input type="hidden" name="id" value="' . (int) $u['id'] . '"><button class="btn sm ghost">' . ($u['role'] === 'owner' ? 'Make staff' : 'Make owner') . '</button></form>'
                . '<form method="post">' . csrf_field() . '<input type="hidden" name="action" value="toggle_user"><input type="hidden" name="id" value="' . (int) $u['id'] . '"><button class="btn sm ' . ((int) $u['active'] ? 'cancelled' : 'confirmed') . '">' . ((int) $u['active'] ? 'Turn off' : 'Turn on') . '</button></form>')
            . '</div></article>';
    }
    page('Staff', '<h1>Staff</h1><p class="muted">Owners can manage staff. Staff can manage appointments and blocked times.</p><section class="list">' . $rows . '</section>'
        . '<h2>Add someone</h2><form method="post" class="card grid">' . csrf_field() . '<input type="hidden" name="action" value="add_user">'
        . '<label>Name<input name="name" maxlength="60" required></label>'
        . '<label>Username<input name="username" pattern="[a-z0-9][a-z0-9._\-]{2,29}" autocomplete="off" required></label>'
        . '<label>Email <span class="opt">for password reset links</span><input type="email" name="email"></label>'
        . '<label>Role<select name="role"><option value="staff">Staff</option><option value="owner">Owner</option></select></label>'
        . '<label class="full">Temporary password<input type="password" name="password" minlength="' . MIN_PASSWORD . '" autocomplete="new-password" required></label>'
        . '<div class="full"><button class="btn">Create account</button></div></form>', 'staff');
}

if ($view === 'account') {
    page('My account', '<h1>My account</h1>'
        . '<h2>Profile</h2><form method="post" class="card grid">' . csrf_field() . '<input type="hidden" name="action" value="update_profile">'
        . '<label>Name<input name="name" value="' . h($me['name']) . '" maxlength="60" required></label>'
        . '<label>Email <span class="opt">for password reset links</span><input type="email" name="email" value="' . h($me['email']) . '"></label>'
        . '<p class="muted full">Username: <b>' . h($me['username']) . '</b> · ' . h(ucfirst($me['role'])) . '</p><div class="full"><button class="btn">Save profile</button></div></form>'
        . '<h2>Change password</h2><form method="post" class="card grid">' . csrf_field() . '<input type="hidden" name="action" value="change_password">'
        . '<label class="full">Current password<input type="password" name="current" autocomplete="current-password" required></label>'
        . '<label>New password<input type="password" name="password" autocomplete="new-password" minlength="' . MIN_PASSWORD . '" required></label>'
        . '<label>Repeat new password<input type="password" name="confirm" autocomplete="new-password" minlength="' . MIN_PASSWORD . '" required></label>'
        . '<div class="full"><button class="btn">Change password</button></div></form>', 'account');
}

// ---------- appointment lists ----------
$today = today();
if ($view === 'day') {
    $day = parse_date((string) ($_GET['date'] ?? '')) ? (string) $_GET['date'] : $today;
    $st = db()->prepare('SELECT * FROM bookings WHERE date = ? ORDER BY time, id');
    $st->execute([$day]);
    $rows = $st->fetchAll();
    $blocks = blocks_on($day);
    $prev = (new DateTimeImmutable($day))->modify('-1 day')->format('Y-m-d');
    $next = (new DateTimeImmutable($day))->modify('+1 day')->format('Y-m-d');
    $closed = day_closed($day, $blocks);
    $bl = '';
    foreach ($blocks as $b) $bl .= '<p class="warn">Blocked ' . ($b['start'] === '' ? 'all day' : h(nice_time($b['start']) . ' to ' . nice_time($b['end']))) . ($b['note'] !== '' ? ': ' . h($b['note']) : '') . '</p>';
    if ($closed && !$blocks) $bl .= '<p class="warn">The clinic is closed on this day.</p>';
    $back = './?view=day&date=' . $day;
    $list = implode('', array_map(static fn ($r) => booking_row($r, $back), $rows));
    page('Day', '<h1>' . h(long_date($day)) . '</h1>'
        . '<div class="daynav"><a class="btn sm ghost" href="?view=day&amp;date=' . $prev . '">Previous day</a><a class="btn sm ghost" href="?view=day&amp;date=' . $today . '">Today</a><a class="btn sm ghost" href="?view=day&amp;date=' . $next . '">Next day</a>'
        . '<form class="inline" method="get"><input type="hidden" name="view" value="day"><input type="date" name="date" value="' . h($day) . '" aria-label="Go to date"><button class="btn sm ghost">Go</button></form>'
        . '<a class="btn sm" href="?view=new&amp;date=' . h($day) . '">Add booking on this day</a></div>'
        . $bl . '<section class="list">' . ($list ?: '<p class="empty">No appointments on this day.</p>') . '</section>', 'list');
}

$filter = (string) ($_GET['f'] ?? 'upcoming');
[$where, $params, $order] = match ($filter) {
    'today' => ["date = ? AND status IN ('pending','confirmed')", [$today], 'time ASC'],
    'pending' => ["status = 'pending' AND date >= ?", [$today], 'date ASC, time ASC'],
    'past' => ['date < ?', [$today], 'date DESC, time DESC'],
    'cancelled' => ["status = 'cancelled'", [], 'date DESC, time DESC'],
    'all' => ['1 = 1', [], 'date DESC, time DESC'],
    default => ["date >= ? AND status IN ('pending','confirmed')", [$today], 'date ASC, time ASC'],
};
$search = trim((string) ($_GET['q'] ?? ''));
if ($search !== '') {
    $digits = preg_replace('/\D/', '', $search) ?? '';
    $where .= ' AND (name LIKE ? OR ref LIKE ?' . (strlen($digits) >= 4 ? ' OR phone LIKE ?' : '') . ')';
    $like = '%' . str_replace(['%', '_'], ['\%', '\_'], $search) . '%';
    array_push($params, $like, $like);
    if (strlen($digits) >= 4) $params[] = '%' . $digits . '%';
    $where = str_replace('LIKE ?', "LIKE ? ESCAPE '\\'", $where);
}
$st = db()->prepare("SELECT * FROM bookings WHERE $where ORDER BY $order LIMIT 500");
$st->execute($params);
$rows = $st->fetchAll();

if (($_GET['export'] ?? '') === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="appointments-' . $today . '.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");
    $safe = static fn ($v) => preg_match('/^[=+\-@\t\r]/', (string) $v) ? "'" . $v : $v;   // stops spreadsheet formula injection
    fputcsv($out, ['Reference', 'Day', 'Time', 'Minutes', 'Reason', 'Name', 'Mobile', 'Email', 'For', 'Note', 'Status', 'Booked via', 'Added by', 'Requested']);
    foreach ($rows as $r) fputcsv($out, array_map($safe, [$r['ref'], $r['date'], $r['time'], $r['duration'], REASONS[$r['reason']] ?? $r['reason'], $r['name'],
        $r['phone'] !== '' ? substr($r['phone'], 0, 5) . ' ' . substr($r['phone'], 5) : '', $r['email'], $r['patient'], $r['notes'], $r['status'], SOURCES[$r['source']] ?? $r['source'], $r['created_by'], $r['created_at']]));
    audit($me['username'], 'export', '', count($rows) . " rows ($filter)");
    exit;
}

$cq = db()->prepare("SELECT
    SUM(CASE WHEN date = :d AND status IN ('pending','confirmed') THEN 1 ELSE 0 END) AS today,
    SUM(CASE WHEN date >= :d AND status = 'pending' THEN 1 ELSE 0 END) AS pending,
    SUM(CASE WHEN date >= :d AND status IN ('pending','confirmed') THEN 1 ELSE 0 END) AS upcoming
    FROM bookings");
$cq->execute([':d' => $today]);
$counts = $cq->fetch() ?: [];
$tabs = ['upcoming' => 'Upcoming', 'today' => 'Today', 'pending' => 'To confirm', 'past' => 'Past', 'cancelled' => 'Cancelled', 'all' => 'All'];
$nav = '';
foreach ($tabs as $k => $label) $nav .= '<a href="?f=' . h($k) . '"' . ($filter === $k ? ' aria-current="page"' : '') . '>' . h($label) . '</a>';
$back = './?' . http_build_query(array_filter(['f' => $filter, 'q' => $search]));
$list = implode('', array_map(static fn ($r) => booking_row($r, $back), $rows));
page('Appointments', '<div class="titlebar"><h1>Appointments</h1><div class="row-actions"><a class="btn" href="?view=new">New booking</a><a class="btn ghost" href="?' . h(http_build_query(array_filter(['f' => $filter, 'q' => $search, 'export' => 'csv']))) . '">Export CSV</a></div></div>'
    . '<div class="stats"><a href="?view=day&amp;date=' . h($today) . '"><b>' . (int) ($counts['today'] ?? 0) . '</b><span>Today</span></a><a href="?f=pending"><b>' . (int) ($counts['pending'] ?? 0) . '</b><span>To confirm</span></a><a href="?f=upcoming"><b>' . (int) ($counts['upcoming'] ?? 0) . '</b><span>Upcoming</span></a></div>'
    . '<div class="filters"><nav class="tabs" aria-label="Filter">' . $nav . '</nav><form class="inline" method="get"><input type="hidden" name="f" value="' . h($filter) . '"><input type="search" name="q" value="' . h($search) . '" placeholder="Name, mobile or reference" aria-label="Search appointments"><button class="btn sm ghost">Search</button></form>'
    . '<form class="inline" method="get"><input type="hidden" name="view" value="day"><input type="date" name="date" value="' . h($today) . '" aria-label="Open a day"><button class="btn sm ghost">Open day</button></form></div>'
    . '<section class="list">' . ($list ?: '<p class="empty">No appointments here yet.</p>') . '</section>', 'list');
