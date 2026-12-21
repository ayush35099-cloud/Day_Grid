import { Bell, Calendar, Check, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import {
  PRIORITY_CODE,
  formatDueDateLabel,
  formatReminderLabel,
  formatTimestamp,
  isOverdueTask,
} from '../utils/taskUtils';

export const PRIORITY_BADGE_STYLES = {
  Urgent: 'border-[#F85149]/40 bg-[#F85149]/15 text-[#FF7B72]',
  High: 'border-[#D29922]/40 bg-[#D29922]/15 text-[#E3B341]',
  Medium: 'border-[#388BFD]/35 bg-[#388BFD]/10 text-[#79C0FF]',
  Low: 'border-[#30363D] bg-[#0D1117] text-[#8B949E]',
};

export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const overdue = isOverdueTask(task);
  const priorityCode = PRIORITY_CODE[task.priority] || 'P2';
  const hasReopenHistory =
    !task.completed &&
    Array.isArray(task.completionHistory) &&
    task.completionHistory.some((h) => h.action === 'reopened');

  return (
    <div className="group flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#0D1117]/40 sm:flex-row sm:items-start sm:justify-between">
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
              ? 'border-[#39D353] bg-[#26A641] text-[#0D1117]'
              : 'border-[#30363D] bg-[#0D1117] hover:border-[#39D353]'
          }`}
        >
          {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-sm font-medium break-words ${
                task.completed ? 'text-[#8B949E] line-through' : 'text-[#F0F6FC]'
              }`}
            >
              {task.title}
            </span>

            {hasReopenHistory && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#30363D] bg-[#0D1117] px-1.5 py-0.5 text-[10px] text-[#8B949E]">
                <RotateCcw className="h-2.5 w-2.5" />
                Reopened
              </span>
            )}
          </div>

          {task.description && (
            <p className="mt-1 text-xs text-[#8B949E] line-clamp-2">
              {task.description}
            </p>
          )}

          {/* Meta row: Category + Tags + Completion timestamp */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-[#30363D] bg-[#0D1117] px-2 py-0.5 text-[11px] font-medium text-[#8B949E]">
              {task.category}
            </span>

            {Array.isArray(task.tags) &&
              task.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[11px] text-[#8B949E]"
                >
                  #{tag}
                </span>
              ))}

            {task.completed && task.completedAt && (
              <span className="text-[11px] text-[#39D353]">
                Completed {formatTimestamp(task.completedAt)}
              </span>
            )}

            {task.reminderDate && task.reminderTime && (
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] ${
                  task.notificationStatus === 'scheduled'
                    ? 'border-[#26A641]/35 bg-[#26A641]/10 text-[#39D353]'
                    : 'border-[#30363D] bg-[#0D1117] text-[#8B949E]'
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
              ? 'border border-[#F85149]/35 bg-[#F85149]/10 text-[#FF7B72]'
              : 'text-[#8B949E]'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          {overdue ? `Overdue · ${formatDueDateLabel(task.dueDate)}` : formatDueDateLabel(task.dueDate)}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit "${task.title}"`}
            title="Edit task"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[#8B949E] transition-colors hover:border-[#30363D] hover:bg-[#0D1117] hover:text-[#F0F6FC] cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Delete "${task.title}"`}
            title="Delete task"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[#8B949E] transition-colors hover:border-[#F85149]/30 hover:bg-[#F85149]/10 hover:text-[#FF7B72] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
