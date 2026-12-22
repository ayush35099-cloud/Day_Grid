import {
  addDaysToDateKey,
  parseLocalDateKey,
  toLocalDateKey,
} from '../utils/dateUtils.js';
import { getScopedStorageKey } from '../utils/storageScope.js';

export const MISSED_EVENTS_KEY = 'daygrid_missed_events_v1';
export const ACCOUNTABILITY_SETTINGS_KEY = 'daygrid_accountability_settings_v1';
export const ACCOUNTABILITY_SNOOZE_KEY = 'daygrid_accountability_snooze_v1';

export const DEFAULT_ACCOUNTABILITY_SETTINGS = {
  enabled: true,
  soundEnabled: true,
  volume: 0.7,
  snoozeMinutes: 10,
};

function generateMissedEventId(existing = []) {
  const ids = new Set(existing.map((e) => e.id));
  let candidate = '';
  do {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      candidate = `miss_${crypto.randomUUID()}`;
    } else {
      candidate = `miss_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
  } while (ids.has(candidate));
  return candidate;
}

export function loadAccountabilitySettings(profileId = null) {
  try {
    const raw = localStorage.getItem(
      getScopedStorageKey(ACCOUNTABILITY_SETTINGS_KEY, profileId)
    );
    if (!raw) return { ...DEFAULT_ACCOUNTABILITY_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ACCOUNTABILITY_SETTINGS,
      ...parsed,
      volume:
        typeof parsed.volume === 'number'
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_ACCOUNTABILITY_SETTINGS.volume,
      snoozeMinutes:
        typeof parsed.snoozeMinutes === 'number' && parsed.snoozeMinutes > 0
          ? parsed.snoozeMinutes
          : DEFAULT_ACCOUNTABILITY_SETTINGS.snoozeMinutes,
    };
  } catch {
    return { ...DEFAULT_ACCOUNTABILITY_SETTINGS };
  }
}

export function saveAccountabilitySettings(settings, profileId = null) {
  try {
    localStorage.setItem(
      getScopedStorageKey(ACCOUNTABILITY_SETTINGS_KEY, profileId),
      JSON.stringify(settings)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadMissedEvents(profileId = null) {
  try {
    const raw = localStorage.getItem(getScopedStorageKey(MISSED_EVENTS_KEY, profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMissedEvents(events, profileId = null) {
  try {
    localStorage.setItem(
      getScopedStorageKey(MISSED_EVENTS_KEY, profileId),
      JSON.stringify(events)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadSnoozeMap(profileId = null) {
  try {
    const raw = localStorage.getItem(
      getScopedStorageKey(ACCOUNTABILITY_SNOOZE_KEY, profileId)
    );
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSnoozeMap(snoozeMap, profileId = null) {
  try {
    localStorage.setItem(
      getScopedStorageKey(ACCOUNTABILITY_SNOOZE_KEY, profileId),
      JSON.stringify(snoozeMap)
    );
  } catch {
    // Ignore storage errors
  }
}

export function isTaskSnoozed(taskId, snoozeMap = {}, nowMs = Date.now()) {
  const untilIso = snoozeMap[taskId];
  if (!untilIso) return false;
  const untilMs = new Date(untilIso).getTime();
  return !Number.isNaN(untilMs) && untilMs > nowMs;
}

/**
 * Returns missed events within a rolling N-day window ending on todayKey.
 */
export function getRecentMissedEvents(
  missedEvents = [],
  todayKey = toLocalDateKey(),
  windowDays = 7
) {
  const windowStartKey = addDaysToDateKey(todayKey, -(windowDays - 1));
  return missedEvents.filter((evt) => {
    const key = evt.detectedDateKey || evt.dueDate;
    return key >= windowStartKey && key <= todayKey;
  });
}

/**
 * Detects newly missed tasks whose dueDate has fully passed (< todayKey)
 * and that are still incomplete, counting each task at most once.
 */
export function detectNewlyMissedTasks(
  tasks = [],
  existingMissedEvents = [],
  todayKey = toLocalDateKey()
) {
  const alreadyMissedIds = new Set(existingMissedEvents.map((e) => e.taskId));
  const newEvents = [];
  let updatedEvents = [...existingMissedEvents];
  const nowIso = new Date().toISOString();

  for (const task of tasks) {
    if (!task || !task.id || task.completed) continue;
    if (!task.dueDate || !parseLocalDateKey(task.dueDate)) continue;
    if (task.dueDate >= todayKey) continue; // Due today or future -> NOT missed
    if (alreadyMissedIds.has(task.id)) continue; // Count each task only once

    alreadyMissedIds.add(task.id);
    const recentCount =
      getRecentMissedEvents(updatedEvents, todayKey, 7).length + 1;
    const escalationLevel = recentCount === 1 ? 1 : recentCount === 2 ? 2 : 3;

    const evt = {
      id: generateMissedEventId(updatedEvents),
      taskId: task.id,
      taskTitle: task.title,
      priority: task.priority || 'Medium',
      dueDate: task.dueDate,
      detectedAt: nowIso,
      detectedDateKey: todayKey,
      recentCountAtDetection: recentCount,
      escalationLevel,
      dismissed: false,
    };

    updatedEvents = [...updatedEvents, evt];
    newEvents.push(evt);
  }

  return {
    missedEvents: updatedEvents,
    newlyDetected: newEvents,
  };
}

export function markMissedEventDismissed(missedEvents = [], taskId) {
  return missedEvents.map((evt) =>
    evt.taskId === taskId ? { ...evt, dismissed: true } : evt
  );
}
