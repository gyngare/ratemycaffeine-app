/*
 * ratemycaffeine service worker. Hand written, no build step.
 * - Pages: network first, falling back to the last cached copy, then to /offline.
 * - Static assets (/_next/static, fonts, icons): cache first, they are content hashed.
 * - Images: stale while revalidate, capped.
 * - API calls and anything not GET: never cached.
 * - Push: shows notifications sent by /api/cron/push and opens the linked page on tap.
 */
const VERSION = "v1";
const PAGES = `rmc-pages-${VERSION}`;
const STATIC = `rmc-static-${VERSION}`;
const IMAGES = `rmc-images-${VERSION}`;
const OFFLINE_URL = "/offline";
const MAX_PAGES = 40;
const MAX_IMAGES = 80;
const PRIVATE = ["/passport", "/checkin", "/login", "/api/"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll([OFFLINE_URL, "/"]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin && !url.hostname.endsWith("supabase.co")) return;
  if (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/card/")) return;

  // Full page loads.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Personal pages are never stored, so a shared phone does not show someone's passport offline.
          if (res.ok && !PRIVATE.some((p) => url.pathname.startsWith(p))) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy).then(() => trim(PAGES, MAX_PAGES)));
          }
          return res;
        })
        .catch(async () => (await caches.match(req)) ?? (await caches.match(OFFLINE_URL)) ?? Response.error())
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || /\.(woff2?|ico|svg)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ??
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(STATIC).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  if (req.destination === "image") {
    event.respondWith(
      caches.open(IMAGES).then(async (cache) => {
        const hit = await cache.match(req);
        const network = fetch(req)
          .then((res) => {
            if (res.ok || res.type === "opaque") cache.put(req, res.clone()).then(() => trim(IMAGES, MAX_IMAGES));
            return res;
          })
          .catch(() => hit);
        return hit ?? network;
      })
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data && event.data.text() };
  }
  const title = data.title || "ratemycaffeine";
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, {
        body: data.body || "",
        icon: "/icons/192",
        badge: "/icons/badge",
        tag: data.tag || "rmc",
        data: { url: data.url || "/" },
      }),
      data.badge && self.navigator.setAppBadge ? self.navigator.setAppBadge(1).catch(() => {}) : null,
    ])
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if ("focus" in w) {
          w.navigate(target);
          return w.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
