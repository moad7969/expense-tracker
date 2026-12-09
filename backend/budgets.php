<?php
// Monthly budget limit per category for the logged-in user:
//   GET budgets.php                          -> { budgets: { Food: 500, Bills: 1200 } }
//   PUT budgets.php  {category, limit}       -> set or change a limit
//   PUT budgets.php  {category, limit: null} -> remove the limit
require __DIR__ . '/db.php';

$userId = require_login();
$method = $_SERVER['REQUEST_METHOD'];

function all_budgets(int $userId): array
{
    $stmt = db()->prepare('SELECT category, monthly_limit FROM budgets WHERE user_id = :uid');
    $stmt->execute([':uid' => $userId]);
    $budgets = [];
    foreach ($stmt->fetchAll() as $row) {
        $budgets[$row['category']] = (float) $row['monthly_limit'];
    }
    return $budgets;
}

if ($method === 'GET') {
    json_out(['budgets' => (object) all_budgets($userId)]);
}

if ($method === 'PUT' || $method === 'POST') {
    $data = body();
    $category = $data['category'] ?? '';
    $limit = $data['limit'] ?? null;

    if (!in_array($category, CATEGORIES, true)) {
        json_out(['error' => 'Invalid category.'], 400);
    }

    if ($limit === null || $limit === '') {
        $stmt = db()->prepare('DELETE FROM budgets WHERE user_id = :uid AND category = :c');
        $stmt->execute([':uid' => $userId, ':c' => $category]);
    } else {
        if (!is_numeric($limit) || $limit <= 0 || $limit > 10000000) {
            json_out(['error' => 'The budget must be a positive number.'], 400);
        }
        $stmt = db()->prepare('INSERT INTO budgets (user_id, category, monthly_limit) VALUES (:uid, :c, :l)
                               ON CONFLICT(user_id, category) DO UPDATE SET monthly_limit = :l');
        $stmt->execute([':uid' => $userId, ':c' => $category, ':l' => round((float) $limit, 2)]);
    }
    json_out(['budgets' => (object) all_budgets($userId)]);
}

json_out(['error' => 'Method not allowed.'], 405);
