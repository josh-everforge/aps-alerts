// APS Alerts service worker: shows each alert APS sends (end-to-end encrypted by APS; the browser decrypts it).
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(data.title || 'APS', {
    body: data.body || '', tag: data.tag || 'aps', icon: 'icon-192.png', badge: 'icon-192.png', renotify: true,
    data: { url: data.url || '' }, requireInteraction: !!data.url,
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  // A parent-approval alert opens the review page on the APS computer (home Wi-Fi) through this app.
  const url = (event.notification.data || {}).url;
  const target = url && /^http:\/\/[0-9.]+:478[2-3][0-9]\/review\?/.test(url) ? './#go=' + encodeURIComponent(url) : './';
  event.waitUntil(clients.openWindow(target));
});
