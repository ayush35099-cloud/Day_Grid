import {
  addDaysToDateString,
  computeReminderAt,
  getTodayDateString,
} from '../utils/taskUtils.js';
import {
  calculateNextOccurrenceDate,
  normalizeRecurrence,
} from '../utils/recurrenceUtils.js';
import { getScopedStorageKey } from '../utils/storageScope.js';

const STORAGE_KEY = 'daygrid_tasks_v1';

function generateUniqueId(existingTasks = [], prefix = 'task_') {
  const existingIds = new Set(existingTasks.map((t) => t.id));
  let candidate = '';
  do {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      candidate = `${prefix}${crypto.randomUUID()}`;
    } else {
      candidate = `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
  } while (existingIds.has(candidate));
  return candidate;
}

function normalizeSubtasks(subtasks = []) {
  if (!Array.isArray(subtasks)) return [];
  return subtasks
    .filter((s) => s && typeof s.title === 'string' && s.title.trim().length > 0)
    .map((s, idx) => ({
      id: s.id || `sub_${Date.now()}_${idx}`,
      title: s.title.trim(),
      completed: Boolean(s.completed),
    }));
}

function getInitialSeedTasks() {
  const today = getTodayDateString();
  const yesterday = addDaysToDateString(today, -1);
  const tomorrow = addDaysToDateString(today, 1);
  const nextWeek = addDaysToDateString(today, 3);
  const nowIso = new Date().toISOString();

  return [
    {
      id: 'task_seed_1',
      title: 'Implement API rate-limiting middleware',
      description: 'Add token bucket limiter for public endpoints and update integration tests.',
      priority: 'Urgent',
      dueDate: today,
      category: 'Coding',
      tags: ['backend', 'security'],
      subtasks: [],
      dependsOn: [],
      recurrence: null,
      seriesId: null,
      occurrenceIndex: 1,
      reminderDate: tomorrow,
      reminderTime: '09:30',
      reminderAt: computeReminderAt(tomorrow, '09:30'),
      notificationStatus: 'scheduled',
      completed: false,
      createdAt: nowIso,
      completedAt: null,
      completionHistory: [],
    },
    {
      id: 'task_seed_2',
      title: 'Finalize Q1 product roadmap brief',
      description: 'Align engineering milestones with design review feedback.',
      priority: 'High',
      dueDate: today,
      category: 'Work',
      tags: ['planning'],
      subtasks: [],
      dependsOn: [],
      recurrence: null,
      seriesId: null,
      occurrenceIndex: 1,
      reminderDate: '',
      reminderTime: '',
      reminderAt: null,
      notificationStatus: 'none',
      completed: false,
      createdAt: nowIso,
      completedAt: null,
      completionHistory: [],
    },
    {
      id: 'task_seed_3',
      title: 'Review system design notes on caching',
      description: 'Read chapter 4 and summarize cache invalidation trade-offs.',
      priority: 'Medium',
      dueDate: tomorrow,
      category: 'Study',
      tags: ['architecture'],
      subtasks: [],
      dependsOn: [],
      recurrence: null,
      seriesId: null,
      occurrenceIndex: 1,
      reminderDate: '',
      reminderTime: '',
      reminderAt: null,
      notificationStatus: 'none',
      completed: false,
      createdAt: nowIso,
      completedAt: null,
      completionHistory: [],
    },
    {
      id: 'task_seed_4',
      title: 'Update DayGrid project milestone tracker',
      description: 'Prepare Phase 2 acceptance checklist and verify edge cases.',
      priority: 'High',
      dueDate: yesterday,
      category: 'Projects',
      tags: ['daygrid'],
      subtasks: [],
      dependsOn: [],
      recurrence: null,
      seriesId: null,
      occurrenceIndex: 1,
      reminderDate: '',
      reminderTime: '',
      reminderAt: null,
      notificationStatus: 'none',
      completed: false,
      createdAt: nowIso,
      completedAt: null,
      completionHistory: [],
    },
    {
      id: 'task_seed_5',
      title: 'Schedule annual health checkup',
      description: 'Book morning slot at clinic before Friday.',
      priority: 'Low',
      dueDate: nextWeek,
      category: 'Personal',
      tags: ['health'],
      subtasks: [],
      dependsOn: [],
      recurrence: null,
      seriesId: null,
      occurrenceIndex: 1,
      reminderDate: '',
      reminderTime: '',
      reminderAt: null,
      notificationStatus: 'none',
      completed: false,
      createdAt: nowIso,
      completedAt: null,
      completionHistory: [],
    },
    {
      id: 'task_seed_6',
      title: 'Refactor dashboard card layout tokens',
      description: 'Standardize border and spacing tokens across overview widgets.',
      priority: 'Medium',
      dueDate: today,
      category: 'Coding',
      tags: ['ui', 'tailwind'],
      subtasks: [],
      dependsOn: [],
      recurrence: null,
      seriesId: null,
      occurrenceIndex: 1,
      reminderDate: '',
      reminderTime: '',
      reminderAt: null,
      notificationStatus: 'none',
      completed: true,
      createdAt: nowIso,
      completedAt: nowIso,
      completionHistory: [{ action: 'completed', timestamp: nowIso }],
    },
  ];
}

function normalizeTask(task) {
  const reminderDate = task.reminderDate || '';
  const reminderTime = task.reminderTime || '';
  const reminderAt = task.reminderAt || computeReminderAt(reminderDate, reminderTime);
  const notificationStatus =
    task.notificationStatus || (reminderAt && !task.completed ? 'scheduled' : 'none');

  return {
    ...task,
    subtasks: normalizeSubtasks(task.subtasks),
    dependsOn: Array.isArray(task.dependsOn) ? task.dependsOn : [],
    recurrence: normalizeRecurrence(task.recurrence, task.dueDate),
    seriesId: task.seriesId || null,
    occurrenceIndex: task.occurrenceIndex || 1,
    reminderDate,
    reminderTime,
    reminderAt,
    notificationStatus,
  };
}

export function loadTasks(profileId = null) {
  try {
    const key = getScopedStorageKey(STORAGE_KEY, profileId);
    const raw = localStorage.getItem(key);
    if (raw === null) {
      const seeded = getInitialSeedTasks();
      saveTasks(seeded, profileId);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map(normalizeTask);
  } catch {
    return [];
  }
}

export function saveTasks(tasks, profileId = null) {
  try {
    const key = getScopedStorageKey(STORAGE_KEY, profileId);
    localStorage.setItem(key, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createTaskRecord(existingTasks, input) {
  const nowIso = new Date().toISOString();
  const reminderDate = input.reminderDate || '';
  const reminderTime = input.reminderTime || '';
  const reminderAt = computeReminderAt(reminderDate, reminderTime);
  const recurrence = normalizeRecurrence(input.recurrence, input.dueDate);
  const seriesId = recurrence
    ? input.seriesId || `series_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    : null;

  const newTask = {
    id: generateUniqueId(existingTasks),
    title: input.title.trim(),
    description: (input.description || '').trim(),
    priority: input.priority || 'Medium',
    dueDate: input.dueDate || '',
    category: input.category || 'Work',
    tags: Array.isArray(input.tags) ? input.tags : [],
    subtasks: normalizeSubtasks(input.subtasks),
    dependsOn: Array.isArray(input.dependsOn) ? input.dependsOn : [],
    recurrence,
    seriesId,
    occurrenceIndex: input.occurrenceIndex || 1,
    reminderDate,
    reminderTime,
    reminderAt,
    notificationStatus: reminderAt ? 'scheduled' : 'none',
    completed: false,
    createdAt: nowIso,
    completedAt: null,
    completionHistory: [],
  };
  return [newTask, ...existingTasks];
}

export function updateTaskRecord(existingTasks, id, updates) {
  return existingTasks.map((task) => {
    if (task.id !== id) return task;

    const nextDueDate = updates.dueDate !== undefined ? updates.dueDate : task.dueDate;
    const nextReminderDate =
      updates.reminderDate !== undefined ? updates.reminderDate : task.reminderDate || '';
    const nextReminderTime =
      updates.reminderTime !== undefined ? updates.reminderTime : task.reminderTime || '';
    const nextReminderAt = computeReminderAt(nextReminderDate, nextReminderTime);

    let nextNotificationStatus = task.notificationStatus || 'none';
    if (!nextReminderAt) {
      nextNotificationStatus = 'none';
    } else if (task.completed) {
      nextNotificationStatus = 'cancelled';
    } else if (
      nextReminderAt !== task.reminderAt ||
      nextNotificationStatus === 'cancelled' ||
      nextNotificationStatus === 'none'
    ) {
      nextNotificationStatus = 'scheduled';
    }

    const nextRecurrence =
      updates.recurrence !== undefined
        ? normalizeRecurrence(updates.recurrence, nextDueDate)
        : task.recurrence;

    const nextSeriesId = nextRecurrence
      ? task.seriesId || `series_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      : null;

    return {
      ...task,
      title: updates.title !== undefined ? updates.title.trim() : task.title,
      description:
        updates.description !== undefined
          ? updates.description.trim()
          : task.description,
      priority: updates.priority ?? task.priority,
      dueDate: nextDueDate,
      category: updates.category ?? task.category,
      tags: Array.isArray(updates.tags) ? updates.tags : task.tags,
      subtasks:
        updates.subtasks !== undefined
          ? normalizeSubtasks(updates.subtasks)
          : task.subtasks || [],
      dependsOn:
        updates.dependsOn !== undefined ? updates.dependsOn : task.dependsOn || [],
      recurrence: nextRecurrence,
      seriesId: nextSeriesId,
      reminderDate: nextReminderDate,
      reminderTime: nextReminderTime,
      reminderAt: nextReminderAt,
      notificationStatus: nextNotificationStatus,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function deleteTaskRecord(existingTasks, id) {
  return existingTasks
    .filter((task) => task.id !== id)
    .map((task) =>
      Array.isArray(task.dependsOn) && task.dependsOn.includes(id)
        ? { ...task, dependsOn: task.dependsOn.filter((d) => d !== id) }
        : task
    );
}

/**
 * Generates the next occurrence for a completed recurring task while preventing
 * duplicates (same seriesId + dueDate).
 */
export function generateNextRecurringTask(existingTasks, completedTask) {
  if (!completedTask || !completedTask.recurrence) return existingTasks;

  const baseDate =
    completedTask.dueDate ||
    completedTask.recurrence.startDate ||
    getTodayDateString();
  const nextDueDate = calculateNextOccurrenceDate(baseDate, completedTask.recurrence);
  if (!nextDueDate) return existingTasks;

  const seriesId = completedTask.seriesId || completedTask.id;
  const alreadyExists = existingTasks.some(
    (t) => t.seriesId === seriesId && t.dueDate === nextDueDate
  );
  if (alreadyExists) return existingTasks;

  const resetSubtasks = Array.isArray(completedTask.subtasks)
    ? completedTask.subtasks.map((s) => ({ ...s, completed: false }))
    : [];

  return createTaskRecord(existingTasks, {
    title: completedTask.title,
    description: completedTask.description,
    priority: completedTask.priority,
    dueDate: nextDueDate,
    category: completedTask.category,
    tags: completedTask.tags,
    subtasks: resetSubtasks,
    dependsOn: [],
    recurrence: completedTask.recurrence,
    seriesId,
    occurrenceIndex: (completedTask.occurrenceIndex || 1) + 1,
    reminderDate: completedTask.reminderTime ? nextDueDate : '',
    reminderTime: completedTask.reminderTime || '',
  });
}

export function toggleTaskCompletionRecord(existingTasks, id) {
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  let completedRecurringTask = null;

  const updated = existingTasks.map((task) => {
    if (task.id !== id) return task;
    const nextCompleted = !task.completed;
    const history = Array.isArray(task.completionHistory)
      ? [...task.completionHistory]
      : [];

    history.push({
      action: nextCompleted ? 'completed' : 'reopened',
      timestamp: nowIso,
    });

    let nextNotificationStatus = task.notificationStatus || 'none';
    if (nextCompleted) {
      if (nextNotificationStatus === 'scheduled') {
        nextNotificationStatus = 'cancelled';
      }
    } else if (task.reminderAt) {
      const reminderMs = new Date(task.reminderAt).getTime();
      nextNotificationStatus =
        !Number.isNaN(reminderMs) && reminderMs > nowMs
          ? 'scheduled'
          : task.notificationStatus;
    }

    const nextTask = {
      ...task,
      completed: nextCompleted,
      completedAt: nextCompleted ? nowIso : null,
      notificationStatus: nextNotificationStatus,
      completionHistory: history,
    };

    if (nextCompleted && nextTask.recurrence) {
      completedRecurringTask = nextTask;
    }

    return nextTask;
  });

  if (completedRecurringTask) {
    return generateNextRecurringTask(updated, completedRecurringTask);
  }

  return updated;
}

export function toggleSubtaskRecord(existingTasks, taskId, subtaskId) {
  return existingTasks.map((task) => {
    if (task.id !== taskId) return task;
    const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
    return {
      ...task,
      subtasks: subtasks.map((st) =>
        st.id === subtaskId ? { ...st, completed: !st.completed } : st
      ),
    };
  });
}

export function bulkCompleteTaskRecords(existingTasks, ids = []) {
  const remainingIds = new Set(ids);
  let nextTasks = [...existingTasks];
  const newlyCompleted = [];

  // Iteratively complete selected tasks whose prerequisites are all satisfied,
  // enabling selected prerequisite chains to complete in valid order.
  let progress = true;
  while (progress) {
    progress = false;
    const taskMap = new Map(nextTasks.map((t) => [t.id, t]));

    for (const id of Array.from(remainingIds)) {
      const target = taskMap.get(id);
      if (!target || target.completed) {
        remainingIds.delete(id);
        continue;
      }

      const deps = Array.isArray(target.dependsOn) ? target.dependsOn : [];
      const hasIncompleteDep = deps.some((depId) => {
        const dep = taskMap.get(depId);
        return dep && !dep.completed;
      });

      if (!hasIncompleteDep) {
        nextTasks = toggleTaskCompletionRecord(nextTasks, id);
        const updated = nextTasks.find((t) => t.id === id);
        if (updated) newlyCompleted.push(updated);
        remainingIds.delete(id);
        progress = true;
      }
    }
  }

  // Any remaining selected incomplete tasks are blocked by incomplete prerequisites
  const finalMap = new Map(nextTasks.map((t) => [t.id, t]));
  const blockedTasks = Array.from(remainingIds)
    .map((id) => finalMap.get(id))
    .filter((t) => t && !t.completed);

  return { tasks: nextTasks, newlyCompleted, blockedTasks };
}

export function bulkDeleteTaskRecords(existingTasks, ids = []) {
  const idSet = new Set(ids);
  return existingTasks
    .filter((t) => !idSet.has(t.id))
    .map((t) =>
      Array.isArray(t.dependsOn)
        ? { ...t, dependsOn: t.dependsOn.filter((d) => !idSet.has(d)) }
        : t
    );
}

export function bulkUpdateTaskField(existingTasks, ids = [], updates = {}) {
  const idSet = new Set(ids);
  return existingTasks.map((task) => {
    if (!idSet.has(task.id)) return task;
    return {
      ...task,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function markReminderSentRecord(existingTasks, id) {
  return existingTasks.map((task) => {
    if (task.id !== id || task.completed) return task;
    return {
      ...task,
      notificationStatus: 'sent',
    };
  });
}
