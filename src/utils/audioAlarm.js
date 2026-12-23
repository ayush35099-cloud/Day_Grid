/**
 * Local MP3 Accountability Audio Engine + Custom Focus Mode Alarm Engine.
 * Accountability uses public/audio/Audio1.mp3, Audio2.mp3, Audio3.mp3 with Vite BASE_URL.
 * Focus Mode supports both the default DayGrid chime alarm and user-uploaded
 * audio Blobs stored in IndexedDB (never base64 in localStorage).
 */

let activeAudio = null;

// Dedicated singleton state for Focus Mode alarm playback
let activeFocusAudio = null;
let activeFocusObjectUrl = null;
let activeFocusStopTimer = null;
let activeFocusChimeInterval = null;
let activeFocusChimeVolume = 0.7;

function getNormalizedBaseUrl(overrideBase) {
  const raw =
    overrideBase !== undefined
      ? overrideBase
      : typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
        ? import.meta.env.BASE_URL
        : '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function getEscalationAudioUrl(level, baseUrl) {
  const base = getNormalizedBaseUrl(baseUrl);
  if (level <= 1) return `${base}audio/Audio1.mp3`;
  if (level === 2) return `${base}audio/Audio2.mp3`;
  return `${base}audio/Audio3.mp3`;
}

export function stopAlarmAudio() {
  if (!activeAudio) return;
  try {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.removeAttribute('src');
    activeAudio.load();
  } catch {
    // Ignore cleanup errors
  }
  activeAudio = null;
}

export function setActiveAudioVolume(volume) {
  if (!activeAudio) return;
  const safeVol = Math.max(0, Math.min(1, Number(volume) ?? 0.7));
  activeAudio.volume = safeVol;
}

/**
 * Plays the MP3 mapped to the escalation level:
 * - Level 1: Audio1.mp3 (once)
 * - Level 2: Audio2.mp3 (once)
 * - Level 3+: Audio3.mp3 (repeats until stopped or snoozed)
 * Returns Promise<boolean> indicating whether playback started.
 */
export async function playEscalationSound(
  level,
  volume = 0.7,
  { loopOverride = null, onEnded = null } = {}
) {
  stopAlarmAudio();

  if (typeof Audio === 'undefined') return false;

  const url = getEscalationAudioUrl(level);
  const safeVol = Math.max(0, Math.min(1, Number(volume) ?? 0.7));
  const shouldLoop = loopOverride !== null ? loopOverride : level >= 3;

  try {
    const audio = new Audio(url);
    audio.volume = safeVol;
    audio.loop = shouldLoop;

    audio.onended = () => {
      if (!shouldLoop) {
        stopAlarmAudio();
        onEnded?.();
      }
    };

    audio.onerror = () => {
      stopAlarmAudio();
      onEnded?.();
    };

    activeAudio = audio;
    await audio.play();
    return true;
  } catch {
    stopAlarmAudio();
    return false;
  }
}

export function playGentleSound(volume = 0.7) {
  return playEscalationSound(1, volume);
}

export function playWarningChime(volume = 0.7) {
  return playEscalationSound(2, volume);
}

export function startAlarmRingtone(volume = 0.7) {
  return playEscalationSound(3, volume);
}

export function previewEscalationSound(level, volume = 0.7, onEnded) {
  return playEscalationSound(level, volume, {
    loopOverride: false,
    onEnded,
  });
}

/**
 * Subtle two-note Web Audio chime when a Focus Mode session finishes.
 */
export function playFocusCompleteChime(volume = 0.5) {
  if (typeof window === 'undefined') return false;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return false;

  try {
    const ctx = new Ctx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx.state === 'suspended') {
      ctx.close().catch(() => {});
      return false;
    }

    const safeVol = Math.max(0, Math.min(1, Number(volume) ?? 0.5)) * 0.22;
    const notes = [523.25, 659.25]; // C5 -> E5 gentle chime
    let start = ctx.currentTime;

    notes.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, safeVol), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
      start += 0.18;
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1000);
    return true;
  } catch {
    return false;
  }
}

export function stopFocusAlarmAudio() {
  if (activeFocusStopTimer !== null) {
    clearTimeout(activeFocusStopTimer);
    activeFocusStopTimer = null;
  }
  if (activeFocusChimeInterval !== null) {
    clearInterval(activeFocusChimeInterval);
    activeFocusChimeInterval = null;
  }
  if (activeFocusAudio) {
    try {
      activeFocusAudio.pause();
      activeFocusAudio.currentTime = 0;
      activeFocusAudio.onended = null;
      activeFocusAudio.onerror = null;
      activeFocusAudio.removeAttribute('src');
      activeFocusAudio.load();
    } catch {
      // Ignore cleanup errors
    }
    activeFocusAudio = null;
  }
  if (activeFocusObjectUrl) {
    try {
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(activeFocusObjectUrl);
      }
    } catch {
      // Ignore revoke errors
    }
    activeFocusObjectUrl = null;
  }
}

