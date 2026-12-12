/**
 * downloadRemoteFileByName: a file that is in Drive must never be reported as missing because the sign-in lapsed.
 * Loads the real drive-sync.js with a pretend browser and a pretend Google.
 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function load({ storedToken, drive, clientId = "test-client.apps.googleusercontent.com" }) {
  const store = new Map();
  if (storedToken) store.set("lifeLedgerDriveToken:v1", JSON.stringify(storedToken));
  const calls = [];
  let popups = 0;
  const win = {
    LIFE_LEDGER_CONFIG: { GOOGLE_CLIENT_ID: clientId },
    google: { accounts: { oauth2: { initTokenClient: () => ({ requestAccessToken() { popups++; this.callback({ access_token: "fresh-token", expires_in: 3600 }); } }) } } },
  };
  const ctx = {
    window: win, console, setTimeout, clearTimeout, setInterval, clearInterval, URL, Date, JSON, Promise, TextDecoder,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    fetch: async (url, init) => { calls.push({ url, auth: init.headers.Authorization }); return drive(url, init.headers.Authorization); },
  };
  ctx.google = win.google; // drive-sync.js reaches Google's sign-in as a global
  ctx.globalThis = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "drive-sync.js"), "utf8"), ctx);
  return { Drive: win.LifeLedgerDrive, calls, popups: () => popups };
}
const reply = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: { has: (k) => k in headers, get: (k) => headers[k] }, json: async () => body, arrayBuffer: async () => body });
const FILE = { files: [{ id: "f1", name: "bank-lines.enc.json", mimeType: "application/json", modifiedTime: "2026-12-08T15:14:06Z" }] };
const BYTES = new TextEncoder().encode("{}").buffer;
const live = { accessToken: "good-token", expiresAt: Date.now() + 3600e3 };
const lapsed = { accessToken: "old-token", expiresAt: Date.now() - 3600e3 };

(async () => {
  // 1. Signed in, file there: downloaded; the newest copy is asked for
  {
    const t = load({ storedToken: live, drive: (url) => (url.includes("alt=media") ? reply(200, BYTES) : reply(200, FILE)) });
    const f = await t.Drive.downloadRemoteFileByName("bank-lines.enc.json");
    assert.strictEqual(f.filename, "bank-lines.enc.json"); assert.strictEqual(f.modifiedTime, "2026-12-08T15:14:06Z"); assert.strictEqual(f.buffer.byteLength, 2);
    assert.ok(t.calls[0].url.includes("orderBy=modifiedTime%20desc"), "newest copy first");
    assert.strictEqual(t.popups(), 0);
  }
  // 2. Drive answered and there is no such file: null (the only time "not in your Drive" is true)
  {
    const t = load({ storedToken: live, drive: () => reply(200, { files: [] }) });
    assert.strictEqual(await t.Drive.downloadRemoteFileByName("bank-lines.enc.json"), null);
  }
  // 3. THE BUG: the sign-in lapsed. Before, this answered null ("file not in your Drive"). Now it signs in again and finds the file
  {
    const t = load({ storedToken: lapsed, drive: (url, auth) => (auth === "Bearer fresh-token" ? (url.includes("alt=media") ? reply(200, BYTES) : reply(200, FILE)) : reply(401, {})) });
    const f = await t.Drive.downloadRemoteFileByName("bank-lines.enc.json");
    assert.ok(f && f.filename === "bank-lines.enc.json", "renewed the sign-in and found the file");
    assert.strictEqual(t.popups(), 1);
  }
  // 3b. Google keeps refusing even a fresh sign-in: one retry, then an error (it used to loop forever and re-open sign-in)
  {
    const t = load({ storedToken: live, drive: () => reply(401, {}) });
    await assert.rejects(() => t.Drive.downloadRemoteFileByName("bank-lines.enc.json"), /401/);
    assert.strictEqual(t.popups(), 1, "signed in again once, not endlessly");
    assert.strictEqual(t.calls.length, 2, "one try plus one retry");
  }
  // 4. Not allowed to show a pop-up and signed out: it says so; it does NOT claim the file is missing
  {
    const t = load({ storedToken: lapsed, drive: () => reply(401, {}) });
    await assert.rejects(() => t.Drive.downloadRemoteFileByName("bank-lines.enc.json", { silent: true }), /Tap .*Sync|expired|offline/i);
  }
  // 5. Drive itself failing (quota, 5xx, no access) is an error, never "missing"
  for (const status of [403, 429, 500]) {
    const t = load({ storedToken: live, drive: () => reply(status, {}) });
    await assert.rejects(() => t.Drive.downloadRemoteFileByName("bank-lines.enc.json"), new RegExp(String(status)));
  }
  // 6. The file is listed but the download fails: an error, never "missing"
  {
    const t = load({ storedToken: live, drive: (url) => (url.includes("alt=media") ? reply(503, {}) : reply(200, FILE)) });
    await assert.rejects(() => t.Drive.downloadRemoteFileByName("bank-lines.enc.json"), /503.*downloading/);
  }
  // 7. The network is down: an error, never "missing"
  {
    const t = load({ storedToken: live, drive: () => { throw new Error("Failed to fetch"); } });
    await assert.rejects(() => t.Drive.downloadRemoteFileByName("bank-lines.enc.json"), /Failed to fetch/);
  }
  // 8. No Google client set up: says so
  {
    const t = load({ storedToken: live, clientId: "", drive: () => reply(200, FILE) });
    await assert.rejects(() => t.Drive.downloadRemoteFileByName("bank-lines.enc.json"), /Client ID/);
  }
  console.log("drive-find-file: ok");
})().catch((e) => { console.error(e); process.exit(1); });
