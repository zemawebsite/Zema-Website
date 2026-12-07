/** Home page: featured products. */
import { initLayout } from "../core/layout.js";
import { listProducts } from "../core/products.js";
import { productCard, bindAddToCart } from "../core/components.js";
import { skeletonCards, toast } from "../core/ui.js";
import { $ } from "../core/utils.js";

initLayout({ active: "home" });

const grid = $("#featuredGrid");
let byId = new Map();
grid.innerHTML = skeletonCards(3);
bindAddToCart(grid, () => byId);

try {
  const products = await listProducts();
  byId = new Map(products.map((p) => [p.id, p]));
  const featured = [...products.filter((p) => p.featured), ...products.filter((p) => !p.featured)].slice(0, 3);
  grid.innerHTML = featured.length
    ? featured.map(productCard).join("")
    : `<div class="empty-state"><i class="fa-solid fa-bowl-food"></i><h3>Menu coming soon</h3><p>Our chefs are plating up. Check back shortly.</p></div>`;
} catch (err) {
  console.error(err);
  grid.innerHTML = "";
  toast("Couldn't load the menu. Please refresh.", "error");
}
