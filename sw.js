const CACHE = "salamiyat-life-2027-v100-rc2";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./src/schedule.js",
  "./src/measure.js",
  "./src/app.js",
  "./src/models.js",
  "./src/core.js",
  "./src/audit.js",
  "./src/goals.js",
  "./src/planner.js",
  "./src/storage.js",
  "./src/translations.js",
  "./src/extensions.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) =>
        c.addAll(ASSETS.map((url) => new Request(url, { cache: "reload" }))),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("salamiyat-life-2027-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    new URL(e.request.url).origin !== location.origin
  )
    return;
  const url = new URL(e.request.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  e.respondWith(
    (async () => {
      const c = await caches.open(CACHE);
      if (e.request.mode === "navigate") {
        return (await c.match("./index.html")) ?? fetch(e.request);
      }
      const cached = await c.match(e.request, { ignoreSearch: true });
      return cached ?? fetch(e.request);
    })(),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const route = ["backup", "home", "reviews", "progress"].includes(
    e.notification.data,
  )
    ? e.notification.data
    : "home";
  e.waitUntil(self.clients.openWindow("./index.html#" + route));
});
