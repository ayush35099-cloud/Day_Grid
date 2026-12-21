import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useFocus } from '../context/FocusContext';
import { useTasks } from '../context/TaskContext';
import { formatFocusDuration } from '../services/focusService';
import {
  computeWeeklyReport,
  getAvailableWeekStarts,
} from '../services/weeklyReportService';

function formatDelta(value, suffix = '') {
  if (value === 0) return `0${suffix} vs last week`;
  const sign = value > 0 ? '+' : '';
  return `${sign}${value}${suffix} vs last week`;
}

export default function WeeklyReports() {
  const { tasks, completionEvents, productivity, dailyPlanMetrics } = useTasks();
  const { sessions } = useFocus();
  const { todayKey, streaks } = productivity;

  const availableWeeks = useMemo(
    () => getAvailableWeekStarts(completionEvents, sessions, tasks, todayKey),
    [completionEvents, sessions, tasks, todayKey]
  );

  const [weekIndex, setWeekIndex] = useState(0);
  const safeIndex = Math.min(weekIndex, Math.max(0, availableWeeks.length - 1));
  const selectedWeekStart = availableWeeks[safeIndex] || availableWeeks[0];

  const report = useMemo(
    () =>
      computeWeeklyReport({
        weekStartKey: selectedWeekStart,
        tasks,
        completionEvents,
        focusSessions: sessions,
        todayKey,
      }),
    [selectedWeekStart, tasks, completionEvents, sessions, todayKey]
  );

  const { current, comparison } = report;
  const maxDailyCompleted = Math.max(
    1,
    ...current.dailySeries.map((d) => d.completedTasks)
  );
  const maxDailyFocus = Math.max(
    1,
    ...current.dailySeries.map((d) => d.focusMinutes)
  );

  return (
    <div className="space-y-6">
      {/* Header + Week Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-dg-text">
            Weekly Productivity Report
          </h2>
          <p className="mt-1 text-sm text-dg-muted">
            {current.rangeLabel}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setWeekIndex((i) => Math.min(availableWeeks.length - 1, i + 1))
            }
            disabled={safeIndex >= availableWeeks.length - 1}
            aria-label="Previous week"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dg-border bg-dg-card text-dg-text hover:bg-dg-hover disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setWeekIndex(0)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs ${
              safeIndex === 0
                ? 'border-dg-emerald/50 bg-dg-emerald/15 text-dg-emerald'
                : 'border-dg-border bg-dg-card text-dg-text hover:bg-dg-hover cursor-pointer'
            }`}
          >
            {safeIndex === 0 ? 'Current Week' : current.weekStartKey}
          </button>

          <button
            type="button"
            onClick={() => setWeekIndex((i) => Math.max(0, i - 1))}
            disabled={safeIndex <= 0}
            aria-label="Next week"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dg-border bg-dg-card text-dg-text hover:bg-dg-hover disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-dg-border bg-dg-card p-4">
          <p className="text-xs text-dg-muted">Tasks Completed</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-dg-emerald">
            {current.tasksCompletedCount}
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            {formatDelta(comparison.completedDelta)}
          </p>
        </div>

        <div className="rounded-xl border border-dg-border bg-dg-card p-4">
          <p className="text-xs text-dg-muted">Completion Rate</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-dg-text">
            {current.completionRate}%
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            {current.tasksCreatedCount} created · {formatDelta(comparison.completionRateDelta, '%')}
          </p>
        </div>

        <div className="rounded-xl border border-dg-border bg-dg-card p-4">
          <p className="text-xs text-dg-muted">Total Focus Time</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-dg-emerald">
            {formatFocusDuration(current.totalFocusMinutes)}
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            {current.completedFocusSessionsCount} sessions · {formatDelta(comparison.focusMinutesDelta, 'm')}
          </p>
        </div>

        <div className="rounded-xl border border-dg-border bg-dg-card p-4">
          <p className="text-xs text-dg-muted">Daily Avg &amp; Streaks</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-dg-text">
            {current.dailyAverageCompleted}/day
          </p>
          <p className="mt-1 text-xs text-dg-muted">
            Streak: {streaks.currentStreak}d · Best: {streaks.longestStreak}d
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Daily Task Completion Bar Chart */}
        <section className="rounded-xl border border-dg-border bg-dg-card p-5">
          <h3 className="text-sm font-semibold text-dg-text">
            Daily Task Completions
          </h3>
          <p className="text-xs text-dg-muted">
            Tasks completed each day this week
          </p>

          <div className="mt-5 grid grid-cols-7 gap-2 items-end h-40 pt-4">
            {current.dailySeries.map((item) => {
              const pct = Math.round((item.completedTasks / maxDailyCompleted) * 100);
              return (
                <div
                  key={item.dateKey}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="font-mono text-[10px] text-dg-muted">
                    {item.isFuture ? '—' : item.completedTasks}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className="w-full max-w-[28px] rounded-t-md bg-dg-emerald transition-all duration-300"
                      style={{
                        height: item.completedTasks > 0 ? `${Math.max(8, pct)}%` : '2px',
                        opacity: item.completedTasks > 0 ? 1 : 0.25,
                      }}
                    />
                  </div>
                  <span className="text-[11px] text-dg-muted">{item.day}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Weekly Focus Time Chart */}
        <section className="rounded-xl border border-dg-border bg-dg-card p-5">
          <h3 className="text-sm font-semibold text-dg-text">
            Weekly Focus Time
          </h3>
          <p className="text-xs text-dg-muted">
            Completed focus minutes (excluding break sessions)
          </p>

          <div className="mt-5 grid grid-cols-7 gap-2 items-end h-40 pt-4">
            {current.dailySeries.map((item) => {
              const pct = Math.round((item.focusMinutes / maxDailyFocus) * 100);
              return (
                <div
                  key={item.dateKey}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="font-mono text-[10px] text-dg-muted">
                    {item.isFuture ? '—' : `${item.focusMinutes}m`}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className="w-full max-w-[28px] rounded-t-md bg-dg-emerald-soft transition-all duration-300"
                      style={{
                        height: item.focusMinutes > 0 ? `${Math.max(8, pct)}%` : '2px',
                        opacity: item.focusMinutes > 0 ? 1 : 0.25,
                      }}
                    />
                  </div>
                  <span className="text-[11px] text-dg-muted">{item.day}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Priority Breakdown, Productivity Trend & Planned vs Completed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Priority-wise completion */}
        <section className="rounded-xl border border-dg-border bg-dg-card p-5">
          <h3 className="text-sm font-semibold text-dg-text">
            Priority-Wise Completions
          </h3>
          <div className="mt-4 space-y-3">
            {current.priorityBreakdown.map((item) => {
              const pct =
                current.tasksCompletedCount > 0
                  ? Math.round((item.completed / current.tasksCompletedCount) * 100)
                  : 0;
              return (
                <div key={item.priority} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-dg-text">
                      {item.code} · {item.priority}
                    </span>
                    <span className="font-mono text-dg-muted">
                      {item.completed} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-dg-elevated">
                    <div
                      className="h-full rounded-full bg-dg-emerald"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Daily Productivity Trend */}
        <section className="rounded-xl border border-dg-border bg-dg-card p-5">
          <h3 className="text-sm font-semibold text-dg-text">
            Productivity Score Trend
          </h3>
          <div className="mt-4 space-y-2.5">
            {current.dailySeries.map((item) => (
              <div key={item.dateKey} className="flex items-center gap-3 text-xs">
                <span className="w-8 text-dg-muted">{item.day}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-dg-elevated">
                  <div
                    className="h-full rounded-full bg-dg-emerald"
                    style={{ width: `${item.score}%` }}
                  />
                </div>
                <span className="w-10 text-right font-mono text-dg-text">
                  {item.isFuture ? '—' : `${item.score}`}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Planned vs Completed */}
        <section className="rounded-xl border border-dg-border bg-dg-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-dg-text">
              Planned vs. Completed (Today)
            </h3>
            <p className="mt-1 text-xs text-dg-muted">
              Tracks today&apos;s Daily Plan execution
            </p>
          </div>

          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-dg-border bg-dg-elevated px-3.5 py-2.5 text-xs">
              <span className="text-dg-muted">Planned Today</span>
              <span className="font-mono font-semibold text-dg-text">
                {dailyPlanMetrics.totalPlanned} tasks
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-dg-border bg-dg-elevated px-3.5 py-2.5 text-xs">
              <span className="text-dg-muted">Completed in Plan</span>
              <span className="font-mono font-semibold text-dg-emerald">
                {dailyPlanMetrics.completedCount} tasks ({dailyPlanMetrics.completionPercent}%)
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-dg-border bg-dg-elevated px-3.5 py-2.5 text-xs">
              <span className="text-dg-muted">Week vs. Previous Week</span>
              <span className="font-mono font-semibold text-dg-text">
                {formatDelta(comparison.completedDelta)}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
