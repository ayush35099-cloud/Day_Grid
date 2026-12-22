import { toLocalDateKey } from '../utils/dateUtils.js';
import { getScopedStorageKey } from '../utils/storageScope.js';

export const FOCUS_SESSIONS_KEY = 'daygrid_focus_sessions_v1';

export const FOCUS_PRESETS = {
  focus: { id: 'focus', label: 'Focus', minutes: 25, seconds: 25 * 60 },
  shortBreak: { id: 'shortBreak', label: 'Short Break', minutes: 5, seconds: 5 * 60 },
  longBreak: { id: 'longBreak', label: 'Long Break', minutes: 15, seconds: 15 * 60 },
};

function generateSessionId(existing = []) {
  const ids = new Set(existing.map((s) => s.id));
  let candidate = '';
  do {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      candidate = `focus_${crypto.randomUUID()}`;
    } else {
      candidate = `focus_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
  } while (ids.has(candidate));
  return candidate;
}

export function loadFocusSessions(profileId = null) {
  try {
    const raw = localStorage.getItem(getScopedStorageKey(FOCUS_SESSIONS_KEY, profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFocusSessions(sessions, profileId = null) {
  try {
    localStorage.setItem(
      getScopedStorageKey(FOCUS_SESSIONS_KEY, profileId),
      JSON.stringify(sessions)
    );
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Records a completed focus or break session while preventing duplicates
 * via runId + completedAt. Interrupted or reset sessions are never recorded.
 */
export function recordFocusSession(existingSessions = [], payload) {
  if (!payload || !payload.runId || !payload.durationSeconds || payload.durationSeconds <= 0) {
    return existingSessions;
  }

  const isDuplicate = existingSessions.some((s) => s.runId === payload.runId);
  if (isDuplicate) return existingSessions;

  const completedAt = payload.completedAt || new Date().toISOString();
  const dateKey = payload.dateKey || toLocalDateKey(completedAt);

  const entry = {
    id: generateSessionId(existingSessions),
    runId: payload.runId,
    mode: payload.mode || 'focus',
    durationSeconds: payload.durationSeconds,
    durationMinutes: Math.round(payload.durationSeconds / 60),
    taskId: payload.taskId || null,
    taskTitle: payload.taskTitle || 'Deep Focus Session',
    completedAt,
    dateKey,
  };

  return [entry, ...existingSessions];
}

export function getTodayFocusSummary(sessions = [], todayKey = toLocalDateKey()) {
  const todayFocusSessions = sessions.filter(
    (s) => s.dateKey === todayKey && s.mode === 'focus'
  );
  const totalFocusSecondsToday = todayFocusSessions.reduce(
    (sum, s) => sum + (Number(s.durationSeconds) || 0),
    0
  );

  return {
    completedSessionsToday: todayFocusSessions.length,
    totalFocusSecondsToday,
    totalFocusMinutesToday: Math.round(totalFocusSecondsToday / 60),
    todaySessions: todayFocusSessions,
  };
}

export function formatFocusDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(totalMinutes || 0));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}
