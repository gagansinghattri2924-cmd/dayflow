// DayFlow Service Worker — PWA & Web Push Notifications

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {
    title: 'DayFlow',
    body: 'Time to check in on your daily flow.',
    url: '/',
    tag: 'dayflow-notification',
    taskId: null,
    userId: null,
    exp: null,
    snoozeToken: null,
  };

  try {
    const parsed = event.data.json();
    payload = { ...payload, ...parsed };
  } catch {
    payload.body = event.data.text();
  }

  const actions = payload.taskId
    ? [
        { action: 'snooze_15m', title: 'Snooze 15m' },
        { action: 'snooze_1h', title: 'Snooze 1h' },
        { action: 'snooze_tomorrow', title: 'Tomorrow' },
      ]
    : [];

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: payload.tag || (payload.taskId ? `dayflow-task-${payload.taskId}` : 'dayflow-brief'),
      renotify: true,
      actions,
      data: {
        url: payload.url || '/',
        taskId: payload.taskId,
        userId: payload.userId,
        exp: payload.exp,
        snoozeToken: payload.snoozeToken,
      },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || '/';
  const action = event.action;

  if (
    data.taskId &&
    (action === 'snooze_15m' || action === 'snooze_1h' || action === 'snooze_tomorrow')
  ) {
    event.waitUntil(
      fetch('/api/snooze-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: data.taskId,
          action,
          userId: data.userId,
          exp: data.exp,
          token: data.snoozeToken,
        }),
      }).then((response) => {
        if (!response.ok && self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      }),
    );
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    }),
  );
});
