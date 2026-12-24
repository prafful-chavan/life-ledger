#!/usr/bin/env node
/**
 * Phone notifications, sent from the Mac. Reads the vault only; never writes it.
 *   node mcp/notify-run.js            send what is due (and a welcome to a newly added phone)
 *   node mcp/notify-run.js --test     also send a test message to every phone now
 *   node mcp/notify-run.js --dry-run  print what would be sent
 *   node mcp/notify-run.js --keys     create the sender's key pair once (private half stays in the Keychain)
 */
const fs = require("fs"), os = require("os"), path = require("path");
const { execFileSync } = require("child_process");
const V = require("./vault-client.js"), kc = require("./keychain.js"), P = require("./webpush.js"), N = require("./notify.js");
const DIR = path.join(os.homedir(), ".life-ledger-mcp");
const LOG = path.join(DIR, "notify-sent.json");
const ITEM = ["-s", "life-ledger-push", "-a", "vapid-keys"];

const readKeys = () => { try { return JSON.parse(execFileSync("security", ["find-generic-password", ...ITEM, "-w"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()); } catch { return null; } };
const readLog = () => { try { return JSON.parse(fs.readFileSync(LOG, "utf8")); } catch { return { keys: {}, welcomed: {} }; } };

(async () => {
  if (process.argv.includes("--keys")) {
    let keys = readKeys();
    if (!keys) { keys = P.newKeys(); execFileSync("security", ["add-generic-password", ...ITEM, "-w", JSON.stringify(keys)]); }
    console.log("Public key (goes in push.js): " + keys.publicKey);
    return;
  }
  const dry = process.argv.includes("--dry-run"), test = process.argv.includes("--test");
  const keys = readKeys(), password = kc.read();
  if (!keys) throw new Error("No sender keys yet: run with --keys");
  if (!password) throw new Error("No vault password in the Keychain (run mcp/setup.js)");
  const cfg = JSON.parse(fs.readFileSync(path.join(DIR, "config.json"), "utf8"));
  const { data } = await V.fetchState({ gatewayUrl: cfg.gatewayUrl, password });
  const devices = (data.pushDevices || []).filter((d) => d && d.endpoint && d.p256dh && d.auth);
  const ist = new Date(Date.now() + 5.5 * 3600000).toISOString();
  const today = ist.slice(0, 10), log = readLog();
  const due = N.plan({ state: data, today, hour: Number(ist.slice(11, 13)), sent: log.keys });
  console.log(`${ist.slice(0, 16)} IST · ${devices.length} phone(s) · ${due.messages.length} message(s) due`);
  if (dry) { for (const m of due.messages) console.log(`  would send: ${m.title} | ${m.body}`); return; }
  let delivered = false;
  for (const d of devices) {
    const queue = [];
    if (!log.welcomed[d.id]) queue.push({ title: "Notifications are on", body: "Life Ledger will tell you when something needs you.", tag: "welcome", welcome: true });
    if (test) queue.push({ title: "Test from your Mac", body: "If you can read this, phone notifications work.", tag: "test" });
    queue.push(...due.messages);
    for (const m of queue) {
      const r = await P.send(d, { title: m.title, body: m.body, tag: m.tag }, keys);
      console.log(`  ${d.label || d.id}: ${m.tag} -> ${r.ok ? "accepted" : r.gone ? "phone no longer subscribed: turn notifications on again" : "failed " + r.status}`);
      if (r.ok && m.welcome) log.welcomed[d.id] = today;
      if (r.ok && due.messages.includes(m)) delivered = true;
      if (!r.ok) process.exitCode = 1;
    }
  }
  if (delivered) for (const k of due.keys) log.keys[k] = today;
  fs.writeFileSync(LOG, JSON.stringify(log), { mode: 0o600 });
})().catch((e) => { console.error(e.message); process.exit(1); });
