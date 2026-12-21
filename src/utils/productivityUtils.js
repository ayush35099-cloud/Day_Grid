import {
  MONTH_NAMES,
  addDaysToDateKey,
  formatDateKeyReadable,
  getMonthPrefix,
  getPreviousMonthPrefix,
  getWeekStartKey,
  parseLocalDateKey,
  toLocalDateKey,
} from './dateUtils.js';

/**
 * Configurable 5-level productivity intensity thresholds.
 * Level 0: 0 tasks
 * Level 1: 1 task
 * Level 2: 2-3 tasks
 * Level 3: 4-5 tasks
 * Level 4: 6+ tasks
 */
export const INTENSITY_THRESHOLDS = [
  { level: 0, min: 0, max: 0, label: 'No activity' },
  { level: 1, min: 1, max: 1, label: 'Light' },
  { level: 2, min: 2, max: 3, label: 'Moderate' },
  { level: 3, min: 4, max: 5, label: 'High' },
  { level: 4, min: 6, max: Infinity, label: 'Peak' },
];

export function getIntensityLevel(completedCount, thresholds = INTENSITY_THRESHOLDS) {
  const count = Math.max(0, Number(completedCount) || 0);
  const match = thresholds.find((t) => count >= t.min && count <= t.max);
  return match ? match.level : 0;
}

export function getIntensityLabel(level, thresholds = INTENSITY_THRESHOLDS) {
  const match = thresholds.find((t) => t.level === level);
  return match ? match.label : 'No activity';
}

export function computeDailyScore(completedCount) {
  const count = Math.max(0, Number(completedCount) || 0);
  if (count === 0) return 0;
  return Math.min(100, Math.round((count / 6) * 100));
}

/**
 * Builds the previous 365 calendar days (including todayKey), grouped into
 * Sunday-Saturday week columns with month labels and summary metrics.
 */
export function build365DayGrid(eventsByDate = {}, todayKey = toLocalDateKey()) {
  const startKey = addDaysToDateKey(todayKey, -364);
  const gridStartKey = getWeekStartKey(startKey);

  const days = [];
  let cursorKey = gridStartKey;
  let totalCompleted = 0;
  let activeDays = 0;
  let mostProductiveDay = null;

  while (cursorKey && cursorKey <= todayKey) {
    const isPadding = cursorKey < startKey;
    const dateObj = parseLocalDateKey(cursorKey);
    const dayEvents = !isPadding ? eventsByDate[cursorKey] || [] : [];
    const completedTasks = dayEvents.length;
    const level = isPadding ? 0 : getIntensityLevel(completedTasks);
    const score = isPadding ? 0 : computeDailyScore(completedTasks);

    if (!isPadding && completedTasks > 0) {
      activeDays += 1;
      totalCompleted += completedTasks;
      if (
        !mostProductiveDay ||
        completedTasks > mostProductiveDay.completedTasks
      ) {
        mostProductiveDay = {
          date: cursorKey,
          formattedDate: formatDateKeyReadable(cursorKey),
          completedTasks,
          score,
        };
      }
    }

    days.push({
      date: cursorKey,
      formattedDate: formatDateKeyReadable(cursorKey),
      monthIndex: dateObj.getMonth(),
      monthLabel: MONTH_NAMES[dateObj.getMonth()],
      dayOfMonth: dateObj.getDate(),
      dayOfWeek: dateObj.getDay(),
      completedTasks,
      score,
      level,
      intensityLabel: getIntensityLabel(level),
      events: dayEvents,
      isPadding,
    });

    cursorKey = addDaysToDateKey(cursorKey, 1);
  }

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((week, weekIdx) => {
    const firstValidDay = week.find((d) => !d.isPadding && d.dayOfMonth <= 7);
    if (firstValidDay && firstValidDay.monthIndex !== lastMonth) {
      if (weekIdx === 0 && week.filter((d) => !d.isPadding).length < 4) {
        lastMonth = firstValidDay.monthIndex;
        return;
      }
      monthLabels.push({
        label: firstValidDay.monthLabel,
        weekIndex: weekIdx,
      });
      lastMonth = firstValidDay.monthIndex;
    }
  });

  const averagePerActiveDay =
    activeDays > 0 ? Number((totalCompleted / activeDays).toFixed(1)) : 0;

  return {
    weeks,
    monthLabels,
    totalCompleted,
    activeDays,
    averagePerActiveDay,
    mostProductiveDay,
  };
}

/**
 * Returns sorted (descending) list of calendar years present in completion history,
 * always including the current year.
 */
export function getAvailableYears(eventsByDate = {}, todayKey = toLocalDateKey()) {
  const currentYear = Number(todayKey.slice(0, 4)) || new Date().getFullYear();
  const years = new Set([currentYear]);

  Object.keys(eventsByDate).forEach((dateKey) => {
    const events = eventsByDate[dateKey];
    if (!Array.isArray(events) || events.length === 0) return;
    const yr = Number(dateKey.slice(0, 4));
    if (!Number.isNaN(yr) && yr > 1970) {
      years.add(yr);
    }
  });

  return Array.from(years).sort((a, b) => b - a);
}

/**
 * Builds a calendar grid for a specific year, aligned to Sunday-Saturday week columns:
 * - For the current year: generates dates only from Jan 1 up to todayKey (partial final week, no future cells).
 * - For previous years: generates the complete Jan 1 – Dec 31 grid (365 or 366 days).
 */
