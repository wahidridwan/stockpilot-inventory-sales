# StockPilot — Inventory & Sales Management System

## Backend API Base URL
http://localhost/stockpilot-inventory-sales-main/backend/api

## Local Setup (XAMPP)
1. Put this project folder inside `C:\xampp\htdocs\stockpilot-inventory-sales-main`.
2. Start **Apache** and **MySQL** from XAMPP Control Panel.
3. Open `http://localhost/phpmyadmin`, import `database/schema.sql`, and then import `database/seed.sql` for sample data.
4. Check `backend/config/db.php` to make sure MySQL username is `root` and password matches your local setup.

## API Endpoints for Frontend

### 1. Auth
- `POST /auth/register.php` -> Body: `{"name":"User Name","email":"user@example.com","password":"secret","role":"sales_staff"}`
- `POST /auth/login.php` -> Body: `{"email":"user@example.com","password":"secret"}`

### 2. Categories
- `GET /categories.php` -> Get all categories
- `POST /categories.php` -> Body: `{"name":"Electronics","description":"Gadgets"}`
- `PUT /categories.php` -> Body: `{"id":1,"name":"Electronics","description":"Updated"}`
- `DELETE /categories.php?id=1` -> Delete category

### 3. Products
- `GET /products.php` -> Optional filters: `?category_id=1&search=mouse&low_stock=1`
- `POST /products.php` -> Body: `{"category_id":1,"name":"USB Mouse","sku":"SKU-01","unit_price":450,"stock_quantity":20,"low_stock_threshold":5}`
- `PUT /products.php` -> Body: `{"id":1,"category_id":1,"name":"USB Mouse","sku":"SKU-01","unit_price":500,"stock_quantity":18,"low_stock_threshold":5}`
- `DELETE /products.php?id=1` -> Delete product

### 4. Sales
- `GET /sales.php` -> Get all sales
- `GET /sales.php?id=1` -> Get single sale invoice with items
- `POST /sales.php` -> Body: `{"created_by":1,"customer_name":"Walk-in Customer","items":[{"product_id":1,"quantity":2}]}`

### 5. Dashboard
- `GET /dashboard.php` -> Get summary cards, low stock alerts, and recent sales