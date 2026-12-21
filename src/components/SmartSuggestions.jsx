import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, Check, Lightbulb, Play } from 'lucide-react';
import { useFocus } from '../context/FocusContext';
import { useTasks } from '../context/TaskContext';
import { generateTaskSuggestions } from '../services/suggestionService';
import { toLocalDateKey } from '../utils/dateUtils';
import { PRIORITY_CODE, formatDueDateLabel } from '../utils/taskUtils';

export default function SmartSuggestions({ limit = 3 }) {
  const { tasks, dailyPlan, addToDailyPlan, toggleTask } = useTasks();
  const { startFocusWithTask } = useFocus();
  const navigate = useNavigate();

  const { suggestions, capacityNotice } = useMemo(
    () =>
      generateTaskSuggestions({
        tasks,
        plan: dailyPlan,
        todayKey: toLocalDateKey(),
        limit,
      }),
    [tasks, dailyPlan, limit]
  );

  return (
    <section
      aria-label="Smart task suggestions"
      className="rounded-xl border border-dg-border bg-dg-card p-5"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-dg-emerald" />
          <h3 className="text-sm font-semibold text-dg-text">
            Smart Suggestions
          </h3>
        </div>
        {capacityNotice && (
          <span className="text-xs text-dg-muted">{capacityNotice}</span>
        )}
      </div>

      {suggestions.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-dg-border bg-dg-elevated/50 px-4 py-6 text-center text-xs text-dg-muted">
          No pending tasks to recommend right now. Create a task in My Tasks to get started.
        </div>
      ) : (
        <div className="mt-4 divide-y divide-dg-border/70 rounded-lg border border-dg-border bg-dg-elevated/60">
          {suggestions.map(({ task, reason, inPlan, estimatedMinutes }) => (
            <div
              key={task.id}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-dg-border bg-dg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-dg-text">
                    {PRIORITY_CODE[task.priority] || 'P2'} · {task.priority}
                  </span>
                  <span className="truncate text-sm font-medium text-dg-text">
                    {task.title}
                  </span>
                  {estimatedMinutes !== null && (
                    <span className="font-mono text-[11px] text-dg-muted">
                      ({estimatedMinutes}m)
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-dg-emerald-soft">
                  {reason}{' '}
                  <span className="text-dg-muted">
                    · Due {formatDueDateLabel(task.dueDate)}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!inPlan && (
                  <button
                    type="button"
                    onClick={() => addToDailyPlan(task.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-dg-border bg-dg-card px-2.5 py-1.5 text-[11px] font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
                  >
                    <CalendarPlus className="h-3 w-3 text-dg-emerald" />
                    Add to Plan
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    startFocusWithTask(task.id);
                    navigate('/focus');
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-dg-emerald px-2.5 py-1.5 text-[11px] font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
                >
                  <Play className="h-3 w-3" />
                  Focus
                </button>

                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-dg-border bg-dg-card px-2.5 py-1.5 text-[11px] font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
                >
                  <Check className="h-3 w-3 text-dg-emerald" />
                  Complete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
