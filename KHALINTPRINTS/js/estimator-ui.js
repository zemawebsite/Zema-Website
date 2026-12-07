/**
 * KHALINT MEDIA & PRINTS - ESTIMATOR INTERACTIVE UI BINDING (estimator-ui.js)
 */

document.addEventListener('DOMContentLoaded', () => {
    initEstimatorWidget();
});

function initEstimatorWidget() {
    const productSelect = document.getElementById('est-product-select');
    const qtyInput = document.getElementById('est-qty-input');
    const sizeContainer = document.getElementById('est-size-container');
    const paperContainer = document.getElementById('est-paper-container');
    const finishingContainer = document.getElementById('est-finishing-container');

    if (!productSelect || !qtyInput) return;

    function populateEstimatorProductDropdown() {
        const catalog = KhalintPricingEngine.getCatalog();
        const keys = Object.keys(catalog);
        productSelect.innerHTML = keys.map(k => `
            <option value="${k}">${catalog[k].name} (${catalog[k].category})</option>
        `).join('');
    }

    populateEstimatorProductDropdown();

    window.addEventListener('khalint_catalog_updated', () => {
        populateEstimatorProductDropdown();
        if (productSelect) {
            renderProductOptions(productSelect.value);
        }
    });

    let selectedProductId = productSelect.value || 'biz_cards';
    let selectedSize = 'standard';
    let selectedPaper = '300gsm_matte';
    let selectedFinishing = [];

    // Populate initial UI based on product selection
    renderProductOptions(selectedProductId);

    productSelect.addEventListener('change', (e) => {
        selectedProductId = e.target.value;
        renderProductOptions(selectedProductId);
        recalculate();
    });

    qtyInput.addEventListener('input', () => {
        recalculate();
    });

    function renderProductOptions(prodId) {
        const prod = KhalintPricingEngine.getProduct(prodId);
        if (!prod) return;

        // Set min quantity
        qtyInput.min = prod.minQuantity;
        if (parseInt(qtyInput.value) < prod.minQuantity) {
            qtyInput.value = prod.minQuantity;
        }

        // Render Sizes
        if (sizeContainer) {
            sizeContainer.innerHTML = '';
            Object.keys(prod.sizeMultipliers).forEach((key, idx) => {
                const opt = document.createElement('div');
                opt.className = `spec-option ${idx === 0 ? 'active' : ''}`;
                opt.dataset.size = key;
                opt.innerHTML = `<span class="title">${key.replace('_', ' ').toUpperCase()}</span>`;
                opt.addEventListener('click', () => {
                    sizeContainer.querySelectorAll('.spec-option').forEach(el => el.classList.remove('active'));
                    opt.classList.add('active');
                    selectedSize = key;
                    recalculate();
                });
                sizeContainer.appendChild(opt);
                if (idx === 0) selectedSize = key;
            });
        }

        // Render Paper Stocks
        if (paperContainer) {
            paperContainer.innerHTML = '';
            Object.keys(prod.paperStocks).forEach((key, idx) => {
                const stock = prod.paperStocks[key];
                const opt = document.createElement('div');
                opt.className = `spec-option ${idx === 0 ? 'active' : ''}`;
                opt.dataset.paper = key;
                opt.innerHTML = `<span class="title">${stock.name}</span>`;
                opt.addEventListener('click', () => {
                    paperContainer.querySelectorAll('.spec-option').forEach(el => el.classList.remove('active'));
                    opt.classList.add('active');
                    selectedPaper = key;
                    recalculate();
                });
                paperContainer.appendChild(opt);
                if (idx === 0) selectedPaper = key;
            });
        }

        // Render Finishing Options
        if (finishingContainer) {
            finishingContainer.innerHTML = '';
            selectedFinishing = [];
            Object.keys(prod.finishingOptions).forEach(key => {
                const finish = prod.finishingOptions[key];
                const opt = document.createElement('div');
                opt.className = `spec-option`;
                opt.dataset.finish = key;
                opt.innerHTML = `<span class="title">${finish.name}</span>`;
                opt.addEventListener('click', () => {
                    opt.classList.toggle('active');
                    if (opt.classList.contains('active')) {
                        selectedFinishing.push(key);
                    } else {
                        selectedFinishing = selectedFinishing.filter(k => k !== key);
                    }
                    recalculate();
                });
                finishingContainer.appendChild(opt);
            });
        }

        recalculate();
    }

    function recalculate() {
        const qty = parseInt(qtyInput.value) || 100;
        const result = KhalintPricingEngine.calculatePrice(selectedProductId, qty, selectedSize, selectedPaper, selectedFinishing);

        if (!result) return;

        // Update DOM elements
        const priceDisplay = document.getElementById('est-grand-total');
        const unitDisplay = document.getElementById('est-unit-cost');
        const discountDisplay = document.getElementById('est-discount-badge');
        const subtotalDisplay = document.getElementById('est-subtotal');
        const vatDisplay = document.getElementById('est-vat');

        if (priceDisplay) priceDisplay.innerText = result.formattedTotal;
        if (unitDisplay) unitDisplay.innerText = `₦${result.rawUnitCost}/unit`;
        if (subtotalDisplay) subtotalDisplay.innerText = `₦${result.subtotal.toLocaleString('en-NG')}`;
        if (vatDisplay) vatDisplay.innerText = `₦${result.vatAmount.toLocaleString('en-NG')}`;
        
        if (discountDisplay) {
            if (result.discountPercent > 0) {
                discountDisplay.innerText = `${result.discountPercent}% Bulk Savings Applied`;
                discountDisplay.style.display = 'inline-block';
            } else {
                discountDisplay.style.display = 'none';
            }
        }
    }
}
