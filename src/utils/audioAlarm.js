/**
 * Local MP3 Accountability Audio Engine.
 * Uses public/audio/Audio1.mp3, Audio2.mp3, Audio3.mp3 with Vite BASE_URL
 * so assets resolve cleanly both locally and on GitHub Pages (/To_Do_List/).
 */

let activeAudio = null;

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
    const safeVol = Math.max(0, Math.min(1, Number(volume) || 0.5)) * 0.18;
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
