import {
  addDaysToDateKey,
  formatDateKeyReadable,
  getWeekStartKey,
  toLocalDateKey,
} from '../utils/dateUtils.js';
import { computeDailyScore } from '../utils/productivityUtils.js';
import { PRIORITIES } from '../utils/taskUtils.js';

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Returns sorted list of weekStartKeys (descending) that have activity
 * or are the current week.
 */
export function getAvailableWeekStarts(
  completionEvents = [],
  focusSessions = [],
  tasks = [],
  todayKey = toLocalDateKey()
) {
  const currentWeekStart = getWeekStartKey(todayKey);
  const weekStarts = new Set([currentWeekStart]);

  completionEvents.forEach((evt) => {
    const key = evt.dateKey || toLocalDateKey(evt.timestamp);
    if (key) weekStarts.add(getWeekStartKey(key));
  });

  focusSessions.forEach((s) => {
    const key = s.dateKey || toLocalDateKey(s.completedAt);
    if (key) weekStarts.add(getWeekStartKey(key));
  });

  tasks.forEach((t) => {
    if (t.createdAt) {
      const key = toLocalDateKey(t.createdAt);
      if (key) weekStarts.add(getWeekStartKey(key));
    }
  });

  return Array.from(weekStarts)
    .filter((ws) => ws <= currentWeekStart)
    .sort((a, b) => b.localeCompare(a));
}

function buildSingleWeekMetrics({
  weekStartKey,
  tasks = [],
  completionEvents = [],
  focusSessions = [],
  todayKey = toLocalDateKey(),
}) {
  const weekEndKey = addDaysToDateKey(weekStartKey, 6);

  const weekEvents = completionEvents.filter((evt) => {
    const key = evt.dateKey || toLocalDateKey(evt.timestamp);
    return key >= weekStartKey && key <= weekEndKey;
  });

  // Only count completed focus sessions (exclude break sessions)
  const weekFocusSessions = focusSessions.filter((s) => {
    if (s.mode !== 'focus') return false;
    const key = s.dateKey || toLocalDateKey(s.completedAt);
    return key >= weekStartKey && key <= weekEndKey;
  });

  const tasksCreatedCount = tasks.filter((t) => {
    if (!t.createdAt) return false;
    const key = toLocalDateKey(t.createdAt);
    return key >= weekStartKey && key <= weekEndKey;
  }).length;

  const tasksCompletedCount = weekEvents.length;
  const totalFocusSeconds = weekFocusSessions.reduce(
    (sum, s) => sum + (Number(s.durationSeconds) || 0),
    0
  );
  const totalFocusMinutes = Math.round(totalFocusSeconds / 60);
  const completedFocusSessionsCount = weekFocusSessions.length;

  const denominator = Math.max(tasksCreatedCount, tasksCompletedCount);
  const completionRate =
    denominator > 0 ? Math.round((tasksCompletedCount / denominator) * 100) : 0;

  let daysElapsed = 0;
  const dailySeries = [];

  for (let i = 0; i < 7; i += 1) {
    const dateKey = addDaysToDateKey(weekStartKey, i);
    const isFuture = dateKey > todayKey;
    if (!isFuture) daysElapsed += 1;

    const dayCompleted = isFuture
      ? 0
      : weekEvents.filter(
          (e) => (e.dateKey || toLocalDateKey(e.timestamp)) === dateKey
        ).length;

    const dayFocusMinutes = isFuture
      ? 0
      : Math.round(
          weekFocusSessions
            .filter((s) => (s.dateKey || toLocalDateKey(s.completedAt)) === dateKey)
            .reduce((sum, s) => sum + (Number(s.durationSeconds) || 0), 0) / 60
        );

    dailySeries.push({
      dateKey,
      day: WEEKDAY_NAMES[i],
      completedTasks: dayCompleted,
      focusMinutes: dayFocusMinutes,
      score: isFuture ? 0 : computeDailyScore(dayCompleted),
      isFuture,
    });
  }

  const dailyAverageCompleted =
    daysElapsed > 0 ? Number((tasksCompletedCount / daysElapsed).toFixed(1)) : 0;

  const priorityBreakdown = PRIORITIES.map((p) => ({
    priority: p.value,
    code: p.code,
    completed: weekEvents.filter((e) => e.priority === p.value).length,
  }));

  return {
    weekStartKey,
    weekEndKey,
    rangeLabel: `${formatDateKeyReadable(weekStartKey)} – ${formatDateKeyReadable(weekEndKey)}`,
    tasksCompletedCount,
    tasksCreatedCount,
    completionRate,
    totalFocusMinutes,
    completedFocusSessionsCount,
    dailyAverageCompleted,
    dailySeries,
    priorityBreakdown,
  };
}

export function computeWeeklyReport({
  weekStartKey,
  tasks = [],
  completionEvents = [],
  focusSessions = [],
  todayKey = toLocalDateKey(),
}) {
  const current = buildSingleWeekMetrics({
    weekStartKey,
    tasks,
    completionEvents,
    focusSessions,
    todayKey,
  });

  const prevWeekStartKey = addDaysToDateKey(weekStartKey, -7);
  const previous = buildSingleWeekMetrics({
    weekStartKey: prevWeekStartKey,
    tasks,
    completionEvents,
    focusSessions,
    todayKey,
  });

  const comparison = {
    completedDelta: current.tasksCompletedCount - previous.tasksCompletedCount,
    focusMinutesDelta: current.totalFocusMinutes - previous.totalFocusMinutes,
    completionRateDelta: current.completionRate - previous.completionRate,
  };

  return {
    current,
    previous,
    comparison,
  };
}
