# Expense Tracker

A simple website that shows where your money goes. Log in, add each expense, edit or delete wrong entries, and see the total plus a breakdown by category.

## Test account (for the instructor)

Log in right away with:

| | |
|---|---|
| Username | `doctor` |
| Password | `Doctor@405` |

The account has 16 sample expenses from the last two and a half months and monthly budgets for Food, Transport and Entertainment, so the Expenses, Budgets and Reports pages are already filled in. Anyone can also make their own account with Sign up.

- **Live site:** log in on https://moad7969.github.io/expense-tracker/ (the account is created in your browser the first time you log in, because the live demo has no server)
- **Full version with PHP:** the account is created automatically when the database is made, so it works as soon as you run the project (see "How to run it" below)
- **Testing receipts:** upload `sample-receipts/sample-receipt.png` in the full add/edit form

## Features

- **About Us landing page:** the first page (`/login`) explains the project, has Log in / Sign up buttons in the top bar, and shows live counters: **Accounts created** and **Active now**
- **Accounts:** sign up and log in, each user only sees their own expenses
- **Quick add:** pick a category, type the price, done (no name, the date is today)
- **Full add / edit / delete:** name, amount, category and date
- **Expenses page:** all expenses with a category filter, plus the overall summary
- **Reports page:** pick a month, see total, number of expenses, daily average, biggest expense, a 6-month trend chart, spending by category, and top 5 expenses
- **Monthly budgets:** set a limit per category on the Budgets page. Adding an expense (full form or quick add) or editing one is refused if it would push that category over its limit for the month
- **Receipts:** attach a photo or PDF (JPG, PNG, WebP, PDF, up to 2 MB) to an expense in the full add/edit form, then view it later from the 📎 in the list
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

## How to run it

You need PHP 8 and Node.js installed. Open the project folder in VS Code and use **two terminals** (Terminal > New Terminal, then the **+** button for the second one).

**Terminal 1: start the PHP backend** (from the project folder)

```bash
php -S localhost:8000 -t backend
```

**Terminal 2: start the React app**

```bash
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser.

- First time only: run `npm install` inside `frontend` before `npm run dev`.
- Keep both terminals open while using the app. Stop each one with `Ctrl+C`.
- If PHP says "Address already in use", it is already running, so just do Terminal 2.
- The SQLite database file is created automatically in `backend/data/`.

## API

| Request | What it does |
|---------|--------------|
| `POST auth.php?action=register` | Create an account and log in |
| `POST auth.php?action=login` | Log in |
| `POST auth.php?action=logout` | Log out |
| `GET auth.php?action=me` | Who is logged in |
| `GET expenses.php` | List your expenses |
| `GET budgets.php` | Your monthly limit per category |
| `PUT budgets.php` | Set or remove a limit: `{category, limit}` (`limit: null` removes it) |
| `GET stats.php` | Live counters: `{accounts, active}` |
| `POST stats.php` | Heartbeat from an open tab: `{visitor_id}`. "Active now" = heartbeat in the last 45 seconds |
| `POST receipt.php?id=5` | Upload or replace the receipt of an expense |
| `GET receipt.php?id=5` | View the receipt (only the owner can) |
| `DELETE receipt.php?id=5` | Remove the receipt |
| `POST expenses.php` | Add an expense |
| `PUT expenses.php?id=5` | Edit an expense |
| `DELETE expenses.php?id=5` | Delete an expense |

Over-budget requests get HTTP 422 with an "Over budget" message. An edit that does not increase a category's spending for the month is still allowed (for example renaming an expense that is already over).

Passwords are hashed with `password_hash`, all queries use prepared statements, and every expense query is limited to the logged-in user.

## Live counters (Active now)

- **Full version (PHP):** every open tab, on the welcome page or logged in, sends a heartbeat to `stats.php` every 20 seconds. The server stores it in SQLite and counts everyone seen in the last 45 seconds.
- **Hosted demo:** there is no PHP server, so tabs announce a random id on a shared free public MQTT channel (`src/presence.js`) and count the ids they hear. No names or expenses are sent. "Accounts created" in the demo only counts accounts made in your own browser.

## Demo build

`npm run build:demo` builds the version used on GitHub Pages. It uses the same React app, but `api.js` stores users and expenses in `localStorage` instead of calling PHP.
