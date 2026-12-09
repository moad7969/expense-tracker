import { formatMoney } from '../utils.js';

// One line under the category: how much of this month's budget is left.
export default function BudgetHint({ status, category, month }) {
  if (!status) return null;
  const where = month ? `${category} budget for ${month}` : `${category} budget this month`;
  if (status.left <= 0) {
    return <p className="budget-hint over">{where}: limit reached ({formatMoney(status.limit)})</p>;
  }
  return (
    <p className="budget-hint">
      {where}: {formatMoney(status.left)} left of {formatMoney(status.limit)}
    </p>
  );
}
