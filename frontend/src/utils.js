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

// Local date as YYYY-MM-DD (toISOString would give the UTC date, which can be yesterday).
export function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function today() {
  return toDateString(new Date());
}

// Newest first, like the PHP API returns them.
export function sortExpenses(expenses) {
  return [...expenses].sort((a, b) => b.spent_on.localeCompare(a.spent_on) || b.id - a.id);
}

// "2026-12-07" -> "2026-12"
export function monthOf(expense) {
  return expense.spent_on.slice(0, 7);
}

export function monthLabel(month) {
  const [year, m] = month.split('-').map(Number);
  return new Date(year, m - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

// The last `count` months ending with the current one, oldest first.
export function lastMonths(count) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return toDateString(d).slice(0, 7);
  });
}

// Exports expenses as CSV text (opens in Excel).
export function toCsv(expenses) {
  const rows = expenses.map((e) =>
    [e.spent_on, `"${e.title.replace(/"/g, '""')}"`, e.category, e.amount].join(',')
  );
  return ['Date,Title,Category,Amount', ...rows].join('\n');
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

// Receipt uploads: same rules as backend/receipt.php.
export const RECEIPT_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
export const MAX_RECEIPT_BYTES = 2 * 1024 * 1024;

// Returns an error message, or '' if the file is fine.
export function checkReceipt(file) {
  if (!RECEIPT_ACCEPT.split(',').includes(file.type)) return 'Only JPG, PNG, WebP or PDF files are allowed.';
  if (file.size > MAX_RECEIPT_BYTES) return 'The receipt must be smaller than 2 MB.';
  return '';
}

export function currentMonth() {
  return today().slice(0, 7);
}

// How a category is doing against its monthly budget, or null when no budget is set.
// `excludeId` leaves out the expense being edited.
export function categorySpent(expenses, category, month, excludeId = null) {
  return expenses
    .filter((e) => e.category === category && monthOf(e) === month && e.id !== excludeId)
    .reduce((sum, e) => sum + Number(e.amount), 0);
}

export function budgetStatus(budgets, expenses, category, month, excludeId = null) {
  const limit = budgets[category];
  if (limit === undefined) return null;
  const spent = categorySpent(expenses, category, month, excludeId);
  return { limit, spent, left: limit - spent, percent: Math.min(100, (spent / limit) * 100) };
}
