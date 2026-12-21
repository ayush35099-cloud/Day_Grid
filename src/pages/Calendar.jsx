import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { getIntensityLevel } from '../utils/productivityUtils';
import { parseLocalDateKey, toLocalDateKey } from '../utils/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const LEVEL_DOTS = [
  'bg-[#1D242E]',
  'bg-[#0E4429]',
  'bg-[#006D32]',
  'bg-[#26A641]',
  'bg-[#39D353]',
];

export default function Calendar() {
  const { productivity } = useTasks();
  const { eventsByDate, todayKey } = productivity;

  const todayObj = parseLocalDateKey(todayKey) || new Date();
  const [viewYear, setViewYear] = useState(() => todayObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => todayObj.getMonth());

  const viewDate = new Date(viewYear, viewMonth, 1);
  const monthName = viewDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const leadingEmpty = viewDate.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleResetToday = () => {
    setViewYear(todayObj.getFullYear());
    setViewMonth(todayObj.getMonth());
  };

  const isCurrentMonth =
    viewYear === todayObj.getFullYear() && viewMonth === todayObj.getMonth();

  const cells = [
    ...Array.from({ length: leadingEmpty }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const dateObj = new Date(viewYear, viewMonth, i + 1);
      const dateKey = toLocalDateKey(dateObj);
      const completedTasks = (eventsByDate[dateKey] || []).length;
      const level = getIntensityLevel(completedTasks);
      return {
        dateKey,
        dayOfMonth: i + 1,
        completedTasks,
        level,
      };
    }),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
            Calendar
          </h2>
          <p className="mt-1 text-sm text-[#8B949E]">
            {monthName} live activity view.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#30363D] bg-[#161B22] text-[#F0F6FC] hover:border-[#39D353] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleResetToday}
            disabled={isCurrentMonth}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
              isCurrentMonth
                ? 'border-[#39D353]/50 bg-[#26A641]/15 text-[#39D353]'
                : 'border-[#30363D] bg-[#161B22] text-[#F0F6FC] hover:border-[#39D353] cursor-pointer'
            }`}
          >
            {monthName}
          </button>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#30363D] bg-[#161B22] text-[#F0F6FC] hover:border-[#39D353] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-5">
        <div className="mb-3 grid grid-cols-7 gap-2 text-center text-xs font-medium text-[#8B949E]">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {cells.map((day, idx) => {
            if (!day) {
              return <div key={`empty-${idx}`} className="h-16 sm:h-20" />;
            }

            const isToday = day.dateKey === todayKey;

            return (
              <div
                key={day.dateKey}
                className={`flex h-16 sm:h-20 flex-col justify-between rounded-lg border p-2 transition-colors ${
                  isToday
                    ? 'border-[#39D353] bg-[#0D1117]'
                    : 'border-[#30363D] bg-[#0D1117]/60 hover:border-[#484F58]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-xs ${
                      isToday ? 'font-semibold text-[#39D353]' : 'text-[#F0F6FC]'
                    }`}
                  >
                    {day.dayOfMonth}
                  </span>
                  <span
                    className={`h-2 w-2 rounded-xs ${LEVEL_DOTS[day.level]}`}
                    title={`Level ${day.level}`}
                  />
                </div>

                <span className="truncate text-[11px] text-[#8B949E]">
                  {day.completedTasks > 0
                    ? `${day.completedTasks} done`
                    : 'No tasks'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
