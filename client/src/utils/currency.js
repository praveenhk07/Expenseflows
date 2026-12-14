export function formatMoney(minorUnits, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format((minorUnits || 0) / 100);
}

export function toMinorUnits(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter an amount greater than zero');
  return Math.round(amount * 100);
}

export const currentMonth = () => new Date().toISOString().slice(0, 7);
