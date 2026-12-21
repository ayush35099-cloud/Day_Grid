import { useMemo, useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { buildYearGrid } from '../utils/productivityUtils';
import DayDetailModal from './DayDetailModal';

const LEVEL_COLORS = [
  'bg-[#22332A] border-[#34463B]/70', // Level 0: 0 tasks
  'bg-[#164B35] border-[#164B35]',    // Level 1: 1 task
  'bg-[#0F6B45] border-[#0F6B45]',    // Level 2: 2-3 tasks
  'bg-[#10B981] border-[#10B981]',    // Level 3: 4-5 tasks
  'bg-[#6EE7B7] border-[#6EE7B7]',    // Level 4: 6+ tasks
];

const WEEKDAY_LABELS = [
  { row: 1, label: 'Mon' },
  { row: 3, label: 'Wed' },
  { row: 5, label: 'Fri' },
];

export default function ContributionGraph({
  selectedYear = null,
  availableYears = [],
  onSelectYear = null,
}) {
  const { productivity } = useTasks();
  const [tooltip, setTooltip] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);

  const isYearMode = selectedYear !== null;

  const activeGrid = useMemo(() => {
    if (isYearMode) {
      return buildYearGrid(
        productivity.eventsByDate,
        selectedYear,
        productivity.todayKey
      );
    }
    return productivity.grid;
  }, [isYearMode, selectedYear, productivity]);

  const { weeks, monthLabels, totalCompleted, activeDays } = activeGrid;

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
      className="rounded-xl border border-dg-border bg-dg-card p-5"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-dg-text">
            {isYearMode
              ? `${totalCompleted.toLocaleString()} ${
                  totalCompleted === 1 ? 'task' : 'tasks'
                } completed in ${selectedYear}`
              : 'Productivity Activity'}
          </h2>
          <p className="text-xs text-dg-muted">
            {isYearMode
              ? `${activeDays} active ${activeDays === 1 ? 'day' : 'days'} in ${selectedYear}`
              : `${totalCompleted.toLocaleString()} ${
                  totalCompleted === 1 ? 'task' : 'tasks'
                } completed across ${activeDays} active ${
                  activeDays === 1 ? 'day' : 'days'
                } in the last 365 days`}
          </p>
        </div>

        {/* Year selector (when in year mode) or 365-day label */}
        {isYearMode && availableYears.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select year">
            {availableYears.map((yr) => {
              const active = yr === selectedYear;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onSelectYear?.(yr)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-dg-emerald text-dg-bg'
                      : 'border border-dg-border bg-dg-elevated text-dg-muted hover:bg-dg-hover hover:text-dg-text'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="text-xs font-mono text-dg-muted">
            365-day grid
          </span>
        )}
      </div>

      {/* Scrollable Graph Container */}
      <div className="mt-5 overflow-x-auto pb-2">
        <div className="mx-auto w-max min-w-max">
          {/* Month Labels Row */}
          <div className="relative mb-2 ml-8 h-4">
            {monthLabels.map((m) => (
              <span
                key={`${m.label}-${m.weekIndex}`}
                className="absolute top-0 text-[11px] text-dg-muted"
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
                  className="absolute left-0 text-[11px] leading-[12px] text-dg-muted"
                  style={{ top: `${item.row * 15}px` }}
                >
                  {item.label}
                </span>
              ))}
            </div>

            {/* Week Grid */}
            <div className="flex gap-[3px]" role="grid" aria-label="Productivity contribution grid">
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
                        className={`h-[12px] w-[12px] cursor-pointer rounded-[2px] border transition-transform duration-75 hover:scale-125 hover:ring-1 hover:ring-dg-text/60 focus:outline-none focus:ring-1 focus:ring-dg-emerald ${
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
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-dg-border/70 pt-3">
        <span className="text-xs text-dg-muted">
          Click any square to inspect completed tasks for that day
        </span>

        <div className="flex items-center gap-1.5 text-xs text-dg-muted">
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
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-xs shadow-xl"
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y - 8}px`,
          }}
        >
          <p className="font-medium text-dg-text">
            {tooltip.day.formattedDate}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-dg-muted">
            <span>
              <strong className="font-mono text-dg-text">
                {tooltip.day.completedTasks}
              </strong>{' '}
              {tooltip.day.completedTasks === 1 ? 'task' : 'tasks'}
            </span>
            <span className="text-dg-border">•</span>
            <span>{tooltip.day.intensityLabel}</span>
            <span className="text-dg-border">•</span>
            <span>
              Score:{' '}
              <strong className="font-mono text-dg-emerald">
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
