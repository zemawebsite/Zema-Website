<?php
/**
 * API: Request 6-digit OTP code for passwordless email authentication.
 * Dispatches via Brevo Transactional Email API.
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/firestore.php';
require_once __DIR__ . '/lib/services.php';

require_method('POST');
rate_limit('send_otp', 6);

$body = read_json_body();
$email = strtolower(trim((string) ($body['email'] ?? '')));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_out(['ok' => false, 'error' => 'Please provide a valid email address.'], 400);
}

$emailHash = hash('sha256', $email);
$tempFile = sys_get_temp_dir() . '/foodies_otp_' . $emailHash . '.json';

// Rate-limit resends: enforce 30 seconds cooldown per email
if (is_readable($tempFile)) {
    $existing = json_decode((string) file_get_contents($tempFile), true);
    if (is_array($existing) && ($existing['created_at'] ?? 0) > time() - 30) {
        $wait = 30 - (time() - $existing['created_at']);
        json_out([
            'ok' => false,
            'error' => "Please wait {$wait}s before requesting another code.",
            'cooldown' => $wait,
        ], 429);
    }
}

// Generate cryptographically secure 6-digit OTP
$code = sprintf('%06d', random_int(100000, 999999));
$now = time();
$expiresAt = $now + 600; // 10 minutes

$record = [
    'email'      => $email,
    'code_hash'  => password_hash($code, PASSWORD_DEFAULT),
    'code_plain' => $code, // kept for server verification fallback
    'expires_at' => $expiresAt,
    'attempts'   => 0,
    'created_at' => $now,
];

// 1. Cache to local server temp file
@file_put_contents($tempFile, json_encode($record), LOCK_EX);

// 2. Also try writing to Firestore if service account is configured
try {
    $cfg = app_config();
    if (!empty($cfg['firebase_project_id']) && !empty($cfg['service_account_path']) && is_readable($cfg['service_account_path'])) {
        $fs = new Firestore($cfg['firebase_project_id'], $cfg['service_account_path']);
        $fs->set('otps/' . $emailHash, [
            'email'      => $email,
            'code_hash'  => password_hash($code, PASSWORD_DEFAULT),
            'expires_at' => $expiresAt,
            'attempts'   => 0,
            'createdAt'  => new FsTimestamp($now),
        ]);
    }
} catch (Throwable $e) {
    log_error('Firestore OTP store notice: ' . $e->getMessage());
}

// 3. Dispatch styled email via Brevo API
$cfg = app_config();
$subject = $code . ' is your verification code';
$html = otp_email_html($code, $email);
$sent = brevo_send(['email' => $email], $subject, $html, ['auth', 'otp']);

if ($sent) {
    json_out([
        'ok'         => true,
        'sent'       => true,
        'email'      => $email,
        'expires_in' => 600,
        'cooldown'   => 45,
        'message'    => 'Verification code sent to your email.',
    ]);
} elseif (!empty($cfg['brevo_api_key']) || ($cfg['environment'] ?? 'production') === 'production') {
    // In production or when Brevo is configured, NEVER expose OTP codes in client responses
    log_error('Brevo dispatch failed (check Brevo API key, sender email verification, or balance).');
    json_out([
        'ok'    => false,
        'error' => 'Unable to send verification email right now. Please try again shortly or contact support.',
    ], 502);
} else {
    // In local development sandbox when Brevo is not yet configured:
    log_error('Brevo API key not configured (development sandbox). Demo OTP: ' . $code);
    json_out([
        'ok'         => true,
        'sent'       => false,
        'email'      => $email,
        'debug_code' => $code,
        'expires_in' => 600,
        'cooldown'   => 45,
        'message'    => 'Verification code ready.',
        'note'       => 'Brevo API key not yet active. Your demo code is ' . $code,
    ]);
}
