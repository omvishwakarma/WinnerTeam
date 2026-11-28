const CACHE = "winners-team-v3";
const PRECACHE = ["/icons/icon-192.png", "/icons/icon-512.png", "/winners-team-logo.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("push", (event) => {
  const data = { title: "Winner's Team", body: "You have a new message.", url: "/dashboard" };
  try {
    const parsed = event.data ? event.data.json() : null;
    if (parsed && typeof parsed === "object") {
      if (typeof parsed.title === "string" && parsed.title.trim()) data.title = parsed.title.trim().slice(0, 80);
      if (typeof parsed.body === "string" && parsed.body.trim()) data.body = parsed.body.trim().slice(0, 240);
      if (typeof parsed.url === "string" && parsed.url.startsWith("/") && !parsed.url.startsWith("//")) data.url = parsed.url;
    }
  } catch {
    // Keep the fallback copy when the payload is not JSON.
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: data.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.notification.data && event.notification.data.url;
  const target = new URL(typeof path === "string" && path.startsWith("/") && !path.startsWith("//") ? path : "/dashboard", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const open = clients.find((client) => new URL(client.url).origin === self.location.origin);
      if (open && "focus" in open) {
        if ("navigate" in open && typeof open.navigate === "function") return open.navigate(target.href).then(() => open.focus());
        return open.focus();
      }
      return self.clients.openWindow(target.href);
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Leave pages, data requests, and Next.js itself to the network.
  // Intercepting those made the app load the same screen again and again.
  if (request.mode === "navigate") return;
  if (request.headers.has("RSC") || request.headers.has("Next-Router-Prefetch") || request.headers.has("Next-Url")) return;
  if (url.pathname.startsWith("/_next") || url.pathname.startsWith("/api") || url.pathname === "/sw.js") return;
  if (!(url.pathname.startsWith("/icons/") || url.pathname.endsWith(".png"))) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(request)) || Response.error()),
  );
});
