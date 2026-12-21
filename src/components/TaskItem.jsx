import { Bell, Calendar, Check, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import {
  PRIORITY_CODE,
  formatDueDateLabel,
  formatReminderLabel,
  formatTimestamp,
  isOverdueTask,
} from '../utils/taskUtils';

export const PRIORITY_BADGE_STYLES = {
  Urgent: 'border-dg-border bg-dg-elevated text-dg-text',
  High: 'border-dg-border bg-dg-elevated text-dg-text',
  Medium: 'border-dg-border bg-dg-elevated text-dg-muted',
  Low: 'border-dg-border bg-dg-elevated text-dg-muted',
};

export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const overdue = isOverdueTask(task);
  const priorityCode = PRIORITY_CODE[task.priority] || 'P2';
  const hasReopenHistory =
    !task.completed &&
    Array.isArray(task.completionHistory) &&
    task.completionHistory.some((h) => h.action === 'reopened');

  return (
    <div className="group flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-dg-hover/60 sm:flex-row sm:items-start sm:justify-between">
      {/* Left: Checkbox + Content */}
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onToggle(task.id)}
          aria-label={
            task.completed
              ? `Reopen "${task.title}"`
              : `Mark "${task.title}" as completed`
          }
          title={task.completed ? 'Reopen task' : 'Complete task'}
          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors cursor-pointer ${
            task.completed
              ? 'border-dg-emerald bg-dg-emerald text-dg-bg'
              : 'border-dg-border bg-dg-elevated hover:border-dg-emerald'
          }`}
        >
          {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-sm font-medium break-words ${
                task.completed ? 'text-dg-muted line-through' : 'text-dg-text'
              }`}
            >
              {task.title}
            </span>

            {hasReopenHistory && (
              <span className="inline-flex items-center gap-1 rounded-md border border-dg-border bg-dg-elevated px-1.5 py-0.5 text-[10px] text-dg-muted">
                <RotateCcw className="h-2.5 w-2.5" />
                Reopened
              </span>
            )}
          </div>

          {task.description && (
            <p className="mt-1 text-xs text-dg-muted line-clamp-2">
              {task.description}
            </p>
          )}

          {/* Meta row: Category + Tags + Completion timestamp */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-dg-border bg-dg-elevated px-2 py-0.5 text-[11px] font-medium text-dg-muted">
              {task.category}
            </span>

            {Array.isArray(task.tags) &&
              task.tags.map((tag) => (
                <span key={tag} className="text-[11px] text-dg-muted">
                  #{tag}
                </span>
              ))}

            {task.completed && task.completedAt && (
              <span className="text-[11px] text-dg-emerald-soft">
                Completed {formatTimestamp(task.completedAt)}
              </span>
            )}

            {task.reminderDate && task.reminderTime && (
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] ${
                  task.notificationStatus === 'scheduled'
                    ? 'border-dg-emerald/40 bg-dg-emerald/10 text-dg-emerald-soft'
                    : 'border-dg-border bg-dg-elevated text-dg-muted'
                }`}
              >
                <Bell className="h-3 w-3" />
                {formatReminderLabel(task.reminderDate, task.reminderTime)}
                {task.notificationStatus === 'sent' && ' · Sent'}
                {task.notificationStatus === 'cancelled' && ' · Cancelled'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Priority, Due Date, Actions */}
      <div className="flex flex-wrap items-center gap-2.5 pl-7.5 sm:pl-0 shrink-0">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
            PRIORITY_BADGE_STYLES[task.priority] || PRIORITY_BADGE_STYLES.Low
          }`}
        >
          {priorityCode} · {task.priority}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs whitespace-nowrap ${
            overdue
              ? 'border border-dg-border bg-dg-elevated text-dg-text'
              : 'text-dg-muted'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          {overdue
            ? `Overdue · ${formatDueDateLabel(task.dueDate)}`
            : formatDueDateLabel(task.dueDate)}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit "${task.title}"`}
            title="Edit task"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-dg-muted transition-colors hover:border-dg-border hover:bg-dg-hover hover:text-dg-text cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Delete "${task.title}"`}
            title="Delete task"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-dg-muted transition-colors hover:border-dg-border hover:bg-dg-hover hover:text-dg-text cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
