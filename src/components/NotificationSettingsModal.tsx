import { useState, type FormEvent } from 'react';
import { Bell, BellOff, CheckCircle2, Loader2, LogOut, Moon, Sun, X } from 'lucide-react';
import type { PushSubscriptionRow } from '../types/database';
import {
  isWebPushSupported,
  subscribeBrowserToPush,
  unsubscribeBrowserPush,
  vapidPublicKey,
} from '../lib/push';
import type { ThemeMode } from '../lib/useTheme';

interface NotificationSettingsModalProps {
  userEmail?: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSignOut: () => Promise<void>;
  subscription: PushSubscriptionRow | null;
  onClose: () => void;
  onSaveSubscription: (payload: {
    endpoint: string;
    p256dh: string;
    auth: string;
    morning_brief_time: string;
    evening_wrap_time: string;
  }) => Promise<void>;
  onUpdateTimes: (id: string, morningTime: string, eveningTime: string) => Promise<void>;
  onDeleteSubscription: (id: string) => Promise<void>;
}

function normalizeTimeInput(dbTime: string | undefined, fallback: string): string {
  if (!dbTime) return fallback;
  return dbTime.slice(0, 5);
}

export function NotificationSettingsModal({
  userEmail,
  theme,
  onToggleTheme,
  onSignOut,
  subscription,
  onClose,
  onSaveSubscription,
  onUpdateTimes,
  onDeleteSubscription,
}: NotificationSettingsModalProps) {
  const [morningTime, setMorningTime] = useState(
    normalizeTimeInput(subscription?.morning_brief_time, '08:00'),
  );
  const [eveningTime, setEveningTime] = useState(
    normalizeTimeInput(subscription?.evening_wrap_time, '20:00'),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const pushSupported = isWebPushSupported();
  const hasVapidKey = Boolean(vapidPublicKey);

  const handleEnablePush = async () => {
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const keys = await subscribeBrowserToPush();
      await onSaveSubscription({
        ...keys,
        morning_brief_time: `${morningTime}:00`,
        evening_wrap_time: `${eveningTime}:00`,
      });
      setSuccess('Browser push notifications enabled and saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to enable push notifications.');
    } finally {
      setLoading(false);
    }
  };

  const handleDisablePush = async () => {
    if (!subscription) return;
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      await unsubscribeBrowserPush();
      await onDeleteSubscription(subscription.id);
      setSuccess('Push notifications disabled for this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to disable push notifications.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSchedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!subscription) {
      await handleEnablePush();
      return;
    }

    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      await onUpdateTimes(subscription.id, `${morningTime}:00`, `${eveningTime}:00`);
      setSuccess('Briefing times updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update schedule.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Settings &amp; Notifications
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSaveSchedule} className="p-5 space-y-4">
          {/* Appearance Row */}
          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">Appearance</p>
              <p className="text-[11px] text-slate-500">
                {theme === 'dark' ? 'Dark slate mode' : 'Light paper mode'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </>
              )}
            </button>
          </div>

          {!pushSupported && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              Web Push is not supported in this browser context.
            </div>
          )}

          {pushSupported && !hasVapidKey && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              Set <code className="font-mono">VITE_VAPID_PUBLIC_KEY</code> in your environment to
              subscribe this browser.
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{success}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Morning Brief Time
              </label>
              <input
                type="time"
                value={morningTime}
                onChange={(e) => setMorningTime(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/80 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Evening Wrap-up Time
              </label>
              <input
                type="time"
                value={eveningTime}
                onChange={(e) => setEveningTime(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/80 dark:text-white"
              />
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 flex flex-wrap items-center justify-between gap-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                {subscription ? 'Push notifications active' : 'Push notifications paused'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {subscription
                  ? 'Subscription linked to your account.'
                  : 'Request permission and subscribe this device.'}
              </p>
            </div>
            {subscription ? (
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleDisablePush()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"
              >
                <BellOff className="h-3.5 w-3.5" />
                Disable
              </button>
            ) : (
              <button
                type="button"
                disabled={loading || !pushSupported || !hasVapidKey}
                onClick={() => void handleEnablePush()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bell className="h-3.5 w-3.5" />
                )}
                Enable Notifications
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-200 dark:border-slate-800">
            <div className="min-w-0">
              {userEmail && (
                <p className="text-[11px] text-slate-400 truncate max-w-[160px]">{userEmail}</p>
              )}
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-500 dark:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-stone-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>
              {subscription && (
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Times'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
