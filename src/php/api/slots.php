<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/mail.php';

// GET /api/slots.php?date=YYYY-MM-DD[&reason=slug]
// Every start time of the day with its availability for that visit's length.
// Never exposes patient data.

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') json_out(405, ['ok' => false, 'error' => 'method_not_allowed']);
if (!configured()) json_out(503, ['ok' => false, 'error' => 'not_configured']);
check_origin();

try {
    if (rate_limited('slots', 120, 60)) json_out(429, ['ok' => false, 'error' => 'rate_limited']);
    $date = (string) ($_GET['date'] ?? '');
    if (!valid_date($date)) json_out(422, ['ok' => false, 'error' => 'invalid_date']);
    $reason = (string) ($_GET['reason'] ?? '');
    $dur = array_key_exists($reason, REASONS) ? reason_duration($reason) : step();
    $slots = array_map(static fn ($s) => ['time' => $s['time'], 'available' => $s['available']], slots_for($date, $dur));
    after_response(static fn () => maintenance());
    json_out(200, ['ok' => true, 'date' => $date, 'open' => !day_closed($date), 'duration' => $dur, 'slots' => $slots]);
} catch (Throwable $e) {
    error_log('[booking] slots: ' . $e->getMessage());
    json_out(500, ['ok' => false, 'error' => 'server_error']);
}
