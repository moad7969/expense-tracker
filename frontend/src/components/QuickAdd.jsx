import { useState } from 'react';
import { CATEGORIES, CATEGORY_COLORS } from '../utils.js';

// Fastest way to log a bill: pick a category, type the price, done.
// No name and no date: the backend uses the category as the name and today as the date.
export default function QuickAdd({ onAdd }) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [saved, setSaved] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const ok = await onAdd({ category, amount });
    if (ok) {
      setSaved(`Added ${Number(amount).toFixed(2)} SAR to ${category}`);
      setAmount('');
      setTimeout(() => setSaved(''), 2500);
    }
  }

  return (
    <form className="card quick" onSubmit={handleSubmit}>
      <h2>⚡ Quick add</h2>

      <div className="chips">
        {CATEGORIES.map((c) => (
          <button
            type="button"
            key={c}
            className={category === c ? 'chip active' : 'chip'}
            style={category === c ? { background: CATEGORY_COLORS[c], borderColor: CATEGORY_COLORS[c] } : {}}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="quick-row">
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Price (SAR)"
          aria-label="Price"
          required
        />
        <button className="btn primary">Add</button>
      </div>

      {saved && <p className="flash">{saved}</p>}
    </form>
  );
}
