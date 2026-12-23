/**
 * IndexedDB storage for user-uploaded custom Focus Mode alarm audio files.
 * Stores raw File/Blob objects locally on the device (never in localStorage
 * and never uploaded to any server).
 */

const DB_NAME = 'daygrid_focus_audio_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'audio_files';

export const MAX_AUDIO_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
]);

const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a'];

function getRecordId(profileId) {
  return profileId || 'default';
}

function openAudioDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('Failed to open local audio database.'));
  });
}

export function validateAudioFile(file) {
  if (!file) {
    return 'Please select an audio file.';
  }

  const name = String(file.name || '').toLowerCase();
  const type = String(file.type || '').toLowerCase();
  const hasValidMime = type && ALLOWED_AUDIO_MIME_TYPES.has(type);
  const hasValidExt = ALLOWED_AUDIO_EXTENSIONS.some((ext) => name.endsWith(ext));

  if (!hasValidMime && !hasValidExt) {
    return 'Unsupported format. Please upload an MP3, WAV, OGG, or M4A file.';
  }

  const size = Number(file.size) || 0;
  if (size <= 0) {
    return 'The selected audio file is empty or unreadable.';
  }

  if (size > MAX_AUDIO_FILE_BYTES) {
    return 'Audio file must be 15 MB or smaller.';
  }

  return null;
}

export function formatAudioFileSize(bytes) {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe < 1024) return `${safe} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(1)} KB`;
  return `${(safe / (1024 * 1024)).toFixed(2)} MB`;
}

export async function saveCustomFocusAudio(profileId, file, dbOverride = null) {
  const validationError = validateAudioFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const id = getRecordId(profileId);
  const record = {
    id,
    name: file.name || 'custom-alarm',
    type: file.type || 'audio/mpeg',
    size: file.size,
    blob: file,
    updatedAt: new Date().toISOString(),
  };

  const db = dbOverride || (await openAudioDatabase());
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () =>
      resolve({
        id: record.id,
        name: record.name,
        type: record.type,
        size: record.size,
        updatedAt: record.updatedAt,
      });
    req.onerror = () =>
      reject(req.error || new Error('Failed to save audio file to IndexedDB.'));
  });
}

export async function loadCustomFocusAudio(profileId, dbOverride = null) {
  try {
    const id = getRecordId(profileId);
    const db = dbOverride || (await openAudioDatabase());
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        const result = req.result;
        if (!result || !result.blob) {
          resolve(null);
          return;
        }
        resolve(result);
      };
      req.onerror = () => reject(req.error || new Error('Failed to read audio file.'));
    });
  } catch {
    return null;
  }
}

export async function deleteCustomFocusAudio(profileId, dbOverride = null) {
  const id = getRecordId(profileId);
  const db = dbOverride || (await openAudioDatabase());
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve(true);
    req.onerror = () =>
      reject(req.error || new Error('Failed to delete audio file from IndexedDB.'));
  });
}
