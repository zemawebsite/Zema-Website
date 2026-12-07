/** Admin product management (CRUD, stock, visibility, image upload). */
import { initAdmin, describeError } from "./shell.js";
import {
  watchProducts, saveProduct, deleteProduct, updateProductFields, uploadProductImage, importSeedProducts,
} from "../core/products.js";
import { productImage, categoryLabel } from "../core/components.js";
import {
  toast, setButtonState, validateForm, showFormMessage, openModal, closeModal, bindModal, confirmDialog,
} from "../core/ui.js";
import { $, html, money, debounce, safeUrl, param, validators } from "../core/utils.js";
import { siteConfig } from "../config.js";

const session = await initAdmin("products");
if (session) init();

function init() {
  const rows = $("#productRows");
  const modal = $("#productModal");
  const form = $("#productForm");
  const filters = { q: "", category: "all", visibility: "all" };
  let products = [];
  let firstLoad = true;

  /* ---------- Filters ---------- */
  const catOptions = siteConfig.categories.map((c) => html`<option value="${c.id}">${c.label}</option>`).join("");
  $("#categoryFilter").insertAdjacentHTML("beforeend", catOptions);
  $("#pCategory").innerHTML = catOptions;
  $("#productSearch").addEventListener("input", debounce((e) => { filters.q = e.target.value.toLowerCase(); render(); }, 150));
  $("#categoryFilter").addEventListener("change", (e) => { filters.category = e.target.value; render(); });
  $("#visibilityFilter").addEventListener("change", (e) => { filters.visibility = e.target.value; render(); });

  /* ---------- Live data ---------- */
  watchProducts((list) => {
    products = list;
    render();
    if (firstLoad) {
      firstLoad = false;
      if (param("new")) openEditor();
      if (param("edit")) openEditor(param("edit"));
    }
  }, (err) => toast(describeError(err), "error", 6000));

  function render() {
    $("#pTotal").textContent = products.length;
    $("#pActive").textContent = products.filter((p) => p.active).length;
    $("#pLow").textContent = products.filter((p) => p.stock > 0 && p.stock < 10).length;
    $("#pOut").textContent = products.filter((p) => p.stock === 0).length;
    $("#importSeedBtn").hidden = products.length > 0;

    const list = products.filter((p) =>
      (filters.category === "all" || p.category === filters.category) &&
      (filters.visibility === "all" || (filters.visibility === "active" && p.active) || (filters.visibility === "hidden" && !p.active) || (filters.visibility === "low" && p.stock < 10)) &&
      (!filters.q || `${p.name} ${p.description}`.toLowerCase().includes(filters.q)));

    rows.innerHTML = list.length
      ? list.map((p, i) => html`
        <tr style="--i:${i % 20}" data-id="${p.id}">
          <td><div class="table-product"><img src="${productImage(p)}" alt="" loading="lazy"><div><strong>${p.name}</strong>${p.featured ? html` <i class="fa-solid fa-star" style="color:var(--gold)" title="Featured"></i>` : ""}<br><small class="muted">${p.description.slice(0, 60)}${p.description.length > 60 ? "…" : ""}</small></div></div></td>
          <td>${categoryLabel(p.category)}</td>
          <td><b>${money(p.price)}</b></td>
          <td>
            <div class="qty qty--sm" role="group" aria-label="Stock for ${p.name}">
              <button type="button" data-stock="-1" aria-label="Decrease stock">−</button><output>${p.stock}</output><button type="button" data-stock="1" aria-label="Increase stock">+</button>
            </div>
          </td>
          <td><label class="toggle" title="Show on menu"><input type="checkbox" data-active ${p.active ? "checked" : ""} aria-label="Live on menu"><span></span></label></td>
          <td><div class="table-actions">
            <button class="icon-btn" data-edit aria-label="Edit ${p.name}"><i class="fa-solid fa-pen"></i></button>
            <button class="icon-btn" data-delete aria-label="Delete ${p.name}"><i class="fa-solid fa-trash"></i></button>
          </div></td>
        </tr>`).join("")
      : `<tr><td colspan="6"><div class="empty-state"><i class="fa-solid fa-bowl-food"></i><h3>No products</h3><p>${products.length ? "No products match your filters." : "Add your first product or import the starter menu."}</p></div></td></tr>`;
  }

  /* ---------- Row actions (delegated) ---------- */
  rows.addEventListener("click", async (e) => {
    const row = e.target.closest("tr[data-id]");
    if (!row) return;
    const product = products.find((p) => p.id === row.dataset.id);
    if (!product) return;

    if (e.target.closest("[data-edit]")) openEditor(product.id);

    const stepBtn = e.target.closest("[data-stock]");
    if (stepBtn) {
      const next = Math.max(0, product.stock + Number(stepBtn.dataset.stock));
      row.querySelector("output").textContent = String(next);
      try { await updateProductFields(product.id, { stock: next }); } catch (err) { toast(describeError(err), "error"); }
    }

    if (e.target.closest("[data-delete]")) {
      const ok = await confirmDialog({ title: `Delete “${product.name}”?`, message: "This permanently removes it from the menu. Past orders are not affected.", confirmText: "Delete", danger: true });
      if (!ok) return;
      try { await deleteProduct(product.id); toast("Product deleted", "success"); } catch (err) { toast(describeError(err), "error"); }
    }
  });

  rows.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-active]");
    if (!input) return;
    const id = input.closest("tr").dataset.id;
    try {
      await updateProductFields(id, { active: input.checked });
      toast(input.checked ? "Now live on the menu" : "Hidden from the menu", "success");
    } catch (err) { input.checked = !input.checked; toast(describeError(err), "error"); }
  });

  /* ---------- Editor ---------- */
  bindModal(modal);
  $("#addProductBtn").addEventListener("click", () => openEditor());

  function openEditor(id = null) {
    const p = id ? products.find((x) => x.id === id) : null;
    if (id && !p) return;
    form.reset();
    showFormMessage($("#productMsg"), "");
    form.querySelectorAll(".field").forEach((f) => f.classList.remove("has-error"));
    $("#modalTitle").textContent = p ? "Edit product" : "Add product";
    $("#pId").value = p?.id || "";
    $("#pName").value = p?.name || "";
    $("#pDesc").value = p?.description || "";
    $("#pPrice").value = p?.price ?? "";
    $("#pStock").value = p?.stock ?? 20;
    $("#pCategory").value = p?.category || siteConfig.categories[0].id;
    $("#pImage").value = p?.image || "";
    $("#pActive").checked = p ? p.active : true;
    $("#pFeatured").checked = p?.featured || false;
    updatePreview();
    openModal(modal);
  }

  const updatePreview = () => { $("#pPreview").src = productImage({ image: $("#pImage").value }); };
  $("#pImage").addEventListener("input", debounce(updatePreview, 300));

  /* Image upload (click or drag & drop) */
  const drop = $("#imageDrop");
  const progress = $("#uploadProgress");
  async function handleFile(file) {
    if (!file) return;
    progress.hidden = false;
    $("#pPreview").src = URL.createObjectURL(file);
    try {
      const url = await uploadProductImage(file, (pct) => { progress.firstElementChild.style.width = `${pct}%`; });
      $("#pImage").value = url;
      toast("Image uploaded", "success");
    } catch (err) {
      toast(err.code === "storage/unauthorized" ? "Upload denied — check storage.rules and your admin role." : err.message, "error", 5000);
      updatePreview();
    } finally {
      setTimeout(() => { progress.hidden = true; progress.firstElementChild.style.width = "0"; }, 600);
    }
  }
  $("#pFile").addEventListener("change", (e) => handleFile(e.target.files[0]));
  ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("is-drag"); }));
  ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("is-drag"); }));
  drop.addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = validateForm(form, {
      pName: [validators.required],
      pPrice: [validators.required, (v) => (Number(v) > 0 ? "" : "Price must be greater than 0.")],
      pStock: [(v) => (v !== "" && Number(v) >= 0 ? "" : "Stock can't be negative.")],
      pImage: [(v) => (!v || safeUrl(v) ? "" : "Enter a valid https:// image URL.")],
    });
    if (!ok) return;
    const btn = $("#saveProductBtn");
    setButtonState(btn, "loading");
    try {
      await saveProduct({
        name: $("#pName").value,
        description: $("#pDesc").value,
        price: $("#pPrice").value,
        stock: $("#pStock").value,
        category: $("#pCategory").value,
        image: safeUrl($("#pImage").value),
        active: $("#pActive").checked,
        featured: $("#pFeatured").checked,
      }, $("#pId").value || null);
      setButtonState(btn, "success");
      setTimeout(() => { closeModal(modal); setButtonState(btn, "idle"); }, 700);
      toast("Product saved", "success");
    } catch (err) {
      setButtonState(btn, "idle");
      showFormMessage($("#productMsg"), describeError(err));
    }
  });

  /* ---------- Starter menu ---------- */
  $("#importSeedBtn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    setButtonState(btn, "loading");
    try { await importSeedProducts(); toast("Starter menu imported", "success"); } catch (err) { toast(describeError(err), "error"); setButtonState(btn, "idle"); }
  });
}
