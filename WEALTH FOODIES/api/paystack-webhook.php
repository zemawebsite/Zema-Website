<?php
/**
 * POST /api/paystack-webhook.php
 *
 * Set this URL in Paystack Dashboard → Settings → API Keys & Webhooks.
 * Guarantees orders get confirmed even if the customer closes the browser
 * before the checkout page calls verify-payment.php.
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/fulfil.php';

require_method('POST');

$raw = file_get_contents('php://input', false, null, 0, 1048576) ?: '';
$signature = $_SERVER['HTTP_X_PAYSTACK_SIGNATURE'] ?? '';

if (!paystack_signature_valid($raw, $signature)) {
    log_error('Webhook signature mismatch', ['ip' => client_ip()]);
    json_out(['ok' => false], 401);
}

$event = json_decode($raw, true);
if (!is_array($event) || ($event['event'] ?? '') !== 'charge.success') {
    json_out(['ok' => true, 'ignored' => true]); // acknowledge other events
}

$data = $event['data'] ?? [];
$reference = (string) ($data['reference'] ?? '');
$orderId = (string) ($data['metadata']['order_id'] ?? strtok($reference, '-'));

try {
    $result = fulfil_order($orderId, $reference, 'webhook');
    json_out($result);
} catch (FulfilmentError $e) {
    // Acknowledge with 200 so Paystack doesn't retry a permanently-invalid event.
    log_error('Webhook fulfilment rejected: ' . $e->getMessage(), ['order' => $orderId]);
    json_out(['ok' => false, 'error' => $e->getMessage()]);
} catch (Throwable $e) {
    // Transient failure → non-2xx so Paystack retries later.
    log_error('Webhook error: ' . $e->getMessage(), ['order' => $orderId]);
    json_out(['ok' => false], 500);
}
