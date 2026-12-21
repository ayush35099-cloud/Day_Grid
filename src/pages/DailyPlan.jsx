import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import SmartSuggestions from '../components/SmartSuggestions';
import { useFocus } from '../context/FocusContext';
import { useTasks } from '../context/TaskContext';
import { getSmartOrderedPlanItems } from '../services/dailyPlanService';
import { formatFocusDuration } from '../services/focusService';
import { formatDateKeyReadable, toLocalDateKey } from '../utils/dateUtils';
import { PRIORITY_CODE, sortIncompleteTasks } from '../utils/taskUtils';

export default function DailyPlan() {
  const {
    tasks,
    dailyPlan,
    dailyPlanMetrics,
    addToDailyPlan,
    removeFromDailyPlan,
    updatePlannedDuration,
    reorderDailyPlan,
    applySmartPlanOrder,
    setDailyCapacityMinutes,
    toggleTask,
  } = useTasks();
  const { startFocusWithTask } = useFocus();
  const navigate = useNavigate();

  const [selectedAddId, setSelectedAddId] = useState('');
  const todayKey = toLocalDateKey();

  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const plannedIds = useMemo(
    () => new Set(dailyPlan.items.map((i) => i.taskId)),
    [dailyPlan.items]
  );

  const availableToAdd = useMemo(
    () =>
      sortIncompleteTasks(
        tasks.filter((t) => !t.completed && !plannedIds.has(t.id))
      ),
    [tasks, plannedIds]
  );

  const smartOrderReasons = useMemo(() => {
    const ordered = getSmartOrderedPlanItems(dailyPlan, tasks, todayKey);
    return new Map(ordered.map((entry) => [entry.item.taskId, entry.reason]));
  }, [dailyPlan, tasks, todayKey]);

  const handleAddSelected = () => {
    if (!selectedAddId) return;
    addToDailyPlan(selectedAddId);
    setSelectedAddId('');
  };

  const availableHours = Number((dailyPlanMetrics.availableMinutes / 60).toFixed(1));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-dg-text">
            Smart Daily Plan
          </h2>
          <p className="mt-1 text-sm text-dg-muted">
            {formatDateKeyReadable(todayKey)} · Plan your realistic daily workload and focus order.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-dg-border bg-dg-card px-3.5 py-2">
          <Clock className="h-4 w-4 text-dg-emerald" />
          <label htmlFor="daily-capacity-hours" className="text-xs text-dg-muted">
            Available hours:
          </label>
          <input
            id="daily-capacity-hours"
            type="number"
            min="0.5"
            max="24"
            step="0.5"
            value={availableHours}
            onChange={(e) => {
              const hrs = Math.max(0, Number(e.target.value) || 0);
              setDailyCapacityMinutes(Math.round(hrs * 60));
            }}
            className="w-16 rounded-md border border-dg-border bg-dg-elevated px-2 py-1 text-right font-mono text-xs text-dg-text outline-none focus:border-dg-emerald"
          />
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-dg-border bg-dg-card p-4">
          <p className="text-xs text-dg-muted">Planned Tasks</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-dg-text">
            {dailyPlanMetrics.totalPlanned}
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            {dailyPlanMetrics.completedCount} completed · {dailyPlanMetrics.remainingTasks} remaining
          </p>
        </div>

        <div className="rounded-xl border border-dg-border bg-dg-card p-4">
          <p className="text-xs text-dg-muted">Daily Completion</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-dg-emerald">
            {dailyPlanMetrics.completionPercent}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-dg-elevated">
            <div
              className="h-full rounded-full bg-dg-emerald transition-all duration-300"
              style={{ width: `${dailyPlanMetrics.completionPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-dg-border bg-dg-card p-4">
          <p className="text-xs text-dg-muted">Estimated Workload</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-dg-text">
            {formatFocusDuration(dailyPlanMetrics.totalWorkloadMinutes)}
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            {formatFocusDuration(dailyPlanMetrics.remainingWorkloadMinutes)} remaining
          </p>
        </div>

        <div className="rounded-xl border border-dg-border bg-dg-card p-4">
          <p className="text-xs text-dg-muted">Capacity Status</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-dg-emerald">
            {dailyPlanMetrics.isOverCapacity
              ? `+${formatFocusDuration(dailyPlanMetrics.exceedsCapacityByMinutes)}`
              : formatFocusDuration(dailyPlanMetrics.remainingAvailableMinutes)}
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            {dailyPlanMetrics.isOverCapacity
              ? 'Exceeds available capacity'
              : `Free of ${formatFocusDuration(dailyPlanMetrics.availableMinutes)}`}
          </p>
        </div>
      </div>

      {/* Add Task to Plan Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-dg-border bg-dg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Select task to add to daily plan"
            value={selectedAddId}
            onChange={(e) => setSelectedAddId(e.target.value)}
            className="h-9 flex-1 rounded-lg border border-dg-border bg-dg-elevated px-3 text-xs text-dg-text outline-none focus:border-dg-emerald"
          >
            <option value="">
              {availableToAdd.length === 0
                ? 'All pending tasks are already in today’s plan'
                : 'Select an existing pending task to schedule today...'}
            </option>
            {availableToAdd.map((task) => (
              <option key={task.id} value={task.id}>
                [{PRIORITY_CODE[task.priority] || 'P2'}] {task.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAddSelected}
            disabled={!selectedAddId}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-dg-emerald px-4 text-xs font-semibold text-dg-bg transition-colors hover:bg-dg-emerald-soft disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Add to Plan
          </button>
        </div>

        {dailyPlan.items.length > 1 && (
          <button
            type="button"
            onClick={applySmartPlanOrder}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-dg-border bg-dg-elevated px-3.5 text-xs font-medium text-dg-text hover:bg-dg-hover hover:border-dg-emerald cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-dg-emerald" />
            Apply Smart Order
          </button>
        )}
      </div>

      {/* Planned Tasks List */}
      <section className="rounded-xl border border-dg-border bg-dg-card">
        <div className="flex items-center justify-between border-b border-dg-border px-5 py-3.5">
          <h3 className="text-sm font-semibold text-dg-text">
            Today&apos;s Planned Tasks ({dailyPlanMetrics.totalPlanned})
          </h3>
          <span className="text-xs text-dg-muted">
            Enter duration estimates (minutes) to track capacity
          </span>
        </div>

        {dailyPlan.items.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-dg-text">
              Your daily plan is empty
            </p>
            <p className="mt-1 text-xs text-dg-muted">
              Add tasks above or use Smart Suggestions below to build today&apos;s execution plan.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-dg-border/70">
            {dailyPlan.items.map((item, idx) => {
              const task = taskMap.get(item.taskId);
              if (!task) return null;
              const reason = smartOrderReasons.get(task.id);

              return (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-dg-hover/50 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      aria-label={`Mark "${task.title}" as ${
                        task.completed ? 'incomplete' : 'complete'
                      }`}
                      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors cursor-pointer ${
                        task.completed
                          ? 'border-dg-emerald bg-dg-emerald text-dg-bg'
                          : 'border-dg-border bg-dg-elevated hover:border-dg-emerald'
                      }`}
                    >
                      {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-dg-border bg-dg-elevated px-1.5 py-0.5 font-mono text-[10px] font-medium text-dg-text">
                          {PRIORITY_CODE[task.priority] || 'P2'} · {task.priority}
                        </span>
                        <span
                          className={`truncate text-sm font-medium ${
                            task.completed
                              ? 'text-dg-muted line-through'
                              : 'text-dg-text'
                          }`}
                        >
                          {task.title}
                        </span>
                      </div>
                      {reason && (
                        <p className="mt-1 text-xs text-dg-emerald-soft">
                          {reason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Controls: Duration, Reorder, Focus, Remove */}
                  <div className="flex flex-wrap items-center gap-2 pl-7.5 lg:pl-0 shrink-0">
                    <div className="flex items-center gap-1 rounded-md border border-dg-border bg-dg-elevated px-2 py-1">
                      <input
                        type="number"
                        min="0"
                        max="720"
                        step="5"
                        placeholder="min"
                        aria-label={`Estimated minutes for ${task.title}`}
                        value={item.estimatedMinutes ?? ''}
                        onChange={(e) =>
                          updatePlannedDuration(task.id, e.target.value)
                        }
                        className="w-12 bg-transparent text-right font-mono text-xs text-dg-text placeholder-dg-muted outline-none"
                      />
                      <span className="text-[11px] text-dg-muted">m</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => reorderDailyPlan(idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label="Move task up"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-dg-border bg-dg-elevated text-dg-muted hover:bg-dg-hover hover:text-dg-text disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => reorderDailyPlan(idx, idx + 1)}
                      disabled={idx === dailyPlan.items.length - 1}
                      aria-label="Move task down"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-dg-border bg-dg-elevated text-dg-muted hover:bg-dg-hover hover:text-dg-text disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>

                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => {
                          startFocusWithTask(task.id);
                          navigate('/focus');
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-dg-emerald px-2.5 py-1 text-[11px] font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
                      >
                        <Play className="h-3 w-3" />
                        Focus
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => removeFromDailyPlan(task.id)}
                      aria-label={`Remove "${task.title}" from daily plan`}
                      title="Remove from plan"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-dg-border bg-dg-elevated text-dg-muted hover:bg-dg-hover hover:text-dg-text cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Smart Suggestions */}
      <SmartSuggestions limit={3} />
    </div>
  );
}
