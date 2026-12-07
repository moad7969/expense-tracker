<?php
// Expense CRUD for the logged-in user:
//   GET    expenses.php          -> list all
//   POST   expenses.php          -> create
//   PUT    expenses.php?id=5     -> update
//   DELETE expenses.php?id=5     -> delete
require __DIR__ . '/db.php';

$userId = require_login();
$method = $_SERVER['REQUEST_METHOD'];
$id = (int) ($_GET['id'] ?? 0);

// Checks the fields sent by the client and returns clean values.
function clean_expense(array $data): array
{
    $title = trim($data['title'] ?? '');
    $amount = $data['amount'] ?? null;
    $category = $data['category'] ?? '';
    $date = $data['spent_on'] ?? '';

    if (!in_array($category, CATEGORIES, true)) {
        json_out(['error' => 'Invalid category.'], 400);
    }
    if (!is_numeric($amount) || $amount <= 0 || $amount > 10000000) {
        json_out(['error' => 'Amount must be a positive number.'], 400);
    }
    // Quick add: no title means the category name is used, no date means today.
    if ($title === '') {
        $title = $category;
    }
    if (strlen($title) > 100) {
        json_out(['error' => 'Title is too long (max 100 characters).'], 400);
    }
    if ($date === '') {
        $date = date('Y-m-d');
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        json_out(['error' => 'Date must look like 2026-12-31.'], 400);
    }
    return [$title, round((float) $amount, 2), $category, $date];
}

if ($method === 'GET') {
    $stmt = db()->prepare('SELECT id, title, amount, category, spent_on FROM expenses
                           WHERE user_id = :uid ORDER BY spent_on DESC, id DESC');
    $stmt->execute([':uid' => $userId]);
    json_out(['expenses' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    [$title, $amount, $category, $date] = clean_expense(body());
    $stmt = db()->prepare('INSERT INTO expenses (user_id, title, amount, category, spent_on)
                           VALUES (:uid, :t, :a, :c, :d)');
    $stmt->execute([':uid' => $userId, ':t' => $title, ':a' => $amount, ':c' => $category, ':d' => $date]);
    json_out(['expense' => [
        'id' => (int) db()->lastInsertId(), 'title' => $title,
        'amount' => $amount, 'category' => $category, 'spent_on' => $date,
    ]], 201);
}

if ($method === 'PUT' || $method === 'DELETE') {
    // The user_id check makes sure nobody can touch another user's expenses.
    $stmt = db()->prepare('SELECT id FROM expenses WHERE id = :id AND user_id = :uid');
    $stmt->execute([':id' => $id, ':uid' => $userId]);
    if (!$stmt->fetch()) {
        json_out(['error' => 'Expense not found.'], 404);
    }

    if ($method === 'DELETE') {
        $stmt = db()->prepare('DELETE FROM expenses WHERE id = :id AND user_id = :uid');
        $stmt->execute([':id' => $id, ':uid' => $userId]);
        json_out(['ok' => true]);
    }

    [$title, $amount, $category, $date] = clean_expense(body());
    $stmt = db()->prepare('UPDATE expenses SET title = :t, amount = :a, category = :c, spent_on = :d
                           WHERE id = :id AND user_id = :uid');
    $stmt->execute([':t' => $title, ':a' => $amount, ':c' => $category, ':d' => $date, ':id' => $id, ':uid' => $userId]);
    json_out(['expense' => [
        'id' => $id, 'title' => $title, 'amount' => $amount, 'category' => $category, 'spent_on' => $date,
    ]]);
}

json_out(['error' => 'Method not allowed.'], 405);
