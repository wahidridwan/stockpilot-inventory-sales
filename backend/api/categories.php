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
        $stmt = $pdo->query("
            SELECT
                c.id,
                c.name,
                c.description,
                COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id
            GROUP BY c.id, c.name, c.description
            ORDER BY c.id DESC
        ");
        $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            "success" => true,
            "categories" => $categories
        ]);
        exit;
    }

    if ($method === "POST") {
        $data = json_decode(file_get_contents("php://input"), true);
        $name = trim($data["name"] ?? "");
        $description = trim($data["description"] ?? "");

        if ($name === "") {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Category name is required."]);
            exit;
        }

        $check = $pdo->prepare("SELECT id FROM categories WHERE name = ?");
        $check->execute([$name]);
        if ($check->fetch()) {
            http_response_code(409);
            echo json_encode(["success" => false, "message" => "Category already exists."]);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO categories (name, description) VALUES (?, ?)");
        $stmt->execute([$name, $description !== "" ? $description : null]);

        $newId = (int)$pdo->lastInsertId();

        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Category created successfully.",
            "category" => [
                "id" => $newId,
                "name" => $name,
                "description" => $description !== "" ? $description : null,
                "product_count" => 0
            ]
        ]);
        exit;
    }

    if ($method === "PUT") {
        $data = json_decode(file_get_contents("php://input"), true);
        $id = (int)($data["id"] ?? $_GET["id"] ?? 0);
        $name = trim($data["name"] ?? "");
        $description = trim($data["description"] ?? "");

        if ($id <= 0 || $name === "") {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Valid id and category name are required."]);
            exit;
        }

        $stmt = $pdo->prepare("UPDATE categories SET name = ?, description = ? WHERE id = ?");
        $stmt->execute([$name, $description !== "" ? $description : null, $id]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Category not found or no changes made."]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "message" => "Category updated successfully."
        ]);
        exit;
    }

    if ($method === "DELETE") {
        $data = json_decode(file_get_contents("php://input"), true);
        $id = (int)($_GET["id"] ?? $data["id"] ?? 0);

        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Valid category id is required."]);
            exit;
        }

        $stmt = $pdo->prepare("DELETE FROM categories WHERE id = ?");
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Category not found."]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "message" => "Category deleted successfully."
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed."]);
} catch (PDOException $e) {
    if ($e->getCode() === "23000") {
        http_response_code(409);
        echo json_encode(["success" => false, "message" => "Cannot modify or delete category because it is referenced by products or duplicate."]);
        exit;
    }
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
}