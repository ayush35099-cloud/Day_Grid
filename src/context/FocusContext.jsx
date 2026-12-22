import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  FOCUS_PRESETS,
  getTodayFocusSummary,
  loadFocusSessions,
  recordFocusSession,
  saveFocusSessions,
} from '../services/focusService';
import { playFocusCompleteChime } from '../utils/audioAlarm';
import { toLocalDateKey } from '../utils/dateUtils';
import { useAuth } from './AuthContext';
import { useTasks } from './TaskContext';

const FocusContext = createContext(null);

function makeRunId() {
  return `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function FocusProvider({ children }) {
  const { currentProfile } = useAuth();
  const profileId = currentProfile?.id || null;
  const { tasks } = useTasks();

  const [mode, setMode] = useState('focus');
  const [remainingSeconds, setRemainingSeconds] = useState(FOCUS_PRESETS.focus.seconds);
  const [isRunning, setIsRunning] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [sessions, setSessions] = useState(() => loadFocusSessions(profileId));
  const [completionNotice, setCompletionNotice] = useState(null);

  const targetEndMsRef = useRef(null);
  const activeRunIdRef = useRef(makeRunId());

  useEffect(() => {
    saveFocusSessions(sessions, profileId);
  }, [sessions, profileId]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId && !t.completed) || null,
    [tasks, selectedTaskId]
  );

  // Accurate wall-clock countdown across page navigation
  useEffect(() => {
    if (!isRunning) {
      targetEndMsRef.current = null;
      return;
    }

    if (!targetEndMsRef.current) {
      targetEndMsRef.current = Date.now() + remainingSeconds * 1000;
    }

    const tick = () => {
      const diffMs = targetEndMsRef.current - Date.now();
      const nextRemaining = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSeconds(nextRemaining);

      if (nextRemaining <= 0) {
        setIsRunning(false);
        targetEndMsRef.current = null;

        const preset = FOCUS_PRESETS[mode] || FOCUS_PRESETS.focus;
        const completedAt = new Date().toISOString();

        setSessions((prev) =>
          recordFocusSession(prev, {
            runId: activeRunIdRef.current,
            mode: preset.id,
            durationSeconds: preset.seconds,
            taskId: selectedTask?.id || null,
            taskTitle: selectedTask?.title || `${preset.label} Session`,
            completedAt,
          })
        );

        setCompletionNotice({
          mode: preset.id,
          label: preset.label,
          minutes: preset.minutes,
          taskTitle: selectedTask?.title || null,
        });

        if (!isMuted) {
          playFocusCompleteChime(0.5);
        }

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`DayGrid · ${preset.label} Complete`, {
              body: selectedTask
                ? `Completed ${preset.minutes}m on "${selectedTask.title}"`
                : `Your ${preset.minutes}-minute ${preset.label.toLowerCase()} session finished.`,
            });
          } catch {
            // Ignore browser notification errors
          }
        }
      }
    };

    const intervalId = setInterval(tick, 250);
    return () => clearInterval(intervalId);
  }, [isRunning, mode, isMuted, selectedTask]);

  const selectPreset = (nextMode) => {
    const preset = FOCUS_PRESETS[nextMode] || FOCUS_PRESETS.focus;
    setIsRunning(false);
    targetEndMsRef.current = null;
    activeRunIdRef.current = makeRunId();
    setMode(preset.id);
    setRemainingSeconds(preset.seconds);
    setCompletionNotice(null);
  };

  const startTimer = () => {
    if (remainingSeconds <= 0) {
      const preset = FOCUS_PRESETS[mode] || FOCUS_PRESETS.focus;
      activeRunIdRef.current = makeRunId();
      setRemainingSeconds(preset.seconds);
      targetEndMsRef.current = Date.now() + preset.seconds * 1000;
    } else {
      targetEndMsRef.current = Date.now() + remainingSeconds * 1000;
    }
    setCompletionNotice(null);
    setIsRunning(true);
  };

  const pauseTimer = () => {
    if (!isRunning) return;
    if (targetEndMsRef.current) {
      const next = Math.max(0, Math.ceil((targetEndMsRef.current - Date.now()) / 1000));
      setRemainingSeconds(next);
    }
    targetEndMsRef.current = null;
    setIsRunning(false);
  };

  const resetTimer = () => {
    const preset = FOCUS_PRESETS[mode] || FOCUS_PRESETS.focus;
    setIsRunning(false);
    targetEndMsRef.current = null;
    activeRunIdRef.current = makeRunId();
    setRemainingSeconds(preset.seconds);
    setCompletionNotice(null);
  };

  const toggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  const startFocusWithTask = (taskId) => {
    setSelectedTaskId(taskId || '');
    const preset = FOCUS_PRESETS.focus;
    activeRunIdRef.current = makeRunId();
    setMode('focus');
    setRemainingSeconds(preset.seconds);
    targetEndMsRef.current = Date.now() + preset.seconds * 1000;
    setCompletionNotice(null);
    setIsRunning(true);
  };

  const dismissCompletionNotice = () => {
    setCompletionNotice(null);
  };

  const restoreFocusSessions = (nextSessions) => {
    setSessions(Array.isArray(nextSessions) ? nextSessions : []);
  };

  const todaySummary = useMemo(
    () => getTodayFocusSummary(sessions, toLocalDateKey()),
    [sessions]
  );

  const totalDurationSeconds = (FOCUS_PRESETS[mode] || FOCUS_PRESETS.focus).seconds;
  const progressPercent =
    totalDurationSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((totalDurationSeconds - remainingSeconds) / totalDurationSeconds) * 100
          )
        )
      : 0;

  const value = useMemo(
    () => ({
      mode,
      remainingSeconds,
      totalDurationSeconds,
      progressPercent,
      isRunning,
      isMuted,
      selectedTaskId,
      selectedTask,
      setSelectedTaskId,
      sessions,
      todaySummary,
      completionNotice,
      dismissCompletionNotice,
      selectPreset,
      startTimer,
      pauseTimer,
      resetTimer,
      toggleMute,
      startFocusWithTask,
      restoreFocusSessions,
    }),
    [
      mode,
      remainingSeconds,
      totalDurationSeconds,
      progressPercent,
      isRunning,
      isMuted,
      selectedTaskId,
      selectedTask,
      sessions,
      todaySummary,
      completionNotice,
    ]
  );

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function useFocus() {
  const ctx = useContext(FocusContext);
  if (!ctx) {
    throw new Error('useFocus must be used within a FocusProvider');
  }
  return ctx;
}
