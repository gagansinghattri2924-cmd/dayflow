import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bell, Clock, Command, Loader2, Plus, Repeat, X } from 'lucide-react';
import { combineDateAndTimeToIso, getTodayIsoDate } from '../lib/date';
import type { TaskBucket, TaskDraft, TaskPriority, TaskRecurrence } from '../types/database';

interface QuickAddBarProps {
  selectedDate: string;
  mode: 'today' | 'someday';
  onAdd: (draft: TaskDraft) => Promise<void>;
}

const DURATION_PRESETS = [15, 20, 45, 60] as const;

const BUCKET_PILLS: { value: Exclude<TaskBucket, 'someday'>; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'anytime', label: 'Anytime' },
];

const PRIORITY_PILLS: { value: TaskPriority; label: string; activeClass: string }[] = [
  {
    value: 'high',
    label: 'High',
    activeClass:
      'border-rose-400/50 bg-rose-500/15 text-rose-700 shadow-[0_0_12px_-3px_rgba(244,63,94,0.45)] dark:text-rose-200',
  },
  {
    value: 'medium',
    label: 'Med',
    activeClass:
      'border-amber-400/50 bg-amber-500/15 text-amber-700 shadow-[0_0_12px_-3px_rgba(245,158,11,0.4)] dark:text-amber-200',
  },
  {
    value: 'low',
    label: 'Low',
    activeClass:
      'border-emerald-400/50 bg-emerald-500/15 text-emerald-700 shadow-[0_0_12px_-3px_rgba(16,185,129,0.4)] dark:text-emerald-200',
  },
];

export function QuickAddBar({ selectedDate, mode, onAdd }: QuickAddBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [focused, setFocused] = useState(false);
  const [bucket, setBucket] = useState<Exclude<TaskBucket, 'someday'>>('anytime');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [duration, setDuration] = useState<number | null>(null);
  const [reminderTime, setReminderTime] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [submitting, setSubmitting] = useState(false);

  // Global "/" shortcut to focus the Spotlight/Raycast quick-add bar
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      const effectiveDate = mode === 'someday' ? null : selectedDate || getTodayIsoDate();
      const reminderAt =
        effectiveDate && reminderTime
          ? combineDateAndTimeToIso(effectiveDate, reminderTime)
          : null;

      await onAdd({
        title: trimmed,
        notes: '',
        bucket: mode === 'someday' ? 'someday' : bucket,
        priority,
        is_top_three: false,
        duration_minutes: duration,
        scheduled_date: effectiveDate,
        reminder_at: reminderAt,
        recurrence: mode === 'someday' ? 'none' : recurrence,
      });

      setTitle('');
      setDuration(null);
      setReminderTime('');
      setRecurrence('none');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-3xl border backdrop-blur-md p-3.5 sm:p-4 transition-all space-y-3 ${
        focused
          ? 'border-indigo-400/60 bg-white/95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_16px_40px_-16px_rgba(99,102,241,0.28)] dark:border-indigo-400/40 dark:bg-slate-900/85 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_20px_44px_-18px_rgba(99,102,241,0.35)]'
          : 'border-stone-200/85 bg-white/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.85),0_10px_28px_-16px_rgba(15,23,42,0.12)] dark:border-white/10 dark:bg-slate-900/60 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_16px_36px_-20px_rgba(0,0,0,0.6)]'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1 min-w-0 flex items-center">
          <Command className="pointer-events-none absolute left-3.5 h-4 w-4 text-indigo-500/80 dark:text-indigo-400/80" />
          <input
            ref={inputRef}
            type="text"
            value={title}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.currentTarget.blur();
              }
            }}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              mode === 'someday'
                ? 'Capture a Someday idea...'
                : 'Type a task and press Enter...'
            }
            className="w-full rounded-2xl border border-stone-200/80 bg-stone-50/90 pl-10 pr-12 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400/60 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-slate-950/65 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-950/90 transition-colors"
          />
          {!focused && !title && (
            <kbd className="pointer-events-none hidden sm:inline-flex absolute right-3 items-center justify-center rounded-md border border-stone-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 dark:border-white/10 dark:bg-white/5 dark:text-slate-500">
              /
            </kbd>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || !title.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-medium text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-500 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">Add</span>
        </button>
      </div>

      {/* Compact 1-tap chips for Bucket, Priority, Duration, Reminder, Recurrence */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {mode === 'today' && (
          <div className="inline-flex items-center rounded-xl border border-stone-200/90 bg-stone-100/70 p-0.5 dark:border-white/10 dark:bg-slate-950/60">
            {BUCKET_PILLS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setBucket(item.value)}
                className={`rounded-lg px-2.5 py-1 font-medium transition-all ${
                  bucket === item.value
                    ? 'bg-white text-indigo-600 shadow-2xs dark:bg-white/12 dark:text-indigo-200'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="inline-flex items-center rounded-xl border border-stone-200/90 bg-stone-100/70 p-0.5 dark:border-white/10 dark:bg-slate-950/60">
          {PRIORITY_PILLS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setPriority(item.value)}
              className={`rounded-lg border px-2 py-1 font-medium transition-all ${
                priority === item.value
                  ? item.activeClass
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200/90 bg-stone-100/70 px-1.5 py-0.5 dark:border-white/10 dark:bg-slate-950/60 tabular-nums">
          <Clock className="h-3 w-3 text-slate-400 ml-0.5" />
          {DURATION_PRESETS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setDuration((prev) => (prev === mins ? null : mins))}
              className={`rounded-lg px-1.5 py-0.5 font-medium transition-all ${
                duration === mins
                  ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>

        {mode === 'today' && (
          <>
            <label className="inline-flex items-center gap-1 rounded-xl border border-stone-200/90 bg-stone-100/70 px-2.5 py-1 text-slate-600 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-300 tabular-nums">
              <Bell className="h-3 w-3 text-indigo-500 dark:text-indigo-400 shrink-0" />
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                aria-label="Reminder time"
                className="bg-transparent text-[11px] focus:outline-none w-[74px]"
              />
              {reminderTime && (
                <button
                  type="button"
                  onClick={() => setReminderTime('')}
                  aria-label="Clear reminder time"
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </label>

            <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200/90 bg-stone-100/70 px-1.5 py-0.5 dark:border-white/10 dark:bg-slate-950/60">
              <Repeat className="h-3 w-3 text-slate-400 ml-0.5" />
              {(['none', 'daily', 'weekly'] as const).map((rec) => (
                <button
                  key={rec}
                  type="button"
                  onClick={() => setRecurrence(rec)}
                  className={`rounded-lg px-1.5 py-0.5 font-medium capitalize transition-all ${
                    recurrence === rec
                      ? 'bg-white text-indigo-600 shadow-2xs dark:bg-white/12 dark:text-indigo-200'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {rec === 'none' ? 'Once' : rec}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </form>
  );
}
