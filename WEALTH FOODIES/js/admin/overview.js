/**
 * Admin overview: KPIs, 7-day revenue chart, real-time chimes,
 * low-stock quick-adjust steppers, top dishes, and kitchen rush density.
 */
import { initAdmin, describeError, updateSidebarBadge, playOrderChime } from "./shell.js";
import { watchOrders, orderNumber, statusLabel } from "../core/orders.js";
import { watchProducts, updateProductFields } from "../core/products.js";
import { productImage } from "../core/components.js";
import { toast } from "../core/ui.js";
import { $, html, money, formatDate, toDate } from "../core/utils.js";

let knownPaidIds = null;
let currentProducts = [];
let chimeEnabled = localStorage.getItem("wk_admin_chime_muted") !== "1";

const session = await initAdmin("overview");
if (session) {
  // Greeting & Profile Sync: dynamically display administrator name (e.g. "Good day, Chief.")
  const fullName = session.profile?.name || session.user.displayName || "Chief";
  const firstName = fullName.split(" ")[0];
  $("#adminName").textContent = `${firstName}.`;

  // Chime Toggle initialization
  setupChimeToggle();

  // Low stock stepper & pause event delegation
  setupLowStockDelegation();

  // Real-time Firestore watchers
  watchOrders(renderOrders, (e) => toast(describeError(e), "error", 6000), { sinceDays: 30, max: 1000 });
  watchProducts(handleProductsUpdate, (e) => toast(describeError(e), "error", 6000));
}

function setupChimeToggle() {
  const btn = $("#chimeToggle");
  if (!btn) return;

  const renderState = () => {
    btn.innerHTML = chimeEnabled
      ? `<i class="fa-solid fa-bell"></i> Chime on`
      : `<i class="fa-solid fa-bell-slash" style="opacity:.6"></i> Muted`;
    btn.classList.toggle("btn--primary", chimeEnabled);
    btn.classList.toggle("btn--glass", !chimeEnabled);
  };

  btn.addEventListener("click", () => {
    chimeEnabled = !chimeEnabled;
    localStorage.setItem("wk_admin_chime_muted", chimeEnabled ? "0" : "1");
    renderState();
    if (chimeEnabled) {
      playOrderChime();
      toast("Kitchen audio chime enabled", "info");
    } else {
      toast("Kitchen audio chime muted", "info");
    }
  });

  renderState();
}

function handleProductsUpdate(products) {
  currentProducts = products;
  renderLowStock(products);
}

function renderOrders(orders) {
  const paid = orders.filter((o) => o.paymentStatus === "paid");
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const weekAgo = new Date(startOfDay.getTime() - 6 * 864e5);
  const amount = (o) => o.amountPaid ?? o.total ?? 0;

  const today = paid.filter((o) => toDate(o.createdAt) >= startOfDay);
  const week = paid.filter((o) => toDate(o.createdAt) >= weekAgo);
  const openOrders = paid.filter((o) => ["confirmed", "preparing", "out_for_delivery"].includes(o.status));

  // KPIs
  $("#statToday").textContent = money(today.reduce((s, o) => s + amount(o), 0));
  $("#statWeek").textContent = money(week.reduce((s, o) => s + amount(o), 0));
  $("#statOpen").textContent = String(openOrders.length);
  $("#statAov").textContent = paid.length ? money(Math.round(paid.reduce((s, o) => s + amount(o), 0) / paid.length)) : "—";

  // Real-time Sidebar Badge Counter for unfulfilled orders
  updateSidebarBadge("orders", openOrders.length);

  // Audio & Visual notification on newly placed paid orders
  if (knownPaidIds !== null) {
    const newArrivals = paid.filter((o) => !knownPaidIds.has(o.id));
    if (newArrivals.length > 0) {
      if (chimeEnabled) playOrderChime();
      const countMsg = newArrivals.length === 1 ? "1 new order arrived!" : `${newArrivals.length} new orders arrived!`;
      toast(`🛎️ ${countMsg}`, "success", 5000);
    }
  }
  knownPaidIds = new Set(paid.map((o) => o.id));

  // Daily revenue chart
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekAgo.getTime() + i * 864e5);
    return { date: d, total: 0 };
  });
  week.forEach((o) => {
    const idx = Math.floor((toDate(o.createdAt) - weekAgo) / 864e5);
    if (days[idx]) days[idx].total += amount(o);
  });
  renderChart(days);

  // Recent orders list
  const recent = orders.slice(0, 8);
  $("#recentOrders").innerHTML = recent.length
    ? recent.map((o, i) => {
      const status = o.paymentStatus === "paid" ? o.status : o.paymentStatus === "failed" ? "failed" : "unpaid";
      return html`<tr style="--i:${i}"><td><a class="text-link" href="orders.html?id=${o.id}">${orderNumber(o.id)}</a><br><small class="muted">${formatDate(o.createdAt)}</small></td><td>${o.customer?.name || o.email}</td><td><b>${money(o.total)}</b></td><td><span class="status status--${status}">${status === "unpaid" ? "Unpaid" : statusLabel(status)}</span></td></tr>`;
    }).join("")
    : `<tr><td colspan="4" class="muted" style="text-align:center;padding:30px">No orders in the last 30 days.</td></tr>`;

  // Advanced Analytics
  renderAnalytics(paid);
}

