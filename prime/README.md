# Prime Pip (PrimePepe Sticks) — Investment & Asset Trading Web Application

A zero-server, high-performance client-side investment and asset trading web application powered natively by **Google Firebase** (Firebase Authentication, Cloud Firestore, Firebase Storage).

---

## 1. System Architecture

```
PrimePip/
├── index.html            # Main User Dashboard (Portfolio Overview, Liquid/Invested Balances, Live Positions)
├── auth.html             # Unified Authentication (Login & Sign-Up with tab toggle + Smart Admin Router)
├── login.html            # Standalone Sign-In Page (Direct entry with Smart Admin Router)
├── signup.html           # Standalone Registration Page (Direct account & wallet initialization)
├── investments.html      # High-Conversion Investment Packages (Live Firestore Plans & Allocation Engine)
├── profile.html          # User Profile Management & Storage Avatar Uploads
├── settings.html         # Transaction PIN, Password Management & Security Telemetry
├── global.css            # Flat Corporate Glassmorphism Design System (Zero Glow, Clean Lines, iOS Curves)
├── firebase-config.js    # Firebase SDK Initialization, Local Session Persistence & Seed Engine
├── app.js                # Core App Engine (Auth Guards, USD Formatter, Custom Modals, Toasts, PWA Worker)
├── manifest.json         # Progressive Web App (PWA) Manifest (Standalone display, icons, brand theme)
├── sw.js                 # Service Worker (Shell caching, zero-latency repeat visits, offline fallback)
├── robots.txt            # Search Engine Crawl Directives (Allows public pages, blocks /admin/)
├── sitemap.xml           # XML Sitemap of Indexable Trading Pages
├── favicon.ico           # Direct Root Favicon for Browser Tabs & Bookmarks
├── image/
│   └── primepip.jpeg     # Official High-Contrast Brand Logo (1024x1024)
├── admin/
│   ├── admin.html        # Executive Management Console (Users, Balances, Plan CRUD, Investments)
│   └── admin.js          # Cloud Firestore Master Administration Engine
└── README.md             # System Documentation & Architecture Reference
```

---

## 2. Strict Design & Operating Standards

- **Zero Emojis Policy:** 100% of all UI elements, notification toasts, buttons, and copywriting use crisp SVGs or corporate typography. Verified 0 emojis anywhere in the codebase.
- **Zero Glow Policy:** All glowing halos, neon drop-shadows, and heavy cyan box-shadows have been eliminated. Replaced with flat, crisp corporate borders (`1px solid rgba(255, 255, 255, 0.12)`) and subtle dark drops (`rgba(0, 0, 0, 0.25)`).
- **Strict USD ($) Currency:** Every monetary amount, plan deposit, ROI accrual, and input field is strictly denominated and formatted in USD with tabular typography (`font-variant-numeric: tabular-nums`).
- **Zero Fake / Hardcoded Data:** All portfolio balances, active positions, investment packages, and user profiles read from and write directly to live Cloud Firestore collections in real time.
- **Prominent Brand Logo:** The official logo (`image/primepip.jpeg`) is styled with high-contrast borders and prominently displayed on authentication screens, navigation headers, and the executive console.

---

## 3. UI/UX & Browser Integration Highlights

- **Custom Glassmorphic Confirmations:** Replaced all native browser `confirm()` and `alert()` popups with non-blocking glassmorphic modal sheets (`App.confirmDialog()`).
- **Tabular Figures (`tabular-nums`):** All USD monetary figures use tabular numerals so updating amounts never cause visual jitter or layout shifts.
- **Skeleton Shimmer Loaders:** Card and list views render subtle animated shimmer skeletons while waiting for Firestore snapshots.
- **Password Visibility Toggles:** Clean eye icon buttons allow users to toggle password visibility on all authentication forms.
- **History API Navigation:** Unified authentication tab switching supports browser back/forward buttons seamlessly (`history.pushState` and `popstate`).
- **Offline Connectivity Detection:** Real-time online/offline event listener shows a non-intrusive top banner when connectivity drops.
- **Touch & Mobile Ergonomics:** Configured `viewport-fit=cover` and `-webkit-tap-highlight-color: transparent` with `touch-action: manipulation` to eliminate the 300ms mobile browser tap delay.
- **iOS Safe-Area Insets:** Header and bottom navigation seamlessly adapt to notched edge-to-edge displays (`env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`).

---

## 4. Firebase Configuration & Cloud Firestore Schemas

### Live Firebase Project
- **Project ID:** `prime-pip`
- **Auth Domain:** `prime-pip.firebaseapp.com`
- **Storage Bucket:** `prime-pip.firebasestorage.app`
- **Session Persistence:** Configured explicitly to `firebase.auth.Auth.Persistence.LOCAL`.

### Collections Schema

1. **`users`**
   - `uid` *(string)*: Firebase Auth UID
   - `name` / `displayName` *(string)*: Full Name of the investor
   - `email` *(string)*: Account email
   - `role` *(string)*: `'user'` or `'admin'`
   - `profile_picture_url` *(string | null)*: Firebase Storage download URL
   - `transaction_pin` *(string, optional)*: 4-to-6 digit withdrawal PIN
   - `created_at` *(timestamp)*: Server timestamp

2. **`wallets`**
   - `uid` / `user_id` *(string)*: User document ID
   - `wallet_balance` *(number)*: Liquid funds available for withdrawal or investment (USD)
   - `invested_balance` *(number)*: Capital currently locked into active contracts (USD)
   - `profit_balance` *(number)*: Total accrued ROI earnings (USD)
   - `updated_at` *(timestamp)*: Last balance mutation timestamp

