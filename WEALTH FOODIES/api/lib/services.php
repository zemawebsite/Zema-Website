<?php
/**
 * Paystack + Brevo helpers.
 */
declare(strict_types=1);

/** Verify a transaction with Paystack using the SECRET key. */
function paystack_verify(string $reference): array
{
    $cfg = app_config();
    $res = http_request('GET', 'https://api.paystack.co/transaction/verify/' . rawurlencode($reference), [
        'Authorization: Bearer ' . $cfg['paystack_secret_key'],
        'Accept: application/json',
    ]);
    if ($res['status'] !== 200 || empty($res['body']['status']) || !isset($res['body']['data'])) {
        throw new RuntimeException('Paystack verification request failed (' . $res['status'] . ')');
    }
    return $res['body']['data'];
}

/** Constant-time check of the x-paystack-signature header (HMAC-SHA512 of raw body). */
function paystack_signature_valid(string $rawBody, string $signature): bool
{
    $expected = hash_hmac('sha512', $rawBody, app_config()['paystack_secret_key']);
    return $signature !== '' && hash_equals($expected, $signature);
}

/* ---------------------------------------------------------------- Brevo */

function brevo_send(array $to, string $subject, string $html, array $tags = []): bool
{
    $cfg = app_config();
    if (empty($cfg['brevo_api_key'])) {
        return false;
    }
    try {
        $res = http_request('POST', 'https://api.brevo.com/v3/smtp/email', [
            'api-key: ' . $cfg['brevo_api_key'],
            'Content-Type: application/json',
            'Accept: application/json',
        ], [
            'sender'      => $cfg['email_from'],
            'to'          => [$to],
            'replyTo'     => $cfg['email_from'],
            'subject'     => $subject,
            'htmlContent' => $html,
            'tags'        => $tags,
        ], 15);
        if ($res['status'] >= 300) {
            log_error('Brevo send failed', ['status' => $res['status'], 'body' => substr($res['raw'], 0, 300)]);
            return false;
        }
        return true;
    } catch (Throwable $e) {
        log_error('Brevo exception: ' . $e->getMessage());
        return false;
    }
}

