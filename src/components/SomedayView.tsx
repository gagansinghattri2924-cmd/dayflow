import { ArrowUpRight, Check } from 'lucide-react';
import type { TaskWithSubtasks } from '../types/database';

interface SomedayViewProps {
  tasks: TaskWithSubtasks[];
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onMoveToToday: (task: TaskWithSubtasks) => Promise<void>;
  onSelectTask: (task: TaskWithSubtasks) => void;
}

export function SomedayView({
  tasks,
  onToggleComplete,
  onMoveToToday,
  onSelectTask,
}: SomedayViewProps) {
  const activeIdeas = tasks.filter((t) => !t.completed);
  const completedIdeas = tasks.filter((t) => t.completed);
  const ordered = [...activeIdeas, ...completedIdeas];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            Inbox
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Someday ideas &amp; unscheduled thoughts
          </p>
        </div>
        <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
          {activeIdeas.length} items
        </span>
      </div>

      <div className="rounded-2xl border border-stone-200/80 bg-white p-1.5 dark:border-slate-800/80 dark:bg-slate-900/60">
        {ordered.length === 0 ? (
          <p className="px-4 py-10 text-center text-xs text-slate-400 dark:text-slate-500">
            Inbox is clear. Capture future tasks above whenever they come to mind.
          </p>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-slate-800/60">
            {ordered.map((task) => (
              <div
                key={task.id}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                  task.completed
                    ? 'opacity-50 hover:bg-stone-100/70 dark:hover:bg-slate-900/50'
                    : 'hover:bg-stone-100/80 dark:hover:bg-slate-900/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void onToggleComplete(task)}
                  aria-label={task.completed ? 'Mark item incomplete' : 'Mark item complete'}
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
                  onClick={() => onSelectTask(task)}
                  className="min-w-0 flex-1 text-left focus:outline-none"
                >
                  <span
                    className={`block text-sm truncate ${
                      task.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {task.title}
                  </span>
                </button>

                {!task.completed && (
                  <button
                    type="button"
                    onClick={() => void onMoveToToday(task)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10 transition-colors"
                  >
                    <span>Today</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
