import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Home,
  Inbox,
  Lightbulb,
  Loader2,
  LogOut,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Sunset,
  Timer,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  formatDisplayDate,
  getTodayIsoDate,
  shiftIsoDate,
  shiftIsoTimestamp,
} from '../lib/date';
import { useTheme } from '../lib/useTheme';
import type {
  FocusSession,
  PushSubscriptionRow,
  Subtask,
  Task,
  TaskBucket,
  TaskDraft,
  TaskWithSubtasks,
} from '../types/database';
import { SummaryBar } from './SummaryBar';
import { TopThreeSection } from './TopThreeSection';
import { QuickAddBar } from './QuickAddBar';
import { BucketSection, type BucketTheme } from './BucketSection';
import { TaskDrawer } from './TaskDrawer';
import { SomedayView } from './SomedayView';
import { FocusTimerPanel } from './FocusTimerPanel';
import { NotificationSettingsModal } from './NotificationSettingsModal';

interface DayFlowAppProps {
  session: Session;
}

const DAILY_BUCKETS: {
  key: Exclude<TaskBucket, 'someday'>;
  label: string;
  subtitle: string;
  icon: typeof Sun;
  theme: BucketTheme;
}[] = [
  {
    key: 'morning',
    label: 'Morning',
    subtitle: 'High clarity & deep work',
    icon: Sun,
    theme: {
      cardBorder:
        'border-amber-200/80 bg-gradient-to-b from-amber-50/55 via-white/80 to-white/75 dark:border-amber-400/20 dark:from-amber-500/[0.06] dark:via-slate-900/60 dark:to-slate-900/50',
      iconWrap:
        'border-amber-300/70 bg-amber-100/80 dark:border-amber-400/25 dark:bg-amber-500/15',
      iconColor: 'text-amber-600 dark:text-amber-300',
      countBadge:
        'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200',
    },
  },
  {
    key: 'afternoon',
    label: 'Afternoon',
    subtitle: 'Steady execution & meetings',
    icon: CloudSun,
    theme: {
      cardBorder:
        'border-sky-200/80 bg-gradient-to-b from-sky-50/55 via-white/80 to-white/75 dark:border-sky-400/20 dark:from-sky-500/[0.06] dark:via-slate-900/60 dark:to-slate-900/50',
      iconWrap:
        'border-sky-300/70 bg-sky-100/80 dark:border-sky-400/25 dark:bg-sky-500/15',
      iconColor: 'text-sky-600 dark:text-sky-300',
      countBadge:
        'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200',
    },
  },
  {
    key: 'evening',
    label: 'Evening',
    subtitle: 'Lighter wrap-up & wind down',
    icon: Sunset,
    theme: {
      cardBorder:
        'border-violet-200/80 bg-gradient-to-b from-violet-50/55 via-white/80 to-white/75 dark:border-violet-400/20 dark:from-violet-500/[0.06] dark:via-slate-900/60 dark:to-slate-900/50',
      iconWrap:
        'border-violet-300/70 bg-violet-100/80 dark:border-violet-400/25 dark:bg-violet-500/15',
      iconColor: 'text-violet-600 dark:text-violet-300',
      countBadge:
        'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200',
    },
  },
  {
    key: 'anytime',
    label: 'Anytime',
    subtitle: 'Flexible energy for today',
    icon: Inbox,
    theme: {
      cardBorder:
        'border-emerald-200/80 bg-gradient-to-b from-emerald-50/55 via-white/80 to-white/75 dark:border-emerald-400/20 dark:from-emerald-500/[0.06] dark:via-slate-900/60 dark:to-slate-900/50',
      iconWrap:
        'border-emerald-300/70 bg-emerald-100/80 dark:border-emerald-400/25 dark:bg-emerald-500/15',
      iconColor: 'text-emerald-600 dark:text-emerald-300',
      countBadge:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200',
    },
  },
];

