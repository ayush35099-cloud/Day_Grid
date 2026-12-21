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
import {
  detectNewlyMissedTasks,
  getRecentMissedEvents,
  isTaskSnoozed,
  loadAccountabilitySettings,
  loadMissedEvents,
  loadSnoozeMap,
  markMissedEventDismissed,
  saveAccountabilitySettings,
  saveMissedEvents,
  saveSnoozeMap,
} from '../services/accountabilityService';
import {
  playEscalationSound,
  setActiveAudioVolume,
  stopAlarmAudio,
} from '../utils/audioAlarm';
import {
  addTaskToPlan,
  computeDailyPlanMetrics,
  getSmartOrderedPlanItems,
  loadDailyPlan,
  removeTaskFromPlan,
  reorderPlanItems,
  saveDailyPlan,
  updatePlanItemDuration,
} from '../services/dailyPlanService';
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

  // Phase 4: Smart Accountability Alarm state
  const [missedEvents, setMissedEvents] = useState(() => loadMissedEvents());
  const [accountabilitySettings, setAccountabilitySettings] = useState(() =>
    loadAccountabilitySettings()
  );
  const [snoozeMap, setSnoozeMap] = useState(() => loadSnoozeMap());
  const [activeAccountabilityAlert, setActiveAccountabilityAlert] = useState(null);
  const [dailyPlan, setDailyPlan] = useState(() => loadDailyPlan(toLocalDateKey()));

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveCompletionEvents(completionEvents);
  }, [completionEvents]);

  useEffect(() => {
    saveMissedEvents(missedEvents);
  }, [missedEvents]);

  useEffect(() => {
    saveAccountabilitySettings(accountabilitySettings);
    if (!accountabilitySettings.enabled || !accountabilitySettings.soundEnabled) {
      stopAlarmAudio();
    } else {
      setActiveAudioVolume(accountabilitySettings.volume);
    }
    if (!accountabilitySettings.enabled) {
      setActiveAccountabilityAlert(null);
    }
  }, [accountabilitySettings]);

  useEffect(() => {
    saveSnoozeMap(snoozeMap);
  }, [snoozeMap]);

  useEffect(() => {
    saveDailyPlan(dailyPlan);
  }, [dailyPlan]);

  // Stop audio on unmount
  useEffect(() => () => stopAlarmAudio(), []);

  // In-app scheduled reminder checker (Phase 2)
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

  // Phase 4: Missed-task detection & escalation scheduler
  useEffect(() => {
    const evaluateAccountability = () => {
      const todayKey = toLocalDateKey();
      const { missedEvents: nextMissed, newlyDetected } = detectNewlyMissedTasks(
        tasks,
        missedEvents,
        todayKey
      );

      if (newlyDetected.length > 0) {
        setMissedEvents(nextMissed);

        if (accountabilitySettings.enabled) {
          const highestEvent = newlyDetected.reduce((best, curr) =>
            curr.escalationLevel >= best.escalationLevel ? curr : best
          );

          if (!isTaskSnoozed(highestEvent.taskId, snoozeMap)) {
            const recentCount = getRecentMissedEvents(nextMissed, todayKey, 7).length;
            setActiveAccountabilityAlert({
              ...highestEvent,
              recentCount,
              audioBlocked: false,
            });

            if (accountabilitySettings.soundEnabled) {
              playEscalationSound(
                highestEvent.escalationLevel,
                accountabilitySettings.volume
              ).then((played) => {
                if (!played && highestEvent.escalationLevel >= 3) {
                  setActiveAccountabilityAlert((prev) =>
                    prev ? { ...prev, audioBlocked: true } : prev
                  );
                }
              });
            }

            if (
              highestEvent.escalationLevel === 1 &&
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              try {
                new Notification('DayGrid · Missed Task Reminder', {
                  body: highestEvent.taskTitle,
                });
              } catch {
                // Ignore browser notification errors
              }
            }
          }
        }
        return;
      }

      // Check if a snoozed Level 3 alarm has expired for an incomplete task
      if (!accountabilitySettings.enabled || activeAccountabilityAlert) return;

      const nowMs = Date.now();
      const incompleteIds = new Set(
        tasks.filter((t) => !t.completed).map((t) => t.id)
      );

      const expiredSnoozeTaskId = Object.keys(snoozeMap).find((taskId) => {
        if (!incompleteIds.has(taskId)) return false;
        const untilMs = new Date(snoozeMap[taskId]).getTime();
        return !Number.isNaN(untilMs) && untilMs <= nowMs;
      });

      if (expiredSnoozeTaskId) {
        const evt = nextMissed.find(
          (e) => e.taskId === expiredSnoozeTaskId && !e.dismissed
        );
        setSnoozeMap((prev) => {
          const copy = { ...prev };
          delete copy[expiredSnoozeTaskId];
          return copy;
        });

        if (evt) {
          const recentCount = getRecentMissedEvents(nextMissed, todayKey, 7).length;
          setActiveAccountabilityAlert({
            ...evt,
            recentCount,
            audioBlocked: false,
          });
          if (accountabilitySettings.soundEnabled && evt.escalationLevel >= 3) {
            playEscalationSound(3, accountabilitySettings.volume).then((played) => {
              if (!played) {
                setActiveAccountabilityAlert((prev) =>
                  prev ? { ...prev, audioBlocked: true } : prev
                );
              }
            });
          }
        }
      }
    };

    evaluateAccountability();
    const intervalId = setInterval(evaluateAccountability, 15000);
    return () => clearInterval(intervalId);
  }, [tasks, missedEvents, accountabilitySettings, snoozeMap, activeAccountabilityAlert]);

  const addTask = (input) => {
    setTasks((prev) => createTaskRecord(prev, input));
  };

  const editTask = (id, updates) => {
    setTasks((prev) => updateTaskRecord(prev, id, updates));
  };

  const clearTaskAlarmState = (id) => {
    if (activeAccountabilityAlert?.taskId === id) {
      stopAlarmAudio();
      setActiveAccountabilityAlert(null);
    }
    setSnoozeMap((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setMissedEvents((prev) => markMissedEventDismissed(prev, id));
  };

  const removeTask = (id) => {
    setTasks((prev) => deleteTaskRecord(prev, id));
    setActiveReminder((prev) => (prev?.id === id ? null : prev));
    clearTaskAlarmState(id);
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
      clearTaskAlarmState(id);
    }

    setActiveReminder((prev) => (prev?.id === id ? null : prev));
  };

  const dismissReminder = () => {
    setActiveReminder(null);
  };

  const stopAccountabilityAlarm = () => {
    stopAlarmAudio();
    if (activeAccountabilityAlert?.taskId) {
      setMissedEvents((prev) =>
        markMissedEventDismissed(prev, activeAccountabilityAlert.taskId)
      );
    }
    setActiveAccountabilityAlert(null);
  };

  const snoozeAccountabilityAlarm = () => {
    stopAlarmAudio();
    if (activeAccountabilityAlert?.taskId) {
      const snoozeMs = (accountabilitySettings.snoozeMinutes || 10) * 60 * 1000;
      const untilIso = new Date(Date.now() + snoozeMs).toISOString();
      setSnoozeMap((prev) => ({
        ...prev,
        [activeAccountabilityAlert.taskId]: untilIso,
      }));
    }
    setActiveAccountabilityAlert(null);
  };

  const updateAccountabilitySettings = (updates) => {
    setAccountabilitySettings((prev) => ({ ...prev, ...updates }));
  };

  // Phase 5: Daily Plan actions
  const addToDailyPlan = (taskId, estimatedMinutes = null) => {
    setDailyPlan((prev) => addTaskToPlan(prev, taskId, estimatedMinutes));
  };

  const removeFromDailyPlan = (taskId) => {
    setDailyPlan((prev) => removeTaskFromPlan(prev, taskId));
  };

  const updatePlannedDuration = (taskId, minutes) => {
    setDailyPlan((prev) => updatePlanItemDuration(prev, taskId, minutes));
  };

  const reorderDailyPlan = (fromIndex, toIndex) => {
    setDailyPlan((prev) => reorderPlanItems(prev, fromIndex, toIndex));
  };

  const applySmartPlanOrder = () => {
    setDailyPlan((prev) => {
      const ordered = getSmartOrderedPlanItems(prev, tasks, toLocalDateKey());
      return {
        ...prev,
        items: ordered.map((entry) => entry.item),
      };
    });
  };

  const setDailyCapacityMinutes = (minutes) => {
    const clean = Math.max(0, Math.round(Number(minutes) || 0));
    setDailyPlan((prev) => ({ ...prev, availableMinutes: clean }));
  };

  const dailyPlanMetrics = useMemo(
    () => computeDailyPlanMetrics(dailyPlan, tasks),
    [dailyPlan, tasks]
  );

  const recentMissedCount = useMemo(
    () => getRecentMissedEvents(missedEvents, toLocalDateKey(), 7).length,
    [missedEvents]
  );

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
      missedEvents,
      recentMissedCount,
      accountabilitySettings,
      updateAccountabilitySettings,
      activeAccountabilityAlert,
      stopAccountabilityAlarm,
      snoozeAccountabilityAlarm,
      dailyPlan,
      dailyPlanMetrics,
      addToDailyPlan,
      removeFromDailyPlan,
      updatePlannedDuration,
      reorderDailyPlan,
      applySmartPlanOrder,
      setDailyCapacityMinutes,
      addTask,
      editTask,
      removeTask,
      toggleTask,
    }),
    [
      tasks,
      stats,
      completionEvents,
      productivity,
      activeReminder,
      missedEvents,
      recentMissedCount,
      accountabilitySettings,
      activeAccountabilityAlert,
      dailyPlan,
      dailyPlanMetrics,
    ]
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
