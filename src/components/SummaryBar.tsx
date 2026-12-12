import { ArrowRight, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { formatDisplayDate } from '../lib/date';

interface SummaryBarProps {
  selectedDate: string;
  totalCount: number;
  completedCount: number;
  remainingMinutes: number;
  focusedMinutes: number;
  pushingTomorrow: boolean;
  onPushUnfinishedToTomorrow: () => Promise<void>;
}

export function SummaryBar({
  selectedDate,
  totalCount,
  completedCount,
  remainingMinutes,
  focusedMinutes,
  pushingTomorrow,
  onPushUnfinishedToTomorrow,
}: SummaryBarProps) {
  const unfinishedCount = Math.max(0, totalCount - completedCount);
  const progress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white dark:border-slate-800/90 dark:bg-slate-900/75 p-4 sm:p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Live Day Progress Ring */}
          <div className="relative h-16 w-16 shrink-0 flex items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                strokeWidth="5.5"
                className="stroke-stone-200 dark:stroke-slate-800"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="stroke-indigo-600 dark:stroke-indigo-400 transition-all duration-500 ease-out"
              />
            </svg>
            <span className="absolute text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
              {progress}%
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                {formatDisplayDate(selectedDate)} Flow
              </h2>
              {totalCount > 0 && unfinishedCount === 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  All done
                </span>
              )}
            </div>

            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {completedCount} of {totalCount}
              </span>{' '}
              {totalCount === 1 ? 'task' : 'tasks'} completed
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
                {remainingMinutes}m left
              </span>
              <span>•</span>
              <span>{focusedMinutes}m focused</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={unfinishedCount === 0 || pushingTomorrow}
          onClick={() => void onPushUnfinishedToTomorrow()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-stone-100 hover:border-stone-300 disabled:opacity-45 disabled:cursor-not-allowed dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
        >
          {pushingTomorrow ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
          )}
          <span>
            Push Unfinished to Tomorrow
            {unfinishedCount > 0 ? ` (${unfinishedCount})` : ''}
          </span>
        </button>
      </div>
    </section>
  );
}
