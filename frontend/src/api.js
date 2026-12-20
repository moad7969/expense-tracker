// All communication with the backend goes through this file.
//
// Normal mode: calls the PHP API (backend/*.php) with fetch.
// Demo mode (VITE_DEMO=true): the same functions work against localStorage, so the
// site can run on GitHub Pages, which cannot run PHP.

import { checkReceipt, sortExpenses, toDateString, today } from './utils.js';

const DEMO = import.meta.env.VITE_DEMO === 'true';

// ---------- Real API (PHP) ----------

async function request(path, options = {}) {
  const response = await fetch(`/api/${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong.');
  }
  return data;
}

const phpApi = {
  me: () => request('auth.php?action=me').then((d) => d.user),
  register: (username, password) =>
    request('auth.php?action=register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }).then((d) => d.user),
  login: (username, password) =>
    request('auth.php?action=login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }).then((d) => d.user),
  logout: () => request('auth.php?action=logout', { method: 'POST' }),
  list: () => request('expenses.php').then((d) => d.expenses),
  add: (expense) =>
    request('expenses.php', { method: 'POST', body: JSON.stringify(expense) }).then((d) => d.expense),
  update: (id, expense) =>
    request(`expenses.php?id=${id}`, { method: 'PUT', body: JSON.stringify(expense) }).then(
      (d) => d.expense
    ),
  remove: (id) => request(`expenses.php?id=${id}`, { method: 'DELETE' }),
  getBudgets: () => request('budgets.php').then((d) => d.budgets),
  // limit = null removes the budget
  setBudget: (category, limit) =>
    request('budgets.php', { method: 'PUT', body: JSON.stringify({ category, limit }) }).then((d) => d.budgets),
  // Heartbeat: tells the server this visitor is still here, returns { accounts, active }.
  ping: (visitorId) =>
    request('stats.php', { method: 'POST', body: JSON.stringify({ visitor_id: visitorId }) }),
  // Receipts are sent as a multipart form, so the browser sets the Content-Type itself.
  uploadReceipt: (id, file) => {
    const form = new FormData();
    form.append('receipt', file);
    return request(`receipt.php?id=${id}`, { method: 'POST', body: form, headers: {} }).then((d) => d.expense);
  },
  removeReceipt: (id) => request(`receipt.php?id=${id}`, { method: 'DELETE' }).then((d) => d.expense),
  openReceipt: async (id) => {
    window.open(`/api/receipt.php?id=${id}`, '_blank');
  },
};

// ---------- Demo API (localStorage) ----------

const read = (key, fallback) => JSON.parse(localStorage.getItem(key) || fallback);
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

async function hash(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Same rules as backend/expenses.php: no title -> category name, no date -> today.
function fillDefaults(expense) {
  const amount = Number(expense.amount);
  if (!(amount > 0)) throw new Error('Amount must be a positive number.');
  return {
    title: expense.title?.trim() || expense.category,
    amount,
    category: expense.category,
    spent_on: expense.spent_on || today(),
  };
}

// Same rule as enforce_budget() in backend/expenses.php.
function enforceBudget(user, expense, old = null) {
  const limit = read('demo_budgets', '{}')[user.id]?.[expense.category];
  if (limit === undefined) return;
  const month = expense.spent_on.slice(0, 7);
  const spent = read('demo_expenses', '[]')
    .filter(
      (e) =>
        e.user_id === user.id &&
        e.category === expense.category &&
        e.spent_on.slice(0, 7) === month &&
        e.id !== old?.id
    )
    .reduce((sum, e) => sum + e.amount, 0);
  const after = spent + expense.amount;
  if (Number(after.toFixed(2)) <= Number(limit.toFixed(2))) return;
  // An edit that does not increase the spending in the same month is still allowed.
  if (
    old &&
    old.category === expense.category &&
    old.spent_on.slice(0, 7) === month &&
    expense.amount <= old.amount
  ) {
    return;
  }
  throw new Error(
    `Over budget: your ${expense.category} limit for ${month} is ${limit.toFixed(2)} SAR. ` +
      `You have spent ${spent.toFixed(2)}, so this would make ${after.toFixed(2)}.`
  );
}

// Account for the course instructor so the hosted demo can be tried right away (see README).
// Browser storage is per visitor, so it is created on first use. Same sample data as backend/db.php.
const DOCTOR = { username: 'doctor', password: 'Doctor@405' };

async function ensureDoctorAccount() {
  const users = read('demo_users', '[]');
  if (users.some((u) => u.username === DOCTOR.username)) return;

  const id = 424242;
  write('demo_users', [...users, { id, username: DOCTOR.username, passwordHash: await hash(DOCTOR.password) }]);

  // [days ago, category, title, amount]
  const samples = [
    [0, 'Food', 'Lunch', 32.5], [1, 'Transport', 'Uber ride', 25], [2, 'Entertainment', 'Cinema', 60],
    [3, 'Food', 'Groceries', 140], [5, 'Bills', 'Phone bill', 200], [6, 'Shopping', 'T-shirt', 90],
    [8, 'Food', 'Dinner with friends', 85], [12, 'Transport', 'Fuel', 120], [18, 'Entertainment', 'Games', 75],
    [25, 'Food', 'Groceries', 160], [33, 'Bills', 'Internet', 180], [38, 'Shopping', 'Shoes', 310],
    [45, 'Transport', 'Taxi', 45], [52, 'Food', 'Restaurant', 110], [60, 'Entertainment', 'Concert ticket', 150],
    [70, 'Other', 'Gift', 100],
  ];
  const expenses = samples.map(([daysAgo, category, title, amount], i) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return { id: id * 100 + i, user_id: id, title, amount, category, spent_on: toDateString(date), receipt_name: null };
  });
  write('demo_expenses', [...read('demo_expenses', '[]'), ...expenses]);
  write('demo_budgets', { ...read('demo_budgets', '{}'), [id]: { Food: 600, Transport: 300, Entertainment: 250 } });
}

function currentUser() {
  return read('demo_session', 'null');
}

function requireUser() {
  const user = currentUser();
  if (!user) throw new Error('Please log in first.');
  return user;
}

function setDemoReceiptName(user, id, name) {
  const all = read('demo_expenses', '[]');
  const expense = all.find((e) => e.id === id && e.user_id === user.id);
  if (!expense) throw new Error('Expense not found.');
  expense.receipt_name = name;
  write('demo_expenses', all);
  return expense;
}

const demoApi = {
  me: async () => currentUser(),
  register: async (username, password) => {
    await ensureDoctorAccount();
    if (username.trim().length < 3) throw new Error('Username must be at least 3 characters.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');
    const users = read('demo_users', '[]');
    if (users.some((u) => u.username === username)) throw new Error('That username is already taken.');
    const user = { id: Date.now(), username };
    write('demo_users', [...users, { ...user, passwordHash: await hash(password) }]);
    write('demo_session', user);
    return user;
  },
  login: async (username, password) => {
    await ensureDoctorAccount();
    const users = read('demo_users', '[]');
    const found = users.find((u) => u.username === username);
    if (!found || found.passwordHash !== (await hash(password))) {
      throw new Error('Wrong username or password.');
    }
    const user = { id: found.id, username: found.username };
    write('demo_session', user);
    return user;
  },
  logout: async () => localStorage.removeItem('demo_session'),
  list: async () => {
    const user = requireUser();
    return sortExpenses(read('demo_expenses', '[]').filter((e) => e.user_id === user.id));
  },
  add: async (expense) => {
    const user = requireUser();
    const filled = fillDefaults(expense);
    enforceBudget(user, filled);
    const saved = { ...filled, id: Date.now(), user_id: user.id };
    write('demo_expenses', [...read('demo_expenses', '[]'), saved]);
    return saved;
  },
  update: async (id, expense) => {
    const user = requireUser();
    const all = read('demo_expenses', '[]');
    const old = all.find((e) => e.id === id && e.user_id === user.id);
    const filled = fillDefaults(expense);
    enforceBudget(user, filled, old);
    const updated = { ...filled, id, user_id: user.id, receipt_name: old?.receipt_name ?? null };
    write('demo_expenses', all.map((e) => (e.id === id && e.user_id === user.id ? updated : e)));
    return updated;
  },
  remove: async (id) => {
    const user = requireUser();
    write('demo_expenses', read('demo_expenses', '[]').filter((e) => !(e.id === id && e.user_id === user.id)));
    const receipts = read('demo_receipts', '{}');
    delete receipts[id];
    write('demo_receipts', receipts);
  },
  getBudgets: async () => read('demo_budgets', '{}')[requireUser().id] ?? {},
  setBudget: async (category, limit) => {
    const user = requireUser();
    const all = read('demo_budgets', '{}');
    const mine = { ...(all[user.id] ?? {}) };
    if (limit === null || limit === '') {
      delete mine[category];
    } else {
      if (!(Number(limit) > 0)) throw new Error('The budget must be a positive number.');
      mine[category] = Math.round(Number(limit) * 100) / 100;
    }
    write('demo_budgets', { ...all, [user.id]: mine });
    return mine;
  },
  // No server in demo mode, so the counters only know about this browser.
  ping: async () => ({ accounts: read('demo_users', '[]').length, active: 1 }),
  // Demo receipts live in localStorage as data URLs, so they are limited to 1 MB here.
  uploadReceipt: async (id, file) => {
    const user = requireUser();
    const problem = checkReceipt(file);
    if (problem) throw new Error(problem);
    if (file.size > 1024 * 1024) throw new Error('Demo mode stores receipts in the browser, so the limit is 1 MB.');
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the file.'));
      reader.readAsDataURL(file);
    });
    try {
      write('demo_receipts', { ...read('demo_receipts', '{}'), [id]: { name: file.name, data } });
    } catch {
      throw new Error('The browser storage is full.');
    }
    return setDemoReceiptName(user, id, file.name);
  },
  removeReceipt: async (id) => {
    const user = requireUser();
    const receipts = read('demo_receipts', '{}');
    delete receipts[id];
    write('demo_receipts', receipts);
    return setDemoReceiptName(user, id, null);
  },
  openReceipt: async (id) => {
    const receipt = read('demo_receipts', '{}')[id];
    if (!receipt) return;
    const blob = await (await fetch(receipt.data)).blob();
    window.open(URL.createObjectURL(blob), '_blank');
  },
};

export const api = DEMO ? demoApi : phpApi;
export const isDemo = DEMO;
