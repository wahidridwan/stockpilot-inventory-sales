<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed. Use GET."]);
    exit;
}

require_once __DIR__ . "/../config/db.php";

try {
    $totalCategories = (int)$pdo->query("SELECT COUNT(*) FROM categories")->fetchColumn();
    $totalProducts = (int)$pdo->query("SELECT COUNT(*) FROM products")->fetchColumn();
    $totalStockUnits = (int)$pdo->query("SELECT COALESCE(SUM(stock_quantity), 0) FROM products")->fetchColumn();
    $inventoryValue = (float)$pdo->query("SELECT COALESCE(SUM(unit_price * stock_quantity), 0) FROM products")->fetchColumn();

    $totalSalesCount = (int)$pdo->query("SELECT COUNT(*) FROM sales")->fetchColumn();
    $totalRevenue = (float)$pdo->query("SELECT COALESCE(SUM(total_amount), 0) FROM sales")->fetchColumn();

    $todayStmt = $pdo->query(
        "SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS revenue
         FROM sales
         WHERE DATE(created_at) = CURDATE()"
    );
    $todayStats = $todayStmt->fetch(PDO::FETCH_ASSOC);

    $lowStockStmt = $pdo->query(
        "SELECT p.id, p.name, p.sku, c.name AS category_name, p.stock_quantity, p.low_stock_threshold
         FROM products p
         INNER JOIN categories c ON p.category_id = c.id
         WHERE p.stock_quantity <= p.low_stock_threshold
         ORDER BY p.stock_quantity ASC"
    );
    $lowStockProducts = $lowStockStmt->fetchAll(PDO::FETCH_ASSOC);

    $recentSalesStmt = $pdo->query(
        "SELECT s.id, s.customer_name, s.total_amount, s.created_at, u.name AS created_by_name
         FROM sales s
         INNER JOIN users u ON s.created_by = u.id
         ORDER BY s.id DESC
         LIMIT 5"
    );
    $recentSales = $recentSalesStmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "summary" => [
            "total_categories" => $totalCategories,
            "total_products" => $totalProducts,
            "total_stock_units" => $totalStockUnits,
            "inventory_value" => round($inventoryValue, 2),
            "total_sales_count" => $totalSalesCount,
            "total_revenue" => round($totalRevenue, 2),
            "today_sales_count" => (int)$todayStats["count"],
            "today_revenue" => round((float)$todayStats["revenue"], 2),
            "low_stock_count" => count($lowStockProducts)
        ],
        "low_stock_products" => $lowStockProducts,
        "recent_sales" => $recentSales
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
}