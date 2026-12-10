const DEMO_CLOTHING_CATEGORIES = [
  { id: 1, name: "T-Shirts" },
  { id: 2, name: "Shirts" },
  { id: 3, name: "Hoodies & Sweatshirts" },
  { id: 4, name: "Jeans & Trousers" },
];

const DEMO_CLOTHING_PRODUCTS = [
  {
    id: 1,
    category_id: 1,
    category_name: "T-Shirts",
    name: "Oversized Cotton T-Shirt (L)",
    sku: "CLT-TS-001",
    unit_price: "24.00",
    stock_quantity: 22,
    low_stock_threshold: 6,
    is_low_stock: 0,
  },
  {
    id: 2,
    category_id: 1,
    category_name: "T-Shirts",
    name: "Classic Crewneck Tee (M)",
    sku: "CLT-TS-002",
    unit_price: "18.00",
    stock_quantity: 4,
    low_stock_threshold: 5,
    is_low_stock: 1,
  },
  {
    id: 3,
    category_id: 2,
    category_name: "Shirts",
    name: "Oxford Slim Fit Shirt (L)",
    sku: "CLT-SH-003",
    unit_price: "38.00",
    stock_quantity: 14,
    low_stock_threshold: 5,
    is_low_stock: 0,
  },
  {
    id: 4,
    category_id: 3,
    category_name: "Hoodies & Sweatshirts",
    name: "Heavyweight Fleece Hoodie (XL)",
    sku: "CLT-HD-004",
    unit_price: "52.00",
    stock_quantity: 3,
    low_stock_threshold: 5,
    is_low_stock: 1,
  },
  {
    id: 5,
    category_id: 4,
    category_name: "Jeans & Trousers",
    name: "Slim Tapered Denim Jeans (32)",
    sku: "CLT-JN-005",
    unit_price: "46.00",
    stock_quantity: 16,
    low_stock_threshold: 5,
    is_low_stock: 0,
  },
];

let productsCache = [];
let editingProductId = null;

function escapeProdHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setProdAlert(message, type = "info") {
  const el = document.getElementById("productAlert");
  if (!el) return;
  if (!message) {
    el.className = "alert-banner hidden";
    el.textContent = "";
    return;
  }
  el.className = `alert-banner alert-${type}`;
  el.textContent = message;
}

function updateProductBadge(count) {
  const badge = document.getElementById("productCountBadge");
  if (!badge) return;
  const n = Number(count || 0);
  badge.textContent = `${n} ${n === 1 ? "item" : "items"}`;
}

function populateCategorySelects(categories) {
  const formSelect = document.getElementById("productCategory");
  const filterSelect = document.getElementById("filterCategory");
  const optionsHtml = categories
    .map((c) => `<option value="${Number(c.id)}">${escapeProdHtml(c.name)}</option>`)
    .join("");

  if (formSelect) {
    formSelect.innerHTML = `<option value="">Select Category</option>${optionsHtml}`;
  }
  if (filterSelect) {
    filterSelect.innerHTML = `<option value="">All Categories</option>${optionsHtml}`;
  }
}

