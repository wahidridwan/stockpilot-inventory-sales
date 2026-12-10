const DEMO_POS_PRODUCTS = [
  { id: 1, category_id: 1, category_name: "T-Shirts", name: "Oversized Cotton T-Shirt (L)", sku: "CLT-TS-001", unit_price: 24.0, stock_quantity: 22 },
  { id: 3, category_id: 2, category_name: "Shirts", name: "Oxford Slim Fit Shirt (L)", sku: "CLT-SH-003", unit_price: 38.0, stock_quantity: 14 },
  { id: 4, category_id: 3, category_name: "Hoodies & Sweatshirts", name: "Heavyweight Fleece Hoodie (XL)", sku: "CLT-HD-004", unit_price: 52.0, stock_quantity: 3 },
  { id: 5, category_id: 4, category_name: "Jeans & Trousers", name: "Slim Tapered Denim Jeans (32)", sku: "CLT-JN-005", unit_price: 46.0, stock_quantity: 16 },
];

let posProducts = [];
let cartItems = [];

function getActiveUserId() {
  try {
    const raw = localStorage.getItem("stockpilot_user");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Number(parsed.id) > 0) {
        return Number(parsed.id);
      }
    }
  } catch (_) {}
  return 1;
}

function escapeSalesHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setSalesAlert(message, type = "info") {
  const el = document.getElementById("salesAlert");
  if (!el) return;
  if (!message) {
    el.className = "alert-banner hidden";
    el.textContent = "";
    return;
  }
  el.className = `alert-banner alert-${type}`;
  el.textContent = message;
}

function populatePosCategories(products) {
  const select = document.getElementById("posCategoryFilter");
  if (!select) return;

  const currentVal = select.value;
  const map = new Map();
  (products || []).forEach((p) => {
    if (p.category_id && p.category_name) {
      map.set(String(p.category_id), String(p.category_name));
    }
  });

  const options = Array.from(map.entries())
    .map(([id, name]) => `<option value="${escapeSalesHtml(id)}">${escapeSalesHtml(name)}</option>`)
    .join("");

  select.innerHTML = `<option value="">All Categories</option>${options}`;
  if (currentVal && map.has(currentVal)) {
    select.value = currentVal;
  }
}

function getFilteredPosProducts() {
  const query = (document.getElementById("posSearchInput")?.value || "").trim().toLowerCase();
  const catId = document.getElementById("posCategoryFilter")?.value || "";

  return posProducts.filter((p) => {
    const matchesCat = !catId || String(p.category_id || "") === catId;
    const matchesQuery =
      !query ||
      String(p.name || "").toLowerCase().includes(query) ||
      String(p.sku || "").toLowerCase().includes(query);
    return matchesCat && matchesQuery;
  });
}

