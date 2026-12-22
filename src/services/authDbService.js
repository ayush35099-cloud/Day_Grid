import { normalizeEmail } from '../utils/authCrypto.js';

const DB_NAME = 'daygrid_auth_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'profiles';

function openAuthDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('email', 'email', { unique: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('Failed to open local authentication database.'));
  });
}

function generateProfileId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `usr_${crypto.randomUUID()}`;
  }
  return `usr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function getAllProfiles(dbOverride = null) {
  const db = dbOverride || (await openAuthDatabase());
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => reject(req.error || new Error('Failed to read profiles.'));
  });
}

export async function getProfileByEmail(email, dbOverride = null) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) return null;
  const profiles = await getAllProfiles(dbOverride);
  return profiles.find((p) => normalizeEmail(p.email) === cleanEmail) || null;
}

export async function getProfileById(id, dbOverride = null) {
  if (!id) return null;
  const db = dbOverride || (await openAuthDatabase());
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('Failed to read profile.'));
  });
}

export async function createProfileRecord(input, dbOverride = null) {
  const cleanEmail = normalizeEmail(input.email);
  const existing = await getProfileByEmail(cleanEmail, dbOverride);
  if (existing) {
    throw new Error('An account with this email already exists on this device.');
  }

  const nowIso = new Date().toISOString();
  const record = {
    id: generateProfileId(),
    email: cleanEmail,
    fullName: String(input.fullName || '').trim(),
    profession: String(input.profession || '').trim(),
    avatarDataUrl: input.avatarDataUrl || '',
    salt: input.salt,
    verifier: input.verifier,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const db = dbOverride || (await openAuthDatabase());
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.add(record);
    req.onsuccess = () => resolve(record);
    req.onerror = () =>
      reject(req.error || new Error('Failed to save profile to IndexedDB.'));
  });
}

export async function updateProfileRecord(id, updates, dbOverride = null) {
  const existing = await getProfileById(id, dbOverride);
  if (!existing) {
    throw new Error('Profile not found.');
  }

  const updated = {
    ...existing,
    ...updates,
    id: existing.id,
    email: existing.email,
    updatedAt: new Date().toISOString(),
  };

  const db = dbOverride || (await openAuthDatabase());
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(updated);
    req.onsuccess = () => resolve(updated);
    req.onerror = () =>
      reject(req.error || new Error('Failed to update profile in IndexedDB.'));
  });
}
