import { ValidationError } from '../errors/AppError.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DECIMAL_REGEX = /^\d+(\.\d{1,2})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function assertUuid(value, label = 'ID') {
  if (!value || typeof value !== 'string' || !UUID_REGEX.test(value)) {
    throw new ValidationError(`Invalid ${label}`);
  }
}

export function assertIsoDate(value, label = 'date') {
  if (!value || typeof value !== 'string' || !DATE_REGEX.test(value)) {
    throw new ValidationError(`Invalid ${label}; expected YYYY-MM-DD`);
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new ValidationError(`Invalid calendar ${label}`);
  }
  return value;
}

/**
 * Formats a PostgreSQL DATE value (returned by node-postgres as local midnight Date
 * or YYYY-MM-DD string) without UTC timezone shift.
 */
export function formatDateOnly(value) {
  if (!value) return null;
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
}

/**
 * Converts a non-negative decimal (string or number, up to 2 decimal places)
 * into exact integer cents to avoid IEEE-754 floating-point drift.
 */
export function toCents(value, label = 'amount') {
  if (value === null || value === undefined || value === '') {
    throw new ValidationError(`${label} is required`);
  }
  const str = String(value).trim();
  if (!DECIMAL_REGEX.test(str)) {
    throw new ValidationError(`${label} must be a non-negative decimal with up to 2 decimal places`);
  }
  const [whole, frac = ''] = str.split('.');
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents)) {
    throw new ValidationError(`${label} is out of valid numeric range`);
  }
  return cents;
}

export function formatCents(cents) {
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, '0');
  return `${whole}.${frac}`;
}

export function compareAmounts(a, b) {
  const diff = toCents(a, 'left amount') - toCents(b, 'right amount');
  if (diff < 0) return -1;
  if (diff > 0) return 1;
  return 0;
}

export function getFiscalQuarter(dateInput = new Date()) {
  const date = typeof dateInput === 'string' ? new Date(`${dateInput}T00:00:00Z`) : dateInput;
  const year = date.getUTCFullYear();
  const quarter = Math.floor(date.getUTCMonth() / 3) + 1;
  return `${year}-Q${quarter}`;
}

export function getQuarterDateRange(fiscalQuarter) {
  const match = /^(\d{4})-Q([1-4])$/.exec(String(fiscalQuarter || '').trim());
  if (!match) {
    throw new ValidationError('Invalid fiscal_quarter; expected YYYY-Q1..Q4');
  }
  const year = Number(match[1]);
  const q = Number(match[2]);
  const startMonth = String((q - 1) * 3 + 1).padStart(2, '0');
  const endMonthNum = q * 3;
  const endMonth = String(endMonthNum).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, endMonthNum, 0)).getUTCDate();
  return {
    startDate: `${year}-${startMonth}-01`,
    endDate: `${year}-${endMonth}-${String(lastDay).padStart(2, '0')}`,
  };
}

function escapeCsvCell(val) {
  let str = val === null || val === undefined ? '' : String(val);
  // Neutralize CSV formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return lines.join('\r\n');
}
