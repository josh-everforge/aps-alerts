// APS Alerts service worker: shows each alert APS sends (end-to-end encrypted by APS; the browser decrypts it).
// Each alert also carries where the print is at (st); the newest is kept for the app's first screen (owner, 2026-12-28).
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const keep = data.st ? caches.open('aps').then(c => c.put('aps-status.json', new Response(JSON.stringify(data.st))))
    .then(() => self.clients.matchAll({ type: 'window' })).then(list => list.forEach(c => c.postMessage({ st: data.st })))
    .catch(() => {}) : Promise.resolve();
  event.waitUntil(Promise.all([keep, self.registration.showNotification(data.title || 'APS', {
    body: data.body || '', tag: data.tag || 'aps', icon: 'icon-192.png', badge: 'icon-192.png', renotify: true,
    data: { url: data.url || '', handy: !!data.handy }, requireInteraction: !!data.url,
  })]));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  // A parent-approval alert opens the review page on the APS computer (home Wi-Fi) through this app.
  const d = event.notification.data || {};
  const url = d.url;
  // A camera alert offers Bambu Handy, which shows the printer's camera (owner, 2026-12-28).
  const target = d.handy ? './#handy=1'
    : url && /^http:\/\/[0-9.]+:478[2-3][0-9]\/review\?/.test(url) ? './#go=' + encodeURIComponent(url) : './';
  event.waitUntil(clients.openWindow(target));
});
