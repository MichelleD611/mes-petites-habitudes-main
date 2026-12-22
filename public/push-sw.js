// Service worker réservé aux notifications : il ne met rien en cache et ne répond à aucune requête.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Site ouvert et visible : l'application sonne déjà elle-même, on n'alerte pas deux fois.
      const appVisible = windows.some((client) => client.visibilityState === "visible");
      await self.registration.showNotification(data.title || "Petit Pas", {
        body: data.body || "",
        tag: data.tag || "petit-pas",
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        renotify: !appVisible,
        silent: appVisible,
        requireInteraction: true,
        vibrate: appVisible ? [] : [300, 150, 300, 150, 600],
        data: { url: "/" },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow("/");
    })(),
  );
});
