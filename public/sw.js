const CACHE = "winners-team-v2";
const PRECACHE = ["/icons/icon-192.png", "/icons/icon-512.png", "/winners-team-logo.png"];

const OFFLINE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Winner's Team</title>
  </head>
  <body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f3efe6;color:#1c1915;font-family:sans-serif;padding:24px">
    <main style="max-width:28rem">
      <h1 style="font-size:2rem;margin-bottom:0.5rem">You're offline</h1>
      <p>Winner's Team needs a connection to load leads. Open the app again when you're back online.</p>
    </main>
  </body>
</html>`;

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
  if (url.pathname.startsWith("/_next") || url.pathname.startsWith("/api")) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => new Response(OFFLINE, { headers: { "Content-Type": "text/html" } })));
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && (url.pathname.startsWith("/icons/") || url.pathname.endsWith(".png"))) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(request)) || Response.error()),
  );
});
