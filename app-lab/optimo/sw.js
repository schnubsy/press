// optimo tombstone service worker. Served at the OLD addresses: /optimo/ (migrate-home, 2026-10-10; this repo's own
// Pages site) and /press/app-lab/optimo/ (the App Lab years, arc app-lab 2026-10-14 → cleanup-apples-shift 2026-11-28;
// written into press/app-lab/optimo/ by tools/release.js). optimo now lives at /press/optimo/ — its own Family Wing app.
// An old installed app's workbox SW checks <old scope>sw.js for updates; this replacement installs, drops the old push
// subscription (push-send then prunes the dead endpoint on its 404/410), deletes the old precache, unregisters itself
// and sends every open old window to the new address. The new app's caches (scope /press/optimo/) are untouched.
const NEW = '/press/optimo/'
const OLD = ['/optimo/', '/press/app-lab/optimo/']
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const sub = await self.registration.pushManager.getSubscription()
        if (sub) await sub.unsubscribe()
      } catch (e) {}
      const keys = await caches.keys()
      // workbox names its caches after the registration scope: keep the new app's, drop this (old) scope's
      const mine = self.registration.scope
      await Promise.all(keys.filter((k) => k.includes('optimo') && (k.includes(mine) || !k.includes(NEW))).map((k) => caches.delete(k)))
      await self.registration.unregister()
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const w of wins) {
        const u = new URL(w.url)
        if (OLD.some((p) => u.pathname.startsWith(p))) w.navigate(NEW + u.search + u.hash).catch(() => {})
      }
    })(),
  )
})
