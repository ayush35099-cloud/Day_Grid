import { ListTodo, CheckCircle2, Clock, Flame } from 'lucide-react';
import StatCard from '../components/StatCard';
import ContributionGraph from '../components/ContributionGraph';
import TaskPreview from '../components/TaskPreview';
import { dashboardStats } from '../data/mockData';

const STAT_ICONS = {
  total: ListTodo,
  completed: CheckCircle2,
  pending: Clock,
  streak: Flame,
};

export default function Dashboard({ searchQuery }) {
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
        {dashboardStats.map((stat) => (
          <StatCard
            key={stat.id}
            label={stat.label}
            value={stat.value}
            meta={stat.meta}
            accent={stat.accent}
            icon={STAT_ICONS[stat.id]}
          />
        ))}
      </div>

      {/* GitHub-inspired contribution graph */}
      <ContributionGraph />

      {/* Today's tasks preview */}
      <TaskPreview searchQuery={searchQuery} />
    </div>
  );
}
