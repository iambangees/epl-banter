const CACHE = "epl-banter-v3";
const ASSETS = ["./", "index.html", "app.js", "data.js", "helpers.js", "icons.js",
  "emblems.js", "crests/ars.png", "crests/avl.png", "crests/bou.png", "crests/bre.png", "crests/bha.png", "crests/che.png", "crests/cov.png", "crests/cry.png", "crests/eve.png", "crests/ful.png", "crests/hul.png", "crests/ips.png", "crests/lee.png", "crests/liv.png", "crests/mci.png", "crests/mun.png", "crests/new.png", "crests/nfo.png", "crests/sun.png", "crests/tot.png", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || e.request.url.includes("/api/")) return;
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});
