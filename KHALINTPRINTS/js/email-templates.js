/**
 * KHALINT MEDIA & PRINTS - BRANDED EMAIL TEMPLATES SYSTEM (email-templates.js)
 * High-contrast, mobile-responsive HTML templates for all transactional emails.
 */

const KhalintEmailTemplates = {
    /**
     * Account Verification Email Template
     */
    getVerificationTemplate: function(userName, verificationLink) {
        return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Khalint Account</title>
</head>
<body style="margin:0; padding:0; background-color:#0B0F17; font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color:#E2E8F0;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0B0F17; padding:40px 10px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#151C28; border:1px solid #2A364F; border-radius:12px; padding:32px; box-shadow:0 10px 25px rgba(0,0,0,0.5);">
                    <!-- Brand Header -->
                    <tr>
                        <td align="center" style="padding-bottom:24px; border-bottom:1px solid #2A364F;">
                            <h1 style="margin:0; font-size:24px; font-weight:800; color:#FFFFFF;">
                                KHALINT <span style="color:#F59E0B; font-weight:400;">PRINTS</span>
                            </h1>
                            <p style="margin:4px 0 0 0; font-size:13px; color:#94A3B8;">Digital Prepress & Industrial Printing Services</p>
                        </td>
                    </tr>
                    <!-- Body Content -->
                    <tr>
                        <td style="padding:32px 0;">
                            <h2 style="font-size:20px; font-weight:700; color:#FFFFFF; margin-top:0;">Welcome to Khalint, ${userName}! 👋</h2>
                            <p style="font-size:15px; color:#CBD5E1; line-height:1.6;">
                                Thank you for creating an account with Khalint Media & Prints. Please verify your email address to activate your account and start managing your press orders.
                            </p>
                            <div style="text-align:center; margin:32px 0;">
                                <a href="${verificationLink}" target="_blank" style="background-color:#F59E0B; color:#0B0F17; font-size:16px; font-weight:700; text-decoration:none; padding:14px 32px; border-radius:8px; display:inline-block; box-shadow:0 4px 12px rgba(245,158,11,0.35);">
                                    Verify Email Address →
                                </a>
                            </div>
                            <p style="font-size:13px; color:#94A3B8; line-height:1.5;">
                                If the button above doesn't work, copy and paste this link into your web browser:<br>
                                <a href="${verificationLink}" style="color:#F59E0B; word-break:break-all;">${verificationLink}</a>
                            </p>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td align="center" style="padding-top:24px; border-top:1px solid #2A364F; font-size:12px; color:#64748B;">
                            <p style="margin:0;">Khalint Media & Prints Ltd. • Lagos, Nigeria</p>
                            <p style="margin:4px 0 0 0;">Need prepress assistance? Contact <a href="mailto:support@khalint.com" style="color:#F59E0B; text-decoration:none;">support@khalint.com</a></p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
    },

    /**
     * Order Confirmation & Receipt Template
     */
    getOrderConfirmationTemplate: function(userName, orderDetails) {
        const orderId = orderDetails.orderId || 'KHL-001';
        const productName = orderDetails.productName || 'Custom Print Job';
        const amount = Number(orderDetails.totalAmount || 0).toLocaleString('en-NG');

        return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Order Confirmation - ${orderId}</title>
</head>
<body style="margin:0; padding:0; background-color:#0B0F17; font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color:#E2E8F0;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0B0F17; padding:40px 10px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#151C28; border:1px solid #2A364F; border-radius:12px; padding:32px;">
                    <tr>
                        <td align="center" style="padding-bottom:24px; border-bottom:1px solid #2A364F;">
                            <h1 style="margin:0; font-size:24px; font-weight:800; color:#FFFFFF;">
                                KHALINT <span style="color:#F59E0B; font-weight:400;">PRINTS</span>
                            </h1>
                            <p style="margin:4px 0 0 0; font-size:13px; color:#10B981; font-weight:700;">✓ Order Received & Payment Verified</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:32px 0;">
                            <h2 style="font-size:18px; font-weight:700; color:#FFFFFF; margin-top:0;">Hello ${userName},</h2>
                            <p style="font-size:15px; color:#CBD5E1;">Your print order <strong>#${orderId}</strong> has been received and queued for prepress inspection.</p>

                            <table role="presentation" width="100%" cellspacing="0" cellpadding="12" style="background-color:#0B0F17; border:1px solid #2A364F; border-radius:8px; margin:20px 0; font-size:14px;">
                                <tr>
                                    <td style="color:#94A3B8; border-bottom:1px solid #1E293B;">Order Ref:</td>
                                    <td style="color:#F59E0B; font-weight:700; border-bottom:1px solid #1E293B;" align="right">#${orderId}</td>
                                </tr>
                                <tr>
                                    <td style="color:#94A3B8; border-bottom:1px solid #1E293B;">Product:</td>
                                    <td style="color:#FFFFFF; font-weight:600; border-bottom:1px solid #1E293B;" align="right">${productName}</td>
                                </tr>
                                <tr>
                                    <td style="color:#94A3B8; border-bottom:1px solid #1E293B;">Quantity:</td>
                                    <td style="color:#FFFFFF; border-bottom:1px solid #1E293B;" align="right">${orderDetails.quantity || 1} units</td>
                                </tr>
                                <tr>
                                    <td style="color:#94A3B8;">Total Amount:</td>
                                    <td style="color:#10B981; font-weight:700; font-size:16px;" align="right">₦${amount}</td>
                                </tr>
                            </table>

                            <div style="text-align:center; margin-top:28px;">
                                <a href="https://khalint.com/customer/order-detail.html?id=${orderId}" target="_blank" style="background-color:#F59E0B; color:#0B0F17; font-size:15px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:6px; display:inline-block;">
                                    Track Press Progress →
                                </a>
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = KhalintEmailTemplates;
}
