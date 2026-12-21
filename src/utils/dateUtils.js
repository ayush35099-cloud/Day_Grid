/**
 * Timezone-aware local calendar date helpers.
 * All date keys use local YYYY-MM-DD so midnight and timezone boundaries
 * match the user's local calendar.
 */

export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function toLocalDateKey(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey) {
  if (!dateKey || typeof dateKey !== 'string') return null;
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  const date = new Date(y, m - 1, d, 0, 0, 0, 0);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

export function addDaysToDateKey(dateKey, deltaDays) {
  const date = parseLocalDateKey(dateKey);
  if (!date) return '';
  date.setDate(date.getDate() + deltaDays);
  return toLocalDateKey(date);
}

export function formatDateKeyReadable(dateKey) {
  const date = parseLocalDateKey(dateKey);
  if (!date) return dateKey || '';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTimeFromIso(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getWeekStartKey(dateKey) {
  const date = parseLocalDateKey(dateKey);
  if (!date) return '';
  const dayOfWeek = date.getDay(); // 0 = Sun
  return addDaysToDateKey(dateKey, -dayOfWeek);
}

export function getMonthPrefix(dateKey) {
  return dateKey ? dateKey.slice(0, 7) : '';
}

export function getPreviousMonthPrefix(dateKey) {
  const date = parseLocalDateKey(dateKey);
  if (!date) return '';
  date.setDate(1);
  date.setMonth(date.getMonth() - 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
