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

  // Session display & sign out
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
  let categories = [];

  const DEMO_CATEGORIES = [
    { id: 1, name: "Electronics", description: "Keyboards, displays, and smart hardware", product_count: 8 },
    { id: 2, name: "Accessories", description: "Cables, hubs, mice, and adapters", product_count: 9 },
    { id: 3, name: "Office", description: "Desks, ergonomic seating, and workspace gear", product_count: 4 },
    { id: 4, name: "General", description: "Miscellaneous stock items", product_count: 4 },
  ];

  const tableBody = document.getElementById("categoriesTableBody");
  const searchInput = document.getElementById("searchCategoryInput");
  const previewNotice = document.getElementById("previewNotice");

  const modal = document.getElementById("categoryModal");
  const modalTitle = document.getElementById("categoryModalTitle");
  const categoryForm = document.getElementById("categoryForm");

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderCategories() {
    const q = searchInput.value.trim().toLowerCase();

    const filtered = categories.filter(function (cat) {
      return (
        !q ||
        String(cat.name || "").toLowerCase().includes(q) ||
        String(cat.description || "").toLowerCase().includes(q)
      );
    });

    if (!filtered.length) {
      tableBody.innerHTML = '<tr><td colspan="4" class="empty-state">No categories found.</td></tr>';
      return;
    }

    tableBody.innerHTML = filtered
      .map(function (cat) {
        const count = Number(cat.product_count ?? cat.products_count ?? 0);
        return (
          "<tr>" +
            "<td><strong>" + escapeHtml(cat.name) + "</strong></td>" +
            "<td>" + escapeHtml(cat.description || "—") + "</td>" +
            '<td><span class="badge badge-success">' + count + " items</span></td>" +
            "<td>" +
              '<div class="action-group">' +
                '<button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="' + cat.id + '">Edit</button>' +
                '<button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete" data-id="' + cat.id + '">Delete</button>' +
              "</div>" +
            "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function openModal(category) {
    categoryForm.reset();
    if (category) {
      modalTitle.textContent = "Edit Category";
      document.getElementById("categoryId").value = category.id;
      document.getElementById("categoryName").value = category.name || "";
      document.getElementById("categoryDescription").value = category.description || "";
    } else {
      modalTitle.textContent = "Add Category";
      document.getElementById("categoryId").value = "";
    }
    modal.classList.add("open");
  }

  function closeModal() {
    modal.classList.remove("open");
  }

  document.getElementById("addCategoryBtn").addEventListener("click", function () {
    openModal(null);
  });
  document.getElementById("closeCategoryModalBtn").addEventListener("click", closeModal);
  document.getElementById("cancelCategoryModalBtn").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) {
    if (e.target === modal) closeModal();
  });

  searchInput.addEventListener("input", renderCategories);

  tableBody.addEventListener("click", async function (e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-action");
    const id = Number(btn.getAttribute("data-id"));
    const item = categories.find(function (c) {
      return Number(c.id) === id;
    });
    if (!item) return;

    if (action === "edit") {
      openModal(item);
    } else if (action === "delete") {
      if (!confirm('Delete category "' + item.name + '"?')) return;
      if (!isPreviewMode) {
        try {
          await apiDelete("categories.php?id=" + encodeURIComponent(id));
        } catch (err) {
          alert(err.message);
          return;
        }
      }
      categories = categories.filter(function (c) {
        return Number(c.id) !== id;
      });
      renderCategories();
    }
  });

  categoryForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const idVal = document.getElementById("categoryId").value;
    const payload = {
      name: document.getElementById("categoryName").value.trim(),
      description: document.getElementById("categoryDescription").value.trim(),
    };

    if (!payload.name) {
      alert("Please enter a category name.");
      return;
    }

    if (idVal) {
      payload.id = Number(idVal);
      if (!isPreviewMode) {
        try {
          await apiPut("categories.php", payload);
        } catch (err) {
          alert(err.message);
          return;
        }
      }
      categories = categories.map(function (c) {
        return Number(c.id) === Number(idVal) ? Object.assign({}, c, payload) : c;
      });
    } else {
      payload.product_count = 0;
      if (!isPreviewMode) {
        try {
          const res = await apiPost("categories.php", payload);
          payload.id = (res && res.id) || (res.data && res.data.id) || Date.now();
        } catch (err) {
          alert(err.message);
          return;
        }
      } else {
        payload.id = Date.now();
      }
      categories.unshift(payload);
    }

    closeModal();
    renderCategories();
  });

  async function loadCategories() {
    try {
      const res = await apiGet("categories.php");
      const list = Array.isArray(res) ? res : Array.isArray(res.data) ? res.data : [];
      categories = list.map(function (c, idx) {
        if (typeof c === "string") {
          return { id: idx + 1, name: c, description: "", product_count: 0 };
        }
        return c;
      });
      isPreviewMode = false;
      previewNotice.classList.remove("show");
    } catch (_) {
      categories = DEMO_CATEGORIES.slice();
      isPreviewMode = true;
      previewNotice.classList.add("show");
    }

    renderCategories();
  }

  loadCategories();
})();