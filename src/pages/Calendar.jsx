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
  const year = todayObj.getFullYear();
  const month = todayObj.getMonth();
  const monthName = todayObj.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const shortMonth = todayObj.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });

  const firstDayOfMonth = new Date(year, month, 1);
  const leadingEmpty = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [
    ...Array.from({ length: leadingEmpty }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const dateObj = new Date(year, month, i + 1);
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
            Calendar
          </h2>
          <p className="mt-1 text-sm text-[#8B949E]">
            {monthName} live activity view.
          </p>
        </div>

        <span className="rounded-lg border border-[#30363D] bg-[#161B22] px-3 py-1.5 font-mono text-xs text-[#F0F6FC]">
          {shortMonth}
        </span>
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
