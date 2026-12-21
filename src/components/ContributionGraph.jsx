import { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import DayDetailModal from './DayDetailModal';

const LEVEL_COLORS = [
  'bg-[#1D242E] border-[#30363D]/60', // Level 0: 0 tasks (no green)
  'bg-[#0E4429] border-[#0E4429]',    // Level 1: 1 task
  'bg-[#006D32] border-[#006D32]',    // Level 2: 2-3 tasks
  'bg-[#26A641] border-[#26A641]',    // Level 3: 4-5 tasks
  'bg-[#39D353] border-[#39D353]',    // Level 4: 6+ tasks
];

const WEEKDAY_LABELS = [
  { row: 1, label: 'Mon' },
  { row: 3, label: 'Wed' },
  { row: 5, label: 'Fri' },
];

export default function ContributionGraph() {
  const { productivity } = useTasks();
  const [tooltip, setTooltip] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);

  const { weeks, monthLabels, totalCompleted, activeDays } = productivity.grid;

  const handleCellEnter = (event, day) => {
    if (day.isPadding) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltip({
      day,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  };

  const handleCellLeave = () => {
    setTooltip(null);
  };

  return (
    <section
      aria-label="Productivity activity calendar"
      className="rounded-xl border border-[#30363D] bg-[#161B22] p-5"
    >
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[#F0F6FC]">
            Productivity Activity
          </h2>
          <p className="text-xs text-[#8B949E]">
            {totalCompleted.toLocaleString()} {totalCompleted === 1 ? 'task' : 'tasks'} completed across{' '}
            {activeDays} active {activeDays === 1 ? 'day' : 'days'} in the last 365 days
          </p>
        </div>

        <span className="text-xs font-mono text-[#8B949E]">
          365-day grid
        </span>
      </div>

      {/* Scrollable Graph Container */}
      <div className="mt-5 overflow-x-auto pb-2">
        <div className="inline-block min-w-max">
          {/* Month Labels Row */}
          <div className="relative mb-2 ml-8 h-4">
            {monthLabels.map((m) => (
              <span
                key={`${m.label}-${m.weekIndex}`}
                className="absolute top-0 text-[11px] text-[#8B949E]"
                style={{ left: `${m.weekIndex * 15}px` }}
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex items-start">
            {/* Weekday Labels Column */}
            <div className="relative mr-2 h-[102px] w-6 shrink-0 select-none">
              {WEEKDAY_LABELS.map((item) => (
                <span
                  key={item.label}
                  className="absolute left-0 text-[11px] leading-[12px] text-[#8B949E]"
                  style={{ top: `${item.row * 15}px` }}
                >
                  {item.label}
                </span>
              ))}
            </div>

            {/* 53-Week Grid */}
            <div className="flex gap-[3px]" role="grid" aria-label="365 day productivity grid">
              {weeks.map((week, weekIdx) => (
                <div key={weekIdx} className="flex flex-col gap-[3px]" role="row">
                  {week.map((day) => {
                    if (day.isPadding) {
                      return (
                        <div
                          key={day.date}
                          className="h-[12px] w-[12px]"
                          aria-hidden="true"
                        />
                      );
                    }

                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        onMouseEnter={(e) => handleCellEnter(e, day)}
                        onMouseLeave={handleCellLeave}
                        onFocus={(e) => handleCellEnter(e, day)}
                        onBlur={handleCellLeave}
                        aria-label={`${day.formattedDate}: ${day.completedTasks} tasks completed, ${day.intensityLabel}, score ${day.score}`}
                        className={`h-[12px] w-[12px] cursor-pointer rounded-[2px] border transition-transform duration-75 hover:scale-125 hover:ring-1 hover:ring-[#F0F6FC]/60 focus:outline-none focus:ring-1 focus:ring-[#39D353] ${
                          LEVEL_COLORS[day.level]
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#30363D]/60 pt-3">
        <span className="text-xs text-[#8B949E]">
          Click any square to inspect completed tasks for that day
        </span>

        <div className="flex items-center gap-1.5 text-xs text-[#8B949E]">
          <span>Less</span>
          {LEVEL_COLORS.map((colorClass, idx) => (
            <span
              key={idx}
              className={`inline-block h-[11px] w-[11px] rounded-[2px] border ${colorClass}`}
              title={`Level ${idx}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Floating Tooltip */}
      {tooltip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-xs shadow-xl"
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y - 8}px`,
          }}
        >
          <p className="font-medium text-[#F0F6FC]">
            {tooltip.day.formattedDate}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[#8B949E]">
            <span>
              <strong className="font-mono text-[#F0F6FC]">
                {tooltip.day.completedTasks}
              </strong>{' '}
              {tooltip.day.completedTasks === 1 ? 'task' : 'tasks'}
            </span>
            <span className="text-[#30363D]">•</span>
            <span>{tooltip.day.intensityLabel}</span>
            <span className="text-[#30363D]">•</span>
            <span>
              Score:{' '}
              <strong className="font-mono text-[#39D353]">
                {tooltip.day.score}
              </strong>
              /100
            </span>
          </div>
        </div>
      )}

      {/* Interactive Day Detail Modal */}
      <DayDetailModal
        day={selectedDay}
        onClose={() => setSelectedDay(null)}
      />
    </section>
  );
}
