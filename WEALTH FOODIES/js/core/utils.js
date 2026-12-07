/**
 * Small, dependency-free helpers shared by every page.
 * SECURITY: any user/admin-provided text MUST go through `esc()` (or be set via
 * textContent) before being placed in HTML. `html` tagged template does this automatically.
 */
import { siteConfig } from "../config.js";

const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" };

/** Escape a value for safe insertion into HTML text or quoted attributes. */
export const esc = (value) => String(value ?? "").replace(/[&<>"'`]/g, (c) => ESC_MAP[c]);

/** Marker class so nested templates are not double-escaped. */
class SafeHTML {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

/** Mark a string as already-safe HTML (only use for markup you generated). */
export const raw = (value) => new SafeHTML(value);

/**
 * Tagged template that auto-escapes interpolations.
 * Arrays are joined; SafeHTML values (nested `html` results) pass through untouched.
 *   el.innerHTML = html`<h3>${product.name}</h3>`;
 */
export function html(strings, ...values) {
  const out = strings.reduce((acc, str, i) => {
    const v = values[i - 1];
    const part = Array.isArray(v)
      ? v.map((x) => (x instanceof SafeHTML ? x.value : esc(x))).join("")
      : v instanceof SafeHTML ? v.value : esc(v);
    return acc + part + str;
  });
  return new SafeHTML(out);
}

/** Only allow http(s) / relative / blob image URLs (blocks `javascript:` etc.). */
export function safeUrl(url, fallback = "") {
  const value = String(url ?? "").trim();
  if (!value) return fallback;
  try {
    const parsed = new URL(value, location.href);
    return ["http:", "https:", "blob:"].includes(parsed.protocol) ? parsed.href : fallback;
  } catch {
    return fallback;
  }
}

export const money = (amount) =>
  new Intl.NumberFormat(siteConfig.locale, { style: "currency", currency: siteConfig.currency, maximumFractionDigits: 0 })
    .format(Number(amount) || 0);

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function debounce(fn, wait = 250) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
}

/** Convert Firestore Timestamp | Date | ISO string → Date. */
export const toDate = (v) => (v?.toDate ? v.toDate() : v ? new Date(v) : null);

export function formatDate(v, opts = { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) {
  const d = toDate(v);
  return d ? d.toLocaleString(siteConfig.locale, opts) : "—";
}

export const param = (name) => new URLSearchParams(location.search).get(name);

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Human-friendly messages for Firebase Auth error codes. */
export function authErrorMessage(err) {
  const map = {
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/user-not-found": "No account found with that email.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Password must be at least 8 characters.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error — check your connection.",
    "auth/popup-closed-by-user": "Sign-in was cancelled.",
  };
  return map[err?.code] || err?.message || "Something went wrong. Please try again.";
}

/** Basic client-side validators (server rules remain the source of truth). */
export const validators = {
  required: (v) => (String(v ?? "").trim() ? "" : "This field is required."),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim()) ? "" : "Enter a valid email address."),
  phone: (v) => (/^\+?[0-9\s-]{10,16}$/.test(String(v).trim()) ? "" : "Enter a valid phone number."),
  password: (v) => (String(v).length >= 8 ? "" : "Use at least 8 characters."),
};
