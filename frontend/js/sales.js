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

  let isPreviewMode = false;
  let products = [];
  let cart = [];
  let recentSales = [];

  const DEMO_PRODUCTS = [
    { id: 1, sku: "PRD-1001", name: "Mechanical Keyboard", category: "Electronics", price: 79.00, stock_qty: 18 },
    { id: 2, sku: "PRD-1002", name: "USB-C Multiport Hub", category: "Accessories", price: 34.50, stock_qty: 12 },
    { id: 3, sku: "PRD-1003", name: "Ergonomic Office Chair", category: "Office", price: 199.00, stock_qty: 9 },
    { id: 4, sku: "PRD-1004", name: "Wireless Mouse", category: "Accessories", price: 24.99, stock_qty: 22 },
  ];

  const DEMO_SALES = [
    { id: 1042, invoice: "INV-1042", customer: "Walk-in Customer", items_count: 2, total: 113.50, status: "Completed" },
    { id: 1041, invoice: "INV-1041", customer: "Apex Traders", items_count: 1, total: 199.00, status: "Completed" },
  ];

  const catalogList = document.getElementById("catalogList");
  const searchInput = document.getElementById("posSearchInput");
  const cartItemsEl = document.getElementById("cartItems");
  const recentSalesBody = document.getElementById("recentSalesBody");
  const previewNotice = document.getElementById("previewNotice");
  const checkoutFeedback = document.getElementById("checkoutFeedback");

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

  function setFeedback(msg, type) {
    checkoutFeedback.textContent = msg || "";
    checkoutFeedback.className = type ? "checkout-feedback " + type : "checkout-feedback";
  }

  function renderCatalog() {
    const q = searchInput.value.trim().toLowerCase();
    const list = products.filter(function (p) {
      return (
        !q ||
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.sku || "").toLowerCase().includes(q)
      );
    });

    if (!list.length) {
      catalogList.innerHTML = '<div class="empty-state">No products match your search.</div>';
      return;
    }

    catalogList.innerHTML = list
      .map(function (p) {
        const stock = Number(p.stock_qty ?? p.stock ?? 0);
        const disabled = stock <= 0 ? "disabled" : "";
        const stockText = stock <= 0 ? "Out of stock" : stock + " in stock";

        return (
          '<div class="catalog-item">' +
            '<div class="catalog-top">' +
              "<div>" +
                '<div class="catalog-name">' + escapeHtml(p.name) + "</div>" +
                '<div class="catalog-sku">' + escapeHtml(p.sku) + "</div>" +
              "</div>" +
              '<div class="catalog-price">' + formatMoney(p.price) + "</div>" +
            "</div>" +
            '<div class="catalog-bottom">' +
              '<span class="catalog-stock">' + stockText + "</span>" +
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
          const lineTotal = Number(entry.price) * Number(entry.qty);
          return (
            '<div class="cart-row">' +
              '<div class="cart-info">' +
                '<div class="cart-title">' + escapeHtml(entry.name) + "</div>" +
                '<div class="cart-sub">' + formatMoney(entry.price) + " each &bull; " + formatMoney(lineTotal) + "</div>" +
              "</div>" +
              '<div class="qty-controls">' +
                '<button type="button" class="qty-btn" data-qty-dec="' + entry.id + '">&minus;</button>' +
                '<span class="qty-val">' + entry.qty + "</span>" +
                '<button type="button" class="qty-btn" data-qty-inc="' + entry.id + '">+</button>' +
              "</div>" +
            "</div>"
          );
        })
        .join("");
    }

    const subtotal = cart.reduce(function (sum, item) {
      return sum + Number(item.price) * Number(item.qty);
    }, 0);
    const tax = subtotal * 0.05;
    const total = subtotal + tax;

    document.getElementById("cartSubtotal").textContent = formatMoney(subtotal);
    document.getElementById("cartTax").textContent = formatMoney(tax);
    document.getElementById("cartTotal").textContent = formatMoney(total);
  }

  function renderRecentSales() {
    if (!recentSales.length) {
      recentSalesBody.innerHTML = '<tr><td colspan="5" class="empty-state">No sales recorded yet.</td></tr>';
      return;
    }

    recentSalesBody.innerHTML = recentSales
      .map(function (sale) {
        return (
          "<tr>" +
            "<td><strong>" + escapeHtml(sale.invoice || ("#" + sale.id)) + "</strong></td>" +
            "<td>" + escapeHtml(sale.customer || "Walk-in Customer") + "</td>" +
            "<td>" + Number(sale.items_count || 1) + "</td>" +
            "<td>" + formatMoney(sale.total || sale.total_amount) + "</td>" +
            '<td><span class="badge badge-success">' + escapeHtml(sale.status || "Completed") + "</span></td>" +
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

    const maxStock = Number(product.stock_qty ?? product.stock ?? 0);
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
        id: product.id,
        name: product.name,
        price: Number(product.price),
        qty: 1,
        maxStock: maxStock,
      });
    }

    setFeedback("");
    renderCart();
  }

  catalogList.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-add-id]");
    if (!btn) return;
    addToCart(Number(btn.getAttribute("data-add-id")));
  });

  cartItemsEl.addEventListener("click", function (e) {
    const incBtn = e.target.closest("button[data-qty-inc]");
    const decBtn = e.target.closest("button[data-qty-dec]");

    if (incBtn) {
      const id = Number(incBtn.getAttribute("data-qty-inc"));
      const item = cart.find(function (c) { return Number(c.id) === id; });
      if (!item) return;
      if (item.qty >= item.maxStock) {
        setFeedback("Cannot exceed available stock.", "error");
        return;
      }
      item.qty += 1;
      setFeedback("");
      renderCart();
    } else if (decBtn) {
      const id = Number(decBtn.getAttribute("data-qty-dec"));
      const item = cart.find(function (c) { return Number(c.id) === id; });
      if (!item) return;
      if (item.qty > 1) {
        item.qty -= 1;
      } else {
        cart = cart.filter(function (c) { return Number(c.id) !== id; });
      }
      setFeedback("");
      renderCart();
    }
  });

  searchInput.addEventListener("input", renderCatalog);

  document.getElementById("clearCartBtn").addEventListener("click", function () {
    cart = [];
    setFeedback("");
    renderCart();
  });

  document.getElementById("completeSaleBtn").addEventListener("click", async function () {
    if (!cart.length) {
      setFeedback("Add at least one product to complete a sale.", "error");
      return;
    }

    const customerName = document.getElementById("customerName").value.trim() || "Walk-in Customer";
    const subtotal = cart.reduce(function (sum, item) {
      return sum + Number(item.price) * Number(item.qty);
    }, 0);
    const total = subtotal * 1.05;
    const totalItems = cart.reduce(function (sum, item) {
      return sum + Number(item.qty);
    }, 0);

    const payload = {
      customer: customerName,
      items: cart.map(function (c) {
        return { product_id: c.id, quantity: c.qty, price: c.price };
      }),
      total: Number(total.toFixed(2)),
    };

    if (!isPreviewMode) {
      try {
        await apiPost("sales.php", payload);
      } catch (err) {
        setFeedback(err.message, "error");
        return;
      }
    }

    // Deduct local stock display
    cart.forEach(function (c) {
      products = products.map(function (p) {
        if (Number(p.id) === Number(c.id)) {
          const current = Number(p.stock_qty ?? p.stock ?? 0);
          return Object.assign({}, p, { stock_qty: Math.max(0, current - c.qty) });
        }
        return p;
      });
    });

    const newSale = {
      id: Date.now(),
      invoice: "INV-" + Math.floor(1050 + Math.random() * 8900),
      customer: customerName,
      items_count: totalItems,
      total: total,
      status: "Completed",
    };

    recentSales.unshift(newSale);
    cart = [];
    document.getElementById("customerName").value = "";
    setFeedback("Sale recorded (" + newSale.invoice + ").", "success");

    renderCatalog();
    renderCart();
    renderRecentSales();
  });

  async function loadPosData() {
    try {
      const prodRes = await apiGet("products.php");
      const list = Array.isArray(prodRes) ? prodRes : Array.isArray(prodRes.data) ? prodRes.data : [];
      products = list;
      isPreviewMode = false;
      previewNotice.classList.remove("show");
    } catch (_) {
      products = DEMO_PRODUCTS.slice();
      isPreviewMode = true;
      previewNotice.classList.add("show");
    }

    try {
      const salesRes = await apiGet("sales.php");
      const sList = Array.isArray(salesRes) ? salesRes : Array.isArray(salesRes.data) ? salesRes.data : [];
      recentSales = sList;
    } catch (_) {
      recentSales = DEMO_SALES.slice();
    }

    renderCatalog();
    renderCart();
    renderRecentSales();
  }

  loadPosData();
})();