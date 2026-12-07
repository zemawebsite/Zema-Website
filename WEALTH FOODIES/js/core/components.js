/**
 * Reusable storefront components.
 */
import { html, money, safeUrl } from "./utils.js";
import { flyToCart, toast } from "./ui.js";
import { cart } from "./cart.js";
import { siteConfig } from "../config.js";

const FALLBACK_IMG = "data:image/svg+xml;utf8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320"><rect width="400" height="320" fill="#f0e5e8"/><text x="200" y="175" font-size="64" text-anchor="middle" fill="#a91e49" font-family="Georgia">F</text></svg>`,
);
export const productImage = (p) => safeUrl(p.image, FALLBACK_IMG);

export const categoryLabel = (id) => siteConfig.categories.find((c) => c.id === id)?.label || id;

/** Product card markup. All dynamic values are escaped by `html`. */
export function productCard(p, index = 0) {
  const soldOut = p.stock <= 0;
  return html`
    <article class="product-card" style="--i:${index % 12}">
      <a class="product-media" href="product.html?id=${encodeURIComponent(p.id)}" aria-label="View ${p.name}">
        <img src="${productImage(p)}" alt="${p.name}" loading="lazy" decoding="async">
        <span class="product-badge">${categoryLabel(p.category)}</span>
        ${soldOut ? html`<span class="product-badge product-badge--sold">Sold out</span>` : ""}
      </a>
      <div class="product-body">
        <h3><a href="product.html?id=${encodeURIComponent(p.id)}">${p.name}</a></h3>
        <p>${p.description || "Freshly prepared for your good mood."}</p>
        <div class="product-foot">
          <span class="price">${money(p.price)}</span>
          <button class="add-btn" data-add="${p.id}" aria-label="Add ${p.name} to cart" ${soldOut ? "disabled" : ""}>
            <i class="fa-solid fa-plus"></i>
          </button>
        </div>
      </div>
    </article>`;
}

/**
 * Delegated add-to-cart handler for a grid of product cards.
 * @param {HTMLElement} container
 * @param {() => Map<string, object>} getProducts  returns id → product map
 */
export function bindAddToCart(container, getProducts) {
  container.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add]");
    if (!btn || btn.disabled) return;
    const product = getProducts().get(btn.dataset.add);
    if (!product) return;
    addWithFeedback(product, 1, btn, btn.closest(".product-card")?.querySelector("img"));
  });
}

/** Add to cart with fly animation + button pop + toast. */
export function addWithFeedback(product, qty, button, imgEl) {
  const before = cart.get().items.find((i) => i.id === product.id)?.qty || 0;
  const after = cart.add(product, qty);
  if (after === before) {
    toast(`Maximum available quantity for ${product.name} reached`, "error");
    return;
  }
  flyToCart(imgEl || button, productImage(product));
  if (button) {
    button.classList.add("is-added");
    const icon = button.querySelector("i");
    const prev = icon?.className;
    if (icon) icon.className = "fa-solid fa-check";
    setTimeout(() => { button.classList.remove("is-added"); if (icon) icon.className = prev; }, 1100);
  }
  toast(`${product.name} added to your basket`, "success");
}
