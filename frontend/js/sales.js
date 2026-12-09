const DEMO_POS_PRODUCTS = [
  { id: 1, name: "Oversized Cotton T-Shirt (L)", sku: "CLT-TS-001", unit_price: 24.0, stock_quantity: 22 },
  { id: 3, name: "Oxford Slim Fit Shirt (L)", sku: "CLT-SH-003", unit_price: 38.0, stock_quantity: 14 },
  { id: 4, name: "Heavyweight Fleece Hoodie (XL)", sku: "CLT-HD-004", unit_price: 52.0, stock_quantity: 3 },
  { id: 5, name: "Slim Tapered Denim Jeans (32)", sku: "CLT-JN-005", unit_price: 46.0, stock_quantity: 16 },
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
    el.className = "alert d-none";
    el.textContent = "";
    return;
  }
  el.className = `alert alert-${type}`;
  el.textContent = message;
}

function renderPosProducts() {
  const container = document.getElementById("posProductsList");
  if (!container) return;

  if (!posProducts.length) {
    container.innerHTML = '<p class="text-muted">No clothing items available.</p>';
    return;
  }

  container.innerHTML = posProducts
    .map((p) => {
      const stock = Number(p.stock_quantity ?? 0);
      const disabled = stock <= 0 ? "disabled" : "";
      return `
        <div class="col-md-6 mb-3">
          <div class="card h-100">
            <div class="card-body d-flex flex-column justify-content-between">
              <div>
                <h6 class="card-title mb-1">${escapeSalesHtml(p.name)}</h6>
                <div class="text-muted small mb-2">SKU: ${escapeSalesHtml(p.sku)} | Stock: ${stock}</div>
              </div>
              <div class="d-flex justify-content-between align-items-center">
                <span class="fw-bold">$${Number(p.unit_price ?? 0).toFixed(2)}</span>
                <button type="button" class="btn btn-sm btn-primary" ${disabled} onclick="addToCart(${Number(p.id)})">
                  Add to Bag
                </button>
              </div>
            </div>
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
  if (!tbody) return;

  if (!cartItems.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">Bag is empty.</td></tr>';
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
          <td>${escapeSalesHtml(item.name)}</td>
          <td>
            <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="updateCartQty(${item.id}, -1)">-</button>
            <span class="mx-2">${item.qty}</span>
            <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="updateCartQty(${item.id}, 1)">+</button>
          </td>
          <td>$${subtotal.toFixed(2)}</td>
          <td class="text-end">
            <button type="button" class="btn btn-sm btn-link text-danger p-0" onclick="updateCartQty(${item.id}, -${item.qty})">Remove</button>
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
  renderCart();
  loadPosProducts();

  const checkoutBtn = document.getElementById("checkoutBtn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", checkoutSale);
  }
});