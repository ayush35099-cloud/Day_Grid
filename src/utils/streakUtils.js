import { addDaysToDateKey, toLocalDateKey } from './dateUtils.js';

/**
 * Computes current and longest streaks from a collection of active YYYY-MM-DD
 * date keys (each having >= 1 completed task).
 *
 * Current streak: consecutive calendar days ending today or yesterday.
 * Longest streak: maximum consecutive calendar days in history.
 */
export function calculateStreaks(activeDateKeys, todayKey = toLocalDateKey()) {
  const uniqueSorted = Array.from(
    new Set((activeDateKeys || []).filter(Boolean))
  ).sort();

  if (uniqueSorted.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const activeSet = new Set(uniqueSorted);

  // Longest streak across all sorted active dates
  let longestStreak = 1;
  let running = 1;

  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const prevPlusOne = addDaysToDateKey(uniqueSorted[i - 1], 1);
    if (uniqueSorted[i] === prevPlusOne) {
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
      }
    } else {
      running = 1;
    }
  }

  // Current streak: must end on todayKey or yesterdayKey
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  let anchor = null;
  if (activeSet.has(todayKey)) {
    anchor = todayKey;
  } else if (activeSet.has(yesterdayKey)) {
    anchor = yesterdayKey;
  }

  let currentStreak = 0;
  let cursor = anchor;
  while (cursor && activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  return { currentStreak, longestStreak };
}
