import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  Check,
  Clock,
  ExternalLink,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { playEscalationSound } from '../utils/audioAlarm';
import { formatDueDateLabel } from '../utils/taskUtils';

export default function AccountabilityAlarmPanel() {
  const {
    activeAccountabilityAlert,
    accountabilitySettings,
    stopAccountabilityAlarm,
    snoozeAccountabilityAlarm,
    toggleTask,
  } = useTasks();
  const navigate = useNavigate();

  if (!activeAccountabilityAlert) return null;

  const {
    taskId,
    taskTitle,
    dueDate,
    escalationLevel,
    recentCount,
    audioBlocked,
  } = activeAccountabilityAlert;

  const isAlarm = escalationLevel >= 3;
  const isWarning = escalationLevel === 2;

  const borderClass = isAlarm
    ? 'border-dg-emerald'
    : isWarning
      ? 'border-dg-emerald/60'
      : 'border-dg-border';

  const badgeText = isAlarm
    ? 'Smart Accountability Alarm'
    : isWarning
      ? '2nd Missed Task · Warning'
      : 'Missed Task Reminder';

  return (
    <aside
      role="alertdialog"
      aria-label={badgeText}
      className={`fixed bottom-5 left-5 z-50 w-[calc(100%-2.5rem)] max-w-md rounded-xl border ${borderClass} bg-dg-card p-4 shadow-2xl`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-dg-emerald/35 bg-dg-elevated text-dg-emerald">
          {isAlarm ? (
            <BellRing className="h-4 w-4" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-dg-emerald">
              {badgeText}
            </span>
            <span className="rounded-full border border-dg-border bg-dg-elevated px-2 py-0.5 font-mono text-[10px] text-dg-muted">
              {recentCount} missed (7d)
            </span>
          </div>

          <p className="mt-1 truncate text-sm font-medium text-dg-text">
            {taskTitle}
          </p>
          <p className="mt-0.5 text-xs text-dg-muted">
            Due {formatDueDateLabel(dueDate)} · Incomplete
          </p>

          {audioBlocked && accountabilitySettings.soundEnabled && (
            <button
              type="button"
              onClick={() =>
                playEscalationSound(escalationLevel, accountabilitySettings.volume)
              }
              className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-dg-border bg-dg-elevated px-2.5 py-1 text-[11px] font-medium text-dg-text hover:border-dg-emerald cursor-pointer"
            >
              <Volume2 className="h-3 w-3 text-dg-emerald" />
              Play Alarm Sound
            </button>
          )}

          {/* Alarm Controls */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleTask(taskId)}
              className="inline-flex items-center gap-1 rounded-md bg-dg-emerald px-2.5 py-1.5 text-[11px] font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
            >
              <Check className="h-3 w-3 stroke-[2.5]" />
              Mark Complete
            </button>

            <button
              type="button"
              onClick={snoozeAccountabilityAlarm}
              className="inline-flex items-center gap-1 rounded-md border border-dg-border bg-dg-elevated px-2.5 py-1.5 text-[11px] font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
            >
              <Clock className="h-3 w-3 text-dg-muted" />
              Snooze {accountabilitySettings.snoozeMinutes}m
            </button>

            <button
              type="button"
              onClick={() => {
                stopAccountabilityAlarm();
                navigate('/tasks');
              }}
              className="inline-flex items-center gap-1 rounded-md border border-dg-border bg-dg-elevated px-2.5 py-1.5 text-[11px] font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
            >
              <ExternalLink className="h-3 w-3 text-dg-muted" />
              View Task
            </button>

            <button
              type="button"
              onClick={stopAccountabilityAlarm}
              className="inline-flex items-center gap-1 rounded-md border border-dg-border bg-dg-elevated px-2.5 py-1.5 text-[11px] font-medium text-dg-text hover:border-dg-emerald hover:bg-dg-hover cursor-pointer"
            >
              <VolumeX className="h-3 w-3 text-dg-muted" />
              Stop Alarm
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