function e(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function naira(int $amount): string
{
    return '₦' . number_format($amount);
}

function order_number(string $id): string
{
    return 'FD-' . strtoupper(substr($id, 0, 8));
}

/** Branded, inline-styled HTML email (email clients ignore external CSS). */
function order_email_html(array $order, string $orderId, bool $forAdmin = false): string
{
    $cfg = app_config();
    $rows = '';
    foreach ($order['items'] as $it) {
        $rows .= '<tr><td style="padding:10px 0;border-bottom:1px solid #f0e5e8">' . (int) $it['qty'] . ' × ' . e((string) $it['name']) . '</td>'
            . '<td style="padding:10px 0;border-bottom:1px solid #f0e5e8;text-align:right">' . naira((int) $it['price'] * (int) $it['qty']) . '</td></tr>';
    }
    $address = $order['deliveryMethod'] === 'pickup'
        ? 'Store pickup'
        : e(trim(($order['shipping']['address'] ?? '') . ', ' . ($order['shipping']['city'] ?? '') . ', ' . ($order['shipping']['state'] ?? ''), ', '));
    $title = $forAdmin ? 'New paid order' : 'Thanks for your order!';
    $intro = $forAdmin
        ? 'A new order has been paid and is ready for the kitchen.'
        : 'Hi ' . e(explode(' ', (string) ($order['customer']['name'] ?? 'there'))[0]) . ', we\'ve received your payment and our kitchen is on it.';
    $notes = !empty($order['notes']) ? '<p style="margin:16px 0 0;color:#6d6468"><b>Notes:</b> ' . e((string) $order['notes']) . '</p>' : '';
    $link = $forAdmin ? $cfg['store_url'] . '/admin/orders.html?id=' . rawurlencode($orderId) : $cfg['store_url'] . '/account.html';
    $cta = $forAdmin ? 'Open in admin' : 'Track your order';
    $contact = $forAdmin
        ? '<p style="margin:16px 0 0;color:#6d6468"><b>Customer:</b> ' . e((string) $order['customer']['name']) . ' · ' . e((string) $order['customer']['phone']) . ' · ' . e((string) $order['email']) . '</p>'
        : '';

    return '<!DOCTYPE html><html><body style="margin:0;background:#fbf8f6;font-family:Helvetica,Arial,sans-serif;color:#30101d">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">'
        . '<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(49,16,29,.08)">'
        . '<tr><td style="background:linear-gradient(135deg,#d33d68,#a91e49);padding:28px 32px;color:#fff">'
        . '<div style="font-weight:800;letter-spacing:.08em">' . e($cfg['store_name']) . '</div>'
        . '<h1 style="margin:14px 0 4px;font-family:Georgia,serif;font-size:30px">' . $title . '</h1>'
        . '<div style="opacity:.85">Order ' . e(order_number($orderId)) . '</div></td></tr>'
        . '<tr><td style="padding:28px 32px">'
        . '<p style="margin:0 0 20px;line-height:1.6">' . $intro . '</p>'
        . '<table role="presentation" width="100%" style="border-collapse:collapse;font-size:15px">' . $rows
        . '<tr><td style="padding:10px 0;color:#6d6468">Delivery</td><td style="padding:10px 0;text-align:right;color:#6d6468">' . naira((int) $order['deliveryFee']) . '</td></tr>'
        . '<tr><td style="padding:12px 0;font-weight:800;font-size:18px">Total paid</td><td style="padding:12px 0;text-align:right;font-weight:800;font-size:18px;color:#a91e49">' . naira((int) $order['amountPaid']) . '</td></tr></table>'
        . '<p style="margin:20px 0 0;color:#6d6468"><b>Delivery:</b> ' . $address . '</p>' . $notes . $contact
        . '<p style="margin:28px 0 0"><a href="' . e($link) . '" style="display:inline-block;background:#a91e49;color:#fff;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:14px">' . $cta . '</a></p>'
        . '</td></tr><tr><td style="padding:18px 32px;background:#f6eef0;color:#7a6e73;font-size:12px">'
        . 'Questions? Just reply to this email. · ' . e($cfg['store_name'])
        . '</td></tr></table></td></tr></table></body></html>';
}

/** Branded HTML email for 6-digit passwordless verification code via Brevo. */
function otp_email_html(string $code, string $email): string
{
    $cfg = app_config();
    $name = $cfg['store_name'] ?? 'WEALTHY KITCHEN';

    return '<!DOCTYPE html><html><body style="margin:0;background:#0d070a;font-family:Helvetica,Arial,sans-serif;color:#f8eef1">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">'
        . '<table role="presentation" width="100%" style="max-width:520px;background:#1b0f15;border:1px solid rgba(255,255,255,0.1);border-radius:28px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6)">'
        . '<tr><td style="background:linear-gradient(135deg,#d33d68,#a91e49);padding:32px 36px;color:#fff">'
        . '<div style="font-weight:800;font-size:14px;letter-spacing:.12em;text-transform:uppercase">' . e($name) . '</div>'
        . '<h1 style="margin:16px 0 6px;font-family:Georgia,serif;font-size:32px;line-height:1.15;color:#fff">Verification Code</h1>'
        . '<div style="color:rgba(255,255,255,0.85);font-size:15px">Sign in to your account without a password</div></td></tr>'
        . '<tr><td style="padding:36px;color:#f8eef1">'
        . '<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#dacbd0">Hello,</p>'
        . '<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#dacbd0">Here is your single-use verification code to sign in or create your account on <b>' . e($name) . '</b>:</p>'
        . '<div style="text-align:center;margin:28px 0;padding:24px 20px;background:#28151f;border:2px dashed #a91e49;border-radius:20px">'
        . '<span style="display:inline-block;font-size:38px;font-weight:900;letter-spacing:14px;color:#ff85a2;font-family:\'Courier New\',Courier,monospace">' . e($code) . '</span>'
        . '</div>'
        . '<p style="margin:0 0 12px;font-size:14px;color:#a8969c;line-height:1.6">⏱️ This code will expire in <b>10 minutes</b> and can only be used once.</p>'
        . '<p style="margin:0;font-size:13px;color:#7a6b71;line-height:1.6">If you didn\'t request this code, you can safely ignore this email. No one can access your account without this code.</p>'
        . '</td></tr>'
        . '<tr><td style="padding:20px 36px;background:#140b10;border-top:1px solid rgba(255,255,255,0.06);color:#7a6b71;font-size:12px;text-align:center">'
        . e($name) . ' · Secure Passwordless Authentication'
        . '</td></tr></table></td></tr></table></body></html>';
}

