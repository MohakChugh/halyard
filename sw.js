// Starts HALYARD without a connection. The page puts its files into the browser's storage by itself (src/core/store.js). This hands out the page, from the network if that answers within a good second, so that a new release is seen, and its code.
const kept = q => caches.match(q, { ignoreSearch: q.mode === 'navigate' });
addEventListener('install', () => skipWaiting()); addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => { const q = e.request; if (q.mode === 'navigate') { const net = fetch(q); e.respondWith(Promise.race([net.catch(() => null), new Promise(r => setTimeout(r, 1200))]).then(async r => r?.ok ? r : await kept(q) ?? net)); } else if (new URL(q.url).pathname.endsWith('/game.js')) e.respondWith(kept(q).then(r => r ?? fetch(q))); });
