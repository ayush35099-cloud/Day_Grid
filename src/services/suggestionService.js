import { addDaysToDateKey, toLocalDateKey } from '../utils/dateUtils.js';
import { PRIORITY_RANK, isOverdueTask } from '../utils/taskUtils.js';
import { computeDailyPlanMetrics } from './dailyPlanService.js';

/**
 * Transparent, local rule-based task suggestion engine.
 * Never invents durations or uses external AI APIs.
 */
export function generateTaskSuggestions({
  tasks = [],
  plan = { items: [], availableMinutes: 480 },
  todayKey = toLocalDateKey(),
  limit = 3,
}) {
  const incompleteTasks = tasks.filter((t) => !t.completed);
  const planItemMap = new Map((plan.items || []).map((i) => [i.taskId, i]));
  const metrics = computeDailyPlanMetrics(plan, tasks);
  const soonCutoff = addDaysToDateKey(todayKey, 2);

  const capacityNotice = metrics.isOverCapacity
    ? `Your daily workload is already above capacity by ${metrics.exceedsCapacityByMinutes}m.`
    : metrics.remainingAvailableMinutes > 0 && metrics.totalPlanned > 0
      ? `You have ${metrics.remainingAvailableMinutes}m of planned capacity remaining today.`
      : null;

  const scored = incompleteTasks.map((task) => {
    const overdue = isOverdueTask(task, todayKey);
    const rank = PRIORITY_RANK[task.priority] ?? 3;
    const planItem = planItemMap.get(task.id);
    const estMinutes = planItem?.estimatedMinutes ?? null;
    const dueSoon = Boolean(task.dueDate) && task.dueDate >= todayKey && task.dueDate <= soonCutoff;

    let score = 0;
    let reason = '';

    if (overdue) {
      score += 100;
      reason = 'Complete this overdue task first.';
    } else if (rank <= 1 && dueSoon) {
      score += 75 - rank * 10;
      reason = `Your ${task.priority.toLowerCase()}-priority task is due soon.`;
    } else if (
      estMinutes !== null &&
      metrics.remainingAvailableMinutes > 0 &&
      estMinutes <= metrics.remainingAvailableMinutes &&
      metrics.remainingAvailableMinutes <= 45
    ) {
      score += 55;
      reason = `You have ${metrics.remainingAvailableMinutes} minutes available. Consider this ${estMinutes}m task.`;
    } else if (rank === 0) {
      score += 70;
      reason = 'Urgent (P0) task requires immediate attention.';
    } else if (rank === 1) {
      score += 50;
      reason = 'High-priority (P1) task.';
    } else if (dueSoon) {
      score += 40;
      reason = task.dueDate === todayKey ? 'Scheduled for today.' : 'Due within the next 2 days.';
    } else {
      score += Math.max(5, 25 - rank * 5);
      reason = `Pending ${task.priority.toLowerCase()}-priority task in ${task.category}.`;
    }

    if (planItem) {
      score += 5; // Slight boost for tasks already committed to today's plan
    }

    return {
      task,
      score,
      reason,
      inPlan: Boolean(planItem),
      estimatedMinutes: estMinutes,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  return {
    suggestions: scored.slice(0, limit),
    capacityNotice,
    metrics,
  };
}
