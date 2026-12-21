import { ListTodo, CheckCircle2, Clock, Flame } from 'lucide-react';
import StatCard from '../components/StatCard';
import ContributionGraph from '../components/ContributionGraph';
import TaskPreview from '../components/TaskPreview';
import { useTasks } from '../context/TaskContext';

export default function Dashboard({ searchQuery }) {
  const { stats, productivity } = useTasks();
  const { streaks, weekly, todayKey, eventsByDate } = productivity;
  const completedTodayCount = (eventsByDate[todayKey] || []).length;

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
      value: String(productivity.totalEventsCompleted),
      meta: `${completedTodayCount} today · ${weekly.completedThisWeek} this week`,
      accent: true,
      icon: CheckCircle2,
    },
    {
      id: 'pending',
      label: 'Pending Tasks',
      value: String(stats.pending),
      meta: stats.pending === 0 ? 'All tasks cleared' : 'Sorted by priority',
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

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC] sm:text-2xl">
          Good evening! Let&apos;s make today count.
        </h2>
        <p className="mt-1 text-sm text-[#8B949E]">
          Track your daily execution and keep your activity streak alive.
        </p>
      </div>

      {/* Four compact statistics cards */}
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

      {/* Dynamic 365-day contribution graph */}
      <ContributionGraph />

      {/* Today's tasks preview */}
      <TaskPreview searchQuery={searchQuery} />
    </div>
  );
}
