import { useEffect, useState } from 'react';
import { Bell, Play, Square, Volume2 } from 'lucide-react';
import { userProfile } from '../data/mockData';
import { useTasks } from '../context/TaskContext';
import { previewEscalationSound, stopAlarmAudio } from '../utils/audioAlarm';

export default function Settings() {
  const {
    accountabilitySettings,
    updateAccountabilitySettings,
    recentMissedCount,
  } = useTasks();

  const [previewLevel, setPreviewLevel] = useState(null);
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  useEffect(() => () => stopAlarmAudio(), []);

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

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
          Settings
        </h2>
        <p className="mt-1 text-sm text-[#8B949E]">
          Account preferences, productivity targets, and Smart Accountability Alarm.
        </p>
      </div>

      {/* Profile section */}
      <section className="rounded-xl border border-[#30363D] bg-[#161B22] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#F0F6FC]">Profile</h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#8B949E]">
              Full Name
            </label>
            <input
              type="text"
              readOnly
              value={userProfile.name}
              className="mt-1.5 w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B949E]">
              Email Address
            </label>
            <input
              type="email"
              readOnly
              value={userProfile.email}
              className="mt-1.5 w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B949E]">
              Role
            </label>
            <input
              type="text"
              readOnly
              value={userProfile.role}
              className="mt-1.5 w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B949E]">
              Timezone
            </label>
            <input
              type="text"
              readOnly
              value={userProfile.timezone}
              className="mt-1.5 w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none"
            />
          </div>
        </div>
      </section>

      {/* Smart Accountability Alarm */}
      <section className="rounded-xl border border-[#30363D] bg-[#161B22] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#F0F6FC]">
              Smart Accountability Alarm
            </h3>
            <p className="text-xs text-[#8B949E]">
              Rolling 7-day missed-task escalation ({recentMissedCount} missed in last 7 days)
            </p>
          </div>
          <span className="rounded-md border border-[#30363D] bg-[#0D1117] px-2.5 py-1 font-mono text-[11px] text-[#39D353]">
            Local MP3 Audio
          </span>
        </div>

        {/* Enable alerts */}
        <div className="flex items-center justify-between border-t border-[#30363D]/60 pt-4">
          <div>
            <p className="text-sm font-medium text-[#F0F6FC]">
              Enable Accountability Alerts
            </p>
            <p className="text-xs text-[#8B949E]">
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
                ? 'border-[#39D353] bg-[#26A641]'
                : 'border-[#30363D] bg-[#0D1117]'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 translate-y-0.5 rounded-full bg-[#F0F6FC] transition-transform ${
                accountabilitySettings.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Enable sound */}
        <div className="flex items-center justify-between border-t border-[#30363D]/60 pt-4">
          <div>
            <p className="text-sm font-medium text-[#F0F6FC]">
              Enable Alarm Sound
            </p>
            <p className="text-xs text-[#8B949E]">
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
                ? 'border-[#39D353] bg-[#26A641]'
                : 'border-[#30363D] bg-[#0D1117]'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 translate-y-0.5 rounded-full bg-[#F0F6FC] transition-transform ${
                accountabilitySettings.soundEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Volume & Ringtone Previews */}
        <div className="space-y-3 border-t border-[#30363D]/60 pt-4">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="alarm-volume"
                className="flex items-center gap-1.5 text-sm font-medium text-[#F0F6FC]"
              >
                <Volume2 className="h-4 w-4 text-[#8B949E]" />
                Alarm Volume
              </label>
              <span className="font-mono text-xs text-[#8B949E]">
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
              className="mt-2 w-full accent-[#39D353] cursor-pointer"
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
                      ? 'border-[#F85149]/50 bg-[#F85149]/10 text-[#FF7B72]'
                      : 'border-[#30363D] bg-[#0D1117] text-[#F0F6FC] hover:border-[#39D353]'
                  }`}
                >
                  {active ? (
                    <>
                      <Square className="h-3.5 w-3.5 text-[#FF7B72]" />
                      Stop Preview
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-[#39D353]" />
                      {item.label}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Snooze Duration */}
        <div className="flex items-center justify-between border-t border-[#30363D]/60 pt-4">
          <div>
            <p className="text-sm font-medium text-[#F0F6FC]">Snooze Duration</p>
            <p className="text-xs text-[#8B949E]">
              Persists across browser reloads when snoozed
            </p>
          </div>
          <select
            aria-label="Snooze duration"
            value={accountabilitySettings.snoozeMinutes}
            onChange={(e) =>
              updateAccountabilitySettings({ snoozeMinutes: Number(e.target.value) })
            }
            className="rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-1.5 text-xs text-[#F0F6FC] outline-none focus:border-[#39D353]"
          >
            <option value={5}>5 minutes</option>
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
          </select>
        </div>

        {/* Browser Notification Permission */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#30363D]/60 pt-4">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-medium text-[#F0F6FC]">
              <Bell className="h-4 w-4 text-[#8B949E]" />
              Desktop Notifications
            </p>
            <p className="text-xs text-[#8B949E]">
              Status:{' '}
              <span className="font-mono text-[#F0F6FC]">{notifPermission}</span>
            </p>
          </div>

          {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={handleRequestNotification}
              className="rounded-lg bg-[#26A641] px-3.5 py-1.5 text-xs font-semibold text-[#0D1117] hover:bg-[#39D353] cursor-pointer"
            >
              Request Permission
            </button>
          )}
        </div>

        {/* Escalation threshold reference */}
        <div className="rounded-lg border border-[#30363D] bg-[#0D1117] p-3 text-xs text-[#8B949E] space-y-1">
          <p className="font-semibold text-[#F0F6FC]">Escalation Thresholds (7-day window)</p>
          <p>• 1st missed task: Gentle in-app reminder &amp; subtle notification</p>
          <p>• 2nd missed task: Stronger warning &amp; short chime</p>
          <p>• 3rd+ missed task: Smart Accountability Alarm &amp; repeating ringtone</p>
        </div>
      </section>

      {/* Productivity preferences */}
      <section className="rounded-xl border border-[#30363D] bg-[#161B22] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#F0F6FC]">
          Productivity Targets
        </h3>

        <div className="flex items-center justify-between border-t border-[#30363D]/60 pt-4">
          <div>
            <p className="text-sm font-medium text-[#F0F6FC]">Daily Task Goal</p>
            <p className="text-xs text-[#8B949E]">
              Minimum tasks required to maintain your green streak
            </p>
          </div>
          <span className="rounded-lg border border-[#26A641]/40 bg-[#26A641]/10 px-3 py-1 font-mono text-xs font-medium text-[#39D353]">
            5 tasks / day
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-[#30363D]/60 pt-4">
          <div>
            <p className="text-sm font-medium text-[#F0F6FC]">Interface Theme</p>
            <p className="text-xs text-[#8B949E]">
              DayGrid Dark Mode palette
            </p>
          </div>
          <span className="rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-1 text-xs text-[#8B949E]">
            Dark (#0D1117)
          </span>
        </div>
      </section>
    </div>
  );
}
