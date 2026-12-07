/**
 * KHALINT MEDIA & PRINTS - PRINTS PRICING CALCULATION ENGINE (pricing-engine.js)
 * 
 * Rules-based dynamic pricing algorithm supporting products, quantities, sizes, 
 * paper stocks, and finishing options with quantity discount tiers.
 */

const KhalintPricingEngine = (function() {
    // Default catalog pricing rules (Can be overridden by Firestore dynamic config)
    const catalogRules = {
        "biz_cards": {
            id: "biz_cards",
            name: "Business Cards",
            category: "Stationery",
            baseUnitPrice: 45, // NGN per unit at base qty
            minQuantity: 100,
            sizeMultipliers: {
                "standard": 1.0,     // 3.5 x 2.0 inches
                "square": 1.15,      // 2.5 x 2.5 inches
                "slim": 1.05         // 3.5 x 1.5 inches
            },
            paperStocks: {
                "300gsm_matte": { name: "300gsm Matte Art Card", priceAddOn: 0 },
                "400gsm_gloss": { name: "400gsm Premium Gloss", priceAddOn: 15 },
                "textured_velvet": { name: "Textured Velvet Luxury", priceAddOn: 30 }
            },
            finishingOptions: {
                "lamination": { name: "Matte/Gloss Lamination", unitAddOn: 10 },
                "spot_uv": { name: "Spot UV Coating", unitAddOn: 20 },
                "gold_foil": { name: "Gold Foil Stamping", unitAddOn: 35 },
                "rounded_corners": { name: "Rounded Corners", unitAddOn: 5 }
            },
            quantityBreaks: [
                { minQty: 100, discountRate: 0 },
                { minQty: 500, discountRate: 0.12 },
                { minQty: 1000, discountRate: 0.22 },
                { minQty: 5000, discountRate: 0.35 }
            ]
        },

        "banners_sav": {
            id: "banners_sav",
            name: "Flex Banners & SAV Prints",
            category: "Large Format",
            baseUnitPrice: 1800, // NGN per sq ft
            minQuantity: 1,
            sizeMultipliers: {
                "3x2": 6.0,
                "4x3": 12.0,
                "6x4": 24.0,
                "8x5": 40.0,
                "10x6": 60.0
            },
            paperStocks: {
                "flex_banner": { name: "Heavy Duty Flex Banner", priceAddOn: 0 },
                "sav_vinyl": { name: "Self-Adhesive Vinyl (SAV)", priceAddOn: 400 },
                "reflective_sav": { name: "Reflective High Visibility SAV", priceAddOn: 900 }
            },
            finishingOptions: {
                "eyelets": { name: "Eyelets & Grommets", unitAddOn: 500 },
                "hem_pocket": { name: "Pole Pocket Hems", unitAddOn: 800 },
                "board_mounting": { name: "Forex Board Mounting", unitAddOn: 3000 }
            },
            quantityBreaks: [
                { minQty: 1, discountRate: 0 },
                { minQty: 5, discountRate: 0.10 },
                { minQty: 20, discountRate: 0.20 }
            ]
        },

        "flyers_brochures": {
            id: "flyers_brochures",
            name: "Flyers & Marketing Leaflets",
            category: "Marketing",
            baseUnitPrice: 85,
            minQuantity: 100,
            sizeMultipliers: {
                "a6": 0.65,
                "a5": 1.0,
                "a4": 1.85,
                "dl_trifold": 1.3
            },
            paperStocks: {
                "150gsm_gloss": { name: "150gsm Gloss Art Paper", priceAddOn: 0 },
                "250gsm_card": { name: "250gsm Premium Heavy Card", priceAddOn: 25 },
                "300gsm_matte": { name: "300gsm Heavy Matte", priceAddOn: 40 }
            },
            finishingOptions: {
                "double_sided": { name: "Double-Sided Printing", unitAddOn: 25 },
                "folding": { name: "Bi-Fold / Tri-Fold Creasing", unitAddOn: 15 },
                "matte_lamination": { name: "Matte Lamination", unitAddOn: 20 }
            },
            quantityBreaks: [
                { minQty: 100, discountRate: 0 },
                { minQty: 500, discountRate: 0.15 },
                { minQty: 1000, discountRate: 0.25 },
                { minQty: 5000, discountRate: 0.40 }
            ]
        },

        "custom_packaging": {
            id: "custom_packaging",
            name: "Branded Packaging & Boxes",
            category: "Packaging",
            baseUnitPrice: 450,
            minQuantity: 50,
            sizeMultipliers: {
                "small_pouch": 1.0,
                "medium_box": 2.2,
                "large_shipping_box": 4.5
            },
            paperStocks: {
                "kraft_eco": { name: "Eco-Friendly Kraft Cardboard", priceAddOn: 0 },
                "rigid_duplex": { name: "350gsm Rigid Duplex Board", priceAddOn: 80 },
                "corrugated": { name: "Heavy Corrugated Flute", priceAddOn: 180 }
            },
            finishingOptions: {
                "full_color_print": { name: "Full Outer & Inner Print", unitAddOn: 60 },
                "window_die_cut": { name: "Clear PVC Window Cut", unitAddOn: 45 },
                "gold_emboss": { name: "Embossed Foil Logo", unitAddOn: 90 }
            },
            quantityBreaks: [
                { minQty: 50, discountRate: 0 },
                { minQty: 250, discountRate: 0.15 },
                { minQty: 1000, discountRate: 0.30 }
            ]
        }
    };

    /**
     * Calculate instant price quote for a selected configuration
     */
    function calculatePrice(productId, quantity, sizeKey, paperKey, selectedFinishKeys = []) {
        const product = catalogRules[productId];
        if (!product) {
            console.error("Unknown product ID:", productId);
            return null;
        }

        const qty = Math.max(quantity, product.minQuantity);
        const sizeMult = product.sizeMultipliers[sizeKey] || 1.0;
        
        const paperStock = product.paperStocks[paperKey] || { priceAddOn: 0 };
        const paperAddOn = paperStock.priceAddOn || 0;

        let finishingTotalPerUnit = 0;
        let selectedFinishNames = [];

        selectedFinishKeys.forEach(key => {
            const finish = product.finishingOptions[key];
            if (finish) {
                finishingTotalPerUnit += (finish.unitAddOn || 0);
                selectedFinishNames.push(finish.name);
            }
        });

        // Calculate unit cost before bulk discount
        const rawUnitCost = (product.baseUnitPrice * sizeMult) + paperAddOn + finishingTotalPerUnit;
        
        // Find applicable volume discount
        let applicableDiscountRate = 0;
        for (let i = product.quantityBreaks.length - 1; i >= 0; i--) {
            if (qty >= product.quantityBreaks[i].minQty) {
                applicableDiscountRate = product.quantityBreaks[i].discountRate;
                break;
            }
        }

        const discountedUnitCost = rawUnitCost * (1 - applicableDiscountRate);
        const subtotal = discountedUnitCost * qty;

        // Estimated vat / processing (7.5% VAT in Nigeria)
        const vatAmount = subtotal * 0.075;
        const grandTotal = Math.round(subtotal + vatAmount);

        return {
            productId: product.id,
            productName: product.name,
            quantity: qty,
            sizeKey: sizeKey,
            paperStockName: paperStock.name,
            selectedFinishing: selectedFinishNames,
            rawUnitCost: Math.round(rawUnitCost),
            discountPercent: Math.round(applicableDiscountRate * 100),
            subtotal: Math.round(subtotal),
            vatAmount: Math.round(vatAmount),
            grandTotal: grandTotal,
            formattedTotal: "₦" + grandTotal.toLocaleString('en-NG')
        };
    }

    // Load custom admin products from localStorage on initialize
    function loadCustomProductsFromStorage() {
        try {
            const stored = localStorage.getItem('khalint_custom_products');
            if (stored) {
                const parsed = JSON.parse(stored);
                Object.assign(catalogRules, parsed);
            }
        } catch (e) {
            console.warn('Error loading custom products:', e);
        }
    }

    // Save custom products to localStorage
    function saveCustomProductsToStorage() {
        try {
            localStorage.setItem('khalint_custom_products', JSON.stringify(catalogRules));
        } catch (e) {
            console.warn('Error saving custom products:', e);
        }
    }

    // Add a new admin product dynamically and save to Firestore
    async function addProduct(productData) {
        if (!productData || !productData.name) return null;
        
        const id = productData.id || productData.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
        const newProd = {
            id: id,
            name: productData.name,
            category: productData.category || "General Printing",
            baseUnitPrice: Number(productData.baseUnitPrice) || 100,
            minQuantity: Number(productData.minQuantity) || 50,
            sizeMultipliers: productData.sizeMultipliers || {
                "standard": 1.0,
                "large": 1.5
            },
            paperStocks: productData.paperStocks || {
                "default_stock": { name: productData.defaultStockName || "Standard Premium Stock", priceAddOn: 0 }
            },
            finishingOptions: productData.finishingOptions || {
                "lamination": { name: "Matte/Gloss Finish", unitAddOn: 20 },
                "packaging": { name: "Custom Shrink Wrap", unitAddOn: 15 }
            },
            quantityBreaks: productData.quantityBreaks || [
                { minQty: 1, discountRate: 0 },
                { minQty: 100, discountRate: 0.10 },
                { minQty: 500, discountRate: 0.20 }
            ],
            createdAt: new Date().toISOString()
        };

        catalogRules[id] = newProd;
        saveCustomProductsToStorage();
        window.dispatchEvent(new CustomEvent('khalint_catalog_updated'));

        // Save directly to Firestore collection 'products'
        if (typeof firebaseDb !== 'undefined' && firebaseDb) {
            try {
                await firebaseDb.collection('products').doc(id).set(newProd, { merge: true });
                console.log('Product successfully created in Firestore database:', id);
            } catch (err) {
                console.warn('Firestore product creation notice:', err.message);
            }
        }

        return newProd;
    }

    // Fetch live products from Firestore database
    async function fetchProductsFromFirestore() {
        if (typeof firebaseDb !== 'undefined' && firebaseDb) {
            try {
                // Subscribe to real-time updates from Firestore 'products' collection
                firebaseDb.collection('products').onSnapshot((snapshot) => {
                    if (!snapshot.empty) {
                        snapshot.forEach((doc) => {
                            const data = doc.data();
                            if (data && data.id) {
                                catalogRules[data.id] = data;
                            }
                        });
                        saveCustomProductsToStorage();
                        window.dispatchEvent(new CustomEvent('khalint_catalog_updated'));
                    }
                }, (err) => {
                    console.warn('Firestore products snapshot listener notice:', err.message);
                });
            } catch (err) {
                console.warn('Error connecting to Firestore products collection:', err.message);
            }
        }
    }

    // Initialize custom products & Firestore listener
    loadCustomProductsFromStorage();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fetchProductsFromFirestore);
    } else {
        fetchProductsFromFirestore();
    }

    return {
        getCatalog: () => catalogRules,
        getProduct: (id) => catalogRules[id],
        calculatePrice: calculatePrice,
        addProduct: addProduct,
        loadCustomProducts: loadCustomProductsFromStorage,
        fetchProductsFromFirestore: fetchProductsFromFirestore
    };
})();
