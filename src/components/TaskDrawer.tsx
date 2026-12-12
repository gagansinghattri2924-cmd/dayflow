import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  Play,
  Plus,
  Repeat,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  TaskBucket,
  TaskDraft,
  TaskPriority,
  TaskRecurrence,
  TaskWithSubtasks,
} from '../types/database';
import {
  fromLocalDateTimeInputValue,
  getTodayIsoDate,
  toLocalDateTimeInputValue,
} from '../lib/date';

interface TaskDrawerProps {
  task: TaskWithSubtasks;
  topThreeCount: number;
  onClose: () => void;
  onSave: (draft: TaskDraft, taskId: string) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
  onStartFocus: (task: TaskWithSubtasks) => void;
  onAddSubtask: (taskId: string, title: string) => Promise<void>;
  onToggleSubtask: (subtaskId: string, completed: boolean) => Promise<void>;
  onDeleteSubtask: (subtaskId: string) => Promise<void>;
}

const BUCKET_OPTIONS: { value: TaskBucket; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'anytime', label: 'Anytime' },
  { value: 'someday', label: 'Someday' },
];

const DURATION_PRESETS = [15, 20, 45, 60];

function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>"')]+/gi);
  if (!matches) return [];
  return Array.from(new Set(matches));
}

export function TaskDrawer({
  task,
  topThreeCount,
  onClose,
  onSave,
  onDelete,
  onStartFocus,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}: TaskDrawerProps) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [bucket, setBucket] = useState<TaskBucket>(task.bucket);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [isTopThree, setIsTopThree] = useState<boolean>(task.is_top_three);
  const [durationMinutes, setDurationMinutes] = useState<string>(
    task.duration_minutes ? String(task.duration_minutes) : '',
  );
  const [scheduledDate, setScheduledDate] = useState<string>(task.scheduled_date ?? '');
  const [reminderLocal, setReminderLocal] = useState<string>(
    toLocalDateTimeInputValue(task.reminder_at),
  );
  const [recurrence, setRecurrence] = useState<TaskRecurrence>(task.recurrence);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTitle(task.title);
    setNotes(task.notes);
    setBucket(task.bucket);
    setPriority(task.priority);
    setIsTopThree(task.is_top_three);
    setDurationMinutes(task.duration_minutes ? String(task.duration_minutes) : '');
    setScheduledDate(task.scheduled_date ?? '');
    setReminderLocal(toLocalDateTimeInputValue(task.reminder_at));
    setRecurrence(task.recurrence);
  }, [task]);

  const detectedLinks = useMemo(() => extractUrls(notes), [notes]);
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const canToggleTopThree = isTopThree || topThreeCount < 3;

  const handleBucketChange = (nextBucket: TaskBucket) => {
    setBucket(nextBucket);
    if (nextBucket === 'someday') {
      setScheduledDate('');
      setIsTopThree(false);
    } else if (!scheduledDate) {
      setScheduledDate(getTodayIsoDate());
    }
  };

  const handleAddSubtask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed || addingSubtask) return;
    setAddingSubtask(true);
    try {
      await onAddSubtask(task.id, trimmed);
      setNewSubtaskTitle('');
    } finally {
      setAddingSubtask(false);
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Task title cannot be empty.');
      return;
    }

    const parsedDuration = durationMinutes.trim() ? Number(durationMinutes) : null;
    if (parsedDuration !== null && (!Number.isInteger(parsedDuration) || parsedDuration <= 0)) {
      setError('Duration must be a positive whole number of minutes.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          title: trimmedTitle,
          notes: notes.trim(),
          bucket,
          priority,
          is_top_three: isTopThree,
          duration_minutes: parsedDuration,
          scheduled_date: scheduledDate || null,
          reminder_at: fromLocalDateTimeInputValue(reminderLocal),
          recurrence,
        },
        task.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save task.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-slate-950/50 backdrop-blur-xs">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full sm:max-w-lg max-h-[90vh] sm:max-h-full flex flex-col rounded-t-2xl sm:rounded-none sm:border-l border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Task Details
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!task.completed && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartFocus(task);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25 transition-colors"
              >
                <Play className="h-3.5 w-3.5" />
                Focus
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await onDelete(task.id);
                onClose();
              }}
              aria-label="Delete task"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-base font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-950"
            />
          </div>

          {/* Subtasks Checklist */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Subtasks
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {completedSubtasks}/{task.subtasks.length} done
              </span>
            </div>

            {task.subtasks.length > 0 && (
              <div className="space-y-1.5">
                {task.subtasks.map((subtask) => (
                  <div
                    key={subtask.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2 border border-stone-200/80 dark:bg-slate-900/80 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => void onToggleSubtask(subtask.id, !subtask.completed)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          subtask.completed
                            ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                            : 'border-stone-300 bg-white dark:border-slate-600 dark:bg-slate-950'
                        }`}
                      >
                        {subtask.completed && <Check className="h-2.5 w-2.5 stroke-[2.5]" />}
                      </span>
                      <span
                        className={`text-xs break-words ${
                          subtask.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {subtask.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteSubtask(subtask.id)}
                      aria-label="Delete subtask"
                      className="text-slate-400 hover:text-rose-500 p-1 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddSubtask(e as unknown as FormEvent<HTMLFormElement>);
                  }
                }}
                placeholder="Add a subtask..."
                className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                disabled={addingSubtask || !newSubtaskTitle.trim()}
                onClick={(e) =>
                  void handleAddSubtask(e as unknown as FormEvent<HTMLFormElement>)
                }
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* Notes & Links */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Notes &amp; Links
            </label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write thoughts, context, or paste URLs..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950 resize-y"
            />
            {detectedLinks.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {detectedLinks.map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20 max-w-full"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span className="truncate max-w-[240px]">{url}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Bucket & Priority */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Time / Energy Bucket
              </label>
              <div className="grid grid-cols-5 gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-slate-800 dark:bg-slate-950/70">
                {BUCKET_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleBucketChange(option.value)}
                    className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                      bucket === option.value
                        ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-800 dark:text-indigo-300'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Priority
                </label>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-slate-800 dark:bg-slate-950/70">
                  {(['high', 'medium', 'low'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setPriority(level)}
                      className={`rounded-lg py-1.5 text-xs font-medium capitalize transition-colors ${
                        priority === level
                          ? level === 'high'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-200'
                            : level === 'medium'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-200'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Estimated Duration
                </label>
                <div className="flex items-center gap-1.5">
                  {DURATION_PRESETS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        setDurationMinutes((prev) => (prev === String(mins) ? '' : String(mins)))
                      }
                      className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                        durationMinutes === String(mins)
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                          : 'border-stone-200 bg-stone-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Scheduled Date
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-white"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  <Repeat className="h-3.5 w-3.5" />
                  Recurrence
                </label>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-white"
                >
                  <option value="none">None</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                <Bell className="h-3.5 w-3.5" />
                Reminder
              </label>
              <input
                type="datetime-local"
                value={reminderLocal}
                onChange={(e) => setReminderLocal(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-white"
              />
            </div>

            {bucket !== 'someday' && (
              <label className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Star
                    className={`h-4 w-4 ${
                      isTopThree ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      Pin to Top 3 Priorities
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {canToggleTopThree
                        ? `${topThreeCount}/3 pinned`
                        : 'Top 3 slots are full for this day'}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isTopThree}
                  disabled={!canToggleTopThree}
                  onChange={(e) => setIsTopThree(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-indigo-600 focus:ring-indigo-500/30 disabled:opacity-40"
                />
              </label>
            )}
          </div>

          <div className="sticky bottom-0 flex items-center justify-end gap-2.5 pt-3 pb-1 bg-white dark:bg-slate-900 border-t border-stone-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-stone-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
