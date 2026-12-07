/**
 * Multi-step checkout.
 *
 * Flow: validate step → (step 3) reconcile cart with live catalogue →
 * create unpaid order in Firestore → open Paystack popup →
 * on success POST reference to api/verify-payment.php (server verifies with
 * Paystack secret key, recomputes total, marks paid, emails via Brevo) →
 * clear cart → success page.
 */
import { initLayout } from "../core/layout.js";
import { requireAuth, saveProfile } from "../core/auth.js";
import { cart } from "../core/cart.js";
import { listProducts } from "../core/products.js";
import { createOrder, verifyPayment, deliveryFee } from "../core/orders.js";
import { productImage } from "../core/components.js";
import { toast, setButtonState, validateForm, showFormMessage, shake, processingOverlay } from "../core/ui.js";
import { $, $$, html, money, validators } from "../core/utils.js";
import { siteConfig, isFirebaseConfigured } from "../config.js";

initLayout();

const form = $("#checkoutForm");
const nextBtn = $("#nextBtn");
const backBtn = $("#backBtn");
const msg = $("#checkoutMsg");
const overlay = processingOverlay();
const PENDING_KEY = "foodies_pending_order";

if (!isFirebaseConfigured) {
  form.innerHTML = `<div class="empty-state"><i class="fa-solid fa-plug"></i><h3>Checkout not connected yet</h3><p>Add your Firebase and Paystack keys in <code>js/config.js</code> to accept orders.</p><a class="btn btn--primary" href="shop.html">Back to menu</a></div>`;
  throw new Error("Checkout disabled: Firebase not configured");
}

const session = await requireAuth();
if (!session) throw new Error("redirecting");

if (!cart.count()) location.replace("cart.html");

/* ---------- Prefill ---------- */
const { user, profile } = session;
$("#coName").value = profile?.name || user.displayName || "";
$("#coPhone").value = profile?.phone || "";
$("#coEmail").value = user.email;
$("#coAddress").value = profile?.address?.address || "";
$("#coCity").value = profile?.address?.city || "";
$("#coState").value = profile?.address?.state || "Lagos";

/* ---------- Delivery options ---------- */
const deliveryWrap = $("#deliveryOptions");
deliveryWrap.innerHTML = siteConfig.deliveryOptions.map((d, i) => html`
  <label class="option-card">
    <input type="radio" name="delivery" value="${d.id}" ${i === 0 ? "checked" : ""}>
    <span class="dot"></span>
    <div><strong>${d.label}</strong><small>${d.eta}</small></div>
    <b>${d.fee ? money(d.fee) : "Free"}</b>
  </label>`).join("");

const selectedDelivery = () => form.querySelector('input[name="delivery"]:checked')?.value || siteConfig.deliveryOptions[0].id;
const isPickup = () => selectedDelivery() === "pickup";

deliveryWrap.addEventListener("change", () => {
  $("#addressFields").hidden = isPickup();
  renderSummary();
});

/* ---------- Summary ---------- */
function renderSummary() {
  const { items, subtotal } = cart.get();
  const fee = deliveryFee(selectedDelivery());
  $("#summaryItems").innerHTML = items.map((i) => html`
    <div class="summary-item"><img src="${productImage(i)}" alt=""><div><b>${i.name}</b><br><small class="muted">× ${i.qty}</small></div><span>${money(i.price * i.qty)}</span></div>`).join("");
  $("#sumSubtotal").textContent = money(subtotal);
  $("#sumDelivery").textContent = fee ? money(fee) : "Free";
  $("#sumTotal").textContent = money(subtotal + fee);
}
cart.subscribe(renderSummary);

/* ---------- Steps ---------- */
let step = 1;
const STEP_RULES = {
  1: { coName: [validators.required], coPhone: [validators.required, validators.phone] },
  2: () => (isPickup() ? {} : { coAddress: [validators.required], coCity: [validators.required], coState: [validators.required] }),
};

function goTo(n) {
  const back = n < step;
  step = n;
  $$(".step-panel").forEach((p) => {
    const active = Number(p.dataset.step) === n;
    p.hidden = !active;
    if (active) { p.classList.toggle("is-back", back); p.style.animation = "none"; void p.offsetWidth; p.style.animation = ""; }
  });
  $$("[data-step-ind]").forEach((s) => {
    const i = Number(s.dataset.stepInd);
    s.classList.toggle("is-active", i === n);
    s.classList.toggle("is-done", i < n);
    s.querySelector(".step-num").innerHTML = i < n ? '<i class="fa-solid fa-check"></i>' : String(i);
  });
  $("#progressBar").style.setProperty("--p", `${(n / 3) * 100}%`);
  backBtn.hidden = n === 1;
  nextBtn.querySelector(".btn-label") ? (nextBtn.querySelector(".btn-label").innerHTML = nextLabel()) : (nextBtn.innerHTML = nextLabel());
  showFormMessage(msg, "");
  if (n === 3) renderReview();
  form.closest(".panel").scrollIntoView({ behavior: "smooth", block: "start" });
}

const nextLabel = () => (step === 3
  ? `<i class="fa-solid fa-lock"></i> Pay ${money(cart.subtotal() + deliveryFee(selectedDelivery()))}`
  : `Continue <i class="fa-solid fa-arrow-right"></i>`);

