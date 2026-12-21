import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Check } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import {
  PRIORITY_CODE,
  formatDueDateLabel,
  getTodayDateString,
  isOverdueTask,
  sortCompletedTasks,
  sortIncompleteTasks,
} from '../utils/taskUtils';
import { PRIORITY_BADGE_STYLES } from './TaskItem';

export default function TaskPreview({ searchQuery = '' }) {
  const { tasks, toggleTask } = useTasks();
  const todayStr = getTodayDateString();
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingTasks = tasks.filter((t) => {
    if (!normalizedQuery) return true;
    return (
      t.title.toLowerCase().includes(normalizedQuery) ||
      (t.description || '').toLowerCase().includes(normalizedQuery) ||
      (t.category || '').toLowerCase().includes(normalizedQuery) ||
      (t.tags || []).some((tag) => tag.toLowerCase().includes(normalizedQuery))
    );
  });

  // Show pending tasks sorted by priority + nearest due date first, then completed today
  const pendingSorted = sortIncompleteTasks(
    matchingTasks.filter((t) => !t.completed)
  );
  const completedToday = sortCompletedTasks(
    matchingTasks.filter((t) => t.completed && t.dueDate === todayStr)
  );

  const previewTasks = [...pendingSorted, ...completedToday].slice(0, 5);
  const totalTodayOrPending = pendingSorted.length + completedToday.length;

  return (
    <section
      aria-label="Today's tasks preview"
      className="rounded-xl border border-[#30363D] bg-[#161B22]"
    >
      <div className="flex items-center justify-between border-b border-[#30363D] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[#F0F6FC]">
            Today&apos;s Tasks
          </h2>
          <span className="rounded-full border border-[#30363D] bg-[#0D1117] px-2 py-0.5 font-mono text-[11px] text-[#8B949E]">
            {pendingSorted.length} pending
          </span>
        </div>

        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-[#F0F6FC] transition-colors hover:border-[#484F58] hover:bg-[#111820]"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#8B949E]" />
        </Link>
      </div>

      <div className="divide-y divide-[#30363D]/70">
        {previewTasks.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-[#8B949E]">
            {normalizedQuery
              ? `No tasks match "${searchQuery}".`
              : 'All caught up! Add a new task from My Tasks.'}
          </div>
        ) : (
          previewTasks.map((task) => {
            const overdue = isOverdueTask(task, todayStr);
            const code = PRIORITY_CODE[task.priority] || 'P2';
            return (
              <div
                key={task.id}
                className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-[#0D1117]/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={`Mark "${task.title}" as ${
                      task.completed ? 'incomplete' : 'complete'
                    }`}
                    className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors cursor-pointer ${
                      task.completed
                        ? 'border-[#39D353] bg-[#26A641] text-[#0D1117]'
                        : 'border-[#30363D] bg-[#0D1117] hover:border-[#39D353]'
                    }`}
                  >
                    {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>

                  <span
                    className={`truncate text-sm ${
                      task.completed
                        ? 'text-[#8B949E] line-through'
                        : 'text-[#F0F6FC]'
                    }`}
                  >
                    {task.title}
                  </span>
                </div>

                <div className="flex items-center gap-3 pl-7.5 sm:pl-0 shrink-0">
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
                      PRIORITY_BADGE_STYLES[task.priority] || PRIORITY_BADGE_STYLES.Low
                    }`}
                  >
                    {code} · {task.priority}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs whitespace-nowrap ${
                      overdue ? 'text-[#F0F6FC]' : 'text-[#8B949E]'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    {overdue
                      ? `Overdue · ${formatDueDateLabel(task.dueDate, todayStr)}`
                      : formatDueDateLabel(task.dueDate, todayStr)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {totalTodayOrPending > 5 && (
        <div className="border-t border-[#30363D]/70 px-5 py-2.5 text-right">
          <Link
            to="/tasks"
            className="text-xs font-medium text-[#8B949E] hover:text-[#39D353] transition-colors"
          >
            +{totalTodayOrPending - 5} more in My Tasks
          </Link>
        </div>
      )}
    </section>
  );
}
