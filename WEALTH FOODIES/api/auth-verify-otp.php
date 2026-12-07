<?php
/**
 * API: Verify 6-digit OTP code, complete user profile (if new), and issue
 * Firebase Custom Token for immediate client-side login.
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/firestore.php';
require_once __DIR__ . '/lib/services.php';

require_method('POST');
rate_limit('verify_otp', 15);

$body = read_json_body();
$email = strtolower(trim((string) ($body['email'] ?? '')));
$code = trim((string) ($body['code'] ?? ''));
$name = trim((string) ($body['name'] ?? ''));
$username = strtolower(trim((string) ($body['username'] ?? '')));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_out(['ok' => false, 'error' => 'Invalid email address.'], 400);
}

if (!preg_match('/^[0-9]{6}$/', $code)) {
    json_out(['ok' => false, 'error' => 'Please enter a valid 6-digit code.'], 400);
}

$emailHash = hash('sha256', $email);
$tempFile = sys_get_temp_dir() . '/foodies_otp_' . $emailHash . '.json';
$record = null;

if (is_readable($tempFile)) {
    $record = json_decode((string) file_get_contents($tempFile), true);
}

// Fallback to Firestore OTP record if temp file is not found
if (!$record) {
    try {
        $cfg = app_config();
        if (!empty($cfg['firebase_project_id']) && !empty($cfg['service_account_path']) && is_readable($cfg['service_account_path'])) {
            $fs = new Firestore($cfg['firebase_project_id'], $cfg['service_account_path']);
            $doc = $fs->get('otps/' . $emailHash);
            if ($doc && !empty($doc['fields'])) {
                $record = $doc['fields'];
            }
        }
    } catch (Throwable $e) {
        log_error('Firestore OTP read notice: ' . $e->getMessage());
    }
}

if (!$record) {
    json_out(['ok' => false, 'error' => 'No active verification code found. Please request a new one.'], 404);
}

if (($record['attempts'] ?? 0) >= 5) {
    @unlink($tempFile);
    json_out(['ok' => false, 'error' => 'Too many failed attempts. Please request a new code.'], 429);
}

if (time() > ($record['expires_at'] ?? 0)) {
    @unlink($tempFile);
    json_out(['ok' => false, 'error' => 'This verification code has expired. Please request a new one.'], 400);
}

// Compare code
$valid = false;
if (!empty($record['code_hash'])) {
    $valid = password_verify($code, $record['code_hash']);
}
if (!$valid && !empty($record['code_plain'])) {
    $valid = hash_equals((string) $record['code_plain'], $code);
}

if (!$valid) {
    $record['attempts'] = ($record['attempts'] ?? 0) + 1;
    @file_put_contents($tempFile, json_encode($record), LOCK_EX);
    $left = max(0, 5 - $record['attempts']);
    json_out(['ok' => false, 'error' => "Incorrect verification code. ({$left} attempts remaining)"], 400);
}

// Code is correct! Invalidate OTP to prevent reuse
@unlink($tempFile);

// Check if user already exists
$uid = 'usr_' . substr($emailHash, 0, 24);
$existingUser = null;
$fs = null;

try {
    $cfg = app_config();
    if (!empty($cfg['firebase_project_id']) && !empty($cfg['service_account_path']) && is_readable($cfg['service_account_path'])) {
        $fs = new Firestore($cfg['firebase_project_id'], $cfg['service_account_path']);
        $existingDoc = $fs->get('users/' . $uid);
        if ($existingDoc && !empty($existingDoc['fields'])) {
            $existingUser = $existingDoc['fields'];
        }
    }
} catch (Throwable $e) {
    log_error('Firestore user lookup error: ' . $e->getMessage());
}

// Check local user cache fallback
$userCacheFile = sys_get_temp_dir() . '/foodies_user_' . $emailHash . '.json';
if (!$existingUser && is_readable($userCacheFile)) {
    $existingUser = json_decode((string) file_get_contents($userCacheFile), true);
}

// If user is new AND has not filled Layer 3 ("Tell us about yourself"), prompt Layer 3!
if (!$existingUser && empty($name)) {
    json_out([
        'ok'         => true,
        'verified'   => true,
        'isNewUser'  => true,
        'email'      => $email,
        'message'    => 'Verification successful! Tell us about yourself.',
    ]);
}

// User is either existing or completing Layer 3 profile details
$finalName = !empty($name) ? $name : ($existingUser['name'] ?? explode('@', $email)[0]);
$finalUsername = !empty($username) ? preg_replace('/[^a-z0-9_]/', '', $username) : ($existingUser['username'] ?? explode('@', $email)[0]);

$userData = [
    'uid'       => $uid,
    'name'      => $finalName,
    'username'  => $finalUsername,
    'email'     => $email,
    'role'      => $existingUser['role'] ?? 'customer',
    'updatedAt' => new FsTimestamp(),
];

if (!$existingUser) {
    $userData['createdAt'] = new FsTimestamp();
}

// Store in Firestore if available
if ($fs) {
    try {
        $fs->set('users/' . $uid, $userData);
    } catch (Throwable $e) {
        log_error('Failed to save user in Firestore: ' . $e->getMessage());
    }
}
@file_put_contents($userCacheFile, json_encode([
    'uid'       => $uid,
    'name'      => $finalName,
    'username'  => $finalUsername,
    'email'     => $email,
    'role'      => $userData['role'],
]), LOCK_EX);

// Generate Firebase custom token if service account is available
$customToken = null;
if ($fs) {
    try {
        $customToken = $fs->createCustomToken($uid, [
            'email' => $email,
            'role'  => $userData['role'],
        ]);
    } catch (Throwable $e) {
        log_error('Custom token generation error: ' . $e->getMessage());
    }
}

json_out([
    'ok'          => true,
    'verified'    => true,
    'isNewUser'   => false,
    'customToken' => $customToken,
    'user'        => [
        'uid'      => $uid,
        'name'     => $finalName,
        'username' => $finalUsername,
        'email'    => $email,
        'role'     => $userData['role'],
    ],
    'message'     => 'Welcome back to WEALTHY KITCHEN!',
]);
