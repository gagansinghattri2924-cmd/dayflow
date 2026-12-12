export type TaskBucket = 'morning' | 'afternoon' | 'evening' | 'anytime' | 'someday';
export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskRecurrence = 'none' | 'daily' | 'weekly';

export interface Task {
  id: string;
  user_id: string;
  title: string;
  notes: string;
  bucket: TaskBucket;
  priority: TaskPriority;
  is_top_three: boolean;
  duration_minutes: number | null;
  scheduled_date: string | null;
  reminder_at: string | null;
  recurrence: TaskRecurrence;
  completed: boolean;
  created_at: string;
}

export interface Subtask {
  id: string;
  task_id: string;
  user_id: string;
  title: string;
  completed: boolean;
}

export interface TaskWithSubtasks extends Task {
  subtasks: Subtask[];
}

export interface FocusSession {
  id: string;
  user_id: string;
  task_id: string | null;
  planned_minutes: number;
  actual_minutes: number;
  tab_leaves: number;
  completed: boolean;
  started_at: string;
  ended_at: string | null;
}

export interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  morning_brief_time: string;
  evening_wrap_time: string;
  created_at: string;
}

export interface TaskDraft {
  title: string;
  notes: string;
  bucket: TaskBucket;
  priority: TaskPriority;
  is_top_three: boolean;
  duration_minutes: number | null;
  scheduled_date: string | null;
  reminder_at: string | null;
  recurrence: TaskRecurrence;
}
