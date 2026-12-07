/** Cart page: line items, quantity steppers, animated removal, live totals. */
import { initLayout } from "../core/layout.js";
import { cart } from "../core/cart.js";
import { listProducts } from "../core/products.js";
import { productImage } from "../core/components.js";
import { toast } from "../core/ui.js";
import { $, html, money } from "../core/utils.js";

initLayout();

const list = $("#cartList");
const summary = $("#cartSummary");
const subtitle = $("#cartSubtitle");

function itemRow(item, i) {
  const atMax = item.stock != null && item.qty >= item.stock;
  return html`
    <article class="cart-item" style="--i:${i}" data-id="${item.id}">
      <a href="product.html?id=${encodeURIComponent(item.id)}"><img src="${productImage(item)}" alt="${item.name}" loading="lazy"></a>
      <div>
        <h3>${item.name}</h3>
        <small class="muted">${money(item.price)} each</small>
        ${atMax ? html`<div class="warn">Max available quantity</div>` : ""}
        <div class="qty qty--sm" style="margin-top:10px" role="group" aria-label="Quantity for ${item.name}">
          <button type="button" data-dec aria-label="Decrease">−</button>
          <output>${item.qty}</output>
          <button type="button" data-inc aria-label="Increase" ${atMax ? "disabled" : ""}>+</button>
        </div>
      </div>
      <span class="line-total">${money(item.price * item.qty)}</span>
      <button class="remove" data-remove aria-label="Remove ${item.name}"><i class="fa-solid fa-trash-can"></i></button>
    </article>`;
}

let firstRender = true;
function render({ items, count, subtotal }) {
  subtitle.textContent = count ? `${count} item${count === 1 ? "" : "s"} in your basket` : "";
  summary.hidden = !items.length;
  $("#sumSubtotal").textContent = money(subtotal);
  $("#sumTotal").textContent = money(subtotal);

  if (!items.length) {
    list.innerHTML = `<div class="empty-state panel"><i class="fa-solid fa-basket-shopping"></i><h3>Your basket is empty</h3><p>Add something delicious from the menu.</p><a class="btn btn--primary" href="shop.html">Browse the menu <i class="fa-solid fa-arrow-right"></i></a></div>`;
    return;
  }

  // Patch in place after first render so quantity changes don't replay entry animations.
  if (!firstRender && list.querySelectorAll(".cart-item").length === items.length) {
    items.forEach((item) => {
      const row = list.querySelector(`[data-id="${CSS.escape(item.id)}"]`);
      if (!row) return;
      row.querySelector("output").textContent = String(item.qty);
      row.querySelector(".line-total").textContent = money(item.price * item.qty);
      const atMax = item.stock != null && item.qty >= item.stock;
      row.querySelector("[data-inc]").disabled = atMax;
    });
    return;
  }
  list.innerHTML = items.map(itemRow).join("");
  firstRender = false;
}

list.addEventListener("click", (e) => {
  const row = e.target.closest(".cart-item");
  if (!row) return;
  const id = row.dataset.id;
  const item = cart.get().items.find((i) => i.id === id);
  if (!item) return;

  if (e.target.closest("[data-inc]")) cart.setQty(id, item.qty + 1);
  else if (e.target.closest("[data-dec]")) {
    if (item.qty > 1) cart.setQty(id, item.qty - 1);
    else removeRow(row, id);
  } else if (e.target.closest("[data-remove]")) removeRow(row, id);
});

function removeRow(row, id) {
  row.classList.add("is-removing");
  row.addEventListener("transitionend", () => { firstRender = true; cart.remove(id); }, { once: true });
  setTimeout(() => { if (cart.get().items.some((i) => i.id === id)) { firstRender = true; cart.remove(id); } }, 500);
}

cart.subscribe(render);

// Refresh prices/stock from the live catalogue so totals are accurate.
try {
  const { removed, changed } = cart.reconcile(await listProducts());
  firstRender = true;
  render(cart.get());
  if (removed.length) toast(`Removed unavailable: ${removed.join(", ")}`, "error", 4000);
  if (changed.length) toast(`Prices updated for: ${changed.join(", ")}`, "info", 4000);
} catch (err) {
  console.warn("Catalogue refresh failed", err);
}
