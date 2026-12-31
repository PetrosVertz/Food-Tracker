// Shows the control room's messages on this device, also when the page is closed (server/src/alerts.js sends them). It keeps no copy of the page.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(String(m.title || 'Control Room'), { body: String(m.text || 'Something needs you.'), tag: String(m.id || 'control'), renotify: true, icon: 'icon-192.png', data: { go: String(m.go || 'overview') } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const go = (e.notification.data || {}).go || 'overview';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async open => {
    if (!open.length) return self.clients.openWindow('./#' + go);
    open[0].postMessage({ go }); return open[0].focus();
  }));
});
