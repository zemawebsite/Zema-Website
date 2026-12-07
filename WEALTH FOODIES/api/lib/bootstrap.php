<?php
/**
 * Shared bootstrap for API endpoints: config loading, JSON I/O, HTTP client,
 * security headers and simple file-based rate limiting.
 */
declare(strict_types=1);

if (PHP_VERSION_ID < 70400) {
    http_response_code(500);
    exit('PHP 7.4+ required');
}

ini_set('display_errors', '0');
error_reporting(E_ALL);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Referrer-Policy: same-origin');

/** Load config from outside the web root when possible. */
function app_config(): array
{
    static $config = null;
    if ($config !== null) {
        return $config;
    }
    $home = getenv('HOME') ?: dirname(__DIR__, 3);
    $candidates = array_filter([
        getenv('FOODIES_CONFIG') ?: null,
        rtrim($home, '/') . '/foodies-private/config.php',
        dirname(__DIR__, 3) . '/foodies-private/config.php', // sibling of public_html
        dirname(__DIR__) . '/config.php',
    ]);
    foreach ($candidates as $path) {
        if (is_readable($path)) {
            $config = require $path;
            return $config;
        }
    }
    log_error('Config file not found. Copy api/config.sample.php (see README).');
    json_out(['ok' => false, 'error' => 'Server is not configured.'], 500);
}

function json_out(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function log_error(string $message, array $context = []): void
{
    error_log('[foodies] ' . $message . ($context ? ' ' . json_encode($context) : ''));
}

function require_method(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method);
        json_out(['ok' => false, 'error' => 'Method not allowed'], 405);
    }
}

function read_json_body(int $maxBytes = 16384): array
{
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1) ?: '';
    if (strlen($raw) > $maxBytes) {
        json_out(['ok' => false, 'error' => 'Payload too large'], 413);
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        json_out(['ok' => false, 'error' => 'Invalid JSON'], 400);
    }
    return $data;
}

function client_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

/** Fixed-window limiter stored in the system temp dir. */
function rate_limit(string $bucket, int $perMinute): void
{
    $file = sys_get_temp_dir() . '/foodies_rl_' . hash('sha256', $bucket . client_ip()) . '.json';
    $now = time();
    $window = (int) floor($now / 60);
    $state = ['w' => $window, 'n' => 0];
    if (is_readable($file)) {
        $saved = json_decode((string) file_get_contents($file), true);
        if (is_array($saved) && ($saved['w'] ?? null) === $window) {
            $state = $saved;
        }
    }
    $state['n']++;
    @file_put_contents($file, json_encode($state), LOCK_EX);
    if ($state['n'] > $perMinute) {
        header('Retry-After: 60');
        json_out(['ok' => false, 'error' => 'Too many requests. Please wait a minute.'], 429);
    }
}

/**
 * Minimal cURL wrapper.
 * @return array{status:int, body:mixed, raw:string}
 */
function http_request(string $method, string $url, array $headers = [], $body = null, int $timeout = 20): array
{
    $ch = curl_init($url);
    $opts = [
        CURLOPT_CUSTOMREQUEST  => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => $timeout,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_SSL_VERIFYPEER => true,
    ];
    if ($body !== null) {
        $opts[CURLOPT_POSTFIELDS] = is_string($body) ? $body : json_encode($body, JSON_UNESCAPED_SLASHES);
    }
    curl_setopt_array($ch, $opts);
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($raw === false) {
        throw new RuntimeException('HTTP request failed: ' . $err);
    }
    return ['status' => $status, 'body' => json_decode($raw, true), 'raw' => $raw];
}
