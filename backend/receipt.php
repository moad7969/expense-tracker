<?php
// Receipt (image or PDF) linked to one expense:
//   POST   receipt.php?id=5   (multipart form, field "receipt") -> attach or replace
//   GET    receipt.php?id=5                                     -> view the file
//   DELETE receipt.php?id=5                                     -> remove it
require __DIR__ . '/db.php';

const MAX_RECEIPT_BYTES = 2 * 1024 * 1024; // 2 MB, the default PHP upload limit
const RECEIPT_TYPES = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    'application/pdf' => 'pdf',
];

$userId = require_login();
$method = $_SERVER['REQUEST_METHOD'];
$id = (int) ($_GET['id'] ?? 0);

// Only the owner of the expense can reach its receipt.
$stmt = db()->prepare('SELECT receipt_file, receipt_name FROM expenses WHERE id = :id AND user_id = :uid');
$stmt->execute([':id' => $id, ':uid' => $userId]);
$expense = $stmt->fetch();
if (!$expense) {
    json_out(['error' => 'Expense not found.'], 404);
}

function delete_file(?string $file): void
{
    if ($file) {
        @unlink(UPLOAD_DIR . '/' . $file);
    }
}

if ($method === 'GET') {
    $path = UPLOAD_DIR . '/' . basename((string) $expense['receipt_file']);
    if (!$expense['receipt_file'] || !is_file($path)) {
        json_out(['error' => 'This expense has no receipt.'], 404);
    }
    $type = mime_content_type($path);
    header('Content-Type: ' . $type);
    header('Content-Length: ' . filesize($path));
    header('X-Content-Type-Options: nosniff');
    header('Content-Disposition: inline; filename="' . addslashes($expense['receipt_name']) . '"');
    readfile($path);
    exit;
}

if ($method === 'POST') {
    if (empty($_FILES['receipt'])) {
        json_out(['error' => 'No file received. It may be bigger than 2 MB.'], 400);
    }
    $file = $_FILES['receipt'];
    if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['size'] > MAX_RECEIPT_BYTES) {
        json_out(['error' => 'The receipt must be smaller than 2 MB.'], 413);
    }
    if ($file['error'] !== UPLOAD_ERR_OK) {
        json_out(['error' => 'The upload failed. Please try again.'], 400);
    }

    // Check the real file type, not the name the browser sends.
    $type = mime_content_type($file['tmp_name']);
    if (!isset(RECEIPT_TYPES[$type])) {
        json_out(['error' => 'Only JPG, PNG, WebP or PDF files are allowed.'], 400);
    }

    if (!is_dir(UPLOAD_DIR)) {
        mkdir(UPLOAD_DIR, 0775, true);
    }
    $stored = bin2hex(random_bytes(16)) . '.' . RECEIPT_TYPES[$type];
    if (!move_uploaded_file($file['tmp_name'], UPLOAD_DIR . '/' . $stored)) {
        json_out(['error' => 'Could not save the file.'], 500);
    }

    // Keep a safe version of the original name to show in the app.
    $name = substr(preg_replace('/[^\w.\- ]+/u', '_', basename($file['name'])), 0, 100);

    $stmt = db()->prepare('UPDATE expenses SET receipt_file = :f, receipt_name = :n WHERE id = :id AND user_id = :uid');
    $stmt->execute([':f' => $stored, ':n' => $name, ':id' => $id, ':uid' => $userId]);
    delete_file($expense['receipt_file']); // a new receipt replaces the old one
    json_out(['expense' => expense_row($id, $userId)]);
}

if ($method === 'DELETE') {
    $stmt = db()->prepare('UPDATE expenses SET receipt_file = NULL, receipt_name = NULL WHERE id = :id AND user_id = :uid');
    $stmt->execute([':id' => $id, ':uid' => $userId]);
    delete_file($expense['receipt_file']);
    json_out(['expense' => expense_row($id, $userId)]);
}

json_out(['error' => 'Method not allowed.'], 405);
