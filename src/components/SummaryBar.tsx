import { Calendar, ChevronLeft, ChevronRight, Flame, Loader2 } from 'lucide-react';
import { formatDisplayDate, formatLongDate, getTimeOfDayGreeting } from '../lib/date';

interface SummaryBarProps {
  selectedDate: string;
  totalCount: number;
  completedCount: number;
  focusStreak: number;
  pushingTomorrow: boolean;
  onChangeDate: (nextDate: string) => void;
  onStepDate: (offsetDays: number) => void;
  onResetToday: () => void;
  onPushUnfinishedToTomorrow: () => Promise<void>;
}

export function SummaryBar({
  selectedDate,
  totalCount,
  completedCount,
  focusStreak,
  pushingTomorrow,
  onChangeDate,
  onStepDate,
  onResetToday,
  onPushUnfinishedToTomorrow,
}: SummaryBarProps) {
  const unfinishedCount = Math.max(0, totalCount - completedCount);
  const greeting = getTimeOfDayGreeting();
  const dayLabel = formatDisplayDate(selectedDate);
  const formattedDate = formatLongDate(selectedDate);

  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{dayLabel === 'Today' ? formattedDate : `${dayLabel} · ${formattedDate}`}</span>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onStepDate(-1)}
                aria-label="Previous day"
                className="rounded-md p-0.5 hover:bg-stone-200/70 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {dayLabel !== 'Today' && (
                <button
                  type="button"
                  onClick={onResetToday}
                  className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
                >
                  Today
                </button>
              )}
              <label className="cursor-pointer rounded-md p-0.5 hover:bg-stone-200/70 dark:hover:bg-slate-800">
                <Calendar className="h-3.5 w-3.5" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) onChangeDate(e.target.value);
                  }}
                  aria-label="Select date"
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => onStepDate(1)}
                aria-label="Next day"
                className="rounded-md p-0.5 hover:bg-stone-200/70 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {greeting}
          </h2>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <span className="inline-flex items-center rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 tabular-nums">
            {completedCount}/{totalCount} done
          </span>

          <span
            title="Focus streak"
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 tabular-nums"
          >
            <Flame className="h-3.5 w-3.5 text-emerald-500" />
            {focusStreak}
          </span>
        </div>
      </div>

      {unfinishedCount > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={pushingTomorrow}
            onClick={() => void onPushUnfinishedToTomorrow()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 disabled:opacity-50 transition-colors"
          >
            {pushingTomorrow && <Loader2 className="h-3 w-3 animate-spin" />}
            Move unfinished ({unfinishedCount}) to tomorrow &rarr;
          </button>
        </div>
      )}
    </header>
  );
}
