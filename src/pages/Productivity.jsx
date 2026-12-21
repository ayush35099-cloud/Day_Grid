import { Award, CalendarDays, CheckCircle2, Flame, TrendingUp } from 'lucide-react';
import StatCard from '../components/StatCard';
import ContributionGraph from '../components/ContributionGraph';
import { useTasks } from '../context/TaskContext';

export default function Productivity() {
  const { productivity } = useTasks();
  const { grid, streaks, weekly, monthly, totalEventsCompleted } = productivity;

  const monthComparisonText = (() => {
    if (monthly.completedPreviousMonth === 0) {
      return monthly.completedThisMonth > 0
        ? `${monthly.completedThisMonth} more than last month`
        : 'No activity recorded last month';
    }
    const sign = monthly.delta >= 0 ? '+' : '';
    return `${sign}${monthly.delta} (${sign}${monthly.comparisonPercent}%) vs last month`;
  })();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
          Productivity
        </h2>
        <p className="mt-1 text-sm text-[#8B949E]">
          Dynamic streaks, 365-day completion history, and weekly/monthly summaries.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Current Streak"
          value={`${streaks.currentStreak} ${streaks.currentStreak === 1 ? 'day' : 'days'}`}
          meta={streaks.currentStreak > 0 ? 'Active streak' : 'Complete a task to start'}
          accent
          icon={Flame}
        />
        <StatCard
          label="Longest Streak"
          value={`${streaks.longestStreak} ${streaks.longestStreak === 1 ? 'day' : 'days'}`}
          meta="All-time personal best"
          icon={Award}
        />
        <StatCard
          label="Total Completed"
          value={String(totalEventsCompleted)}
          meta={`Across ${grid.activeDays} active ${grid.activeDays === 1 ? 'day' : 'days'}`}
          accent
          icon={CheckCircle2}
        />
        <StatCard
          label="Avg. Daily Completions"
          value={String(grid.averagePerActiveDay)}
          meta={
            grid.mostProductiveDay
              ? `Best: ${grid.mostProductiveDay.completedTasks} on ${grid.mostProductiveDay.formattedDate}`
              : 'Per active day'
          }
          icon={TrendingUp}
        />
      </div>

      {/* Dynamic Contribution Graph */}
      <ContributionGraph />

      {/* Weekly & Monthly Summaries */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Weekly Summary */}
        <section className="rounded-xl border border-[#30363D] bg-[#161B22] p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#F0F6FC]">
                Weekly Summary
              </h3>
              <p className="text-xs text-[#8B949E]">
                {weekly.completedThisWeek} completed · {weekly.activeDaysThisWeek} active{' '}
                {weekly.activeDaysThisWeek === 1 ? 'day' : 'days'} · {weekly.averageDaily}/day avg
              </p>
            </div>
            <span className="font-mono text-xs text-[#39D353]">
              {weekly.mostProductiveDay
                ? `Peak: ${weekly.mostProductiveDay.day} (${weekly.mostProductiveDay.completed})`
                : 'No activity'}
            </span>
          </div>

          <div className="mt-5 space-y-3">
            {weekly.dailyBreakdown.map((item) => (
              <div key={item.date} className="flex items-center gap-4">
                <span className="w-9 text-xs font-medium text-[#8B949E]">
                  {item.day}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-[#30363D]/60 bg-[#0D1117]">
                  <div
                    className="h-full rounded-full bg-[#26A641] transition-all duration-300"
                    style={{ width: `${item.score}%` }}
                  />
                </div>
                <span className="w-20 text-right font-mono text-xs text-[#F0F6FC]">
                  {item.isFuture ? '—' : `${item.completed} ${item.completed === 1 ? 'task' : 'tasks'}`}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Monthly Summary */}
        <section className="rounded-xl border border-[#30363D] bg-[#161B22] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#F0F6FC]">
                Monthly Summary
              </h3>
              <p className="text-xs text-[#8B949E]">
                Current calendar month performance
              </p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#30363D] bg-[#0D1117] text-[#39D353]">
              <CalendarDays className="h-4 w-4" />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-[#30363D] bg-[#0D1117] p-3.5">
              <p className="text-xs text-[#8B949E]">Completed This Month</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#F0F6FC]">
                {monthly.completedThisMonth}
              </p>
            </div>

            <div className="rounded-lg border border-[#30363D] bg-[#0D1117] p-3.5">
              <p className="text-xs text-[#8B949E]">Active Days</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#F0F6FC]">
                {monthly.activeDaysThisMonth}
              </p>
            </div>

            <div className="rounded-lg border border-[#30363D] bg-[#0D1117] p-3.5">
              <p className="text-xs text-[#8B949E]">Best Productivity Day</p>
              <p className="mt-1 text-sm font-semibold text-[#39D353] truncate">
                {monthly.bestDay
                  ? `${monthly.bestDay.completed} tasks`
                  : 'None yet'}
              </p>
              <p className="text-[11px] text-[#8B949E] truncate">
                {monthly.bestDay ? monthly.bestDay.formattedDate : '—'}
              </p>
            </div>

            <div className="rounded-lg border border-[#30363D] bg-[#0D1117] p-3.5">
              <p className="text-xs text-[#8B949E]">Previous Month</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#F0F6FC]">
                {monthly.completedPreviousMonth} tasks
              </p>
              <p
                className={`text-[11px] truncate ${
                  monthly.delta >= 0 ? 'text-[#39D353]' : 'text-[#8B949E]'
                }`}
              >
                {monthComparisonText}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
