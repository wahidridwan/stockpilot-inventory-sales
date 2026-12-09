<?php

$envPath = dirname(__DIR__, 2) . "/.env";
if (is_readable($envPath)) {
    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === "" || str_starts_with($trimmed, "#")) {
            continue;
        }
        [$key, $val] = array_pad(explode("=", $trimmed, 2), 2, "");
        $key = trim($key);
        $val = trim($val, " \t\n\r\0\x0B\"'");
        if ($key !== "" && getenv($key) === false) {
            putenv("$key=$val");
        }
    }
}

$host = getenv("DB_HOST") ?: "localhost";
$dbname = getenv("DB_NAME") ?: "stockpilot_db";
$username = getenv("DB_USER") ?: "root";
$password = getenv("DB_PASS") !== false ? getenv("DB_PASS") : "";

try {
    $pdo = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=utf8mb4",
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    header("Content-Type: application/json");
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed: " . $e->getMessage()
    ]);
    exit;
}