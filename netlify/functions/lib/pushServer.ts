import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function getServiceSupabase(): SupabaseClient {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (!url || !serviceRoleKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getVapidConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || '';
  const privateKey = process.env.VAPID_PRIVATE_KEY || '';
  const subject = process.env.VAPID_SUBJECT || 'mailto:notifications@dayflow.app';

  if (!publicKey || !privateKey) {
    throw new Error('Missing VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY environment variables.');
  }

  return { publicKey, privateKey, subject };
}

export function signSnoozeToken(taskId: string, userId: string, exp: number): string {
  const { privateKey } = getVapidConfig();
  return crypto
    .createHmac('sha256', privateKey)
    .update(`${taskId}:${userId}:${exp}`)
    .digest('hex');
}

export function verifySnoozeToken(
  taskId: string,
  userId: string,
  exp: number,
  providedToken: string,
): boolean {
  if (!taskId || !userId || !exp || !providedToken) return false;
  if (Date.now() > exp) return false;

  const expected = signSnoozeToken(taskId, userId, exp);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(providedToken, 'utf8');

  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
