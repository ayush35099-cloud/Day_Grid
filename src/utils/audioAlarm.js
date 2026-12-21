/**
 * Local Web Audio API ringtone & warning chime generator.
 * Guarantees no overlapping sounds and handles browser autoplay restrictions gracefully.
 */

let audioCtx = null;
let ringtoneIntervalId = null;
let previewTimeoutId = null;
let activeNodes = [];

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

function clearActiveNodes() {
  activeNodes.forEach((node) => {
    try {
      node.stop();
    } catch {
      // Already stopped
    }
    try {
      node.disconnect();
    } catch {
      // Already disconnected
    }
  });
  activeNodes = [];
}

export function stopAlarmAudio() {
  if (ringtoneIntervalId !== null) {
    clearInterval(ringtoneIntervalId);
    ringtoneIntervalId = null;
  }
  if (previewTimeoutId !== null) {
    clearTimeout(previewTimeoutId);
    previewTimeoutId = null;
  }
  clearActiveNodes();
}

function playToneSequence(frequencies, durationSec, gapSec, volume = 0.7, type = 'sine') {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx.state === 'suspended') {
      return false;
    }

    const safeVol = Math.max(0, Math.min(1, Number(volume) || 0.7)) * 0.25;
    let offset = ctx.currentTime;

    frequencies.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, offset);

      gain.gain.setValueAtTime(0.0001, offset);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, safeVol), offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, offset + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(offset);
      osc.stop(offset + durationSec + 0.01);
      activeNodes.push(osc);

      offset += durationSec + gapSec;
    });

    return true;
  } catch {
    return false;
  }
}

/**
 * Level 2: Short, clean two-tone warning chime.
 */
export function playWarningChime(volume = 0.7) {
  stopAlarmAudio();
  return playToneSequence([587.33, 783.99], 0.16, 0.06, volume, 'triangle');
}

/**
 * Level 3: Repeating Smart Accountability Alarm ringtone.
 */
export function startAlarmRingtone(volume = 0.7) {
  stopAlarmAudio();
  const playPattern = () =>
    playToneSequence([880, 987.77, 1174.66], 0.14, 0.05, volume, 'triangle');

  const started = playPattern();
  ringtoneIntervalId = setInterval(playPattern, 1600);
  return started;
}

/**
 * Settings preview: plays a ~2s sample and stops automatically.
 */
export function previewRingtone(volume = 0.7, onEnded) {
  stopAlarmAudio();
  const playPattern = () =>
    playToneSequence([880, 987.77, 1174.66], 0.14, 0.05, volume, 'triangle');

  playPattern();
  ringtoneIntervalId = setInterval(playPattern, 1100);
  previewTimeoutId = setTimeout(() => {
    stopAlarmAudio();
    onEnded?.();
  }, 2200);
}
