import { Check, Play, Star } from 'lucide-react';
import type { TaskWithSubtasks } from '../types/database';

interface TopThreeSectionProps {
  tasks: TaskWithSubtasks[];
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onUnpin: (task: TaskWithSubtasks) => Promise<void>;
  onSelectTask: (task: TaskWithSubtasks) => void;
  onStartFocus: (task: TaskWithSubtasks) => void;
}

export function TopThreeSection({
  tasks,
  onToggleComplete,
  onUnpin,
  onSelectTask,
  onStartFocus,
}: TopThreeSectionProps) {
  const activeCount = tasks.filter((t) => !t.completed).length;

  return (
    <section className="rounded-2xl border border-amber-300/60 bg-gradient-to-br from-amber-50/90 via-white to-white dark:border-amber-500/25 dark:from-amber-500/[0.07] dark:via-slate-900/85 dark:to-slate-900/85 p-4 sm:p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300">
            <Star className="h-3.5 w-3.5 fill-current" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Top 3 Priorities
            </h2>
          </div>
        </div>
        <span className="rounded-full border border-amber-300/70 bg-amber-100/70 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          {activeCount}/3 pinned
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-300/60 dark:border-amber-500/20 px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Star up to 3 must-do tasks below to anchor your focus for today.
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task, idx) => (
            <div
              key={task.id}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all ${
                task.completed
                  ? 'border-stone-200/70 bg-stone-50/70 opacity-60 dark:border-slate-800/70 dark:bg-slate-950/40'
                  : 'border-amber-200/80 bg-white/95 hover:border-amber-300 dark:border-amber-500/20 dark:bg-slate-950/60 dark:hover:border-amber-400/35'
              }`}
            >
              <button
                type="button"
                onClick={() => void onToggleComplete(task)}
                aria-label={task.completed ? 'Mark priority incomplete' : 'Mark priority complete'}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  task.completed
                    ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                    : 'border-amber-400/80 bg-white hover:border-indigo-500 dark:border-amber-400/50 dark:bg-slate-900'
                }`}
              >
                {task.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
              </button>

              <button
                type="button"
                onClick={() => onSelectTask(task)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    #{idx + 1}
                  </span>
                  <p
                    className={`text-sm font-medium truncate ${
                      task.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {task.title}
                  </p>
                </div>
                {(task.duration_minutes || task.subtasks.length > 0) && (
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 pl-5">
                    {[
                      task.duration_minutes ? `${task.duration_minutes}m` : null,
                      task.subtasks.length > 0
                        ? `${task.subtasks.filter((s) => s.completed).length}/${task.subtasks.length} steps`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}
              </button>

              <div className="flex items-center gap-1 shrink-0">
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
                <button
                  type="button"
                  onClick={() => void onUnpin(task)}
                  title="Unpin from Top 3"
                  className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-500/10 transition-colors"
                >
                  <Star className="h-3.5 w-3.5 fill-current" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
