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
    ? 'border-[#F85149]/60'
    : isWarning
      ? 'border-[#D29922]/60'
      : 'border-[#30363D]';

  const badgeText = isAlarm
    ? 'Smart Accountability Alarm'
    : isWarning
      ? '2nd Missed Task · Warning'
      : 'Missed Task Reminder';

  const badgeColor = isAlarm
    ? 'text-[#FF7B72]'
    : isWarning
      ? 'text-[#E3B341]'
      : 'text-[#39D353]';

  return (
    <aside
      role="alertdialog"
      aria-label={badgeText}
      className={`fixed bottom-5 left-5 z-50 w-[calc(100%-2.5rem)] max-w-md rounded-xl border ${borderClass} bg-[#161B22] p-4 shadow-2xl`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#30363D] bg-[#0D1117] ${badgeColor}`}
        >
          {isAlarm ? (
            <BellRing className="h-4 w-4" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${badgeColor}`}>
              {badgeText}
            </span>
            <span className="rounded-full border border-[#30363D] bg-[#0D1117] px-2 py-0.5 font-mono text-[10px] text-[#8B949E]">
              {recentCount} missed (7d)
            </span>
          </div>

          <p className="mt-1 truncate text-sm font-medium text-[#F0F6FC]">
            {taskTitle}
          </p>
          <p className="mt-0.5 text-xs text-[#8B949E]">
            Due {formatDueDateLabel(dueDate)} · Incomplete
          </p>

          {audioBlocked && accountabilitySettings.soundEnabled && (
            <button
              type="button"
              onClick={() =>
                playEscalationSound(escalationLevel, accountabilitySettings.volume)
              }
              className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#30363D] bg-[#0D1117] px-2.5 py-1 text-[11px] font-medium text-[#F0F6FC] hover:border-[#39D353] cursor-pointer"
            >
              <Volume2 className="h-3 w-3 text-[#39D353]" />
              Play Alarm Sound
            </button>
          )}

          {/* Alarm Controls */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleTask(taskId)}
              className="inline-flex items-center gap-1 rounded-md bg-[#26A641] px-2.5 py-1.5 text-[11px] font-semibold text-[#0D1117] hover:bg-[#39D353] cursor-pointer"
            >
              <Check className="h-3 w-3 stroke-[2.5]" />
              Mark Complete
            </button>

            <button
              type="button"
              onClick={snoozeAccountabilityAlarm}
              className="inline-flex items-center gap-1 rounded-md border border-[#30363D] bg-[#0D1117] px-2.5 py-1.5 text-[11px] font-medium text-[#F0F6FC] hover:border-[#484F58] cursor-pointer"
            >
              <Clock className="h-3 w-3 text-[#8B949E]" />
              Snooze {accountabilitySettings.snoozeMinutes}m
            </button>

            <button
              type="button"
              onClick={() => {
                stopAccountabilityAlarm();
                navigate('/tasks');
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[#30363D] bg-[#0D1117] px-2.5 py-1.5 text-[11px] font-medium text-[#F0F6FC] hover:border-[#484F58] cursor-pointer"
            >
              <ExternalLink className="h-3 w-3 text-[#8B949E]" />
              View Task
            </button>

            <button
              type="button"
              onClick={stopAccountabilityAlarm}
              className="inline-flex items-center gap-1 rounded-md border border-[#F85149]/35 bg-[#F85149]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#FF7B72] hover:bg-[#F85149]/20 cursor-pointer"
            >
              <VolumeX className="h-3 w-3" />
              Stop Alarm
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
