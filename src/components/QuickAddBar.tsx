import { useState, type FormEvent } from 'react';
import { Bell, Clock, Loader2, Plus, Repeat, X } from 'lucide-react';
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
      'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300',
  },
  {
    value: 'medium',
    label: 'Med',
    activeClass:
      'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
  {
    value: 'low',
    label: 'Low',
    activeClass:
      'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
];

export function QuickAddBar({ selectedDate, mode, onAdd }: QuickAddBarProps) {
  const [title, setTitle] = useState('');
  const [bucket, setBucket] = useState<Exclude<TaskBucket, 'someday'>>('anytime');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [duration, setDuration] = useState<number | null>(null);
  const [reminderTime, setReminderTime] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [submitting, setSubmitting] = useState(false);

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
      className="rounded-2xl border border-stone-200/90 bg-white dark:border-slate-800/90 dark:bg-slate-900/75 p-3.5 sm:p-4 shadow-xs space-y-3"
    >
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            mode === 'someday'
              ? 'Dump an idea or someday task...'
              : 'Quick add a task (press Enter)...'
          }
          className="flex-1 min-w-0 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-800 dark:bg-slate-950/80 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
        />
        <button
          type="submit"
          disabled={submitting || !title.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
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
          <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-slate-800 dark:bg-slate-950/70">
            {BUCKET_PILLS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setBucket(item.value)}
                className={`rounded-md px-2 py-1 font-medium transition-colors ${
                  bucket === item.value
                    ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-800 dark:text-indigo-300'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-slate-800 dark:bg-slate-950/70">
          {PRIORITY_PILLS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setPriority(item.value)}
              className={`rounded-md border px-2 py-1 font-medium transition-colors ${
                priority === item.value
                  ? item.activeClass
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-1.5 py-0.5 dark:border-slate-800 dark:bg-slate-950/70">
          <Clock className="h-3 w-3 text-slate-400 ml-0.5" />
          {DURATION_PRESETS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setDuration((prev) => (prev === mins ? null : mins))}
              className={`rounded-md px-1.5 py-0.5 font-medium transition-colors ${
                duration === mins
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>

        {mode === 'today' && (
          <>
            <label className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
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

            <div className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-1.5 py-0.5 dark:border-slate-800 dark:bg-slate-950/70">
              <Repeat className="h-3 w-3 text-slate-400 ml-0.5" />
              {(['none', 'daily', 'weekly'] as const).map((rec) => (
                <button
                  key={rec}
                  type="button"
                  onClick={() => setRecurrence(rec)}
                  className={`rounded-md px-1.5 py-0.5 font-medium capitalize transition-colors ${
                    recurrence === rec
                      ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-800 dark:text-indigo-300'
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
