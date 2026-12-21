import { addDaysToDateKey, parseLocalDateKey, toLocalDateKey } from './dateUtils.js';

export const RECURRENCE_FREQUENCIES = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom (every N days)' },
];

export function normalizeRecurrence(recurrence, fallbackStartDate = '') {
  if (!recurrence || !recurrence.frequency || recurrence.frequency === 'none') {
    return null;
  }
  const interval = Math.max(1, Math.round(Number(recurrence.interval) || 1));
  return {
    frequency: recurrence.frequency,
    interval,
    startDate: recurrence.startDate || fallbackStartDate || toLocalDateKey(),
    endDate: recurrence.endDate || '',
  };
}

/**
 * Adds N calendar months to a YYYY-MM-DD key while clamping day-of-month
 * safely (e.g. Jan 31 + 1 month -> Feb 28/29).
 */
export function addMonthsToDateKey(dateKey, months) {
  const date = parseLocalDateKey(dateKey);
  if (!date) return '';
  const targetDay = date.getDate();
  const targetMonth = date.getMonth() + months;
  const result = new Date(date.getFullYear(), targetMonth, 1);
  const daysInTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();
  result.setDate(Math.min(targetDay, daysInTargetMonth));
  return toLocalDateKey(result);
}

/**
 * Computes the next occurrence YYYY-MM-DD date from a base date and recurrence config.
 * Returns null if recurrence is disabled or next date exceeds endDate.
 */
export function calculateNextOccurrenceDate(baseDateKey, recurrence) {
  if (!recurrence || recurrence.frequency === 'none') return null;
  const anchor = baseDateKey || recurrence.startDate || toLocalDateKey();
  const interval = Math.max(1, Math.round(Number(recurrence.interval) || 1));

  let nextKey = '';
  if (recurrence.frequency === 'daily' || recurrence.frequency === 'custom') {
    nextKey = addDaysToDateKey(anchor, interval);
  } else if (recurrence.frequency === 'weekly') {
    nextKey = addDaysToDateKey(anchor, interval * 7);
  } else if (recurrence.frequency === 'monthly') {
    nextKey = addMonthsToDateKey(anchor, interval);
  } else {
    return null;
  }

  if (!nextKey) return null;
  if (recurrence.endDate && nextKey > recurrence.endDate) {
    return null;
  }
  return nextKey;
}

export function formatRecurrenceLabel(recurrence) {
  if (!recurrence || recurrence.frequency === 'none') return '';
  const interval = Math.max(1, Number(recurrence.interval) || 1);
  if (recurrence.frequency === 'daily') {
    return interval === 1 ? 'Daily' : `Every ${interval} days`;
  }
  if (recurrence.frequency === 'weekly') {
    return interval === 1 ? 'Weekly' : `Every ${interval} weeks`;
  }
  if (recurrence.frequency === 'monthly') {
    return interval === 1 ? 'Monthly' : `Every ${interval} months`;
  }
  return `Every ${interval} days`;
}
