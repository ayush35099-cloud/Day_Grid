import { sanitizeFocusAlarmSettings } from './focusService.js';

export const BACKUP_SCHEMA_VERSION = 1;

function sanitizeSnoozeMap(rawSnoozeMap) {
  if (!rawSnoozeMap || typeof rawSnoozeMap !== 'object' || Array.isArray(rawSnoozeMap)) {
    return {};
  }
  const clean = {};
  Object.entries(rawSnoozeMap).forEach(([taskId, untilIso]) => {
    if (typeof taskId !== 'string' || !taskId) return;
    if (typeof untilIso !== 'string') return;
    const ms = new Date(untilIso).getTime();
    if (!Number.isNaN(ms)) {
      clean[taskId] = untilIso;
    }
  });
  return clean;
}

export function buildBackupPayload({
  tasks = [],
  completionEvents = [],
  focusSessions = [],
  dailyPlan = null,
  templates = [],
  missedEvents = [],
  accountabilitySettings = null,
  snoozeMap = {},
  focusAlarmSettings = null,
}) {
  return {
    app: 'DayGrid',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      tasks,
      completionEvents,
      focusSessions,
      dailyPlan,
      templates,
      missedEvents,
      accountabilitySettings,
      snoozeMap: sanitizeSnoozeMap(snoozeMap),
      focusAlarmSettings: focusAlarmSettings
        ? sanitizeFocusAlarmSettings(focusAlarmSettings)
        : null,
    },
  };
}

export function validateBackupPayload(rawText) {
  try {
    const parsed = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, error: 'Backup file must be a valid JSON object.' };
    }

    if (parsed.app !== 'DayGrid' || typeof parsed.schemaVersion !== 'number') {
      return { valid: false, error: 'Unrecognized DayGrid backup format.' };
    }

    if (!parsed.data || typeof parsed.data !== 'object') {
      return { valid: false, error: 'Backup is missing the data payload.' };
    }

    const { data } = parsed;
    if (!Array.isArray(data.tasks)) {
      return { valid: false, error: 'Backup tasks must be an array.' };
    }

    const invalidTask = data.tasks.find(
      (t) => !t || typeof t !== 'object' || typeof t.id !== 'string' || typeof t.title !== 'string'
    );
    if (invalidTask) {
      return { valid: false, error: 'One or more task records are invalid or missing an ID/title.' };
    }

    const completionEvents = Array.isArray(data.completionEvents) ? data.completionEvents : [];
    const focusSessions = Array.isArray(data.focusSessions) ? data.focusSessions : [];
    const templates = Array.isArray(data.templates) ? data.templates : [];
    const missedEvents = Array.isArray(data.missedEvents) ? data.missedEvents : [];
    const snoozeMap = sanitizeSnoozeMap(data.snoozeMap);

    return {
      valid: true,
      error: null,
      summary: {
        exportedAt: parsed.exportedAt || null,
        tasksCount: data.tasks.length,
        completionEventsCount: completionEvents.length,
        focusSessionsCount: focusSessions.length,
        templatesCount: templates.length,
        missedEventsCount: missedEvents.length,
        snoozeCount: Object.keys(snoozeMap).length,
        hasDailyPlan: Boolean(data.dailyPlan && Array.isArray(data.dailyPlan.items)),
      },
      data: {
        tasks: data.tasks,
        completionEvents,
        focusSessions,
        dailyPlan: data.dailyPlan || null,
        templates,
        missedEvents,
        accountabilitySettings: data.accountabilitySettings || null,
        snoozeMap,
        focusAlarmSettings: data.focusAlarmSettings
          ? sanitizeFocusAlarmSettings(data.focusAlarmSettings)
          : null,
      },
    };
  } catch {
    return { valid: false, error: 'Invalid JSON file. Could not parse backup.' };
  }
}
