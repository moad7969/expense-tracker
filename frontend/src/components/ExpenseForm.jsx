import { useState } from 'react';
import { api } from '../api.js';
import { CATEGORIES, RECEIPT_ACCEPT, budgetStatus, checkReceipt, today } from '../utils.js';
import BudgetHint from './BudgetHint.jsx';

// Used for both adding and editing. Dashboard gives it a new `key` when the
// expense being edited changes, so the fields reset automatically.
export default function ExpenseForm({ editing, budgets, expenses, onSave, onCancel }) {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [amount, setAmount] = useState(editing?.amount ?? '');
  const [category, setCategory] = useState(editing?.category ?? CATEGORIES[0]);
  const [spentOn, setSpentOn] = useState(editing?.spent_on ?? today());

  // Receipt: a newly chosen file, or a request to remove the one already saved.
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0); // changing it clears the file input

  function handleFileChange(e) {
    const chosen = e.target.files[0] ?? null;
    setFileError(chosen ? checkReceipt(chosen) : '');
    setFile(chosen);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (fileError) return;
    const ok = await onSave(
      { title, amount, category, spent_on: spentOn },
      { file, remove: removeReceipt }
    );
    if (ok && !editing) {
      setTitle('');
      setAmount('');
      setFile(null);
      setFileInputKey((k) => k + 1);
    }
  }

  const hasSavedReceipt = editing?.receipt_name && !removeReceipt && !file;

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

      <BudgetHint
        status={budgetStatus(budgets, expenses, category, spentOn.slice(0, 7), editing?.id)}
        category={category}
        month={spentOn.slice(0, 7)}
      />

      <label htmlFor="receipt">Receipt (optional)</label>
      {hasSavedReceipt && (
        <p className="receipt-current">
          📎 {editing.receipt_name}
          <button type="button" className="link" onClick={() => api.openReceipt(editing.id)}>
            View
          </button>
          <button type="button" className="link remove" onClick={() => setRemoveReceipt(true)}>
            Remove
          </button>
        </p>
      )}
      {editing?.receipt_name && removeReceipt && !file && (
        <p className="receipt-current">
          The receipt will be removed when you save.
          <button type="button" className="link" onClick={() => setRemoveReceipt(false)}>
            Undo
          </button>
        </p>
      )}
      <input
        id="receipt"
        key={fileInputKey}
        type="file"
        accept={RECEIPT_ACCEPT}
        onChange={handleFileChange}
      />
      <p className="muted hint">
        {editing?.receipt_name ? 'Choosing a new file replaces the saved one. ' : ''}
        JPG, PNG, WebP or PDF, up to 2 MB.
      </p>
      {fileError && <p className="error">{fileError}</p>}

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
