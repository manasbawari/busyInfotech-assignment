export function toCents(value) {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return 0;
  return Math.round(num * 100);
}

export function formatCurrency(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isNaN(num) ? 0 : num);
}

export function multiplyLineCents(qty, unitPrice) {
  const q = Number(qty || 0);
  const pCents = toCents(unitPrice);
  return ((q * pCents) / 100).toFixed(2);
}

export function getCurrentQuarter() {
  const now = new Date();
  const q = Math.floor(now.getMonth() / 3) + 1;
  return `${now.getFullYear()}-Q${q}`;
}

export function getQuarterOptions() {
  const year = new Date().getFullYear();
  const quarters = [];
  for (const y of [year - 1, year, year + 1]) {
    for (let q = 1; q <= 4; q++) {
      quarters.push(`${y}-Q${q}`);
    }
  }
  return quarters;
}
