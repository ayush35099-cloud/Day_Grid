/**
 * Task Dependency & Circular-Dependency Prevention Utilities.
 */

/**
 * Returns true if adding `candidateDepId` as a dependency of `taskId`
 * would create a circular dependency (including self-dependency).
 */
export function wouldCreateCircularDependency(tasks = [], taskId, candidateDepId) {
  if (!taskId || !candidateDepId) return false;
  if (taskId === candidateDepId) return true;

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const visited = new Set();
  const stack = [candidateDepId];

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (currentId === taskId) return true;
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const currentTask = taskMap.get(currentId);
    const deps = Array.isArray(currentTask?.dependsOn) ? currentTask.dependsOn : [];
    deps.forEach((depId) => {
      if (!visited.has(depId)) {
        stack.push(depId);
      }
    });
  }

  return false;
}

/**
 * Resolves the dependency status of a task against the current task list.
 */
export function getDependencyStatus(task, tasks = []) {
  const depIds = Array.isArray(task?.dependsOn) ? task.dependsOn : [];
  if (depIds.length === 0) {
    return { totalDeps: 0, blockingTasks: [], isBlocked: false };
  }

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const blockingTasks = [];

  depIds.forEach((id) => {
    const dep = taskMap.get(id);
    if (dep && !dep.completed) {
      blockingTasks.push(dep);
    }
  });

  return {
    totalDeps: depIds.length,
    blockingTasks,
    isBlocked: blockingTasks.length > 0,
  };
}

/**
 * Returns subtask completion progress without modifying parent completion.
 */
export function getSubtaskProgress(subtasks = []) {
  if (!Array.isArray(subtasks) || subtasks.length === 0) {
    return { total: 0, completed: 0, remaining: 0, percent: 0 };
  }
  const total = subtasks.length;
  const completed = subtasks.filter((s) => Boolean(s.completed)).length;
  const remaining = total - completed;
  const percent = Math.round((completed / total) * 100);
  return { total, completed, remaining, percent };
}
