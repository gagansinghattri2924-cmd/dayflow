-- DayFlow Supabase Schema
-- Run this in your Supabase SQL Editor to create tables, indexes, and RLS policies.

create extension if not exists pgcrypto;

-- 1. Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  notes text not null default '',
  bucket text not null default 'anytime' check (bucket in ('morning', 'afternoon', 'evening', 'anytime', 'someday')),
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  is_top_three boolean not null default false,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  scheduled_date date,
  reminder_at timestamptz,
  recurrence text not null default 'none' check (recurrence in ('none', 'daily', 'weekly')),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_date
  on public.tasks (user_id, scheduled_date, completed);

create index if not exists idx_tasks_user_bucket
  on public.tasks (user_id, bucket);

alter table public.tasks enable row level security;

create policy "Users can view their own tasks"
  on public.tasks for select
  using (user_id = auth.uid());

create policy "Users can insert their own tasks"
  on public.tasks for insert
  with check (user_id = auth.uid());

create policy "Users can update their own tasks"
  on public.tasks for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete their own tasks"
  on public.tasks for delete
  using (user_id = auth.uid());

-- 2. Subtasks
create table if not exists public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  completed boolean not null default false
);

create index if not exists idx_subtasks_task_id
  on public.subtasks (task_id);

create index if not exists idx_subtasks_user_id
  on public.subtasks (user_id);

alter table public.subtasks enable row level security;

create policy "Users can view their own subtasks"
  on public.subtasks for select
  using (user_id = auth.uid());

create policy "Users can insert their own subtasks"
  on public.subtasks for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.tasks t
      where t.id = task_id and t.user_id = auth.uid()
    )
  );

create policy "Users can update their own subtasks"
  on public.subtasks for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete their own subtasks"
  on public.subtasks for delete
  using (user_id = auth.uid());

-- 3. Focus Sessions
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  planned_minutes integer not null check (planned_minutes > 0),
  actual_minutes integer not null default 0 check (actual_minutes >= 0),
  tab_leaves integer not null default 0 check (tab_leaves >= 0),
  completed boolean not null default false,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index if not exists idx_focus_sessions_user_started
  on public.focus_sessions (user_id, started_at desc);

alter table public.focus_sessions enable row level security;

create policy "Users can view their own focus sessions"
  on public.focus_sessions for select
  using (user_id = auth.uid());

create policy "Users can insert their own focus sessions"
  on public.focus_sessions for insert
  with check (user_id = auth.uid());

create policy "Users can update their own focus sessions"
  on public.focus_sessions for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete their own focus sessions"
  on public.focus_sessions for delete
  using (user_id = auth.uid());

-- 4. Push Subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  morning_brief_time time not null default '08:00:00',
  evening_wrap_time time not null default '20:00:00',
  created_at timestamptz not null default now(),
  constraint push_subscriptions_user_endpoint_unique unique (user_id, endpoint)
);

create index if not exists idx_push_subscriptions_user_id
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

create policy "Users can view their own push subscriptions"
  on public.push_subscriptions for select
  using (user_id = auth.uid());

create policy "Users can insert their own push subscriptions"
  on public.push_subscriptions for insert
  with check (user_id = auth.uid());

create policy "Users can update their own push subscriptions"
  on public.push_subscriptions for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete their own push subscriptions"
  on public.push_subscriptions for delete
  using (user_id = auth.uid());
