import type { Config } from '@netlify/functions';
import webpush from 'web-push';
import { getServiceSupabase, getVapidConfig, signSnoozeToken } from './lib/pushServer';

interface PushSubscriptionRecord {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  morning_brief_time: string;
  evening_wrap_time: string;
}

interface TaskReminderRecord {
  id: string;
  user_id: string;
  title: string;
  notes: string;
  duration_minutes: number | null;
  reminder_at: string;
}

interface DailyTaskSummaryRecord {
  id: string;
  user_id: string;
  is_top_three: boolean;
  completed: boolean;
}

function getZonedDateAndMinutes(now: Date, timeZone: string): { isoDate: string; minutesOfDay: number } {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (parts: Intl.DateTimeFormatPart[], type: string) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const isoDate = `${get(dateParts, 'year')}-${get(dateParts, 'month')}-${get(dateParts, 'day')}`;
  const hour = Number(get(timeParts, 'hour')) % 24;
  const minute = Number(get(timeParts, 'minute'));

  return { isoDate, minutesOfDay: hour * 60 + minute };
}

function parseTimeToMinutes(dbTime: string): number {
  const [hStr = '0', mStr = '0'] = dbTime.split(':');
  return Number(hStr) * 60 + Number(mStr);
}

function isInFiveMinuteWindow(targetMinutes: number, currentMinutes: number): boolean {
  const diff = (currentMinutes - targetMinutes + 1440) % 1440;
  return diff >= 0 && diff < 5;
}

export default async () => {
  const supabase = getServiceSupabase();
  const vapid = getVapidConfig();
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

  const now = new Date();
  const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
  const timeZone = process.env.DAYFLOW_TIMEZONE || 'UTC';
  const { isoDate: todayIso, minutesOfDay } = getZonedDateAndMinutes(now, timeZone);

  const { data: subscriptionsData, error: subError } = await supabase
    .from('push_subscriptions')
    .select('*');

  if (subError) {
    throw new Error(`Failed to fetch push_subscriptions: ${subError.message}`);
  }

  const subscriptions = (subscriptionsData ?? []) as PushSubscriptionRecord[];
  if (subscriptions.length === 0) {
    return new Response(JSON.stringify({ ok: true, sent: 0 }), { status: 200 });
  }

  const subsByUser = new Map<string, PushSubscriptionRecord[]>();
  for (const sub of subscriptions) {
    const list = subsByUser.get(sub.user_id) ?? [];
    list.push(sub);
    subsByUser.set(sub.user_id, list);
  }

  const staleSubscriptionIds: string[] = [];
  let sentCount = 0;

  const sendToUser = async (userId: string, payload: Record<string, unknown>) => {
    const userSubs = subsByUser.get(userId) ?? [];
    const serialized = JSON.stringify(payload);

    await Promise.all(
      userSubs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            serialized,
          );
          sentCount += 1;
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            staleSubscriptionIds.push(sub.id);
          }
        }
      }),
    );
  };

  // 1. Send due task reminders in the current 5-minute window
  const { data: dueTasksData, error: tasksError } = await supabase
    .from('tasks')
    .select('id, user_id, title, notes, duration_minutes, reminder_at')
    .eq('completed', false)
    .gte('reminder_at', fiveMinutesAgo.toISOString())
    .lte('reminder_at', now.toISOString());

  if (tasksError) {
    throw new Error(`Failed to fetch due tasks: ${tasksError.message}`);
  }

  const exp = now.getTime() + 48 * 60 * 60 * 1000;
  for (const task of (dueTasksData ?? []) as TaskReminderRecord[]) {
    if (!subsByUser.has(task.user_id)) continue;

    const snoozeToken = signSnoozeToken(task.id, task.user_id, exp);
    const bodyParts = [
      task.duration_minutes ? `${task.duration_minutes}m planned` : null,
      task.notes ? task.notes.slice(0, 90) : null,
    ].filter(Boolean);

    await sendToUser(task.user_id, {
      title: `Reminder: ${task.title}`,
      body: bodyParts.join(' • ') || 'Tap to start or snooze this reminder.',
      url: '/',
      tag: `dayflow-task-${task.id}`,
      taskId: task.id,
      userId: task.user_id,
      exp,
      snoozeToken,
    });
  }

  // 2. Send Morning Briefs & Evening Wrap-ups matching this 5-minute window
  for (const [userId, userSubs] of subsByUser.entries()) {
    const needsMorning = userSubs.some((sub) =>
      isInFiveMinuteWindow(parseTimeToMinutes(sub.morning_brief_time), minutesOfDay),
    );
    const needsEvening = userSubs.some((sub) =>
      isInFiveMinuteWindow(parseTimeToMinutes(sub.evening_wrap_time), minutesOfDay),
    );

    if (!needsMorning && !needsEvening) continue;

    const { data: todayTasksData } = await supabase
      .from('tasks')
      .select('id, user_id, is_top_three, completed')
      .eq('user_id', userId)
      .eq('scheduled_date', todayIso)
      .neq('bucket', 'someday');

    const todayTasks = (todayTasksData ?? []) as DailyTaskSummaryRecord[];
    const totalCount = todayTasks.length;
    const completedCount = todayTasks.filter((t) => t.completed).length;
    const incompleteCount = totalCount - completedCount;
    const topThreeActive = todayTasks.filter((t) => t.is_top_three && !t.completed).length;

    if (needsMorning) {
      await sendToUser(userId, {
        title: 'DayFlow Morning Brief',
        body:
          incompleteCount > 0
            ? `${incompleteCount} tasks scheduled today (${topThreeActive} in Top 3). Pick your first focus block.`
            : 'Your slate is clear for today. Add your Top 3 priorities in DayFlow.',
        url: '/',
        tag: `dayflow-morning-${todayIso}`,
      });
    }

    if (needsEvening) {
      await sendToUser(userId, {
        title: 'DayFlow Evening Wrap-up',
        body:
          totalCount > 0
            ? `Completed ${completedCount} of ${totalCount} tasks today.${
                incompleteCount > 0 ? ` ${incompleteCount} remaining to review or push to tomorrow.` : ' Clean sweep!'
              }`
            : 'Take a minute to reflect and capture tomorrow’s Top 3 in DayFlow.',
        url: '/',
        tag: `dayflow-evening-${todayIso}`,
      });
    }
  }

  if (staleSubscriptionIds.length > 0) {
    await supabase.from('push_subscriptions').delete().in('id', staleSubscriptionIds);
  }

  return new Response(
    JSON.stringify({
      ok: true,
      sent: sentCount,
      cleanedStale: staleSubscriptionIds.length,
    }),
    {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    },
  );
};

export const config: Config = {
  schedule: '*/5 * * * *',
};
