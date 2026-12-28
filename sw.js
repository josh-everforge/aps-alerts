// APS Alerts service worker: shows each alert APS sends (end-to-end encrypted by APS; the browser decrypts it).
// A camera picture travels inside the alert, split over a few pushes that share one tag (owner, 2026-12-28): the parts
// are kept on this phone only, and tapping the alert shows the picture, at home or away.
const PICS = 'aps-pictures';
const KEEP = 20;   // pictures kept on the phone

async function keepPart(pic, title, body) {
  const cache = await caches.open(PICS);
  await cache.put(`pic/${pic.id}/${pic.n}`, new Response(pic.d));
  if (pic.n === 0) {
    await cache.put(`pic/${pic.id}/info`, new Response(JSON.stringify({ title, body, of: pic.of, at: Date.now() })));
    const ids = (await cache.keys()).map(r => r.url.match(/pic\/([^/]+)\/info$/)).filter(Boolean).map(m => m[1]);
    const infos = await Promise.all(ids.map(async id => [id, await (await cache.match(`pic/${id}/info`)).json()]));
    infos.sort((a, b) => b[1].at - a[1].at);
    for (const [id, info] of infos.slice(KEEP))
      for (const key of ['info', ...Array.from({ length: info.of }, (_, n) => n)]) await cache.delete(`pic/${id}/${key}`);
  }
}

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const pic = data.pic && typeof data.pic.id === 'string' && /^[\w-]{1,20}$/.test(data.pic.id) ? data.pic : null;
  event.waitUntil((async () => {
    if (pic) await keepPart(pic, data.title || 'APS', data.body || '');
    await self.registration.showNotification(data.title || 'APS', {
      body: (data.body || '') + (pic ? ' Tap to see the picture.' : ''), tag: data.tag || 'aps', icon: 'icon-192.png',
      badge: 'icon-192.png', renotify: !pic || pic.n === 0,
      data: { url: data.url || '', pic: pic ? pic.id : '' }, requireInteraction: !!(data.url || pic),
    });
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const d = event.notification.data || {};
  // A picture alert opens the picture in this app. A parent-approval alert opens the review page on the APS computer.
  const url = d.url;
  const target = d.pic ? './#pic=' + encodeURIComponent(d.pic)
    : url && /^http:\/\/[0-9.]+:478[2-3][0-9]\/review\?/.test(url) ? './#go=' + encodeURIComponent(url) : './';
  event.waitUntil(clients.openWindow(target));
});
