import { Bell, Check, X } from 'lucide-react';
import { useTasks } from '../context/TaskContext';

export default function ReminderToast() {
  const { activeReminder, dismissReminder, toggleTask } = useTasks();

  if (!activeReminder) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm items-start gap-3 rounded-xl border border-dg-emerald/50 bg-dg-card p-4 shadow-2xl"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-dg-emerald/40 bg-dg-emerald/15 text-dg-emerald">
        <Bell className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-dg-emerald">
          Task Reminder · {activeReminder.priority}
        </p>
        <p className="mt-0.5 truncate text-sm font-medium text-dg-text">
          {activeReminder.title}
        </p>

        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleTask(activeReminder.id)}
            className="inline-flex items-center gap-1 rounded-md bg-dg-emerald px-2.5 py-1 text-[11px] font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
          >
            <Check className="h-3 w-3 stroke-[2.5]" />
            Complete
          </button>
          <button
            type="button"
            onClick={dismissReminder}
            className="rounded-md border border-dg-border bg-dg-elevated px-2.5 py-1 text-[11px] font-medium text-dg-muted hover:bg-dg-hover hover:text-dg-text cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={dismissReminder}
        aria-label="Dismiss reminder"
        className="text-dg-muted hover:text-dg-text cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
