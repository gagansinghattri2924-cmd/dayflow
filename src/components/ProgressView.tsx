import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TaskWithSubtasks } from '../types/database';
import { getTodayIsoDate, shiftIsoDate } from '../lib/date';

interface ProgressViewProps {
  tasks: TaskWithSubtasks[];
}

interface DayStats {
  date: string;
  total: number;
  completed: number;
  pct: number;
}

type CalendarRangeMode = '16w' | 'month';

function formatHumanDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getIntensityClass(stats: DayStats): string {
  if (stats.total === 0 || stats.completed === 0) {
    return 'bg-stone-200/80 dark:bg-slate-800/80';
  }
  if (stats.pct === 100) {
    return 'bg-emerald-500 dark:bg-emerald-500';
  }
  if (stats.pct >= 50) {
    return 'bg-emerald-400 dark:bg-emerald-700';
  }
  return 'bg-emerald-200 dark:bg-emerald-950/90';
}

export function ProgressView({ tasks }: ProgressViewProps) {
  const todayIso = getTodayIsoDate();
  const [rangeMode, setRangeMode] = useState<CalendarRangeMode>('16w');
  const [activeDay, setActiveDay] = useState<string>(todayIso);
  const [monthCursor, setMonthCursor] = useState<{ year: number; month: number }>(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return { year: y, month: m - 1 };
  });

  // Group scheduled non-someday tasks by scheduled_date
  const statsByDate = useMemo(() => {
    const map = new Map<string, { total: number; completed: number }>();

    for (const task of tasks) {
      if (task.bucket === 'someday' || !task.scheduled_date) continue;
      const entry = map.get(task.scheduled_date) ?? { total: 0, completed: 0 };
      entry.total += 1;
      if (task.completed) entry.completed += 1;
      map.set(task.scheduled_date, entry);
    }

    const result = new Map<string, DayStats>();
    for (const [date, counts] of map.entries()) {
      result.set(date, {
        date,
        total: counts.total,
        completed: counts.completed,
        pct: counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0,
      });
    }
    return result;
  }, [tasks]);

  // Compute Current Streak, Best Streak, and Total Perfect Days
  const { currentStreak, bestStreak, totalPerfectDays } = useMemo(() => {
    const perfectDates = Array.from(statsByDate.values())
      .filter((d) => d.total > 0 && d.completed === d.total)
      .map((d) => d.date)
      .sort();

    const perfectSet = new Set(perfectDates);

    // Current streak: consecutive 100% days ending today (or yesterday if today isn't done yet)
    let cur = 0;
    let cursor = perfectSet.has(todayIso) ? todayIso : shiftIsoDate(todayIso, -1);
    while (perfectSet.has(cursor)) {
      cur += 1;
      cursor = shiftIsoDate(cursor, -1);
    }

    // Best streak across all recorded perfect days
    let best = 0;
    let run = 0;
    let prevDate: string | null = null;
    for (const date of perfectDates) {
      if (prevDate && shiftIsoDate(prevDate, 1) === date) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > best) best = run;
      prevDate = date;
    }

    return {
      currentStreak: cur,
      bestStreak: best,
      totalPerfectDays: perfectDates.length,
    };
  }, [statsByDate, todayIso]);

  // Build 16-week contribution grid (16 columns × 7 rows Sun..Sat)
  const sixteenWeekColumns = useMemo(() => {
    const [y, m, d] = todayIso.split('-').map(Number);
    const todayDate = new Date(y, m - 1, d);
    const todayDow = todayDate.getDay(); // 0=Sun..6=Sat
    const endSaturday = shiftIsoDate(todayIso, 6 - todayDow);
    const startSunday = shiftIsoDate(endSaturday, -(16 * 7 - 1));

    const columns: {
      monthLabel: string | null;
      days: DayStats[];
    }[] = [];

    let lastMonth = -1;
    for (let week = 0; week < 16; week += 1) {
      const days: DayStats[] = [];
      let monthLabel: string | null = null;

      for (let dow = 0; dow < 7; dow += 1) {
        const iso = shiftIsoDate(startSunday, week * 7 + dow);
        const [iy, im, id] = iso.split('-').map(Number);
        const dateObj = new Date(iy, im - 1, id);
        if (dow === 0 && im - 1 !== lastMonth) {
          monthLabel = dateObj.toLocaleDateString(undefined, { month: 'short' });
          lastMonth = im - 1;
        }
        const existing = statsByDate.get(iso);
        days.push(existing ?? { date: iso, total: 0, completed: 0, pct: 0 });
      }
      columns.push({ monthLabel, days });
    }
    return columns;
  }, [statsByDate, todayIso]);

  // Build Month calendar grid
  const monthGrid = useMemo(() => {
    const firstOfMonth = new Date(monthCursor.year, monthCursor.month, 1);
    const startOffset = firstOfMonth.getDay(); // 0=Sun
    const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
    const label = firstOfMonth.toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });

    const cells: (DayStats | null)[] = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push(null);
    }
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
      const iso = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(2, '0')}-${String(
        dayNum,
      ).padStart(2, '0')}`;
      cells.push(statsByDate.get(iso) ?? { date: iso, total: 0, completed: 0, pct: 0 });
    }

    return { label, cells };
  }, [monthCursor, statsByDate]);

  const activeStats = statsByDate.get(activeDay) ?? {
    date: activeDay,
    total: 0,
    completed: 0,
    pct: 0,
  };

  const stepMonth = (delta: number) => {
    setMonthCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Progress
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily task completion consistency
          </p>
        </div>

        {/* 16-Week / Month Toggle */}
        <div
          role="tablist"
          aria-label="Calendar range"
          className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            role="tab"
            aria-selected={rangeMode === '16w'}
            onClick={() => setRangeMode('16w')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              rangeMode === '16w'
                ? 'bg-stone-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            16 Weeks
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={rangeMode === 'month'}
            onClick={() => setRangeMode('month')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              rangeMode === 'month'
                ? 'bg-stone-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            Month
          </button>
        </div>
      </div>

      {/* 3 Minimal Summary Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-stone-200/80 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Current Streak</p>
          <p className="mt-1 text-xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {currentStreak}d
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Best Streak</p>
          <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {bestStreak}d
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Perfect Days</p>
          <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {totalPerfectDays}
          </p>
        </div>
      </div>

      {/* Heatmap Card */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/60 space-y-4">
        {rangeMode === '16w' ? (
          <div className="overflow-x-auto pb-1">
            <div className="inline-flex min-w-full flex-col gap-1.5">
              {/* Month labels row */}
              <div className="flex items-center gap-1.5 pl-7">
                {sixteenWeekColumns.map((col, idx) => (
                  <div
                    key={idx}
                    className="w-4 sm:w-5 shrink-0 text-[10px] text-slate-400 dark:text-slate-500"
                  >
                    {col.monthLabel ?? ''}
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-1.5">
                {/* Day-of-week labels */}
                <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] text-slate-400 dark:text-slate-500">
                  <span className="h-4 sm:h-5 leading-4 sm:leading-5" />
                  <span className="h-4 sm:h-5 leading-4 sm:leading-5">Mon</span>
                  <span className="h-4 sm:h-5 leading-4 sm:leading-5" />
                  <span className="h-4 sm:h-5 leading-4 sm:leading-5">Wed</span>
                  <span className="h-4 sm:h-5 leading-4 sm:leading-5" />
                  <span className="h-4 sm:h-5 leading-4 sm:leading-5">Fri</span>
                  <span className="h-4 sm:h-5 leading-4 sm:leading-5" />
                </div>

                {/* 16 Weeks × 7 Days */}
                <div className="flex gap-1.5">
                  {sixteenWeekColumns.map((col, weekIdx) => (
                    <div key={weekIdx} className="grid grid-rows-7 gap-1.5">
                      {col.days.map((day) => {
                        const isFuture = day.date > todayIso;
                        const isSelected = activeDay === day.date;

                        return (
                          <button
                            key={day.date}
                            type="button"
                            onMouseEnter={() => setActiveDay(day.date)}
                            onClick={() => setActiveDay(day.date)}
                            title={`${formatHumanDate(day.date)}: ${day.completed}/${day.total} (${day.pct}%)`}
                            className={`h-4 w-4 sm:h-5 sm:w-5 rounded-[4px] transition-transform ${
                              isFuture
                                ? 'bg-stone-100 dark:bg-slate-900/40 opacity-40'
                                : getIntensityClass(day)
                            } ${
                              isSelected
                                ? 'ring-2 ring-indigo-500 ring-offset-1 ring-offset-white dark:ring-offset-slate-900 scale-105'
                                : 'hover:scale-110'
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
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {monthGrid.label}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  aria-label="Previous month"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  aria-label="Next month"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-medium text-slate-400 dark:text-slate-500">
              <span>Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {monthGrid.cells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className="h-9" />;
                }
                const dayNum = Number(cell.date.split('-')[2]);
                const isFuture = cell.date > todayIso;
                const isSelected = activeDay === cell.date;
                const hasBrightGreen = !isFuture && cell.total > 0 && cell.pct >= 50;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    onMouseEnter={() => setActiveDay(cell.date)}
                    onClick={() => setActiveDay(cell.date)}
                    className={`flex h-9 items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-all ${
                      isFuture
                        ? 'bg-stone-100/70 text-slate-400 dark:bg-slate-900/40 dark:text-slate-600'
                        : `${getIntensityClass(cell)} ${
                            hasBrightGreen
                              ? 'text-white'
                              : 'text-slate-700 dark:text-slate-200'
                          }`
                    } ${
                      isSelected
                        ? 'ring-2 ring-indigo-500 ring-offset-1 ring-offset-white dark:ring-offset-slate-900'
                        : ''
                    }`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Day Tooltip / Legend Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 text-xs dark:border-slate-800/80">
          <div className="text-slate-600 dark:text-slate-300 tabular-nums">
            <span className="font-medium text-slate-900 dark:text-white">
              {formatHumanDate(activeStats.date)}
            </span>{' '}
            &mdash;{' '}
            {activeStats.total === 0 ? (
              <span className="text-slate-400 dark:text-slate-500">No tasks scheduled</span>
            ) : (
              <span>
                {activeStats.completed}/{activeStats.total} tasks completed ({activeStats.pct}%)
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
            <span>Less</span>
            <span className="h-3 w-3 rounded-[3px] bg-stone-200/80 dark:bg-slate-800/80" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-200 dark:bg-emerald-950/90" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-400 dark:bg-emerald-700" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-500" />
            <span>100%</span>
          </div>
        </div>
      </div>
    </section>
  );
}
