import { Check } from 'lucide-react';
import type { TaskWithSubtasks } from '../types/database';
import { formatReminderClockOnly } from '../lib/date';

interface TaskCardProps {
  task: TaskWithSubtasks;
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onSelect: (task: TaskWithSubtasks) => void;
}

export function TaskCard({
  task,
  onToggleComplete,
  onSelect,
}: TaskCardProps) {
  // At most 1 muted right-aligned tag: duration or reminder time
  const rightTag = task.duration_minutes
    ? `${task.duration_minutes}m`
    : task.reminder_at
      ? formatReminderClockOnly(task.reminder_at)
      : null;

  return (
    <div
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
        task.completed
          ? 'opacity-50 hover:bg-stone-100/70 dark:hover:bg-slate-900/50'
          : 'hover:bg-stone-100/80 dark:hover:bg-slate-900/70'
      }`}
    >
      <button
        type="button"
        onClick={() => void onToggleComplete(task)}
        aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
          task.completed
            ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
            : 'border-stone-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-950'
        }`}
      >
        {task.completed && <Check className="h-3 w-3 stroke-[2.5]" />}
      </button>

      <button
        type="button"
        onClick={() => onSelect(task)}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left focus:outline-none"
      >
        <span
          className={`text-sm leading-snug truncate ${
            task.completed
              ? 'line-through text-slate-400 dark:text-slate-500'
              : 'text-slate-800 dark:text-slate-100'
          }`}
        >
          {task.title}
        </span>

        {rightTag && (
          <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {rightTag}
          </span>
        )}
      </button>
    </div>
  );
}
