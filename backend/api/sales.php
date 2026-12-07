<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../config/db.php";

$method = $_SERVER["REQUEST_METHOD"];

try {
    if ($method === "GET") {
        $saleId = isset($_GET["id"]) ? (int)$_GET["id"] : 0;

        if ($saleId > 0) {
            $saleStmt = $pdo->prepare(
                "SELECT s.id, s.created_by, u.name AS created_by_name, s.customer_name, s.total_amount, s.created_at
                 FROM sales s
                 INNER JOIN users u ON s.created_by = u.id
                 WHERE s.id = ?"
            );
            $saleStmt->execute([$saleId]);
            $sale = $saleStmt->fetch(PDO::FETCH_ASSOC);

            if (!$sale) {
                http_response_code(404);
                echo json_encode(["success" => false, "message" => "Sale not found."]);
                exit;
            }

            $itemsStmt = $pdo->prepare(
                "SELECT si.id, si.sale_id, si.product_id, p.name AS product_name, p.sku,
                        si.quantity, si.unit_price, si.subtotal
                 FROM sale_items si
                 INNER JOIN products p ON si.product_id = p.id
                 WHERE si.sale_id = ?"
            );
            $itemsStmt->execute([$saleId]);
            $sale["items"] = $itemsStmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode([
                "success" => true,
                "sale" => $sale
            ]);
            exit;
        }

        $stmt = $pdo->query(
            "SELECT s.id, s.created_by, u.name AS created_by_name, s.customer_name, s.total_amount, s.created_at,
                    COUNT(si.id) AS total_items
             FROM sales s
             INNER JOIN users u ON s.created_by = u.id
             LEFT JOIN sale_items si ON s.id = si.sale_id
             GROUP BY s.id, s.created_by, u.name, s.customer_name, s.total_amount, s.created_at
             ORDER BY s.id DESC"
        );
        $sales = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            "success" => true,
            "sales" => $sales
        ]);
        exit;
    }

    if ($method === "POST") {
        $data = json_decode(file_get_contents("php://input"), true);

        $createdBy = isset($data["created_by"]) ? (int)$data["created_by"] : 0;
        $customerName = isset($data["customer_name"]) ? trim($data["customer_name"]) : null;
        $items = $data["items"] ?? [];

        if ($createdBy <= 0 || !is_array($items) || count($items) === 0) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "created_by and a non-empty items array are required."
            ]);
            exit;
        }

        $userCheck = $pdo->prepare("SELECT id FROM users WHERE id = ?");
        $userCheck->execute([$createdBy]);
        if (!$userCheck->fetch()) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Invalid created_by user id."]);
            exit;
        }

        $pdo->beginTransaction();

        $totalAmount = 0.00;
        $preparedItems = [];

        $prodStmt = $pdo->prepare(
            "SELECT id, name, unit_price, stock_quantity FROM products WHERE id = ? FOR UPDATE"
        );

        foreach ($items as $item) {
            $productId = isset($item["product_id"]) ? (int)$item["product_id"] : 0;
            $quantity = isset($item["quantity"]) ? (int)$item["quantity"] : 0;

            if ($productId <= 0 || $quantity <= 0) {
                $pdo->rollBack();
                http_response_code(400);
                echo json_encode([
                    "success" => false,
                    "message" => "Each item must have a valid product_id and quantity greater than 0."
                ]);
                exit;
            }

            $prodStmt->execute([$productId]);
            $product = $prodStmt->fetch(PDO::FETCH_ASSOC);

            if (!$product) {
                $pdo->rollBack();
                http_response_code(404);
                echo json_encode([
                    "success" => false,
                    "message" => "Product not found (ID: {$productId})."
                ]);
                exit;
            }

            if ((int)$product["stock_quantity"] < $quantity) {
                $pdo->rollBack();
                http_response_code(400);
                echo json_encode([
                    "success" => false,
                    "message" => "Insufficient stock for '{$product["name"]}'. Available: {$product["stock_quantity"]}, Requested: {$quantity}."
                ]);
                exit;
            }

            $unitPrice = (float)$product["unit_price"];
            $subtotal = round($unitPrice * $quantity, 2);
            $totalAmount = round($totalAmount + $subtotal, 2);

            $preparedItems[] = [
                "product_id" => $productId,
                "product_name" => $product["name"],
                "quantity" => $quantity,
                "unit_price" => $unitPrice,
                "subtotal" => $subtotal
            ];
        }

        $insertSale = $pdo->prepare(
            "INSERT INTO sales (created_by, customer_name, total_amount) VALUES (?, ?, ?)"
        );
        $insertSale->execute([
            $createdBy,
            $customerName !== "" ? $customerName : null,
            $totalAmount
        ]);
        $saleId = (int)$pdo->lastInsertId();

        $insertItem = $pdo->prepare(
            "INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal)
             VALUES (?, ?, ?, ?, ?)"
        );
        $updateStock = $pdo->prepare(
            "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?"
        );

        foreach ($preparedItems as $pItem) {
            $insertItem->execute([
                $saleId,
                $pItem["product_id"],
                $pItem["quantity"],
                $pItem["unit_price"],
                $pItem["subtotal"]
            ]);

            $updateStock->execute([
                $pItem["quantity"],
                $pItem["product_id"]
            ]);
        }

        $pdo->commit();

        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Sale created and stock updated successfully.",
            "sale" => [
                "id" => $saleId,
                "created_by" => $createdBy,
                "customer_name" => $customerName !== "" ? $customerName : null,
                "total_amount" => $totalAmount,
                "items" => $preparedItems
            ]
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed."]);
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Server/Database error: " . $e->getMessage()]);
}