/**
 * Life Ledger — turn phone notifications on or off for this device (Settings → Phone notifications).
 * The phone's subscription is kept in the encrypted vault; the Mac reads it and sends the alerts (mcp/notify-run.js).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.LifeLedgerPush = factory(); if (root.document) root.LifeLedgerPush.mount(root); }
})(typeof self !== "undefined" ? self : this, function () {
  const PUBLIC_KEY = "BBCK-ysDDQLqBySwFjHH6vNxXEm0MLB4jL5LksdwbhSD1RETI-PJ4ckRlfEG707sQCZ7ry6nNCj5g6Uk_mu0A3U";

  const keyBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
  const deviceId = (endpoint) => { let h = 2166136261; for (const c of String(endpoint)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return "push-" + h.toString(16); };
  const labelOf = (ua) => (/iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android phone" : /Mac/.test(ua) ? "Mac" : "This device");

  /** What can be done here: "ready" | "needs-home-screen" | "unsupported" | "blocked". */
  function support({ ua, standalone, hasPush, permission }) {
    if (/iPhone|iPad|iPod/.test(ua) && !standalone) return "needs-home-screen";
    if (!hasPush) return "unsupported";
    return permission === "denied" ? "blocked" : "ready";
  }

  /** The stored record for a browser subscription (its toJSON() form). */
  function record(sub, ua, today) {
    const k = sub && sub.keys;
    if (!sub || !sub.endpoint || !k || !k.p256dh || !k.auth) return null;
    return { id: deviceId(sub.endpoint), endpoint: sub.endpoint, p256dh: k.p256dh, auth: k.auth, label: labelOf(ua), addedOn: today };
  }

  const HELP = {
    "needs-home-screen": "On iPhone, first open this page in Safari, tap Share, then Add to Home Screen. Open Life Ledger from that icon and come back here.",
    unsupported: "This browser cannot receive notifications. Open Life Ledger on your phone.",
    blocked: "Notifications are blocked for Life Ledger. Allow them in your phone's settings, then try again.",
  };

  function mount(win) {
    const doc = win.document, button = doc.getElementById("pushToggle"), status = doc.getElementById("pushStatus");
    if (!button || !status) return;
    const nav = win.navigator;
    const where = () => support({
      ua: nav.userAgent,
      standalone: nav.standalone === true || Boolean(win.matchMedia && win.matchMedia("(display-mode: standalone)").matches),
      hasPush: "serviceWorker" in nav && "PushManager" in win && "Notification" in win,
      permission: win.Notification ? win.Notification.permission : "default",
    });
    const current = async () => { const reg = await nav.serviceWorker.getRegistration(); return reg ? reg.pushManager.getSubscription() : null; };
    let on = false;
    async function show(note) {
      const can = where();
      let sub = null;
      if (can === "ready") sub = await current().catch(() => null);
      on = Boolean(sub && (win.LifeLedgerPushStore ? win.LifeLedgerPushStore.has(deviceId(sub.endpoint)) : false));
      button.hidden = can !== "ready";
      button.textContent = on ? "Turn off notifications" : "Turn on notifications";
      status.textContent = note || (can !== "ready" ? HELP[can] : on ? "On for this device. Alerts come from your Mac, without amounts." : "Off for this device.");
    }
    button.addEventListener("click", async () => {
      const store = win.LifeLedgerPushStore;
      if (!store) return show("Unlock the app first.");
      button.disabled = true;
      try {
        if (on) {
          const sub = await current();
          if (sub) { store.remove(deviceId(sub.endpoint)); await sub.unsubscribe(); }
          await show();
        } else {
          if ((await win.Notification.requestPermission()) !== "granted") return await show("Permission was not given, so nothing changed.");
          const reg = await nav.serviceWorker.ready;
          const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) });
          const rec = record(sub.toJSON(), nav.userAgent, new Date().toLocaleDateString("en-CA"));
          if (!rec) return await show("The phone did not give a usable subscription.");
          store.add(rec);
          await show();
          reg.showNotification("Notifications are on", { body: "Life Ledger will tell you when something needs you.", icon: "icons/icon-192.png", tag: "welcome" });
        }
      } catch (e) {
        await show("Could not change notifications: " + (e && e.message ? e.message : e));
      } finally { button.disabled = false; }
    });
    const opener = () => { show().catch(() => {}); };
    doc.addEventListener("click", (e) => { if (e.target.closest && e.target.closest('[id*="ettings"]')) setTimeout(opener, 50); });
    opener();
  }

  return { PUBLIC_KEY, support, record, deviceId, labelOf, keyBytes, mount };
});
