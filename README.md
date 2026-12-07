# Expense Tracker

A simple website that shows where your money goes. Log in, add each expense (what, how much, category), edit or delete wrong entries, and see the total plus a breakdown by category.

**Live demo:** https://moad7969.github.io/expense-tracker/ (demo mode: data is stored in your browser only, because GitHub Pages cannot run PHP)

## Tech

| Part | Used for |
|------|----------|
| HTML | `frontend/index.html`, the page shell |
| CSS | `frontend/src/styles.css`, all the styling |
| JavaScript | `frontend/src/api.js` and `utils.js`: fetch calls, totals, formatting |
| React | `frontend/src/components/`: Login, Dashboard, form, list, summary (React Router for pages) |
| PHP | `backend/`: login, sessions, and expense CRUD API (PDO + SQLite) |

## Run it locally (full version with PHP)

You need PHP 8 and Node.js.

```bash
# Terminal 1: PHP API on port 8000
php -S localhost:8000 -t backend

# Terminal 2: React app on port 5173
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The SQLite database file is created automatically in `backend/data/`.

## API

| Request | What it does |
|---------|--------------|
| `POST auth.php?action=register` | Create an account and log in |
| `POST auth.php?action=login` | Log in |
| `POST auth.php?action=logout` | Log out |
| `GET auth.php?action=me` | Who is logged in |
| `GET expenses.php` | List your expenses |
| `POST expenses.php` | Add an expense |
| `PUT expenses.php?id=5` | Edit an expense |
| `DELETE expenses.php?id=5` | Delete an expense |

Passwords are hashed with `password_hash`, all queries use prepared statements, and every expense query is limited to the logged-in user.

## Demo build

`npm run build:demo` builds the version used on GitHub Pages. It uses the same React app, but `api.js` stores users and expenses in `localStorage` instead of calling PHP.
