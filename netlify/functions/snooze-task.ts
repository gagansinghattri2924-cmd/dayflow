import { getServiceSupabase, verifySnoozeToken } from './lib/pushServer';

type SnoozeAction = 'snooze_15m' | 'snooze_1h' | 'snooze_tomorrow';

interface SnoozeRequestBody {
  taskId?: string;
  action?: SnoozeAction;
  userId?: string;
  exp?: number;
  token?: string;
}

function computeSnoozedReminderIso(
  currentReminderAt: string | null,
  action: SnoozeAction,
): { reminderAt: string; nextScheduledDate?: string } {
  const now = new Date();

  if (action === 'snooze_15m') {
    return {
      reminderAt: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
    };
  }

  if (action === 'snooze_1h') {
    return {
      reminderAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
    };
  }

  // snooze_tomorrow: advance by 1 day, preserving original reminder time-of-day if present
  const base = currentReminderAt ? new Date(currentReminderAt) : now;
  const target = new Date(now);
  target.setDate(target.getDate() + 1);
  if (!Number.isNaN(base.getTime())) {
    target.setUTCHours(base.getUTCHours(), base.getUTCMinutes(), 0, 0);
  }
  if (target.getTime() <= now.getTime()) {
    target.setTime(now.getTime() + 24 * 60 * 60 * 1000);
  }

  const nextScheduledDate = target.toISOString().slice(0, 10);
  return {
    reminderAt: target.toISOString(),
    nextScheduledDate,
  };
}

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  let body: SnoozeRequestBody;
  try {
    body = (await req.json()) as SnoozeRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  const { taskId, action, userId, exp, token } = body;
  if (
    !taskId ||
    (action !== 'snooze_15m' && action !== 'snooze_1h' && action !== 'snooze_tomorrow')
  ) {
    return new Response(JSON.stringify({ error: 'Invalid taskId or snooze action' }), {
      status: 400,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  const supabase = getServiceSupabase();

  // Authorize via signed notification snooze token OR authenticated Supabase Bearer JWT
  let authorizedUserId: string | null = null;
  if (userId && exp && token && verifySnoozeToken(taskId, userId, exp, token)) {
    authorizedUserId = userId;
  } else {
    const authHeader = req.headers.get('authorization') || '';
    const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (jwt) {
      const { data } = await supabase.auth.getUser(jwt);
      if (data.user) {
        authorizedUserId = data.user.id;
      }
    }
  }

  if (!authorizedUserId) {
    return new Response(JSON.stringify({ error: 'Unauthorized snooze request' }), {
      status: 401,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  const { data: task, error: fetchError } = await supabase
    .from('tasks')
    .select('id, user_id, reminder_at, scheduled_date')
    .eq('id', taskId)
    .eq('user_id', authorizedUserId)
    .single();

  if (fetchError || !task) {
    return new Response(JSON.stringify({ error: 'Task not found' }), {
      status: 404,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  const { reminderAt, nextScheduledDate } = computeSnoozedReminderIso(
    task.reminder_at as string | null,
    action,
  );

  const updates: { reminder_at: string; scheduled_date?: string } = {
    reminder_at: reminderAt,
  };
  if (nextScheduledDate && (!task.scheduled_date || task.scheduled_date < nextScheduledDate)) {
    updates.scheduled_date = nextScheduledDate;
  }

  const { error: updateError } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', taskId)
    .eq('user_id', authorizedUserId);

  if (updateError) {
    return new Response(JSON.stringify({ error: updateError.message }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  return new Response(
    JSON.stringify({
      ok: true,
      taskId,
      action,
      reminder_at: reminderAt,
    }),
    {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    },
  );
};
