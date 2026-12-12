import {
  Bell,
  Check,
  CheckSquare,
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
    dot: 'bg-rose-500',
    badge:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300',
    label: 'High',
  },
  medium: {
    dot: 'bg-amber-500',
    badge:
      'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
    label: 'Med',
  },
  low: {
    dot: 'bg-emerald-500',
    badge:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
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
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const priorityStyle = PRIORITY_STYLES[task.priority];

  return (
    <div
      className={`group rounded-xl border transition-all ${
        task.completed
          ? 'border-stone-200/70 bg-stone-50/70 opacity-60 dark:border-slate-800/60 dark:bg-slate-900/35'
          : 'border-stone-200/90 bg-white hover:border-stone-300 dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-slate-700'
      }`}
    >
      <div className="flex items-start gap-3 p-3.5">
        <button
          type="button"
          onClick={() => void onToggleComplete(task)}
          aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
            task.completed
              ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
              : 'border-stone-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-950/60'
          }`}
        >
          {task.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelect(task)}
              className="min-w-0 flex-1 text-left focus:outline-none"
            >
              <p
                className={`text-sm font-medium leading-snug break-words ${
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

            <div className="flex items-center gap-0.5 shrink-0">
              {!task.completed && (
                <button
                  type="button"
                  onClick={() => onStartFocus(task)}
                  title="Start focus session"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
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
                  className={`rounded-lg p-1.5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                    task.is_top_three
                      ? 'text-amber-500 hover:bg-amber-500/10 dark:text-amber-400'
                      : 'text-slate-400 hover:bg-stone-100 hover:text-amber-500 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-amber-300'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${task.is_top_three ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${priorityStyle.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dot}`} />
                {priorityStyle.label}
              </span>

              {task.duration_minutes && (
                <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300">
                  <Clock className="h-3 w-3 text-slate-400" />
                  {task.duration_minutes}m
                </span>
              )}

              {task.recurrence !== 'none' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] text-indigo-700 capitalize dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                  <Repeat className="h-3 w-3" />
                  {task.recurrence}
                </span>
              )}

              {task.reminder_at && (
                <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300">
                  <Bell className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
                  {formatReminderClockOnly(task.reminder_at)}
                </span>
              )}

              {task.subtasks.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSelect(task)}
                  className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] text-slate-600 hover:border-stone-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300"
                >
                  <CheckSquare className="h-3 w-3 text-slate-400" />
                  {completedSubtasks}/{task.subtasks.length}
                </button>
              )}

              {task.notes && (
                <button
                  type="button"
                  onClick={() => onSelect(task)}
                  title="Open notes & subtasks"
                  className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 p-1 text-slate-400 hover:text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:text-slate-200"
                >
                  <FileText className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* 1-tap bucket move strip */}
            {task.bucket !== 'someday' && (
              <div
                className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-slate-800 dark:bg-slate-950/70"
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
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                        isActive
                          ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-800 dark:text-indigo-300'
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
