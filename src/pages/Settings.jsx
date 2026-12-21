import { userProfile } from '../data/mockData';

export default function Settings() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
          Settings
        </h2>
        <p className="mt-1 text-sm text-[#8B949E]">
          Account preferences and workspace configuration (Phase 1 preview).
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
