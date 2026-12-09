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

  // Active user session (defaults to id=1 seeded Admin User if opened directly)
  let currentUserId = 1;
  try {
    const rawUser = localStorage.getItem("stockpilot_user");
    if (rawUser) {
      const user = JSON.parse(rawUser);
      if (user && user.id) currentUserId = Number(user.id) || 1;
      if (user && user.name) document.getElementById("userName").textContent = user.name;
      if (user && user.role) document.getElementById("userRole").textContent = user.role;
    }
  } catch (_) {}

  document.getElementById("logoutBtn").addEventListener("click", function () {
    localStorage.removeItem("stockpilot_user");
    window.location.href = "index.html";
  });

  let isPreviewMode = false;
  let products = [];
  let categories = [];
  let cart = [];
  let recentSales = [];

  const catalogList = document.getElementById("catalogList");
  const searchInput = document.getElementById("posSearchInput");
  const categoryFilter = document.getElementById("posCategoryFilter");
  const cartItemsEl = document.getElementById("cartItems");
  const recentSalesBody = document.getElementById("recentSalesBody");
  const previewNotice = document.getElementById("previewNotice");
  const checkoutFeedback = document.getElementById("checkoutFeedback");

  const invoiceModal = document.getElementById("invoiceModal");
  const invoiceModalTitle = document.getElementById("invoiceModalTitle");
  const invoiceModalBody = document.getElementById("invoiceModalBody");

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatMoney(val) {
    return "$" + Number(val || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formatInvoiceCode(id) {
    return "INV-" + String(id).padStart(4, "0");
  }

  function setFeedback(msg, type) {
    checkoutFeedback.textContent = msg || "";
    checkoutFeedback.className = type ? "checkout-feedback " + type : "checkout-feedback";
  }

  function renderCategoryOptions() {
    const current = categoryFilter.value;
    const options = ['<option value="">All Categories</option>'];
    categories.forEach(function (cat) {
      options.push(
        '<option value="' + cat.id + '">' + escapeHtml(cat.name) + "</option>"
      );
    });
    categoryFilter.innerHTML = options.join("");
    categoryFilter.value = current;
  }

  function renderCatalog() {
    const q = searchInput.value.trim().toLowerCase();
    const catId = categoryFilter.value;

    const list = products.filter(function (p) {
      const matchesSearch =
        !q ||
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.sku || "").toLowerCase().includes(q);
      const matchesCategory = !catId || String(p.category_id) === String(catId);
      return matchesSearch && matchesCategory;
    });

    if (!list.length) {
      catalogList.innerHTML = '<div class="empty-state">No products match your filter.</div>';
      return;
    }

    catalogList.innerHTML = list
      .map(function (p) {
        const stock = Number(p.stock_quantity ?? 0);
        const threshold = Number(p.low_stock_threshold ?? 5);
        const disabled = stock <= 0 ? "disabled" : "";
        let stockClass = "catalog-stock";
        let stockText = stock + " in stock";

        if (stock <= 0) {
          stockClass += " out";
          stockText = "Out of stock";
        } else if (stock <= threshold) {
          stockClass += " low";
          stockText = "Low: " + stock + " left";
        }

        return (
          '<div class="catalog-item">' +
            '<div class="catalog-top">' +
              "<div>" +
                '<div class="catalog-name">' + escapeHtml(p.name) + "</div>" +
                '<div class="catalog-sku">' + escapeHtml(p.sku) + " &bull; " + escapeHtml(p.category_name || "") + "</div>" +
              "</div>" +
              '<div class="catalog-price">' + formatMoney(p.unit_price) + "</div>" +
            "</div>" +
            '<div class="catalog-bottom">' +
              '<span class="' + stockClass + '">' + stockText + "</span>" +
              '<button type="button" class="btn btn-primary btn-sm" data-add-id="' + p.id + '" ' + disabled + ">+ Add</button>" +
            "</div>" +
          "</div>"
        );
      })
      .join("");
  }

  function renderCart() {
    if (!cart.length) {
      cartItemsEl.innerHTML = '<div class="empty-state">Cart is empty. Select a product to start.</div>';
    } else {
      cartItemsEl.innerHTML = cart
        .map(function (entry) {
          const lineTotal = Number(entry.unit_price) * Number(entry.qty);
          return (
            '<div class="cart-row">' +
              '<div class="cart-info">' +
                '<div class="cart-title">' + escapeHtml(entry.name) + "</div>" +
                '<div class="cart-sub">' + formatMoney(entry.unit_price) + " &times; " + entry.qty + " = " + formatMoney(lineTotal) + "</div>" +
              "</div>" +
              '<div class="qty-controls">' +
                '<button type="button" class="qty-btn" data-qty-dec="' + entry.id + '" aria-label="Decrease quantity">&minus;</button>' +
                '<span class="qty-val">' + entry.qty + "</span>" +
                '<button type="button" class="qty-btn" data-qty-inc="' + entry.id + '" aria-label="Increase quantity">+</button>' +
                '<button type="button" class="qty-btn remove" data-qty-rem="' + entry.id + '" aria-label="Remove item">&times;</button>' +
              "</div>" +
            "</div>"
          );
        })
        .join("");
    }

    const totalQty = cart.reduce(function (sum, item) {
      return sum + Number(item.qty);
    }, 0);
    const total = cart.reduce(function (sum, item) {
      return sum + Number(item.unit_price) * Number(item.qty);
    }, 0);

    document.getElementById("cartItemCount").textContent = String(totalQty);
    document.getElementById("cartSubtotal").textContent = formatMoney(total);
    document.getElementById("cartTotal").textContent = formatMoney(total);
  }

  function renderRecentSales() {
    const slice = recentSales.slice(0, 8);
    if (!slice.length) {
      recentSalesBody.innerHTML = '<tr><td colspan="7" class="empty-state">No sales recorded yet.</td></tr>';
      return;
    }

    recentSalesBody.innerHTML = slice
      .map(function (sale) {
        return (
          "<tr>" +
            "<td><strong>" + escapeHtml(formatInvoiceCode(sale.id)) + "</strong></td>" +
            "<td>" + escapeHtml(sale.customer_name || "Walk-in Customer") + "</td>" +
            "<td>" + escapeHtml(sale.created_by_name || "Staff") + "</td>" +
            "<td>" + Number(sale.total_items || 0) + "</td>" +
            "<td><strong>" + formatMoney(sale.total_amount) + "</strong></td>" +
            "<td>" + escapeHtml(sale.created_at || "-") + "</td>" +
            '<td><button type="button" class="btn btn-ghost btn-sm" data-view-sale="' + sale.id + '">Invoice</button></td>' +
          "</tr>"
        );
      })
      .join("");
  }

  function addToCart(productId) {
    const product = products.find(function (p) {
      return Number(p.id) === Number(productId);
    });
    if (!product) return;

    const maxStock = Number(product.stock_quantity ?? 0);
    if (maxStock <= 0) return;

    const existing = cart.find(function (c) {
      return Number(c.id) === Number(productId);
    });

    if (existing) {
      if (existing.qty >= maxStock) {
        setFeedback("Reached available stock limit for " + product.name + ".", "error");
        return;
      }
      existing.qty += 1;
    } else {
      cart.push({
        id: Number(product.id),
        name: product.name,
        unit_price: Number(product.unit_price),
        qty: 1,
        maxStock: maxStock,
      });
    }

    setFeedback("");
    renderCart();
  }

  function openInvoiceModal(sale) {
    invoiceModalTitle.textContent = "Invoice " + formatInvoiceCode(sale.id);
    const items = Array.isArray(sale.items) ? sale.items : [];

    const rowsHtml = items.length
      ? items
          .map(function (it) {
            return (
              "<tr>" +
                "<td>" + escapeHtml(it.product_name) + '<div class="catalog-sku">' + escapeHtml(it.sku) + "</div></td>" +
                "<td>" + Number(it.quantity) + "</td>" +
                "<td>" + formatMoney(it.unit_price) + "</td>" +
                "<td><strong>" + formatMoney(it.subtotal) + "</strong></td>" +
              "</tr>"
            );
          })
          .join("")
      : '<tr><td colspan="4" class="empty-state">No line items found.</td></tr>';

    invoiceModalBody.innerHTML =
      '<div class="invoice-meta">' +
        '<div><span class="invoice-meta-label">Customer</span><strong>' + escapeHtml(sale.customer_name || "Walk-in Customer") + "</strong></div>" +
        '<div><span class="invoice-meta-label">Cashier</span><strong>' + escapeHtml(sale.created_by_name || "Staff") + "</strong></div>" +
        '<div><span class="invoice-meta-label">Invoice ID</span><strong>' + escapeHtml(formatInvoiceCode(sale.id)) + "</strong></div>" +
        '<div><span class="invoice-meta-label">Date &amp; Time</span><strong>' + escapeHtml(sale.created_at || "-") + "</strong></div>" +
      "</div>" +
      '<div class="table-wrap">' +
        '<table class="data-table">' +
          "<thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>" +
          "<tbody>" + rowsHtml + "</tbody>" +
        "</table>" +
      "</div>" +
      '<div class="invoice-total-row">' +
        "<span>Grand Total:</span>" +
        "<span>" + formatMoney(sale.total_amount) + "</span>" +
      "</div>";

    invoiceModal.classList.add("open");
  }

  function closeInvoiceModal() {
    invoiceModal.classList.remove("open");
  }

  async function viewSaleInvoice(saleId) {
    try {
      const res = await apiGet("sales.php?id=" + encodeURIComponent(saleId));
      if (res && res.sale) {
        openInvoiceModal(res.sale);
      }
    } catch (err) {
      setFeedback("Could not load invoice: " + err.message, "error");
    }
  }

  catalogList.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-add-id]");
    if (!btn) return;
    addToCart(Number(btn.getAttribute("data-add-id")));
  });

  cartItemsEl.addEventListener("click", function (e) {
    const incBtn = e.target.closest("button[data-qty-inc]");
    const decBtn = e.target.closest("button[data-qty-dec]");
    const remBtn = e.target.closest("button[data-qty-rem]");

    if (incBtn) {
      const id = Number(incBtn.getAttribute("data-qty-inc"));
      const item = cart.find(function (c) { return c.id === id; });
      if (!item) return;
      if (item.qty >= item.maxStock) {
        setFeedback("Cannot exceed available stock (" + item.maxStock + ").", "error");
        return;
      }
      item.qty += 1;
      setFeedback("");
      renderCart();
    } else if (decBtn) {
      const id = Number(decBtn.getAttribute("data-qty-dec"));
      const item = cart.find(function (c) { return c.id === id; });
      if (!item) return;
      if (item.qty > 1) {
        item.qty -= 1;
      } else {
        cart = cart.filter(function (c) { return c.id !== id; });
      }
      setFeedback("");
      renderCart();
    } else if (remBtn) {
      const id = Number(remBtn.getAttribute("data-qty-rem"));
      cart = cart.filter(function (c) { return c.id !== id; });
      setFeedback("");
      renderCart();
    }
  });

  recentSalesBody.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-view-sale]");
    if (!btn) return;
    viewSaleInvoice(Number(btn.getAttribute("data-view-sale")));
  });

  searchInput.addEventListener("input", renderCatalog);
  categoryFilter.addEventListener("change", renderCatalog);

  document.getElementById("clearCartBtn").addEventListener("click", function () {
    cart = [];
    setFeedback("");
    renderCart();
  });

  document.getElementById("closeInvoiceModal").addEventListener("click", closeInvoiceModal);
  document.getElementById("doneInvoiceBtn").addEventListener("click", closeInvoiceModal);
  document.getElementById("printInvoiceBtn").addEventListener("click", function () {
    window.print();
  });
  invoiceModal.addEventListener("click", function (e) {
    if (e.target === invoiceModal) closeInvoiceModal();
  });

  document.getElementById("completeSaleBtn").addEventListener("click", async function () {
    if (!cart.length) {
      setFeedback("Add at least one product to complete a sale.", "error");
      return;
    }

    const btn = document.getElementById("completeSaleBtn");
    const customerName = document.getElementById("customerName").value.trim() || "Walk-in Customer";

    const payload = {
      created_by: currentUserId,
      customer_name: customerName,
      items: cart.map(function (c) {
        return { product_id: c.id, quantity: c.qty };
      }),
    };

    if (isPreviewMode) {
      setFeedback("Cannot save sale while backend is offline.", "error");
      return;
    }

    btn.disabled = true;
    setFeedback("Processing sale...");

    try {
      const res = await apiPost("sales.php", payload);
      const createdId = res.sale_id;

      cart = [];
      document.getElementById("customerName").value = "";
      setFeedback("Sale completed (" + formatInvoiceCode(createdId) + ").", "success");

      await loadPosData();
      if (createdId) {
        await viewSaleInvoice(createdId);
      }
    } catch (err) {
      setFeedback(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  async function loadPosData() {
    try {
      const [prodRes, catRes, salesRes] = await Promise.all([
        apiGet("products.php"),
        apiGet("categories.php"),
        apiGet("sales.php"),
      ]);

      products = Array.isArray(prodRes.products) ? prodRes.products : [];
      categories = Array.isArray(catRes.categories) ? catRes.categories : [];
      recentSales = Array.isArray(salesRes.sales) ? salesRes.sales : [];

      isPreviewMode = false;
      previewNotice.classList.remove("show");
    } catch (_) {
      isPreviewMode = true;
      previewNotice.classList.add("show");
    }

    renderCategoryOptions();
    renderCatalog();
    renderCart();
    renderRecentSales();
  }

  loadPosData();
})();
