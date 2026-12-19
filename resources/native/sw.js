// Android app only (copied to www/ by `php artisan app:bundle`).
// Versions up to 1.8 loaded the website and installed its service worker. The app now opens from its own
// files, so this replacement removes that worker. The downloaded Quran (hasana-offline-data) is kept.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('hasana-shell-') || n === 'hasana-assets').map((n) => caches.delete(n)));
    await self.registration.unregister();
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    windows.forEach((client) => client.navigate(client.url).catch(() => {}));
  })());
});
