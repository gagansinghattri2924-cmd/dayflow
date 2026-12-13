import { useState } from 'react';
import { ChevronDown, ChevronRight, Clock, type LucideIcon } from 'lucide-react';
import type { TaskBucket, TaskWithSubtasks } from '../types/database';
import { TaskCard } from './TaskCard';

export interface BucketTheme {
  cardBorder: string;
  iconWrap: string;
  iconColor: string;
  countBadge: string;
}

interface BucketSectionProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  theme: BucketTheme;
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
  theme,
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
    <section
      className={`rounded-3xl border backdrop-blur-md overflow-hidden transition-all shadow-[inset_0_1px_0_0_rgba(255,255,255,0.85),0_10px_28px_-18px_rgba(15,23,42,0.12)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07),0_16px_36px_-20px_rgba(0,0,0,0.65)] ${theme.cardBorder}`}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border ${theme.iconWrap}`}
          >
            <Icon className={`h-4 w-4 ${theme.iconColor}`} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                {title}
              </h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${theme.countBadge}`}
              >
                {activeCount}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {remainingMinutes > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-stone-200/90 bg-white/80 px-2.5 py-0.5 text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 tabular-nums">
              <Clock className="h-3 w-3 opacity-70" />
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
        <div className="px-4 pb-4 sm:px-5 sm:pb-5 space-y-2.5">
          {tasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-200/90 dark:border-white/10 py-5 text-center text-xs text-slate-400 dark:text-slate-500">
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
