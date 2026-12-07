<?php
/**
 * WEALTHY KITCHEN — server configuration TEMPLATE.
 *
 * 1. Copy this file to ONE of these locations (checked in this order):
 *      a) the path in the FOODIES_CONFIG environment variable
 *      b) /home/<cpanel-user>/foodies-private/config.php   ← recommended (outside public_html)
 *      c) api/config.php                                   ← fallback; blocked by api/.htaccess
 * 2. Fill in the secrets below. NEVER commit the real file to git.
 *
 * The service-account JSON (Firebase console → Project settings → Service accounts →
 * "Generate new private key") must ALSO live outside public_html.
 */
return [
    // Environment mode: 'production' enforces strict security (no debug OTP exposure); 'development' enables sandbox fallbacks.
    'environment' => 'production',

    // Public site URL (no trailing slash) — used in email links.
    'store_url'  => 'https://www.example.com',
    'store_name' => 'WEALTHY KITCHEN',

    // --- Paystack (Dashboard → Settings → API Keys & Webhooks) ---
    'paystack_secret_key' => 'REDACTED_STRIPE_OR_PAYSTACK_KEY',

    // --- Firebase ---
    'firebase_project_id'   => 'wealth-foodies',
    'service_account_path'  => '/home/CPANEL_USER/foodies-private/service-account.json',

    // --- Brevo (Account → SMTP & API → API Keys) ---
    'brevo_api_key'   => 'xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    'email_from'      => ['name' => 'WEALTHY KITCHEN', 'email' => 'orders@example.com'], // must be a verified Brevo sender
    'admin_notify'    => ['name' => 'WEALTHY KITCHEN Kitchen', 'email' => 'kitchen@example.com'],

    // --- Pricing (must mirror js/config.js deliveryOptions; the SERVER copy is authoritative) ---
    'delivery_fees' => [
        'standard' => 1500,
        'express'  => 3000,
        'pickup'   => 0,
    ],

    // Basic abuse protection for the verify endpoint (requests per IP per minute).
    'rate_limit_per_minute' => 20,
];
