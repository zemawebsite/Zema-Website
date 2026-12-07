/**
 * Orders service (Firestore `orders` collection).
 *
 * Lifecycle:
 *   pending (unpaid) ──Paystack + server verification──▶ confirmed (paid)
 *   confirmed ▶ preparing ▶ out_for_delivery ▶ delivered      (admin)
 *   any non-delivered ▶ cancelled                              (admin)
 *
 * Customers can only CREATE unpaid orders for themselves (firestore.rules).
 * Only the server (api/verify-payment.php via a service account) can mark an
 * order paid, after recomputing its total from live product prices.
 */
import {
  collection, doc, addDoc, getDoc, getDocs, updateDoc, onSnapshot, query, where, orderBy, limit,
  serverTimestamp, arrayUnion, Timestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "./firebase.js";
import { siteConfig } from "../config.js";

export const ORDER_STATUSES = [
  { id: "pending", label: "Awaiting payment" },
  { id: "confirmed", label: "Confirmed" },
  { id: "preparing", label: "Preparing" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];
export const statusLabel = (id) => ORDER_STATUSES.find((s) => s.id === id)?.label || id;

/** Short, human-friendly order number derived from the document id. */
export const orderNumber = (id) => `FD-${String(id).slice(0, 8).toUpperCase()}`;

export const deliveryFee = (methodId) => siteConfig.deliveryOptions.find((d) => d.id === methodId)?.fee ?? 0;

/**
 * Create an unpaid order for the signed-in customer.
 * @returns {Promise<string>} order id
 */
export async function createOrder({ user, customer, shipping, deliveryMethod, notes, items }) {
  const lineItems = items.map((i) => ({
    productId: i.id,
    name: String(i.name).slice(0, 120),
    price: Math.round(i.price),
    qty: Math.floor(i.qty),
    image: i.image || "",
  }));
  const subtotal = lineItems.reduce((s, i) => s + i.price * i.qty, 0);
  const fee = deliveryFee(deliveryMethod);

  const ref = await addDoc(collection(db, "orders"), {
    userId: user.uid,
    email: user.email,
    customer: { name: customer.name.trim(), phone: customer.phone.trim() },
    shipping: {
      address: shipping.address?.trim() || "",
      city: shipping.city?.trim() || "",
      state: shipping.state?.trim() || "",
    },
    deliveryMethod,
    notes: String(notes || "").trim().slice(0, 500),
    items: lineItems,
    subtotal,
    deliveryFee: fee,
    total: subtotal + fee, // display only — server recomputes before accepting payment
    currency: siteConfig.currency,
    paymentMethod: "paystack",
    paymentStatus: "unpaid",
    status: "pending",
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

/**
 * Ask the server to verify a Paystack transaction and fulfil the order.
 * The server checks the transaction with Paystack using the SECRET key,
 * recomputes the total from Firestore, marks the order paid and sends emails.
 */
export async function verifyPayment(orderId, reference) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(siteConfig.verifyPaymentEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ orderId, reference }),
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-JSON error page */ }
  if (!res.ok || !data.ok) throw new Error(data.error || `Payment verification failed (${res.status}).`);
  return data;
}

export async function getOrder(id) {
  const snap = await getDoc(doc(db, "orders", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** Live updates for a single order (used by the success page while verification completes). */
export const watchOrder = (id, cb, onError) =>
  onSnapshot(doc(db, "orders", id), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), onError);

/** Customer order history. Sorted client-side to avoid needing a composite index. */
export async function listMyOrders(uid) {
  const snap = await getDocs(query(collection(db, "orders"), where("userId", "==", uid)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}

/* ---------------- Admin ---------------- */

/** Real-time feed of recent orders (admin). */
export function watchOrders(cb, onError, { max = 300, sinceDays = null } = {}) {
  const parts = [collection(db, "orders")];
  if (sinceDays) parts.push(where("createdAt", ">=", Timestamp.fromDate(new Date(Date.now() - sinceDays * 864e5))));
  parts.push(orderBy("createdAt", "desc"), limit(max));
  return onSnapshot(query(...parts), (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
}

export async function updateOrderStatus(id, status, note = "") {
  await updateDoc(doc(db, "orders", id), {
    status,
    updatedAt: serverTimestamp(),
    statusHistory: arrayUnion({ status, note: String(note).slice(0, 300), by: auth.currentUser?.email || "admin", at: Timestamp.now() }),
  });
}
