<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/mail.php';

// POST /api/book.php  (JSON body)
// Validates a website request, checks the time against opening hours, holidays,
// blocked times and other bookings inside a write lock, stores it, and emails the
// clinic (and the patient, when they gave an email address).
// Responses: 201 created  409 slot taken  422 invalid  429 too many  403 forbidden  503 not configured

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') json_out(405, ['ok' => false, 'error' => 'method_not_allowed']);
if (!configured()) json_out(503, ['ok' => false, 'error' => 'not_configured']);
check_origin();
$in = json_body();
$fail = static fn (string $msg) => json_out(422, ['ok' => false, 'error' => 'invalid', 'message' => $msg]);

try {
    // Bots: hidden honeypot field filled, or the form was completed impossibly fast.
    // They get a normal looking answer, and nothing is stored.
    if (trim((string) ($in['website'] ?? '')) !== '' || (int) ($in['elapsed'] ?? 0) < 2500) {
        json_out(201, ['ok' => true, 'ref' => new_ref()]);
    }
    if (rate_limited('book', (int) (cfg()['rate_limit_per_hour'] ?? 6), 3600)) json_out(429, ['ok' => false, 'error' => 'rate_limited']);

    $reason = (string) ($in['reason'] ?? '');
    if (!array_key_exists($reason, REASONS)) $fail('Choose a reason for your visit.');

    $date = (string) ($in['date'] ?? '');
    if (!valid_date($date) || day_closed($date)) $fail('Choose a day when the clinic is open.');

    $time = (string) ($in['time'] ?? '');
    $duration = reason_duration($reason);
    if (!in_array($time, slot_times(), true) || slot_past($date, to_min($time)) || !within_hours(to_min($time), $duration)) $fail('Choose an available time.');

    $name = clean_name((string) ($in['name'] ?? ''));
    if (!valid_name($name)) $fail('Enter your full name, using letters only.');

    $phone = normalise_phone((string) ($in['phone'] ?? ''));
    if (!valid_phone($phone)) $fail('Enter a 10 digit Indian mobile number.');

    $email = strtolower(trim((string) ($in['email'] ?? '')));
    if ($email !== '' && (strlen($email) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL))) $fail('Enter a valid email address, or leave it empty.');

    $patient = (string) ($in['patient'] ?? 'Myself');
    if (!in_array($patient, PATIENTS, true)) $patient = 'Myself';
    $notes = clean_text((string) ($in['notes'] ?? ''), 500);
    if (($in['consent'] ?? false) !== true) $fail('Please agree so the clinic can contact you.');

    $b = ['date' => $date, 'time' => $time, 'duration' => $duration, 'reason' => $reason, 'name' => $name, 'phone' => $phone, 'email' => $email,
        'patient' => $patient, 'notes' => $notes, 'status' => 'pending', 'source' => 'website', 'created_by' => 'website', 'ip_hash' => ip_hash()];
    $r = create_booking($b, false, true);
    if (!$r['ok']) {
        if ($r['error'] === 'slot_taken' || $r['error'] === 'blocked') json_out(409, ['ok' => false, 'error' => 'slot_taken']);
        if ($r['error'] === 'duplicate') $fail('You already have a request for this day. The clinic will be in touch, or call to change it.');
        $fail('Choose an available time.');
    }
    $b['ref'] = $r['ref'];
    audit('website', 'create', $r['ref'], "$date $time");
    after_response(static function () use ($b) {
        notify_clinic($b, 'new');
        email_patient($b, 'received');
        maintenance();
    });
    json_out(201, ['ok' => true, 'ref' => $r['ref'], 'date' => $date, 'time' => $time, 'emailed' => $email !== '']);
} catch (Throwable $e) {
    error_log('[booking] book: ' . $e->getMessage());
    json_out(500, ['ok' => false, 'error' => 'server_error']);
}
