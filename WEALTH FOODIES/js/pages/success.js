/**
 * Order success page (?order=<id>).
 * Watches the order live: shows a "confirming" state until the server marks it
 * paid (via verify-payment.php or the Paystack webhook), then celebrates.
 */
import { initLayout } from "../core/layout.js";
import { requireAuth } from "../core/auth.js";
import { watchOrder, orderNumber, statusLabel } from "../core/orders.js";
import { $, html, money, param, prefersReducedMotion } from "../core/utils.js";
import { siteConfig, isFirebaseConfigured } from "../config.js";

initLayout();
const card = $("#successCard");
const orderId = param("order");

function invalid(text = "We couldn't find that order.") {
  card.innerHTML = html`<h1 style="font-size:34px">Hmm…</h1><p class="muted" style="margin:12px 0 24px">${text}</p><a class="btn btn--primary" href="account.html">View my orders</a>`;
}

if (!isFirebaseConfigured || !orderId) invalid();
else {
  const session = await requireAuth();
  if (session) {
    let celebrated = false;
    let lastStatus = null;
    const timeout = setTimeout(() => {
      if (!celebrated) card.querySelector("[data-wait]")?.replaceChildren(document.createTextNode(
        `Your payment is still being confirmed. You'll receive an email at ${session.user.email} as soon as it's done.`));
    }, 45000);

    watchOrder(orderId, (order) => {
      if (!order) return invalid();
      if (order.paymentStatus === "paid") {
        clearTimeout(timeout);
        if (celebrated && order.status === lastStatus) return;
        lastStatus = order.status;
        renderPaid(order, !celebrated);
        if (!celebrated) { celebrated = true; confetti(); }
      } else if (order.paymentStatus === "failed" || order.paymentStatus === "review") {
        clearTimeout(timeout);
        invalid(order.paymentNote || "We couldn't confirm this payment. If you were charged, contact us and we'll sort it out quickly.");
      } else {
        renderPending(order);
      }
    }, () => invalid("You don't have access to this order."));
  }
}

function renderPending(order) {
  card.innerHTML = html`
    <span class="spinner spinner--lg" style="margin:10px auto 22px;display:block"></span>
    <h1 style="font-size:clamp(30px,4vw,42px)">Confirming your payment…</h1>
    <p class="muted" data-wait style="margin-top:10px">This usually takes a few seconds. Order ${orderNumber(order.id)}.</p>`;
}

function renderPaid(order, animate) {
  const items = order.items || [];
  card.innerHTML = html`
    <div class="success-check ${animate ? "" : "no-anim"}">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><path d="M36 62l16 16 32-34"/></svg>
    </div>
    <span class="eyebrow">Order confirmed</span>
    <h1>That was a <em>good choice.</em></h1>
    <p class="muted">Thanks, ${order.customer?.name?.split(" ")[0] || "friend"}! A confirmation has been sent to ${order.email}.</p>
    <div class="order-id"><i class="fa-solid fa-receipt"></i> ${orderNumber(order.id)} · <span class="status status--${order.status}">${statusLabel(order.status)}</span></div>
    <div class="summary-items" style="text-align:left;max-width:420px;margin:0 auto 10px">
      ${items.map((i) => html`<div class="summary-item" style="grid-template-columns:1fr auto"><span>${i.qty} × ${i.name}</span><b>${money(i.price * i.qty)}</b></div>`)}
    </div>
    <div class="summary-row total" style="max-width:420px;margin:0 auto 26px"><span>Paid</span><span>${money(order.amountPaid ?? order.total)}</span></div>
    <div class="row" style="justify-content:center;flex-wrap:wrap">
      <a class="btn btn--primary" href="account.html" id="trackOrderBtn">Track order <i class="fa-solid fa-arrow-right"></i></a>
      <a class="btn btn--glass" href="shop.html">Order more</a>
    </div>
    <p class="muted" style="margin-top:22px;font-size:13px">Questions? <a class="text-link" href="mailto:${siteConfig.supportEmail}">${siteConfig.supportEmail}</a></p>`;
}

/** Lightweight canvas confetti (no dependencies, auto-stops). */
function confetti() {
  if (prefersReducedMotion()) return;
  const canvas = $("#confetti");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const resize = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  resize();
  addEventListener("resize", resize);
  const colors = ["#a91e49", "#d33d68", "#e6a923", "#1f9d6b", "#ffb3c8", "#ffffff"];
  const pieces = Array.from({ length: 160 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 16 - 6,
    w: 6 + Math.random() * 6,
    h: 8 + Math.random() * 10,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  const start = performance.now();
  (function frame(now) {
    const t = now - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    pieces.forEach((p) => {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t / 4200);
      ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.cos(p.r * 2));
      ctx.restore();
    });
    if (t < 4200) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })(start);
}
