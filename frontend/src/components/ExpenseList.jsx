import { useState } from 'react';
import { api } from '../api.js';
import { CATEGORIES, CATEGORY_COLORS, formatMoney } from '../utils.js';

export default function ExpenseList({ expenses, onEdit, onDelete }) {
  const [filter, setFilter] = useState('All');

  const visible = filter === 'All' ? expenses : expenses.filter((e) => e.category === filter);

  return (
    <section className="card">
      <div className="list-header">
        <h2>All expenses</h2>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by category">
          <option>All</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <p className="muted empty">
          {expenses.length === 0 ? 'No expenses yet. Add your first one!' : 'Nothing in this category.'}
        </p>
      ) : (
        <ul className="expense-list">
          {visible.map((e) => (
            <li key={e.id}>
              <span className="dot" style={{ background: CATEGORY_COLORS[e.category] }} />
              <div className="expense-info">
                <strong>
                  {e.title}
                  {e.receipt_name && (
                    <button
                      className="icon-btn"
                      title={`View receipt: ${e.receipt_name}`}
                      aria-label={`View receipt for ${e.title}`}
                      onClick={() => api.openReceipt(e.id)}
                    >
                      📎
                    </button>
                  )}
                </strong>
                <span className="muted">
                  {e.category} · {e.spent_on}
                </span>
              </div>
              <span className="amount">{formatMoney(e.amount)}</span>
              <button className="btn small" onClick={() => onEdit(e)}>
                Edit
              </button>
              <button className="btn small danger" onClick={() => onDelete(e)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
