import { useEffect, useRef, useState, type FocusEvent, type FormEvent } from 'react';
import { Bell, Clock, Loader2, Plus, Repeat, X } from 'lucide-react';
import { combineDateAndTimeToIso, getTodayIsoDate } from '../lib/date';
import type { TaskBucket, TaskDraft, TaskPriority, TaskRecurrence } from '../types/database';

interface QuickAddBarProps {
  selectedDate: string;
  mode: 'today' | 'someday';
  defaultBucket?: Exclude<TaskBucket, 'someday'>;
  onAdd: (draft: TaskDraft) => Promise<void>;
}

const DURATION_PRESETS = [15, 20, 45, 60] as const;

const BUCKET_PILLS: { value: Exclude<TaskBucket, 'someday'>; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'anytime', label: 'Anytime' },
];

const PRIORITY_PILLS: { value: TaskPriority; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Med' },
  { value: 'low', label: 'Low' },
];

export function QuickAddBar({
  selectedDate,
  mode,
  defaultBucket = 'anytime',
  onAdd,
}: QuickAddBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [bucket, setBucket] = useState<Exclude<TaskBucket, 'someday'>>(defaultBucket);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [duration, setDuration] = useState<number | null>(null);
  const [reminderTime, setReminderTime] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setBucket(defaultBucket);
  }, [defaultBucket]);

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

  const handleContainerBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      if (!title.trim() && !duration && !reminderTime && recurrence === 'none') {
        setExpanded(false);
      }
    }
  };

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
      onFocus={() => setExpanded(true)}
      onBlur={handleContainerBlur}
      className="rounded-2xl border border-stone-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/70 transition-colors"
    >
      <div className="flex items-center gap-2 px-3.5 py-2.5">
        <Plus className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
        <input
          ref={inputRef}
          type="text"
          value={title}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setExpanded(false);
              e.currentTarget.blur();
            }
          }}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={mode === 'someday' ? '+ Add to inbox...' : '+ Add a task...'}
          className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        {(expanded || title.trim()) && (
          <button
            type="submit"
            disabled={submitting || !title.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40 transition-colors"
          >
            {submitting && <Loader2 className="h-3 w-3 animate-spin" />}
            Add
          </button>
        )}
      </div>

      {expanded && (
        <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 px-3.5 py-2.5 text-[11px] dark:border-slate-800/80">
          {mode === 'today' && (
            <div className="inline-flex items-center rounded-lg bg-stone-100 p-0.5 dark:bg-slate-950">
              {BUCKET_PILLS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setBucket(item.value)}
                  className={`rounded-md px-2 py-1 font-medium transition-colors ${
                    bucket === item.value
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex items-center rounded-lg bg-stone-100 p-0.5 dark:bg-slate-950">
            {PRIORITY_PILLS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setPriority(item.value)}
                className={`rounded-md px-2 py-1 font-medium transition-colors ${
                  priority === item.value
                    ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-800 dark:text-indigo-300'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-1.5 py-0.5 dark:bg-slate-950 tabular-nums">
            <Clock className="h-3 w-3 text-slate-400 ml-0.5" />
            {DURATION_PRESETS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDuration((prev) => (prev === mins ? null : mins))}
                className={`rounded-md px-1.5 py-0.5 font-medium transition-colors ${
                  duration === mins
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>

          {mode === 'today' && (
            <>
              <label className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-slate-600 dark:bg-slate-950 dark:text-slate-300 tabular-nums">
                <Bell className="h-3 w-3 text-slate-400 shrink-0" />
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  aria-label="Reminder time"
                  className="bg-transparent text-[11px] focus:outline-none w-[72px]"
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

              <div className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-1.5 py-0.5 dark:bg-slate-950">
                <Repeat className="h-3 w-3 text-slate-400 ml-0.5" />
                {(['none', 'daily', 'weekly'] as const).map((rec) => (
                  <button
                    key={rec}
                    type="button"
                    onClick={() => setRecurrence(rec)}
                    className={`rounded-md px-1.5 py-0.5 font-medium capitalize transition-colors ${
                      recurrence === rec
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {rec === 'none' ? 'Once' : rec}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </form>
  );
}
