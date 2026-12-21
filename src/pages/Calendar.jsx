import { contributionData } from '../data/mockData';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const LEVEL_DOTS = [
  'bg-[#1D242E]',
  'bg-[#0E4429]',
  'bg-[#006D32]',
  'bg-[#26A641]',
  'bg-[#39D353]',
];

export default function Calendar() {
  // Build December 2026 calendar cells from mock contribution data
  const allDays = contributionData.weeks.flat();
  const decDays = allDays.filter(
    (d) => !d.isPadding && d.date.startsWith('2026-12-')
  );

  // Dec 1, 2026 is a Tuesday (dayOfWeek = 2)
  const leadingEmpty = 2;
  const cells = [
    ...Array.from({ length: leadingEmpty }, () => null),
    ...decDays,
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
            Calendar
          </h2>
          <p className="mt-1 text-sm text-[#8B949E]">
            December 2026 monthly activity view.
          </p>
        </div>

        <span className="rounded-lg border border-[#30363D] bg-[#161B22] px-3 py-1.5 font-mono text-xs text-[#F0F6FC]">
          Dec 2026
        </span>
      </div>

      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-5">
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-[#8B949E] mb-3">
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

            const isToday = day.date === '2026-12-21';

            return (
              <div
                key={day.date}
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

                <span className="text-[11px] text-[#8B949E] truncate">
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
