<?php
/**
 * Order fulfilment — the single, idempotent path that marks an order paid.
 * Called by both verify-payment.php (browser callback) and paystack-webhook.php.
 *
 * Guarantees:
 *  • Paystack is asked directly (secret key) whether the charge succeeded.
 *  • The expected amount is RECOMPUTED from live Firestore product prices and
 *    the server-side delivery fee table — client totals are never trusted.
 *  • An optimistic-concurrency precondition (updateTime) makes the paid
 *    transition happen exactly once, so emails/stock updates never duplicate.
 */
declare(strict_types=1);

require_once __DIR__ . '/firestore.php';
require_once __DIR__ . '/services.php';

final class FulfilmentError extends RuntimeException
{
    public int $httpStatus;
    public function __construct(string $message, int $httpStatus = 400)
    {
        parent::__construct($message);
        $this->httpStatus = $httpStatus;
    }
}

function fulfil_order(string $orderId, string $reference, string $source): array
{
    if (!preg_match('/^[A-Za-z0-9]{10,40}$/', $orderId)) {
        throw new FulfilmentError('Invalid order id');
    }
    if (!preg_match('/^[A-Za-z0-9._=-]{6,120}$/', $reference) || strpos($reference, $orderId . '-') !== 0) {
        throw new FulfilmentError('Invalid payment reference');
    }

    $cfg = app_config();
    $fs = new Firestore($cfg['firebase_project_id'], $cfg['service_account_path']);

    for ($attempt = 0; $attempt < 2; $attempt++) {
        $doc = $fs->get("orders/$orderId");
        if (!$doc) {
            throw new FulfilmentError('Order not found', 404);
        }
        $order = $doc['fields'];

        if (($order['paymentStatus'] ?? '') === 'paid') {
            return ['ok' => true, 'status' => 'already_paid', 'orderId' => $orderId];
        }
        if (($order['paymentStatus'] ?? '') === 'review') {
            throw new FulfilmentError('Payment received but requires manual review. We will contact you shortly.', 409);
        }

        // 1. Ask Paystack.
        $tx = paystack_verify($reference);
        if (($tx['status'] ?? '') !== 'success') {
            throw new FulfilmentError('Payment not completed (' . ($tx['status'] ?? 'unknown') . ')', 402);
        }
        if (($tx['reference'] ?? '') !== $reference || strtoupper($tx['currency'] ?? '') !== 'NGN') {
            throw new FulfilmentError('Payment details do not match', 409);
        }
        $metaOrder = $tx['metadata']['order_id'] ?? null;
        if ($metaOrder !== null && $metaOrder !== $orderId) {
            throw new FulfilmentError('Payment belongs to a different order', 409);
        }
        $paid = intdiv((int) $tx['amount'], 100);

        // 2. Recompute what the order SHOULD cost from live data.
        $items = is_array($order['items'] ?? null) ? $order['items'] : [];
        $paths = [];
        foreach ($items as $it) {
            $paths[] = 'products/' . preg_replace('/[^A-Za-z0-9_-]/', '', (string) ($it['productId'] ?? ''));
        }
        $products = $fs->batchGet(array_values(array_unique($paths)));

        $problems = [];
        $subtotal = 0;
        $stockWrites = [];
        $lowStock = false;
        foreach ($items as $i => $it) {
            $path = $paths[$i];
            $p = $products[$path] ?? null;
            $qty = (int) ($it['qty'] ?? 0);
            if (!$p || $qty < 1 || $qty > 20) {
                $problems[] = 'Unknown product or invalid quantity: ' . ($it['name'] ?? '?');
                continue;
            }
            $subtotal += (int) round((float) $p['price']) * $qty;
            if ((int) ($p['stock'] ?? 0) < $qty) {
                $lowStock = true;
            }
            $stockWrites[] = [
                'transform' => [
                    'document'        => $fs->docName($path),
                    'fieldTransforms' => [['fieldPath' => 'stock', 'increment' => ['integerValue' => (string) -$qty]]],
                ],
            ];
        }
        $method = (string) ($order['deliveryMethod'] ?? '');
        if (!array_key_exists($method, $cfg['delivery_fees'])) {
            $problems[] = 'Unknown delivery method';
        }
        $expected = $subtotal + (int) ($cfg['delivery_fees'][$method] ?? 0);
        if ($paid < $expected) {
            $problems[] = "Amount paid (₦$paid) is less than expected (₦$expected)";
        }

        $now = new FsTimestamp();
        $orderName = $fs->docName("orders/$orderId");

        // 3a. Something's off → park the order for manual review (never auto-confirm).
        if ($problems) {
            $fields = [
                'paymentStatus'     => 'review',
                'paymentNote'       => 'Payment received but needs review. Our team will contact you shortly.',
                'reviewReasons'     => $problems,
                'amountPaid'        => $paid,
                'paystackReference' => $reference,
            ];
            $ok = $fs->commit([[
                'update'          => ['name' => $orderName, 'fields' => Firestore::encodeFields($fields)],
                'updateMask'      => ['fieldPaths' => array_keys($fields)],
                'currentDocument' => ['updateTime' => $doc['updateTime']],
                'updateTransforms' => [['fieldPath' => 'updatedAt', 'setToServerValue' => 'REQUEST_TIME']],
            ]]);
            if (!$ok) continue; // changed concurrently → re-evaluate
            log_error('Order flagged for review', ['order' => $orderId, 'problems' => $problems, 'source' => $source]);
            brevo_send($cfg['admin_notify'], '⚠️ Order ' . order_number($orderId) . ' needs review',
                '<p>Order <b>' . e(order_number($orderId)) . '</b> was paid (' . naira($paid) . ') but failed verification:</p><ul><li>'
                . implode('</li><li>', array_map('e', $problems)) . '</li></ul><p>Reference: ' . e($reference) . '</p>', ['order-review']);
            throw new FulfilmentError('Payment received but requires manual review. We will contact you shortly.', 409);
        }

        // 3b. All good → mark paid + confirmed and decrement stock atomically.
        $fields = [
            'paymentStatus'     => 'paid',
            'status'            => 'confirmed',
            'amountPaid'        => $paid,
            'paystackReference' => $reference,
            'paymentChannel'    => (string) ($tx['channel'] ?? ''),
            'stockWarning'      => $lowStock,
        ];
        $writes = array_merge([[
            'update'          => ['name' => $orderName, 'fields' => Firestore::encodeFields($fields)],
            'updateMask'      => ['fieldPaths' => array_keys($fields)],
            'currentDocument' => ['updateTime' => $doc['updateTime']],
            'updateTransforms' => [
                ['fieldPath' => 'paidAt', 'setToServerValue' => 'REQUEST_TIME'],
                ['fieldPath' => 'updatedAt', 'setToServerValue' => 'REQUEST_TIME'],
                ['fieldPath' => 'statusHistory', 'appendMissingElements' => ['values' => [Firestore::encode([
                    'status' => 'confirmed', 'note' => "Payment verified via $source", 'by' => 'system', 'at' => $now,
                ])]]],
            ],
        ]], $stockWrites);

        if (!$fs->commit($writes)) {
            continue; // someone else (webhook / other tab) got there first → loop re-reads
        }

        // 4. Emails — only the request that performed the transition sends them.
        $order = array_merge($order, $fields);
        $customerSent = brevo_send(
            ['email' => (string) $order['email'], 'name' => (string) ($order['customer']['name'] ?? '')],
            'Order confirmed — ' . order_number($orderId),
            order_email_html($order, $orderId, false),
            ['order-confirmation']
        );
        brevo_send($cfg['admin_notify'], '🛎️ New order ' . order_number($orderId) . ' — ' . naira($paid), order_email_html($order, $orderId, true), ['order-admin']);

        try {
            $fs->commit([[
                'update'     => ['name' => $orderName, 'fields' => Firestore::encodeFields(['confirmationEmailSent' => $customerSent])],
                'updateMask' => ['fieldPaths' => ['confirmationEmailSent']],
            ]]);
        } catch (Throwable $e) {
            log_error('Could not record email status: ' . $e->getMessage());
        }

        return ['ok' => true, 'status' => 'paid', 'orderId' => $orderId];
    }

    // Two concurrent modifications in a row — the other writer will have handled it.
    return ['ok' => true, 'status' => 'processing', 'orderId' => $orderId];
}
