/**
 * Shared page chrome for storefront pages: header, mobile menu, footer,
 * theme toggle, live cart badge and auth-aware account links.
 *
 * Usage in a page module:
 *   import { initLayout } from "../core/layout.js";
 *   initLayout({ active: "shop" });
 */
import { $, $$, html } from "./utils.js";
import { hideLoader, initReveal, updateBadges, toast } from "./ui.js";
import { cart } from "./cart.js";
import { onAuth, signOut, isAdmin } from "./auth.js";
import { siteConfig, isFirebaseConfigured } from "../config.js";

const NAV = [
  { id: "home", href: "index.html", label: "Home" },
  { id: "shop", href: "shop.html", label: "Menu" },
  { id: "story", href: "index.html#story", label: "Our Story" },
  { id: "contact", href: "index.html#contact", label: "Contact" },
];

/* ---------------- Theme ---------------- */
export function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  // Smooth cross-fade where supported (View Transitions API)
  const apply = () => { document.documentElement.dataset.theme = next; localStorage.setItem("foodies_theme", next); };
  document.startViewTransition ? document.startViewTransition(apply) : apply();
}

export function bindThemeToggles(root = document) {
  $$("[data-theme-toggle]", root).forEach((b) => b.addEventListener("click", toggleTheme));
}

/* ---------------- Header / footer markup ---------------- */
function headerMarkup(active) {
  return html`
    <div class="container">
      <a class="brand" href="index.html" aria-label="${siteConfig.storeName} home"><span class="brand-mark">W</span>${siteConfig.storeName}</a>
      <nav class="nav-links" aria-label="Primary">
        ${NAV.map((n) => html`<a href="${n.href}" class="${n.id === active ? "is-active" : ""}">${n.label}</a>`)}
      </nav>
      <div class="header-actions">
        <button class="icon-btn theme-toggle" data-theme-toggle aria-label="Toggle dark mode" id="themeToggle">
          <i class="fa-solid fa-moon"></i><i class="fa-solid fa-sun"></i>
        </button>
        <a class="icon-btn hide-mobile" href="login.html" data-account-link aria-label="Account" id="accountLink"><i class="fa-regular fa-user"></i></a>
        <a class="icon-btn" href="cart.html" data-cart-target aria-label="Cart" id="cartLink">
          <i class="fa-solid fa-basket-shopping"></i><b class="cart-badge" data-cart-count data-count="0">0</b>
        </a>
        <button class="icon-btn menu-toggle" id="menuOpen" aria-label="Open menu" aria-controls="mobileMenu" aria-expanded="false"><i class="fa-solid fa-bars"></i></button>
      </div>
    </div>`;
}

function mobileMenuMarkup(active) {
  return html`
    <button class="icon-btn" id="menuClose" aria-label="Close menu"><i class="fa-solid fa-xmark"></i></button>
    ${NAV.map((n) => html`<a href="${n.href}" class="${n.id === active ? "is-active" : ""}">${n.label}</a>`)}
    <a href="cart.html">Cart</a>
    <a href="login.html" data-account-link>Account</a>
    <a href="admin/index.html" data-admin-link hidden>Admin studio</a>
    <button class="btn btn--ghost" data-logout hidden style="margin-top:auto">Sign out</button>`;
}

function footerMarkup() {
  const year = new Date().getFullYear();
  return html`
    <div class="container">
      <div class="footer-grid">
        <div>
          <a class="brand" href="index.html"><span class="brand-mark">W</span>${siteConfig.storeName}</a>
          <p class="muted" style="margin-top:14px;max-width:320px">Good food choices are a good investment. Freshly prepared, happily delivered.</p>
        </div>
        <div><h4>Shop</h4><a href="shop.html">Full menu</a><a href="shop.html?category=main">Mains</a><a href="shop.html?category=drink">Drinks</a><a href="cart.html">Cart</a></div>
        <div><h4>Account</h4><a href="account.html">My orders</a><a href="login.html">Sign in</a><a href="signup.html">Create account</a></div>
        <div id="contact"><h4>Contact</h4><a href="mailto:${siteConfig.supportEmail}">${siteConfig.supportEmail}</a><span>Lagos, Nigeria</span><span>Daily · 9am – 10pm</span></div>
      </div>
      <div class="footer-bottom"><span>© ${year} ${siteConfig.storeName}. All rights reserved.</span><span><i class="fa-solid fa-lock"></i> Payments secured by Paystack</span></div>
    </div>`;
}

/* ---------------- Init ---------------- */
export function initLayout({ active = "" } = {}) {
  if (!isFirebaseConfigured) {
    const banner = document.createElement("div");
    banner.className = "demo-banner";
    banner.innerHTML = `Demo mode — add your Firebase keys in <code>js/config.js</code> to enable accounts, checkout and admin.`;
    document.body.prepend(banner);
  }

  const header = $("[data-site-header]");
  if (header) {
    header.classList.add("site-header");
    header.innerHTML = headerMarkup(active);

    const menu = document.createElement("aside");
    menu.className = "mobile-menu";
    menu.id = "mobileMenu";
    menu.setAttribute("aria-label", "Mobile menu");
    menu.innerHTML = mobileMenuMarkup(active);
    const scrim = document.createElement("div");
    scrim.className = "scrim";
    document.body.append(menu, scrim);

    const openBtn = $("#menuOpen");
    const setMenu = (open) => {
      menu.classList.toggle("is-open", open);
      scrim.classList.toggle("is-open", open);
      openBtn.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    };
    openBtn.addEventListener("click", () => setMenu(true));
    $("#menuClose").addEventListener("click", () => setMenu(false));
    scrim.addEventListener("click", () => setMenu(false));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

    const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  const footer = $("[data-site-footer]");
  if (footer) { footer.classList.add("site-footer"); footer.innerHTML = footerMarkup(); }

  bindThemeToggles();

  // Live cart badge
  let first = true;
  cart.subscribe(({ count }) => {
    if (first) { $$("[data-cart-count]").forEach((b) => { b.dataset.count = String(count); b.textContent = String(count); }); first = false; return; }
    updateBadges(count);
  });

  // Auth-aware links
  onAuth((state) => {
    const signedIn = Boolean(state.user);
    $$("[data-account-link]").forEach((a) => { a.href = signedIn ? "account.html" : "login.html"; });
    $$("[data-admin-link]").forEach((a) => { a.hidden = !isAdmin(state); });
    $$("[data-logout]").forEach((b) => { b.hidden = !signedIn; });
  });
  document.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-logout]")) return;
    await signOut();
    cart.resetLocal();
    toast("Signed out", "info");
    setTimeout(() => location.assign("index.html"), 400);
  });

  initReveal();
  hideLoader();
}
