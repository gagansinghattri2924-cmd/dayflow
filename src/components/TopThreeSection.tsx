import { Star } from 'lucide-react';
import type { TaskWithSubtasks } from '../types/database';
import { TaskCard } from './TaskCard';

interface TopThreeSectionProps {
  tasks: TaskWithSubtasks[];
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onSelectTask: (task: TaskWithSubtasks) => void;
}

export function TopThreeSection({
  tasks,
  onToggleComplete,
  onSelectTask,
}: TopThreeSectionProps) {
  if (tasks.length === 0) {
    return null;
  }

  const activeCount = tasks.filter((t) => !t.completed).length;

  return (
    <section className="space-y-1.5">
      <div className="flex items-center justify-between px-3">
        <div className="flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Top 3 Priorities
          </h2>
        </div>
        <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
          {activeCount}/3
        </span>
      </div>

      <div className="rounded-2xl border border-indigo-200/70 bg-white p-1.5 dark:border-indigo-500/20 dark:bg-slate-900/70">
        <div className="divide-y divide-stone-100 dark:divide-slate-800/60">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleComplete={onToggleComplete}
              onSelect={onSelectTask}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
