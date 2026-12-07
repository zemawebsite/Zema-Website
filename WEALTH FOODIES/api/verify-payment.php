<?php
/**
 * POST /api/verify-payment.php   { "orderId": "...", "reference": "..." }
 *
 * Called by the browser right after the Paystack popup reports success.
 * Authentication isn't required for safety: the endpoint can only ever mark an
 * order paid when Paystack itself confirms a successful charge of the correct
 * amount for that exact order — so a malicious caller gains nothing.
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/fulfil.php';

require_method('POST');
$cfg = app_config();
rate_limit('verify', (int) ($cfg['rate_limit_per_minute'] ?? 20));

$body = read_json_body();
$orderId = is_string($body['orderId'] ?? null) ? trim($body['orderId']) : '';
$reference = is_string($body['reference'] ?? null) ? trim($body['reference']) : '';

try {
    json_out(fulfil_order($orderId, $reference, 'checkout'));
} catch (FulfilmentError $e) {
    json_out(['ok' => false, 'error' => $e->getMessage()], $e->httpStatus);
} catch (Throwable $e) {
    log_error('verify-payment failed: ' . $e->getMessage(), ['order' => $orderId]);
    json_out(['ok' => false, 'error' => 'We could not verify your payment right now. If you were charged, your order will be confirmed automatically shortly.'], 502);
}
