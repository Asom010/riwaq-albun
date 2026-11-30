const FREE_SHIPPING_THRESHOLD = 85;
const STORAGE_KEY = "riwaq_albun_cart_v1";

let cart = loadCart();
let isCheckoutOpen = false;

function loadCart() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch {
        return [];
    }
}

function saveCart() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
        // تجاهل إذا كان التخزين المحلي غير متاح
    }
}

function parsePrice(priceText) {
    const num = parseFloat(String(priceText).replace(/[^\d.]/g, ""));
    return Number.isNaN(num) ? 0 : num;
}

function formatPrice(amount) {
    return `${Number.isInteger(amount) ? amount : amount.toFixed(2)} ر.س`;
}

function getTotalCount() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
}

function getSubtotal() {
    return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function extractProductFromCard(card) {
    const title = card.querySelector("h3")?.textContent.trim() || "منتج";
    const meta = card.querySelector(".product-meta")?.textContent.trim() || "";
    const priceText = card.querySelector(".new-price")?.textContent.trim() || "0";
    const img = card.querySelector("img")?.getAttribute("src") || "";
    return {
        id: `${title}__${meta}`,
        name: title,
        meta,
        price: parsePrice(priceText),
        image: img
    };
}

function extractBundleProduct() {
    const bundleSection = document.querySelector("#bundle");
    const title = bundleSection?.querySelector("h2")?.textContent.trim() || "البكج الشامل لجميع أدوات التقطير";
    const priceText = bundleSection?.querySelector(".bundle-price .new-price")?.textContent.trim() || "109";
    const img = bundleSection?.querySelector(".bundle-collage img")?.getAttribute("src") || "";
    return {
        id: "bundle_complete_tools",
        name: title,
        meta: "7 أدوات • توصيل مجاني",
        price: parsePrice(priceText),
        image: img
    };
}

function addToCart(product) {
    if (!product.price || product.price <= 0) return;
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ ...product, qty: 1 });
    }
    saveCart();
    updateCartUI();
    showToast(`تمت إضافة "${product.name}" إلى السلة`);
}

function changeQty(id, delta) {
    const item = cart.find((i) => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
        cart = cart.filter((i) => i.id !== id);
    }
    if (cart.length === 0) {
        isCheckoutOpen = false;
    }
    saveCart();
    updateCartUI();
}

function removeItem(id) {
    cart = cart.filter((i) => i.id !== id);
    if (cart.length === 0) {
        isCheckoutOpen = false;
    }
    saveCart();
    updateCartUI();
}

function clearCart() {
    cart = [];
    isCheckoutOpen = false;
    saveCart();
    updateCartUI();
}

function createCartDrawer() {
    if (document.getElementById("cartDrawer")) return;

    const overlay = document.createElement("div");
    overlay.id = "cartOverlay";
    overlay.className = "rw-overlay";
    overlay.addEventListener("click", closeCart);

    const drawer = document.createElement("aside");
    drawer.id = "cartDrawer";
    drawer.className = "rw-drawer";
    drawer.setAttribute("aria-label", "سلة المشتريات");
    drawer.innerHTML = `
        <div class="rw-drawer-header">
            <h3>🛒 سلة رواق البن</h3>
            <button type="button" class="rw-close-btn" id="closeCartBtn" aria-label="إغلاق السلة">✕</button>
        </div>
        <div class="rw-shipping-box" id="shippingBox"></div>
        <div class="rw-drawer-body" id="cartItemsContainer"></div>
        <div class="rw-drawer-footer" id="cartFooter"></div>
    `;

    const toast = document.createElement("div");
    toast.id = "rwToast";
    toast.className = "rw-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");

    document.body.append(overlay, drawer, toast);

    document.getElementById("closeCartBtn").addEventListener("click", closeCart);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeCart();
    });
}

function openCart() {
    createCartDrawer();
    document.getElementById("cartOverlay")?.classList.add("is-open");
    document.getElementById("cartDrawer")?.classList.add("is-open");
    document.body.style.overflow = "hidden";
}

function closeCart() {
    document.getElementById("cartOverlay")?.classList.remove("is-open");
    document.getElementById("cartDrawer")?.classList.remove("is-open");
    document.body.style.overflow = "";
}

