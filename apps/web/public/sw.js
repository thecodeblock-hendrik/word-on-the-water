// The service worker: our offline page when a page cannot be fetched, and push notifications.
// It caches nothing but the offline page.
const CACHE = "offline-v1";
const OFFLINE = "/offline.html";
const NAME = "Word on the Water";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" }))),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE)));
});

// Browsers require a notification for every push, so a message we cannot read still shows one.
function messageOf(data) {
  try {
    return data.json();
  } catch {
    return {};
  }
}

self.addEventListener("push", (event) => {
  const { title = NAME, body = "Something new is on the site.", tag, url } = messageOf(event.data);
  const options = { body, tag, icon: "/icons/icon-192.png", data: { url } };
  event.waitUntil(self.registration.showNotification(title, options));
});

// A path on this site; anything else is the home page.
function pageFor(url) {
  const target = new URL(url ?? "/", self.location.origin);
  return target.origin === self.location.origin ? target.href : `${self.location.origin}/`;
}

async function open(page) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const showing = windows.find((client) => client.url === page);
  await (showing ? showing.focus() : self.clients.openWindow(page));
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(open(pageFor(event.notification.data?.url)));
});

// The browser replaced the subscription: save the new one, through our own server.
async function saveReplaced({ newSubscription, oldSubscription }) {
  const { pushManager } = self.registration;
  let subscription = newSubscription ?? (await pushManager.getSubscription());
  if (!subscription && oldSubscription) {
    subscription = await pushManager.subscribe(oldSubscription.options);
  }
  if (!subscription) return;
  await fetch("/api/push/resubscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
}

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(saveReplaced(event));
});
