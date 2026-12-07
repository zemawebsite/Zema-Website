/**
 * WEALTHY KITCHEN — public site configuration.
 *
 * Everything in this file is PUBLIC (it ships to the browser). Never put
 * secrets here: the Paystack SECRET key and Brevo API key belong in the
 * server-side PHP config (see api/config.sample.php).
 *
 * 1. Firebase console → Project settings → General → "Your apps" → Web app → Config.
 * 2. Paystack dashboard → Settings → API Keys → Public key (pk_test_… / pk_live_…).
 */
export const firebaseConfig = {
  apiKey: "AIzaSyBnQO6V15xc83X6i9GAJ-3shhxSQhBtRl8",
  authDomain: "wealth-foodies.firebaseapp.com",
  projectId: "wealth-foodies",
  storageBucket: "wealth-foodies.firebasestorage.app",
  messagingSenderId: "600947610098",
  appId: "1:600947610098:web:b741f79b950411cbd25b6b",
  measurementId: "G-ZDNMBNXV29",
};

export const siteConfig = {
  storeName: "WEALTHY KITCHEN",
  supportEmail: "hello@foodies.ng",
  currency: "NGN",
  locale: "en-NG",

  paystackPublicKey: "pk_test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",

  /** Endpoint that verifies Paystack payments server-side (relative to site root). */
  verifyPaymentEndpoint: "api/verify-payment.php",

  /**
   * Delivery options shown at checkout. The server keeps its OWN copy of these
   * fees (api/config.php) and never trusts the amount sent by the browser.
   */
  deliveryOptions: [
    { id: "standard", label: "Standard delivery", eta: "45–60 min", fee: 1500 },
    { id: "express", label: "Express delivery", eta: "20–30 min", fee: 3000 },
    { id: "pickup", label: "Store pickup", eta: "Ready in 25 min", fee: 0 },
  ],

  categories: [
    { id: "main", label: "Mains" },
    { id: "snack", label: "Snacks" },
    { id: "drink", label: "Drinks" },
    { id: "dessert", label: "Desserts" },
  ],

  /** Max quantity of a single product per order. Mirrored in firestore.rules. */
  maxQtyPerItem: 20,
};

/** True once real Firebase credentials have been pasted above. */
export const isFirebaseConfigured = !firebaseConfig.apiKey.startsWith("YOUR_");
