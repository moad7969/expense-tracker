import { useState } from 'react';
import ExpenseForm from './ExpenseForm.jsx';
import ExpenseList from './ExpenseList.jsx';
import QuickAdd from './QuickAdd.jsx';
import Summary from './Summary.jsx';

// Page 1: add, edit and delete expenses, with the overall summary.
export default function Dashboard({ expenses, onAdd, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(null); // the expense being edited, or null

  async function handleSave(data) {
    if (!editing) return onAdd(data);
    const ok = await onUpdate(editing.id, data);
    if (ok) setEditing(null);
    return ok;
  }

  async function handleDelete(expense) {
    if (!window.confirm(`Delete "${expense.title}"?`)) return;
    await onDelete(expense.id);
    if (editing?.id === expense.id) setEditing(null);
  }

  return (
    <main className="layout">
      <div className="column">
        <QuickAdd onAdd={onAdd} />
        <ExpenseForm
          key={editing ? editing.id : 'new'}
          editing={editing}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
        <Summary expenses={expenses} />
      </div>

      <div className="column">
        <ExpenseList expenses={expenses} onEdit={setEditing} onDelete={handleDelete} />
      </div>
    </main>
  );
}