export function DayFlowApp({ session }: DayFlowAppProps) {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'today' | 'someday'>('today');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIsoDate());
  const [tasks, setTasks] = useState<TaskWithSubtasks[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [pushSubscription, setPushSubscription] = useState<PushSubscriptionRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [pushingTomorrow, setPushingTomorrow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [focusPanelState, setFocusPanelState] = useState<{
    open: boolean;
    task: TaskWithSubtasks | null;
  }>({ open: false, task: null });
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? null : current));
    }, 3500);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!supabase) return;
    setError(null);

    const [tasksRes, subtasksRes, sessionsRes, pushRes] = await Promise.all([
      supabase
        .from('tasks')
        .select('*')
        .eq('user_id', session.user.id)
        .order('is_top_three', { ascending: false })
        .order('completed', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase.from('subtasks').select('*').eq('user_id', session.user.id),
      supabase
        .from('focus_sessions')
        .select('*')
        .eq('user_id', session.user.id)
        .order('started_at', { ascending: false })
        .limit(20),
      supabase
        .from('push_subscriptions')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(1),
    ]);

    if (tasksRes.error) {
      setError(tasksRes.error.message);
      setLoading(false);
      return;
    }

    const subtasksByTask = new Map<string, Subtask[]>();
    for (const sub of (subtasksRes.data ?? []) as Subtask[]) {
      const existing = subtasksByTask.get(sub.task_id) ?? [];
      existing.push(sub);
      subtasksByTask.set(sub.task_id, existing);
    }

    const combined: TaskWithSubtasks[] = ((tasksRes.data ?? []) as Task[]).map((task) => ({
      ...task,
      subtasks: subtasksByTask.get(task.id) ?? [],
    }));

    setTasks(combined);
    setFocusSessions((sessionsRes.data ?? []) as FocusSession[]);
    setPushSubscription(((pushRes.data ?? []) as PushSubscriptionRow[])[0] ?? null);
    setLoading(false);
  }, [session.user.id]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const dayTasks = useMemo(() => {
    return tasks.filter(
      (task) =>
        task.bucket !== 'someday' &&
        (task.scheduled_date === selectedDate ||
          (task.scheduled_date === null && selectedDate === getTodayIsoDate())),
    );
  }, [tasks, selectedDate]);

  const somedayTasks = useMemo(() => {
    return tasks.filter((task) => task.bucket === 'someday');
  }, [tasks]);

  const activeSomedayCount = useMemo(
    () => somedayTasks.filter((t) => !t.completed).length,
    [somedayTasks],
  );

  const topThreeTasks = useMemo(
    () => dayTasks.filter((task) => task.is_top_three),
    [dayTasks],
  );

  const activeTopThreeCount = useMemo(
    () => dayTasks.filter((task) => task.is_top_three && !task.completed).length,
    [dayTasks],
  );

  const focusStreak = useMemo(() => {
    let count = 0;
    for (const s of focusSessions) {
      if (s.completed && s.tab_leaves <= 2) {
        count += 1;
      } else {
        break;
      }
    }
    return count;
  }, [focusSessions]);

  const dayStats = useMemo(() => {
    const total = dayTasks.length;
    const completed = dayTasks.filter((t) => t.completed).length;
    const totalPlannedMinutes = dayTasks
      .filter((t) => t.duration_minutes)
      .reduce((acc, t) => acc + (t.duration_minutes ?? 0), 0);
    const remainingMinutes = dayTasks
      .filter((t) => !t.completed && t.duration_minutes)
      .reduce((acc, t) => acc + (t.duration_minutes ?? 0), 0);

    const focusedTodayMinutes = focusSessions
      .filter((s) => s.started_at.slice(0, 10) === selectedDate)
      .reduce((acc, s) => acc + s.actual_minutes, 0);

    return { total, completed, totalPlannedMinutes, remainingMinutes, focusedTodayMinutes };
  }, [dayTasks, focusSessions, selectedDate]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  );

  const handleQuickAdd = async (draft: TaskDraft) => {
    if (!supabase) return;
    setError(null);

    const { error: insertError } = await supabase.from('tasks').insert({
      user_id: session.user.id,
      ...draft,
      completed: false,
    });

    if (insertError) {
      setError(insertError.message);
      return;
    }

    await loadWorkspaceData();
  };

  const handleSaveTask = async (draft: TaskDraft, taskId: string) => {
    if (!supabase) return;

    const { error: updateError } = await supabase
      .from('tasks')
      .update({
        title: draft.title,
        notes: draft.notes,
        bucket: draft.bucket,
        priority: draft.priority,
        is_top_three: draft.is_top_three,
        duration_minutes: draft.duration_minutes,
        scheduled_date: draft.scheduled_date,
        reminder_at: draft.reminder_at,
        recurrence: draft.recurrence,
      })
      .eq('id', taskId)
      .eq('user_id', session.user.id);

    if (updateError) throw new Error(updateError.message);
    await loadWorkspaceData();
  };

  const handleToggleComplete = async (task: TaskWithSubtasks) => {
    if (!supabase) return;
    const nextCompleted = !task.completed;

    const { error: updateError } = await supabase
      .from('tasks')
      .update({ completed: nextCompleted })
      .eq('id', task.id)
      .eq('user_id', session.user.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    if (nextCompleted && task.recurrence !== 'none') {
      const baseDate = task.scheduled_date || selectedDate || getTodayIsoDate();
      const offsetDays = task.recurrence === 'daily' ? 1 : 7;
      const nextDate = shiftIsoDate(baseDate, offsetDays);
      const nextReminder = shiftIsoTimestamp(task.reminder_at, offsetDays);

      await supabase.from('tasks').insert({
        user_id: session.user.id,
        title: task.title,
        notes: task.notes,
        bucket: task.bucket,
        priority: task.priority,
        is_top_three: false,
        duration_minutes: task.duration_minutes,
        scheduled_date: nextDate,
        reminder_at: nextReminder,
        recurrence: task.recurrence,
        completed: false,
      });

      showNotice(
        `Scheduled next ${task.recurrence} occurrence for ${formatDisplayDate(nextDate)}.`,
      );
    }

    await loadWorkspaceData();
  };

  const handleToggleTopThree = async (task: TaskWithSubtasks) => {
    if (!supabase) return;
    if (!task.is_top_three && activeTopThreeCount >= 3) {
      setError('Top 3 Priorities already has 3 active tasks for this day.');
      return;
    }

    const { error: updateError } = await supabase
      .from('tasks')
      .update({ is_top_three: !task.is_top_three })
      .eq('id', task.id)
      .eq('user_id', session.user.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    await loadWorkspaceData();
  };

  const handleMoveBucket = async (taskId: string, bucket: TaskBucket) => {
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from('tasks')
      .update({ bucket })
      .eq('id', taskId)
      .eq('user_id', session.user.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    await loadWorkspaceData();
  };

  const handlePushUnfinishedToTomorrow = async () => {
    if (!supabase) return;
    const unfinishedIds = dayTasks.filter((t) => !t.completed).map((t) => t.id);
    if (unfinishedIds.length === 0) return;

    const nextDate = shiftIsoDate(selectedDate, 1);
    setPushingTomorrow(true);
    setError(null);

    const { error: updateError } = await supabase
      .from('tasks')
      .update({ scheduled_date: nextDate, is_top_three: false })
      .in('id', unfinishedIds)
      .eq('user_id', session.user.id);

    setPushingTomorrow(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }

    showNotice(
      `Moved ${unfinishedIds.length} unfinished ${
        unfinishedIds.length === 1 ? 'task' : 'tasks'
      } to ${formatDisplayDate(nextDate)}.`,
    );
    await loadWorkspaceData();
  };

  const handleMoveSomedayToToday = async (task: TaskWithSubtasks) => {
    if (!supabase) return;
    const today = getTodayIsoDate();

    const { error: updateError } = await supabase
      .from('tasks')
      .update({ bucket: 'anytime', scheduled_date: today })
      .eq('id', task.id)
      .eq('user_id', session.user.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSelectedDate(today);
    showNotice(`Moved "${task.title}" to Today (Anytime).`);
    await loadWorkspaceData();
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!supabase) return;
    const { error: deleteError } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId)
      .eq('user_id', session.user.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    await loadWorkspaceData();
  };

  const handleAddSubtask = async (taskId: string, title: string) => {
    if (!supabase) return;
    const { error: insertError } = await supabase.from('subtasks').insert({
      task_id: taskId,
      user_id: session.user.id,
      title,
      completed: false,
    });
    if (insertError) {
      setError(insertError.message);
      return;
    }
    await loadWorkspaceData();
  };

  const handleToggleSubtask = async (subtaskId: string, completed: boolean) => {
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from('subtasks')
      .update({ completed })
      .eq('id', subtaskId)
      .eq('user_id', session.user.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    await loadWorkspaceData();
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    if (!supabase) return;
    const { error: deleteError } = await supabase
      .from('subtasks')
      .delete()
      .eq('id', subtaskId)
      .eq('user_id', session.user.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    await loadWorkspaceData();
  };

  const handleLogFocusSession = async (payload: {
    task_id: string | null;
    planned_minutes: number;
    actual_minutes: number;
    tab_leaves: number;
    completed: boolean;
    started_at: string;
    ended_at: string;
  }) => {
    if (!supabase) return;
    const { error: insertError } = await supabase.from('focus_sessions').insert({
      user_id: session.user.id,
      ...payload,
    });
    if (insertError) {
      setError(insertError.message);
      return;
    }
    await loadWorkspaceData();
  };

  const handleSavePushSubscription = async (payload: {
    endpoint: string;
    p256dh: string;
    auth: string;
    morning_brief_time: string;
    evening_wrap_time: string;
  }) => {
    if (!supabase) return;
    const { error: upsertError } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: session.user.id,
        ...payload,
      },
      { onConflict: 'user_id,endpoint' },
    );
    if (upsertError) throw new Error(upsertError.message);
    await loadWorkspaceData();
  };

  const handleUpdatePushTimes = async (
    id: string,
    morningTime: string,
    eveningTime: string,
  ) => {
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from('push_subscriptions')
      .update({
        morning_brief_time: morningTime,
        evening_wrap_time: eveningTime,
      })
      .eq('id', id)
      .eq('user_id', session.user.id);
    if (updateError) throw new Error(updateError.message);
    await loadWorkspaceData();
  };

  const handleDeletePushSubscription = async (id: string) => {
    if (!supabase) return;
    const { error: deleteError } = await supabase
      .from('push_subscriptions')
      .delete()
      .eq('id', id)
      .eq('user_id', session.user.id);
    if (deleteError) throw new Error(deleteError.message);
    await loadWorkspaceData();
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return (
    <div className="relative min-h-screen bg-stone-50 text-slate-900 dark:bg-[#070913] dark:text-slate-100 transition-colors">
      {/* Ambient Radial Aurora Glow Behind Header */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(99,102,241,0.16),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(99,102,241,0.28),rgba(139,92,246,0.12)_45%,transparent_75%)]"
      />

      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-stone-50/75 dark:border-white/10 dark:bg-[#070913]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/12 text-indigo-600 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.4)] dark:text-indigo-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                DayFlow
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[140px] sm:max-w-[200px]">
                {session.user.email}
              </p>
            </div>
          </div>

          {/* Desktop Tab Switcher (mobile uses native bottom bar) */}
          <nav
            aria-label="Primary view"
            className="hidden sm:flex items-center rounded-xl border border-stone-200/90 bg-white/80 p-1 backdrop-blur-md dark:border-white/10 dark:bg-white/5"
          >
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                activeTab === 'today'
                  ? 'bg-indigo-600 text-white shadow-xs dark:bg-white/15 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('someday')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                activeTab === 'someday'
                  ? 'bg-indigo-600 text-white shadow-xs dark:bg-white/15 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Someday</span>
              {activeSomedayCount > 0 && (
                <span className="rounded-full bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
                  {activeSomedayCount}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-1.5">
            {activeTab === 'today' && (
              <div className="hidden md:flex items-center gap-0.5 rounded-xl border border-stone-200/90 bg-white/80 p-0.5 dark:border-white/10 dark:bg-white/5">
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-white/10"
                  aria-label="Previous day"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(getTodayIsoDate())}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-stone-100 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  {formatDisplayDate(selectedDate)}
                </button>
                <label className="relative flex items-center cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-white/10">
                  <Calendar className="h-3.5 w-3.5" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                    aria-label="Select date"
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-white/10"
                  aria-label="Next day"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setFocusPanelState({ open: true, task: null })}
              title="Open Focus Mode"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-indigo-300/70 bg-indigo-50/90 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25 transition-colors"
            >
              <Timer className="h-3.5 w-3.5" />
              Focus
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              title="Notifications & Briefs"
              className="hidden sm:inline-flex rounded-xl border border-stone-200/90 bg-white/80 p-2 text-slate-600 hover:bg-stone-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 transition-colors"
            >
              <Bell
                className={`h-4 w-4 ${
                  pushSubscription ? 'text-emerald-600 dark:text-emerald-400' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-xl border border-stone-200/90 bg-white/80 p-2 text-slate-600 hover:bg-stone-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              title="Sign out"
              className="rounded-xl border border-stone-200/90 bg-white/80 p-2 text-slate-600 hover:bg-stone-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-5 pb-28 sm:px-6 sm:pb-12 space-y-5">
        {/* Mobile Date Switcher */}
        {activeTab === 'today' && (
          <div className="flex md:hidden items-center justify-between rounded-2xl border border-stone-200/90 bg-white/80 backdrop-blur-md px-2 py-1.5 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
              className="rounded-xl p-1.5 text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-white/10"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate(getTodayIsoDate())}
                className="text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {formatDisplayDate(selectedDate)}
              </button>
              <label className="cursor-pointer text-slate-400 hover:text-indigo-500">
                <Calendar className="h-3.5 w-3.5" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  aria-label="Select date"
                  className="sr-only"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
              className="rounded-xl p-1.5 text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-white/10"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between rounded-2xl border border-rose-500/30 bg-rose-500/10 backdrop-blur-md px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="ml-4 font-medium hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {notice && (
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 backdrop-blur-md px-4 py-2.5 text-xs text-indigo-700 dark:text-indigo-200">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
            <p className="mt-3 text-xs">Loading your DayFlow workspace...</p>
          </div>
        ) : activeTab === 'today' ? (
          <>
            <SummaryBar
              selectedDate={selectedDate}
              totalCount={dayStats.total}
              completedCount={dayStats.completed}
              totalPlannedMinutes={dayStats.totalPlannedMinutes}
              remainingMinutes={dayStats.remainingMinutes}
              focusedMinutes={dayStats.focusedTodayMinutes}
              focusStreak={focusStreak}
              pushingTomorrow={pushingTomorrow}
              onPushUnfinishedToTomorrow={handlePushUnfinishedToTomorrow}
              onOpenFocus={() => setFocusPanelState({ open: true, task: null })}
            />

            <TopThreeSection
              tasks={topThreeTasks}
              onToggleComplete={handleToggleComplete}
              onUnpin={handleToggleTopThree}
              onSelectTask={(task) => setSelectedTaskId(task.id)}
              onStartFocus={(task) => setFocusPanelState({ open: true, task })}
            />

            <QuickAddBar selectedDate={selectedDate} mode="today" onAdd={handleQuickAdd} />

            <div className="space-y-4">
              {DAILY_BUCKETS.map((bucketMeta) => {
                const bucketTasks = dayTasks.filter((t) => t.bucket === bucketMeta.key);
                return (
                  <BucketSection
                    key={bucketMeta.key}
                    title={bucketMeta.label}
                    subtitle={bucketMeta.subtitle}
                    icon={bucketMeta.icon}
                    theme={bucketMeta.theme}
                    tasks={bucketTasks}
                    canPinTopThree={activeTopThreeCount < 3}
                    defaultOpen={true}
                    onToggleComplete={handleToggleComplete}
                    onToggleTopThree={handleToggleTopThree}
                    onMoveBucket={handleMoveBucket}
                    onSelectTask={(task) => setSelectedTaskId(task.id)}
                    onStartFocus={(task) => setFocusPanelState({ open: true, task })}
                  />
                );
              })}
            </div>
          </>
        ) : (
          <>
            <QuickAddBar selectedDate={selectedDate} mode="someday" onAdd={handleQuickAdd} />

            <SomedayView
              tasks={somedayTasks}
              onToggleComplete={handleToggleComplete}
              onMoveToToday={handleMoveSomedayToToday}
              onSelectTask={(task) => setSelectedTaskId(task.id)}
            />
          </>
        )}
      </main>

      {/* Native-App Frosted-Glass Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-stone-200/80 bg-white/80 backdrop-blur-xl shadow-[0_-8px_30px_-15px_rgba(15,23,42,0.18)] dark:border-white/10 dark:bg-[#090d1b]/85 dark:shadow-[0_-12px_36px_-12px_rgba(0,0,0,0.8)] px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition-colors ${
              activeTab === 'today'
                ? 'text-indigo-600 bg-indigo-50/90 dark:text-indigo-300 dark:bg-white/10'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Home className="h-4.5 w-4.5" />
            <span>Today</span>
          </button>

          <button
            type="button"
            onClick={() => setFocusPanelState({ open: true, task: null })}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300 transition-colors"
          >
            <Timer className="h-4.5 w-4.5" />
            <span>Focus</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('someday')}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition-colors ${
              activeTab === 'someday'
                ? 'text-indigo-600 bg-indigo-50/90 dark:text-indigo-300 dark:bg-white/10'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Lightbulb className="h-4.5 w-4.5" />
            <span>Someday</span>
            {activeSomedayCount > 0 && (
              <span className="absolute right-4 top-1 rounded-full bg-purple-500 px-1.5 text-[9px] font-semibold text-white tabular-nums">
                {activeSomedayCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            className="relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300 transition-colors"
          >
            <Settings className="h-4.5 w-4.5" />
            <span>Settings</span>
            {pushSubscription && (
              <span className="absolute right-5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
        </div>
      </nav>

      {selectedTask && (
        <TaskDrawer
          task={selectedTask}
          topThreeCount={activeTopThreeCount}
          onClose={() => setSelectedTaskId(null)}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
          onStartFocus={(task) => setFocusPanelState({ open: true, task })}
          onAddSubtask={handleAddSubtask}
          onToggleSubtask={handleToggleSubtask}
          onDeleteSubtask={handleDeleteSubtask}
        />
      )}

      {focusPanelState.open && (
        <FocusTimerPanel
          task={focusPanelState.task}
          availableTasks={dayTasks.filter((t) => !t.completed)}
          recentSessions={focusSessions}
          onClose={() => setFocusPanelState({ open: false, task: null })}
          onLogSession={handleLogFocusSession}
        />
      )}

      {notificationsOpen && (
        <NotificationSettingsModal
          subscription={pushSubscription}
          onClose={() => setNotificationsOpen(false)}
          onSaveSubscription={handleSavePushSubscription}
          onUpdateTimes={handleUpdatePushTimes}
          onDeleteSubscription={handleDeletePushSubscription}
        />
      )}
    </div>
  );
}
