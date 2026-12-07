<?php
// Authentication endpoints:
//   GET  auth.php?action=me        -> who is logged in
//   POST auth.php?action=register  -> create account and log in
//   POST auth.php?action=login     -> log in
//   POST auth.php?action=logout    -> log out
require __DIR__ . '/db.php';

$action = $_GET['action'] ?? '';

if ($action === 'me') {
    if (empty($_SESSION['user_id'])) {
        json_out(['user' => null]);
    }
    json_out(['user' => ['id' => $_SESSION['user_id'], 'username' => $_SESSION['username']]]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Use POST.'], 405);
}

if ($action === 'logout') {
    session_destroy();
    json_out(['ok' => true]);
}

$data = body();
$username = trim($data['username'] ?? '');
$password = $data['password'] ?? '';

if ($action === 'register') {
    if (strlen($username) < 3 || strlen($username) > 30) {
        json_out(['error' => 'Username must be 3 to 30 characters.'], 400);
    }
    if (strlen($password) < 6) {
        json_out(['error' => 'Password must be at least 6 characters.'], 400);
    }
    $stmt = db()->prepare('SELECT id FROM users WHERE username = :u');
    $stmt->execute([':u' => $username]);
    if ($stmt->fetch()) {
        json_out(['error' => 'That username is already taken.'], 409);
    }
    $stmt = db()->prepare('INSERT INTO users (username, password_hash) VALUES (:u, :p)');
    $stmt->execute([':u' => $username, ':p' => password_hash($password, PASSWORD_DEFAULT)]);
    $_SESSION['user_id'] = (int) db()->lastInsertId();
    $_SESSION['username'] = $username;
    json_out(['user' => ['id' => $_SESSION['user_id'], 'username' => $username]], 201);
}

if ($action === 'login') {
    $stmt = db()->prepare('SELECT id, password_hash FROM users WHERE username = :u');
    $stmt->execute([':u' => $username]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_out(['error' => 'Wrong username or password.'], 401);
    }
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['username'] = $username;
    json_out(['user' => ['id' => $_SESSION['user_id'], 'username' => $username]]);
}

json_out(['error' => 'Unknown action.'], 400);
