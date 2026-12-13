import {
  Bell,
  Check,
  Clock,
  FileText,
  Play,
  Repeat,
  Star,
} from 'lucide-react';
import type { TaskBucket, TaskWithSubtasks } from '../types/database';
import { formatReminderClockOnly } from '../lib/date';

interface TaskCardProps {
  task: TaskWithSubtasks;
  canPinTopThree: boolean;
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onToggleTopThree: (task: TaskWithSubtasks) => Promise<void>;
  onMoveBucket: (taskId: string, bucket: TaskBucket) => Promise<void>;
  onSelect: (task: TaskWithSubtasks) => void;
  onStartFocus: (task: TaskWithSubtasks) => void;
}

const PRIORITY_STYLES: Record<
  TaskWithSubtasks['priority'],
  { dot: string; badge: string; label: string }
> = {
  high: {
    dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]',
    badge:
      'border-rose-300/70 bg-rose-50/90 text-rose-700 shadow-[0_0_12px_-4px_rgba(244,63,94,0.35)] dark:border-rose-500/35 dark:bg-rose-500/12 dark:text-rose-200',
    label: 'High',
  },
  medium: {
    dot: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.7)]',
    badge:
      'border-amber-300/70 bg-amber-50/90 text-amber-700 shadow-[0_0_12px_-4px_rgba(245,158,11,0.3)] dark:border-amber-500/30 dark:bg-amber-500/12 dark:text-amber-200',
    label: 'Med',
  },
  low: {
    dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]',
    badge:
      'border-emerald-300/70 bg-emerald-50/90 text-emerald-700 shadow-[0_0_12px_-4px_rgba(16,185,129,0.3)] dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-200',
    label: 'Low',
  },
};

const QUICK_MOVE_BUCKETS: { key: Exclude<TaskBucket, 'someday'>; shortLabel: string; title: string }[] = [
  { key: 'morning', shortLabel: 'Morn', title: 'Move to Morning' },
  { key: 'afternoon', shortLabel: 'Aft', title: 'Move to Afternoon' },
  { key: 'evening', shortLabel: 'Eve', title: 'Move to Evening' },
  { key: 'anytime', shortLabel: 'Any', title: 'Move to Anytime' },
];

