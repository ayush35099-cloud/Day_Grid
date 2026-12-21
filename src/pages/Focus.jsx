import {
  Check,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useFocus } from '../context/FocusContext';
import { useTasks } from '../context/TaskContext';
import {
  FOCUS_PRESETS,
  formatCountdown,
  formatFocusDuration,
} from '../services/focusService';
import { formatTimeFromIso } from '../utils/dateUtils';
import { PRIORITY_CODE, sortIncompleteTasks } from '../utils/taskUtils';

const PRESET_LIST = [
  FOCUS_PRESETS.focus,
  FOCUS_PRESETS.shortBreak,
  FOCUS_PRESETS.longBreak,
];

export default function Focus() {
  const { tasks, toggleTask } = useTasks();
  const {
    mode,
    remainingSeconds,
    totalDurationSeconds,
    progressPercent,
    isRunning,
    isMuted,
    selectedTaskId,
    selectedTask,
    setSelectedTaskId,
    todaySummary,
    completionNotice,
    dismissCompletionNotice,
    selectPreset,
    startTimer,
    pauseTimer,
    resetTimer,
    toggleMute,
  } = useFocus();

  const pendingTasks = sortIncompleteTasks(tasks.filter((t) => !t.completed));
  const isPausedMidSession =
    !isRunning && remainingSeconds > 0 && remainingSeconds < totalDurationSeconds;

  // SVG progress ring geometry
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressPercent / 100);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-dg-text">
            Focus Mode
          </h2>
          <p className="mt-1 text-sm text-dg-muted">
            Distraction-free Pomodoro timer linked directly to your pending tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute session sound' : 'Mute session sound'}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-dg-border bg-dg-card px-3 py-1.5 text-xs font-medium text-dg-text hover:bg-dg-hover transition-colors cursor-pointer"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-dg-muted" />
              <span>Sound Muted</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-dg-emerald" />
              <span>Sound On</span>
            </>
          )}
        </button>
      </div>

      {/* Completion Notification */}
      {completionNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-dg-emerald bg-dg-card px-4 py-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-dg-emerald" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-dg-text">
                {completionNotice.label} complete ({completionNotice.minutes} min)
              </p>
              {completionNotice.taskTitle && (
                <p className="truncate text-xs text-dg-muted">
                  Task: {completionNotice.taskTitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={dismissCompletionNotice}
            aria-label="Dismiss completion notification"
            className="text-dg-muted hover:text-dg-text cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Timer Card */}
      <section className="rounded-xl border border-dg-border bg-dg-card p-6 sm:p-8">
        {/* Preset Selector */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {PRESET_LIST.map((preset) => {
            const active = mode === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset.id)}
                className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-dg-emerald bg-dg-emerald text-dg-bg font-semibold'
                    : 'border-dg-border bg-dg-elevated text-dg-muted hover:bg-dg-hover hover:text-dg-text'
                }`}
              >
                {preset.label} · {preset.minutes}m
              </button>
            );
          })}
        </div>

        {/* Circular Timer + Countdown */}
        <div className="my-8 flex flex-col items-center justify-center">
          <div className="relative flex h-60 w-60 items-center justify-center">
            <svg
              className="h-full w-full -rotate-90"
              viewBox="0 0 240 240"
              aria-hidden="true"
            >
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-dg-elevated"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="text-dg-emerald transition-all duration-300 ease-out"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium uppercase tracking-widest text-dg-muted">
                {FOCUS_PRESETS[mode]?.label || 'Focus'}
              </span>
              <span
                aria-live="off"
                className="mt-1 font-mono text-5xl font-semibold tracking-tight text-dg-text sm:text-6xl"
              >
                {formatCountdown(remainingSeconds)}
              </span>
              <span className="mt-1.5 font-mono text-xs text-dg-emerald">
                {Math.round(progressPercent)}% complete
              </span>
            </div>
          </div>
        </div>

        {/* Timer Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {isRunning ? (
            <button
              type="button"
              onClick={pauseTimer}
              className="inline-flex items-center gap-2 rounded-lg bg-dg-emerald px-6 py-2.5 text-sm font-semibold text-dg-bg transition-colors hover:bg-dg-emerald-soft cursor-pointer"
            >
              <Pause className="h-4 w-4" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startTimer}
              className="inline-flex items-center gap-2 rounded-lg bg-dg-emerald px-6 py-2.5 text-sm font-semibold text-dg-bg transition-colors hover:bg-dg-emerald-soft cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>{isPausedMidSession ? 'Resume' : 'Start'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={resetTimer}
            className="inline-flex items-center gap-2 rounded-lg border border-dg-border bg-dg-elevated px-5 py-2.5 text-sm font-medium text-dg-text transition-colors hover:bg-dg-hover cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-dg-muted" />
            <span>Reset</span>
          </button>
        </div>

        {/* Session Progress Bar */}
        <div className="mx-auto mt-6 max-w-md">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-dg-elevated">
            <div
              className="h-full rounded-full bg-dg-emerald transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Active Task Selector */}
      <section className="rounded-xl border border-dg-border bg-dg-card p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-dg-text">
              Active Focus Task
            </h3>
            <p className="text-xs text-dg-muted">
              Choose a pending task to associate with your current session
            </p>
          </div>

          <select
            aria-label="Select a pending task"
            value={selectedTask ? selectedTask.id : ''}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            className="h-9 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 text-xs text-dg-text outline-none focus:border-dg-emerald sm:w-72"
          >
            <option value="">No specific task (General Focus)</option>
            {pendingTasks.map((task) => (
              <option key={task.id} value={task.id}>
                [{PRIORITY_CODE[task.priority] || 'P2'}] {task.title}
              </option>
            ))}
          </select>
        </div>

        {selectedTask ? (
          <div className="flex flex-col gap-3 rounded-lg border border-dg-border bg-dg-elevated px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-dg-text">
                {selectedTask.title}
              </p>
              <p className="text-xs text-dg-muted">
                {PRIORITY_CODE[selectedTask.priority] || 'P2'} · {selectedTask.priority} ·{' '}
                {selectedTask.category}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleTask(selectedTask.id)}
              className="inline-flex items-center gap-1.5 self-start rounded-md bg-dg-emerald px-3 py-1.5 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft sm:self-center cursor-pointer"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              Mark Complete
            </button>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-dg-border bg-dg-elevated/50 px-4 py-3 text-xs text-dg-muted">
            {pendingTasks.length === 0
              ? 'No pending tasks available. Create a task in My Tasks or run a general focus session.'
              : 'Select a pending task above to track what you are working on.'}
          </div>
        )}
      </section>

      {/* Today's Focus Stats & Session History */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-dg-border bg-dg-card p-5">
          <p className="text-xs font-medium text-dg-muted">
            Completed Focus Sessions Today
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-dg-emerald">
            {todaySummary.completedSessionsToday}
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            Only finished 25m focus sessions are counted
          </p>
        </div>

        <div className="rounded-xl border border-dg-border bg-dg-card p-5">
          <p className="text-xs font-medium text-dg-muted">
            Total Focus Time Today
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-dg-text">
            {formatFocusDuration(todaySummary.totalFocusMinutesToday)}
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            Accumulated across completed focus sessions
          </p>
        </div>
      </section>

      {todaySummary.todaySessions.length > 0 && (
        <section className="rounded-xl border border-dg-border bg-dg-card p-5">
          <h3 className="text-sm font-semibold text-dg-text">
            Today&apos;s Completed Sessions
          </h3>
          <ul className="mt-3 divide-y divide-dg-border/70">
            {todaySummary.todaySessions.map((session) => (
              <li
                key={session.id}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-dg-emerald" />
                  <span className="truncate font-medium text-dg-text">
                    {session.taskTitle}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 text-dg-muted">
                  <span className="font-mono text-dg-emerald-soft">
                    {session.durationMinutes}m
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTimeFromIso(session.completedAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
