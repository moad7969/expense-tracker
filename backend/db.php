<?php
// Shared helpers: database connection, JSON responses, login check.

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();
header('Content-Type: application/json');

const CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Shopping', 'Bills', 'Other'];

// Account for the course instructor so the project can be tried right away (see README).
const DOCTOR_USERNAME = 'doctor';
const DOCTOR_PASSWORD = 'Doctor@405';

// Receipts are saved outside the backend folder, so they can only be opened through receipt.php.
const UPLOAD_DIR = __DIR__ . '/../uploads';

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO('sqlite:' . __DIR__ . '/data/expenses.db');
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        $pdo->exec('CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL
        )');
        $pdo->exec('CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            spent_on TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )');
        $pdo->exec('CREATE TABLE IF NOT EXISTS budgets (
            user_id INTEGER NOT NULL,
            category TEXT NOT NULL,
            monthly_limit REAL NOT NULL,
            PRIMARY KEY (user_id, category)
        )');
        // One row per browser tab/visitor, refreshed by a heartbeat ping (see stats.php).
        $pdo->exec('CREATE TABLE IF NOT EXISTS active_visitors (
            visitor_id TEXT PRIMARY KEY,
            user_id INTEGER,
            last_seen INTEGER NOT NULL
        )');
        // Receipt columns were added later, so add them to older databases too.
        $columns = array_column($pdo->query('PRAGMA table_info(expenses)')->fetchAll(), 'name');
        if (!in_array('receipt_file', $columns)) {
            $pdo->exec('ALTER TABLE expenses ADD COLUMN receipt_file TEXT');  // random name on disk
        }
        if (!in_array('receipt_name', $columns)) {
            $pdo->exec('ALTER TABLE expenses ADD COLUMN receipt_name TEXT');  // original name shown to the user
        }
        seed_doctor_account($pdo);
    }
    return $pdo;
}

// Creates the instructor's account with some sample expenses and budgets, once.
function seed_doctor_account(PDO $pdo): void
{
    $stmt = $pdo->prepare('SELECT id FROM users WHERE username = :u');
    $stmt->execute([':u' => DOCTOR_USERNAME]);
    if ($stmt->fetch()) {
        return;
    }
    $stmt = $pdo->prepare('INSERT INTO users (username, password_hash) VALUES (:u, :p)');
    $stmt->execute([':u' => DOCTOR_USERNAME, ':p' => password_hash(DOCTOR_PASSWORD, PASSWORD_DEFAULT)]);
    $userId = (int) $pdo->lastInsertId();

    // [days ago, category, title, amount]
    $samples = [
        [0, 'Food', 'Lunch', 32.50], [1, 'Transport', 'Uber ride', 25], [2, 'Entertainment', 'Cinema', 60],
        [3, 'Food', 'Groceries', 140], [5, 'Bills', 'Phone bill', 200], [6, 'Shopping', 'T-shirt', 90],
        [8, 'Food', 'Dinner with friends', 85], [12, 'Transport', 'Fuel', 120], [18, 'Entertainment', 'Games', 75],
        [25, 'Food', 'Groceries', 160], [33, 'Bills', 'Internet', 180], [38, 'Shopping', 'Shoes', 310],
        [45, 'Transport', 'Taxi', 45], [52, 'Food', 'Restaurant', 110], [60, 'Entertainment', 'Concert ticket', 150],
        [70, 'Other', 'Gift', 100],
    ];
    $stmt = $pdo->prepare('INSERT INTO expenses (user_id, title, amount, category, spent_on)
                           VALUES (:uid, :t, :a, :c, :d)');
    foreach ($samples as [$daysAgo, $category, $title, $amount]) {
        $stmt->execute([':uid' => $userId, ':t' => $title, ':a' => $amount, ':c' => $category,
                        ':d' => date('Y-m-d', strtotime("-$daysAgo days"))]);
    }
    $stmt = $pdo->prepare('INSERT INTO budgets (user_id, category, monthly_limit) VALUES (:uid, :c, :l)');
    foreach (['Food' => 600, 'Transport' => 300, 'Entertainment' => 250] as $category => $limit) {
        $stmt->execute([':uid' => $userId, ':c' => $category, ':l' => $limit]);
    }
}

// One expense as the client sees it (the stored file name is never exposed).
function expense_row(int $id, int $userId): ?array
{
    $stmt = db()->prepare('SELECT id, title, amount, category, spent_on, receipt_name
                           FROM expenses WHERE id = :id AND user_id = :uid');
    $stmt->execute([':id' => $id, ':uid' => $userId]);
    return $stmt->fetch() ?: null;
}

function json_out($data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}

// Reads the JSON body sent by the React app.
function body(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

function require_login(): int
{
    if (empty($_SESSION['user_id'])) {
        json_out(['error' => 'Please log in first.'], 401);
    }
    return (int) $_SESSION['user_id'];
}

// The monthly limit a user set for a category, or null if there is none.
function budget_for(int $userId, string $category): ?float
{
    $stmt = db()->prepare('SELECT monthly_limit FROM budgets WHERE user_id = :uid AND category = :c');
    $stmt->execute([':uid' => $userId, ':c' => $category]);
    $limit = $stmt->fetchColumn();
    return $limit === false ? null : (float) $limit;
}

// How much a user spent in one category during one month ("2026-12"), skipping one expense id.
function category_month_total(int $userId, string $category, string $month, int $excludeId = 0): float
{
    $stmt = db()->prepare('SELECT COALESCE(SUM(amount), 0) FROM expenses
                           WHERE user_id = :uid AND category = :c AND substr(spent_on, 1, 7) = :m AND id != :ex');
    $stmt->execute([':uid' => $userId, ':c' => $category, ':m' => $month, ':ex' => $excludeId]);
    return (float) $stmt->fetchColumn();
}