/** Simple SVG bar chart */
function renderChart(days) {
  const el = $("#revenueChart");
  const max = Math.max(...days.map((d) => d.total), 1);
  const w = 700, h = 220, pad = 28, bw = (w - pad * 2) / days.length;
  el.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" role="img" aria-label="Revenue for the last 7 days">
      <defs><linearGradient id="barG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--wine-2)"/><stop offset="1" stop-color="var(--wine)"/></linearGradient></defs>
      ${days.map((d, i) => {
        const bh = Math.max(4, (d.total / max) * (h - 60));
        const x = pad + i * bw + bw * 0.18;
        const y = h - 28 - bh;
        const label = d.date.toLocaleDateString("en-NG", { weekday: "short" });
        return `<g>
          <title>${label}: ${money(d.total)}</title>
          <rect x="${x}" y="${y}" width="${bw * 0.64}" height="${bh}" rx="10" fill="url(#barG)" style="transform-origin:${x}px ${h - 28}px;animation:bar-grow .8s ${i * 70}ms cubic-bezier(.22,1,.36,1) both"/>
          <text x="${x + bw * 0.32}" y="${h - 8}" text-anchor="middle" font-size="13" fill="var(--muted)" font-family="DM Sans">${label}</text>
          ${d.total ? `<text x="${x + bw * 0.32}" y="${y - 8}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink-2)" font-family="DM Sans">${(d.total / 1000).toFixed(1)}k</text>` : ""}
        </g>`;
      }).join("")}
    </svg>
    <style>@keyframes bar-grow{from{transform:scaleY(0)}}</style>`;
}

/** Low stock radar with inline steppers (+1, -1, +5) and Pause/Resume toggle */
function renderLowStock(products) {
  const low = products.filter((p) => p.stock < 10).sort((a, b) => a.stock - b.stock).slice(0, 8);
  $("#lowStock").innerHTML = low.length
    ? low.map((p) => {
      const isPaused = !p.active;
      return html`
        <div class="low-stock-card">
          <div style="display:flex;align-items:center;gap:12px">
            <img src="${productImage(p)}" alt="" style="width:44px;height:44px;border-radius:10px;object-fit:cover">
            <div style="flex:1;min-width:0">
              <strong style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.name}</strong>
              <small class="muted">${money(p.price)}</small>
            </div>
            <span class="status ${p.stock === 0 ? "status--cancelled" : "status--pending"}">${p.stock} left</span>
          </div>
          <div class="stock-stepper-wrap">
            <button type="button" class="stock-stepper-btn" data-action="adjust-stock" data-id="${p.id}" data-delta="-1" title="Subtract 1">-1</button>
            <button type="button" class="stock-stepper-btn" data-action="adjust-stock" data-id="${p.id}" data-delta="1" title="Add 1">+1</button>
            <button type="button" class="stock-stepper-btn" data-action="adjust-stock" data-id="${p.id}" data-delta="5" title="Add 5">+5</button>
            <button type="button" class="stock-pause-btn ${isPaused ? "is-paused" : ""}" data-action="toggle-active" data-id="${p.id}" title="${isPaused ? "Activate on menu" : "Pause dish"}">
              <i class="fa-solid ${isPaused ? "fa-play" : "fa-pause"}"></i> ${isPaused ? "Resume" : "Pause"}
            </button>
          </div>
        </div>
      `;
    }).join("")
    : `<p class="muted"><i class="fa-solid fa-circle-check" style="color:var(--success)"></i> All products well stocked.</p>`;
}

function setupLowStockDelegation() {
  const container = $("#lowStock");
  if (!container) return;

  container.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const id = btn.dataset.id;
    const action = btn.dataset.action;
    const product = currentProducts.find((p) => p.id === id);
    if (!product) return;

    btn.disabled = true;

    try {
      if (action === "adjust-stock") {
        const delta = parseInt(btn.dataset.delta, 10) || 0;
        const newStock = Math.max(0, product.stock + delta);
        await updateProductFields(id, { stock: newStock });
        toast(`${product.name}: stock set to ${newStock}`, "success", 2400);
      } else if (action === "toggle-active") {
        const newActive = !product.active;
        await updateProductFields(id, { active: newActive });
        toast(`${product.name} is now ${newActive ? "live on menu" : "paused"}`, "info", 2400);
      }
    } catch (err) {
      toast(describeError(err), "error");
    } finally {
      btn.disabled = false;
    }
  });
}

/** Advanced Analytics: Top Dishes & Kitchen Rush Hours */
function renderAnalytics(paidOrders) {
  renderTopDishes(paidOrders);
  renderKitchenRush(paidOrders);
}

function renderTopDishes(paidOrders) {
  const el = $("#topDishesList");
  if (!el) return;

  const dishMap = new Map();
  paidOrders.forEach((o) => {
    (o.items || []).forEach((item) => {
      const name = item.name || "Special Dish";
      const qty = item.qty || 1;
      const prev = dishMap.get(name) || { qty: 0, revenue: 0 };
      dishMap.set(name, {
        qty: prev.qty + qty,
        revenue: prev.revenue + (item.price || 0) * qty,
      });
    });
  });

  const sorted = Array.from(dishMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  if (!sorted.length) {
    el.innerHTML = `<p class="muted" style="font-size:13px;padding:12px 0">No dish performance records yet.</p>`;
    return;
  }

  const maxQty = Math.max(...sorted.map((d) => d.qty), 1);

  el.innerHTML = sorted.map((dish, idx) => {
    const pct = Math.round((dish.qty / maxQty) * 100);
    return html`
      <div class="dish-rank-item">
        <div class="dish-rank-header">
          <span><strong class="dish-rank-num">#${idx + 1}</strong> <b>${dish.name}</b></span>
          <span class="muted" style="font-size:12.5px">${dish.qty} orders · <strong style="color:var(--ink)">${money(dish.revenue)}</strong></span>
        </div>
        <div class="dish-progress-track">
          <div class="dish-progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

