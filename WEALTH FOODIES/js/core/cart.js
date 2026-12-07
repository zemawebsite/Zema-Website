/**
 * Cart store — a tiny observable state container.
 *
 *  • Persists to localStorage (guests + instant reloads)
 *  • Syncs across browser tabs via the `storage` event
 *  • When signed in, mirrors to Firestore `carts/{uid}` and merges the guest
 *    cart into the account cart on login (so baskets follow the customer)
 *
 * Prices stored in the cart are for DISPLAY only. The authoritative total is
 * recomputed from Firestore product prices on the server before payment is accepted.
 */
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db, isFirebaseConfigured } from "./firebase.js";
import { onAuth } from "./auth.js";
import { siteConfig } from "../config.js";
import { debounce } from "./utils.js";

const STORAGE_KEY = "foodies_cart_v2";
const MAX_QTY = siteConfig.maxQtyPerItem;

/** @typedef {{ id:string, name:string, price:number, image:string, qty:number, stock?:number }} CartItem */

let items = load();
let uid = null;
const subscribers = new Set();

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((i) => i && i.id && i.qty > 0) : [];
  } catch { return []; }
}

const persistRemote = debounce(async () => {
  if (!uid || !isFirebaseConfigured) return;
  try {
    await setDoc(doc(db, "carts", uid), {
      items: items.map(({ id, name, price, image, qty }) => ({ id, name, price, image, qty })),
      updatedAt: serverTimestamp(),
    });
  } catch (err) { console.warn("Cart sync failed", err); }
}, 600);

function commit({ remote = true } = {}) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  if (remote) persistRemote();
  subscribers.forEach((fn) => fn(snapshot()));
}

const snapshot = () => ({ items: items.map((i) => ({ ...i })), count: count(), subtotal: subtotal() });

/* ---------------- Public API ---------------- */
export const cart = {
  subscribe(fn) { subscribers.add(fn); fn(snapshot()); return () => subscribers.delete(fn); },
  get: snapshot,
  count,
  subtotal,

  /** Add a product (or increase its quantity). Returns the resulting qty. */
  add(product, qty = 1) {
    const limit = Math.min(MAX_QTY, product.stock ?? MAX_QTY);
    const existing = items.find((i) => i.id === product.id);
    if (existing) {
      existing.qty = Math.min(limit, existing.qty + qty);
      Object.assign(existing, { price: product.price, name: product.name, image: product.image, stock: product.stock });
    } else {
      items.push({ id: product.id, name: product.name, price: product.price, image: product.image, stock: product.stock, qty: Math.min(limit, qty) });
    }
    commit();
    return items.find((i) => i.id === product.id).qty;
  },

  setQty(id, qty) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const limit = Math.min(MAX_QTY, item.stock ?? MAX_QTY);
    if (qty <= 0) items = items.filter((i) => i.id !== id);
    else item.qty = Math.min(limit, Math.floor(qty));
    commit();
  },

  remove(id) { items = items.filter((i) => i.id !== id); commit(); },

  clear() { items = []; commit(); },

  /** Clear this device only (used on sign-out); the account cart in Firestore is kept. */
  resetLocal() { items = []; uid = null; commit({ remote: false }); },

  /**
   * Reconcile the cart against the live catalogue: refresh prices/names,
   * clamp to stock, and drop products that no longer exist or are inactive.
   * @returns {{ removed: string[], changed: string[] }}
   */
  reconcile(products) {
    const byId = new Map(products.map((p) => [p.id, p]));
    const removed = [];
    const changed = [];
    items = items.filter((i) => {
      const p = byId.get(i.id);
      if (!p || !p.active || p.stock <= 0) { removed.push(i.name); return false; }
      if (p.price !== i.price) changed.push(p.name);
      Object.assign(i, { name: p.name, price: p.price, image: p.image, stock: p.stock, qty: Math.min(i.qty, p.stock, MAX_QTY) });
      return true;
    });
    commit();
    return { removed, changed };
  },
};

function count() { return items.reduce((n, i) => n + i.qty, 0); }
function subtotal() { return items.reduce((s, i) => s + i.price * i.qty, 0); }

/* ---------------- Cross-tab sync ---------------- */
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY) { items = load(); commit({ remote: false }); }
});

/* ---------------- Account sync ---------------- */
onAuth(async ({ user }) => {
  const newUid = user?.uid || null;
  if (newUid === uid) return;
  uid = newUid;
  if (!uid || !isFirebaseConfigured) return;
  try {
    const snap = await getDoc(doc(db, "carts", uid));
    const remote = snap.exists() ? snap.data().items || [] : [];
    // Merge: keep the larger quantity of any product present in both carts.
    const merged = new Map(remote.map((i) => [i.id, { ...i }]));
    items.forEach((i) => {
      const r = merged.get(i.id);
      merged.set(i.id, r ? { ...r, ...i, qty: Math.min(MAX_QTY, Math.max(r.qty, i.qty)) } : i);
    });
    items = [...merged.values()].filter((i) => i.qty > 0);
    commit();
  } catch (err) { console.warn("Cart merge failed", err); }
});
