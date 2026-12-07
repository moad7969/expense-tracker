import { useEffect, useState } from 'react';
import { NavLink, Routes, Route, Navigate } from 'react-router';
import { api } from '../api.js';
import { sortExpenses } from '../utils.js';
import Dashboard from './Dashboard.jsx';
import Reports from './Reports.jsx';

// The logged-in part of the app: top bar with navigation, plus the two pages.
// The expenses live here so both pages share the same data.
export default function Shell({ user, onLogout }) {
  const [expenses, setExpenses] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.list().then(setExpenses).catch((err) => setError(err.message));
  }, []);

  // Each handler returns true/false so forms know whether to reset themselves.
  async function addExpense(data) {
    setError('');
    try {
      const created = await api.add(data);
      setExpenses((current) => sortExpenses([created, ...current]));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function updateExpense(id, data) {
    setError('');
    try {
      const updated = await api.update(id, data);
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
              onAdd={addExpense}
              onUpdate={updateExpense}
              onDelete={deleteExpense}
            />
          }
        />
        <Route path="/reports" element={<Reports expenses={expenses} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}
