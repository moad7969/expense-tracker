<?php
// Live counters for the landing page. No login needed.
//   GET  stats.php                     -> { accounts, active }
//   POST stats.php {visitor_id}        -> heartbeat ("I'm still here"), returns the same numbers
//
// The React app sends a heartbeat every 20 seconds while a tab is open and visible.
// "Active now" counts visitors whose last heartbeat was in the last 45 seconds.
require __DIR__ . '/db.php';

const ACTIVE_WINDOW_SECONDS = 45;

$now = time();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $visitorId = body()['visitor_id'] ?? '';
    if (!is_string($visitorId) || !preg_match('/^[A-Za-z0-9_-]{8,64}$/', $visitorId)) {
        json_out(['error' => 'Invalid visitor id.'], 400);
    }
    // Remember who it is if they are logged in, otherwise it is an anonymous visitor.
    $userId = $_SESSION['user_id'] ?? null;
    $stmt = db()->prepare('INSERT INTO active_visitors (visitor_id, user_id, last_seen) VALUES (:v, :u, :t)
                           ON CONFLICT(visitor_id) DO UPDATE SET user_id = :u, last_seen = :t');
    $stmt->execute([':v' => $visitorId, ':u' => $userId, ':t' => $now]);
    // Keep the table small: forget visitors not seen for a day.
    db()->prepare('DELETE FROM active_visitors WHERE last_seen < :old')->execute([':old' => $now - 86400]);
} elseif ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_out(['error' => 'Method not allowed.'], 405);
}

$accounts = (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
$stmt = db()->prepare('SELECT COUNT(*) FROM active_visitors WHERE last_seen >= :since');
$stmt->execute([':since' => $now - ACTIVE_WINDOW_SECONDS]);

json_out(['accounts' => $accounts, 'active' => (int) $stmt->fetchColumn()]);
