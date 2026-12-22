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
  derivePasswordVerifier,
  generateSalt,
  validateAvatarFile,
  validateEmail,
  validatePasswordPolicy,
  verifyPassword,
} from '../src/utils/authCrypto.js';
import {
  createProfileRecord,
  getAllProfiles,
  getProfileByEmail,
  updateProfileRecord,
} from '../src/services/authDbService.js';
import {
  getScopedStorageKey,
  migrateLegacyDataToProfileIfNeeded,
} from '../src/utils/storageScope.js';
import { loadTasks, saveTasks } from '../src/services/taskService.js';
import {
  INACTIVITY_TIMEOUT_MS,
  resolveRouteAccess,
} from '../src/utils/routeAccess.js';

// Minimal in-memory IndexedDB mock implementing the subset used by authDbService
function createMockDb() {
  const rows = new Map();
  return {
    transaction: () => ({
      objectStore: () => ({
        getAll: () => {
          const req = {};
          queueMicrotask(() => {
            req.result = Array.from(rows.values());
            req.onsuccess?.();
          });
          return req;
        },
        get: (id) => {
          const req = {};
          queueMicrotask(() => {
            req.result = rows.get(id) || null;
            req.onsuccess?.();
          });
          return req;
        },
        add: (record) => {
          const req = {};
          queueMicrotask(() => {
            rows.set(record.id, record);
            req.onsuccess?.();
          });
          return req;
        },
        put: (record) => {
          const req = {};
          queueMicrotask(() => {
            rows.set(record.id, record);
            req.onsuccess?.();
          });
          return req;
        },
      }),
    }),
  };
}

test('First-time registration derives PBKDF2 verifier and never stores plain-text password', async () => {
  const db = createMockDb();
  const salt = generateSalt(16);
  const verifier = await derivePasswordVerifier('StrongPass1', salt);

  const profile = await createProfileRecord(
    {
      fullName: 'Alex Rivera',
      profession: 'Engineer',
      email: 'Alex@Gmail.com',
      avatarDataUrl: 'data:image/png;base64,AAA',
      salt,
      verifier,
    },
    db
  );

  assert.equal(profile.email, 'alex@gmail.com');
  assert.equal('password' in profile, false);
  assert.equal(profile.avatarDataUrl, 'data:image/png;base64,AAA');
  assert.equal((await getAllProfiles(db)).length, 1);
});

test('Duplicate account registration with same email is prevented', async () => {
  const db = createMockDb();
  const salt = generateSalt(16);
  const verifier = await derivePasswordVerifier('StrongPass1', salt);

  await createProfileRecord(
    {
      fullName: 'User One',
      profession: 'Designer',
      email: 'user@gmail.com',
      salt,
      verifier,
    },
    db
  );

  await assert.rejects(
    () =>
      createProfileRecord(
        {
          fullName: 'User Duplicate',
          profession: 'PM',
          email: '  USER@gmail.com ',
          salt,
          verifier,
        },
        db
      ),
    /already exists/i
  );
});

test('Successful login verifies password and invalid password fails', async () => {
  const db = createMockDb();
  const salt = generateSalt(16);
  const verifier = await derivePasswordVerifier('DayGrid2026!', salt);

  await createProfileRecord(
    {
      fullName: 'Sam Lee',
      profession: 'Developer',
      email: 'sam@gmail.com',
      salt,
      verifier,
    },
    db
  );

  const stored = await getProfileByEmail('sam@gmail.com', db);
  assert.equal(await verifyPassword('DayGrid2026!', stored.salt, stored.verifier), true);
  assert.equal(await verifyPassword('WrongPass99', stored.salt, stored.verifier), false);
});

test('Profile updates and profile picture persistence work in IndexedDB', async () => {
  const db = createMockDb();
  const salt = generateSalt(16);
  const verifier = await derivePasswordVerifier('Pass1234', salt);

  const created = await createProfileRecord(
    {
      fullName: 'Initial Name',
      profession: 'Student',
      email: 'student@gmail.com',
      avatarDataUrl: '',
      salt,
      verifier,
    },
    db
  );

  const updated = await updateProfileRecord(
    created.id,
    {
      fullName: 'Updated Name',
      profession: 'Senior Engineer',
      avatarDataUrl: 'data:image/webp;base64,BBB',
    },
    db
  );

  assert.equal(updated.fullName, 'Updated Name');
  assert.equal(updated.profession, 'Senior Engineer');
  assert.equal(updated.avatarDataUrl, 'data:image/webp;base64,BBB');
});

test('Protected route resolution enforces registration, login, and lock state', () => {
  assert.equal(
    resolveRouteAccess({ loading: true, hasProfiles: false, isAuthenticated: false, isLocked: false }),
    'loading'
  );
  assert.equal(
    resolveRouteAccess({ loading: false, hasProfiles: false, isAuthenticated: false, isLocked: false }),
    'redirect-register'
  );
  assert.equal(
    resolveRouteAccess({ loading: false, hasProfiles: true, isAuthenticated: false, isLocked: false }),
    'redirect-login'
  );
  assert.equal(
    resolveRouteAccess({ loading: false, hasProfiles: true, isAuthenticated: true, isLocked: true }),
    'redirect-login'
  );
  assert.equal(
    resolveRouteAccess({ loading: false, hasProfiles: true, isAuthenticated: true, isLocked: false }),
    'allow'
  );
  assert.equal(INACTIVITY_TIMEOUT_MS, 30 * 60 * 1000);
});

test('Existing legacy tasks remain intact for first profile and second profile is isolated', () => {
  localStorage.clear();
  const legacyTasks = [{ id: 'legacy_1', title: 'Pre-auth task', completed: false }];
  saveTasks(legacyTasks, null);

  migrateLegacyDataToProfileIfNeeded('usr_first');
  const firstProfileTasks = loadTasks('usr_first');
  assert.equal(firstProfileTasks.length, 1);
  assert.equal(firstProfileTasks[0].title, 'Pre-auth task');

  // Second profile cannot see first profile's tasks
  migrateLegacyDataToProfileIfNeeded('usr_second');
  const secondKey = getScopedStorageKey('daygrid_tasks_v1', 'usr_second');
  assert.equal(localStorage.getItem(secondKey), null);
});

test('Password, email, and avatar validators enforce policy', () => {
  assert.ok(validateEmail('bad-email'));
  assert.equal(validateEmail('valid@gmail.com'), null);
  assert.ok(validatePasswordPolicy('short'));
  assert.ok(validatePasswordPolicy('alllowercase1'));
  assert.equal(validatePasswordPolicy('ValidPass1'), null);
  assert.ok(validateAvatarFile({ type: 'application/pdf', size: 100 }));
  assert.ok(validateAvatarFile({ type: 'image/png', size: 5 * 1024 * 1024 }));
  assert.equal(validateAvatarFile({ type: 'image/png', size: 50000 }), null);
});
