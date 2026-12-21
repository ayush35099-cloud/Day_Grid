import { useMemo, useState } from 'react';
import { ListTodo, CheckCircle2, Clock, Flame } from 'lucide-react';
import StatCard from '../components/StatCard';
import ContributionGraph from '../components/ContributionGraph';
import SmartSuggestions from '../components/SmartSuggestions';
import TaskPreview from '../components/TaskPreview';
import { useTasks } from '../context/TaskContext';
import { getAvailableYears } from '../utils/productivityUtils';

export default function Dashboard({ searchQuery }) {
  const { stats, productivity, recentMissedCount } = useTasks();
  const { streaks, weekly, monthly, todayKey, eventsByDate, totalEventsCompleted } =
    productivity;
  const completedTodayCount = (eventsByDate[todayKey] || []).length;

  const availableYears = useMemo(
    () => getAvailableYears(eventsByDate, todayKey),
    [eventsByDate, todayKey]
  );

  const [selectedYear, setSelectedYear] = useState(() => availableYears[0]);

  const activeYear = availableYears.includes(selectedYear)
    ? selectedYear
    : availableYears[0];

  const cards = [
    {
      id: 'total',
      label: 'Total Tasks',
      value: String(stats.total),
      meta: `${stats.dueTodayPending} due today`,
      accent: false,
      icon: ListTodo,
    },
    {
      id: 'completed',
      label: 'Completed Tasks',
      value: String(totalEventsCompleted),
      meta: `${completedTodayCount} today · ${weekly.completedThisWeek} this week`,
      accent: true,
      icon: CheckCircle2,
    },
    {
      id: 'pending',
      label: 'Pending Tasks',
      value: String(stats.pending),
      meta:
        recentMissedCount > 0
          ? `${recentMissedCount} missed (7d) · Sorted by priority`
          : stats.pending === 0
            ? 'All tasks cleared'
            : 'Sorted by priority',
      accent: false,
      icon: Clock,
    },
    {
      id: 'streak',
      label: 'Current Streak',
      value: `${streaks.currentStreak} ${streaks.currentStreak === 1 ? 'day' : 'days'}`,
      meta: `Longest streak: ${streaks.longestStreak} ${
        streaks.longestStreak === 1 ? 'day' : 'days'
      }`,
      accent: true,
      icon: Flame,
    },
  ];

  const overviewStats = [
    {
      label: 'Total Tasks Completed',
      value: totalEventsCompleted.toLocaleString(),
      sub: 'All time',
      highlight: true,
    },
    {
      label: 'Completed This Month',
      value: monthly.completedThisMonth.toLocaleString(),
      sub: `${monthly.activeDaysThisMonth} active ${
        monthly.activeDaysThisMonth === 1 ? 'day' : 'days'
      }`,
      highlight: false,
    },
    {
      label: 'Current Streak',
      value: `${streaks.currentStreak} ${streaks.currentStreak === 1 ? 'day' : 'days'}`,
      sub: streaks.currentStreak > 0 ? 'Active streak' : 'No active streak',
      highlight: true,
    },
    {
      label: 'Longest Streak',
      value: `${streaks.longestStreak} ${streaks.longestStreak === 1 ? 'day' : 'days'}`,
      sub: 'All-time record',
      highlight: false,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-dg-text sm:text-2xl">
          Good evening! Let&apos;s make today count.
        </h2>
        <p className="mt-1 text-sm text-dg-muted">
          Track your daily execution and keep your activity streak alive.
        </p>
      </div>

      {/* Existing four compact task cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatCard
            key={card.id}
            label={card.label}
            value={card.value}
            meta={card.meta}
            accent={card.accent}
            icon={card.icon}
          />
        ))}
      </div>

      {/* Prominent, horizontally centered Productivity Overview */}
      <section
        aria-label="Productivity overview"
        className="mx-auto w-full max-w-5xl space-y-4"
      >
        <div className="text-center">
          <h3 className="text-base font-semibold tracking-tight text-dg-text">
            Productivity Overview
          </h3>
          <p className="mt-0.5 text-xs text-dg-muted">
            Yearly completion activity and consistency milestones
          </p>
        </div>

        <ContributionGraph
          selectedYear={activeYear}
          availableYears={availableYears}
          onSelectYear={setSelectedYear}
        />

        {/* Four centered statistics below the heatmap */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {overviewStats.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-dg-border bg-dg-card px-4 py-4 text-center"
            >
              <p className="text-xs font-medium text-dg-muted">{item.label}</p>
              <p
                className={`mt-1.5 font-mono text-2xl font-semibold tracking-tight sm:text-3xl ${
                  item.highlight ? 'text-dg-emerald' : 'text-dg-text'
                }`}
              >
                {item.value}
              </p>
              <p className="mt-1 text-[11px] text-dg-muted">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Today's tasks preview */}
      <TaskPreview searchQuery={searchQuery} />

      {/* Smart Task Suggestions */}
      <SmartSuggestions limit={3} />
    </div>
  );
}
