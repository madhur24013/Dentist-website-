<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/mail.php';

// Scheduled job: deletes bookings older than the retention period, clears expired
// sign-in links and sends tomorrow's reminder emails. It also runs by itself while
// the site is in use, but a cron job makes reminders arrive on time.
//
// Hostinger: Advanced > Cron Jobs > every hour:
//   php /home/USER/public_html/api/cron.php
// or, where only URLs are allowed:
//   https://your-domain/api/cron.php?key=YOUR_CRON_KEY

if (PHP_SAPI !== 'cli') {
    $key = (string) (cfg()['cron_key'] ?? '');
    if (!configured() || strlen($key) < 16 || !hash_equals($key, (string) ($_GET['key'] ?? ''))) json_out(404, ['ok' => false]);
}
if (!configured()) { fwrite(STDERR, "Booking is not set up: copy config.sample.php to config.php first.\n"); exit(1); }

try {
    $r = maintenance(true);
    if (PHP_SAPI === 'cli') { echo "Deleted {$r['purged']} old bookings, sent {$r['reminders']} reminders.\n"; exit(0); }
    json_out(200, ['ok' => true] + $r);
} catch (Throwable $e) {
    error_log('[booking] cron: ' . $e->getMessage());
    if (PHP_SAPI === 'cli') { fwrite(STDERR, $e->getMessage() . "\n"); exit(1); }
    json_out(500, ['ok' => false]);
}