let toastTimer;
function showToast(message) {
    createCartDrawer();
    const toast = document.getElementById("rwToast");
    if (!toast) return;
    toast.textContent = `✓ ${message}`;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove("is-visible");
    }, 2800);
}

function togglePaymentFields(method) {
    const cardBox = document.getElementById("rwCardFields");
    const transferBox = document.getElementById("rwTransferFields");
    const appleBox = document.getElementById("rwApplePayBox");

    if (cardBox) cardBox.style.display = method === "card" ? "grid" : "none";
    if (transferBox) transferBox.style.display = method === "transfer" ? "block" : "none";
    if (appleBox) appleBox.style.display = method === "apple_pay" ? "block" : "none";
}

function updateCartUI() {
    createCartDrawer();

    const countEl = document.querySelector(".cart-count");
    const totalCount = getTotalCount();
    if (countEl) countEl.textContent = String(totalCount);

    const subtotal = getSubtotal();
    const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
    const progressPct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

    const shippingBox = document.getElementById("shippingBox");
    if (shippingBox) {
        shippingBox.innerHTML = subtotal >= FREE_SHIPPING_THRESHOLD
            ? `<div class="rw-free-ship">🚚 مبروك! حصلت على <strong>توصيل مجاني</strong></div>`
            : `
                <div class="rw-ship-text">
                    أضف منتجات بقيمة <strong>${formatPrice(remaining)}</strong> للحصول على توصيل مجاني (فوق ${FREE_SHIPPING_THRESHOLD} ر.س)
                </div>
                <div class="rw-progress-track">
                    <div class="rw-progress-fill" style="width: ${progressPct}%"></div>
                </div>
            `;
    }

    const container = document.getElementById("cartItemsContainer");
    const footer = document.getElementById("cartFooter");
    if (!container || !footer) return;

    if (cart.length === 0) {
        isCheckoutOpen = false;
        container.innerHTML = `
            <div class="rw-empty">
                <p>السلة فارغة حالياً</p>
                <span>اختر من محاصيل القهوة أو أدوات التقطير للبدء</span>
            </div>
        `;
        footer.innerHTML = "";
        return;
    }

    container.innerHTML = cart.map((item) => `
        <div class="rw-item">
            <img src="${item.image}" alt="${item.name}">
            <div class="rw-item-info">
                <h4>${item.name}</h4>
                ${item.meta ? `<small>${item.meta}</small>` : ""}
                <div class="rw-item-price">${formatPrice(item.price * item.qty)}</div>
            </div>
            <div class="rw-qty-controls">
                <button type="button" class="rw-qty-btn" data-action="dec" data-id="${item.id}" aria-label="تقليل الكمية">−</button>
                <span>${item.qty}</span>
                <button type="button" class="rw-qty-btn" data-action="inc" data-id="${item.id}" aria-label="زيادة الكمية">+</button>
                <button type="button" class="rw-remove-btn" data-action="del" data-id="${item.id}" aria-label="حذف المنتج">🗑</button>
            </div>
        </div>
    `).join("");

    const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 15;
    const grandTotal = subtotal + shippingCost;

    const checkoutFormHtml = isCheckoutOpen ? `
        <form id="rwCheckoutForm" class="rw-checkout-form" novalidate>
            <div class="rw-form-title">بيانات التوصيل والدفع</div>

            <label class="rw-label">
                الاسم الكامل
                <input type="text" id="rwCustomerName" class="rw-input" placeholder="الاسم الكامل" required>
            </label>

            <div class="rw-row-2">
                <label class="rw-label">
                    رقم الجوال
                    <input type="tel" id="rwCustomerPhone" class="rw-input" placeholder="05XXXXXXXX" required>
                </label>
                <label class="rw-label">
                    المدينة
                    <input type="text" id="rwCustomerCity" class="rw-input" value="الرياض" required>
                </label>
            </div>

            <label class="rw-label">
                طريقة الدفع
                <select id="rwPaymentMethod" class="rw-input">
                    <option value="card">مدى / بطاقة بنكية</option>
                    <option value="apple_pay">Apple Pay</option>
                    <option value="transfer">تحويل بنكي / حساب</option>
                    <option value="cod">الدفع عند الاستلام</option>
                </select>
            </label>

            <div id="rwCardFields" class="rw-row-2 rw-payment-panel">
                <label class="rw-label rw-span-2">
                    رقم البطاقة
                    <input type="text" id="rwCardNumber" class="rw-input" inputmode="numeric" maxlength="19" placeholder="0000 0000 0000 0000">
                </label>
                <label class="rw-label">
                    الانتهاء
                    <input type="text" id="rwCardExpiry" class="rw-input" inputmode="numeric" maxlength="5" placeholder="MM/YY">
                </label>
                <label class="rw-label">
                    رمز الأمان (CVV)
                    <input type="password" id="rwCardCvv" class="rw-input" inputmode="numeric" maxlength="4" placeholder="123">
                </label>
            </div>

            <div id="rwTransferFields" class="rw-payment-panel" style="display: none;">
                <div class="rw-info-note">حساب رواق البن: SA00 0000 0000 0000 0000 0000</div>
                <label class="rw-label">
                    رقم الحساب / مرجع التحويل
                    <input type="text" id="rwAccountRef" class="rw-input" placeholder="أدخل رقم المرجع أو الحساب">
                </label>
            </div>

            <div id="rwApplePayBox" class="rw-payment-panel" style="display: none;">
                <div class="rw-info-note">سيتم تجهيز طلبك للدفع السريع عبر Apple Pay عند التأكيد.</div>
            </div>

            <div id="rwFormError" class="rw-form-error" aria-live="polite"></div>

            <button type="submit" class="rw-checkout-btn">تأكيد الطلب (${formatPrice(grandTotal)})</button>
            <button type="button" class="rw-clear-btn" id="cancelCheckoutBtn">العودة إلى ملخص السلة</button>
        </form>
    ` : `
        <button type="button" class="rw-checkout-btn" id="openCheckoutBtn">إتمام الطلب وإضافة بيانات الدفع</button>
        <button type="button" class="rw-clear-btn" id="clearCartBtn">إفراغ السلة</button>
    `;

    footer.innerHTML = `
        <div class="rw-summary-row">
            <span>المجموع الفرعي</span>
            <strong>${formatPrice(subtotal)}</strong>
        </div>
        <div class="rw-summary-row">
            <span>التوصيل</span>
            <strong>${shippingCost === 0 ? "مجاني" : formatPrice(shippingCost)}</strong>
        </div>
        <div class="rw-summary-row rw-total">
            <span>الإجمالي</span>
            <strong>${formatPrice(grandTotal)}</strong>
        </div>
        ${checkoutFormHtml}
    `;

    container.querySelectorAll("[data-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-id");
            const action = btn.getAttribute("data-action");
            if (action === "inc") changeQty(id, 1);
            if (action === "dec") changeQty(id, -1);
            if (action === "del") removeItem(id);
        });
    });

    document.getElementById("openCheckoutBtn")?.addEventListener("click", () => {
        isCheckoutOpen = true;
        updateCartUI();
    });

    document.getElementById("cancelCheckoutBtn")?.addEventListener("click", () => {
        isCheckoutOpen = false;
        updateCartUI();
    });

    document.getElementById("clearCartBtn")?.addEventListener("click", clearCart);

    const methodSelect = document.getElementById("rwPaymentMethod");
    if (methodSelect) {
        togglePaymentFields(methodSelect.value);
        methodSelect.addEventListener("change", (e) => {
            togglePaymentFields(e.target.value);
        });
    }

    document.getElementById("rwCheckoutForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("rwCustomerName")?.value.trim() || "";
        const phone = document.getElementById("rwCustomerPhone")?.value.trim() || "";
        const city = document.getElementById("rwCustomerCity")?.value.trim() || "";
        const method = document.getElementById("rwPaymentMethod")?.value || "card";
        const errorEl = document.getElementById("rwFormError");

        if (!name || !phone || !city) {
            if (errorEl) errorEl.textContent = "يرجى تعبئة الاسم الكامل ورقم الجوال والمدينة.";
            return;
        }

        if (method === "card") {
            const cardNum = (document.getElementById("rwCardNumber")?.value || "").replace(/\s+/g, "");
            if (cardNum.length < 12) {
                if (errorEl) errorEl.textContent = "يرجى إدخال رقم بطاقة مكوّن من 12 رقماً على الأقل.";
                return;
            }
        }

        if (method === "transfer") {
            const ref = document.getElementById("rwAccountRef")?.value.trim() || "";
            if (!ref) {
                if (errorEl) errorEl.textContent = "يرجى إدخال رقم الحساب أو مرجع التحويل.";
                return;
            }
        }

        const methodLabels = {
            card: "بطاقة / مدى",
            apple_pay: "Apple Pay",
            transfer: "تحويل بنكي",
            cod: "الدفع عند الاستلام"
        };

        const summaryTotal = formatPrice(grandTotal);
        clearCart();
        closeCart();
        showToast(`شكراً ${name}! تم تأكيد طلبك (${methodLabels[method]}) بإجمالي ${summaryTotal}`);
    });
}