function renderReview() {
  const opt = siteConfig.deliveryOptions.find((d) => d.id === selectedDelivery());
  const addr = isPickup() ? "Pickup from our kitchen" : `${$("#coAddress").value}, ${$("#coCity").value}, ${$("#coState").value}`;
  $("#reviewBlocks").innerHTML = html`
    <div class="review-block"><h4>Contact <button type="button" data-goto="1">Edit</button></h4><div>${$("#coName").value} · ${$("#coPhone").value}</div><small class="muted">${$("#coEmail").value}</small></div>
    <div class="review-block"><h4>Delivery <button type="button" data-goto="2">Edit</button></h4><div>${opt.label} — ${opt.eta}</div><small class="muted">${addr}</small>${$("#coNotes").value ? html`<div style="margin-top:6px"><small>Note: ${$("#coNotes").value}</small></div>` : ""}</div>`;
}
$("#reviewBlocks").addEventListener("click", (e) => { const b = e.target.closest("[data-goto]"); if (b) goTo(Number(b.dataset.goto)); });
backBtn.addEventListener("click", () => goTo(step - 1));

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (step < 3) {
    const rules = typeof STEP_RULES[step] === "function" ? STEP_RULES[step]() : STEP_RULES[step];
    if (!validateForm(form, rules)) return;
    goTo(step + 1);
    return;
  }
  if (!$("#coTerms").checked) {
    showFormMessage(msg, "Please accept the terms to continue.");
    shake($("#coTerms").closest(".checkbox"));
    return;
  }
  await placeOrder();
});

/* ---------- Payment ---------- */
async function placeOrder() {
  setButtonState(nextBtn, "loading");
  showFormMessage(msg, "");
  try {
    // 1. Make sure prices / availability are current.
    const { removed, changed } = cart.reconcile(await listProducts());
    if (removed.length || changed.length) {
      setButtonState(nextBtn, "idle");
      goTo(3);
      showFormMessage(msg, `Your basket was updated (${[...removed, ...changed].join(", ")}). Please review the new total.`);
      if (!cart.count()) location.replace("cart.html");
      return;
    }

    const details = {
      customer: { name: $("#coName").value, phone: $("#coPhone").value },
      shipping: isPickup() ? {} : { address: $("#coAddress").value, city: $("#coCity").value, state: $("#coState").value },
      deliveryMethod: selectedDelivery(),
      notes: $("#coNotes").value,
    };

    if ($("#coSaveAddress").checked) {
      saveProfile({ name: details.customer.name, phone: details.customer.phone, ...(isPickup() ? {} : { address: details.shipping }) }).catch(() => {});
    }

    // 2. Reuse an unpaid order if nothing changed (avoids duplicates when a popup is closed).
    const { items, subtotal } = cart.get();
    const signature = JSON.stringify({ items: items.map((i) => [i.id, i.qty, i.price]), ...details });
    const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null");
    let orderId = pending?.signature === signature ? pending.orderId : null;
    if (!orderId) {
      orderId = await createOrder({ user, items, ...details });
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ orderId, signature }));
    }

    // 3. Open Paystack.
    const total = subtotal + deliveryFee(details.deliveryMethod);
    openPaystack({ orderId, total, details });
  } catch (err) {
    console.error(err);
    setButtonState(nextBtn, "idle");
    showFormMessage(msg, err.code === "permission-denied" ? "We couldn't create your order. Please sign in again." : "Something went wrong creating your order. Please try again.");
    shake(form);
  }
}

function openPaystack({ orderId, total, details }) {
  if (typeof window.PaystackPop !== "function") {
    setButtonState(nextBtn, "idle");
    showFormMessage(msg, "Payment window failed to load. Check your connection or disable ad-blockers and try again.");
    return;
  }
  const reference = `${orderId}-${Date.now().toString(36)}`;
  const popup = new window.PaystackPop();
  popup.newTransaction({
    key: siteConfig.paystackPublicKey,
    email: user.email,
    amount: total * 100, // kobo
    currency: siteConfig.currency,
    reference,
    metadata: {
      order_id: orderId,
      custom_fields: [
        { display_name: "Order", variable_name: "order_id", value: orderId },
        { display_name: "Customer", variable_name: "customer_name", value: details.customer.name },
        { display_name: "Phone", variable_name: "phone", value: details.customer.phone },
      ],
    },
    onSuccess: (tx) => confirmPayment(orderId, tx.reference || reference),
    onCancel: () => {
      setButtonState(nextBtn, "idle");
      toast("Payment cancelled — your basket is saved.", "info");
    },
    onError: (err) => {
      setButtonState(nextBtn, "idle");
      showFormMessage(msg, err?.message || "Payment could not be started.");
      shake(form);
    },
  });
}

async function confirmPayment(orderId, reference) {
  overlay.show("Confirming your payment…", "Please don't close this page.");
  try {
    await verifyPayment(orderId, reference);
    overlay.update("Payment confirmed!", "Preparing your receipt…");
  } catch (err) {
    // Paystack charged successfully; the webhook will still confirm the order.
    console.warn("Verification deferred:", err);
  }
  sessionStorage.removeItem(PENDING_KEY);
  cart.clear();
  setTimeout(() => location.replace(`success.html?order=${encodeURIComponent(orderId)}`), 500);
}
