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
      // Bootstrap from currently completed tasks' latest completion entry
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
 * (same taskId + exact timestamp, or same taskId + same calendar date).
 */
export function recordCompletionEvent(existingEvents = [], payload) {
  if (!payload || !payload.taskId || !payload.timestamp) {
    return existingEvents;
  }

  const dateKey = payload.dateKey || toLocalDateKey(payload.timestamp);
  if (!dateKey) return existingEvents;

  const isDuplicate = existingEvents.some((evt) => {
    if (evt.taskId !== payload.taskId) return false;
    if (evt.timestamp === payload.timestamp) return true;
    const evtDateKey = evt.dateKey || toLocalDateKey(evt.timestamp);
    return evtDateKey === dateKey;
  });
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

/**
 * Removes the specific completion event belonging to a task when unchecked.
 * Matches exact (taskId + timestamp) first; otherwise removes only the most
 * recent event for that task on the specified dateKey, leaving historical
 * dates and other tasks untouched.
 */
export function removeCompletionEvent(
  existingEvents = [],
  { taskId, timestamp = null, dateKey = null } = {}
) {
  if (!taskId || !Array.isArray(existingEvents) || existingEvents.length === 0) {
    return existingEvents;
  }

  if (timestamp) {
    const exactIdx = existingEvents.findIndex(
      (evt) => evt.taskId === taskId && evt.timestamp === timestamp
    );
    if (exactIdx !== -1) {
      return [
        ...existingEvents.slice(0, exactIdx),
        ...existingEvents.slice(exactIdx + 1),
      ];
    }
  }

  const targetDateKey = dateKey || (timestamp ? toLocalDateKey(timestamp) : null);
  if (!targetDateKey) {
    return existingEvents;
  }

  let matchIdx = -1;
  for (let i = existingEvents.length - 1; i >= 0; i -= 1) {
    const evt = existingEvents[i];
    const evtDateKey = evt.dateKey || toLocalDateKey(evt.timestamp);
    if (evt.taskId === taskId && evtDateKey === targetDateKey) {
      matchIdx = i;
      break;
    }
  }

  if (matchIdx === -1) return existingEvents;

  return [
    ...existingEvents.slice(0, matchIdx),
    ...existingEvents.slice(matchIdx + 1),
  ];
}

/**
 * Synchronizes completionEvents when a single task is toggled between
 * incomplete and completed states.
 */
export function syncCompletionEventsForTaskToggle(
  existingEvents = [],
  { previousTask, updatedTask } = {}
) {
  if (!previousTask || !updatedTask) return existingEvents;

  // Checked: incomplete -> completed
  if (!previousTask.completed && updatedTask.completed && updatedTask.completedAt) {
    return recordCompletionEvent(existingEvents, {
      taskId: updatedTask.id,
      taskTitle: updatedTask.title,
      priority: updatedTask.priority,
      category: updatedTask.category,
      timestamp: updatedTask.completedAt,
    });
  }

  // Unchecked: completed -> incomplete
  if (previousTask.completed && !updatedTask.completed) {
    let timestampToRemove = previousTask.completedAt || null;
    if (!timestampToRemove && Array.isArray(previousTask.completionHistory)) {
      for (let i = previousTask.completionHistory.length - 1; i >= 0; i -= 1) {
        const entry = previousTask.completionHistory[i];
        if (entry?.action === 'completed' && entry.timestamp) {
          timestampToRemove = entry.timestamp;
          break;
        }
      }
    }
    const dateKey = timestampToRemove ? toLocalDateKey(timestampToRemove) : null;
    return removeCompletionEvent(existingEvents, {
      taskId: previousTask.id,
      timestamp: timestampToRemove,
      dateKey,
    });
  }

  return existingEvents;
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
