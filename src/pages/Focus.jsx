import { useRef } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Upload,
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
import { formatAudioFileSize } from '../services/focusAudioDbService';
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
    alarmSettings,
    updateAlarmSettings,
    customAudioMeta,
    customAudioError,
    alarmNotice,
    isAlarmPlaying,
    isPreviewingAlarm,
    alarmAutoplayBlocked,
    uploadCustomAudio,
    removeCustomAudio,
    resetAlarmToDefault,
    previewSelectedAlarm,
    stopFocusAlarm,
    playAlarmAfterGesture,
  } = useFocus();

  const fileInputRef = useRef(null);

  const pendingTasks = sortIncompleteTasks(tasks.filter((t) => !t.completed));
  const isPausedMidSession =
    !isRunning && remainingSeconds > 0 && remainingSeconds < totalDurationSeconds;

  // SVG progress ring geometry
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressPercent / 100);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadCustomAudio(file);
    e.target.value = '';
  };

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
          aria-label={isMuted ? 'Enable focus alarm' : 'Mute focus alarm'}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-dg-border bg-dg-card px-3 py-1.5 text-xs font-medium text-dg-text hover:bg-dg-hover transition-colors cursor-pointer"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-dg-muted" />
              <span>Alarm Off</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-dg-emerald" />
              <span>Alarm On</span>
            </>
          )}
        </button>
      </div>

      {/* Completion Notification & Active Alarm Controls */}
      {completionNotice && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-dg-emerald bg-dg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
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
              {alarmAutoplayBlocked && alarmSettings.enabled && (
                <p className="mt-0.5 text-[11px] text-dg-muted">
                  Browser blocked automatic audio playback. Click Play Alarm to hear it.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAlarmPlaying && (
              <button
                type="button"
                onClick={stopFocusAlarm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-dg-emerald px-3 py-1.5 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
              >
                <Square className="h-3 w-3 fill-current" />
                Stop Alarm
              </button>
            )}
            {alarmAutoplayBlocked && !isAlarmPlaying && alarmSettings.enabled && (
              <button
                type="button"
                onClick={playAlarmAfterGesture}
                className="inline-flex items-center gap-1.5 rounded-lg bg-dg-emerald px-3 py-1.5 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                Play Alarm
              </button>
            )}
            <button
              type="button"
              onClick={dismissCompletionNotice}
              aria-label="Dismiss completion notification"
              className="rounded-lg p-1 text-dg-muted hover:text-dg-text cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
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

          {isAlarmPlaying && (
            <button
              type="button"
              onClick={stopFocusAlarm}
              className="inline-flex items-center gap-2 rounded-lg border border-dg-emerald bg-dg-elevated px-5 py-2.5 text-sm font-semibold text-dg-emerald transition-colors hover:bg-dg-hover cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Stop Alarm</span>
            </button>
          )}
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

      {/* Focus Alarm Settings */}
      <section className="rounded-xl border border-dg-border bg-dg-card p-5 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-dg-border bg-dg-elevated text-dg-emerald">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-dg-text">
                Focus Alarm Settings
              </h3>
              <p className="text-xs text-dg-muted">
                Play the default DayGrid chime or upload your own local music (stored in IndexedDB)
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={alarmSettings.enabled}
            aria-label="Enable focus completion alarm"
            onClick={() =>
              updateAlarmSettings({ enabled: !alarmSettings.enabled })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors self-start sm:self-center ${
              alarmSettings.enabled
                ? 'border-dg-emerald bg-dg-emerald'
                : 'border-dg-border bg-dg-elevated'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 translate-y-0.5 rounded-full bg-dg-text transition-transform ${
                alarmSettings.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Sound Source Selector */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-dg-border/70 pt-4">
          <button
            type="button"
            onClick={() => updateAlarmSettings({ source: 'default' })}
            className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer ${
              alarmSettings.source === 'default'
                ? 'border-dg-emerald bg-dg-elevated text-dg-text'
                : 'border-dg-border bg-dg-elevated/40 text-dg-muted hover:bg-dg-hover hover:text-dg-text'
            }`}
          >
            <div>
              <p className="text-xs font-semibold">Default DayGrid Alarm</p>
              <p className="mt-0.5 text-[11px] text-dg-muted">
                Built-in repeating chime
              </p>
            </div>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                alarmSettings.source === 'default'
                  ? 'bg-dg-emerald'
                  : 'border border-dg-border'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              if (!customAudioMeta) {
                fileInputRef.current?.click();
                return;
              }
              updateAlarmSettings({ source: 'custom' });
            }}
            className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer ${
              alarmSettings.source === 'custom'
                ? 'border-dg-emerald bg-dg-elevated text-dg-text'
                : 'border-dg-border bg-dg-elevated/40 text-dg-muted hover:bg-dg-hover hover:text-dg-text'
            }`}
          >
            <div className="min-w-0 pr-2">
              <p className="text-xs font-semibold">Custom Uploaded Music</p>
              <p className="mt-0.5 truncate text-[11px] text-dg-muted">
                {customAudioMeta
                  ? customAudioMeta.name
                  : 'Upload MP3, WAV, OGG, or M4A'}
              </p>
            </div>
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                alarmSettings.source === 'custom'
                  ? 'bg-dg-emerald'
                  : 'border border-dg-border'
              }`}
            />
          </button>
        </div>

        {/* Custom Audio Upload Panel */}
        <div className="flex flex-col gap-3 rounded-lg border border-dg-border bg-dg-elevated/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Music className="h-4 w-4 shrink-0 text-dg-emerald" />
            <div className="min-w-0">
              {customAudioMeta ? (
                <>
                  <p className="truncate text-xs font-medium text-dg-text">
                    {customAudioMeta.name}
                  </p>
                  <p className="text-[11px] text-dg-muted">
                    {formatAudioFileSize(customAudioMeta.size)} · Stored locally in IndexedDB
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-medium text-dg-text">
                    No custom music uploaded
                  </p>
                  <p className="text-[11px] text-dg-muted">
                    MP3, WAV, OGG, or M4A up to 15 MB (stays on this device)
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.wav,.ogg,.m4a,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/x-m4a"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload custom focus alarm audio"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dg-border bg-dg-card px-3 py-1.5 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-dg-emerald" />
              {customAudioMeta ? 'Replace Audio' : 'Upload Audio'}
            </button>

            {customAudioMeta && (
              <button
                type="button"
                onClick={removeCustomAudio}
                aria-label="Remove custom alarm audio"
                className="inline-flex items-center gap-1 rounded-lg border border-dg-border bg-dg-card px-2.5 py-1.5 text-xs text-dg-muted hover:text-dg-text cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>
        </div>

        {/* Inline errors / notices */}
        {customAudioError && (
          <p className="text-xs text-dg-text" role="alert">
            {customAudioError}
          </p>
        )}
        {alarmNotice && (
          <p className="text-xs text-dg-emerald" role="status">
            {alarmNotice}
          </p>
        )}

        {/* Volume & Playback Duration */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-dg-border/70 pt-4">
          <div>
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="focus-alarm-volume"
                className="flex items-center gap-1.5 font-medium text-dg-text"
              >
                <Volume2 className="h-3.5 w-3.5 text-dg-muted" />
                Alarm Volume
              </label>
              <span className="font-mono text-dg-muted">
                {Math.round(alarmSettings.volume * 100)}%
              </span>
            </div>
            <input
              id="focus-alarm-volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={alarmSettings.volume}
              onChange={(e) =>
                updateAlarmSettings({ volume: Number(e.target.value) })
              }
              className="mt-2 w-full accent-dg-emerald cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <label
                htmlFor="focus-alarm-duration"
                className="block text-xs font-medium text-dg-text"
              >
                Playback Duration
              </label>
              <p className="text-[11px] text-dg-muted">
                Auto-stop after session ends
              </p>
            </div>
            <select
              id="focus-alarm-duration"
              value={alarmSettings.durationSeconds}
              onChange={(e) =>
                updateAlarmSettings({ durationSeconds: Number(e.target.value) })
              }
              className="h-9 rounded-lg border border-dg-border bg-dg-elevated px-3 text-xs text-dg-text outline-none focus:border-dg-emerald"
            >
              <option value={15}>15 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={60}>60 seconds</option>
              <option value={0}>Until stopped</option>
            </select>
          </div>
        </div>

        {/* Preview & Reset Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dg-border/70 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={previewSelectedAlarm}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isPreviewingAlarm
                  ? 'border-dg-emerald bg-dg-emerald/15 text-dg-emerald'
                  : 'border-dg-border bg-dg-elevated text-dg-text hover:bg-dg-hover hover:border-dg-emerald'
              }`}
            >
              {isPreviewingAlarm ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop Preview
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-dg-emerald" />
                  Preview Selected Alarm
                </>
              )}
            </button>

            {isAlarmPlaying && (
              <button
                type="button"
                onClick={stopFocusAlarm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-dg-emerald px-3.5 py-2 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Alarm
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={resetAlarmToDefault}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-xs text-dg-muted hover:text-dg-text cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Default
          </button>
        </div>

        <p className="text-[11px] text-dg-muted">
          Alarm plays automatically when a Focus or Break session finishes while this tab is open, subject to browser autoplay permissions.
        </p>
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
