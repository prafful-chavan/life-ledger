/* Life Ledger service worker — network-first so code is never stale, with an
 * offline fallback. Bump CACHE_VERSION on releases that change cached shell files. */
const CACHE_VERSION = "ll-shell-v82";
const SHELL = ["./", "./index.html", "./styles.css", "./app.js", "./trade-history-core.js", "./expenses-core.js", "./networth-snapshot.js", "./salary-core.js", "./salary-ledger-core.js", "./goals-plan-core.js", "./goals-measure-core.js", "./salary-insights-core.js", "./spending-insights-core.js", "./dashboard-settings.js", "./dashboard-charts.js", "./dashboard-views.js", "./portfolio-core.js", "./portfolio-views.js", "./breakdown-core.js", "./sales-core.js", "./pnl-core.js", "./pnl-views.js", "./stale-values-core.js", "./upkeep-views.js", "./day-meter-core.js", "./task-due-core.js", "./today-views.js", "./what-if-core.js", "./aurora.js", "./ask-core.js", "./aurora.css", "./today-actions-core.js", "./today-actions-views.js", "./render-queue.js", "./glance-views.js", "./outgo-calendar-core.js", "./outgo-calendar-views.js", "./cards-core.js", "./cards-views.js", "./card-lines-core.js", "./card-lines-views.js", "./bank-core.js", "./bank-views.js", "./docs-vault-core.js", "./docs-vault-views.js", "./broker-trades-core.js", "./broker-trades-views.js", "./job-switch-core.js", "./job-switch-views.js", "./networth-weekly.js", "./mf-panel-core.js", "./stocks-panel-core.js", "./remember-core.js", "./auth.js", "./sync-engine.js", "./sync-client.js", "./app-version.js", "./vault-store.js", "./drive-sync.js", "./ui-polish.js", "./push.js", "./manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // prices, Drive, gateway: never intercept
  // Files that carry a ?v= release number never change under that URL, so serve them straight from the cache:
  // no per-file network check on every start. index.html (below) stays network-first, so a new release's
  // new ?v= numbers always arrive and the old ones are dropped.
  if (url.searchParams.has("v") && /\.(js|css)$/.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_VERSION).then((cache) =>
        cache.match(req).then((hit) => hit || fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            cache.put(req, copy).then(() => cache.keys()).then((keys) => Promise.all(
              keys.filter((k) => { const u = new URL(k.url); return u.pathname === url.pathname && u.search !== url.search; }).map((k) => cache.delete(k))
            )).catch(() => {});
          }
          return res;
        }))
      )
    );
    return;
  }
  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: false }).then((hit) => hit || caches.match(req, { ignoreSearch: true })))
  );
});

// Phone notifications, sent by the household's own Mac (mcp/notify-run.js). Every push must show something.
self.addEventListener("push", (event) => {
  let m = {};
  try { m = event.data.json(); } catch { /* an empty push still shows the app's name */ }
  event.waitUntil(self.registration.showNotification(m.title || "Life Ledger", { body: m.body || "", tag: m.tag || "life-ledger", renotify: true, icon: "icons/icon-192.png", badge: "icons/icon-192.png" }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((open) => (open.length ? open[0].focus() : self.clients.openWindow("./"))));
});
