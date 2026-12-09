import { useState } from 'react';
import {
  CATEGORIES,
  CATEGORY_COLORS,
  budgetStatus,
  categorySpent,
  currentMonth,
  formatMoney,
  monthLabel,
} from '../utils.js';

// Page 3: set a monthly limit per category. Going over it is blocked when adding or editing.
export default function Budgets({ budgets, expenses, onSave }) {
  const month = currentMonth();

  return (
    <main className="reports">
      <div className="reports-header">
        <h2>Monthly budgets</h2>
        <span className="muted">{monthLabel(month)}</span>
      </div>
      <p className="muted budgets-intro">
        Set a limit for any category. Once a category reaches its limit for the month, new expenses
        (and edits that raise the total) in that category are refused. Leave a category empty for no limit.
      </p>

      <div className="card">
        {CATEGORIES.map((category) => (
          <BudgetRow
            key={category}
            category={category}
            limit={budgets[category]}
            status={budgetStatus(budgets, expenses, category, month)}
            spentThisMonth={categorySpent(expenses, category, month)}
            onSave={onSave}
          />
        ))}
      </div>
    </main>
  );
}

function BudgetRow({ category, limit, status, spentThisMonth, onSave }) {
  const [value, setValue] = useState(limit ?? '');

  async function handleSubmit(e) {
    e.preventDefault();
    await onSave(category, value === '' ? null : Number(value));
  }

  async function handleClear() {
    setValue('');
    await onSave(category, null);
  }

  // Green until 80%, amber until the limit, red when the limit is reached.
  const level = !status ? '' : status.spent >= status.limit ? 'over' : status.percent >= 80 ? 'warn' : '';

  return (
    <form className="budget-row" onSubmit={handleSubmit}>
      <div className="budget-top">
        <span className="dot" style={{ background: CATEGORY_COLORS[category] }} />
        <strong>{category}</strong>
        <span className="muted budget-spent">
          {status
            ? status.left >= 0
              ? `${formatMoney(status.spent)} of ${formatMoney(status.limit)} · ${formatMoney(status.left)} left`
              : `${formatMoney(status.spent)} of ${formatMoney(status.limit)} · over by ${formatMoney(-status.left)}`
            : `${formatMoney(spentThisMonth)} spent · no limit`}
        </span>
      </div>

      {status && (
        <div className="bar-track">
          <div className={`bar-fill budget-${level}`} style={{ width: `${status.percent}%` }} />
        </div>
      )}

      <div className="budget-edit">
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Monthly limit (SAR)"
          aria-label={`${category} monthly limit`}
        />
        <button className="btn primary small">Save</button>
        <button type="button" className="btn small" onClick={handleClear} disabled={limit === undefined}>
          Clear
        </button>
      </div>
    </form>
  );
}
