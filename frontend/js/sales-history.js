(function () {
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

  let allSales = [];
  let filteredSales = [];

  const searchInput = document.getElementById("historySearchInput");
  const dateFilter = document.getElementById("historyDateFilter");
  const salesHistoryBody = document.getElementById("salesHistoryBody");
  const historyNotice = document.getElementById("historyNotice");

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

  function isSameDay(dateStr, refDate) {
    const d = new Date(String(dateStr).replace(" ", "T"));
    if (isNaN(d.getTime())) return false;
    return (
      d.getFullYear() === refDate.getFullYear() &&
      d.getMonth() === refDate.getMonth() &&
      d.getDate() === refDate.getDate()
    );
  }

  function isWithinDays(dateStr, days) {
    const d = new Date(String(dateStr).replace(" ", "T"));
    if (isNaN(d.getTime())) return false;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    cutoff.setHours(0, 0, 0, 0);
    return d >= cutoff;
  }

  function updateKpis(list) {
    const now = new Date();
    const totalCount = list.length;
    const totalRevenue = list.reduce(function (sum, s) {
      return sum + Number(s.total_amount || 0);
    }, 0);
    const todayRevenue = list.reduce(function (sum, s) {
      return isSameDay(s.created_at, now) ? sum + Number(s.total_amount || 0) : sum;
    }, 0);
    const avgOrder = totalCount > 0 ? totalRevenue / totalCount : 0;

    document.getElementById("kpiTotalSales").textContent = String(totalCount);
    document.getElementById("kpiTotalRevenue").textContent = formatMoney(totalRevenue);
    document.getElementById("kpiTodayRevenue").textContent = formatMoney(todayRevenue);
    document.getElementById("kpiAvgOrder").textContent = formatMoney(avgOrder);
  }

  function renderHistory() {
    const q = searchInput.value.trim().toLowerCase();
    const range = dateFilter.value;
    const now = new Date();

    filteredSales = allSales.filter(function (sale) {
      const invoiceCode = formatInvoiceCode(sale.id).toLowerCase();
      const matchesSearch =
        !q ||
        invoiceCode.includes(q) ||
        String(sale.id).includes(q) ||
        String(sale.customer_name || "Walk-in Customer").toLowerCase().includes(q) ||
        String(sale.created_by_name || "").toLowerCase().includes(q);

      let matchesDate = true;
      if (range === "today") {
        matchesDate = isSameDay(sale.created_at, now);
      } else if (range === "week") {
        matchesDate = isWithinDays(sale.created_at, 7);
      }

      return matchesSearch && matchesDate;
    });

    updateKpis(filteredSales);

    if (!filteredSales.length) {
      salesHistoryBody.innerHTML =
        '<tr><td colspan="7" class="empty-state">No sales match your current filter.</td></tr>';
      return;
    }

    salesHistoryBody.innerHTML = filteredSales
      .map(function (sale) {
        return (
          "<tr>" +
            '<td><span class="invoice-code">' + escapeHtml(formatInvoiceCode(sale.id)) + "</span></td>" +
            "<td>" + escapeHtml(sale.customer_name || "Walk-in Customer") + "</td>" +
            "<td>" + escapeHtml(sale.created_by_name || "Staff") + "</td>" +
            "<td>" + Number(sale.total_items || 0) + "</td>" +
            '<td><span class="invoice-amount">' + formatMoney(sale.total_amount) + "</span></td>" +
            '<td class="cell-muted">' + escapeHtml(sale.created_at || "-") + "</td>" +
            '<td><button type="button" class="btn btn-ghost btn-sm" data-view-sale="' + sale.id + '">View Invoice</button></td>' +
          "</tr>"
        );
      })
      .join("");
  }

  function openInvoiceModal(sale) {
    invoiceModalTitle.textContent = "Invoice " + formatInvoiceCode(sale.id);
    const items = Array.isArray(sale.items) ? sale.items : [];

    const rowsHtml = items.length
      ? items
          .map(function (it) {
            return (
              "<tr>" +
                '<td><span class="cell-strong">' + escapeHtml(it.product_name) + '</span><div class="invoice-sku">' + escapeHtml(it.sku) + "</div></td>" +
                "<td>" + Number(it.quantity) + "</td>" +
                "<td>" + formatMoney(it.unit_price) + "</td>" +
                '<td><span class="invoice-amount">' + formatMoney(it.subtotal) + "</span></td>" +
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
    invoiceModalTitle.textContent = "Invoice " + formatInvoiceCode(saleId);
    invoiceModalBody.innerHTML = '<div class="empty-state">Loading invoice details...</div>';
    invoiceModal.classList.add("open");

    try {
      const res = await apiGet("sales.php?id=" + encodeURIComponent(saleId));
      if (res && res.sale) {
        openInvoiceModal(res.sale);
      } else {
        invoiceModalBody.innerHTML = '<div class="empty-state">Invoice not found.</div>';
      }
    } catch (err) {
      invoiceModalBody.innerHTML = '<div class="empty-state">Failed to load invoice: ' + escapeHtml(err.message) + "</div>";
    }
  }

  salesHistoryBody.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-view-sale]");
    if (!btn) return;
    viewSaleInvoice(Number(btn.getAttribute("data-view-sale")));
  });

  function escapeCsv(val) {
    const str = String(val == null ? "" : val);
    return '"' + str.replace(/"/g, '""') + '"';
  }

  function exportFilteredSalesCsv() {
    if (!filteredSales.length) {
      alert("No sales records to export.");
      return;
    }
    const headers = ["Invoice", "Customer", "Cashier", "Line Items", "Total Amount", "Date"];
    const rows = filteredSales.map(function (s) {
      return [
        escapeCsv(formatInvoiceCode(s.id)),
        escapeCsv(s.customer_name || "Walk-in Customer"),
        escapeCsv(s.created_by_name || "Staff"),
        Number(s.total_items || 0),
        Number(s.total_amount || 0).toFixed(2),
        escapeCsv(s.created_at || ""),
      ].join(",");
    });
    const csvContent = [headers.join(",")].concat(rows).join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "stockpilot-sales-history.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  searchInput.addEventListener("input", renderHistory);
  dateFilter.addEventListener("change", renderHistory);
  document.getElementById("refreshHistoryBtn").addEventListener("click", loadSalesHistory);
  document.getElementById("exportCsvBtn").addEventListener("click", exportFilteredSalesCsv);

  document.getElementById("closeInvoiceModal").addEventListener("click", closeInvoiceModal);
  document.getElementById("doneInvoiceBtn").addEventListener("click", closeInvoiceModal);
  document.getElementById("printInvoiceBtn").addEventListener("click", function () {
    window.print();
  });
  invoiceModal.addEventListener("click", function (e) {
    if (e.target === invoiceModal) closeInvoiceModal();
  });

  async function loadSalesHistory() {
    try {
      const res = await apiGet("sales.php");
      allSales = Array.isArray(res.sales) ? res.sales : [];
      historyNotice.classList.remove("show");
    } catch (_) {
      allSales = [];
      historyNotice.classList.add("show");
    }
    renderHistory();
  }

  loadSalesHistory();
})();