export function TaskCard({
  task,
  canPinTopThree,
  onToggleComplete,
  onToggleTopThree,
  onMoveBucket,
  onSelect,
  onStartFocus,
}: TaskCardProps) {
  const totalSubtasks = task.subtasks.length;
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const subtaskPct =
    totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;
  const priorityStyle = PRIORITY_STYLES[task.priority];

  return (
    <div
      className={`group rounded-2xl border backdrop-blur-md transition-all duration-200 ${
        task.completed
          ? 'border-stone-200/60 bg-white/45 opacity-60 dark:border-white/5 dark:bg-slate-950/35'
          : 'border-stone-200/90 bg-white/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_4px_14px_-8px_rgba(15,23,42,0.12)] hover:border-indigo-300/70 hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_10px_24px_-12px_rgba(99,102,241,0.22)] dark:border-white/10 dark:bg-slate-950/55 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:hover:border-white/20 dark:hover:bg-slate-900/75'
      }`}
    >
      <div className="flex items-start gap-3 p-3.5">
        {/* Smooth Animated Checkbox */}
        <button
          type="button"
          onClick={() => void onToggleComplete(task)}
          aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-200 active:scale-90 ${
            task.completed
              ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs shadow-emerald-500/30'
              : 'border-stone-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-900/80'
          }`}
        >
          <Check
            className={`h-3.5 w-3.5 stroke-[2.5] transition-transform duration-200 ${
              task.completed ? 'scale-100' : 'scale-0'
            }`}
          />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelect(task)}
              className="min-w-0 flex-1 text-left focus:outline-none"
            >
              <p
                className={`text-sm font-medium leading-snug break-words transition-colors ${
                  task.completed
                    ? 'line-through text-slate-400 dark:text-slate-500'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {task.title}
              </p>
              {task.notes && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  {task.notes}
                </p>
              )}
            </button>

            <div className="flex items-center gap-0.5 shrink-0 sm:opacity-70 sm:group-hover:opacity-100 transition-opacity">
              {!task.completed && (
                <button
                  type="button"
                  onClick={() => onStartFocus(task)}
                  title="Start focus session"
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-indigo-500/15 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                </button>
              )}
              {task.bucket !== 'someday' && (
                <button
                  type="button"
                  onClick={() => void onToggleTopThree(task)}
                  disabled={!task.is_top_three && !canPinTopThree}
                  title={
                    task.is_top_three
                      ? 'Remove from Top 3'
                      : canPinTopThree
                        ? 'Pin to Top 3'
                        : 'Top 3 limit (3) reached'
                  }
                  className={`rounded-xl p-1.5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                    task.is_top_three
                      ? 'text-amber-500 hover:bg-amber-500/10 dark:text-amber-400'
                      : 'text-slate-400 hover:bg-stone-100 hover:text-amber-500 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-amber-300'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${task.is_top_three ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${priorityStyle.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dot}`} />
                {priorityStyle.label}
              </span>

              {task.duration_minutes && (
                <span className="inline-flex items-center gap-1 rounded-full border border-stone-200/90 bg-stone-50/90 px-2 py-0.5 text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 tabular-nums">
                  <Clock className="h-3 w-3 text-slate-400" />
                  {task.duration_minutes}m
                </span>
              )}

              {task.recurrence !== 'none' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-2 py-0.5 text-[11px] text-indigo-700 capitalize dark:border-indigo-400/25 dark:bg-indigo-500/10 dark:text-indigo-200">
                  <Repeat className="h-3 w-3" />
                  {task.recurrence}
                </span>
              )}

              {task.reminder_at && (
                <span className="inline-flex items-center gap-1 rounded-full border border-stone-200/90 bg-stone-50/90 px-2 py-0.5 text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 tabular-nums">
                  <Bell className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
                  {formatReminderClockOnly(task.reminder_at)}
                </span>
              )}

              {totalSubtasks > 0 && (
                <button
                  type="button"
                  onClick={() => onSelect(task)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200/90 bg-stone-50/90 px-2 py-0.5 text-[11px] text-slate-600 hover:border-stone-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 tabular-nums"
                >
                  <span className="h-1.5 w-8 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10">
                    <span
                      className="block h-full rounded-full bg-indigo-500 dark:bg-indigo-400 transition-all duration-300"
                      style={{ width: `${subtaskPct}%` }}
                    />
                  </span>
                  <span>
                    {completedSubtasks}/{totalSubtasks}
                  </span>
                </button>
              )}

              {task.notes && (
                <button
                  type="button"
                  onClick={() => onSelect(task)}
                  title="Open notes & subtasks"
                  className="inline-flex items-center rounded-full border border-stone-200/90 bg-stone-50/90 p-1 text-slate-400 hover:text-slate-600 dark:border-white/10 dark:bg-white/5 dark:hover:text-slate-200"
                >
                  <FileText className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Quick 1-tap bucket switch pills */}
            {task.bucket !== 'someday' && (
              <div
                className="inline-flex items-center rounded-xl border border-stone-200/90 bg-stone-100/80 p-0.5 dark:border-white/10 dark:bg-slate-950/70 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity"
                aria-label="Move task to bucket"
              >
                {QUICK_MOVE_BUCKETS.map((b) => {
                  const isActive = task.bucket === b.key;
                  return (
                    <button
                      key={b.key}
                      type="button"
                      disabled={isActive}
                      onClick={() => void onMoveBucket(task.id, b.key)}
                      title={b.title}
                      className={`rounded-lg px-1.5 py-0.5 text-[10px] font-medium transition-all ${
                        isActive
                          ? 'bg-white text-indigo-600 shadow-2xs dark:bg-white/15 dark:text-indigo-200'
                          : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200'
                      }`}
                    >
                      {b.shortLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
