import { useEffect, useRef, useState } from 'react';
import { Check, Play, Sparkles, Star } from 'lucide-react';
import type { TaskWithSubtasks } from '../types/database';

interface TopThreeSectionProps {
  tasks: TaskWithSubtasks[];
  onToggleComplete: (task: TaskWithSubtasks) => Promise<void>;
  onUnpin: (task: TaskWithSubtasks) => Promise<void>;
  onSelectTask: (task: TaskWithSubtasks) => void;
  onStartFocus: (task: TaskWithSubtasks) => void;
}

const BURST_PARTICLES = [
  { tx: '-56px', ty: '-34px', color: 'bg-amber-400' },
  { tx: '-26px', ty: '-46px', color: 'bg-indigo-400' },
  { tx: '0px', ty: '-52px', color: 'bg-emerald-400' },
  { tx: '28px', ty: '-44px', color: 'bg-violet-400' },
  { tx: '56px', ty: '-32px', color: 'bg-amber-300' },
  { tx: '-42px', ty: '18px', color: 'bg-emerald-400' },
  { tx: '44px', ty: '20px', color: 'bg-indigo-400' },
];

export function TopThreeSection({
  tasks,
  onToggleComplete,
  onUnpin,
  onSelectTask,
  onStartFocus,
}: TopThreeSectionProps) {
  const activeCount = tasks.filter((t) => !t.completed).length;
  const allCompleted = tasks.length > 0 && activeCount === 0;
  const [burstKey, setBurstKey] = useState(0);
  const prevAllCompletedRef = useRef(allCompleted);

  useEffect(() => {
    if (!prevAllCompletedRef.current && allCompleted) {
      setBurstKey((prev) => prev + 1);
    }
    prevAllCompletedRef.current = allCompleted;
  }, [allCompleted]);

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border backdrop-blur-md p-4 sm:p-5 transition-all ${
        allCompleted
          ? 'border-emerald-300/80 bg-gradient-to-br from-emerald-50/90 via-white/85 to-amber-50/70 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9)] dark:border-emerald-500/30 dark:from-emerald-500/12 dark:via-slate-900/70 dark:to-amber-500/10 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]'
          : 'border-amber-300/60 bg-gradient-to-br from-amber-50/80 via-white/85 to-white/75 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9)] dark:border-amber-400/20 dark:from-amber-500/[0.08] dark:via-slate-900/65 dark:to-slate-900/55 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]'
      }`}
    >
      {/* Lightweight CSS celebration burst when all Top 3 tasks finish */}
      {burstKey > 0 && (
        <div
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-8 z-20"
        >
          {BURST_PARTICLES.map((particle, idx) => (
            <span
              key={idx}
              style={
                {
                  '--tx': particle.tx,
                  '--ty': particle.ty,
                } as React.CSSProperties
              }
              className={`animate-dayflow-burst absolute h-2 w-2 rounded-full ${particle.color}`}
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-xl border ${
              allCompleted
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                : 'border-amber-400/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
            }`}
          >
            {allCompleted ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <Star className="h-3.5 w-3.5 fill-current" />
            )}
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Top 3 Priorities
            </h2>
            {allCompleted && (
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                All pinned priorities completed — great momentum!
              </p>
            )}
          </div>
        </div>

        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${
            allCompleted
              ? 'border-emerald-300/70 bg-emerald-100/80 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
              : 'border-amber-300/70 bg-amber-100/70 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
          }`}
        >
          {activeCount}/3 active
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-amber-300/70 dark:border-amber-500/20 px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Star up to 3 must-do tasks below to anchor your focus for today.
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task, idx) => (
            <div
              key={task.id}
              className={`group flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition-all ${
                task.completed
                  ? 'border-stone-200/70 bg-white/50 opacity-65 dark:border-white/5 dark:bg-slate-950/35'
                  : 'border-amber-200/80 bg-white/90 hover:border-amber-300 hover:shadow-xs dark:border-amber-400/20 dark:bg-slate-950/55 dark:hover:border-amber-400/35'
              }`}
            >
              <button
                type="button"
                onClick={() => void onToggleComplete(task)}
                aria-label={task.completed ? 'Mark priority incomplete' : 'Mark priority complete'}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-200 active:scale-90 ${
                  task.completed
                    ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs shadow-emerald-500/30'
                    : 'border-amber-400/80 bg-white hover:border-indigo-500 dark:border-amber-400/50 dark:bg-slate-900'
                }`}
              >
                <Check
                  className={`h-3.5 w-3.5 stroke-[2.5] transition-transform duration-200 ${
                    task.completed ? 'scale-100' : 'scale-0'
                  }`}
                />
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
                    className={`text-sm font-medium truncate transition-colors ${
                      task.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {task.title}
                  </p>
                </div>
                {(task.duration_minutes || task.subtasks.length > 0) && (
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 pl-5 tabular-nums">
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
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-indigo-500/15 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void onUnpin(task)}
                  title="Unpin from Top 3"
                  className="rounded-xl p-1.5 text-amber-500 hover:bg-amber-500/10 transition-colors"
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
