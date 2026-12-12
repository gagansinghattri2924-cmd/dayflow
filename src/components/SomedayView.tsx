import { ArrowUpRight, Check, CheckSquare, Clock, FileText, Lightbulb } from 'lucide-react';
import type { TaskWithSubtasks } from '../types/database';

interface SomedayViewProps {
  tasks: TaskWithSubtasks[];
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onMoveToToday: (task: TaskWithSubtasks) => Promise<void>;
  onSelectTask: (task: TaskWithSubtasks) => void;
}

const PRIORITY_DOT: Record<TaskWithSubtasks['priority'], string> = {
  high: 'bg-rose-500',
  medium: 'bg-amber-500',
  low: 'bg-emerald-500',
};

export function SomedayView({
  tasks,
  onToggleComplete,
  onMoveToToday,
  onSelectTask,
}: SomedayViewProps) {
  const activeIdeas = tasks.filter((t) => !t.completed);
  const completedIdeas = tasks.filter((t) => t.completed);

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-stone-200/90 bg-white dark:border-slate-800/90 dark:bg-slate-900/60 p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-purple-200 bg-purple-50 text-purple-600 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-300">
              <Lightbulb className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Brain Dump &amp; Someday
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Park ideas without pressure. Move any item to Today in one click.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300 tabular-nums">
            {activeIdeas.length} parked
          </span>
        </div>

        {tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 dark:border-slate-800 py-10 text-center text-xs text-slate-400 dark:text-slate-500">
            Your brain dump is clear. Capture future ideas above whenever they pop up.
          </div>
        ) : (
          <div className="space-y-2.5">
            {[...activeIdeas, ...completedIdeas].map((task) => {
              const completedSubtasks = task.subtasks.filter((s) => s.completed).length;

              return (
                <div
                  key={task.id}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 transition-all ${
                    task.completed
                      ? 'border-stone-200/70 bg-stone-50/70 opacity-60 dark:border-slate-800/60 dark:bg-slate-950/35'
                      : 'border-stone-200/90 bg-stone-50/40 hover:bg-white hover:border-stone-300 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-900/90 dark:hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void onToggleComplete(task)}
                    aria-label={task.completed ? 'Mark idea incomplete' : 'Mark idea complete'}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      task.completed
                        ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                        : 'border-stone-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-950'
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
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${PRIORITY_DOT[task.priority]}`}
                      />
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

                    {(task.notes || task.duration_minutes || task.subtasks.length > 0) && (
                      <div className="mt-1 flex flex-wrap items-center gap-2.5 pl-3.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {task.duration_minutes && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {task.duration_minutes}m
                          </span>
                        )}
                        {task.subtasks.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <CheckSquare className="h-3 w-3" />
                            {completedSubtasks}/{task.subtasks.length}
                          </span>
                        )}
                        {task.notes && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                            <FileText className="h-3 w-3 shrink-0" />
                            <span className="truncate">{task.notes}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </button>

                  {!task.completed && (
                    <button
                      type="button"
                      onClick={() => void onMoveToToday(task)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25 transition-colors"
                    >
                      <span>Move to Today</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
