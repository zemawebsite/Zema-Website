/** Customer account: order history + profile details. */
import { initLayout } from "../core/layout.js";
import { requireAuth, saveProfile, resetPassword, onAuth } from "../core/auth.js";
import { listMyOrders, orderNumber, statusLabel } from "../core/orders.js";
import { setButtonState, validateForm, showFormMessage, toast } from "../core/ui.js";
import { $, $$, html, money, formatDate, validators } from "../core/utils.js";
import { siteConfig } from "../config.js";

initLayout();

const session = await requireAuth();
if (session) init(session);

function init({ user }) {
  /* ---------- Profile card (stays in sync with auth state) ---------- */
  onAuth(({ profile }) => {
    const name = profile?.name || user.displayName || user.email;
    $("#profileName").textContent = name;
    $("#profileEmail").textContent = user.email;
    $("#avatar").textContent = name.charAt(0).toUpperCase();
    $("#greeting").innerHTML = html`Welcome back, <em>${name.split(" ")[0]}.</em>`;
    $("#pfName").value = profile?.name || "";
    $("#pfPhone").value = profile?.phone || "";
    $("#pfAddress").value = profile?.address?.address || "";
    $("#pfCity").value = profile?.address?.city || "";
    $("#pfState").value = profile?.address?.state || "";
  });

  /* ---------- Tabs ---------- */
  $$("[data-tab]").forEach((tab) => tab.addEventListener("click", () => {
    $$("[data-tab]").forEach((t) => { t.classList.toggle("is-active", t === tab); t.setAttribute("aria-selected", String(t === tab)); });
    $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== tab.dataset.tab; });
  }));

  /* ---------- Orders ---------- */
  loadOrders(user.uid);

  /* ---------- Details form ---------- */
  const form = $("#profileForm");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateForm(form, { pfName: [validators.required], pfPhone: [(v) => (v.trim() ? validators.phone(v) : "")] })) return;
    const btn = $("#saveProfileBtn");
    setButtonState(btn, "loading");
    try {
      await saveProfile({
        name: $("#pfName").value.trim(),
        phone: $("#pfPhone").value.trim(),
        address: { address: $("#pfAddress").value.trim(), city: $("#pfCity").value.trim(), state: $("#pfState").value.trim() },
      });
      setButtonState(btn, "success");
      showFormMessage($("#profileMsg"), "");
      setTimeout(() => setButtonState(btn, "idle"), 1400);
    } catch (err) {
      console.error(err);
      setButtonState(btn, "idle");
      showFormMessage($("#profileMsg"), "Couldn't save your details. Please try again.");
    }
  });

  $("#resetPwBtn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    setButtonState(btn, "loading");
    try {
      await resetPassword(user.email);
      setButtonState(btn, "success");
      toast(`Reset link sent to ${user.email}`, "success");
    } catch {
      setButtonState(btn, "idle");
      toast("Couldn't send reset email. Try again shortly.", "error");
    }
  });
}

async function loadOrders(uid) {
  const list = $("#ordersList");
  try {
    const orders = await listMyOrders(uid);
    const paid = orders.filter((o) => o.paymentStatus === "paid");
    $("#statOrders").textContent = String(paid.length);
    $("#statSpent").textContent = money(paid.reduce((s, o) => s + (o.amountPaid ?? o.total ?? 0), 0));

    if (!orders.length) {
      list.innerHTML = `<div class="empty-state panel"><i class="fa-solid fa-receipt"></i><h3>No orders yet</h3><p>Your order history will appear here.</p><a class="btn btn--primary" href="shop.html">Browse the menu</a></div>`;
      return;
    }

    list.innerHTML = orders.map((o, i) => {
      const status = o.paymentStatus === "paid" ? o.status : ["failed", "review"].includes(o.paymentStatus) ? o.paymentStatus : "pending";
      const label = { pending: "Awaiting payment", review: "Under review", failed: "Payment failed" }[status] || statusLabel(status);
      const delivery = siteConfig.deliveryOptions.find((d) => d.id === o.deliveryMethod);
      return html`
        <details class="order-card" style="--i:${i}">
          <summary>
            <div><strong>${orderNumber(o.id)}</strong><br><small>${formatDate(o.createdAt)}</small></div>
            <span class="status status--${status}">${label}</span>
            <b class="hide-sm">${money(o.total)}</b>
            <i class="fa-solid fa-chevron-down chev"></i>
          </summary>
          <div class="order-body">
            ${(o.items || []).map((it) => html`<div class="summary-row" style="padding:4px 0"><span>${it.qty} × ${it.name}</span><span>${money(it.price * it.qty)}</span></div>`)}
            <div class="summary-row" style="padding:4px 0"><span>Delivery · ${delivery?.label || o.deliveryMethod}</span><span>${money(o.deliveryFee)}</span></div>
            <div class="summary-row total" style="font-size:16px"><span>Total</span><span>${money(o.total)}</span></div>
            ${o.shipping?.address ? html`<small><i class="fa-solid fa-location-dot"></i> ${o.shipping.address}, ${o.shipping.city}, ${o.shipping.state}</small>` : ""}
          </div>
        </details>`;
    }).join("");
  } catch (err) {
    console.error(err);
    list.innerHTML = `<div class="empty-state panel"><i class="fa-solid fa-triangle-exclamation"></i><h3>Couldn't load orders</h3><p>Please refresh the page.</p></div>`;
  }
}
