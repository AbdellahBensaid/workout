// Keeps a copy of the app on the phone so it opens with no internet.
const CACHE = "workout-1";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-512.png"];
const FONTS = "https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Barlow:wght@500;600;700&display=swap";

self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(CORE);
  try {
    const css = await fetch(FONTS);
    await cache.put(FONTS, css.clone());
    const files = [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await cache.addAll(files);
  } catch (e) {} // without fonts the app still works, in the phone's own font
  await self.skipWaiting();
})()));

self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

// Saved copy first, so it opens at once; a newer version is fetched for next time.
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(event.request, { ignoreSearch: event.request.mode === "navigate", ignoreVary: true });
    const fresh = fetch(event.request).then(response => {
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    });
    if (!saved) return fresh;
    event.waitUntil(fresh.catch(() => {}));
    return saved;
  })());
});
