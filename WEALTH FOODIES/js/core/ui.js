/**
 * UI kit: toasts, button states, form feedback, modals, reveal-on-scroll
 * and the fly-to-cart animation. All animations use transform/opacity only
 * (GPU-composited) to stay at 60fps.
 */
import { $, $$, esc, prefersReducedMotion } from "./utils.js";

/* ---------------- Toasts ---------------- */
const TOAST_ICONS = { success: "fa-circle-check", error: "fa-circle-exclamation", info: "fa-bell" };

export function toast(message, type = "info", duration = 2600) {
  let stack = $(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("role", "status");
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.innerHTML = `<i class="fa-solid ${TOAST_ICONS[type] || TOAST_ICONS.info}"></i><span>${esc(message)}</span>`;
  stack.appendChild(el);
  setTimeout(() => {
    el.classList.add("is-leaving");
    el.addEventListener("animationend", () => el.remove(), { once: true });
  }, duration);
}

/* ---------------- Button states ---------------- */
const CHECK_SVG = `<svg class="check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

/** Wrap a button's content once so it can swap between label / spinner / check. */
function prepareButton(btn) {
  if (btn.dataset.prepared) return;
  btn.innerHTML = `<span class="btn-label">${btn.innerHTML}</span><span class="btn-state" aria-hidden="true"></span>`;
  btn.dataset.prepared = "1";
}

/**
 * @param {HTMLButtonElement} btn
 * @param {"idle"|"loading"|"success"} state
 */
export function setButtonState(btn, state) {
  if (!btn) return;
  prepareButton(btn);
  const slot = btn.querySelector(".btn-state");
  btn.classList.remove("is-loading", "is-success");
  btn.disabled = state === "loading";
  btn.setAttribute("aria-busy", String(state === "loading"));
  if (state === "loading") { slot.innerHTML = `<span class="spinner"></span>`; btn.classList.add("is-loading"); }
  if (state === "success") { slot.innerHTML = CHECK_SVG; btn.classList.add("is-success"); }
}

/* ---------------- Form feedback ---------------- */
export function shake(el) {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth; // restart animation
  el.classList.add("shake");
  el.addEventListener("animationend", () => el.classList.remove("shake"), { once: true });
}

export function setFieldError(input, message) {
  const field = input.closest(".field");
  if (!field) return;
  let err = field.querySelector(".field-error");
  if (!err) { err = document.createElement("small"); err.className = "field-error"; field.appendChild(err); }
  err.textContent = message || "";
  field.classList.toggle("has-error", Boolean(message));
  input.setAttribute("aria-invalid", String(Boolean(message)));
}

/**
 * Validate inputs according to a rules map { inputId: [validatorFn, ...] }.
 * Returns true when valid; otherwise shakes the form and focuses the first error.
 */
export function validateForm(form, rules) {
  let firstInvalid = null;
  for (const [id, fns] of Object.entries(rules)) {
    const input = form.querySelector(`#${id}`);
    if (!input) continue;
    const msg = fns.map((fn) => fn(input.value, input)).find(Boolean) || "";
    setFieldError(input, msg);
    if (msg && !firstInvalid) firstInvalid = input;
  }
  if (firstInvalid) { shake(form); firstInvalid.focus(); return false; }
  return true;
}

export function showFormMessage(container, message, type = "error") {
  if (!container) return;
  if (!message) { container.innerHTML = ""; return; }
  const icon = type === "error" ? "fa-circle-exclamation" : "fa-circle-check";
  container.innerHTML = `<div class="form-message form-message--${type}" role="alert"><i class="fa-solid ${icon}"></i><span>${esc(message)}</span></div>`;
}

/** Wire every `.password-wrap button` to toggle password visibility. */
export function bindPasswordToggles(root = document) {
  $$(".password-wrap button", root).forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = btn.parentElement.querySelector("input");
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.innerHTML = `<i class="fa-regular ${show ? "fa-eye-slash" : "fa-eye"}"></i>`;
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });
}

/* ---------------- Modals ---------------- */
let lastFocus = null;

export function openModal(modal) {
  lastFocus = document.activeElement;
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  setTimeout(() => modal.querySelector("input, select, textarea, button:not(.modal-close)")?.focus(), 80);
}

export function closeModal(modal) {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  lastFocus?.focus?.();
}

/** Close on backdrop click / Escape / [data-close] buttons. */
export function bindModal(modal) {
  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.closest("[data-close]")) closeModal(modal);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal(modal);
  });
}

