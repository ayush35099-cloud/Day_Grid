import { useEffect } from 'react';
import { Calendar, CheckCircle2, Clock, X } from 'lucide-react';
import { formatTimeFromIso } from '../utils/dateUtils';
import { PRIORITY_CODE } from '../utils/taskUtils';
import { PRIORITY_BADGE_STYLES } from './TaskItem';

export default function DayDetailModal({ day, onClose }) {
  useEffect(() => {
    if (!day) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [day, onClose]);

  if (!day) return null;

  const events = Array.isArray(day.events) ? day.events : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[#30363D] bg-[#161B22] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#30363D] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#30363D] bg-[#0D1117] text-[#39D353]">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <h2 id="day-detail-title" className="text-sm font-semibold text-[#F0F6FC]">
                {day.formattedDate}
              </h2>
              <p className="text-xs text-[#8B949E]">
                {day.completedTasks} {day.completedTasks === 1 ? 'task' : 'tasks'} completed ·{' '}
                {day.intensityLabel} · Score{' '}
                <span className="font-mono text-[#39D353]">{day.score}/100</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close day details"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8B949E] hover:bg-[#0D1117] hover:text-[#F0F6FC] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[360px] overflow-y-auto p-5">
          {events.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#30363D] bg-[#0D1117]/60 px-4 py-10 text-center">
              <p className="text-sm font-medium text-[#F0F6FC]">
                No tasks completed on this day
              </p>
              <p className="mt-1 text-xs text-[#8B949E]">
                Complete tasks on any day to light up your DayGrid activity history.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {events.map((evt) => {
                const code = PRIORITY_CODE[evt.priority] || 'P2';
                return (
                  <li
                    key={evt.id}
                    className="flex flex-col gap-2 rounded-lg border border-[#30363D] bg-[#0D1117] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#39D353]" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F0F6FC]">
                          {evt.taskTitle}
                        </p>
                        <p className="text-[11px] text-[#8B949E]">
                          {evt.category}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 pl-6.5 sm:pl-0 shrink-0">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
                          PRIORITY_BADGE_STYLES[evt.priority] ||
                          PRIORITY_BADGE_STYLES.Low
                        }`}
                      >
                        {code} · {evt.priority}
                      </span>

                      <span className="inline-flex items-center gap-1 text-xs text-[#8B949E] whitespace-nowrap">
                        <Clock className="h-3 w-3" />
                        {formatTimeFromIso(evt.timestamp)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
