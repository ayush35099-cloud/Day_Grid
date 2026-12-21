export const PRIORITIES = [
  { value: 'Urgent', code: 'P0', rank: 0 },
  { value: 'High', code: 'P1', rank: 1 },
  { value: 'Medium', code: 'P2', rank: 2 },
  { value: 'Low', code: 'P3', rank: 3 },
];

export const CATEGORIES = ['Study', 'Coding', 'Personal', 'Projects', 'Work'];

export const PRIORITY_RANK = PRIORITIES.reduce((acc, item) => {
  acc[item.value] = item.rank;
  return acc;
}, {});

export const PRIORITY_CODE = PRIORITIES.reduce((acc, item) => {
  acc[item.value] = item.code;
  return acc;
}, {});

export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateString(baseDateStr, offsetDays) {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + offsetDays);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  const nd = String(date.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function isOverdueTask(task, todayStr = getTodayDateString()) {
  return !task.completed && Boolean(task.dueDate) && task.dueDate < todayStr;
}

export function isTodayTask(task, todayStr = getTodayDateString()) {
  return Boolean(task.dueDate) && task.dueDate === todayStr;
}

export function isUpcomingTask(task, todayStr = getTodayDateString()) {
  return !task.completed && Boolean(task.dueDate) && task.dueDate > todayStr;
}

export function formatDueDateLabel(dueDate, todayStr = getTodayDateString()) {
  if (!dueDate) return 'No due date';
  if (dueDate === todayStr) return 'Today';
  if (dueDate === addDaysToDateString(todayStr, 1)) return 'Tomorrow';
  if (dueDate === addDaysToDateString(todayStr, -1)) return 'Yesterday';

  const [y, m, d] = dueDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: y !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function formatTimestamp(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function computeReminderAt(reminderDate, reminderTime) {
  if (!reminderDate || !reminderTime) return null;
  const [y, m, d] = reminderDate.split('-').map(Number);
  const [hh, mm] = reminderTime.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;
  const localDate = new Date(y, m - 1, d, hh, mm, 0, 0);
  if (Number.isNaN(localDate.getTime())) return null;
  return localDate.toISOString();
}

export function formatReminderLabel(reminderDate, reminderTime, todayStr = getTodayDateString()) {
  if (!reminderDate || !reminderTime) return '';
  const dateLabel = formatDueDateLabel(reminderDate, todayStr);
  const [hh, mm] = reminderTime.split(':').map(Number);
  const temp = new Date(2026, 0, 1, hh, mm);
  const timeLabel = temp.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${dateLabel} at ${timeLabel}`;
}

/**
 * Sorts incomplete tasks by priority (P0 -> P3), then nearest due date,
 * then creation time.
 */
export function sortIncompleteTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const rankA = PRIORITY_RANK[a.priority] ?? 99;
    const rankB = PRIORITY_RANK[b.priority] ?? 99;
    if (rankA !== rankB) return rankA - rankB;

    if (a.dueDate && b.dueDate) {
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    } else if (a.dueDate) {
      return -1;
    } else if (b.dueDate) {
      return 1;
    }

    return (a.createdAt || '').localeCompare(b.createdAt || '');
  });
}

/**
 * Sorts completed tasks by most recent completion timestamp descending.
 */
export function sortCompletedTasks(tasks) {
  return [...tasks].sort((a, b) =>
    (b.completedAt || '').localeCompare(a.completedAt || '')
  );
}
