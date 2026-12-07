<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../config/db.php";

$method = $_SERVER["REQUEST_METHOD"];

try {
    if ($method === "GET") {
        $categoryId = isset($_GET["category_id"]) ? (int)$_GET["category_id"] : 0;
        $search = trim($_GET["search"] ?? "");
        $lowStockOnly = isset($_GET["low_stock"]) && $_GET["low_stock"] === "1";

        $sql = "SELECT
                    p.id,
                    p.category_id,
                    c.name AS category_name,
                    p.name,
                    p.sku,
                    p.unit_price,
                    p.stock_quantity,
                    p.low_stock_threshold,
                    (p.stock_quantity <= p.low_stock_threshold) AS is_low_stock,
                    p.created_at
                FROM products p
                INNER JOIN categories c ON p.category_id = c.id
                WHERE 1=1";

        $params = [];

        if ($categoryId > 0) {
            $sql .= " AND p.category_id = ?";
            $params[] = $categoryId;
        }

        if ($search !== "") {
            $sql .= " AND (p.name LIKE ? OR p.sku LIKE ?)";
            $like = "%" . $search . "%";
            $params[] = $like;
            $params[] = $like;
        }

        if ($lowStockOnly) {
            $sql .= " AND p.stock_quantity <= p.low_stock_threshold";
        }

        $sql .= " ORDER BY p.id DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            "success" => true,
            "products" => $products
        ]);
        exit;
    }

    if ($method === "POST") {
        $data = json_decode(file_get_contents("php://input"), true);

        $categoryId = (int)($data["category_id"] ?? 0);
        $name = trim($data["name"] ?? "");
        $sku = trim($data["sku"] ?? "");
        $unitPrice = isset($data["unit_price"]) ? (float)$data["unit_price"] : -1;
        $stockQuantity = isset($data["stock_quantity"]) ? (int)$data["stock_quantity"] : 0;
        $lowStockThreshold = isset($data["low_stock_threshold"]) ? (int)$data["low_stock_threshold"] : 5;

        if ($categoryId <= 0 || $name === "" || $sku === "" || $unitPrice < 0) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "category_id, name, sku, and valid unit_price are required."
            ]);
            exit;
        }

        $catCheck = $pdo->prepare("SELECT id FROM categories WHERE id = ?");
        $catCheck->execute([$categoryId]);
        if (!$catCheck->fetch()) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Invalid category_id. Category does not exist."]);
            exit;
        }

        $skuCheck = $pdo->prepare("SELECT id FROM products WHERE sku = ?");
        $skuCheck->execute([$sku]);
        if ($skuCheck->fetch()) {
            http_response_code(409);
            echo json_encode(["success" => false, "message" => "SKU already exists."]);
            exit;
        }

        $stmt = $pdo->prepare(
            "INSERT INTO products (category_id, name, sku, unit_price, stock_quantity, low_stock_threshold)
             VALUES (?, ?, ?, ?, ?, ?)"
        );
        $stmt->execute([$categoryId, $name, $sku, $unitPrice, $stockQuantity, $lowStockThreshold]);

        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Product created successfully.",
            "product" => [
                "id" => (int)$pdo->lastInsertId(),
                "category_id" => $categoryId,
                "name" => $name,
                "sku" => $sku,
                "unit_price" => $unitPrice,
                "stock_quantity" => $stockQuantity,
                "low_stock_threshold" => $lowStockThreshold
            ]
        ]);
        exit;
    }

    if ($method === "PUT") {
        $data = json_decode(file_get_contents("php://input"), true);

        $id = (int)($data["id"] ?? $_GET["id"] ?? 0);
        $categoryId = (int)($data["category_id"] ?? 0);
        $name = trim($data["name"] ?? "");
        $sku = trim($data["sku"] ?? "");
        $unitPrice = isset($data["unit_price"]) ? (float)$data["unit_price"] : -1;
        $stockQuantity = isset($data["stock_quantity"]) ? (int)$data["stock_quantity"] : 0;
        $lowStockThreshold = isset($data["low_stock_threshold"]) ? (int)$data["low_stock_threshold"] : 5;

        if ($id <= 0 || $categoryId <= 0 || $name === "" || $sku === "" || $unitPrice < 0) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Valid id, category_id, name, sku, and unit_price are required."
            ]);
            exit;
        }

        $catCheck = $pdo->prepare("SELECT id FROM categories WHERE id = ?");
        $catCheck->execute([$categoryId]);
        if (!$catCheck->fetch()) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Invalid category_id. Category does not exist."]);
            exit;
        }

        $stmt = $pdo->prepare(
            "UPDATE products
             SET category_id = ?, name = ?, sku = ?, unit_price = ?, stock_quantity = ?, low_stock_threshold = ?
             WHERE id = ?"
        );
        $stmt->execute([$categoryId, $name, $sku, $unitPrice, $stockQuantity, $lowStockThreshold, $id]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Product not found or no changes made."]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "message" => "Product updated successfully."
        ]);
        exit;
    }

    if ($method === "DELETE") {
        $data = json_decode(file_get_contents("php://input"), true);
        $id = (int)($_GET["id"] ?? $data["id"] ?? 0);

        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Valid product id is required."]);
            exit;
        }

        $stmt = $pdo->prepare("DELETE FROM products WHERE id = ?");
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Product not found."]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "message" => "Product deleted successfully."
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed."]);
} catch (PDOException $e) {
    if ($e->getCode() === "23000") {
        http_response_code(409);
        echo json_encode(["success" => false, "message" => "Duplicate SKU or product is linked with existing sales records."]);
        exit;
    }
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
}