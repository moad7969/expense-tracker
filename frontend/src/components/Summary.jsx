import { CATEGORY_COLORS, formatMoney, totalOf, totalsByCategory } from '../utils.js';

export default function Summary({ expenses, title = 'Summary' }) {
  const rows = totalsByCategory(expenses);

  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="total-label">Total spent</p>
      <p className="total">{formatMoney(totalOf(expenses))}</p>

      {rows.length === 0 ? (
        <p className="muted">Your spending breakdown will show up here.</p>
      ) : (
        <>
          <p className="muted top-category">
            Biggest drain: <strong>{rows[0].category}</strong> ({rows[0].percent.toFixed(0)}%)
          </p>
          {rows.map((r) => (
            <div className="bar-row" key={r.category}>
              <div className="bar-label">
                <span>{r.category}</span>
                <span>
                  {formatMoney(r.total)} · {r.percent.toFixed(0)}%
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${r.percent}%`, background: CATEGORY_COLORS[r.category] }}
                />
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
