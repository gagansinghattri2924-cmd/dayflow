import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Flame,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Square,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import type { FocusSession, TaskWithSubtasks } from '../types/database';
import { useScreenWakeLock } from '../lib/useWakeLock';
import { OsFocusCompanion } from './OsFocusCompanion';

interface FocusTimerPanelProps {
  task: TaskWithSubtasks | null;
  availableTasks: TaskWithSubtasks[];
  recentSessions: FocusSession[];
  onClose: () => void;
  onLogSession: (payload: {
    task_id: string | null;
    planned_minutes: number;
    actual_minutes: number;
    tab_leaves: number;
    completed: boolean;
    started_at: string;
    ended_at: string;
  }) => Promise<void>;
}

const PRESET_MINUTES = [25, 45, 90] as const;

export function FocusTimerPanel({
  task,
  availableTasks,
  recentSessions,
  onClose,
  onLogSession,
}: FocusTimerPanelProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string>(task?.id ?? '');
  const activeTask = useMemo(() => {
    if (!selectedTaskId) return null;
    return (
      availableTasks.find((t) => t.id === selectedTaskId) ??
      (task && task.id === selectedTaskId ? task : null)
    );
  }, [availableTasks, selectedTaskId, task]);

  const initialMinutes = task?.duration_minutes ?? 25;
  const [plannedMinutes, setPlannedMinutes] = useState<number>(initialMinutes);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>(
    PRESET_MINUTES.includes(initialMinutes as (typeof PRESET_MINUTES)[number])
      ? ''
      : String(initialMinutes),
  );
  const [secondsRemaining, setSecondsRemaining] = useState<number>(initialMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [tabLeaves, setTabLeaves] = useState(0);
  const [showReturnWarning, setShowReturnWarning] = useState(false);
  const [streakPaused, setStreakPaused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const startedAtRef = useRef<string | null>(null);
  const tabLeavesRef = useRef(0);
  const plannedMinutesRef = useRef(plannedMinutes);
  const selectedTaskIdRef = useRef(selectedTaskId);
  const lastLeaveTimestampRef = useRef(0);
  const pendingReturnBannerRef = useRef(false);

  const { isSupported: wakeLockSupported, isLocked: wakeLockActive } =
    useScreenWakeLock(isRunning);

  useEffect(() => {
    plannedMinutesRef.current = plannedMinutes;
  }, [plannedMinutes]);

  useEffect(() => {
    selectedTaskIdRef.current = selectedTaskId;
  }, [selectedTaskId]);

  const savedFocusStreak = useMemo(() => {
    let count = 0;
    for (const session of recentSessions) {
      if (session.completed && session.tab_leaves <= 2) {
        count += 1;
      } else {
        break;
      }
    }
    return count;
  }, [recentSessions]);

  const handleSelectTask = (nextTaskId: string) => {
    if (startedAt) return;
    setSelectedTaskId(nextTaskId);
    const matched = availableTasks.find((t) => t.id === nextTaskId);
    if (matched?.duration_minutes) {
      setPlannedMinutes(matched.duration_minutes);
      setSecondsRemaining(matched.duration_minutes * 60);
      setCustomMinutesInput(
        PRESET_MINUTES.includes(matched.duration_minutes as (typeof PRESET_MINUTES)[number])
          ? ''
          : String(matched.duration_minutes),
      );
    }
  };

  useEffect(() => {
    if (!isRunning) return;

    const recordLeave = () => {
      const now = Date.now();
      if (now - lastLeaveTimestampRef.current < 500) return;
      lastLeaveTimestampRef.current = now;

      tabLeavesRef.current += 1;
      const nextLeaves = tabLeavesRef.current;
      setTabLeaves(nextLeaves);
      pendingReturnBannerRef.current = true;

      if (nextLeaves > 2) {
        setStreakPaused(true);
        setIsRunning(false);
        setShowReturnWarning(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        recordLeave();
      } else if (document.visibilityState === 'visible' && pendingReturnBannerRef.current) {
        pendingReturnBannerRef.current = false;
        setShowReturnWarning(true);
      }
    };

    const handleWindowBlur = () => {
      recordLeave();
    };

    const handleWindowFocus = () => {
      if (pendingReturnBannerRef.current) {
        pendingReturnBannerRef.current = false;
        setShowReturnWarning(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [isRunning]);

  const persistSession = async (completed: boolean, remainingSeconds: number) => {
    const startIso = startedAtRef.current ?? new Date().toISOString();
    const endIso = new Date().toISOString();
    const elapsedSeconds = Math.max(0, plannedMinutesRef.current * 60 - remainingSeconds);
    const actualMinutes = completed
      ? plannedMinutesRef.current
      : elapsedSeconds === 0
        ? 0
        : Math.max(1, Math.round(elapsedSeconds / 60));

    setSaving(true);
    try {
      await onLogSession({
        task_id: selectedTaskIdRef.current || null,
        planned_minutes: plannedMinutesRef.current,
        actual_minutes: actualMinutes,
        tab_leaves: tabLeavesRef.current,
        completed,
        started_at: startIso,
        ended_at: endIso,
      });
      setStatusMessage(
        completed
          ? tabLeavesRef.current > 2
            ? 'Session saved. Focus streak was paused due to 3+ tab leaves.'
            : 'Focus session completed and saved to your streak!'
          : 'Partial focus session saved.',
      );
    } finally {
      setSaving(false);
      setIsRunning(false);
      setStartedAt(null);
      startedAtRef.current = null;
      tabLeavesRef.current = 0;
      pendingReturnBannerRef.current = false;
      setTabLeaves(0);
      setStreakPaused(false);
      setShowReturnWarning(false);
      setSecondsRemaining(plannedMinutesRef.current * 60);
    }
  };

  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          void persistSession(true, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  const handleStartOrResume = () => {
    setStatusMessage(null);
    if (!startedAtRef.current) {
      const nowIso = new Date().toISOString();
      startedAtRef.current = nowIso;
      setStartedAt(nowIso);
    }
    setIsRunning(true);
  };

  const handleSelectPreset = (minutes: number) => {
    if (startedAt) return;
    setPlannedMinutes(minutes);
    setSecondsRemaining(minutes * 60);
    setCustomMinutesInput('');
  };

  const handleCustomMinutesChange = (value: string) => {
    if (startedAt) return;
    setCustomMinutesInput(value);
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 300) {
      setPlannedMinutes(parsed);
      setSecondsRemaining(parsed * 60);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setStartedAt(null);
    startedAtRef.current = null;
    tabLeavesRef.current = 0;
    pendingReturnBannerRef.current = false;
    setTabLeaves(0);
    setStreakPaused(false);
    setShowReturnWarning(false);
    setSecondsRemaining(plannedMinutes * 60);
    setStatusMessage(null);
  };

  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const totalSeconds = Math.max(1, plannedMinutes * 60);
  const progressPct = Math.min(100, Math.max(0, ((totalSeconds - secondsRemaining) / totalSeconds) * 100));

  const ringRadius = 114;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (progressPct / 100) * ringCircumference;

  const distractionFreeMode = isRunning;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Focus Mode"
      className="fixed inset-0 z-50 flex flex-col bg-stone-50 text-slate-900 dark:bg-[#070913] dark:text-slate-100 overflow-y-auto"
    >
      {/* Ambient Obsidian-Indigo Aurora Backdrop */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.14),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.22),transparent_60%)]" />

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-4 py-3.5 sm:px-8 border-b border-stone-200/70 bg-white/60 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/50">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
            <Timer className="h-4 w-4" />
          </div>
          <div>
            <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Focus Mode
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {distractionFreeMode ? 'Distraction-free lock active' : 'Prepare your focus block'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tabular-nums ${
              streakPaused
                ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200'
                : 'border-amber-300/70 bg-amber-50 text-amber-800 dark:border-amber-400/25 dark:bg-amber-500/12 dark:text-amber-200'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            {streakPaused ? 'Streak Paused' : `Streak: ${savedFocusStreak}`}
          </span>

          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
              wakeLockActive
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-stone-200 bg-white/80 text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400'
            }`}
          >
            <Sun className="h-3 w-3" />
            {wakeLockActive
              ? 'Screen Awake'
              : wakeLockSupported
                ? 'Wake Lock Ready'
                : 'Wake Lock Unavailable'}
          </span>

          {!distractionFreeMode && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit Focus Mode"
              className="rounded-xl border border-stone-200 bg-white/80 p-2 text-slate-500 hover:bg-stone-100 hover:text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Full-Screen Focus Content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 sm:px-6 pb-10">
        <div className="w-full max-w-lg space-y-5">
          {showReturnWarning && (
            <div
              role="alert"
              className={`flex items-start justify-between gap-3 rounded-2xl border backdrop-blur-md p-4 text-xs ${
                streakPaused
                  ? 'border-rose-400/50 bg-rose-50/90 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200'
                  : 'border-amber-400/50 bg-amber-50/90 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {streakPaused
                      ? `Focus streak paused (${tabLeaves} tab leaves)`
                      : `You left Focus Mode (${tabLeaves} ${tabLeaves === 1 ? 'time' : 'times'})`}
                  </p>
                  <p className="mt-0.5 opacity-90">
                    {streakPaused
                      ? 'Leaving more than twice pauses your focus streak. Stay inside DayFlow when you resume.'
                      : 'Keep this screen open to stay in flow. Leaving more than 2 times pauses your streak.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReturnWarning(false)}
                aria-label="Dismiss warning"
                className="p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {statusMessage && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{statusMessage}</span>
            </div>
          )}

          {!distractionFreeMode && !startedAt && (
            <div className="rounded-2xl border border-stone-200/90 bg-white/80 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/60 p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.85)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
              <label
                htmlFor="focus-task-select"
                className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5"
              >
                Linked Task (Optional)
              </label>
              <select
                id="focus-task-select"
                value={selectedTaskId}
                onChange={(e) => handleSelectTask(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-white/10 dark:bg-slate-950/80 dark:text-slate-100"
              >
                <option value="">Open Deep Work (no linked task)</option>
                {availableTasks.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                    {item.duration_minutes ? ` (${item.duration_minutes}m)` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Immersive Timer Glass Card */}
          <div className="relative overflow-hidden rounded-3xl border border-stone-200/90 bg-white/85 backdrop-blur-xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_20px_50px_-20px_rgba(15,23,42,0.16)] dark:border-white/10 dark:bg-slate-900/60 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_28px_60px_-24px_rgba(0,0,0,0.85)] p-6 sm:p-8 text-center space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50/90 px-3 py-1 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                <Lock className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
                {activeTask ? 'Single-Task Focus' : 'Deep Work Block'}
              </span>
              <h2 className="mt-3 text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-white break-words">
                {activeTask ? activeTask.title : 'Uninterrupted Focus'}
              </h2>
            </div>

            {/* Large Glowing SVG Radial Countdown Ring + Breathing Aura */}
            <div className="relative mx-auto flex h-68 w-68 items-center justify-center">
              {isRunning && (
                <div
                  aria-hidden="true"
                  className="animate-dayflow-breathe pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-indigo-500/25 via-violet-500/20 to-sky-400/20 blur-2xl"
                />
              )}

              <svg
                className="relative h-68 w-68 -rotate-90 drop-shadow-[0_0_18px_rgba(99,102,241,0.35)]"
                viewBox="0 0 264 264"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="focus-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={streakPaused ? '#f59e0b' : '#6366f1'} />
                    <stop offset="50%" stopColor={streakPaused ? '#fb7185' : '#8b5cf6'} />
                    <stop offset="100%" stopColor={streakPaused ? '#f59e0b' : '#38bdf8'} />
                  </linearGradient>
                </defs>
                <circle
                  cx="132"
                  cy="132"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="8.5"
                  className="stroke-stone-200/90 dark:stroke-white/10"
                />
                <circle
                  cx="132"
                  cy="132"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  stroke="url(#focus-ring-grad)"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>

              <div className="absolute flex flex-col items-center">
                <span className="text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                  {formattedClock}
                </span>
                <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-stone-50/90 px-2.5 py-0.5 text-[11px] text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 tabular-nums">
                  <EyeOff className="h-3 w-3 text-amber-500 dark:text-amber-400" />
                  Tab leaves: <strong className="text-slate-800 dark:text-white">{tabLeaves}</strong>
                  <span className="opacity-60">/ 2</span>
                </span>
              </div>
            </div>

            {/* Pill Preset Selectors (25m / 45m / 90m / Custom) */}
            {!startedAt && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {PRESET_MINUTES.map((preset) => {
                  const isActive = plannedMinutes === preset && !customMinutesInput;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`rounded-full border px-4 py-2 text-xs font-medium tabular-nums transition-all ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm shadow-indigo-500/30 dark:bg-indigo-500'
                          : 'border-stone-200 bg-stone-50 text-slate-600 hover:border-stone-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
                      }`}
                    >
                      {preset}m
                    </button>
                  );
                })}

                <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={customMinutesInput}
                    onChange={(e) => handleCustomMinutesChange(e.target.value)}
                    placeholder="Custom"
                    aria-label="Custom focus minutes"
                    className="w-14 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500 tabular-nums"
                  />
                  <span className="text-[11px] text-slate-400">min</span>
                </div>
              </div>
            )}

            {/* Clean Glass Control Bar */}
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-stone-200/90 bg-stone-100/75 backdrop-blur-md p-1.5 dark:border-white/10 dark:bg-white/5">
              {!isRunning ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleStartOrResume}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-500 active:scale-95 disabled:opacity-50 transition-all"
                >
                  <Play className="h-4 w-4" />
                  {startedAt
                    ? streakPaused
                      ? 'Resume (Streak Paused)'
                      : 'Resume Focus'
                    : 'Start Focus'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsRunning(false)}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-6 py-2.5 text-sm font-medium text-amber-800 dark:text-amber-200 hover:bg-amber-500/25 active:scale-95 transition-all"
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </button>
              )}

              {startedAt && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void persistSession(false, secondsRemaining)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-stone-50 disabled:opacity-50 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15 transition-colors"
                >
                  <Square className="h-3.5 w-3.5" />
                  Finish &amp; Save
                </button>
              )}

              {!distractionFreeMode && startedAt && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset timer"
                  className="rounded-xl p-2.5 text-slate-500 hover:bg-white hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* 1-Tap OS Focus Trigger */}
          <OsFocusCompanion compact={distractionFreeMode} />

          {/* Recent Sessions History (hidden while running) */}
          {!distractionFreeMode && recentSessions.length > 0 && (
            <div className="rounded-2xl border border-stone-200/90 bg-white/80 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 p-4">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Recent Focus Sessions
                </p>
                <span className="text-[11px] text-slate-400">Saved to Supabase</span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {recentSessions.slice(0, 5).map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between rounded-xl bg-stone-50/90 dark:bg-white/5 px-3 py-2 text-xs tabular-nums"
                  >
                    <span className="text-slate-700 dark:text-slate-300">
                      {session.actual_minutes}/{session.planned_minutes}m
                      {session.completed ? ' • Completed' : ' • Partial'}
                    </span>
                    <span
                      className={
                        session.tab_leaves > 2
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      {session.tab_leaves} tab {session.tab_leaves === 1 ? 'leave' : 'leaves'}
                      {session.tab_leaves > 2 ? ' (streak paused)' : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
