import { useEffect, useState } from 'react';
import { api } from '../api.js';
import ExpenseForm from './ExpenseForm.jsx';
import ExpenseList from './ExpenseList.jsx';
import Summary from './Summary.jsx';

export default function Dashboard({ user, onLogout }) {
  const [expenses, setExpenses] = useState([]);
  const [editing, setEditing] = useState(null); // the expense being edited, or null
  const [error, setError] = useState('');

  useEffect(() => {
    api.list().then(setExpenses).catch((err) => setError(err.message));
  }, []);

  async function handleSave(data) {
    setError('');
    try {
      if (editing) {
        const updated = await api.update(editing.id, data);
        setExpenses(expenses.map((e) => (e.id === updated.id ? updated : e)));
        setEditing(null);
      } else {
        const created = await api.add(data);
        setExpenses([created, ...expenses]);
      }
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function handleDelete(expense) {
    if (!window.confirm(`Delete "${expense.title}"?`)) return;
    setError('');
    try {
      await api.remove(expense.id);
      setExpenses(expenses.filter((e) => e.id !== expense.id));
      if (editing?.id === expense.id) setEditing(null);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <header className="topbar">
        <h1>💸 Expense Tracker</h1>
        <div>
          <span className="muted">Hi, {user.username}</span>
          <button className="btn" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      <main className="layout">
        <div className="column">
          <ExpenseForm
            key={editing ? editing.id : 'new'}
            editing={editing}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
          <Summary expenses={expenses} />
        </div>

        <div className="column">
          {error && <p className="error">{error}</p>}
          <ExpenseList expenses={expenses} onEdit={setEditing} onDelete={handleDelete} />
        </div>
      </main>
    </>
  );
}