function renderProductsTable(list) {
  const tbody = document.getElementById("productsTableBody");
  if (!tbody) return;

  const safeList = Array.isArray(list) ? list : [];
  updateProductBadge(safeList.length);

  if (safeList.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No apparel items found.</td></tr>';
    return;
  }

  tbody.innerHTML = safeList
    .map((p) => {
      const id = Number(p.id);
      const stock = Number(p.stock_quantity ?? 0);
      const threshold = Number(p.low_stock_threshold ?? 5);
      const isLow = stock <= threshold;
      const statusBadge = isLow
        ? '<span class="badge badge-warning">Low Stock</span>'
        : '<span class="badge badge-success">In Stock</span>';

      return `
        <tr>
          <td class="cell-muted">${id}</td>
          <td class="cell-strong">${escapeProdHtml(p.name)}</td>
          <td><code class="sku-code">${escapeProdHtml(p.sku)}</code></td>
          <td class="cell-muted">${escapeProdHtml(p.category_name || "-")}</td>
          <td class="cell-strong">$${Number(p.unit_price ?? 0).toFixed(2)}</td>
          <td class="cell-strong">${stock}</td>
          <td>${statusBadge}</td>
          <td class="text-end">
            <div class="action-group">
              <button type="button" class="btn btn-sm btn-ghost" onclick="startEditProduct(${id})">Edit</button>
              <button type="button" class="btn btn-sm btn-danger-ghost" onclick="deleteProduct(${id})">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function resetProductForm() {
  editingProductId = null;
  const form = document.getElementById("productForm");
  if (form) form.reset();
  const thresholdInput = document.getElementById("productThreshold");
  if (thresholdInput) thresholdInput.value = "5";
  const titleEl = document.getElementById("productFormTitle");
  if (titleEl) titleEl.textContent = "Add Apparel Item";
  const submitBtn = document.getElementById("productSubmitBtn");
  if (submitBtn) submitBtn.textContent = "Save Item";
}

function startEditProduct(id) {
  const prod = productsCache.find((p) => Number(p.id) === Number(id));
  if (!prod) return;

  editingProductId = Number(prod.id);
  const nameInput = document.getElementById("productName");
  const skuInput = document.getElementById("productSku");
  const catSelect = document.getElementById("productCategory");
  const priceInput = document.getElementById("productPrice");
  const stockInput = document.getElementById("productStock");
  const thresholdInput = document.getElementById("productThreshold");

  if (nameInput) nameInput.value = prod.name || "";
  if (skuInput) skuInput.value = prod.sku || "";
  if (catSelect) catSelect.value = String(prod.category_id || "");
  if (priceInput) priceInput.value = prod.unit_price ?? "";
  if (stockInput) stockInput.value = prod.stock_quantity ?? 0;
  if (thresholdInput) thresholdInput.value = prod.low_stock_threshold ?? 5;

  const titleEl = document.getElementById("productFormTitle");
  if (titleEl) titleEl.textContent = `Edit Item #${prod.id}`;
  const submitBtn = document.getElementById("productSubmitBtn");
  if (submitBtn) submitBtn.textContent = "Update Item";
  if (nameInput) nameInput.focus();
}

async function loadProductCategories() {
  try {
    const res = await apiGet("categories.php");
    const cats = Array.isArray(res.categories) && res.categories.length > 0 ? res.categories : DEMO_CLOTHING_CATEGORIES;
    populateCategorySelects(cats);
  } catch (_) {
    populateCategorySelects(DEMO_CLOTHING_CATEGORIES);
  }
}

async function loadProducts() {
  setProdAlert("");
  const catId = document.getElementById("filterCategory")?.value || "";
  const search = document.getElementById("filterSearch")?.value.trim() || "";
  const lowStock = document.getElementById("filterLowStock")?.checked ? "1" : "";

  const params = new URLSearchParams();
  if (catId) params.set("category_id", catId);
  if (search) params.set("search", search);
  if (lowStock) params.set("low_stock", lowStock);

  const query = params.toString() ? `products.php?${params.toString()}` : "products.php";

  try {
    const res = await apiGet(query);
    productsCache = Array.isArray(res.products) ? res.products : [];
    renderProductsTable(productsCache);
  } catch (err) {
    productsCache = [...DEMO_CLOTHING_PRODUCTS];
    renderProductsTable(productsCache);
    setProdAlert(`Showing preview apparel items (${err.message}).`, "warning");
  }
}

async function deleteProduct(id) {
  if (!confirm("Delete this apparel item?")) return;
  setProdAlert("");
  try {
    await apiDelete(`products.php?id=${encodeURIComponent(id)}`);
    setProdAlert("Product deleted.", "success");
    if (Number(editingProductId) === Number(id)) {
      resetProductForm();
    }
    await loadProducts();
  } catch (err) {
    setProdAlert(err.message, "danger");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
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

  await loadProductCategories();
  await loadProducts();

  const form = document.getElementById("productForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setProdAlert("");

      const payload = {
        name: document.getElementById("productName")?.value.trim() || "",
        sku: document.getElementById("productSku")?.value.trim() || "",
        category_id: Number(document.getElementById("productCategory")?.value || 0),
        unit_price: Number(document.getElementById("productPrice")?.value ?? -1),
        stock_quantity: Number(document.getElementById("productStock")?.value ?? 0),
        low_stock_threshold: Number(document.getElementById("productThreshold")?.value ?? 5),
      };

      if (!payload.name || !payload.sku || payload.category_id <= 0 || payload.unit_price < 0) {
        setProdAlert("Please fill in item name, SKU, category, and a valid price.", "danger");
        return;
      }

      try {
        if (editingProductId) {
          await apiPut("products.php", { id: editingProductId, ...payload });
          setProdAlert("Apparel item updated successfully.", "success");
        } else {
          await apiPost("products.php", payload);
          setProdAlert("Apparel item added successfully.", "success");
        }
        resetProductForm();
        await loadProducts();
      } catch (err) {
        setProdAlert(err.message, "danger");
      }
    });
  }

  document.getElementById("productCancelBtn")?.addEventListener("click", resetProductForm);
  document.getElementById("filterCategory")?.addEventListener("change", loadProducts);
  document.getElementById("filterSearch")?.addEventListener("input", loadProducts);
  document.getElementById("filterLowStock")?.addEventListener("change", loadProducts);
});