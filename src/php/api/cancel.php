<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/mail.php';

// POST /api/cancel.php  {"ref": "MDC-XXXXXX", "phone": "98765 43210"}
// Lets a patient cancel their own upcoming appointment with the reference and the
// mobile number used to book. The two must match, so guessing one is not enough.
// Responses: 200 cancelled  404 not found  422 invalid  429 too many

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') json_out(405, ['ok' => false, 'error' => 'method_not_allowed']);
if (!configured()) json_out(503, ['ok' => false, 'error' => 'not_configured']);
check_origin();
$in = json_body();

try {
    if (rate_limited('cancel', 8, 3600)) json_out(429, ['ok' => false, 'error' => 'rate_limited']);
    $ref = strtoupper(preg_replace('/\s+/', '', (string) ($in['ref'] ?? '')) ?? '');
    if (preg_match('/^[A-Z0-9]{6}$/', $ref)) $ref = "MDC-$ref";
    $phone = normalise_phone((string) ($in['phone'] ?? ''));
    if (!preg_match('/^MDC-[A-Z0-9]{6}$/', $ref) || !valid_phone($phone)) {
        json_out(422, ['ok' => false, 'error' => 'invalid', 'message' => 'Enter the reference from your booking (for example MDC-7UM8N5) and the mobile number you used.']);
    }
    $pdo = db();
    $st = $pdo->prepare('SELECT * FROM bookings WHERE ref = ? AND phone = ?');
    $st->execute([$ref, $phone]);
    $b = $st->fetch();
    $notFound = 'We could not find an upcoming appointment with that reference and mobile number. Please check both, or call the clinic.';
    if (!$b) json_out(404, ['ok' => false, 'error' => 'not_found', 'message' => $notFound]);
    if ($b['status'] === 'cancelled') json_out(200, ['ok' => true, 'already' => true, 'date' => $b['date'], 'time' => $b['time']]);
    if (!in_array($b['status'], ACTIVE, true) || $b['date'] < today()) json_out(404, ['ok' => false, 'error' => 'not_found', 'message' => $notFound]);
    if ($b['date'] === today() && to_min($b['time']) <= ((int) now()->format('G')) * 60 + (int) now()->format('i')) {
        json_out(422, ['ok' => false, 'error' => 'started', 'message' => 'This appointment time has already passed. Please call the clinic.']);
    }
    set_status((int) $b['id'], 'cancelled');
    audit('patient', 'cancel', $ref, 'Cancelled on the website');
    $b['status'] = 'cancelled';
    after_response(static function () use ($b) {
        notify_clinic($b, 'cancelled');
        email_patient($b, 'cancelled');
    });
    json_out(200, ['ok' => true, 'date' => $b['date'], 'time' => $b['time']]);
} catch (Throwable $e) {
    error_log('[booking] cancel: ' . $e->getMessage());
    json_out(500, ['ok' => false, 'error' => 'server_error']);
}
