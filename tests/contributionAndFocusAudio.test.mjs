import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal localStorage mock for Node test environment
const memoryStore = new Map();
globalThis.localStorage = {
  getItem: (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
  setItem: (k, v) => memoryStore.set(k, String(v)),
  removeItem: (k) => memoryStore.delete(k),
  clear: () => memoryStore.clear(),
};

import {
  groupEventsByDate,
  recordCompletionEvent,
  syncCompletionEventsForTaskToggle,
} from '../src/services/productivityService.js';
import {
  createTaskRecord,
  toggleTaskCompletionRecord,
} from '../src/services/taskService.js';
import { buildYearGrid, getIntensityLevel } from '../src/utils/productivityUtils.js';
import {
  MAX_AUDIO_FILE_BYTES,
  deleteCustomFocusAudio,
  loadCustomFocusAudio,
  saveCustomFocusAudio,
  validateAudioFile,
} from '../src/services/focusAudioDbService.js';
import {
  DEFAULT_FOCUS_ALARM_SETTINGS,
  FOCUS_ALARM_SETTINGS_KEY,
  loadFocusAlarmSettings,
  recordFocusSession,
  saveFocusAlarmSettings,
} from '../src/services/focusService.js';
import {
  isFocusAlarmActive,
  playCustomFocusAudioBlob,
  stopFocusAlarmAudio,
  triggerFocusSessionAlarm,
} from '../src/utils/audioAlarm.js';
import { buildBackupPayload, validateBackupPayload } from '../src/services/backupService.js';

function createMockAudioDb() {
  const rows = new Map();
  return {
    transaction: () => ({
      objectStore: () => ({
        put: (record) => {
          const req = {};
          queueMicrotask(() => {
            rows.set(record.id, record);
            req.onsuccess?.();
          });
          return req;
        },
        get: (id) => {
          const req = {};
          queueMicrotask(() => {
            req.result = rows.get(id) || undefined;
            req.onsuccess?.();
          });
          return req;
        },
        delete: (id) => {
          const req = {};
          queueMicrotask(() => {
            rows.delete(id);
            req.onsuccess?.();
          });
          return req;
        },
      }),
    }),
  };
}

// ============================================================
// PART 1 — CONTRIBUTION GRAPH COMPLETION LOGIC TESTS (1–7)
// ============================================================

test('Contribution graph: completing a task increases the daily contribution', () => {
  const todayKey = '2026-12-24';
  const prevTask = {
    id: 't1',
    title: 'Write report',
    priority: 'High',
    category: 'Work',
    completed: false,
    completedAt: null,
  };
  const updatedTask = {
    ...prevTask,
    completed: true,
    completedAt: '2026-12-24T09:00:00.000Z',
  };

  const events = syncCompletionEventsForTaskToggle([], {
    previousTask: prevTask,
    updatedTask,
  });
  const byDate = groupEventsByDate(events);
  const grid = buildYearGrid(byDate, 2026, todayKey);
  const todayCell = grid.weeks.flat().find((d) => d.date === todayKey);

  assert.equal(todayCell.completedTasks, 1);
  assert.equal(todayCell.level, 1);
});

test('Contribution graph: unchecking a task removes its contribution', () => {
  const ts = '2026-12-24T10:00:00.000Z';
  const completedTask = {
    id: 't1',
    title: 'Read docs',
    priority: 'Medium',
    category: 'Study',
    completed: true,
    completedAt: ts,
  };
  const uncheckedTask = { ...completedTask, completed: false, completedAt: null };

  const initialEvents = recordCompletionEvent([], {
    taskId: 't1',
    taskTitle: 'Read docs',
    priority: 'Medium',
    category: 'Study',
    timestamp: ts,
    dateKey: '2026-12-24',
  });

  const nextEvents = syncCompletionEventsForTaskToggle(initialEvents, {
    previousTask: completedTask,
    updatedTask: uncheckedTask,
  });

  assert.equal(nextEvents.length, 0);
});

test('Contribution graph: unchecking the last completed task resets the square to empty level 0', () => {
  const todayKey = '2026-12-24';
  const ts = new Date(2026, 11, 24, 11, 0, 0).toISOString();
  const prevTask = { id: 't_only', title: 'Only task', completed: true, completedAt: ts };
  const nextTask = { ...prevTask, completed: false, completedAt: null };

  const events = recordCompletionEvent([], {
    taskId: 't_only',
    taskTitle: 'Only task',
    priority: 'Low',
    category: 'Personal',
    timestamp: ts,
  });

  const afterUncheck = syncCompletionEventsForTaskToggle(events, {
    previousTask: prevTask,
    updatedTask: nextTask,
  });

  const byDate = groupEventsByDate(afterUncheck);
  const grid = buildYearGrid(byDate, 2026, todayKey);
  const todayCell = grid.weeks.flat().find((d) => d.date === todayKey);

  assert.equal(todayCell.completedTasks, 0);
  assert.equal(todayCell.level, 0);
  assert.equal(getIntensityLevel(0), 0);
});

test('Contribution graph: other completed tasks on the same date remain counted', () => {
  const ts1 = new Date(2026, 11, 24, 9, 0, 0).toISOString();
  const ts2 = new Date(2026, 11, 24, 11, 0, 0).toISOString();
  const ts3 = new Date(2026, 11, 24, 13, 0, 0).toISOString();

  let events = [];
  events = recordCompletionEvent(events, { taskId: 't1', taskTitle: 'One', timestamp: ts1 });
  events = recordCompletionEvent(events, { taskId: 't2', taskTitle: 'Two', timestamp: ts2 });
  events = recordCompletionEvent(events, { taskId: 't3', taskTitle: 'Three', timestamp: ts3 });

  const afterUncheck = syncCompletionEventsForTaskToggle(events, {
    previousTask: { id: 't2', completed: true, completedAt: ts2 },
    updatedTask: { id: 't2', completed: false, completedAt: null },
  });

  assert.equal(afterUncheck.length, 2);
  assert.deepEqual(afterUncheck.map((e) => e.taskId), ['t1', 't3']);
  assert.equal(getIntensityLevel(afterUncheck.length), 2);
});

test('Contribution graph: repeated toggling does not create duplicate events', () => {
  let events = [];
  let task = { id: 't_rep', title: 'Toggle me', completed: false, completedAt: null };

  for (let i = 0; i < 4; i += 1) {
    // Check
    const completed = {
      ...task,
      completed: true,
      completedAt: new Date(2026, 11, 24, 12, i, 0).toISOString(),
    };
    events = syncCompletionEventsForTaskToggle(events, {
      previousTask: task,
      updatedTask: completed,
    });
    // Also simulate duplicate call with same state
    events = recordCompletionEvent(events, {
      taskId: completed.id,
      taskTitle: completed.title,
      timestamp: completed.completedAt,
    });
    assert.equal(events.length, 1);

    // Uncheck
    const unchecked = { ...completed, completed: false, completedAt: null };
    events = syncCompletionEventsForTaskToggle(events, {
      previousTask: completed,
      updatedTask: unchecked,
    });
    assert.equal(events.length, 0);
    task = unchecked;
  }

  // Final check leaves exactly 1 event
  const finalCompleted = {
    ...task,
    completed: true,
    completedAt: new Date(2026, 11, 24, 12, 10, 0).toISOString(),
  };
  events = syncCompletionEventsForTaskToggle(events, {
    previousTask: task,
    updatedTask: finalCompleted,
  });
  assert.equal(events.length, 1);
});

test('Contribution graph: recurring task completion and uncheck remain consistent', () => {
  let tasks = createTaskRecord([], {
    title: 'Daily exercise',
    priority: 'High',
    dueDate: '2026-12-24',
    category: 'Personal',
    recurrence: { frequency: 'daily', interval: 1, startDate: '2026-12-24', endDate: '' },
  });
  const occ1Before = tasks[0];

  tasks = toggleTaskCompletionRecord(tasks, occ1Before.id);
  const occ1AfterCheck = tasks.find((t) => t.id === occ1Before.id);
  const occ2 = tasks.find((t) => t.id !== occ1Before.id);
  assert.ok(occ2);
  assert.equal(occ2.completed, false);

  let events = syncCompletionEventsForTaskToggle([], {
    previousTask: occ1Before,
    updatedTask: occ1AfterCheck,
  });
  assert.equal(events.length, 1);

  // Unchecking occurrence 1 removes only its contribution event
  tasks = toggleTaskCompletionRecord(tasks, occ1Before.id);
  const occ1AfterUncheck = tasks.find((t) => t.id === occ1Before.id);
  events = syncCompletionEventsForTaskToggle(events, {
    previousTask: occ1AfterCheck,
    updatedTask: occ1AfterUncheck,
  });
  assert.equal(events.length, 0);
});

test('Contribution graph: historical contribution records stay intact when modifying today', () => {
  const mondayTs = new Date(2026, 11, 21, 10, 0, 0).toISOString();
  const todayTs = new Date(2026, 11, 24, 10, 0, 0).toISOString();

  let events = [];
  events = recordCompletionEvent(events, {
    taskId: 't_shared',
    taskTitle: 'Weekly task',
    timestamp: mondayTs,
  });
  events = recordCompletionEvent(events, {
    taskId: 't_shared',
    taskTitle: 'Weekly task',
    timestamp: todayTs,
  });

  // Uncheck today's completion -> Monday event MUST remain intact
  const nextEvents = syncCompletionEventsForTaskToggle(events, {
    previousTask: { id: 't_shared', completed: true, completedAt: todayTs },
    updatedTask: { id: 't_shared', completed: false, completedAt: null },
  });

  assert.equal(nextEvents.length, 1);
  assert.equal(nextEvents[0].dateKey, '2026-12-21');
});

// ============================================================
// PART 2 — CUSTOM MUSIC ALARM TESTS (1–8)
// ============================================================

test('Custom music: validates allowed formats, empty files, and max file size', () => {
  assert.equal(validateAudioFile({ name: 'song.mp3', type: 'audio/mpeg', size: 1024 }), null);
  assert.equal(validateAudioFile({ name: 'chime.wav', type: 'audio/wav', size: 2048 }), null);
  assert.equal(validateAudioFile({ name: 'alert.ogg', type: 'audio/ogg', size: 4096 }), null);
  assert.equal(validateAudioFile({ name: 'track.m4a', type: 'audio/mp4', size: 8192 }), null);
  assert.ok(validateAudioFile({ name: 'doc.pdf', type: 'application/pdf', size: 1024 }));
  assert.ok(validateAudioFile({ name: 'empty.mp3', type: 'audio/mpeg', size: 0 }));
  assert.ok(
    validateAudioFile({
      name: 'huge.mp3',
      type: 'audio/mpeg',
      size: MAX_AUDIO_FILE_BYTES + 1,
    })
  );
});

test('Custom music: persists and deletes audio file in IndexedDB', async () => {
  const db = createMockAudioDb();
  const fakeFile = { name: 'focus-song.mp3', type: 'audio/mpeg', size: 54321 };

  const saved = await saveCustomFocusAudio('usr_1', fakeFile, db);
  assert.equal(saved.name, 'focus-song.mp3');
  assert.equal(saved.size, 54321);

  const loaded = await loadCustomFocusAudio('usr_1', db);
  assert.ok(loaded);
  assert.equal(loaded.name, 'focus-song.mp3');
  assert.equal(loaded.blob, fakeFile);

  await deleteCustomFocusAudio('usr_1', db);
  const afterDelete = await loadCustomFocusAudio('usr_1', db);
  assert.equal(afterDelete, null);
});

test('Custom music: alarm preferences persist safely and survive corrupted JSON', () => {
  localStorage.clear();
  assert.deepEqual(loadFocusAlarmSettings('usr_1'), DEFAULT_FOCUS_ALARM_SETTINGS);

  const customSettings = {
    enabled: true,
    source: 'custom',
    volume: 0.45,
    durationSeconds: 60,
    customFileName: 'morning.mp3',
    customFileSize: 123456,
  };
  saveFocusAlarmSettings(customSettings, 'usr_1');
  assert.deepEqual(loadFocusAlarmSettings('usr_1'), customSettings);

  // Corrupted storage falls back to defaults
  localStorage.setItem(`${FOCUS_ALARM_SETTINGS_KEY}__usr_bad`, '{corrupted');
  assert.deepEqual(loadFocusAlarmSettings('usr_bad'), DEFAULT_FOCUS_ALARM_SETTINGS);

  // Backup payload includes sanitized focusAlarmSettings
  const bkp = buildBackupPayload({ tasks: [], focusAlarmSettings: customSettings });
  const validated = validateBackupPayload(JSON.stringify(bkp));
  assert.equal(validated.valid, true);
  assert.deepEqual(validated.data.focusAlarmSettings, customSettings);
});

test('Custom music: selects custom alarm when audio blob is present', async () => {
  let calledCustom = false;
  let calledDefault = false;
  const fakeBlob = { size: 1000 };

  const result = await triggerFocusSessionAlarm({
    settings: { enabled: true, source: 'custom', volume: 0.8, durationSeconds: 30 },
    customBlob: fakeBlob,
    playCustomFn: async (blob, vol) => {
      calledCustom = blob === fakeBlob && vol === 0.8;
      return true;
    },
    playDefaultFn: () => {
      calledDefault = true;
      return true;
    },
  });

  assert.equal(result.started, true);
  assert.equal(result.source, 'custom');
  assert.equal(result.usedFallback, false);
  assert.equal(calledCustom, true);
  assert.equal(calledDefault, false);
});

test('Custom music: falls back to default alarm when custom audio is missing or unplayable', async () => {
  let fallbackCalls = 0;

  const missingResult = await triggerFocusSessionAlarm({
    settings: { enabled: true, source: 'custom', volume: 0.6, durationSeconds: 15 },
    customBlob: null,
    playDefaultFn: () => {
      fallbackCalls += 1;
      return true;
    },
  });

  assert.equal(missingResult.started, true);
  assert.equal(missingResult.usedFallback, true);
  assert.equal(missingResult.source, 'default');
  assert.equal(fallbackCalls, 1);

  const corruptResult = await triggerFocusSessionAlarm({
    settings: { enabled: true, source: 'custom', volume: 0.6, durationSeconds: 15 },
    customBlob: { size: 50 },
    playCustomFn: async () => false,
    playDefaultFn: () => {
      fallbackCalls += 1;
      return true;
    },
  });

  assert.equal(corruptResult.started, true);
  assert.equal(corruptResult.usedFallback, true);
  assert.equal(fallbackCalls, 2);
});

test('Custom music: default alarm works and disabled alarm does not play', async () => {
  let defaultPlays = 0;

  const disabledRes = await triggerFocusSessionAlarm({
    settings: { enabled: false, source: 'default', volume: 0.7, durationSeconds: 30 },
    playDefaultFn: () => {
      defaultPlays += 1;
      return true;
    },
  });
  assert.equal(disabledRes.started, false);
  assert.equal(disabledRes.reason, 'disabled');
  assert.equal(defaultPlays, 0);

  const defaultRes = await triggerFocusSessionAlarm({
    settings: { enabled: true, source: 'default', volume: 0.7, durationSeconds: 30 },
    playDefaultFn: () => {
      defaultPlays += 1;
      return true;
    },
  });
  assert.equal(defaultRes.started, true);
  assert.equal(defaultRes.source, 'default');
  assert.equal(defaultPlays, 1);
});

test('Custom music: session completion deduplicates by runId (triggers once)', () => {
  let sessions = [];
  sessions = recordFocusSession(sessions, {
    runId: 'run_unique_1',
    mode: 'focus',
    durationSeconds: 1500,
    taskTitle: 'Deep work',
    completedAt: '2026-12-24T10:00:00.000Z',
    dateKey: '2026-12-24',
  });
  sessions = recordFocusSession(sessions, {
    runId: 'run_unique_1',
    mode: 'focus',
    durationSeconds: 1500,
    taskTitle: 'Deep work',
    completedAt: '2026-12-24T10:00:01.000Z',
    dateKey: '2026-12-24',
  });

  assert.equal(sessions.length, 1);
});

test('Custom music: stopFocusAlarmAudio pauses audio, clears src, and revokes object URL', async () => {
  const originalAudio = globalThis.Audio;
  const originalCreateObjUrl = URL.createObjectURL;
  const originalRevokeObjUrl = URL.revokeObjectURL;

  let revokedUrl = null;
  let audioInstance = null;

  URL.createObjectURL = () => 'blob:mock-focus-audio';
  URL.revokeObjectURL = (url) => {
    revokedUrl = url;
  };
  globalThis.Audio = class MockFocusAudio {
    constructor(src) {
      this.src = src;
      this.volume = 1;
      this.loop = false;
      this.currentTime = 12;
      this.paused = true;
      this.removedSrc = false;
      audioInstance = this;
    }
    async play() {
      this.paused = false;
    }
    pause() {
      this.paused = true;
    }
    removeAttribute(attr) {
      if (attr === 'src') this.removedSrc = true;
    }
    load() {}
  };

  try {
    const started = await playCustomFocusAudioBlob({ size: 2048 }, 0.55, {
      durationSeconds: 0,
      loop: true,
    });
    assert.equal(started, true);
    assert.equal(isFocusAlarmActive(), true);
    assert.equal(audioInstance.volume, 0.55);
    assert.equal(audioInstance.loop, true);

    stopFocusAlarmAudio();
    assert.equal(isFocusAlarmActive(), false);
    assert.equal(audioInstance.paused, true);
    assert.equal(audioInstance.currentTime, 0);
    assert.equal(audioInstance.removedSrc, true);
    assert.equal(revokedUrl, 'blob:mock-focus-audio');
  } finally {
    globalThis.Audio = originalAudio;
    URL.createObjectURL = originalCreateObjUrl;
    URL.revokeObjectURL = originalRevokeObjUrl;
  }
});
