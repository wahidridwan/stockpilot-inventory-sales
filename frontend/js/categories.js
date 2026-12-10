const DEMO_CATEGORIES = [
  { id: 1, name: "T-Shirts", description: "Everyday cotton and graphic t-shirts", product_count: 2 },
  { id: 2, name: "Shirts", description: "Casual and formal button-down shirts", product_count: 1 },
  { id: 3, name: "Hoodies & Sweatshirts", description: "Fleece hoodies and pullovers", product_count: 1 },
  { id: 4, name: "Jeans & Trousers", description: "Denim jeans, chinos, and formal pants", product_count: 2 },
];

let categoriesCache = [];
let editingCategoryId = null;

function escapeCatHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setCatAlert(message, type = "info") {
  const el = document.getElementById("categoryAlert");
  if (!el) return;
  if (!message) {
    el.className = "alert-banner hidden";
    el.textContent = "";
    return;
  }
  el.className = `alert-banner alert-${type}`;
  el.textContent = message;
}

function updateCategoryBadge(count) {
  const badge = document.getElementById("categoryCountBadge");
  if (!badge) return;
  const n = Number(count || 0);
  badge.textContent = `${n} ${n === 1 ? "category" : "categories"}`;
}

function renderCategoriesTable(list) {
  const tbody = document.getElementById("categoriesTableBody");
  if (!tbody) return;

  const safeList = Array.isArray(list) ? list : [];
  updateCategoryBadge(safeList.length);

  if (safeList.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No clothing categories found.</td></tr>';
    return;
  }

  tbody.innerHTML = safeList
    .map((cat) => {
      const id = Number(cat.id);
      const count = Number(cat.product_count ?? 0);
      return `
        <tr>
          <td class="cell-muted">${id}</td>
          <td class="cell-strong">${escapeCatHtml(cat.name)}</td>
          <td class="cell-muted">${escapeCatHtml(cat.description || "-")}</td>
          <td><span class="badge badge-neutral">${count}</span></td>
          <td class="text-end">
            <div class="action-group">
              <button type="button" class="btn btn-sm btn-ghost" onclick="startEditCategory(${id})">Edit</button>
              <button type="button" class="btn btn-sm btn-danger-ghost" onclick="deleteCategory(${id})">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function filterCategories() {
  const input = document.getElementById("categorySearchInput");
  const query = input ? input.value.trim().toLowerCase() : "";
  if (!query) {
    renderCategoriesTable(categoriesCache);
    return;
  }
  const filtered = categoriesCache.filter((cat) => {
    const name = String(cat.name || "").toLowerCase();
    const desc = String(cat.description || "").toLowerCase();
    return name.includes(query) || desc.includes(query);
  });
  renderCategoriesTable(filtered);
}

function resetCategoryForm() {
  editingCategoryId = null;
  const form = document.getElementById("categoryForm");
  if (form) form.reset();
  const titleEl = document.getElementById("categoryFormTitle");
  if (titleEl) titleEl.textContent = "Add Clothing Category";
  const submitBtn = document.getElementById("categorySubmitBtn");
  if (submitBtn) submitBtn.textContent = "Save Category";
}

function startEditCategory(id) {
  const cat = categoriesCache.find((c) => Number(c.id) === Number(id));
  if (!cat) return;

  editingCategoryId = Number(cat.id);
  const nameInput = document.getElementById("categoryName");
  const descInput = document.getElementById("categoryDescription");
  if (nameInput) nameInput.value = cat.name || "";
  if (descInput) descInput.value = cat.description || "";

  const titleEl = document.getElementById("categoryFormTitle");
  if (titleEl) titleEl.textContent = `Edit Category #${cat.id}`;
  const submitBtn = document.getElementById("categorySubmitBtn");
  if (submitBtn) submitBtn.textContent = "Update Category";
  if (nameInput) nameInput.focus();
}

async function loadCategories() {
  setCatAlert("");
  try {
    const res = await apiGet("categories.php");
    categoriesCache = Array.isArray(res.categories) ? res.categories : [];
    filterCategories();
  } catch (err) {
    categoriesCache = [...DEMO_CATEGORIES];
    filterCategories();
    setCatAlert(`Showing preview categories (${err.message}).`, "warning");
  }
}

async function deleteCategory(id) {
  if (!confirm("Delete this clothing category?")) return;
  setCatAlert("");
  try {
    await apiDelete(`categories.php?id=${encodeURIComponent(id)}`);
    setCatAlert("Category deleted.", "success");
    if (Number(editingCategoryId) === Number(id)) {
      resetCategoryForm();
    }
    await loadCategories();
  } catch (err) {
    setCatAlert(err.message, "danger");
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

  const searchInput = document.getElementById("categorySearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", filterCategories);
  }

  const form = document.getElementById("categoryForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setCatAlert("");

      const nameInput = document.getElementById("categoryName");
      const descInput = document.getElementById("categoryDescription");
      const name = nameInput ? nameInput.value.trim() : "";
      const description = descInput ? descInput.value.trim() : "";

      if (!name) {
        setCatAlert("Category name is required.", "danger");
        return;
      }

      try {
        if (editingCategoryId) {
          await apiPut("categories.php", {
            id: editingCategoryId,
            name,
            description,
          });
          setCatAlert("Category updated successfully.", "success");
        } else {
          await apiPost("categories.php", {
            name,
            description,
          });
          setCatAlert("Category created successfully.", "success");
        }
        resetCategoryForm();
        await loadCategories();
      } catch (err) {
        setCatAlert(err.message, "danger");
      }
    });
  }

  const cancelBtn = document.getElementById("categoryCancelBtn");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", resetCategoryForm);
  }

  loadCategories();
});