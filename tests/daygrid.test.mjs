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

import { buildBackupPayload, validateBackupPayload } from '../src/services/backupService.js';
import {
  bulkCompleteTaskRecords,
  createTaskRecord,
  generateNextRecurringTask,
} from '../src/services/taskService.js';
import { recordCompletionEvent } from '../src/services/productivityService.js';
import { calculateNextOccurrenceDate } from '../src/utils/recurrenceUtils.js';
import { wouldCreateCircularDependency } from '../src/utils/dependencyUtils.js';

test('Backup export includes snoozeMap', () => {
  const snoozeMap = { task_1: '2026-12-22T03:00:00.000Z' };
  const payload = buildBackupPayload({
    tasks: [{ id: 'task_1', title: 'Overdue task' }],
    snoozeMap,
  });

  assert.deepEqual(payload.data.snoozeMap, snoozeMap);
});

test('Backup import restores valid snoozeMap', () => {
  const snoozeMap = { task_1: '2026-12-22T03:00:00.000Z' };
  const payload = buildBackupPayload({
    tasks: [{ id: 'task_1', title: 'Overdue task' }],
    snoozeMap,
  });

  const validated = validateBackupPayload(JSON.stringify(payload));
  assert.equal(validated.valid, true);
  assert.deepEqual(validated.data.snoozeMap, snoozeMap);
  assert.equal(validated.summary.snoozeCount, 1);
});

test('Older backups without snoozeMap remain compatible and restore an empty map', () => {
  const legacyPayload = {
    app: 'DayGrid',
    schemaVersion: 1,
    exportedAt: '2026-12-20T00:00:00.000Z',
    data: {
      tasks: [{ id: 'task_old', title: 'Legacy task' }],
      completionEvents: [],
    },
  };

  const validated = validateBackupPayload(JSON.stringify(legacyPayload));
  assert.equal(validated.valid, true);
  assert.deepEqual(validated.data.snoozeMap, {});
  assert.equal(validated.summary.snoozeCount, 0);
});

test('Invalid snoozeMap values are handled safely', () => {
  const corruptedArray = {
    app: 'DayGrid',
    schemaVersion: 1,
    data: {
      tasks: [{ id: 't1', title: 'Task 1' }],
      snoozeMap: ['not-an-object'],
    },
  };
  const res1 = validateBackupPayload(JSON.stringify(corruptedArray));
  assert.equal(res1.valid, true);
  assert.deepEqual(res1.data.snoozeMap, {});

  const corruptedEntries = {
    app: 'DayGrid',
    schemaVersion: 1,
    data: {
      tasks: [{ id: 't1', title: 'Task 1' }],
      snoozeMap: {
        t1: 'not-a-valid-date',
        t2: 12345,
        '': '2026-12-22T03:00:00.000Z',
        t3: '2026-12-22T04:00:00.000Z',
      },
    },
  };
  const res2 = validateBackupPayload(JSON.stringify(corruptedEntries));
  assert.equal(res2.valid, true);
  assert.deepEqual(res2.data.snoozeMap, { t3: '2026-12-22T04:00:00.000Z' });
});

test('Bulk completion cannot bypass dependencies when prerequisite is incomplete', () => {
  const tasks = [
    { id: 'prereq', title: 'Prerequisite', completed: false, dependsOn: [] },
    { id: 'blocked', title: 'Blocked Task', completed: false, dependsOn: ['prereq'] },
  ];

  // Only select the blocked task
  const result = bulkCompleteTaskRecords(tasks, ['blocked']);
  assert.equal(result.newlyCompleted.length, 0);
  assert.equal(result.blockedTasks.length, 1);
  assert.equal(result.blockedTasks[0].id, 'blocked');
  assert.equal(result.tasks.find((t) => t.id === 'blocked').completed, false);
});

test('Selected prerequisite chains complete in valid order regardless of selection order', () => {
  const tasks = [
    { id: 'A', title: 'Step A (depends on B)', completed: false, dependsOn: ['B'] },
    { id: 'B', title: 'Step B (depends on C)', completed: false, dependsOn: ['C'] },
    { id: 'C', title: 'Step C (root)', completed: false, dependsOn: [] },
  ];

  // Selected in reverse order: A, B, C
  const result = bulkCompleteTaskRecords(tasks, ['A', 'B', 'C']);
  assert.equal(result.blockedTasks.length, 0);
  assert.deepEqual(
    result.newlyCompleted.map((t) => t.id),
    ['C', 'B', 'A']
  );
  assert.ok(result.tasks.every((t) => t.completed));
});

test('Recurring tasks generate next occurrence on bulk completion without duplicates', () => {
  let tasks = createTaskRecord([], {
    title: 'Daily Standup',
    priority: 'Medium',
    dueDate: '2026-12-22',
    category: 'Work',
    recurrence: { frequency: 'daily', interval: 1, startDate: '2026-12-22', endDate: '' },
  });
  const firstId = tasks[0].id;

  const result = bulkCompleteTaskRecords(tasks, [firstId]);
  assert.equal(result.newlyCompleted.length, 1);
  assert.equal(result.tasks.length, 2);

  const nextTask = result.tasks.find((t) => t.id !== firstId);
  assert.equal(nextTask.dueDate, '2026-12-23');
  assert.equal(nextTask.completed, false);

  // Duplicate generation prevented
  const deduped = generateNextRecurringTask(result.tasks, result.newlyCompleted[0]);
  assert.equal(deduped.length, 2);
});

test('Recurrence date calculation handles leap-year February and endDate', () => {
  assert.equal(
    calculateNextOccurrenceDate('2024-01-31', { frequency: 'monthly', interval: 1 }),
    '2024-02-29'
  );
  assert.equal(
    calculateNextOccurrenceDate('2026-12-22', {
      frequency: 'daily',
      interval: 1,
      endDate: '2026-12-22',
    }),
    null
  );
});

test('Circular dependency detection blocks cycles', () => {
  const tasks = [
    { id: 'A', dependsOn: ['B'] },
    { id: 'B', dependsOn: [] },
  ];
  assert.equal(wouldCreateCircularDependency(tasks, 'B', 'A'), true);
  assert.equal(wouldCreateCircularDependency(tasks, 'A', 'A'), true);
});

test('Completion events are not duplicated for the same taskId and timestamp', () => {
  const ts = '2026-12-22T01:00:00.000Z';
  let events = [];
  events = recordCompletionEvent(events, {
    taskId: 't1',
    taskTitle: 'Task 1',
    priority: 'High',
    category: 'Work',
    timestamp: ts,
  });
  events = recordCompletionEvent(events, {
    taskId: 't1',
    taskTitle: 'Task 1',
    priority: 'High',
    category: 'Work',
    timestamp: ts,
  });
  assert.equal(events.length, 1);
});
