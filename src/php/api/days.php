<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// GET /api/days.php[?reason=slug]
// One line per day of the booking window: open or closed (holiday, blocked day,
// Sunday) and how many start times are still free. Lets the calendar grey out
// closed and full days before the patient taps them. Never exposes patient data.

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') json_out(405, ['ok' => false, 'error' => 'method_not_allowed']);
if (!configured()) json_out(503, ['ok' => false, 'error' => 'not_configured']);
check_origin();

try {
    if (rate_limited('days', 60, 60)) json_out(429, ['ok' => false, 'error' => 'rate_limited']);
    $reason = (string) ($_GET['reason'] ?? '');
    $dur = array_key_exists($reason, REASONS) ? reason_duration($reason) : step();
    $days = [];
    $d = now()->setTime(0, 0);
    for ($i = 0; $i < days_ahead(); $i++, $d = $d->modify('+1 day')) {
        $date = $d->format('Y-m-d');
        $open = !day_closed($date);
        $free = $open ? count(array_filter(slots_for($date, $dur), static fn ($s) => $s['available'])) : 0;
        $days[] = ['date' => $date, 'open' => $open, 'free' => $free];
    }
    json_out(200, ['ok' => true, 'duration' => $dur, 'days' => $days]);
} catch (Throwable $e) {
    error_log('[booking] days: ' . $e->getMessage());
    json_out(500, ['ok' => false, 'error' => 'server_error']);
}
