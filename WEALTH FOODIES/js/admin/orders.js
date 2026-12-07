/** Admin order management: live board, filters, detail drawer, status updates, CSV export. */
import { initAdmin, describeError } from "./shell.js";
import { watchOrders, updateOrderStatus, orderNumber, statusLabel, ORDER_STATUSES } from "../core/orders.js";
import { toast, setButtonState, confirmDialog } from "../core/ui.js";
import { $, html, money, formatDate, debounce, param } from "../core/utils.js";
import { siteConfig } from "../config.js";

const session = await initAdmin("orders");
if (session) init();

function init() {
  const rows = $("#orderRows");
  const drawer = $("#orderDrawer");
  const scrim = $("#drawerScrim");
  const filters = { status: "open", q: "", payment: "paid" };
  let orders = [];
  let openId = param("id");
  let knownIds = null;

  /* ---------- Status chips ---------- */
  const CHIPS = [{ id: "open", label: "To fulfil" }, { id: "all", label: "All" }, ...ORDER_STATUSES.filter((s) => s.id !== "pending")];
  function renderChips() {
    $("#statusChips").innerHTML = CHIPS.map((c) => {
      const n = countFor(c.id);
      return html`<button class="chip ${filters.status === c.id ? "is-active" : ""}" data-status="${c.id}" role="tab" aria-selected="${filters.status === c.id}">${c.label}${n ? html` · ${n}` : ""}</button>`;
    }).join("");
  }
  const isOpen = (o) => o.paymentStatus === "paid" && ["confirmed", "preparing", "out_for_delivery"].includes(o.status);
  const countFor = (id) => (id === "open" ? orders.filter(isOpen).length : id === "all" ? 0 : orders.filter((o) => o.status === id && o.paymentStatus === "paid").length);

  $("#statusChips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-status]");
    if (!chip) return;
    filters.status = chip.dataset.status;
    if (filters.status === "open") filters.payment = "paid";
    $("#paymentFilter").value = filters.payment;
    render();
  });
  $("#orderSearch").addEventListener("input", debounce((e) => { filters.q = e.target.value.toLowerCase().trim(); render(); }, 150));
  $("#paymentFilter").addEventListener("change", (e) => {
    filters.payment = e.target.value;
    if (filters.payment !== "paid" && filters.status === "open") filters.status = "all";
    render();
  });

  /* ---------- Live feed ---------- */
  watchOrders((list) => {
    // Notify about newly paid orders arriving while the board is open.
    if (knownIds) {
      const fresh = list.filter((o) => o.paymentStatus === "paid" && !knownIds.has(`${o.id}:paid`));
      if (fresh.length) toast(`${fresh.length} new paid order${fresh.length > 1 ? "s" : ""}!`, "success", 4000);
    }
    knownIds = new Set(list.filter((o) => o.paymentStatus === "paid").map((o) => `${o.id}:paid`));
    orders = list;
    render();
    if (openId) renderDrawer(openId);
  }, (err) => toast(describeError(err), "error", 6000));

  function visible() {
    return orders.filter((o) => {
      if (filters.payment === "paid" && o.paymentStatus !== "paid") return false;
      if (filters.payment === "unpaid" && o.paymentStatus === "paid") return false;
      if (filters.status === "open" && !isOpen(o)) return false;
      if (!["open", "all"].includes(filters.status) && o.status !== filters.status) return false;
      if (filters.q) {
        const hay = `${orderNumber(o.id)} ${o.id} ${o.customer?.name} ${o.email} ${o.customer?.phone}`.toLowerCase();
        if (!hay.includes(filters.q)) return false;
      }
      return true;
    });
  }

  function render() {
    renderChips();
    const list = visible();
    rows.innerHTML = list.length
      ? list.map((o, i) => {
        const itemCount = (o.items || []).reduce((n, it) => n + it.qty, 0);
        return html`
          <tr style="--i:${i % 20}" data-id="${o.id}">
            <td><strong>${orderNumber(o.id)}</strong><br><small class="muted">${formatDate(o.createdAt)}</small></td>
            <td>${o.customer?.name || "—"}<br><small class="muted">${o.customer?.phone || o.email}</small></td>
            <td>${itemCount} item${itemCount === 1 ? "" : "s"}</td>
            <td><b>${money(o.total)}</b></td>
            <td><span class="status status--${o.paymentStatus}">${o.paymentStatus}</span></td>
            <td><span class="status status--${o.status}">${statusLabel(o.status)}</span></td>
            <td><button class="btn btn--ghost btn--sm" data-open>View</button></td>
          </tr>`;
      }).join("")
      : `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-mug-hot"></i><h3>All caught up</h3><p>No orders match these filters.</p></div></td></tr>`;
  }

  rows.addEventListener("click", (e) => {
    const row = e.target.closest("tr[data-id]");
    if (row) openDrawer(row.dataset.id);
  });

  /* ---------- Drawer ---------- */
  function openDrawer(id) {
    openId = id;
    history.replaceState(null, "", `?id=${encodeURIComponent(id)}`);
    renderDrawer(id, true);
    drawer.classList.add("is-open");
    scrim.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
  }
  function closeDrawer() {
    openId = null;
    history.replaceState(null, "", location.pathname);
    drawer.classList.remove("is-open");
    scrim.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
  }
  $("#drawerClose").addEventListener("click", closeDrawer);
  scrim.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && openId) closeDrawer(); });

  const NEXT = { confirmed: "preparing", preparing: "out_for_delivery", out_for_delivery: "delivered" };

  let drawerKey = "";
  function renderDrawer(id, force = false) {
    const o = orders.find((x) => x.id === id);
    const body = $("#drawerBody");
    const key = o ? JSON.stringify(o) : "missing";
    if (!force && key === drawerKey) return;
    drawerKey = key;
    if (!o) { body.innerHTML = `<p class="muted" style="margin-top:50px">Order not found in the current feed.</p>`; return; }
    const delivery = siteConfig.deliveryOptions.find((d) => d.id === o.deliveryMethod);
    const next = o.paymentStatus === "paid" ? NEXT[o.status] : null;
    const timeline = [...(o.statusHistory || [])].reverse();

    body.innerHTML = html`
      <span class="eyebrow">Order</span>
      <h2 style="font-size:32px;margin:6px 0 4px">${orderNumber(o.id)}</h2>
      <p class="muted" style="margin-bottom:16px">${formatDate(o.createdAt)}</p>
      <div class="row" style="flex-wrap:wrap;margin-bottom:20px">
        <span class="status status--${o.paymentStatus}">${o.paymentStatus}</span>
        <span class="status status--${o.status}">${statusLabel(o.status)}</span>
        ${o.paystackReference ? html`<small class="muted">Ref: ${o.paystackReference}</small>` : ""}
      </div>

      ${next ? html`<button class="btn btn--primary btn--block btn--lg" id="advanceBtn" data-next="${next}">Mark as ${statusLabel(next)} <i class="fa-solid fa-arrow-right"></i></button>` : ""}

      <div class="review-block" style="margin-top:18px"><h4>Customer</h4>
        <div><strong>${o.customer?.name}</strong></div>
        <div><a class="text-link" href="tel:${o.customer?.phone}">${o.customer?.phone}</a> · <a class="text-link" href="mailto:${o.email}">${o.email}</a></div>
      </div>
      <div class="review-block"><h4>Delivery</h4>
        <div>${delivery?.label || o.deliveryMethod}</div>
        ${o.shipping?.address ? html`<small>${o.shipping.address}, ${o.shipping.city}, ${o.shipping.state}</small>` : ""}
        ${o.notes ? html`<div style="margin-top:8px"><small><b>Note:</b> ${o.notes}</small></div>` : ""}
      </div>
      <div class="review-block"><h4>Items</h4>
        ${(o.items || []).map((it) => html`<div class="summary-row" style="padding:4px 0"><span>${it.qty} × ${it.name}</span><span>${money(it.price * it.qty)}</span></div>`)}
        <div class="summary-row" style="padding:4px 0"><span>Delivery</span><span>${money(o.deliveryFee)}</span></div>
        <div class="summary-row total" style="font-size:17px"><span>Total</span><span>${money(o.total)}</span></div>
        ${o.amountPaid != null ? html`<small class="muted">Verified paid: ${money(o.amountPaid)}</small>` : ""}
      </div>

      <div class="field" style="margin:18px 0 10px">
        <span>Set status</span>
        <select id="statusSelect">${ORDER_STATUSES.map((s) => html`<option value="${s.id}" ${s.id === o.status ? "selected" : ""}>${s.label}</option>`)}</select>
      </div>
      <label class="field"><span>Internal note (optional)</span><input class="input" id="statusNote" maxlength="300" placeholder="e.g. Rider: Tunde, 0803…"></label>
      <button class="btn btn--glass btn--block" id="saveStatusBtn" style="margin-top:12px">Update status</button>

      ${timeline.length ? html`<div style="margin-top:24px"><h4 class="eyebrow" style="margin-bottom:10px">History</h4>
        ${timeline.map((h) => html`<div class="summary-row" style="padding:6px 0;font-size:13px"><span><span class="status status--${h.status}">${statusLabel(h.status)}</span> ${h.note}</span><small class="muted">${formatDate(h.at)} · ${h.by}</small></div>`)}</div>` : ""}`;

    $("#advanceBtn")?.addEventListener("click", (e) => changeStatus(o, e.currentTarget.dataset.next, "", e.currentTarget));
    $("#saveStatusBtn").addEventListener("click", (e) => changeStatus(o, $("#statusSelect").value, $("#statusNote").value, e.currentTarget));
  }

  async function changeStatus(order, status, note, btn) {
    if (status === order.status && !note) return toast("Status unchanged", "info");
    if (status === "cancelled") {
      const ok = await confirmDialog({ title: "Cancel this order?", message: order.paymentStatus === "paid" ? "Remember to issue a refund from your Paystack dashboard." : "The customer will no longer be able to pay for it.", confirmText: "Cancel order", danger: true });
      if (!ok) return;
    }
    setButtonState(btn, "loading");
    try {
      await updateOrderStatus(order.id, status, note);
      setButtonState(btn, "success");
      toast(`Order ${orderNumber(order.id)} → ${statusLabel(status)}`, "success");
    } catch (err) {
      setButtonState(btn, "idle");
      toast(describeError(err), "error");
    }
  }

  /* ---------- CSV export ---------- */
  $("#exportCsvBtn").addEventListener("click", () => {
    const list = visible();
    const cell = (v) => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header = ["Order", "Date", "Customer", "Email", "Phone", "Items", "Total", "Payment", "Status", "Address"];
    const lines = list.map((o) => [
      orderNumber(o.id), formatDate(o.createdAt), o.customer?.name, o.email, o.customer?.phone,
      (o.items || []).map((i) => `${i.qty}x ${i.name}`).join("; "), o.total, o.paymentStatus, o.status,
      [o.shipping?.address, o.shipping?.city, o.shipping?.state].filter(Boolean).join(", "),
    ].map(cell).join(","));
    const blob = new Blob([[header.map(cell).join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `foodies-orders-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
  });
}