/** Promise-based confirm dialog built on the modal styles. */
export function confirmDialog({ title = "Are you sure?", message = "", confirmText = "Confirm", danger = false } = {}) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="modal-card" style="width:min(420px,100%)">
        <h2>${esc(title)}</h2>
        <p class="muted">${esc(message)}</p>
        <div class="row" style="justify-content:flex-end;margin-top:24px">
          <button class="btn btn--ghost" data-answer="no">Cancel</button>
          <button class="btn ${danger ? "btn--danger" : "btn--primary"}" data-answer="yes">${esc(confirmText)}</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    requestAnimationFrame(() => openModal(modal));
    const done = (answer) => {
      closeModal(modal);
      setTimeout(() => modal.remove(), 350);
      resolve(answer);
    };
    modal.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-answer]");
      if (btn) done(btn.dataset.answer === "yes");
      else if (e.target === modal) done(false);
    });
  });
}

/* ---------------- Processing overlay ---------------- */
export function processingOverlay() {
  let el = $(".processing-overlay");
  if (!el) {
    el = document.createElement("div");
    el.className = "processing-overlay";
    el.innerHTML = `<div class="processing-card glass"><span class="spinner spinner--lg"></span><h3 data-title>Processing…</h3><p class="muted" data-text></p></div>`;
    document.body.appendChild(el);
  }
  return {
    show(title, text = "") { el.querySelector("[data-title]").textContent = title; el.querySelector("[data-text]").textContent = text; el.classList.add("is-open"); },
    update(title, text = "") { this.show(title, text); },
    hide() { el.classList.remove("is-open"); },
  };
}

/* ---------------- Cart badge + fly-to-cart ---------------- */
export function updateBadges(count) {
  $$("[data-cart-count]").forEach((b) => {
    const prev = Number(b.dataset.count || 0);
    b.textContent = count > 99 ? "99+" : String(count);
    b.dataset.count = String(count);
    if (count > prev) bumpBadge(b);
  });
}

export function bumpBadge(badge) {
  badge.classList.remove("bump");
  void badge.offsetWidth;
  badge.classList.add("bump");
}

/**
 * Animate a thumbnail from `sourceEl` to the header cart icon along a curved
 * path, then burst a few particles on arrival.
 */
export function flyToCart(sourceEl, imageUrl) {
  const target = $$("[data-cart-target]").find((el) => el.offsetParent !== null);
  if (!sourceEl || !target || prefersReducedMotion()) return Promise.resolve();

  const from = sourceEl.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = 64;
  const startX = from.left + from.width / 2 - size / 2;
  const startY = from.top + from.height / 2 - size / 2;
  const endX = to.left + to.width / 2 - size / 2;
  const endY = to.top + to.height / 2 - size / 2;

  const fly = document.createElement(imageUrl ? "img" : "div");
  fly.className = "fly-item";
  if (imageUrl) { fly.src = imageUrl; fly.alt = ""; } else fly.style.background = "var(--wine)";
  Object.assign(fly.style, { width: `${size}px`, height: `${size}px`, left: `${startX}px`, top: `${startY}px` });
  document.body.appendChild(fly);

  const dx = endX - startX;
  const dy = endY - startY;
  const anim = fly.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 120}px) scale(.8)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.18)`, opacity: 0.6 },
    ],
    { duration: 780, easing: "cubic-bezier(.5,0,.3,1)" },
  );

  return anim.finished.then(() => {
    fly.remove();
    burst(to.left + to.width / 2, to.top + to.height / 2);
    target.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.18) rotate(-8deg)" }, { transform: "scale(1)" }],
      { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" },
    );
  });
}

function burst(x, y, count = 10) {
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "fly-particle";
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    if (i % 3 === 0) p.style.background = "var(--gold)";
    document.body.appendChild(p);
    const angle = (Math.PI * 2 * i) / count;
    const dist = 26 + Math.random() * 22;
    p.animate(
      [
        { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) scale(0)`, opacity: 0 },
      ],
      { duration: 550, easing: "cubic-bezier(.2,.8,.3,1)" },
    ).finished.then(() => p.remove());
  }
}

/* ---------------- Page chrome ---------------- */
export function hideLoader() {
  const loader = $("#page-loader");
  if (loader) setTimeout(() => loader.classList.add("is-hidden"), 250);
}

export function initReveal(root = document) {
  const items = $$(".reveal:not(.is-in)", root);
  if (!("IntersectionObserver" in window)) { items.forEach((i) => i.classList.add("is-in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  items.forEach((i) => io.observe(i));
}

/** Skeleton placeholders while data loads. */
export const skeletonCards = (n = 6) =>
  Array.from({ length: n }, () => `<div class="skeleton-card"><div class="skeleton"></div><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line short"></div></div>`).join("");
