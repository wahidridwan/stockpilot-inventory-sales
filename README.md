# StockPilot — Inventory & Sales Management System

StockPilot is a full-stack web application for managing product inventory, categories, point-of-sale (POS) billing, and sales history with automatic stock deduction.

---

## Tech Stack
- **Backend:** PHP 8+ (PDO REST API)
- **Database:** MySQL / MariaDB (`stockpilot_db`)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch` API)
- **QA / API Testing:** Postman Collection v2.1 (`docs/StockPilot.postman_collection.json`)

---

## Team & Git Workflow

| Member | Role | Branch | Scope |
|---|---|---|---|
| **Member 1** | Backend & API Lead | `feature/backend-api` | Database connection, Auth, Categories, Products, Sales, and Dashboard REST APIs |
| **Member 2** | Frontend — Auth & Inventory UI | `feature/frontend-inventory` | Login/Register, Dashboard overview, Categories, and Products pages |
| **Member 3** | Frontend — Sales/Billing & QA/Docs | `feature/frontend-sales-qa` | POS Billing (`sales.html`), Sales History (`sales-history.html`), Postman collection, and `README.md` |

---

## Project Structure

```text
stockpilot-inventory-sales/
├── backend/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login.php
│   │   │   └── register.php
│   │   ├── categories.php
│   │   ├── dashboard.php
│   │   ├── products.php
│   │   └── sales.php
│   └── config/
│       └── db.php
├── database/
│   ├── schema.sql
│   └── seed.sql
├── docs/
│   ├── SRS.md
│   └── StockPilot.postman_collection.json
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html          # Sign In / Register
│   ├── dashboard.html      # KPI & Low-stock Overview
│   ├── products.html       # Product Catalog CRUD
│   ├── categories.html     # Category CRUD
│   ├── sales.html          # Point of Sale (POS) Billing
│   └── sales-history.html  # Sales History & Invoice Viewer
└── README.md
```

---

## Local Setup

### 1. Database Setup (MySQL / MariaDB)
1. Start MySQL (via XAMPP Control Panel or `mysqld.exe`).
2. Import `database/schema.sql` to create `stockpilot_db` and tables.
3. Import `database/seed.sql` to load sample users, categories, products, and sales.
4. Verify `backend/config/db.php` credentials (`host=localhost`, `dbname=stockpilot_db`, `username=root`, `password=""`).

### 2. Run the Application
**Option A — PHP Built-in Server (Recommended for development):**
From the project root:
```bash
php -S 127.0.0.1:8000
```
Open in browser:
- Frontend: `http://127.0.0.1:8000/frontend/index.html`
- POS Billing: `http://127.0.0.1:8000/frontend/sales.html`
- Sales History: `http://127.0.0.1:8000/frontend/sales-history.html`

**Option B — XAMPP Apache:**
1. Place the project in `htdocs/stockpilot-inventory-sales`.
2. Start **Apache** and **MySQL** in XAMPP.
3. Open `http://localhost/stockpilot-inventory-sales/frontend/index.html`.

---

## API Endpoints

Base URL: `http://127.0.0.1:8000/backend/api`

### 1. Auth
- `POST /auth/register.php` — `{"name":"User Name","email":"user@example.com","password":"secret","role":"sales_staff"}`
- `POST /auth/login.php` — `{"email":"user@example.com","password":"secret"}`

### 2. Categories
- `GET /categories.php` — List all categories
- `POST /categories.php` — `{"name":"Electronics","description":"Gadgets"}`
- `PUT /categories.php` — `{"id":1,"name":"Electronics","description":"Updated"}`
- `DELETE /categories.php?id=1` — Delete category

### 3. Products
- `GET /products.php` — Optional filters: `?category_id=1&search=mouse&low_stock=1`
- `POST /products.php` — `{"category_id":1,"name":"USB Mouse","sku":"SKU-01","unit_price":450,"stock_quantity":20,"low_stock_threshold":5}`
- `PUT /products.php` — `{"id":1,"category_id":1,"name":"USB Mouse","sku":"SKU-01","unit_price":500,"stock_quantity":18,"low_stock_threshold":5}`
- `DELETE /products.php?id=1` — Delete product

### 4. Sales & POS
- `GET /sales.php` — List all sales with item counts and cashier names
- `GET /sales.php?id=1` — Get single sale invoice with line items
- `POST /sales.php` — `{"created_by":1,"customer_name":"Walk-in Customer","items":[{"product_id":1,"quantity":2}]}` (transactional; validates & deducts stock)

### 5. Dashboard
- `GET /dashboard.php` — Summary KPIs, low-stock alerts, and recent sales

---

## QA & Postman Testing
1. Open Postman and import `docs/StockPilot.postman_collection.json`.
2. Ensure `baseUrl` collection variable matches your local server (`http://127.0.0.1:8000/backend/api`).
3. Run the collection using **Collection Runner** to execute automated assertions across Auth, Categories, Products, Sales/POS (including insufficient-stock validation), and Dashboard endpoints.
