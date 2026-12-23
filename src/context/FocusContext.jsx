import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_FOCUS_ALARM_SETTINGS,
  FOCUS_PRESETS,
  getTodayFocusSummary,
  loadFocusAlarmSettings,
  loadFocusSessions,
  recordFocusSession,
  saveFocusAlarmSettings,
  saveFocusSessions,
} from '../services/focusService';
import {
  deleteCustomFocusAudio,
  loadCustomFocusAudio,
  saveCustomFocusAudio,
} from '../services/focusAudioDbService';
import {
  setFocusAlarmVolume,
  stopFocusAlarmAudio,
  triggerFocusSessionAlarm,
} from '../utils/audioAlarm';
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
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [sessions, setSessions] = useState(() => loadFocusSessions(profileId));
  const [completionNotice, setCompletionNotice] = useState(null);

  // Custom Focus Alarm state
  const [alarmSettings, setAlarmSettings] = useState(() =>
    loadFocusAlarmSettings(profileId)
  );
  const [customAudioMeta, setCustomAudioMeta] = useState(null);
  const [customAudioError, setCustomAudioError] = useState('');
  const [alarmNotice, setAlarmNotice] = useState('');
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);
  const [isPreviewingAlarm, setIsPreviewingAlarm] = useState(false);
  const [alarmAutoplayBlocked, setAlarmAutoplayBlocked] = useState(false);

  const customAudioBlobRef = useRef(null);
  const targetEndMsRef = useRef(null);
  const activeRunIdRef = useRef(makeRunId());
  const triggeredRunIdsRef = useRef(new Set());
  const alarmSettingsRef = useRef(alarmSettings);

  useEffect(() => {
    alarmSettingsRef.current = alarmSettings;
  }, [alarmSettings]);

  useEffect(() => {
    saveFocusSessions(sessions, profileId);
  }, [sessions, profileId]);

  useEffect(() => {
    saveFocusAlarmSettings(alarmSettings, profileId);
    setFocusAlarmVolume(alarmSettings.volume);
    if (!alarmSettings.enabled) {
      stopFocusAlarmAudio();
      setIsAlarmPlaying(false);
      setIsPreviewingAlarm(false);
      setAlarmAutoplayBlocked(false);
    }
  }, [alarmSettings, profileId]);

  // Restore custom audio Blob from IndexedDB after refresh
  useEffect(() => {
    let cancelled = false;

    loadCustomFocusAudio(profileId).then((record) => {
      if (cancelled) return;
      if (record && record.blob) {
        customAudioBlobRef.current = record.blob;
        setCustomAudioMeta({
          name: record.name,
          type: record.type,
          size: record.size,
          updatedAt: record.updatedAt,
        });
        setAlarmSettings((prev) =>
          prev.customFileName !== record.name || prev.customFileSize !== record.size
            ? {
                ...prev,
                customFileName: record.name,
                customFileSize: record.size,
              }
            : prev
        );
      } else {
        customAudioBlobRef.current = null;
        setCustomAudioMeta(null);
        // If custom was selected but audio file is missing, fall back safely to default
        setAlarmSettings((prev) => {
          if (prev.source === 'custom') {
            setAlarmNotice(
              'Custom alarm audio could not be found. Reverted to the default DayGrid alarm.'
            );
            return {
              ...prev,
              source: 'default',
              customFileName: '',
              customFileSize: 0,
            };
          }
          return prev;
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [profileId]);

  // Stop Focus alarm audio on unmount
  useEffect(() => () => stopFocusAlarmAudio(), []);

  const stopFocusAlarm = useCallback(() => {
    stopFocusAlarmAudio();
    setIsAlarmPlaying(false);
    setIsPreviewingAlarm(false);
    setAlarmAutoplayBlocked(false);
  }, []);

  const playConfiguredAlarm = useCallback(async ({ isPreview = false } = {}) => {
    const currentSettings = alarmSettingsRef.current;
    setAlarmAutoplayBlocked(false);

    if (!isPreview && !currentSettings.enabled) {
      return;
    }

    const effectiveSettings = isPreview
      ? { ...currentSettings, enabled: true }
      : currentSettings;

    // Fetch from IndexedDB if ref is empty while custom is selected
    let blobToPlay = customAudioBlobRef.current;
    if (effectiveSettings.source === 'custom' && !blobToPlay) {
      const stored = await loadCustomFocusAudio(profileId);
      if (stored?.blob) {
        blobToPlay = stored.blob;
        customAudioBlobRef.current = stored.blob;
      }
    }

    const result = await triggerFocusSessionAlarm({
      settings: effectiveSettings,
      customBlob: blobToPlay,
      durationSecondsOverride: isPreview
        ? 10
        : effectiveSettings.durationSeconds,
      loopCustom: !isPreview,
      onEnded: () => {
        setIsAlarmPlaying(false);
        setIsPreviewingAlarm(false);
      },
    });

    if (result.usedFallback) {
      setAlarmNotice(
        'Custom audio could not be played. Using the default DayGrid alarm.'
      );
    }

    if (result.started) {
      if (isPreview) {
        setIsPreviewingAlarm(true);
        setIsAlarmPlaying(false);
      } else {
        setIsAlarmPlaying(true);
        setIsPreviewingAlarm(false);
      }
    } else if (result.reason !== 'disabled') {
      setIsAlarmPlaying(false);
      setIsPreviewingAlarm(false);
      setAlarmAutoplayBlocked(true);
    }
  }, [profileId]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId && !t.completed) || null,
    [tasks, selectedTaskId]
  );

  // Accurate wall-clock countdown across page navigation with once-per-session alarm guard
  useEffect(() => {
    if (!isRunning) {
      targetEndMsRef.current = null;
      return undefined;
    }

    if (!targetEndMsRef.current) {
      targetEndMsRef.current = Date.now() + remainingSeconds * 1000;
    }

    const tick = () => {
      if (!targetEndMsRef.current) return;
      const diffMs = targetEndMsRef.current - Date.now();
      const nextRemaining = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSeconds(nextRemaining);

      if (nextRemaining <= 0) {
        const completedRunId = activeRunIdRef.current;

        // Guarantee exactly one recording & alarm trigger per completed session
        if (triggeredRunIdsRef.current.has(completedRunId)) {
          setIsRunning(false);
          targetEndMsRef.current = null;
          return;
        }
        triggeredRunIdsRef.current.add(completedRunId);

        setIsRunning(false);
        targetEndMsRef.current = null;

        const preset = FOCUS_PRESETS[mode] || FOCUS_PRESETS.focus;
        const completedAt = new Date().toISOString();

        setSessions((prev) =>
          recordFocusSession(prev, {
            runId: completedRunId,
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

        playConfiguredAlarm({ isPreview: false });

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
  }, [isRunning, mode, selectedTask, playConfiguredAlarm]);

  const selectPreset = (nextMode) => {
    const preset = FOCUS_PRESETS[nextMode] || FOCUS_PRESETS.focus;
    stopFocusAlarm();
    setIsRunning(false);
    targetEndMsRef.current = null;
    activeRunIdRef.current = makeRunId();
    setMode(preset.id);
    setRemainingSeconds(preset.seconds);
    setCompletionNotice(null);
  };

  const startTimer = () => {
    stopFocusAlarm();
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
    stopFocusAlarm();
    setIsRunning(false);
    targetEndMsRef.current = null;
    activeRunIdRef.current = makeRunId();
    setRemainingSeconds(preset.seconds);
    setCompletionNotice(null);
  };

  const isMuted = !alarmSettings.enabled;

  const toggleMute = () => {
    setAlarmSettings((prev) => ({ ...prev, enabled: !prev.enabled }));
  };

  const updateAlarmSettings = (updates) => {
    setAlarmNotice('');
    setAlarmSettings((prev) => {
      const next = { ...prev, ...updates };
      if (next.source === 'custom' && !customAudioBlobRef.current) {
        setCustomAudioError('Please upload a custom audio file first.');
        return prev;
      }
      return next;
    });
  };

  const uploadCustomAudio = async (file) => {
    setCustomAudioError('');
    setAlarmNotice('');
    stopFocusAlarm();

    try {
      const meta = await saveCustomFocusAudio(profileId, file);
      customAudioBlobRef.current = file;
      setCustomAudioMeta({
        name: meta.name,
        type: meta.type,
        size: meta.size,
        updatedAt: meta.updatedAt,
      });
      setAlarmSettings((prev) => ({
        ...prev,
        source: 'custom',
        customFileName: meta.name,
        customFileSize: meta.size,
      }));
      return { ok: true, meta };
    } catch (err) {
      const message = err?.message || 'Failed to save custom audio file.';
      setCustomAudioError(message);
      return { ok: false, error: message };
    }
  };

  const removeCustomAudio = async () => {
    stopFocusAlarm();
    setCustomAudioError('');
    try {
      await deleteCustomFocusAudio(profileId);
    } catch {
      // Proceed to clear local state safely even if already deleted
    }
    customAudioBlobRef.current = null;
    setCustomAudioMeta(null);
    setAlarmSettings((prev) => ({
      ...prev,
      source: 'default',
      customFileName: '',
      customFileSize: 0,
    }));
    setAlarmNotice('Custom alarm removed. Switched back to default DayGrid alarm.');
  };

  const resetAlarmToDefault = () => {
    stopFocusAlarm();
    setCustomAudioError('');
    setAlarmNotice('Alarm settings reset to default DayGrid alarm.');
    setAlarmSettings((prev) => ({
      ...DEFAULT_FOCUS_ALARM_SETTINGS,
      customFileName: customAudioMeta?.name || prev.customFileName || '',
      customFileSize: customAudioMeta?.size || prev.customFileSize || 0,
    }));
  };

  const previewSelectedAlarm = async () => {
    if (isPreviewingAlarm) {
      stopFocusAlarm();
      return;
    }
    setCustomAudioError('');
    setAlarmNotice('');
    await playConfiguredAlarm({ isPreview: true });
  };

  const playAlarmAfterGesture = async () => {
    await playConfiguredAlarm({ isPreview: false });
  };

  const startFocusWithTask = (taskId) => {
    stopFocusAlarm();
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
    stopFocusAlarm();
    setCompletionNotice(null);
  };

  const restoreFocusSessions = (nextSessions, nextAlarmSettings = null) => {
    setSessions(Array.isArray(nextSessions) ? nextSessions : []);
    if (nextAlarmSettings) {
      setAlarmSettings((prev) => {
        const useCustom =
          nextAlarmSettings.source === 'custom' && Boolean(customAudioBlobRef.current);
        if (nextAlarmSettings.source === 'custom' && !useCustom) {
          setAlarmNotice(
            'Restored backup referenced a custom alarm not stored on this device. Using default alarm.'
          );
        }
        return {
          ...prev,
          ...nextAlarmSettings,
          source: useCustom ? 'custom' : 'default',
        };
      });
    }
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
      alarmSettings,
      customAudioMeta,
      customAudioError,
      alarmNotice,
      isAlarmPlaying,
      isPreviewingAlarm,
      alarmAutoplayBlocked,
      stopFocusAlarm,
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
