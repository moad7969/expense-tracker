// Small helpers shared by the components.

export const CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Shopping', 'Bills', 'Other'];

export const CATEGORY_COLORS = {
  Food: '#f59e0b',
  Transport: '#3b82f6',
  Entertainment: '#a855f7',
  Shopping: '#ec4899',
  Bills: '#ef4444',
  Other: '#6b7280',
};

export function formatMoney(value) {
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' SAR';
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function totalOf(expenses) {
  return expenses.reduce((sum, e) => sum + Number(e.amount), 0);
}

// Returns [{ category, total, percent }] sorted from biggest to smallest.
export function totalsByCategory(expenses) {
  const total = totalOf(expenses);
  const sums = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
    return acc;
  }, {});
  return Object.entries(sums)
    .map(([category, amount]) => ({
      category,
      total: amount,
      percent: total ? (amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}
