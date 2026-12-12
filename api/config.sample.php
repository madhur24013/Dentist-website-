<?php
// Never served on its own: the .htaccess blocks it, and this line covers hosts without .htaccess.
if (PHP_SAPI !== 'cli' && realpath((string) ($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }
// Booking settings for Dr. Mahajan's Advanced Dental Clinic.
//
// 1. Copy this file to config.php in the same folder.
// 2. Fill in the email settings and a long random setup_token.
// 3. Open https://your-domain/admin/?setup=YOUR_SETUP_TOKEN once to create the owner account.
//
// Without config.php the booking form still works: it falls back to WhatsApp.
//
// Opening days, hours, holidays from the website, visit lengths, the booking window and
// how long requests are kept all come from the website (src/data/site.mjs, written to
// api/schedule.php by the build). Any of them can be overridden here.

return [
    'clinic_name'   => "Dr. Mahajan's Advanced Dental Clinic",

    // ----- email -----
    // Where new requests and patient cancellations are emailed. Leave empty to turn this off.
    'notify_email'  => '',
    // Sender address on the clinic's own domain, for example bookings@advancedentalclinicnashik.com
    'from_email'    => '',
    // Recommended: send through a real mailbox so emails do not land in spam.
    // Hostinger: create the mailbox in hPanel > Emails, then use
    //   'host' => 'smtp.hostinger.com', 'port' => 465, 'user' => the mailbox, 'pass' => its password
    // Gmail: 'host' => 'smtp.gmail.com', 'port' => 465, 'user' => the address, 'pass' => an app password
    // Leave 'host' empty to use the server's basic mail() function instead.
    'smtp' => [
        'host' => '',
        'port' => 465,          // 465 = SSL, 587 = STARTTLS
        'user' => '',
        'pass' => '',
    ],
    // Day-before reminder emails for confirmed appointments (only patients who gave an email).
    'email_reminders' => true,

    // ----- booking -----
    'slot_capacity' => 1,                           // patients at the same time
    'closed_dates'  => [],                          // extra holidays, for example ['2026-12-25']
    // Staff can also block days and times from the admin panel (Block time).

    // Requests are only accepted from these origins (plus the site's own host).
    'allowed_origins' => ['https://advancedentalclinicnashik.com', 'https://www.advancedentalclinicnashik.com'],

    // Where the SQLite database lives. For extra safety move it outside public_html,
    // for example: dirname(__DIR__, 2) . '/mahajan-private'
    'data_dir'      => __DIR__ . '/data',

    // ----- admin panel -----
    // First visit only: open /admin/?setup=THIS_TOKEN to create the owner account, then empty it.
    'setup_token'   => '',
    // Emergency only, if every owner is locked out: open /admin/?recover=THIS_TOKEN, then empty it.
    'reset_token'   => '',
    // Lets a cron job call https://your-domain/api/cron.php?key=THIS_KEY (16 characters or more).
    'cron_key'      => '',

    // Spam protection: website requests allowed per hour from one connection.
    'rate_limit_per_hour' => 6,
];
