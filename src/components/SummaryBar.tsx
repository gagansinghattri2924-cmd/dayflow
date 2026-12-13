import { ArrowRight, CheckCircle2, Clock, Flame, Loader2 } from 'lucide-react';
import { formatDisplayDate, formatLongDate, getTimeOfDayGreeting } from '../lib/date';

interface SummaryBarProps {
  selectedDate: string;
  totalCount: number;
  completedCount: number;
  totalPlannedMinutes: number;
  remainingMinutes: number;
  focusedMinutes: number;
  focusStreak: number;
  pushingTomorrow: boolean;
  onPushUnfinishedToTomorrow: () => Promise<void>;
  onOpenFocus: () => void;
}

export function SummaryBar({
  selectedDate,
  totalCount,
  completedCount,
  totalPlannedMinutes,
  remainingMinutes,
  focusedMinutes,
  focusStreak,
  pushingTomorrow,
  onPushUnfinishedToTomorrow,
  onOpenFocus,
}: SummaryBarProps) {
  const unfinishedCount = Math.max(0, totalCount - completedCount);
  const progress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const greeting = getTimeOfDayGreeting();
  const formattedDate = formatLongDate(selectedDate);
  const dayLabel = formatDisplayDate(selectedDate);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-stone-200/80 bg-white/80 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.85),0_12px_32px_-16px_rgba(15,23,42,0.12)] dark:border-white/10 dark:bg-slate-900/55 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_20px_40px_-20px_rgba(0,0,0,0.65)] p-5 sm:p-6 transition-all">
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-500/10 blur-2xl dark:bg-indigo-500/15" />

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Smooth Animated SVG Gradient Progress Ring */}
          <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
            <svg className="h-20 w-20 -rotate-90 drop-shadow-xs" viewBox="0 0 80 80" aria-hidden="true">
              <defs>
                <linearGradient id="dayflow-progress-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="50%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                strokeWidth="6.5"
                className="stroke-stone-200/90 dark:stroke-white/10"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                strokeWidth="6.5"
                strokeLinecap="round"
                stroke="url(#dayflow-progress-grad)"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                {progress}%
              </span>
              <span className="text-[10px] font-medium tabular-nums text-slate-400 dark:text-slate-400">
                {completedCount}/{totalCount}
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                {dayLabel === 'Today' ? formattedDate : `${dayLabel} • ${formattedDate}`}
              </span>

              <button
                type="button"
                onClick={onOpenFocus}
                className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50/90 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20 transition-colors tabular-nums"
                title="Open Focus Mode"
              >
                <Flame className="h-3 w-3 text-amber-500 dark:text-amber-300" />
                {focusStreak} streak
              </button>
            </div>

            <h2 className="mt-1 text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {greeting}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                <strong className="font-medium text-slate-800 dark:text-slate-200">
                  {completedCount}/{totalCount}
                </strong>{' '}
                done
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                <strong className="font-medium text-slate-800 dark:text-slate-200">
                  {totalPlannedMinutes}m
                </strong>{' '}
                planned ({remainingMinutes}m left)
              </span>
              {focusedMinutes > 0 && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <span className="text-indigo-600 dark:text-indigo-300 font-medium">
                    {focusedMinutes}m focused
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={unfinishedCount === 0 || pushingTomorrow}
          onClick={() => void onPushUnfinishedToTomorrow()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-stone-200/90 bg-white/90 px-4 py-2.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-stone-50 hover:border-stone-300 disabled:opacity-45 disabled:cursor-not-allowed dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 transition-all tabular-nums"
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
