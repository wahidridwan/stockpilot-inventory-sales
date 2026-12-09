USE stockpilot_db;

INSERT IGNORE INTO users (id, name, email, password_hash, role) VALUES
(1, 'Admin User', 'admin@stockpilot.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'T-Shirts', 'Everyday cotton, graphic, and oversized t-shirts'),
(2, 'Shirts', 'Casual and formal button-down shirts'),
(3, 'Hoodies & Sweatshirts', 'Fleece hoodies, zip-ups, and pullovers'),
(4, 'Jeans & Trousers', 'Denim jeans, chinos, and formal trousers');

INSERT IGNORE INTO products (id, category_id, name, sku, unit_price, stock_quantity, low_stock_threshold) VALUES
(1, 1, 'Oversized Cotton T-Shirt (L)', 'CLT-TS-001', 24.00, 22, 6),
(2, 1, 'Classic Crewneck Tee (M)', 'CLT-TS-002', 18.00, 4, 5),
(3, 2, 'Oxford Slim Fit Shirt (L)', 'CLT-SH-003', 38.00, 14, 5),
(4, 3, 'Heavyweight Fleece Hoodie (XL)', 'CLT-HD-004', 52.00, 3, 5),
(5, 4, 'Slim Tapered Denim Jeans (32)', 'CLT-JN-005', 46.00, 16, 5),
(6, 4, 'Stretch Chino Trousers (34)', 'CLT-TR-006', 42.00, 2, 5);

INSERT IGNORE INTO sales (id, created_by, customer_name, total_amount) VALUES
(1, 1, 'Style Hub', 86.00),
(2, 1, 'Walk-in Customer', 70.00);

INSERT IGNORE INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal) VALUES
(1, 1, 2, 24.00, 48.00),
(1, 3, 1, 38.00, 38.00),
(2, 5, 1, 46.00, 46.00),
(2, 1, 1, 24.00, 24.00);