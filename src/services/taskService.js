import {
  addDaysToDateString,
  computeReminderAt,
  getTodayDateString,
} from '../utils/taskUtils.js';

const STORAGE_KEY = 'daygrid_tasks_v1';

function generateUniqueId(existingTasks = []) {
  const existingIds = new Set(existingTasks.map((t) => t.id));
  let candidate = '';
  do {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      candidate = `task_${crypto.randomUUID()}`;
    } else {
      candidate = `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
  } while (existingIds.has(candidate));
  return candidate;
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
    reminderDate,
    reminderTime,
    reminderAt,
    notificationStatus,
  };
}

export function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const seeded = getInitialSeedTasks();
      saveTasks(seeded);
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

export function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createTaskRecord(existingTasks, input) {
  const nowIso = new Date().toISOString();
  const reminderDate = input.reminderDate || '';
  const reminderTime = input.reminderTime || '';
  const reminderAt = computeReminderAt(reminderDate, reminderTime);

  const newTask = {
    id: generateUniqueId(existingTasks),
    title: input.title.trim(),
    description: (input.description || '').trim(),
    priority: input.priority || 'Medium',
    dueDate: input.dueDate || '',
    category: input.category || 'Work',
    tags: Array.isArray(input.tags) ? input.tags : [],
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

    return {
      ...task,
      title: updates.title !== undefined ? updates.title.trim() : task.title,
      description:
        updates.description !== undefined
          ? updates.description.trim()
          : task.description,
      priority: updates.priority ?? task.priority,
      dueDate: updates.dueDate ?? task.dueDate,
      category: updates.category ?? task.category,
      tags: Array.isArray(updates.tags) ? updates.tags : task.tags,
      reminderDate: nextReminderDate,
      reminderTime: nextReminderTime,
      reminderAt: nextReminderAt,
      notificationStatus: nextNotificationStatus,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function deleteTaskRecord(existingTasks, id) {
  return existingTasks.filter((task) => task.id !== id);
}

export function toggleTaskCompletionRecord(existingTasks, id) {
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();

  return existingTasks.map((task) => {
    if (task.id !== id) return task;
    const nextCompleted = !task.completed;
    const history = Array.isArray(task.completionHistory)
      ? [...task.completionHistory]
      : [];

    history.push({
      action: nextCompleted ? 'completed' : 'reopened',
      timestamp: nowIso,
    });

    // Prevent completed tasks from triggering unwanted reminders
    let nextNotificationStatus = task.notificationStatus || 'none';
    if (nextCompleted) {
      if (nextNotificationStatus === 'scheduled') {
        nextNotificationStatus = 'cancelled';
      }
    } else if (task.reminderAt) {
      const reminderMs = new Date(task.reminderAt).getTime();
      nextNotificationStatus =
        !Number.isNaN(reminderMs) && reminderMs > nowMs ? 'scheduled' : task.notificationStatus;
    }

    return {
      ...task,
      completed: nextCompleted,
      completedAt: nextCompleted ? nowIso : null,
      notificationStatus: nextNotificationStatus,
      completionHistory: history,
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
