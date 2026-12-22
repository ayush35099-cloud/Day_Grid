/**
 * Profile-scoped localStorage key helpers and one-time legacy data migration.
 * Ensures each local profile has isolated task, focus, plan, and history data,
 * while preserving existing pre-auth tasks for the first profile created.
 */

export const LEGACY_DATA_KEYS = [
  'daygrid_tasks_v1',
  'daygrid_completion_history_v1',
  'daygrid_focus_sessions_v1',
  'daygrid_daily_plan_v1',
  'daygrid_templates_v1',
  'daygrid_missed_events_v1',
  'daygrid_accountability_settings_v1',
  'daygrid_accountability_snooze_v1',
];

const LEGACY_MIGRATED_FLAG = 'daygrid_legacy_migrated_profile_v1';

export function getScopedStorageKey(baseKey, profileId) {
  if (!profileId) return baseKey;
  return `${baseKey}__${profileId}`;
}

/**
 * Migrates unscoped legacy DayGrid localStorage data into the first profile's
 * scoped keys once, so existing tasks and history are preserved intact.
 */
export function migrateLegacyDataToProfileIfNeeded(profileId) {
  if (!profileId) return;
  try {
    if (localStorage.getItem(LEGACY_MIGRATED_FLAG)) {
      return;
    }

    let migratedAny = false;
    LEGACY_DATA_KEYS.forEach((baseKey) => {
      const legacyVal = localStorage.getItem(baseKey);
      const scopedKey = getScopedStorageKey(baseKey, profileId);
      if (legacyVal !== null && localStorage.getItem(scopedKey) === null) {
        localStorage.setItem(scopedKey, legacyVal);
        migratedAny = true;
      }
    });

    if (migratedAny) {
      localStorage.setItem(LEGACY_MIGRATED_FLAG, profileId);
    } else {
      // Mark claimed even if storage was fresh so a later second profile never inherits anything
      localStorage.setItem(LEGACY_MIGRATED_FLAG, profileId);
    }
  } catch {
    // Ignore storage errors gracefully
  }
}
