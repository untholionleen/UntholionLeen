const CACHE_NAME = "ulblog-shell-v3";
const SHELL = [
  "/UntholionLeen/",
  "/UntholionLeen/index.html",
  "/UntholionLeen/assets/site.css",
  "/UntholionLeen/assets/site.js",
  "/UntholionLeen/assets/ul-mark.svg",
  "/UntholionLeen/assets/app-icon.svg",
  "/UntholionLeen/manifest.webmanifest"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("ulblog-shell-") && k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/UntholionLeen/")) return;
  if (url.pathname.includes("/rest/") || url.pathname.includes("/functions/")) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put("/UntholionLeen/index.html", response.clone()));
      return response;
    }).catch(() => caches.match("/UntholionLeen/index.html")));
    return;
  }
  event.respondWith(caches.match(request).then(cached => {
    const network = fetch(request).then(response => {
      if (response.ok && response.type === "basic") caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      return response;
    }).catch(() => cached);
    return cached || network;
  }));
});
