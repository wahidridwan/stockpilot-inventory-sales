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
    el.className = "alert d-none";
    el.textContent = "";
    return;
  }
  el.className = `alert alert-${type}`;
  el.textContent = message;
}

function renderCategoriesTable(list) {
  const tbody = document.getElementById("categoriesTableBody");
  if (!tbody) return;

  if (!Array.isArray(list) || list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No clothing categories found.</td></tr>';
    return;
  }

  tbody.innerHTML = list
    .map((cat) => {
      const id = Number(cat.id);
      const count = Number(cat.product_count ?? 0);
      return `
        <tr>
          <td>${id}</td>
          <td class="fw-semibold">${escapeCatHtml(cat.name)}</td>
          <td>${escapeCatHtml(cat.description || "-")}</td>
          <td><span class="badge bg-secondary">${count}</span></td>
          <td class="text-end">
            <button type="button" class="btn btn-sm btn-outline-primary me-1" onclick="startEditCategory(${id})">Edit</button>
            <button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCategory(${id})">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");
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
}

async function loadCategories() {
  setCatAlert("");
  try {
    const res = await apiGet("categories.php");
    categoriesCache = Array.isArray(res.categories) ? res.categories : [];
    renderCategoriesTable(categoriesCache);
  } catch (err) {
    categoriesCache = [...DEMO_CATEGORIES];
    renderCategoriesTable(categoriesCache);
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