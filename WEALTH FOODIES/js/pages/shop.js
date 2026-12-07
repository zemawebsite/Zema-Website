/**
 * Shop / catalogue page.
 * State lives in the URL (?q=&category=&sort=) so filtered views are shareable
 * and survive refresh / back navigation.
 */
import { initLayout } from "../core/layout.js";
import { listProducts } from "../core/products.js";
import { productCard, bindAddToCart } from "../core/components.js";
import { skeletonCards, toast } from "../core/ui.js";
import { $, html, debounce } from "../core/utils.js";
import { siteConfig } from "../config.js";

initLayout({ active: "shop" });

const grid = $("#productGrid");
const search = $("#searchInput");
const sortSelect = $("#sortSelect");
const chips = $("#categoryChips");
const resultCount = $("#resultCount");

const params = new URLSearchParams(location.search);
const state = {
  q: params.get("q") || "",
  category: params.get("category") || "all",
  sort: params.get("sort") || "featured",
};
let products = [];
let byId = new Map();

/* ---------- Filtering / sorting ---------- */
const SORTERS = {
  featured: (a, b) => Number(b.featured) - Number(a.featured),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
  newest: (a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0),
};

function visibleProducts() {
  const terms = state.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return products
    .filter((p) => state.category === "all" || p.category === state.category)
    .filter((p) => {
      if (!terms.length) return true;
      const hay = `${p.name} ${p.description} ${p.category}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    })
    .sort(SORTERS[state.sort] || SORTERS.featured);
}

function syncUrl() {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.category !== "all") p.set("category", state.category);
  if (state.sort !== "featured") p.set("sort", state.sort);
  history.replaceState(null, "", `${location.pathname}${p.toString() ? `?${p}` : ""}`);
}

function render() {
  const list = visibleProducts();
  resultCount.textContent = `${list.length} ${list.length === 1 ? "dish" : "dishes"}${state.q ? ` for “${state.q}”` : ""}`;
  grid.innerHTML = list.length
    ? list.map(productCard).join("")
    : html`<div class="empty-state"><i class="fa-solid fa-magnifying-glass"></i><h3>No matches found</h3><p>Try a different search or category.</p><button class="btn btn--glass" id="clearFilters">Clear filters</button></div>`;
  $("#clearFilters")?.addEventListener("click", () => {
    Object.assign(state, { q: "", category: "all" });
    search.value = "";
    renderChips();
    render();
    syncUrl();
  });
}

function renderChips() {
  const all = [{ id: "all", label: "All" }, ...siteConfig.categories];
  chips.innerHTML = all
    .map((c) => html`<button class="chip ${state.category === c.id ? "is-active" : ""}" role="tab" aria-selected="${state.category === c.id}" data-category="${c.id}">${c.label}</button>`)
    .join("");
}

/* ---------- Events ---------- */
search.value = state.q;
sortSelect.value = state.sort;
renderChips();

search.addEventListener("input", debounce(() => { state.q = search.value; render(); syncUrl(); }, 180));
sortSelect.addEventListener("change", () => { state.sort = sortSelect.value; render(); syncUrl(); });
chips.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-category]");
  if (!chip) return;
  state.category = chip.dataset.category;
  renderChips();
  render();
  syncUrl();
});
bindAddToCart(grid, () => byId);

/* ---------- Load ---------- */
grid.innerHTML = skeletonCards(8);
try {
  products = await listProducts();
  byId = new Map(products.map((p) => [p.id, p]));
  render();
} catch (err) {
  console.error(err);
  resultCount.textContent = "";
  grid.innerHTML = `<div class="empty-state"><i class="fa-solid fa-plug-circle-exclamation"></i><h3>Menu unavailable</h3><p>We couldn't reach the kitchen. Please refresh.</p></div>`;
  toast("Couldn't load the menu", "error");
}
