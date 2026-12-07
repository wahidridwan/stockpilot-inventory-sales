USE stockpilot_db;

INSERT IGNORE INTO users (id, name, email, password_hash, role) VALUES
(1, 'Admin User', 'admin@stockpilot.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'Electronics', 'Computer accessories, cables, and small gadgets'),
(2, 'Stationery', 'Office supplies, notebooks, and pens'),
(3, 'Groceries', 'Daily essentials and packaged items');

INSERT IGNORE INTO products (id, category_id, name, sku, unit_price, stock_quantity, low_stock_threshold) VALUES
(1, 1, 'Wireless Mouse', 'SKU-WM-001', 550.00, 18, 5),
(2, 1, 'Mechanical Keyboard', 'SKU-MK-002', 2400.00, 3, 5),
(3, 1, 'USB-C Cable 1m', 'SKU-UC-003', 250.00, 2, 6),
(4, 2, 'A4 Copy Paper Ream', 'SKU-AP-004', 480.00, 25, 8),
(5, 2, 'Gel Pen Pack (12pcs)', 'SKU-GP-005', 180.00, 4, 5),
(6, 3, 'Premium Green Tea 200g', 'SKU-GT-006', 320.00, 15, 5);

INSERT IGNORE INTO sales (id, created_by, customer_name, total_amount) VALUES
(1, 1, 'Rahim Enterprise', 1100.00),
(2, 1, 'Walk-in Customer', 730.00);

INSERT IGNORE INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal) VALUES
(1, 1, 2, 550.00, 1100.00),
(2, 4, 1, 480.00, 480.00),
(2, 3, 1, 250.00, 250.00);