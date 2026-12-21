import { TrendingUp, Award, Target } from 'lucide-react';
import StatCard from '../components/StatCard';
import ContributionGraph from '../components/ContributionGraph';
import { weeklyBreakdown } from '../data/mockData';

export default function Productivity() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
          Productivity
        </h2>
        <p className="mt-1 text-sm text-[#8B949E]">
          Long-term consistency and weekly execution breakdown.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Avg. Productivity Score"
          value="78 / 100"
          meta="+6 pts vs last week"
          accent
          icon={TrendingUp}
        />
        <StatCard
          label="Peak Day"
          value="Tuesday"
          meta="9 tasks completed"
          icon={Award}
        />
        <StatCard
          label="Weekly Goal"
          value="84%"
          meta="42 of 50 tasks hit"
          accent
          icon={Target}
        />
      </div>

      <ContributionGraph />

      {/* Weekly Output Bars */}
      <section className="rounded-xl border border-[#30363D] bg-[#161B22] p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#F0F6FC]">
              This Week&apos;s Output
            </h3>
            <p className="text-xs text-[#8B949E]">
              Daily completed tasks and productivity score
            </p>
          </div>
          <span className="font-mono text-xs text-[#39D353]">42 tasks</span>
        </div>

        <div className="mt-5 space-y-3">
          {weeklyBreakdown.map((item) => (
            <div key={item.day} className="flex items-center gap-4">
              <span className="w-9 text-xs font-medium text-[#8B949E]">
                {item.day}
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#0D1117] border border-[#30363D]/60">
                <div
                  className="h-full rounded-full bg-[#26A641]"
                  style={{ width: `${item.score}%` }}
                />
              </div>
              <span className="w-20 text-right font-mono text-xs text-[#F0F6FC]">
                {item.completed} tasks
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
