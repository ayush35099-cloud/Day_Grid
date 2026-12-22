import { toLocalDateKey } from '../utils/dateUtils.js';
import { getScopedStorageKey } from '../utils/storageScope.js';

const HISTORY_STORAGE_KEY = 'daygrid_completion_history_v1';

function generateEventId(existingEvents = []) {
  const existingIds = new Set(existingEvents.map((e) => e.id));
  let candidate = '';
  do {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      candidate = `evt_${crypto.randomUUID()}`;
    } else {
      candidate = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
  } while (existingIds.has(candidate));
  return candidate;
}

export function loadCompletionEvents(seedTasks = [], profileId = null) {
  try {
    const key = getScopedStorageKey(HISTORY_STORAGE_KEY, profileId);
    const raw = localStorage.getItem(key);
    if (raw === null) {
      // Bootstrap from any existing Phase 2 completed task history entries
      let bootstrapped = [];
      seedTasks.forEach((task) => {
        if (!Array.isArray(task.completionHistory)) return;
        task.completionHistory.forEach((entry) => {
          if (entry.action === 'completed' && entry.timestamp) {
            bootstrapped = recordCompletionEvent(bootstrapped, {
              taskId: task.id,
              taskTitle: task.title,
              priority: task.priority,
              category: task.category,
              timestamp: entry.timestamp,
            });
          }
        });
      });
      saveCompletionEvents(bootstrapped, profileId);
      return bootstrapped;
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCompletionEvents(events, profileId = null) {
  try {
    const key = getScopedStorageKey(HISTORY_STORAGE_KEY, profileId);
    localStorage.setItem(key, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Appends a genuine completion event while preventing duplicates
 * (same taskId + exact timestamp).
 */
export function recordCompletionEvent(existingEvents = [], payload) {
  if (!payload || !payload.taskId || !payload.timestamp) {
    return existingEvents;
  }

  const dateKey = payload.dateKey || toLocalDateKey(payload.timestamp);
  if (!dateKey) return existingEvents;

  const isDuplicate = existingEvents.some(
    (evt) =>
      evt.taskId === payload.taskId && evt.timestamp === payload.timestamp
  );
  if (isDuplicate) return existingEvents;

  const nextEvent = {
    id: generateEventId(existingEvents),
    taskId: payload.taskId,
    taskTitle: payload.taskTitle || 'Untitled Task',
    priority: payload.priority || 'Medium',
    category: payload.category || 'Work',
    timestamp: payload.timestamp,
    dateKey,
  };

  return [...existingEvents, nextEvent];
}

export function groupEventsByDate(events = []) {
  return events.reduce((acc, evt) => {
    const key = evt.dateKey || toLocalDateKey(evt.timestamp);
    if (!key) return acc;
    if (!acc[key]) acc[key] = [];
    acc[key].push(evt);
    return acc;
  }, {});
}
