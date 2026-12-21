export const userProfile = {
  name: 'Alex Rivera',
  role: 'Product Engineer',
  email: 'alex@daygrid.app',
  initials: 'AR',
  timezone: 'UTC+05:30',
};

// Deterministic PRNG so mock activity stays consistent across renders
function createSeededRandom(seed) {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Generates ~365 days of productivity data structured into Sunday-Saturday weeks
 * ending on the reference date (2026-12-21) for an accurate calendar grid.
 */
export function generateContributionData() {
  const rand = createSeededRandom(20261221);
  const endDate = new Date(2026, 11, 21); // Dec 21, 2026
  const startRaw = new Date(endDate);
  startRaw.setDate(endDate.getDate() - 364);

  // Align grid start to Sunday of that week
  const gridStart = new Date(startRaw);
  gridStart.setDate(startRaw.getDate() - startRaw.getDay());

  const days = [];
  const cursor = new Date(gridStart);
  let totalCompleted = 0;
  let activeDays = 0;

  while (cursor <= endDate) {
    const isBeforeRange = cursor < startRaw;
    const dayOfWeek = cursor.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Ensure a realistic 14-day active streak leading up to Dec 21, 2026
    const daysFromEnd = Math.round((endDate - cursor) / (1000 * 60 * 60 * 24));
    const inCurrentStreak = daysFromEnd >= 0 && daysFromEnd < 14;

    let completedTasks = 0;
    let level = 0;
    let score = 0;

    if (!isBeforeRange) {
      const r = rand();
      if (inCurrentStreak) {
        if (r < 0.2) {
          level = 1;
          completedTasks = 2;
        } else if (r < 0.5) {
          level = 2;
          completedTasks = 4;
        } else if (r < 0.8) {
          level = 3;
          completedTasks = 6;
        } else {
          level = 4;
          completedTasks = 8 + Math.floor(rand() * 3);
        }
      } else {
        const zeroThreshold = isWeekend ? 0.48 : 0.18;
        if (r < zeroThreshold) {
          level = 0;
          completedTasks = 0;
        } else if (r < zeroThreshold + 0.24) {
          level = 1;
          completedTasks = 1 + Math.floor(rand() * 2);
        } else if (r < zeroThreshold + 0.48) {
          level = 2;
          completedTasks = 3 + Math.floor(rand() * 2);
        } else if (r < zeroThreshold + 0.68) {
          level = 3;
          completedTasks = 5 + Math.floor(rand() * 2);
        } else {
          level = 4;
          completedTasks = 7 + Math.floor(rand() * 4);
        }
      }

      if (completedTasks > 0) {
        activeDays += 1;
        totalCompleted += completedTasks;
        score = Math.min(100, Math.round(completedTasks * 10 + rand() * 14));
      }
    }

    days.push({
      date: formatDateKey(cursor),
      formattedDate: formatReadableDate(cursor),
      monthIndex: cursor.getMonth(),
      monthLabel: MONTH_NAMES[cursor.getMonth()],
      dayOfMonth: cursor.getDate(),
      dayOfWeek,
      completedTasks,
      score,
      level,
      isPadding: isBeforeRange,
    });

    cursor.setDate(cursor.getDate() + 1);
  }

  // Group into 7-day week columns
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  // Build month labels positioned at the week column where a new month starts
  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((week, weekIdx) => {
    const firstValidDay = week.find((d) => !d.isPadding && d.dayOfMonth <= 7);
    if (firstValidDay && firstValidDay.monthIndex !== lastMonth) {
      // Avoid crowding labels on the very first partial column
      if (weekIdx === 0 && week.filter((d) => !d.isPadding).length < 4) {
        lastMonth = firstValidDay.monthIndex;
        return;
      }
      monthLabels.push({
        label: firstValidDay.monthLabel,
        weekIndex: weekIdx,
      });
      lastMonth = firstValidDay.monthIndex;
    }
  });

  return {
    weeks,
    monthLabels,
    totalCompleted,
    activeDays,
  };
}

export const contributionData = generateContributionData();

export const dashboardStats = [
  {
    id: 'total',
    label: 'Total Tasks',
    value: '148',
    meta: '+12 this week',
    accent: false,
  },
  {
    id: 'completed',
    label: 'Completed Tasks',
    value: '124',
    meta: '83.8% completion rate',
    accent: true,
  },
  {
    id: 'pending',
    label: 'Pending Tasks',
    value: '24',
    meta: '6 scheduled today',
    accent: false,
  },
  {
    id: 'streak',
    label: 'Current Streak',
    value: '14 days',
    meta: 'Personal best: 21 days',
    accent: true,
  },
];

export const sampleTasks = [
  {
    id: 't-1',
    title: 'Finalize Q1 product roadmap brief',
    priority: 'High',
    dueDate: 'Today, 10:30 AM',
    completed: true,
    category: 'Planning',
  },
  {
    id: 't-2',
    title: 'Review API rate-limiting PR #412',
    priority: 'High',
    dueDate: 'Today, 2:00 PM',
    completed: true,
    category: 'Engineering',
  },
  {
    id: 't-3',
    title: 'Draft onboarding email sequence',
    priority: 'Medium',
    dueDate: 'Today, 4:30 PM',
    completed: false,
    category: 'Growth',
  },
  {
    id: 't-4',
    title: 'Update design system color tokens',
    priority: 'Medium',
    dueDate: 'Today, 6:00 PM',
    completed: false,
    category: 'Design',
  },
  {
    id: 't-5',
    title: 'Sync weekly metrics with analytics',
    priority: 'Low',
    dueDate: 'Tomorrow, 11:00 AM',
    completed: false,
    category: 'Operations',
  },
  {
    id: 't-6',
    title: 'Audit database index performance',
    priority: 'High',
    dueDate: 'Dec 23, 3:00 PM',
    completed: false,
    category: 'Engineering',
  },
];

export const weeklyBreakdown = [
  { day: 'Mon', completed: 7, score: 88 },
  { day: 'Tue', completed: 9, score: 94 },
  { day: 'Wed', completed: 5, score: 72 },
  { day: 'Thu', completed: 8, score: 91 },
  { day: 'Fri', completed: 6, score: 79 },
  { day: 'Sat', completed: 3, score: 45 },
  { day: 'Sun', completed: 4, score: 58 },
];
