/**
 * DayGrid Chrome Extension — Background Service Worker (Manifest V3)
 *
 * Handles scheduling and firing desktop notifications via chrome.alarms and
 * chrome.notifications. Popup UI will be added in Phase 4, and Supabase sync
 * will be connected in Phase 5.
 */

const ALARM_PREFIX = 'daygrid_reminder_';
const STORAGE_TASKS_KEY = 'daygrid_tasks_v1';

/**
 * Schedules a Chrome alarm for a task if it is incomplete and has a valid
 * future reminder timestamp.
 */
export async function scheduleTaskReminder(task) {
  if (!task || !task.id) return;
  const alarmName = `${ALARM_PREFIX}${task.id}`;

  // Never schedule reminders for completed or cancelled tasks
  if (task.completed || task.notificationStatus === 'cancelled' || !task.reminderAt) {
    await chrome.alarms.clear(alarmName);
    return;
  }

  const triggerTime = new Date(task.reminderAt).getTime();
  if (Number.isNaN(triggerTime) || triggerTime <= Date.now()) {
    return;
  }

  await chrome.alarms.create(alarmName, { when: triggerTime });
}

/**
 * Cancels a scheduled reminder alarm (used when a task is completed or deleted).
 */
export async function cancelTaskReminder(taskId) {
  if (!taskId) return;
  await chrome.alarms.clear(`${ALARM_PREFIX}${taskId}`);
}

/**
 * Reconciles all stored tasks against active chrome.alarms so deleted or
 * completed tasks never fire stale reminders.
 */
export async function syncTaskAlarms(tasks = []) {
  const activeAlarms = await chrome.alarms.getAll();
  const validTaskIds = new Set(
    tasks
      .filter((t) => !t.completed && t.notificationStatus === 'scheduled' && t.reminderAt)
      .map((t) => t.id)
  );

  for (const alarm of activeAlarms) {
    if (!alarm.name.startsWith(ALARM_PREFIX)) continue;
    const taskId = alarm.name.slice(ALARM_PREFIX.length);
    if (!validTaskIds.has(taskId)) {
      await chrome.alarms.clear(alarm.name);
    }
  }

  for (const task of tasks) {
    if (validTaskIds.has(task.id)) {
      await scheduleTaskReminder(task);
    }
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.local.get(STORAGE_TASKS_KEY);
  const tasks = Array.isArray(result[STORAGE_TASKS_KEY]) ? result[STORAGE_TASKS_KEY] : [];
  await syncTaskAlarms(tasks);
});

chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== 'local' || !changes[STORAGE_TASKS_KEY]) return;
  const updatedTasks = Array.isArray(changes[STORAGE_TASKS_KEY].newValue)
    ? changes[STORAGE_TASKS_KEY].newValue
    : [];
  await syncTaskAlarms(updatedTasks);
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith(ALARM_PREFIX)) return;
  const taskId = alarm.name.slice(ALARM_PREFIX.length);

  const result = await chrome.storage.local.get(STORAGE_TASKS_KEY);
  const tasks = Array.isArray(result[STORAGE_TASKS_KEY]) ? result[STORAGE_TASKS_KEY] : [];
  const task = tasks.find((t) => t.id === taskId);

  // Guard: Do not notify if the task was deleted or already completed
  if (!task || task.completed || task.notificationStatus !== 'scheduled') {
    return;
  }

  await chrome.notifications.create(`daygrid_notif_${task.id}`, {
    type: 'basic',
    iconUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    title: `DayGrid Reminder · ${task.priority}`,
    message: task.title,
    priority: task.priority === 'Urgent' ? 2 : 1,
  });

  // Mark notification as sent
  const nextTasks = tasks.map((t) =>
    t.id === task.id ? { ...t, notificationStatus: 'sent' } : t
  );
  await chrome.storage.local.set({ [STORAGE_TASKS_KEY]: nextTasks });
});
