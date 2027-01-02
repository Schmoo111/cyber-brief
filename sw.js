// Network first for pages so the latest brief always shows when online;
// falls back to the last copy seen when offline. Audio is not cached.
// Pages skip the browser's HTTP cache too, so a new edition is never hidden behind a stale copy.
// Offline reading: whenever the app is opened online (and, on Android, periodically in the
// background), every brief listed on the home page is saved, so the whole archive can be read offline.
// The Dutch edition (/nl/) is saved the same way (added 2 Jan 2027).
const CACHE = 'cyber-brief-v10';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/manifest.webmanifest', '/icons/icon-192-v3.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()).then(() => saveAll()));
});

// Fetch the home page, find every brief it links to, and save any not yet stored.
// The two newest briefs are always re-fetched, since they can change on the day.
async function saveAll() {
  for (const root of ['/', '/nl/']) await saveFrom(root);
}
async function saveFrom(root) {
  try {
    const c = await caches.open(CACHE);
    const home = await fetch(root, { cache: 'no-cache', credentials: 'same-origin' });
    if (!home.ok) return;
    await c.put(root, home.clone());
    const urls = [...new Set((await home.text()).match(/briefs\/\d{4}-\d{2}-\d{2}\.html/g) || [])].sort();
    const fresh = new Set(urls.slice(-2));
    for (const u of urls) {
      const url = new URL(root + u, self.location.origin).href;
      if (!fresh.has(u) && await c.match(url)) continue;
      try {
        const r = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
        if (r.ok) await c.put(url, r);
      } catch (err) { /* offline or flaky: try again next time */ }
    }
  } catch (err) { /* offline: nothing to do */ }
}
self.addEventListener('message', e => { if (e.data === 'save-briefs') e.waitUntil(saveAll()); });
self.addEventListener('periodicsync', e => { if (e.tag === 'save-briefs') e.waitUntil(saveAll()); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin || req.url.endsWith('.mp3')) return;
  const isPage = req.mode === 'navigate' || req.url.endsWith('.html') || req.url.endsWith('/');
  const net = isPage ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req);
  e.respondWith(net.then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('/'))));
});