function renderPosProducts() {
  const container = document.getElementById("posProductsList");
  const badge = document.getElementById("posItemCountBadge");
  if (!container) return;

  const filtered = getFilteredPosProducts();
  if (badge) {
    badge.textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;
  }

  if (!filtered.length) {
    container.innerHTML = '<p class="empty-state">No clothing items available.</p>';
    return;
  }

  container.innerHTML = filtered
    .map((p) => {
      const stock = Number(p.stock_quantity ?? 0);
      const disabled = stock <= 0 ? "disabled" : "";
      const stockClass = stock <= 0 ? "out" : stock <= 5 ? "low" : "";
      const stockLabel = stock <= 0 ? "Out of stock" : `Stock: ${stock}`;

      return `
        <div class="catalog-item">
          <div class="catalog-top">
            <div>
              <div class="catalog-name">${escapeSalesHtml(p.name)}</div>
              <div class="catalog-sku">SKU: ${escapeSalesHtml(p.sku)}</div>
            </div>
            <div class="catalog-price">$${Number(p.unit_price ?? 0).toFixed(2)}</div>
          </div>
          <div class="catalog-bottom">
            <span class="catalog-stock ${stockClass}">${escapeSalesHtml(stockLabel)}</span>
            <button type="button" class="btn btn-sm btn-primary" ${disabled} onclick="addToCart(${Number(p.id)})">
              Add to Bag
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

function addToCart(productId) {
  const prod = posProducts.find((p) => Number(p.id) === Number(productId));
  if (!prod) return;

  const maxStock = Number(prod.stock_quantity ?? 0);
  const existing = cartItems.find((c) => Number(c.id) === Number(productId));

  if (existing) {
    if (existing.qty + 1 > maxStock) {
      setSalesAlert(`Only ${maxStock} units available for ${prod.name}.`, "warning");
      return;
    }
    existing.qty += 1;
  } else {
    if (maxStock <= 0) {
      setSalesAlert(`${prod.name} is out of stock.`, "warning");
      return;
    }
    cartItems.push({
      id: Number(prod.id),
      name: prod.name,
      unit_price: Number(prod.unit_price),
      qty: 1,
      maxStock,
    });
  }

  setSalesAlert("");
  renderCart();
}

function updateCartQty(productId, delta) {
  const idx = cartItems.findIndex((c) => Number(c.id) === Number(productId));
  if (idx === -1) return;

  const nextQty = cartItems[idx].qty + delta;
  if (nextQty <= 0) {
    cartItems.splice(idx, 1);
  } else if (nextQty > cartItems[idx].maxStock) {
    setSalesAlert(`Max available stock is ${cartItems[idx].maxStock}.`, "warning");
    return;
  } else {
    cartItems[idx].qty = nextQty;
  }

  renderCart();
}

function renderCart() {
  const tbody = document.getElementById("cartTableBody");
  const totalEl = document.getElementById("cartTotalAmount");
  const bagBadge = document.getElementById("bagCountBadge");
  if (!tbody) return;

  const totalQty = cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  if (bagBadge) {
    bagBadge.textContent = `${totalQty} ${totalQty === 1 ? "pc" : "pcs"}`;
  }

  if (!cartItems.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state">Bag is empty.</td></tr>';
    if (totalEl) totalEl.textContent = "$0.00";
    return;
  }

  let total = 0;
  tbody.innerHTML = cartItems
    .map((item) => {
      const subtotal = item.unit_price * item.qty;
      total += subtotal;
      return `
        <tr>
          <td class="cell-strong">${escapeSalesHtml(item.name)}</td>
          <td>
            <div class="qty-group">
              <button type="button" class="qty-btn" onclick="updateCartQty(${item.id}, -1)">-</button>
              <span class="qty-val">${item.qty}</span>
              <button type="button" class="qty-btn" onclick="updateCartQty(${item.id}, 1)">+</button>
            </div>
          </td>
          <td class="cell-strong">$${subtotal.toFixed(2)}</td>
          <td class="text-end">
            <button type="button" class="qty-btn remove" onclick="updateCartQty(${item.id}, -${item.qty})">Remove</button>
          </td>
        </tr>
      `;
    })
    .join("");

  if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;
}

async function loadPosProducts() {
  try {
    const res = await apiGet("products.php");
    posProducts = Array.isArray(res.products) ? res.products : [];
  } catch (err) {
    posProducts = [...DEMO_POS_PRODUCTS];
    setSalesAlert(`Showing preview items (${err.message}).`, "warning");
  }
  populatePosCategories(posProducts);
  renderPosProducts();
}

async function checkoutSale() {
  setSalesAlert("");
  if (!cartItems.length) {
    setSalesAlert("Add at least one clothing item to complete a sale.", "danger");
    return;
  }

  const customerInput = document.getElementById("customerName");
  const customerName = customerInput ? customerInput.value.trim() : "";

  const payload = {
    created_by: getActiveUserId(),
    customer_name: customerName || null,
    items: cartItems.map((c) => ({
      product_id: Number(c.id),
      quantity: Number(c.qty),
    })),
  };

  try {
    const res = await apiPost("sales.php", payload);
    const saleId = res.sale?.id ? `#${res.sale.id}` : "";
    setSalesAlert(`Sale ${saleId} completed and stock updated!`, "success");
    cartItems = [];
    if (customerInput) customerInput.value = "";
    renderCart();
    await loadPosProducts();
  } catch (err) {
    setSalesAlert(err.message, "danger");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.getElementById("sidebar");
  const sidebarOverlay = document.getElementById("sidebarOverlay");
  const menuToggleBtn = document.getElementById("menuToggleBtn");
  const closeSidebarBtn = document.getElementById("closeSidebarBtn");

  function openSidebar() {
    if (sidebar) sidebar.classList.add("open");
    if (sidebarOverlay) sidebarOverlay.classList.add("show");
  }

  function closeSidebar() {
    if (sidebar) sidebar.classList.remove("open");
    if (sidebarOverlay) sidebarOverlay.classList.remove("show");
  }

  if (menuToggleBtn) menuToggleBtn.addEventListener("click", openSidebar);
  if (closeSidebarBtn) closeSidebarBtn.addEventListener("click", closeSidebar);
  if (sidebarOverlay) sidebarOverlay.addEventListener("click", closeSidebar);

  try {
    const rawUser = localStorage.getItem("stockpilot_user");
    if (rawUser) {
      const user = JSON.parse(rawUser);
      const sideName = document.getElementById("sidebarUserName");
      const sideRole = document.getElementById("sidebarUserRole");
      if (user) {
        if (sideName && user.name) sideName.textContent = user.name;
        if (sideRole && user.role) sideRole.textContent = String(user.role).replace(/_/g, " ");
      }
    }
  } catch (_) {}

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("stockpilot_user");
      window.location.replace("./index.html");
    });
  }

  document.getElementById("posSearchInput")?.addEventListener("input", renderPosProducts);
  document.getElementById("posCategoryFilter")?.addEventListener("change", renderPosProducts);

  renderCart();
  loadPosProducts();

  const checkoutBtn = document.getElementById("checkoutBtn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", checkoutSale);
  }
});