3. **`investments`**
   - `id` *(string)*: Unique position identifier
   - `uid` / `user_id` *(string)*: Investor UID
   - `user_email` *(string)*: Investor registered email
   - `plan_name` *(string)*: Subscribed tier name
   - `amount_invested` / `amount` *(number)*: Principal locked (USD)
   - `daily_roi` / `roi_percentage` *(number)*: Daily yield percentage (e.g., 2.5%)
   - `duration_days` *(number)*: Total term length in days
   - `start_date` *(timestamp)*: Contract start
   - `end_date` *(timestamp)*: Contract maturity
   - `status` *(string)*: `'active'` | `'completed'`

4. **`plans`**
   - `id` *(string)*: Unique plan document ID
   - `title` / `name` *(string)*: Tier title (e.g., "PrimePepe Sticks Growth Fund")
   - `category` *(string)*: "Cryptocurrency", "Forex", "Hybrid", "Fixed Yield"
   - `roi_percentage` / `daily_roi` *(number)*: Daily return percentage
   - `duration_days` *(number)*: Tenor in days
   - `min_amount` *(number)*: Minimum deposit required in USD
   - `max_amount` *(number)*: Maximum deposit ceiling in USD
   - `description` *(string)*: Strategy thesis
   - `featured` *(boolean)*: Highlighted in dashboard
   - `status` *(string)*: `'active'` | `'paused'`

5. **`transactions`**
   - `uid` *(string)*: Investor UID
   - `type` *(string)*: `'deposit'` | `'withdrawal'` | `'investment'`
   - `amount` *(number)*: Transaction value in USD
   - `status` *(string)*: `'completed'` | `'pending'`
   - `reference` *(string)*: Unique reference code
   - `created_at` *(timestamp)*: Server timestamp

---

## 5. Completed Platform Optimization Pass (Items 1, 2, 3, 4, 5, 10, 11, 13, 15, 19, 20)

1. **Item 1: Interactive Market Intelligence Chart (`index.html`)**
   - Embedded TradingView BTC/USD live price action widget in `#07192C` institutional glass container without neon glowing halos.
2. **Item 2: Live Financial Ticker Marquee (`index.html`)**
   - Seamless CSS marquee ticker bar tracking BTC/USD, ETH/USD, EUR/USD, XAU/USD, S&P 500, SOL/USD, and USDT/USD.
3. **Item 3: Interactive Compound ROI & Yield Slider Calculator (`investments.html`)**
   - Real-time interactive capital range slider ($1,000 to $250,000), tenure pills (14, 30, 45, 60, 90 Days), daily ROI pills, tabular outputs, and one-click "Lock Projected Allocation" modal pre-filler.
4. **Item 4: Animated Numerical Count-Up (`App.animateCount` in `app.js` & `index.html`)**
   - Tabular balances animate dynamically upon change from previous value to new target using requestAnimationFrame.
5. **Item 5: Cryptographic QR Code Generator for Deposits (`index.html`)**
   - Multi-chain custody selector (USDT-TRC20, USDT-ERC20, USDC, BTC Native SegWit) with dynamic high-contrast QR generation and one-click clipboard copy.
6. **Item 10: Web Push / Browser Notification Engine (`app.js` & `index.html`)**
   - Built-in notification prompt and permission engine (`App.requestNotificationPermission` & `App.sendNotification`) for dividend alerts.
7. **Item 11: Automated Daily Yield Accrual Engine (`app.js`, `index.html`, `/admin/admin.js`)**
   - Automatically calculates daily ROI accruals upon user login and provides an executive button in the admin console to distribute daily dividends across all active contracts in one click.
8. **Item 13: Admin Security Hardening & Session Validation (`/admin/admin.js`)**
   - Time-bound administrative session validation with 2-hour inactivity expiration and periodic 60-second heartbeat check.
9. **Item 15: Production Cloud Firestore Security Rules (`firestore.rules`)**
   - Granular, field-safe security rules for `users`, `wallets`, `investments`, `plans`, and `transactions`, enforcing user data isolation and administrator master checks.
10. **Item 19: Login Auditing & Device Telemetry (`app.js`, `auth.html`, `login.html`, `settings.html`)**
    - Automatically records authenticated session telemetry (`user_agent`, `platform`, `screen_resolution`, `timestamp`) into `users/{uid}/login_history` and renders the real-time audit log in `settings.html`.
11. **Item 20: Automated Database Backup & Export Engine (`/admin/admin.html`, `/admin/admin.js`, `scripts/backup_firestore.py`)**
    - One-click admin JSON export engine in the management console plus a standalone Python backup script with ISO timestamping.

---

## 6. Administrative Credentials & Smart Router

- **Master Admin Email:** `admin@primepip.com`
- **Master Admin Password:** `AdminPrimePip2026!`
- **Smart Router Mechanism:**
  - On `auth.html` or `login.html`, entering these credentials triggers immediate master verification and routes to `/admin/admin.html`.
  - Regular investors are verified via Firebase Auth and routed to `index.html`.
  - The `/admin/admin.html` page strictly validates admin credentials before rendering. Unauthorized users are immediately booted to `auth.html`.

---

## 7. Local Development & Deployment

### Quick Local Preview
Run any static HTTP server from the root directory:
```bash
# Using Python
cd /home/zema/PrimePip && python3 -m http.server 8080

# Or using npx
npx serve .
```
Navigate to:
- Investor App: [http://localhost:8080/](http://localhost:8080/) (or `http://localhost:8080/auth.html`)
- Admin Console: [http://localhost:8080/admin/admin.html](http://localhost:8080/admin/admin.html)

### Deploying to Firebase Hosting
```bash
firebase login
firebase deploy --only hosting
```
