// Page files: network first, saved copy when offline. Data files carry ?v=<build>, so a saved copy never goes stale.
const SHELL = "shell-2", DATA = "data-2", FILES = ["./", "style.css", "words.js", "engine.js", "app.js", "manifest.webmanifest", "icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== SHELL && k !== DATA) await caches.delete(k); await self.clients.claim(); })()); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.searchParams.has("v")) e.respondWith((async () => {
    const c = await caches.open(DATA), hit = await c.match(e.request); if (hit) return hit;
    const r = await fetch(e.request);
    if (r.ok) { for (const k of await c.keys()) if (new URL(k.url).pathname === u.pathname) await c.delete(k); await c.put(e.request, r.clone()); }
    return r;
  })());
  else e.respondWith((async () => {
    const c = await caches.open(SHELL);
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { const hit = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === "navigate" && await c.match("./")); if (hit) return hit; throw err; }
  })());
});