function injectDrawerStyles() {
    if (document.getElementById("rwCartStyles")) return;
    const style = document.createElement("style");
    style.id = "rwCartStyles";
    style.textContent = `
        .rw-overlay {
            position: fixed;
            inset: 0;
            background: rgba(37, 21, 18, 0.52);
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.25s ease, visibility 0.25s ease;
            z-index: 1999;
        }
        .rw-overlay.is-open {
            opacity: 1;
            visibility: visible;
        }
        .rw-drawer {
            position: fixed;
            top: 0;
            left: 0;
            width: min(420px, 100vw);
            height: 100vh;
            background: #FFFFFF;
            color: #1F1918;
            box-shadow: 8px 0 30px rgba(37, 21, 18, 0.18);
            transform: translateX(-100%);
            transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
            z-index: 2000;
            display: flex;
            flex-direction: column;
        }
        .rw-drawer.is-open {
            transform: translateX(0);
        }
        .rw-drawer-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 18px 20px;
            border-bottom: 1px solid #E5DDD2;
            background: #FAF7F2;
        }
        .rw-drawer-header h3 {
            font-size: 1.15rem;
            font-weight: 800;
            color: #3B231E;
        }
        .rw-close-btn {
            width: 34px;
            height: 34px;
            border-radius: 8px;
            border: 1px solid #E5DDD2;
            background: #FFFFFF;
            color: #3B231E;
            font-size: 1rem;
            font-weight: 700;
            cursor: pointer;
        }
        .rw-shipping-box {
            padding: 12px 20px;
            background: #F2ECE3;
            border-bottom: 1px solid #E5DDD2;
            font-size: 0.88rem;
        }
        .rw-free-ship {
            color: #2B8A3E;
            font-weight: 700;
        }
        .rw-ship-text {
            color: #3B231E;
            margin-bottom: 8px;
        }
        .rw-progress-track {
            width: 100%;
            height: 7px;
            background: #E5DDD2;
            border-radius: 999px;
            overflow: hidden;
        }
        .rw-progress-fill {
            height: 100%;
            background: #C87D55;
            transition: width 0.25s ease;
        }
        .rw-drawer-body {
            flex: 1;
            overflow-y: auto;
            padding: 16px 20px;
        }
        .rw-empty {
            text-align: center;
            padding: 48px 12px;
            color: #685E59;
        }
        .rw-empty p {
            font-size: 1.05rem;
            font-weight: 700;
            color: #3B231E;
            margin-bottom: 6px;
        }
        .rw-item {
            display: grid;
            grid-template-columns: 64px 1fr auto;
            gap: 12px;
            align-items: center;
            padding: 12px 0;
            border-bottom: 1px solid #EFE9E0;
        }
        .rw-item img {
            width: 64px;
            height: 64px;
            object-fit: contain;
            background: #FAF7F2;
            border: 1px solid #E5DDD2;
            border-radius: 8px;
            padding: 4px;
        }
        .rw-item-info h4 {
            font-size: 0.95rem;
            font-weight: 800;
            color: #3B231E;
        }
        .rw-item-info small {
            display: block;
            font-size: 0.78rem;
            color: #685E59;
        }
        .rw-item-price {
            font-weight: 800;
            color: #C87D55;
            font-size: 0.92rem;
            margin-top: 4px;
        }
        .rw-qty-controls {
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .rw-qty-btn, .rw-remove-btn {
            width: 28px;
            height: 28px;
            border-radius: 6px;
            border: 1px solid #E5DDD2;
            background: #FAF7F2;
            color: #3B231E;
            font-weight: 700;
            cursor: pointer;
        }
        .rw-qty-controls span {
            min-width: 18px;
            text-align: center;
            font-weight: 800;
            font-size: 0.9rem;
        }
        .rw-drawer-footer {
            padding: 16px 20px 20px;
            border-top: 1px solid #E5DDD2;
            background: #FAF7F2;
            max-height: 68vh;
            overflow-y: auto;
        }
        .rw-summary-row {
            display: flex;
            justify-content: space-between;
            font-size: 0.92rem;
            margin-bottom: 8px;
            color: #685E59;
        }
        .rw-summary-row.rw-total {
            font-size: 1.08rem;
            color: #3B231E;
            padding-top: 8px;
            border-top: 1px dashed #D8CEC1;
            margin-bottom: 14px;
        }
        .rw-checkout-form {
            display: flex;
            flex-direction: column;
            gap: 10px;
            margin-top: 6px;
        }
        .rw-form-title {
            font-size: 0.95rem;
            font-weight: 800;
            color: #3B231E;
        }
        .rw-label {
            display: flex;
            flex-direction: column;
            gap: 4px;
            font-size: 0.82rem;
            font-weight: 700;
            color: #3B231E;
        }
        .rw-input {
            width: 100%;
            padding: 9px 11px;
            border: 1px solid #D8CEC1;
            border-radius: 8px;
            background: #FFFFFF;
            color: #1F1918;
            font-family: inherit;
            font-size: 0.88rem;
        }
        .rw-input:focus {
            outline: none;
            border-color: #C87D55;
        }
        .rw-row-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
        }
        .rw-span-2 {
            grid-column: 1 / -1;
        }
        .rw-payment-panel {
            background: #FFFFFF;
            border: 1px solid #E5DDD2;
            border-radius: 10px;
            padding: 10px;
        }
        .rw-info-note {
            font-size: 0.8rem;
            color: #685E59;
            margin-bottom: 6px;
            line-height: 1.5;
        }
        .rw-form-error {
            color: #B42318;
            font-size: 0.82rem;
            font-weight: 700;
            min-height: 18px;
        }
        .rw-checkout-btn {
            width: 100%;
            background: #C87D55;
            color: #FFFFFF;
            border: none;
            padding: 12px 16px;
            border-radius: 8px;
            font-family: inherit;
            font-size: 0.98rem;
            font-weight: 800;
            cursor: pointer;
            margin-bottom: 8px;
        }
        .rw-checkout-btn:hover {
            background: #AE653E;
        }
        .rw-clear-btn {
            width: 100%;
            background: transparent;
            color: #685E59;
            border: 1px solid #DDD3C7;
            padding: 8px 12px;
            border-radius: 8px;
            font-family: inherit;
            font-size: 0.85rem;
            font-weight: 700;
            cursor: pointer;
        }
        .rw-toast {
            position: fixed;
            bottom: 22px;
            right: 22px;
            background: #251512;
            color: #FFFFFF;
            padding: 11px 18px;
            border-radius: 10px;
            font-size: 0.9rem;
            font-weight: 700;
            box-shadow: 0 10px 25px rgba(37, 21, 18, 0.25);
            opacity: 0;
            transform: translateY(12px);
            pointer-events: none;
            transition: opacity 0.22s ease, transform 0.22s ease;
            z-index: 2500;
        }
        .rw-toast.is-visible {
            opacity: 1;
            transform: translateY(0);
        }
    `;
    document.head.appendChild(style);
}

document.addEventListener("DOMContentLoaded", () => {
    injectDrawerStyles();
    createCartDrawer();
    updateCartUI();

    document.querySelector(".cart-btn")?.addEventListener("click", openCart);

    document.querySelectorAll(".product-card .btn-add").forEach((btn) => {
        btn.addEventListener("click", () => {
            const card = btn.closest(".product-card");
            if (card) addToCart(extractProductFromCard(card));
        });
    });

    document.querySelector("#bundle .btn-primary")?.addEventListener("click", () => {
        addToCart(extractBundleProduct());
    });
});