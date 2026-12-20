import { useEffect, useState } from 'react';
import { NavLink, Routes, Route, Navigate, useLocation } from 'react-router';
import { api } from '../api.js';
import { sortExpenses } from '../utils.js';
import Dashboard from './Dashboard.jsx';
import Reports from './Reports.jsx';
import Budgets from './Budgets.jsx';

// The logged-in part of the app: top bar with navigation, plus the two pages.
// The expenses live here so both pages share the same data.
export default function Shell({ user, onLogout }) {
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState({});
  const [error, setError] = useState('');
  const { pathname } = useLocation();

  // An error message belongs to the page where it happened, so clear it when changing pages.
  useEffect(() => {
    setError('');
  }, [pathname]);

  useEffect(() => {
    api.list().then(setExpenses).catch((err) => setError(err.message));
    api.getBudgets().then(setBudgets).catch((err) => setError(err.message));
  }, []);

  async function saveBudget(category, limit) {
    setError('');
    try {
      setBudgets(await api.setBudget(category, limit));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  // Each handler returns true/false so forms know whether to reset themselves.
  // `receipt` is { file, remove } from the full form. Quick add passes nothing.
  async function addExpense(data, receipt = {}) {
    setError('');
    try {
      let created = await api.add(data);
      if (receipt.file) {
        try {
          created = await api.uploadReceipt(created.id, receipt.file);
        } catch (err) {
          setError(`Expense saved, but the receipt was not uploaded: ${err.message}`);
        }
      }
      setExpenses((current) => sortExpenses([created, ...current]));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function updateExpense(id, data, receipt = {}) {
    setError('');
    try {
      let updated = await api.update(id, data);
      try {
        if (receipt.remove) updated = await api.removeReceipt(id);
        if (receipt.file) updated = await api.uploadReceipt(id, receipt.file);
      } catch (err) {
        setError(`Expense saved, but the receipt was not updated: ${err.message}`);
      }
      setExpenses((current) => sortExpenses(current.map((e) => (e.id === id ? updated : e))));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function deleteExpense(id) {
    setError('');
    try {
      await api.remove(id);
      setExpenses((current) => current.filter((e) => e.id !== id));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  return (
    <>
      <header className="topbar">
        <h1>💸 Expense Tracker</h1>
        <nav className="nav">
          <NavLink to="/" end>
            Expenses
          </NavLink>
          <NavLink to="/budgets">Budgets</NavLink>
          <NavLink to="/reports">Reports</NavLink>
        </nav>
        <div className="user-box">
          <span className="muted">Hi, {user.username}</span>
          <button className="btn" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      {error && <p className="error page-error">{error}</p>}

      <Routes>
        <Route
          path="/"
          element={
            <Dashboard
              expenses={expenses}
              budgets={budgets}
              onAdd={addExpense}
              onUpdate={updateExpense}
              onDelete={deleteExpense}
            />
          }
        />
        <Route path="/reports" element={<Reports expenses={expenses} />} />
        <Route
          path="/budgets"
          element={<Budgets budgets={budgets} expenses={expenses} onSave={saveBudget} />}
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}
