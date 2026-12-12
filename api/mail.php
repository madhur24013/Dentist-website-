<?php
declare(strict_types=1);

// Email for the booking system. Uses SMTP when 'smtp' is set in config.php (reliable,
// recommended: Hostinger mailbox or Gmail app password), PHP mail() otherwise.
// Every message is plain text, UTF-8, and sent from an address on the clinic's domain.

if (PHP_SAPI !== 'cli' && realpath((string) ($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }

function mail_from(): string
{
    $host = (string) (parse_url(base_url(), PHP_URL_HOST) ?: 'localhost');
    $host = preg_replace('/^www\./', '', preg_replace('/[^a-z0-9.\-]/i', '', $host) ?? '') ?? 'localhost';
    $from = trim((string) (cfg()['from_email'] ?? ''));
    return filter_var($from, FILTER_VALIDATE_EMAIL) ? $from : "bookings@$host";
}

function clinic_email(): string
{
    $to = trim((string) (cfg()['notify_email'] ?? ''));
    return filter_var($to, FILTER_VALIDATE_EMAIL) ? $to : '';
}

function one_line(string $s): string { return trim(str_replace(["\r", "\n"], ' ', $s)); }
function mime_header(string $s): string { return '=?UTF-8?B?' . base64_encode(one_line($s)) . '?='; }

function send_mail(string $to, string $subject, string $body, string $replyTo = ''): bool
{
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) return false;
    $from = mail_from();
    $domain = substr(strrchr($from, '@') ?: '@localhost', 1);
    $headers = [
        'Date: ' . date(DATE_RFC2822),
        'From: ' . mime_header(clinic_name()) . " <$from>",
        'Message-ID: <' . bin2hex(random_bytes(12)) . "@$domain>",
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        'X-Mailer: Clinic booking',
    ];
    if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $headers[] = "Reply-To: $replyTo";
    $encoded = rtrim(chunk_split(base64_encode(str_replace("\r\n", "\n", $body)), 76, "\r\n"));
    $smtp = cfg()['smtp'] ?? null;
    if (is_array($smtp) && ($smtp['host'] ?? '') !== '') {
        $data = implode("\r\n", array_merge(["To: <$to>", 'Subject: ' . mime_header($subject)], $headers)) . "\r\n\r\n" . $encoded;
        $ok = smtp_send($smtp, $from, $to, $data);
    } else {
        // The -f flag sets the envelope sender so bounces reach the clinic's domain. Some hosts
        // refuse it, so try once without it.
        $h = implode("\r\n", $headers);
        $ok = @mail($to, mime_header($subject), $encoded, $h, '-f' . $from) || @mail($to, mime_header($subject), $encoded, $h);
    }
    if (!$ok) error_log('[booking] email to ' . preg_replace('/^(.).*@/', '$1***@', $to) . ' failed: ' . one_line($subject));
    return $ok;
}

/** Minimal SMTP client: implicit TLS (port 465) or STARTTLS (587), AUTH LOGIN. */
function smtp_send(array $s, string $from, string $to, string $data): bool
{
    $host = (string) $s['host'];
    $port = (int) ($s['port'] ?? 465);
    $secure = strtolower((string) ($s['secure'] ?? ($port === 465 ? 'ssl' : ($port === 25 ? '' : 'tls'))));
    $timeout = max(5, (int) ($s['timeout'] ?? 15));
    $verify = (bool) ($s['verify'] ?? true);
    $ctx = stream_context_create(['ssl' => ['verify_peer' => $verify, 'verify_peer_name' => $verify, 'allow_self_signed' => !$verify, 'SNI_enabled' => true, 'peer_name' => $host]]);
    $fp = @stream_socket_client(($secure === 'ssl' ? 'ssl://' : 'tcp://') . "$host:$port", $errno, $errstr, $timeout, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) { error_log("[booking] SMTP connect to $host:$port failed: $errstr"); return false; }
    stream_set_timeout($fp, $timeout);
    $read = static function () use ($fp): array {
        $text = '';
        while (($line = fgets($fp, 1024)) !== false) {
            $text .= $line;
            if (strlen($line) < 4 || $line[3] !== '-') return [(int) substr($line, 0, 3), $text];
        }
        return [0, $text];
    };
    // $label is what gets logged on failure, so passwords never reach the error log.
    $cmd = static function (string $line, array $ok, string $label) use ($fp, $read): bool {
        fwrite($fp, $line . "\r\n");
        [$code, $text] = $read();
        if (!in_array($code, $ok, true)) { error_log("[booking] SMTP $label failed: " . one_line($text)); return false; }
        return true;
    };
    try {
        if ($read()[0] !== 220) return false;
        $ehlo = 'EHLO ' . (substr(strrchr($from, '@') ?: '@localhost', 1));
        if (!$cmd($ehlo, [250], 'EHLO')) return false;
        if ($secure === 'tls') {
            if (!$cmd('STARTTLS', [220], 'STARTTLS')) return false;
            $method = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT') ? STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT : 0);
            if (!stream_socket_enable_crypto($fp, true, $method)) { error_log('[booking] SMTP TLS handshake failed'); return false; }
            if (!$cmd($ehlo, [250], 'EHLO')) return false;
        }
        if ((string) ($s['user'] ?? '') !== '') {
            if (!$cmd('AUTH LOGIN', [334], 'AUTH')) return false;
            if (!$cmd(base64_encode((string) $s['user']), [334], 'AUTH user')) return false;
            if (!$cmd(base64_encode((string) ($s['pass'] ?? '')), [235], 'AUTH password')) return false;
        }
        if (!$cmd("MAIL FROM:<$from>", [250], 'MAIL FROM')) return false;
        if (!$cmd("RCPT TO:<$to>", [250, 251], 'RCPT TO')) return false;
        if (!$cmd('DATA', [354], 'DATA')) return false;
        $data = preg_replace('/^\./m', '..', $data) ?? $data;   // dot stuffing
        if (!$cmd($data . "\r\n.", [250], 'message')) return false;
        $cmd('QUIT', [221], 'QUIT');
        return true;
    } finally {
        fclose($fp);
    }
}

// ---------- message text ----------
function cancel_url(string $ref): string { return base_url() . '/cancel.html?ref=' . rawurlencode($ref); }

function email_footer(): string
{
    $c = cfg();
    $lines = ['', '--', clinic_name()];
    if (($c['clinic_address'] ?? '') !== '') $lines[] = (string) $c['clinic_address'];
    if (($c['clinic_phone'] ?? '') !== '') $lines[] = 'Phone and WhatsApp: ' . $c['clinic_phone'];
    if (site_url() !== '') $lines[] = site_url();
    return implode("\n", $lines);
}

function booking_lines(array $b, bool $withPhone = false): array
{
    $mins = (int) $b['duration'];
    return array_values(array_filter([
        "Reference: {$b['ref']}",
        'Day: ' . long_date($b['date']),
        'Time: ' . nice_time($b['time']) . ($mins !== step() ? " ($mins minutes)" : ''),
        'Reason: ' . (REASONS[$b['reason']] ?? $b['reason']),
        "Name: {$b['name']}",
        $withPhone && $b['phone'] !== '' ? 'Mobile: ' . nice_phone($b['phone']) : null,
        "For: {$b['patient']}",
    ]));
}

/** Emails the clinic about a new website request or a patient cancellation. */
function notify_clinic(array $b, string $kind): void
{
    $to = clinic_email();
    if ($to === '') return;
    $admin = base_url() . '/admin/';
    if ($kind === 'cancelled') {
        $subject = "Cancelled by patient {$b['ref']}: " . nice_date($b['date']) . ' ' . nice_time($b['time']) . ", {$b['name']}";
        $lines = array_merge(['A patient cancelled their appointment on the website.', ''], booking_lines($b, true), ['', "The time is free again. Admin panel: $admin"]);
    } else {
        $subject = "New appointment request {$b['ref']}: " . nice_date($b['date']) . ' ' . nice_time($b['time']) . ", {$b['name']}";
        $lines = array_merge(['A new appointment request arrived from the website.', ''], booking_lines($b, true), [
            'Email: ' . ($b['email'] !== '' ? $b['email'] : 'not given'),
            'Note: ' . ($b['notes'] !== '' ? $b['notes'] : 'none'),
            '',
            "Confirm or cancel it in the admin panel: $admin",
            'WhatsApp the patient: https://wa.me/91' . $b['phone'],
        ]);
    }
    send_mail($to, $subject, implode("\n", $lines), $b['email'] ?? '');
}

/** Emails the patient, when they gave an address. $kind: received, confirmed, moved, cancelled, reminder. */
function email_patient(array $b, string $kind): bool
{
    $to = (string) ($b['email'] ?? '');
    if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) return false;
    $when = long_date($b['date']) . ' at ' . nice_time($b['time']);
    $first = explode(' ', $b['name'])[0];
    [$subject, $intro] = match ($kind) {
        'received' => ["We received your appointment request ({$b['ref']})", "Thank you for your request. The clinic will call or WhatsApp you to confirm $when."],
        'confirmed' => ["Your appointment is confirmed: $when", "Your appointment is confirmed for $when. Please arrive a few minutes early and bring any previous dental X-rays or reports."],
        'moved' => ["Your appointment has moved: $when", "Your appointment has moved. The new time is $when."],
        'cancelled' => ["Your appointment is cancelled ({$b['ref']})", "Your appointment on $when is cancelled. To book another time, visit " . base_url() . '/book.html'],
        'reminder' => ["Reminder: your dental appointment tomorrow at " . nice_time($b['time']), "This is a reminder of your appointment tomorrow, $when."],
        default => ['', ''],
    };
    if ($subject === '') return false;
    $lines = array_merge(["Hello $first,", '', $intro, ''], booking_lines($b));
    if ($kind !== 'cancelled') $lines = array_merge($lines, ['', 'Need to cancel? ' . cancel_url($b['ref']), 'To change the time, reply to this email or call the clinic.']);
    return send_mail($to, $subject, implode("\n", $lines) . "\n" . email_footer(), clinic_email());
}

/** Day-before reminder emails for confirmed appointments, sent between 8 AM and 9 PM clinic time. */
function send_reminders(): int
{
    if ((cfg()['email_reminders'] ?? true) === false) return 0;
    $h = (int) now()->format('G');
    if ($h < 8 || $h >= 21) return 0;
    $tomorrow = now()->modify('+1 day')->format('Y-m-d');
    $st = db()->prepare("SELECT * FROM bookings WHERE date = ? AND status = 'confirmed' AND email != '' AND reminder_email_at = '' LIMIT 50");
    $st->execute([$tomorrow]);
    $n = 0;
    foreach ($st->fetchAll() as $b) {
        if (email_patient($b, 'reminder')) {
            db()->prepare('UPDATE bookings SET reminder_email_at = ? WHERE id = ?')->execute([now()->format('c'), $b['id']]);
            $n++;
        }
    }
    return $n;
}
