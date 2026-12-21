import { useMemo, useState } from 'react';
import ContributionGraph from '../components/ContributionGraph';
import { useTasks } from '../context/TaskContext';
import { getAvailableYears } from '../utils/productivityUtils';

export default function Productivity() {
  const { productivity } = useTasks();
  const { eventsByDate, todayKey, streaks, monthly, totalEventsCompleted } = productivity;

  const availableYears = useMemo(
    () => getAvailableYears(eventsByDate, todayKey),
    [eventsByDate, todayKey]
  );

  const [selectedYear, setSelectedYear] = useState(() => availableYears[0]);

  const activeYear = availableYears.includes(selectedYear)
    ? selectedYear
    : availableYears[0];

  const stats = [
    {
      label: 'Total Tasks Completed',
      value: totalEventsCompleted.toLocaleString(),
      sub: 'All-time recorded completions',
      highlight: true,
    },
    {
      label: 'Tasks Completed This Month',
      value: monthly.completedThisMonth.toLocaleString(),
      sub: `${monthly.activeDaysThisMonth} active ${
        monthly.activeDaysThisMonth === 1 ? 'day' : 'days'
      } this month`,
      highlight: false,
    },
    {
      label: 'Current Streak',
      value: `${streaks.currentStreak} ${streaks.currentStreak === 1 ? 'day' : 'days'}`,
      sub: streaks.currentStreak > 0 ? 'Consecutive active days' : 'Complete a task today',
      highlight: true,
    },
    {
      label: 'Longest Streak',
      value: `${streaks.longestStreak} ${streaks.longestStreak === 1 ? 'day' : 'days'}`,
      sub: 'Highest recorded streak',
      highlight: false,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Centered Header */}
      <div className="text-center sm:text-left">
        <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
          Productivity Overview
        </h2>
        <p className="mt-1 text-sm text-[#8B949E]">
          Daily completion activity across the calendar year and your consistency milestones.
        </p>
      </div>

      {/* 1. Central Activity Heatmap with Year Selector */}
      <ContributionGraph
        selectedYear={activeYear}
        availableYears={availableYears}
        onSelectYear={setSelectedYear}
      />

      {/* 2. Four Statistics Underneath the Heatmap */}
      <section
        aria-label="Productivity statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#30363D] bg-[#161B22] px-5 py-4"
          >
            <p className="text-xs font-medium text-[#8B949E]">{item.label}</p>
            <p
              className={`mt-2 font-mono text-3xl font-semibold tracking-tight ${
                item.highlight ? 'text-[#39D353]' : 'text-[#F0F6FC]'
              }`}
            >
              {item.value}
            </p>
            <p className="mt-1 text-xs text-[#8B949E]">{item.sub}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
