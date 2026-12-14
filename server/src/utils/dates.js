export function monthRange(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) {
    const error = new Error('month must use YYYY-MM format');
    error.status = 400;
    throw error;
  }
  const [year, monthNumber] = month.split('-').map(Number);
  return {
    start: new Date(Date.UTC(year, monthNumber - 1, 1)),
    end: new Date(Date.UTC(year, monthNumber, 1))
  };
}

export function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}
