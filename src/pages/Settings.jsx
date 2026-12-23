import { useEffect, useState } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  Download,
  Lock,
  LogOut,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFocus } from '../context/FocusContext';
import { useTasks } from '../context/TaskContext';
import { buildBackupPayload, validateBackupPayload } from '../services/backupService';
import {
  getInitials,
  readFileAsDataUrl,
  validateAvatarFile,
  validatePasswordPolicy,
} from '../utils/authCrypto';
import { previewEscalationSound, stopAlarmAudio } from '../utils/audioAlarm';
import { toLocalDateKey } from '../utils/dateUtils';

export default function Settings() {
  const {
    currentProfile,
    updateProfileDetails,
    changePassword,
    lockSession,
    logout,
  } = useAuth();
  const {
    tasks,
    completionEvents,
    dailyPlan,
    templates,
    missedEvents,
    snoozeMap,
    accountabilitySettings,
    updateAccountabilitySettings,
    recentMissedCount,
    restoreFromBackup,
  } = useTasks();
  const { sessions, alarmSettings, restoreFocusSessions } = useFocus();

  const [fullName, setFullName] = useState(currentProfile?.fullName || '');
  const [profession, setProfession] = useState(currentProfile?.profession || '');
  const [avatarDataUrl, setAvatarDataUrl] = useState(currentProfile?.avatarDataUrl || '');
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [previewLevel, setPreviewLevel] = useState(null);
  const [backupPreview, setBackupPreview] = useState(null);
  const [backupError, setBackupError] = useState('');
  const [backupMessage, setBackupMessage] = useState('');
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  useEffect(() => () => stopAlarmAudio(), []);

  useEffect(() => {
    if (currentProfile) {
      setFullName(currentProfile.fullName || '');
      setProfession(currentProfile.profession || '');
      setAvatarDataUrl(currentProfile.avatarDataUrl || '');
    }
  }, [currentProfile]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateAvatarFile(file);
    if (err) {
      setProfileError(err);
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setAvatarDataUrl(dataUrl);
      setProfileError('');
    } catch {
      setProfileError('Failed to read image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMessage('');
    setProfileError('');
    if (!fullName.trim() || fullName.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }
    if (!profession.trim()) {
      setProfileError('Profession is required.');
      return;
    }
    try {
      await updateProfileDetails({ fullName, profession, avatarDataUrl });
      setProfileMessage('Profile updated.');
    } catch (err) {
      setProfileError(err?.message || 'Could not update profile.');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
    const policyErr = validatePasswordPolicy(newPassword);
    if (policyErr) {
      setPasswordError(policyErr);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMessage('Password updated successfully.');
    } catch (err) {
      setPasswordError(err?.message || 'Failed to update password.');
    }
  };

  const handleTogglePreview = (level) => {
    if (previewLevel === level) {
      stopAlarmAudio();
      setPreviewLevel(null);
      return;
    }
    setPreviewLevel(level);
    previewEscalationSound(level, accountabilitySettings.volume, () =>
      setPreviewLevel(null)
    );
  };

  const handleRequestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
    } catch {
      // Ignore permission request errors
    }
  };

  const handleExportBackup = () => {
    const payload = buildBackupPayload({
      tasks,
      completionEvents,
      focusSessions: sessions,
      dailyPlan,
      templates,
      missedEvents,
      snoozeMap,
      accountabilitySettings,
      focusAlarmSettings: alarmSettings,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daygrid-backup-${toLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Backup JSON exported successfully.');
    setBackupError('');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupMessage('');
    setBackupError('');
    setBackupPreview(null);

    try {
      const text = await file.text();
      const validation = validateBackupPayload(text);
      if (!validation.valid) {
        setBackupError(validation.error);
        return;
      }
      setBackupPreview(validation);
    } catch {
      setBackupError('Failed to read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmRestore = () => {
    if (!backupPreview?.valid) return;
    restoreFromBackup(backupPreview.data);
    restoreFocusSessions(
      backupPreview.data.focusSessions,
      backupPreview.data.focusAlarmSettings
    );
    setBackupPreview(null);
    setBackupMessage('Backup restored successfully.');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-dg-text">
          Settings
        </h2>
        <p className="mt-1 text-sm text-dg-muted">
          Account preferences, productivity targets, and Smart Accountability Alarm.
        </p>
      </div>

      {/* Profile Management section */}
      <section className="rounded-xl border border-dg-border bg-dg-card p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-dg-text">Profile &amp; Security</h3>
            <p className="text-xs text-dg-muted">
              Manage your local device profile, avatar, and password
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={lockSession}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dg-border bg-dg-elevated px-3 py-1.5 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5 text-dg-emerald" />
              Lock
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dg-border bg-dg-elevated px-3 py-1.5 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 text-dg-muted" />
              Log out
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 border-t border-dg-border/70 pt-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dg-border bg-dg-elevated text-sm font-semibold text-dg-text">
              {avatarDataUrl ? (
                <img
                  src={avatarDataUrl}
                  alt={fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(fullName)
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-dg-border bg-dg-elevated px-3 py-1.5 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer">
                <Camera className="h-3.5 w-3.5 text-dg-emerald" />
                <span>Change Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>

              {avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarDataUrl('')}
                  className="inline-flex items-center gap-1 rounded-lg border border-dg-border bg-dg-elevated px-2.5 py-1.5 text-xs text-dg-muted hover:text-dg-text cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-fullname" className="block text-xs font-medium text-dg-muted">
                Full Name
              </label>
              <input
                id="settings-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-sm text-dg-text outline-none focus:border-dg-emerald"
              />
            </div>

            <div>
              <label htmlFor="settings-profession" className="block text-xs font-medium text-dg-muted">
                Profession
              </label>
              <input
                id="settings-profession"
                type="text"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-sm text-dg-text outline-none focus:border-dg-emerald"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-dg-muted">
                Email Address (local profile identifier)
              </label>
              <input
                type="email"
                readOnly
                value={currentProfile?.email || ''}
                className="mt-1.5 w-full rounded-lg border border-dg-border bg-dg-elevated/60 px-3 py-2 text-sm text-dg-muted outline-none"
              />
            </div>
          </div>

          {profileError && (
            <p className="text-xs text-dg-text" role="alert">
              {profileError}
            </p>
          )}
          {profileMessage && (
            <p className="flex items-center gap-1.5 text-xs text-dg-emerald">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {profileMessage}
            </p>
          )}

          <button
            type="submit"
            className="rounded-lg bg-dg-emerald px-4 py-2 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
          >
            Save Profile
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="space-y-3 border-t border-dg-border/70 pt-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-dg-muted">
            Change Password
          </h4>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              aria-label="Current password"
              className="h-9 rounded-lg border border-dg-border bg-dg-elevated px-3 text-xs text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              aria-label="New password"
              className="h-9 rounded-lg border border-dg-border bg-dg-elevated px-3 text-xs text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
            />
            <input
              type="password"
              required
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Confirm new password"
              aria-label="Confirm new password"
              className="h-9 rounded-lg border border-dg-border bg-dg-elevated px-3 text-xs text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
            />
          </div>

          {passwordError && (
            <p className="text-xs text-dg-text" role="alert">
              {passwordError}
            </p>
          )}
          {passwordMessage && (
            <p className="flex items-center gap-1.5 text-xs text-dg-emerald">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {passwordMessage}
            </p>
          )}

          <button
            type="submit"
            className="rounded-lg border border-dg-border bg-dg-elevated px-3.5 py-2 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
          >
            Update Password
          </button>
        </form>
      </section>

      {/* Smart Accountability Alarm */}
      <section className="rounded-xl border border-dg-border bg-dg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-dg-text">
              Smart Accountability Alarm
            </h3>
            <p className="text-xs text-dg-muted">
              Rolling 7-day missed-task escalation ({recentMissedCount} missed in last 7 days)
            </p>
          </div>
          <span className="rounded-md border border-dg-border bg-dg-elevated px-2.5 py-1 font-mono text-[11px] text-dg-emerald">
            Local MP3 Audio
          </span>
        </div>

        {/* Enable alerts */}
        <div className="flex items-center justify-between border-t border-dg-border/70 pt-4">
          <div>
            <p className="text-sm font-medium text-dg-text">
              Enable Accountability Alerts
            </p>
            <p className="text-xs text-dg-muted">
              Detect overdue incomplete tasks after their due date passes
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={accountabilitySettings.enabled}
            onClick={() =>
              updateAccountabilitySettings({ enabled: !accountabilitySettings.enabled })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
              accountabilitySettings.enabled
                ? 'border-dg-emerald bg-dg-emerald'
                : 'border-dg-border bg-dg-elevated'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 translate-y-0.5 rounded-full bg-dg-text transition-transform ${
                accountabilitySettings.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Enable sound */}
        <div className="flex items-center justify-between border-t border-dg-border/70 pt-4">
          <div>
            <p className="text-sm font-medium text-dg-text">
              Enable Alarm Sound
            </p>
            <p className="text-xs text-dg-muted">
              Play warning chime on 2nd miss and repeating ringtone on 3rd+ miss
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={accountabilitySettings.soundEnabled}
            onClick={() =>
              updateAccountabilitySettings({
                soundEnabled: !accountabilitySettings.soundEnabled,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
              accountabilitySettings.soundEnabled
                ? 'border-dg-emerald bg-dg-emerald'
                : 'border-dg-border bg-dg-elevated'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 translate-y-0.5 rounded-full bg-dg-text transition-transform ${
                accountabilitySettings.soundEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Volume & Ringtone Previews */}
        <div className="space-y-3 border-t border-dg-border/70 pt-4">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="alarm-volume"
                className="flex items-center gap-1.5 text-sm font-medium text-dg-text"
              >
                <Volume2 className="h-4 w-4 text-dg-muted" />
                Alarm Volume
              </label>
              <span className="font-mono text-xs text-dg-muted">
                {Math.round(accountabilitySettings.volume * 100)}%
              </span>
            </div>
            <input
              id="alarm-volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={accountabilitySettings.volume}
              onChange={(e) =>
                updateAccountabilitySettings({ volume: Number(e.target.value) })
              }
              className="mt-2 w-full accent-dg-emerald cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              { level: 1, label: 'Preview First Miss Sound' },
              { level: 2, label: 'Preview Second Miss Sound' },
              { level: 3, label: 'Preview Third Miss Alarm' },
            ].map((item) => {
              const active = previewLevel === item.level;
              return (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => handleTogglePreview(item.level)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-dg-emerald bg-dg-emerald/15 text-dg-emerald'
                      : 'border-dg-border bg-dg-elevated text-dg-text hover:bg-dg-hover hover:border-dg-emerald'
                  }`}
                >
                  {active ? (
                    <>
                      <Square className="h-3.5 w-3.5 text-dg-emerald" />
                      Stop Preview
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-dg-emerald" />
                      {item.label}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Snooze Duration */}
        <div className="flex items-center justify-between border-t border-dg-border/70 pt-4">
          <div>
            <p className="text-sm font-medium text-dg-text">Snooze Duration</p>
            <p className="text-xs text-dg-muted">
              Persists across browser reloads when snoozed
            </p>
          </div>
          <select
            aria-label="Snooze duration"
            value={accountabilitySettings.snoozeMinutes}
            onChange={(e) =>
              updateAccountabilitySettings({ snoozeMinutes: Number(e.target.value) })
            }
            className="rounded-lg border border-dg-border bg-dg-elevated px-3 py-1.5 text-xs text-dg-text outline-none focus:border-dg-emerald"
          >
            <option value={5}>5 minutes</option>
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
          </select>
        </div>

        {/* Browser Notification Permission */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dg-border/70 pt-4">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-medium text-dg-text">
              <Bell className="h-4 w-4 text-dg-muted" />
              Desktop Notifications
            </p>
            <p className="text-xs text-dg-muted">
              Status:{' '}
              <span className="font-mono text-dg-text">{notifPermission}</span>
            </p>
          </div>

          {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={handleRequestNotification}
              className="rounded-lg bg-dg-emerald px-3.5 py-1.5 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
            >
              Request Permission
            </button>
          )}
        </div>

        {/* Escalation threshold reference */}
        <div className="rounded-lg border border-dg-border bg-dg-elevated p-3 text-xs text-dg-muted space-y-1">
          <p className="font-semibold text-dg-text">Escalation Thresholds (7-day window)</p>
          <p>• 1st missed task: Gentle in-app reminder &amp; subtle notification</p>
          <p>• 2nd missed task: Stronger warning &amp; short chime</p>
          <p>• 3rd+ missed task: Smart Accountability Alarm &amp; repeating ringtone</p>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="rounded-xl border border-dg-border bg-dg-card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-dg-text">
            Data Backup &amp; Restore
          </h3>
          <p className="text-xs text-dg-muted">
            Export tasks, completion history, focus sessions, daily plans, and templates to JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-dg-border/70 pt-4">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-lg bg-dg-emerald px-4 py-2 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON Backup
          </button>

          <label className="inline-flex items-center gap-2 rounded-lg border border-dg-border bg-dg-elevated px-4 py-2 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer">
            <Upload className="h-3.5 w-3.5 text-dg-emerald" />
            <span>Import Backup (.json)</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>

        {backupError && (
          <p className="text-xs text-dg-text" role="alert">
            {backupError}
          </p>
        )}

        {backupMessage && (
          <p className="flex items-center gap-1.5 text-xs text-dg-emerald">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {backupMessage}
          </p>
        )}

        {backupPreview && (
          <div className="space-y-3 rounded-lg border border-dg-emerald/50 bg-dg-elevated p-4">
            <p className="text-xs font-semibold text-dg-text">
              Backup Preview — Confirm Restore
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-dg-muted sm:grid-cols-3">
              <span>Tasks: <strong className="text-dg-text">{backupPreview.summary.tasksCount}</strong></span>
              <span>Completions: <strong className="text-dg-text">{backupPreview.summary.completionEventsCount}</strong></span>
              <span>Focus Sessions: <strong className="text-dg-text">{backupPreview.summary.focusSessionsCount}</strong></span>
              <span>Templates: <strong className="text-dg-text">{backupPreview.summary.templatesCount}</strong></span>
              <span>Missed Events: <strong className="text-dg-text">{backupPreview.summary.missedEventsCount}</strong></span>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="rounded-md bg-dg-emerald px-3 py-1.5 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
              >
                Confirm Restore
              </button>
              <button
                type="button"
                onClick={() => setBackupPreview(null)}
                className="rounded-md border border-dg-border bg-dg-card px-3 py-1.5 text-xs text-dg-muted hover:text-dg-text cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Productivity preferences */}
      <section className="rounded-xl border border-dg-border bg-dg-card p-5 space-y-4">
        <h3 className="text-sm font-semibold text-dg-text">
          Productivity Targets
        </h3>

        <div className="flex items-center justify-between border-t border-dg-border/70 pt-4">
          <div>
            <p className="text-sm font-medium text-dg-text">Daily Task Goal</p>
            <p className="text-xs text-dg-muted">
              Minimum tasks required to maintain your green streak
            </p>
          </div>
          <span className="rounded-lg border border-dg-emerald/40 bg-dg-emerald/10 px-3 py-1 font-mono text-xs font-medium text-dg-emerald">
            5 tasks / day
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-dg-border/70 pt-4">
          <div>
            <p className="text-sm font-medium text-dg-text">Interface Theme</p>
            <p className="text-xs text-dg-muted">
              DayGrid Dark Theme
            </p>
          </div>
          <span className="rounded-lg border border-dg-border bg-dg-elevated px-3 py-1 text-xs text-dg-muted">
            Dark (#121212)
          </span>
        </div>
      </section>
    </div>
  );
}
