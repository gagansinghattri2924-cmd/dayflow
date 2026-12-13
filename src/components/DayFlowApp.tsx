import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  BarChart3,
  CheckCircle2,
  Inbox,
  Loader2,
  Settings,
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
import { BucketSection } from './BucketSection';
import { TaskDrawer } from './TaskDrawer';
import { SomedayView } from './SomedayView';
import { ProgressView } from './ProgressView';
import { FocusTimerPanel } from './FocusTimerPanel';
import { NotificationSettingsModal } from './NotificationSettingsModal';

interface DayFlowAppProps {
  session: Session;
}

type PrimaryTab = 'today' | 'progress' | 'inbox';
type BucketFilter = 'all' | Exclude<TaskBucket, 'someday'>;

const BUCKET_OPTIONS: { key: Exclude<TaskBucket, 'someday'>; label: string }[] = [
  { key: 'morning', label: 'Morning' },
  { key: 'afternoon', label: 'Afternoon' },
  { key: 'evening', label: 'Evening' },
  { key: 'anytime', label: 'Anytime' },
];

const FILTER_PILLS: { key: BucketFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'morning', label: 'Morning' },
  { key: 'afternoon', label: 'Afternoon' },
  { key: 'evening', label: 'Evening' },
  { key: 'anytime', label: 'Anytime' },
];

export function DayFlowApp({ session }: DayFlowAppProps) {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<PrimaryTab>('today');
  const [bucketFilter, setBucketFilter] = useState<BucketFilter>('all');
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
  const [settingsOpen, setSettingsOpen] = useState(false);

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

  const inboxTasks = useMemo(() => {
    return tasks.filter((task) => task.bucket === 'someday');
  }, [tasks]);

  const activeInboxCount = useMemo(
    () => inboxTasks.filter((t) => !t.completed).length,
    [inboxTasks],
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
    return { total, completed };
  }, [dayTasks]);

  const visibleBuckets = useMemo(() => {
    if (bucketFilter === 'all') {
      return BUCKET_OPTIONS.map((b) => ({
        ...b,
        tasks: dayTasks.filter((t) => t.bucket === b.key),
      })).filter((b) => b.tasks.length > 0);
    }

    const match = BUCKET_OPTIONS.find((b) => b.key === bucketFilter);
    if (!match) return [];
    return [
      {
        ...match,
        tasks: dayTasks.filter((t) => t.bucket === match.key),
      },
    ];
  }, [bucketFilter, dayTasks]);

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
    showNotice(`Moved "${task.title}" to Today.`);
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
    <div className="min-h-screen bg-stone-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Calm Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-stone-50/90 dark:border-slate-800/80 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            DayFlow
          </span>

          {/* Desktop 4-Tab Navigation: Today · Focus · Progress · Inbox */}
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
          >
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'today' && !focusPanelState.open
                  ? 'bg-stone-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => setFocusPanelState({ open: true, task: null })}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                focusPanelState.open
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Focus
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('progress')}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'progress' && !focusPanelState.open
                  ? 'bg-stone-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Progress
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('inbox')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'inbox' && !focusPanelState.open
                  ? 'bg-stone-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span>Inbox</span>
              {activeInboxCount > 0 && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                  {activeInboxCount}
                </span>
              )}
            </button>
          </nav>

          {/* Small Top-Right Settings Gear Icon */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings and notifications"
            title="Settings & Notifications"
            className="relative rounded-lg p-1.5 text-slate-500 hover:bg-stone-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
          >
            <Settings className="h-4 w-4" />
            {pushSubscription && (
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
        </div>
      </header>

      {/* Single-Column Centered Content */}
      <main className="mx-auto max-w-2xl px-4 py-7 pb-28 sm:px-6 sm:pb-14 space-y-6">
        {error && (
          <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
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
          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 px-4 py-2.5 text-xs text-indigo-700 dark:text-indigo-200">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
          </div>
        ) : activeTab === 'today' ? (
          <>
            <SummaryBar
              selectedDate={selectedDate}
              totalCount={dayStats.total}
              completedCount={dayStats.completed}
              focusStreak={focusStreak}
              pushingTomorrow={pushingTomorrow}
              onChangeDate={setSelectedDate}
              onStepDate={(offset) => setSelectedDate((d) => shiftIsoDate(d, offset))}
              onResetToday={() => setSelectedDate(getTodayIsoDate())}
              onPushUnfinishedToTomorrow={handlePushUnfinishedToTomorrow}
            />

            <QuickAddBar
              selectedDate={selectedDate}
              mode="today"
              defaultBucket={bucketFilter === 'all' ? 'anytime' : bucketFilter}
              onAdd={handleQuickAdd}
            />

            <TopThreeSection
              tasks={topThreeTasks}
              onToggleComplete={handleToggleComplete}
              onSelectTask={(task) => setSelectedTaskId(task.id)}
            />

            {/* Segmented Pill Filter: All · Morning · Afternoon · Evening · Anytime */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {FILTER_PILLS.map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setBucketFilter(pill.key)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    bucketFilter === pill.key
                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                      : 'text-slate-500 hover:bg-stone-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {visibleBuckets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-200 py-10 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
                Nothing scheduled for {formatDisplayDate(selectedDate).toLowerCase()}.
              </div>
            ) : (
              <div className="space-y-5">
                {visibleBuckets.map((bucket) => (
                  <BucketSection
                    key={bucket.key}
                    title={bucket.label}
                    tasks={bucket.tasks}
                    onToggleComplete={handleToggleComplete}
                    onSelectTask={(task) => setSelectedTaskId(task.id)}
                  />
                ))}
              </div>
            )}
          </>
        ) : activeTab === 'progress' ? (
          <ProgressView tasks={tasks} />
        ) : (
          <>
            <QuickAddBar selectedDate={selectedDate} mode="someday" onAdd={handleQuickAdd} />

            <SomedayView
              tasks={inboxTasks}
              onToggleComplete={handleToggleComplete}
              onMoveToToday={handleMoveSomedayToToday}
              onSelectTask={(task) => setSelectedTaskId(task.id)}
            />
          </>
        )}
      </main>

      {/* Mobile 4-Tab Bottom Navigation: Today · Focus · Progress · Inbox */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-stone-200/80 bg-white/90 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/90 px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
              activeTab === 'today' && !focusPanelState.open
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <CheckCircle2 className="h-4.5 w-4.5" />
            <span>Today</span>
          </button>

          <button
            type="button"
            onClick={() => setFocusPanelState({ open: true, task: null })}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
              focusPanelState.open
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Timer className="h-4.5 w-4.5" />
            <span>Focus</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('progress')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
              activeTab === 'progress' && !focusPanelState.open
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <BarChart3 className="h-4.5 w-4.5" />
            <span>Progress</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
              activeTab === 'inbox' && !focusPanelState.open
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Inbox className="h-4.5 w-4.5" />
            <span>Inbox</span>
            {activeInboxCount > 0 && (
              <span className="absolute right-4 top-1 text-[9px] font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {activeInboxCount}
              </span>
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

      {settingsOpen && (
        <NotificationSettingsModal
          userEmail={session.user.email}
          theme={theme}
          onToggleTheme={toggleTheme}
          onSignOut={handleSignOut}
          subscription={pushSubscription}
          onClose={() => setSettingsOpen(false)}
          onSaveSubscription={handleSavePushSubscription}
          onUpdateTimes={handleUpdatePushTimes}
          onDeleteSubscription={handleDeletePushSubscription}
        />
      )}
    </div>
  );
}