export function buildYearGrid(eventsByDate = {}, year, todayKey = toLocalDateKey()) {
  const currentYear = Number(todayKey.slice(0, 4));
  const targetYear = Number(year) || currentYear;
  const startKey = `${targetYear}-01-01`;
  const endKey = `${targetYear}-12-31`;
  const effectiveEndKey =
    targetYear === currentYear && todayKey < endKey ? todayKey : endKey;
  const gridStartKey = getWeekStartKey(startKey);

  const days = [];
  let cursorKey = gridStartKey;
  let totalCompleted = 0;
  let activeDays = 0;
  let mostProductiveDay = null;

  while (cursorKey && cursorKey <= effectiveEndKey) {
    const isPadding = cursorKey < startKey;
    const dateObj = parseLocalDateKey(cursorKey);
    const dayEvents = !isPadding ? eventsByDate[cursorKey] || [] : [];
    const completedTasks = dayEvents.length;
    const level = isPadding ? 0 : getIntensityLevel(completedTasks);
    const score = isPadding ? 0 : computeDailyScore(completedTasks);

    if (!isPadding && completedTasks > 0) {
      activeDays += 1;
      totalCompleted += completedTasks;
      if (
        !mostProductiveDay ||
        completedTasks > mostProductiveDay.completedTasks
      ) {
        mostProductiveDay = {
          date: cursorKey,
          formattedDate: formatDateKeyReadable(cursorKey),
          completedTasks,
          score,
        };
      }
    }

    days.push({
      date: cursorKey,
      formattedDate: formatDateKeyReadable(cursorKey),
      monthIndex: dateObj.getMonth(),
      monthLabel: MONTH_NAMES[dateObj.getMonth()],
      dayOfMonth: dateObj.getDate(),
      dayOfWeek: dateObj.getDay(),
      completedTasks,
      score,
      level,
      intensityLabel: getIntensityLabel(level),
      events: dayEvents,
      isPadding,
    });

    cursorKey = addDaysToDateKey(cursorKey, 1);
  }

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((week, weekIdx) => {
    const firstValidDay = week.find((d) => !d.isPadding && d.dayOfMonth <= 7);
    if (firstValidDay && firstValidDay.monthIndex !== lastMonth) {
      monthLabels.push({
        label: firstValidDay.monthLabel,
        weekIndex: weekIdx,
      });
      lastMonth = firstValidDay.monthIndex;
    }
  });

  const averagePerActiveDay =
    activeDays > 0 ? Number((totalCompleted / activeDays).toFixed(1)) : 0;

  return {
    year: targetYear,
    weeks,
    monthLabels,
    totalCompleted,
    activeDays,
    averagePerActiveDay,
    mostProductiveDay,
  };
}

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function computeWeeklySummary(eventsByDate = {}, todayKey = toLocalDateKey()) {
  const weekStartKey = getWeekStartKey(todayKey);
  const dailyBreakdown = [];
  let completedThisWeek = 0;
  let activeDaysThisWeek = 0;
  let mostProductiveDay = null;
  let daysElapsed = 0;

  for (let i = 0; i < 7; i += 1) {
    const key = addDaysToDateKey(weekStartKey, i);
    const isFuture = key > todayKey;
    const count = isFuture ? 0 : (eventsByDate[key] || []).length;
    const score = computeDailyScore(count);

    if (!isFuture) {
      daysElapsed += 1;
      completedThisWeek += count;
      if (count > 0) {
        activeDaysThisWeek += 1;
        if (!mostProductiveDay || count > mostProductiveDay.completed) {
          mostProductiveDay = {
            date: key,
            day: SHORT_WEEKDAYS[i],
            formattedDate: formatDateKeyReadable(key),
            completed: count,
          };
        }
      }
    }

    dailyBreakdown.push({
      date: key,
      day: SHORT_WEEKDAYS[i],
      completed: count,
      score,
      isFuture,
    });
  }

  const averageDaily =
    daysElapsed > 0 ? Number((completedThisWeek / daysElapsed).toFixed(1)) : 0;

  return {
    completedThisWeek,
    activeDaysThisWeek,
    mostProductiveDay,
    averageDaily,
    dailyBreakdown,
  };
}

export function computeMonthlySummary(eventsByDate = {}, todayKey = toLocalDateKey()) {
  const currentMonthPrefix = getMonthPrefix(todayKey);
  const prevMonthPrefix = getPreviousMonthPrefix(todayKey);

  let completedThisMonth = 0;
  let activeDaysThisMonth = 0;
  let bestDay = null;
  let completedPreviousMonth = 0;

  Object.entries(eventsByDate).forEach(([dateKey, events]) => {
    const count = Array.isArray(events) ? events.length : 0;
    if (count === 0) return;

    if (dateKey.startsWith(currentMonthPrefix) && dateKey <= todayKey) {
      completedThisMonth += count;
      activeDaysThisMonth += 1;
      if (!bestDay || count > bestDay.completed) {
        bestDay = {
          date: dateKey,
          formattedDate: formatDateKeyReadable(dateKey),
          completed: count,
        };
      }
    } else if (dateKey.startsWith(prevMonthPrefix)) {
      completedPreviousMonth += count;
    }
  });

  const delta = completedThisMonth - completedPreviousMonth;
  let comparisonPercent = null;
  if (completedPreviousMonth > 0) {
    comparisonPercent = Math.round((delta / completedPreviousMonth) * 100);
  }

  return {
    completedThisMonth,
    activeDaysThisMonth,
    bestDay,
    completedPreviousMonth,
    delta,
    comparisonPercent,
  };
}
