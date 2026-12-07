// All communication with the backend goes through this file.
//
// Normal mode: calls the PHP API (backend/*.php) with fetch.
// Demo mode (VITE_DEMO=true): the same functions work against localStorage, so the
// site can run on GitHub Pages, which cannot run PHP.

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
};

// ---------- Demo API (localStorage) ----------

const read = (key, fallback) => JSON.parse(localStorage.getItem(key) || fallback);
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

async function hash(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function currentUser() {
  return read('demo_session', 'null');
}

function requireUser() {
  const user = currentUser();
  if (!user) throw new Error('Please log in first.');
  return user;
}

const demoApi = {
  me: async () => currentUser(),
  register: async (username, password) => {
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
    return read('demo_expenses', '[]')
      .filter((e) => e.user_id === user.id)
      .sort((a, b) => b.spent_on.localeCompare(a.spent_on) || b.id - a.id);
  },
  add: async (expense) => {
    const user = requireUser();
    const saved = { ...expense, amount: Number(expense.amount), id: Date.now(), user_id: user.id };
    write('demo_expenses', [...read('demo_expenses', '[]'), saved]);
    return saved;
  },
  update: async (id, expense) => {
    const user = requireUser();
    const all = read('demo_expenses', '[]');
    const updated = { ...expense, amount: Number(expense.amount), id, user_id: user.id };
    write('demo_expenses', all.map((e) => (e.id === id && e.user_id === user.id ? updated : e)));
    return updated;
  },
  remove: async (id) => {
    const user = requireUser();
    write('demo_expenses', read('demo_expenses', '[]').filter((e) => !(e.id === id && e.user_id === user.id)));
  },
};

export const api = DEMO ? demoApi : phpApi;
export const isDemo = DEMO;
