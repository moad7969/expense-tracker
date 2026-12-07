import { useState } from 'react';
import {
  CATEGORY_COLORS,
  formatMoney,
  lastMonths,
  monthLabel,
  monthOf,
  toCsv,
  totalOf,
} from '../utils.js';
import Summary from './Summary.jsx';

// Page 2: look at one month at a time, compare the last 6 months, and export.
export default function Reports({ expenses }) {
  const months = lastMonths(6);
  const [month, setMonth] = useState(months[months.length - 1]);

  const monthExpenses = expenses.filter((e) => monthOf(e) === month);
  const total = totalOf(monthExpenses);

  // For the current month only the days so far count; otherwise the whole month.
  const [year, m] = month.split('-').map(Number);
  const isCurrentMonth = month === months[months.length - 1];
  const days = isCurrentMonth ? new Date().getDate() : new Date(year, m, 0).getDate();
  const dailyAverage = total / days;

  const biggest = monthExpenses.reduce((max, e) => (!max || e.amount > max.amount ? e : max), null);
  const top5 = [...monthExpenses].sort((a, b) => b.amount - a.amount).slice(0, 5);

  const trend = months.map((key) => ({
    key,
    total: totalOf(expenses.filter((e) => monthOf(e) === key)),
  }));
  const trendMax = Math.max(...trend.map((t) => t.total), 1);

  function downloadCsv() {
    const blob = new Blob([toCsv(expenses)], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'expenses.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <main className="reports">
      <div className="reports-header">
        <h2>Reports</h2>
        <div className="reports-tools">
          <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">
            {months.map((key) => (
              <option key={key} value={key}>
                {monthLabel(key)}
              </option>
            ))}
          </select>
          <button className="btn" onClick={downloadCsv} disabled={expenses.length === 0}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="stats">
        <div className="card stat">
          <span className="muted">Spent in {monthLabel(month)}</span>
          <strong>{formatMoney(total)}</strong>
        </div>
        <div className="card stat">
          <span className="muted">Expenses</span>
          <strong>{monthExpenses.length}</strong>
        </div>
        <div className="card stat">
          <span className="muted">Daily average</span>
          <strong>{formatMoney(dailyAverage)}</strong>
        </div>
        <div className="card stat">
          <span className="muted">Biggest expense</span>
          <strong>{biggest ? formatMoney(biggest.amount) : '-'}</strong>
          {biggest && <span className="muted">{biggest.title}</span>}
        </div>
      </div>

      <div className="reports-grid">
        <section className="card">
          <h2>Last 6 months</h2>
          <div className="trend">
            {trend.map((t) => (
              <button
                key={t.key}
                className={t.key === month ? 'trend-col selected' : 'trend-col'}
                onClick={() => setMonth(t.key)}
                title={`${monthLabel(t.key)}: ${formatMoney(t.total)}`}
              >
                <span className="trend-value">{Math.round(t.total)}</span>
                <span className="trend-bar" style={{ height: `${(t.total / trendMax) * 100}%` }} />
                <span className="trend-month">
                  {new Date(`${t.key}-01T00:00`).toLocaleString('en-US', { month: 'short' })}
                </span>
              </button>
            ))}
          </div>
          <p className="muted hint">Click a bar to open that month.</p>
        </section>

        <Summary expenses={monthExpenses} title={`By category (${monthLabel(month)})`} />

        <section className="card">
          <h2>Top expenses</h2>
          {top5.length === 0 ? (
            <p className="muted">No expenses in this month.</p>
          ) : (
            <ol className="top-list">
              {top5.map((e) => (
                <li key={e.id}>
                  <span className="dot" style={{ background: CATEGORY_COLORS[e.category] }} />
                  <span className="top-title">
                    {e.title} <span className="muted">· {e.spent_on}</span>
                  </span>
                  <strong>{formatMoney(e.amount)}</strong>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}