function renderKitchenRush(paidOrders) {
  const el = $("#rushHoursList");
  if (!el) return;

  const BANDS = [
    { id: "morning", label: "Morning Breakfast", hours: "8:00 AM – 12:00 PM", icon: "fa-mug-hot", count: 0 },
    { id: "lunch", label: "Lunch Rush", hours: "12:00 PM – 4:00 PM", icon: "fa-sun", count: 0 },
    { id: "dinner", label: "Dinner Peak", hours: "4:00 PM – 8:00 PM", icon: "fa-utensils", count: 0 },
    { id: "night", label: "Late Night", hours: "8:00 PM – 11:59 PM", icon: "fa-moon", count: 0 },
  ];

  paidOrders.forEach((o) => {
    const d = toDate(o.createdAt);
    if (!d) return;
    const hr = d.getHours();
    if (hr >= 8 && hr < 12) BANDS[0].count++;
    else if (hr >= 12 && hr < 16) BANDS[1].count++;
    else if (hr >= 16 && hr < 20) BANDS[2].count++;
    else if (hr >= 20 || hr < 4) BANDS[3].count++;
  });

  const total = paidOrders.length || 1;
  const maxBandCount = Math.max(...BANDS.map((b) => b.count));

  el.innerHTML = BANDS.map((b) => {
    const pct = Math.round((b.count / total) * 100);
    const isPeak = b.count > 0 && b.count === maxBandCount;
    return html`
      <div class="rush-band ${isPeak ? "is-peak" : ""}">
        <div class="rush-label">
          <i class="fa-solid ${b.icon}"></i>
          <div>
            <strong>${b.label}</strong>
            <div class="muted" style="font-size:11px">${b.hours}</div>
          </div>
        </div>
        <div style="text-align:right">
          <strong>${b.count} orders</strong>
          <div class="muted" style="font-size:11px">${pct}% of volume${isPeak ? " · <b>Peak Rush</b>" : ""}</div>
        </div>
      </div>
    `;
  }).join("");
}
