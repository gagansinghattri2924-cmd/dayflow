import { useState } from 'react';
import { ChevronDown, ChevronRight, Clock, type LucideIcon } from 'lucide-react';
import type { TaskBucket, TaskWithSubtasks } from '../types/database';
import { TaskCard } from './TaskCard';

interface BucketSectionProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  iconAccent: string;
  tasks: TaskWithSubtasks[];
  canPinTopThree: boolean;
  defaultOpen?: boolean;
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onToggleTopThree: (task: TaskWithSubtasks) => Promise<void>;
  onMoveBucket: (taskId: string, bucket: TaskBucket) => Promise<void>;
  onSelectTask: (task: TaskWithSubtasks) => void;
  onStartFocus: (task: TaskWithSubtasks) => void;
}

export function BucketSection({
  title,
  subtitle,
  icon: Icon,
  iconAccent,
  tasks,
  canPinTopThree,
  defaultOpen = true,
  onToggleComplete,
  onToggleTopThree,
  onMoveBucket,
  onSelectTask,
  onStartFocus,
}: BucketSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const activeCount = tasks.filter((t) => !t.completed).length;
  const remainingMinutes = tasks
    .filter((t) => !t.completed && t.duration_minutes)
    .reduce((sum, t) => sum + (t.duration_minutes ?? 0), 0);

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white/80 dark:border-slate-800/90 dark:bg-slate-900/50 overflow-hidden shadow-xs">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-stone-50/80 dark:hover:bg-slate-900/80 transition-colors"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 dark:border-slate-800 dark:bg-slate-950">
            <Icon className={`h-4 w-4 ${iconAccent}`} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300 tabular-nums">
                {activeCount}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {remainingMinutes > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <Clock className="h-3 w-3" />
              {remainingMinutes}m
            </span>
          )}
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="px-4 pb-4 space-y-2.5">
          {tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-200 dark:border-slate-800/80 py-5 text-center text-xs text-slate-400 dark:text-slate-500">
              No tasks in {title.toLowerCase()}
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                canPinTopThree={canPinTopThree}
                onToggleComplete={onToggleComplete}
                onToggleTopThree={onToggleTopThree}
                onMoveBucket={onMoveBucket}
                onSelect={onSelectTask}
                onStartFocus={onStartFocus}
              />
            ))
          )}
        </div>
      )}
    </section>
  );
}
