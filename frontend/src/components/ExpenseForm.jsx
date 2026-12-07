import { useState } from 'react';
import { CATEGORIES, today } from '../utils.js';

// Used for both adding and editing. Dashboard gives it a new `key` when the
// expense being edited changes, so the fields reset automatically.
export default function ExpenseForm({ editing, onSave, onCancel }) {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [amount, setAmount] = useState(editing?.amount ?? '');
  const [category, setCategory] = useState(editing?.category ?? CATEGORIES[0]);
  const [spentOn, setSpentOn] = useState(editing?.spent_on ?? today());

  async function handleSubmit(e) {
    e.preventDefault();
    const ok = await onSave({ title, amount, category, spent_on: spentOn });
    if (ok && !editing) {
      setTitle('');
      setAmount('');
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>{editing ? 'Edit expense' : 'Add expense'}</h2>

      <label htmlFor="title">What did you buy?</label>
      <input
        id="title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="e.g. Lunch"
        maxLength={100}
        required
      />

      <div className="row">
        <div>
          <label htmlFor="amount">Amount (SAR)</label>
          <input
            id="amount"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            value={spentOn}
            onChange={(e) => setSpentOn(e.target.value)}
            required
          />
        </div>
      </div>

      <label htmlFor="category">Category</label>
      <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
        {CATEGORIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>

      <div className="actions">
        <button className="btn primary">{editing ? 'Save changes' : 'Add expense'}</button>
        {editing && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
