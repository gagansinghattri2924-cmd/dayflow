import type { TaskWithSubtasks } from '../types/database';
import { TaskCard } from './TaskCard';

interface BucketSectionProps {
  title: string;
  tasks: TaskWithSubtasks[];
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onSelectTask: (task: TaskWithSubtasks) => void;
}

export function BucketSection({
  title,
  tasks,
  onToggleComplete,
  onSelectTask,
}: BucketSectionProps) {
  return (
    <section className="space-y-1.5">
      <div className="flex items-center justify-between px-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {title}
        </h3>
        <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
          {tasks.filter((t) => !t.completed).length}
        </span>
      </div>

      <div className="rounded-2xl border border-stone-200/80 bg-white p-1.5 dark:border-slate-800/80 dark:bg-slate-900/60">
        {tasks.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs text-slate-400 dark:text-slate-500">
            No tasks in {title.toLowerCase()}
          </p>
        ) : (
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
        )}
      </div>
    </section>
  );
}
