import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createTaskRecord,
  deleteTaskRecord,
  loadTasks,
  markReminderSentRecord,
  saveTasks,
  toggleTaskCompletionRecord,
  updateTaskRecord,
} from '../services/taskService';
import {
  groupEventsByDate,
  loadCompletionEvents,
  recordCompletionEvent,
  saveCompletionEvents,
} from '../services/productivityService';
import { toLocalDateKey } from '../utils/dateUtils';
import {
  build365DayGrid,
  computeMonthlySummary,
  computeWeeklySummary,
} from '../utils/productivityUtils';
import { calculateStreaks } from '../utils/streakUtils';
import { getTodayDateString, isTodayTask } from '../utils/taskUtils';

const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState(() => loadTasks());
  const [completionEvents, setCompletionEvents] = useState(() =>
    loadCompletionEvents(loadTasks())
  );
  const [activeReminder, setActiveReminder] = useState(null);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveCompletionEvents(completionEvents);
  }, [completionEvents]);

  // In-app reminder scheduler (guards against completed/deleted tasks)
  useEffect(() => {
    const checkDueReminders = () => {
      const nowMs = Date.now();
      const dueTask = tasks.find((task) => {
        if (task.completed || task.notificationStatus !== 'scheduled' || !task.reminderAt) {
          return false;
        }
        const triggerMs = new Date(task.reminderAt).getTime();
        return !Number.isNaN(triggerMs) && triggerMs <= nowMs;
      });

      if (!dueTask) return;

      setTasks((prev) => markReminderSentRecord(prev, dueTask.id));
      setActiveReminder({
        id: dueTask.id,
        title: dueTask.title,
        priority: dueTask.priority,
      });

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`DayGrid Reminder · ${dueTask.priority}`, {
            body: dueTask.title,
          });
        } catch {
          // Ignore browser notification errors
        }
      }
    };

    checkDueReminders();
    const intervalId = setInterval(checkDueReminders, 15000);
    return () => clearInterval(intervalId);
  }, [tasks]);

  const addTask = (input) => {
    setTasks((prev) => createTaskRecord(prev, input));
  };

  const editTask = (id, updates) => {
    setTasks((prev) => updateTaskRecord(prev, id, updates));
  };

  const removeTask = (id) => {
    setTasks((prev) => deleteTaskRecord(prev, id));
    setActiveReminder((prev) => (prev?.id === id ? null : prev));
  };

  const toggleTask = (id) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;

    const updatedTasks = toggleTaskCompletionRecord(tasks, id);
    setTasks(updatedTasks);

    const updatedTarget = updatedTasks.find((t) => t.id === id);
    if (updatedTarget?.completed && updatedTarget.completedAt) {
      setCompletionEvents((prev) =>
        recordCompletionEvent(prev, {
          taskId: updatedTarget.id,
          taskTitle: updatedTarget.title,
          priority: updatedTarget.priority,
          category: updatedTarget.category,
          timestamp: updatedTarget.completedAt,
        })
      );
    }

    setActiveReminder((prev) => (prev?.id === id ? null : prev));
  };

  const dismissReminder = () => {
    setActiveReminder(null);
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const todayStr = getTodayDateString();
    const dueTodayPending = tasks.filter(
      (t) => !t.completed && isTodayTask(t, todayStr)
    ).length;

    return {
      total,
      completed,
      pending,
      completionRate,
      dueTodayPending,
    };
  }, [tasks]);

  const productivity = useMemo(() => {
    const todayKey = toLocalDateKey();
    const eventsByDate = groupEventsByDate(completionEvents);
    const grid = build365DayGrid(eventsByDate, todayKey);
    const streaks = calculateStreaks(Object.keys(eventsByDate), todayKey);
    const weekly = computeWeeklySummary(eventsByDate, todayKey);
    const monthly = computeMonthlySummary(eventsByDate, todayKey);

    return {
      todayKey,
      eventsByDate,
      grid,
      streaks,
      weekly,
      monthly,
      totalEventsCompleted: completionEvents.length,
    };
  }, [completionEvents]);

  const value = useMemo(
    () => ({
      tasks,
      stats,
      completionEvents,
      productivity,
      activeReminder,
      dismissReminder,
      addTask,
      editTask,
      removeTask,
      toggleTask,
    }),
    [tasks, stats, completionEvents, productivity, activeReminder]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TaskContext);
  if (!ctx) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return ctx;
}
