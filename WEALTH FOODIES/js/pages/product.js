/** Product detail page (?id=…). */
import { initLayout } from "../core/layout.js";
import { getProduct, listProducts } from "../core/products.js";
import { productCard, bindAddToCart, addWithFeedback, productImage, categoryLabel } from "../core/components.js";
import { $, html, money, param } from "../core/utils.js";
import { siteConfig } from "../config.js";

initLayout({ active: "shop" });

const root = $("#productRoot");
const related = $("#relatedGrid");
const id = param("id");

function notFound() {
  root.innerHTML = `<div class="empty-state"><i class="fa-solid fa-bowl-food"></i><h3>Dish not found</h3><p>It may have been removed from the menu.</p><a class="btn btn--primary" href="shop.html">Back to menu</a></div>`;
  related.closest("section").hidden = true;
}

try {
  const product = await getProduct(id);
  if (!product || !product.active) notFound();
  else {
    document.title = `${product.name} — ${money(product.price)} | ${siteConfig.storeName}`;
    document.querySelector('meta[name="description"]').setAttribute("content", product.description.slice(0, 155));
    const max = Math.min(product.stock, siteConfig.maxQtyPerItem);
    const soldOut = product.stock <= 0;

    root.innerHTML = html`
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="shop.html">Menu</a><span>/</span><a href="shop.html?category=${product.category}">${categoryLabel(product.category)}</a><span>/</span><span>${product.name}</span></nav>
      <div class="product-detail">
        <div class="product-gallery"><img src="${productImage(product)}" alt="${product.name}" id="productImg"></div>
        <div class="product-info">
          <span class="eyebrow">${categoryLabel(product.category)}</span>
          <h1>${product.name}</h1>
          <div class="price">${money(product.price)}</div>
          <p class="desc">${product.description}</p>
          <div class="product-meta">
            <span class="meta-pill"><i class="fa-solid fa-fire-burner"></i>Cooked to order</span>
            <span class="meta-pill"><i class="fa-solid fa-clock"></i>Ready in ~25 min</span>
            <span class="meta-pill"><i class="fa-solid fa-box"></i>${soldOut ? "Sold out" : product.stock < 10 ? `Only ${product.stock} left` : "In stock"}</span>
          </div>
          <div class="buy-row">
            <div class="qty" role="group" aria-label="Quantity">
              <button type="button" data-step="-1" aria-label="Decrease quantity">−</button>
              <output id="qtyOut" aria-live="polite">1</output>
              <button type="button" data-step="1" aria-label="Increase quantity">+</button>
            </div>
            <button class="btn btn--primary btn--lg" id="addToCartBtn" ${soldOut ? "disabled" : ""}>
              <i class="fa-solid fa-basket-shopping"></i> ${soldOut ? "Sold out" : "Add to basket"}
            </button>
          </div>
          <p class="secure-note" style="justify-content:flex-start"><i class="fa-solid fa-shield-halved"></i>Secure checkout · Free cancellation before preparation</p>
        </div>
      </div>`;

    let qty = 1;
    const out = $("#qtyOut");
    root.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
      qty = Math.max(1, Math.min(max || 1, qty + Number(b.dataset.step)));
      out.textContent = String(qty);
      out.animate([{ transform: "scale(1.3)" }, { transform: "scale(1)" }], { duration: 250, easing: "ease-out" });
    }));
    $("#addToCartBtn").addEventListener("click", (e) => addWithFeedback(product, qty, e.currentTarget, $("#productImg")));

    // Related items
    const all = await listProducts();
    const byId = new Map(all.map((p) => [p.id, p]));
    const picks = all.filter((p) => p.id !== product.id).sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category)).slice(0, 4);
    related.innerHTML = picks.map(productCard).join("");
    bindAddToCart(related, () => byId);
  }
} catch (err) {
  console.error(err);
  notFound();
}
