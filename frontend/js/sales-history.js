(function () {
  let allSales = [];
  let filteredSales = [];

  const searchInput = document.getElementById("historySearchInput");
  const dateFilter = document.getElementById("historyDateFilter");
  const salesHistoryBody = document.getElementById("salesHistoryBody");
  const historyAlert = document.getElementById("historyAlert");

  const invoiceModalEl = document.getElementById("invoiceModal");
  const invoiceModal = new bootstrap.Modal(invoiceModalEl);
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
        '<tr><td colspan="7" class="text-center text-muted py-4">No sales match your current filter.</td></tr>';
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
<<<<<<< HEAD
            '<td><span class="invoice-amount">' + formatMoney(sale.total_amount) + "</span></td>" +
            '<td class="cell-muted">' + escapeHtml(sale.created_at || "-") + "</td>" +
            '<td><button type="button" class="btn btn-ghost btn-sm" data-view-sale="' + sale.id + '">View Invoice</button></td>' +
=======
            "<td><strong>" + formatMoney(sale.total_amount) + "</strong></td>" +
            "<td>" + escapeHtml(sale.created_at || "-") + "</td>" +
            '<td class="text-end"><button type="button" class="btn btn-outline-primary btn-sm" data-view-sale="' + sale.id + '">View Invoice</button></td>' +
>>>>>>> 11759eefba359bc0178fe9b52dcb0734d861e8ad
          "</tr>"
        );
      })
      .join("");
  }

  function renderInvoiceModal(sale) {
    invoiceModalTitle.textContent = "Invoice " + formatInvoiceCode(sale.id);
    const items = Array.isArray(sale.items) ? sale.items : [];

    const rowsHtml = items.length
      ? items
          .map(function (it) {
            return (
              "<tr>" +
<<<<<<< HEAD
                '<td><span class="cell-strong">' + escapeHtml(it.product_name) + '</span><div class="invoice-sku">' + escapeHtml(it.sku) + "</div></td>" +
=======
                "<td><strong>" + escapeHtml(it.product_name) + '</strong><div class="text-muted small">' + escapeHtml(it.sku) + "</div></td>" +
>>>>>>> 11759eefba359bc0178fe9b52dcb0734d861e8ad
                "<td>" + Number(it.quantity) + "</td>" +
                "<td>" + formatMoney(it.unit_price) + "</td>" +
                '<td><span class="invoice-amount">' + formatMoney(it.subtotal) + "</span></td>" +
              "</tr>"
            );
          })
          .join("")
      : '<tr><td colspan="4" class="text-center text-muted py-3">No line items found.</td></tr>';

    invoiceModalBody.innerHTML =
      '<div class="row g-2 bg-light border rounded p-3 mb-3">' +
        '<div class="col-6"><div class="text-muted small">Customer</div><strong>' + escapeHtml(sale.customer_name || "Walk-in Customer") + "</strong></div>" +
        '<div class="col-6"><div class="text-muted small">Cashier</div><strong>' + escapeHtml(sale.created_by_name || "Staff") + "</strong></div>" +
        '<div class="col-6"><div class="text-muted small">Invoice ID</div><strong>' + escapeHtml(formatInvoiceCode(sale.id)) + "</strong></div>" +
        '<div class="col-6"><div class="text-muted small">Date &amp; Time</div><strong>' + escapeHtml(sale.created_at || "-") + "</strong></div>" +
      "</div>" +
      '<div class="table-responsive">' +
        '<table class="table table-sm align-middle mb-0">' +
          '<thead class="table-light"><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>' +
          "<tbody>" + rowsHtml + "</tbody>" +
        "</table>" +
      "</div>" +
      '<div class="d-flex justify-content-end align-items-center gap-3 border-top pt-3 mt-3 fs-5 fw-bold">' +
        "<span>Grand Total:</span>" +
        "<span>" + formatMoney(sale.total_amount) + "</span>" +
      "</div>";
  }

  async function viewSaleInvoice(saleId) {
    invoiceModalTitle.textContent = "Invoice " + formatInvoiceCode(saleId);
    invoiceModalBody.innerHTML = '<div class="text-center text-muted py-3">Loading invoice details...</div>';
    invoiceModal.show();

    try {
      const res = await apiGet("sales.php?id=" + encodeURIComponent(saleId));
      if (res && res.sale) {
        renderInvoiceModal(res.sale);
      } else {
        invoiceModalBody.innerHTML = '<div class="text-center text-muted py-3">Invoice not found.</div>';
      }
    } catch (err) {
      invoiceModalBody.innerHTML =
        '<div class="alert alert-danger mb-0">Failed to load invoice: ' + escapeHtml(err.message) + "</div>";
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
  document.getElementById("printInvoiceBtn").addEventListener("click", function () {
    window.print();
  });

  async function loadSalesHistory() {
    try {
      const res = await apiGet("sales.php");
      allSales = Array.isArray(res.sales) ? res.sales : [];
      historyAlert.classList.add("d-none");
    } catch (_) {
      allSales = [];
      historyAlert.classList.remove("d-none");
    }
    renderHistory();
  }

  loadSalesHistory();
})();