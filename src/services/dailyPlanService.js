import { toLocalDateKey } from '../utils/dateUtils.js';
import { PRIORITY_RANK, isOverdueTask } from '../utils/taskUtils.js';
import { getScopedStorageKey } from '../utils/storageScope.js';

export const DAILY_PLAN_KEY = 'daygrid_daily_plan_v1';
export const DEFAULT_AVAILABLE_MINUTES = 480; // 8 hours

export function createEmptyPlan(todayKey = toLocalDateKey()) {
  return {
    dateKey: todayKey,
    availableMinutes: DEFAULT_AVAILABLE_MINUTES,
    items: [],
  };
}

export function loadDailyPlan(todayKey = toLocalDateKey(), profileId = null) {
  try {
    const raw = localStorage.getItem(getScopedStorageKey(DAILY_PLAN_KEY, profileId));
    if (!raw) return createEmptyPlan(todayKey);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyPlan(todayKey);

    // If stored plan is from a previous calendar day, start a fresh plan for today
    // while preserving the user's configured availableMinutes
    if (parsed.dateKey !== todayKey) {
      return {
        dateKey: todayKey,
        availableMinutes:
          typeof parsed.availableMinutes === 'number' && parsed.availableMinutes >= 0
            ? parsed.availableMinutes
            : DEFAULT_AVAILABLE_MINUTES,
        items: [],
      };
    }

    const items = Array.isArray(parsed.items)
      ? parsed.items.filter((item) => item && typeof item.taskId === 'string')
      : [];

    return {
      dateKey: todayKey,
      availableMinutes:
        typeof parsed.availableMinutes === 'number' && parsed.availableMinutes >= 0
          ? parsed.availableMinutes
          : DEFAULT_AVAILABLE_MINUTES,
      items: items.map((item) => ({
        taskId: item.taskId,
        estimatedMinutes:
          typeof item.estimatedMinutes === 'number' && item.estimatedMinutes >= 0
            ? item.estimatedMinutes
            : null,
      })),
    };
  } catch {
    return createEmptyPlan(todayKey);
  }
}

export function saveDailyPlan(plan, profileId = null) {
  try {
    localStorage.setItem(
      getScopedStorageKey(DAILY_PLAN_KEY, profileId),
      JSON.stringify(plan)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function addTaskToPlan(plan, taskId, estimatedMinutes = null) {
  if (!taskId) return plan;
  if (plan.items.some((item) => item.taskId === taskId)) {
    return plan; // Prevent duplicate tasks
  }
  const cleanMinutes =
    typeof estimatedMinutes === 'number' && estimatedMinutes >= 0
      ? estimatedMinutes
      : null;
  return {
    ...plan,
    items: [...plan.items, { taskId, estimatedMinutes: cleanMinutes }],
  };
}

export function removeTaskFromPlan(plan, taskId) {
  return {
    ...plan,
    items: plan.items.filter((item) => item.taskId !== taskId),
  };
}

export function updatePlanItemDuration(plan, taskId, minutes) {
  const cleanMinutes =
    minutes === '' || minutes === null || minutes === undefined
      ? null
      : Math.max(0, Math.round(Number(minutes) || 0));

  return {
    ...plan,
    items: plan.items.map((item) =>
      item.taskId === taskId ? { ...item, estimatedMinutes: cleanMinutes } : item
    ),
  };
}

export function reorderPlanItems(plan, fromIndex, toIndex) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= plan.items.length ||
    toIndex >= plan.items.length ||
    fromIndex === toIndex
  ) {
    return plan;
  }
  const next = [...plan.items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return { ...plan, items: next };
}

export function computeDailyPlanMetrics(plan, tasks = []) {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const validItems = plan.items.filter((item) => taskMap.has(item.taskId));

  const totalPlanned = validItems.length;
  let completedCount = 0;
  let totalWorkloadMinutes = 0;
  let remainingWorkloadMinutes = 0;

  validItems.forEach((item) => {
    const task = taskMap.get(item.taskId);
    const mins = typeof item.estimatedMinutes === 'number' ? item.estimatedMinutes : 0;
    totalWorkloadMinutes += mins;
    if (task.completed) {
      completedCount += 1;
    } else {
      remainingWorkloadMinutes += mins;
    }
  });

  const remainingTasks = totalPlanned - completedCount;
  const completionPercent =
    totalPlanned > 0 ? Math.round((completedCount / totalPlanned) * 100) : 0;

  const availableMinutes = Math.max(0, Number(plan.availableMinutes) || 0);
  const remainingAvailableMinutes = Math.max(0, availableMinutes - totalWorkloadMinutes);
  const exceedsCapacityByMinutes = Math.max(0, totalWorkloadMinutes - availableMinutes);

  return {
    totalPlanned,
    completedCount,
    remainingTasks,
    completionPercent,
    totalWorkloadMinutes,
    remainingWorkloadMinutes,
    availableMinutes,
    remainingAvailableMinutes,
    exceedsCapacityByMinutes,
    isOverCapacity: exceedsCapacityByMinutes > 0,
  };
}

/**
 * Rule-based smart task ordering for planned items:
 * 1. Incomplete before completed
 * 2. Overdue status
 * 3. Priority (P0 Urgent -> P3 Low)
 * 4. Nearest due date
 * 5. Shorter estimated duration when available
 */
export function getSmartOrderedPlanItems(
  plan,
  tasks = [],
  todayKey = toLocalDateKey()
) {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  const enriched = plan.items
    .filter((item) => taskMap.has(item.taskId))
    .map((item) => {
      const task = taskMap.get(item.taskId);
      const overdue = isOverdueTask(task, todayKey);
      const rank = PRIORITY_RANK[task.priority] ?? 99;

      let reason = `${task.priority} priority`;
      if (task.completed) {
        reason = 'Completed';
      } else if (overdue) {
        reason = 'Overdue task — address first';
      } else if (rank <= 1 && task.dueDate === todayKey) {
        reason = `${task.priority} priority and due today`;
      } else if (task.dueDate === todayKey) {
        reason = 'Due today';
      } else if (rank === 0) {
        reason = 'Urgent (P0) priority';
      } else if (typeof item.estimatedMinutes === 'number' && item.estimatedMinutes <= 30) {
        reason = `Quick win (${item.estimatedMinutes}m)`;
      }

      return { item, task, overdue, rank, reason };
    });

  enriched.sort((a, b) => {
    if (a.task.completed !== b.task.completed) return a.task.completed ? 1 : -1;
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    if (a.rank !== b.rank) return a.rank - b.rank;

    if (a.task.dueDate && b.task.dueDate) {
      if (a.task.dueDate !== b.task.dueDate) {
        return a.task.dueDate.localeCompare(b.task.dueDate);
      }
    } else if (a.task.dueDate) {
      return -1;
    } else if (b.task.dueDate) {
      return 1;
    }

    const durA = a.item.estimatedMinutes ?? 9999;
    const durB = b.item.estimatedMinutes ?? 9999;
    return durA - durB;
  });

  return enriched;
}