export function setFocusAlarmVolume(volume) {
  const safeVol = Math.max(0, Math.min(1, Number(volume) ?? 0.7));
  activeFocusChimeVolume = safeVol;
  if (activeFocusAudio) {
    activeFocusAudio.volume = safeVol;
  }
}

export function isFocusAlarmActive() {
  return Boolean(activeFocusAudio || activeFocusChimeInterval !== null);
}

/**
 * Plays the default DayGrid Focus chime alarm repeatedly until stopped
 * or until durationSeconds elapses (0 = until stopped).
 */
export function playDefaultFocusAlarm(
  volume = 0.7,
  { durationSeconds = 30, onEnded = null } = {}
) {
  stopFocusAlarmAudio();
  activeFocusChimeVolume = Math.max(0, Math.min(1, Number(volume) ?? 0.7));

  const started = playFocusCompleteChime(activeFocusChimeVolume);
  if (!started) {
    return false;
  }

  activeFocusChimeInterval = setInterval(() => {
    playFocusCompleteChime(activeFocusChimeVolume);
  }, 2200);

  if (durationSeconds > 0) {
    activeFocusStopTimer = setTimeout(() => {
      stopFocusAlarmAudio();
      onEnded?.();
    }, durationSeconds * 1000);
  }

  return true;
}

/**
 * Plays a user-uploaded custom audio Blob from IndexedDB.
 * Loops until stopped or until durationSeconds elapses.
 */
export async function playCustomFocusAudioBlob(
  blob,
  volume = 0.7,
  { durationSeconds = 30, loop = true, onEnded = null } = {}
) {
  stopFocusAlarmAudio();

  if (
    !blob ||
    typeof Audio === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return false;
  }

  if (typeof blob.size === 'number' && blob.size <= 0) {
    return false;
  }

  let objectUrl = null;
  try {
    objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    const safeVol = Math.max(0, Math.min(1, Number(volume) ?? 0.7));
    audio.volume = safeVol;
    audio.loop = Boolean(loop);

    audio.onended = () => {
      if (!audio.loop) {
        stopFocusAlarmAudio();
        onEnded?.();
      }
    };

    audio.onerror = () => {
      stopFocusAlarmAudio();
      onEnded?.();
    };

    activeFocusAudio = audio;
    activeFocusObjectUrl = objectUrl;

    await audio.play();

    if (durationSeconds > 0) {
      activeFocusStopTimer = setTimeout(() => {
        stopFocusAlarmAudio();
        onEnded?.();
      }, durationSeconds * 1000);
    }

    return true;
  } catch {
    if (objectUrl && !activeFocusObjectUrl) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // Ignore
      }
    }
    stopFocusAlarmAudio();
    return false;
  }
}

/**
 * Triggers the configured Focus Mode alarm with safe fallback to the default
 * DayGrid alarm if the custom audio file is missing or unplayable.
 */
export async function triggerFocusSessionAlarm({
  settings,
  customBlob = null,
  durationSecondsOverride = null,
  loopCustom = true,
  onEnded = null,
  playCustomFn = playCustomFocusAudioBlob,
  playDefaultFn = playDefaultFocusAlarm,
}) {
  if (!settings?.enabled) {
    stopFocusAlarmAudio();
    return { started: false, usedFallback: false, source: 'none', reason: 'disabled' };
  }

  const volume = typeof settings.volume === 'number' ? settings.volume : 0.7;
  const durationSeconds =
    durationSecondsOverride !== null
      ? durationSecondsOverride
      : typeof settings.durationSeconds === 'number'
        ? settings.durationSeconds
        : 30;

  if (settings.source === 'custom') {
    if (customBlob) {
      const customStarted = await playCustomFn(customBlob, volume, {
        durationSeconds,
        loop: loopCustom,
        onEnded,
      });
      if (customStarted) {
        return { started: true, usedFallback: false, source: 'custom', reason: null };
      }
    }

    // Missing or corrupted custom audio -> fall back to default alarm safely
    const fallbackStarted = playDefaultFn(volume, { durationSeconds, onEnded });
    return {
      started: Boolean(fallbackStarted),
      usedFallback: true,
      source: 'default',
      reason: 'missing_or_unplayable_custom',
    };
  }

  const defaultStarted = playDefaultFn(volume, { durationSeconds, onEnded });
  return {
    started: Boolean(defaultStarted),
    usedFallback: false,
    source: 'default',
    reason: null,
  };
}
