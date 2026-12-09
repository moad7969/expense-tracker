# Expense Tracker

A simple website that shows where your money goes. Log in, add each expense, edit or delete wrong entries, and see the total plus a breakdown by category.

## Features

- **Accounts:** sign up and log in, each user only sees their own expenses
- **Quick add:** pick a category, type the price, done (no name, the date is today)
- **Full add / edit / delete:** name, amount, category and date
- **Expenses page:** all expenses with a category filter, plus the overall summary
- **Reports page:** pick a month, see total, number of expenses, daily average, biggest expense, a 6-month trend chart, spending by category, and top 5 expenses
- **Export:** download all expenses as a CSV file

**Live demo:** https://moad7969.github.io/expense-tracker/ (demo mode: data is stored in your browser only, because GitHub Pages cannot run PHP)

## Tech

| Part | Used for |
|------|----------|
| HTML | `frontend/index.html`, the page shell |
| CSS | `frontend/src/styles.css`, all the styling |
| JavaScript | `frontend/src/api.js` and `utils.js`: fetch calls, totals, formatting |
| React | `frontend/src/components/`: Login, Dashboard, form, list, summary (React Router for pages) |
| PHP | `backend/`: login, sessions, and expense CRUD API (PDO + SQLite) |

## Open the project in VS Code

From a terminal:

```bash
git clone https://github.com/moad7969/expense-tracker.git   # only if you don't have it yet
cd expense-tracker                                           # or: cd ~/Desktop/CPIT405-Expense-Tracker
code .                                                       # on Mac without the "code" command: open -a "Visual Studio Code" .
```

## Run it locally (full version with PHP)

You need PHP 8 and Node.js. Use two terminals (VS Code: Terminal > New Terminal, then the **+** button).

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
