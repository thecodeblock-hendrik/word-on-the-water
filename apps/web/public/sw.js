// The service worker: our offline page when a page cannot be fetched, and push notifications.
// The only page it caches is the offline one. The notifications received are kept on the device too.
const CACHE = "offline-v1";
const OFFLINE = "/offline.html";
const NAME = "Word on the Water";
// The page reads the list from here: src/lib/push/notices.ts describes it.
const NOTICES = { cache: "notices-v1", key: "/notices.json", max: 20 };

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

// One change at a time, so two pushes arriving together are both kept.
function changeNotices(change) {
  return self.navigator.locks.request(NOTICES.cache, async () => {
    const cache = await caches.open(NOTICES.cache);
    const saved = await cache.match(NOTICES.key);
    const notices = change(saved ? await saved.json() : []);
    await cache.put(NOTICES.key, new Response(JSON.stringify(notices)));
    // The number on the app icon, where the device has one; refusing it changes nothing else.
    const unread = notices.filter(({ read }) => !read).length;
    await self.navigator.setAppBadge?.(unread)?.catch(() => {});
  });
}

function keep(notice) {
  return changeNotices((notices) =>
    [notice, ...notices.filter(({ id }) => id !== notice.id)].slice(0, NOTICES.max),
  );
}

function markRead(id) {
  return changeNotices((notices) =>
    notices.map((notice) => (notice.id === id ? { ...notice, read: true } : notice)),
  );
}

self.addEventListener("push", (event) => {
  const message = messageOf(event.data);
  const { title = NAME, body = "Something new is on the site.", tag, url } = message;
  const options = { body, tag, icon: "/icons/icon-192.png", data: { url, id: tag } };
  const shown = self.registration.showNotification(title, options);
  const kept = message.title && keep({ id: tag, title, body, url, at: Date.now(), read: false });
  event.waitUntil(Promise.all([shown, kept]));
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
  const { url, id } = event.notification.data ?? {};
  event.waitUntil(Promise.all([open(pageFor(url)), id && markRead(id)]));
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
