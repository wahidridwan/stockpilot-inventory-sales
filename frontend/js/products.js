(function () {
  // Sidebar drawer controls
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");

  document.getElementById("openSidebarBtn").addEventListener("click", function () {
    sidebar.classList.add("open");
    overlay.classList.add("show");
  });

  function closeSidebar() {
    sidebar.classList.remove("open");
    overlay.classList.remove("show");
  }

  document.getElementById("closeSidebarBtn").addEventListener("click", closeSidebar);
  overlay.addEventListener("click", closeSidebar);

  // User session display & sign out
  try {
    const rawUser = localStorage.getItem("stockpilot_user");
    if (rawUser) {
      const user = JSON.parse(rawUser);
      if (user && user.name) document.getElementById("userName").textContent = user.name;
      if (user && user.role) document.getElementById("userRole").textContent = user.role;
    }
  } catch (_) {}

  document.getElementById("logoutBtn").addEventListener("click", function () {
    localStorage.removeItem("stockpilot_user");
    window.location.href = "index.html";
  });

  // State
  let isPreviewMode = false;
  let products = [];
  let categories = [
    { id: 1, name: "Electronics" },
    { id: 2, name: "Stationery" },
    { id: 3, name: "Groceries" },
  ];

  const DEMO_PRODUCTS = [
    {
      id: 1,
      sku: "PRD-1001",
      name: "Mechanical Keyboard",
      category: "Electronics",
      price: 79.00,
      stock_qty: 18,
      reorder_level: 5,
      description: "Tactile wireless keyboard",
    },
    {
      id: 2,
      sku: "PRD-1002",
      name: "USB-C Multiport Hub",
      category: "Accessories",
      price: 34.50,
      stock_qty: 2,
      reorder_level: 5,
      description: "7-in-1 aluminum hub",
    },
    {
      id: 3,
      sku: "PRD-1003",
      name: "Ergonomic Office Chair",
      category: "Office",
      price: 199.00,
      stock_qty: 9,
      reorder_level: 3,
      description: "Mesh lumbar support",
    },
    {
      id: 4,
      sku: "PRD-1004",
      name: "Wireless Mouse",
      category: "Accessories",
      price: 24.99,
      stock_qty: 0,
      reorder_level: 5,
      description: "Silent click optical mouse",
    },
  ];

  const tableBody = document.getElementById("productsTableBody");
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const previewNotice = document.getElementById("previewNotice");

  // Modal elements
  const modal = document.getElementById("productModal");
  const modalTitle = document.getElementById("modalTitle");
  const productForm = document.getElementById("productForm");

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatPrice(val) {
    return "$" + Number(val || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function populateCategorySelects() {
    const currentFilter = categoryFilter.value;
    categoryFilter.innerHTML =
      '<option value="">All Categories</option>' +
      categories
        .map(function (c) {
          return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + "</option>";
        })
        .join("");
    categoryFilter.value = currentFilter;

    const formCat = document.getElementById("productCategory");
    formCat.innerHTML = categories
      .map(function (c) {
        return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + "</option>";
      })
      .join("");
  }

  function getStatusBadge(stockQty, reorderLevel) {
    const qty = Number(stockQty ?? 0);
    const threshold = Number(reorderLevel ?? 5);
    if (qty <= 0) {
      return '<span class="badge badge-danger">Out of Stock</span>';
    }
    if (qty <= threshold) {
      return '<span class="badge badge-warning">Low Stock</span>';
    }
    return '<span class="badge badge-success">In Stock</span>';
  }

  function renderProducts() {
    const q = searchInput.value.trim().toLowerCase();
    const cat = categoryFilter.value;

    const filtered = products.filter(function (item) {
      const matchesQuery =
        !q ||
        String(item.name || "").toLowerCase().includes(q) ||
        String(item.sku || "").toLowerCase().includes(q);
      const matchesCategory = !cat || String(item.category_id || "") === String(cat);
      return matchesQuery && matchesCategory;
    });

    if (!filtered.length) {
      tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">No matching products found.</td></tr>';
      return;
    }

    tableBody.innerHTML = filtered
      .map(function (item) {
        const qty = Number(item.stock_quantity ?? item.stock_qty ?? item.stock ?? 0);
        const price = item.unit_price ?? item.price ?? 0;
        const threshold = item.low_stock_threshold ?? item.reorder_level ?? 5;
        const catName = item.category_name || item.category || "General";
        return (
          "<tr>" +
            "<td><strong>" + escapeHtml(item.sku) + "</strong></td>" +
            "<td>" + escapeHtml(item.name) + "</td>" +
            "<td>" + escapeHtml(catName) + "</td>" +
            "<td>" + formatPrice(price) + "</td>" +
            "<td>" + qty + "</td>" +
            "<td>" + getStatusBadge(qty, threshold) + "</td>" +
            "<td>" +
              '<div class="action-group">' +
                '<button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="' + item.id + '">Edit</button>' +
                '<button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete" data-id="' + item.id + '">Delete</button>' +
              "</div>" +
            "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function openModal(product) {
    productForm.reset();
    if (product) {
      modalTitle.textContent = "Edit Product";
      document.getElementById("productId").value = product.id;
      document.getElementById("productName").value = product.name || "";
      document.getElementById("productSku").value = product.sku || "";
      document.getElementById("productCategory").value = String(product.category_id || (categories[0] && categories[0].id) || "");
      document.getElementById("productPrice").value = product.unit_price ?? product.price ?? 0;
      document.getElementById("productStock").value = product.stock_quantity ?? product.stock_qty ?? product.stock ?? 0;
      document.getElementById("productReorder").value = product.low_stock_threshold ?? product.reorder_level ?? 5;
      document.getElementById("productDescription").value = product.description || "";
    } else {
      modalTitle.textContent = "Add Product";
      document.getElementById("productId").value = "";
      document.getElementById("productReorder").value = 5;
    }
    modal.classList.add("open");
  }

  function closeModal() {
    modal.classList.remove("open");
  }

  document.getElementById("addProductBtn").addEventListener("click", function () {
    openModal(null);
  });
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  document.getElementById("cancelModalBtn").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) {
    if (e.target === modal) closeModal();
  });

  searchInput.addEventListener("input", renderProducts);
  categoryFilter.addEventListener("change", renderProducts);

  tableBody.addEventListener("click", async function (e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-action");
    const id = Number(btn.getAttribute("data-id"));
    const item = products.find(function (p) {
      return Number(p.id) === id;
    });
    if (!item) return;

    if (action === "edit") {
      openModal(item);
    } else if (action === "delete") {
      if (!confirm('Delete "' + item.name + '"?')) return;
      if (!isPreviewMode) {
        try {
          await apiDelete("products.php?id=" + encodeURIComponent(id));
        } catch (err) {
          alert(err.message);
          return;
        }
      }
      products = products.filter(function (p) {
        return Number(p.id) !== id;
      });
      renderProducts();
    }
  });

  productForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const idVal = document.getElementById("productId").value;
    const categoryId = Number(document.getElementById("productCategory").value);
    const payload = {
      category_id: categoryId,
      name: document.getElementById("productName").value.trim(),
      sku: document.getElementById("productSku").value.trim(),
      unit_price: Number(document.getElementById("productPrice").value),
      stock_quantity: Number(document.getElementById("productStock").value),
      low_stock_threshold: Number(document.getElementById("productReorder").value || 5),
    };

    if (
      !payload.category_id ||
      !payload.name ||
      !payload.sku ||
      Number.isNaN(payload.unit_price) ||
      payload.unit_price < 0 ||
      Number.isNaN(payload.stock_quantity)
    ) {
      alert("Please complete all required fields with valid values.");
      return;
    }

    if (idVal) {
      payload.id = Number(idVal);
      if (!isPreviewMode) {
        try {
          await apiPut("products.php", payload);
          await loadData();
          closeModal();
          return;
        } catch (err) {
          alert(err.message);
          return;
        }
      }
      products = products.map(function (p) {
        return Number(p.id) === Number(idVal) ? Object.assign({}, p, payload) : p;
      });
    } else {
      if (!isPreviewMode) {
        try {
          await apiPost("products.php", payload);
          await loadData();
          closeModal();
          return;
        } catch (err) {
          alert(err.message);
          return;
        }
      } else {
        payload.id = Date.now();
      }
      products.unshift(payload);
    }

    closeModal();
    renderProducts();
  });

  async function loadData() {
    try {
      const catRes = await apiGet("categories.php").catch(function () {
        return null;
      });
      const rawCats = catRes && (catRes.categories || catRes.data || catRes);
      if (Array.isArray(rawCats) && rawCats.length) {
        categories = rawCats.map(function (c, idx) {
          return typeof c === "string" ? { id: idx + 1, name: c } : c;
        });
      }
    } catch (_) {}

    populateCategorySelects();

    try {
      const res = await apiGet("products.php");
      const list = Array.isArray(res) ? res : Array.isArray(res.products) ? res.products : Array.isArray(res.data) ? res.data : [];
      products = list;
      isPreviewMode = false;
      previewNotice.classList.remove("show");
    } catch (_) {
      products = DEMO_PRODUCTS.slice();
      isPreviewMode = true;
      previewNotice.classList.add("show");
    }

    renderProducts();
  }

  loadData();
})();