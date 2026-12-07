/**
 * Admin shell: RBAC guard + sidebar chrome shared by every admin page.
 *
 * SECURITY NOTE: this client-side guard is for UX only (hides the UI from
 * non-admins). The real protection is firestore.rules / storage.rules, which
 * reject any admin write from a user whose users/{uid}.role !== "admin".
 */
import { requireAdmin, signOut } from "../core/auth.js";
import { bindThemeToggles } from "../core/layout.js";
import { hideLoader, initReveal } from "../core/ui.js";
import { $, html } from "../core/utils.js";
import { siteConfig, isFirebaseConfigured } from "../config.js";

const NAV = [
  { id: "overview", href: "index.html", icon: "fa-gauge-high", label: "Overview" },
  { id: "orders", href: "orders.html", icon: "fa-receipt", label: "Orders" },
  { id: "products", href: "products.html", icon: "fa-bowl-food", label: "Products" },
];

/**
 * Guard the page and render the sidebar.
 * @returns {Promise<{user, profile}|null>}
 */
export async function initAdmin(active) {
  const shell = $(".admin-shell");

  if (!isFirebaseConfigured) {
    hideLoader();
    document.body.innerHTML = `<main class="container success-wrap"><div class="success-card glass"><h1>Admin needs Firebase</h1><p class="muted" style="margin:12px 0 22px">Add your Firebase keys in <code>js/config.js</code>, then create an admin user (see README).</p><a class="btn btn--primary" href="../index.html">Back to store</a></div></main>`;
    return null;
  }

  const session = await requireAdmin({ loginPath: "login.html", fallback: "../index.html" });
  if (!session) return null;

  const { profile, user } = session;
  const name = profile?.name || user.email;
  const sidebar = $("[data-admin-sidebar]");
  sidebar.classList.add("admin-sidebar");
  sidebar.id = "adminSidebar";
  sidebar.innerHTML = html`
    <div class="sidebar-head">
      <div class="sidebar-top-row">
        <a class="brand" href="index.html" title="${siteConfig.storeName}">
          <span class="brand-mark">W</span>
          <span class="brand-text">${siteConfig.storeName}<small>STUDIO</small></span>
        </a>
        <button class="sidebar-collapse-btn" id="sidebarCollapseBtn" type="button" title="Collapse sidebar" aria-label="Toggle sidebar collapse" aria-expanded="true">
          <i class="fa-solid fa-chevron-left" id="collapseIcon"></i>
        </button>
      </div>
      <div class="sidebar-search" role="search" title="Quick search (Press ⌘K or Ctrl+K)">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="text" id="sidebarQuickSearch" placeholder="Quick search..." autocomplete="off" aria-label="Quick search dashboard">
      </div>
    </div>

    <nav aria-label="Admin Navigation">
      <div class="sidebar-group">
        <span class="sidebar-group-title">General</span>
        <a href="index.html" class="${active === "overview" ? "is-active" : ""}" data-nav-id="overview" title="Overview" data-title="Overview">
          <i class="fa-solid fa-gauge-high"></i>
          <span>Overview</span>
        </a>
      </div>

      <div class="sidebar-group">
        <span class="sidebar-group-title">Management</span>
        <a href="orders.html" class="${active === "orders" ? "is-active" : ""}" data-nav-id="orders" title="Orders" data-title="Orders">
          <i class="fa-solid fa-receipt"></i>
          <span>Orders</span>
        </a>
        <a href="products.html" class="${active === "products" ? "is-active" : ""}" data-nav-id="products" title="Products" data-title="Products">
          <i class="fa-solid fa-bowl-food"></i>
          <span>Products</span>
        </a>
      </div>

      <div class="sidebar-group">
        <span class="sidebar-group-title">Other</span>
        <a href="../index.html" target="_blank" rel="noopener" title="View Store" data-title="View Store">
          <i class="fa-solid fa-arrow-up-right-from-square"></i>
          <span>View Store</span>
        </a>
        <a href="javascript:void(0)" id="adminGuideBtn" title="Control Guide" data-title="Control Guide">
          <i class="fa-solid fa-book-open"></i>
          <span>Control Guide</span>
        </a>
      </div>
    </nav>

    <div class="sidebar-foot">
      <div class="sidebar-quick-bar">
        <button class="sidebar-pill-btn theme-toggle" data-theme-toggle title="Toggle Dark/Light Mode" data-title="Toggle Theme">
          <i class="fa-solid fa-moon"></i><i class="fa-solid fa-sun"></i> <span>Theme</span>
        </button>
        <a href="products.html?new=1" class="sidebar-pill-btn" title="Add New Product" data-title="New Dish">
          <i class="fa-solid fa-plus"></i> <span>New Dish</span>
        </a>
      </div>

      <div class="admin-profile-card">
        <div class="profile-avatar" title="${name}">${name.charAt(0).toUpperCase()}</div>
        <div class="profile-meta">
          <strong class="profile-name">${name}</strong>
          <span class="profile-role"><i class="fa-solid fa-shield-halved"></i> Administrator</span>
        </div>
        <button class="profile-logout-btn" id="adminLogout" title="Sign out" aria-label="Sign out">
          <i class="fa-solid fa-arrow-right-from-bracket"></i>
        </button>
      </div>
    </div>`;

  // Collapsible sidebar mechanism
  const collapseBtn = $("#sidebarCollapseBtn");
  const collapseIcon = $("#collapseIcon");
  const searchInput = $("#sidebarQuickSearch");
  const searchWrap = sidebar.querySelector(".sidebar-search");
  const isCollapsedInitial = localStorage.getItem("wk_admin_collapsed") === "1";

  const setCollapsed = (collapsed) => {
    shell.classList.toggle("is-collapsed", collapsed);
    sidebar.classList.toggle("is-collapsed", collapsed);
    if (collapseIcon) {
      collapseIcon.className = collapsed ? "fa-solid fa-chevron-right" : "fa-solid fa-chevron-left";
    }
    if (collapseBtn) {
      collapseBtn.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
      collapseBtn.setAttribute("aria-expanded", String(!collapsed));
    }
    localStorage.setItem("wk_admin_collapsed", collapsed ? "1" : "0");
  };

  if (isCollapsedInitial) {
    setCollapsed(true);
  }

  collapseBtn?.addEventListener("click", () => {
    const isNow = !sidebar.classList.contains("is-collapsed");
    setCollapsed(isNow);
  });

  // Clicking search icon while collapsed expands sidebar and focuses input
  searchWrap?.addEventListener("click", () => {
    if (sidebar.classList.contains("is-collapsed")) {
      setCollapsed(false);
      setTimeout(() => {
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }, 180);
    }
  });

  // Global search shortcut: ⌘K or Ctrl+K
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    }
  });

  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const val = searchInput.value.trim().toLowerCase();
        if (!val) return;
        if (val.includes("order") || val.startsWith("fd-")) {
          location.href = "orders.html";
        } else if (val.includes("product") || val.includes("dish") || val.includes("menu")) {
          location.href = "products.html";
        } else {
          const pageSearch = $("#orderSearch") || $("#productSearch");
          if (pageSearch) {
            pageSearch.value = searchInput.value;
            pageSearch.dispatchEvent(new Event("input", { bubbles: true }));
            pageSearch.focus();
          } else {
            location.href = `orders.html?q=${encodeURIComponent(val)}`;
          }
        }
      }
    });
  }

  $("#adminGuideBtn")?.addEventListener("click", () => {
    import("../core/ui.js").then(({ toast }) => {
      toast("Wealthy Kitchen Control Room is active & syncing in real time.", "info", 4000);
    });
  });

  // Mobile sidebar toggle
  const scrim = document.createElement("div");
  scrim.className = "scrim";
  document.body.appendChild(scrim);
  const setOpen = (open) => { sidebar.classList.toggle("is-open", open); scrim.classList.toggle("is-open", open); };
  $("#adminMenuBtn")?.addEventListener("click", () => setOpen(true));
  scrim.addEventListener("click", () => setOpen(false));

  $("#adminLogout").addEventListener("click", async () => { await signOut(); location.replace("login.html"); });

  bindThemeToggles();
  sidebar.querySelectorAll("[data-theme-toggle]").forEach((b) => {
    b.addEventListener("click", () => {
      setTimeout(() => {
        if (document.documentElement.dataset.theme) {
          localStorage.setItem("foodies_admin_theme", document.documentElement.dataset.theme);
        }
      }, 50);
    });
  });
  shell.classList.remove("is-guarded");
  initReveal();
  hideLoader();
  return session;
}

/** Update the sidebar navigation count badge. */
export function updateSidebarBadge(navId, count) {
  const link = document.querySelector(`[data-nav-id="${navId}"]`);
  if (!link) return;
  let badge = link.querySelector(".admin-badge-count");
  if (count > 0) {
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "admin-badge-count pulse";
      link.appendChild(badge);
    }
    badge.textContent = String(count);
  } else if (badge) {
    badge.remove();
  }
}

/** Pure synthesized Web Audio API kitchen chime for new orders. */
export function playOrderChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(880, now);
    gain1.gain.setValueAtTime(0.25, now);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 1.2);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(1760, now + 0.08);
    gain2.gain.setValueAtTime(0.12, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 1.4);
  } catch {
    /* AudioContext muted or blocked until gesture */
  }
}

/** Firestore permission errors usually mean the role isn't set correctly. */
export function describeError(err) {
  if (err?.code === "permission-denied") return "Permission denied — make sure your user document has role: \"admin\" and the security rules are deployed.";
  return err?.message || "Something went wrong.";
}
