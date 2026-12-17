/**
 * Life Ledger — Web Push with no dependencies: message encryption (RFC 8291, aes128gcm) and the sender's signature (RFC 8292, VAPID).
 */
const crypto = require("node:crypto");

const b64u = (b) => Buffer.from(b).toString("base64url");
const un = (s) => Buffer.from(String(s), "base64url");
const hkdf = (salt, ikm, info, len) => Buffer.from(crypto.hkdfSync("sha256", ikm, salt, info, len));
// only the browsers' own push services are ever contacted, whatever a stored record says
const HOSTS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
const allowed = (endpoint) => { try { const u = new URL(endpoint); return u.protocol === "https:" && HOSTS.some((h) => h.test(u.hostname)); } catch { return false; } };

function newKeys() {
  const e = crypto.createECDH("prime256v1");
  e.generateKeys();
  return { publicKey: b64u(e.getPublicKey()), privateKey: b64u(e.getPrivateKey()) };
}

/** device: { p256dh, auth }. opts.salt and opts.privateKey exist so the RFC's worked example can be checked. */
function encrypt(plaintext, device, opts = {}) {
  const ua = un(device.p256dh), auth = un(device.auth), salt = opts.salt ? un(opts.salt) : crypto.randomBytes(16);
  const as = crypto.createECDH("prime256v1");
  if (opts.privateKey) as.setPrivateKey(un(opts.privateKey)); else as.generateKeys();
  const asPublic = as.getPublicKey();
  const ikm = hkdf(auth, as.computeSecret(ua), Buffer.concat([Buffer.from("WebPush: info\0"), ua, asPublic]), 32);
  const cek = hkdf(salt, ikm, "Content-Encoding: aes128gcm\0", 16), nonce = hkdf(salt, ikm, "Content-Encoding: nonce\0", 12);
  const c = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const body = Buffer.concat([c.update(Buffer.concat([Buffer.from(plaintext), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([asPublic.length]), asPublic, body]);
}

function vapidHeader(endpoint, keys, subject, nowMs) {
  const pub = un(keys.publicKey);
  const key = crypto.createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", d: keys.privateKey, x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33)) } });
  const head = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = b64u(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(nowMs / 1000) + 12 * 3600, sub: subject }));
  const sig = crypto.sign("sha256", Buffer.from(`${head}.${claims}`), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${head}.${claims}.${b64u(sig)}, k=${keys.publicKey}`;
}

/** Returns { ok, status, gone }. gone = the phone has dropped this subscription. */
async function send(device, message, keys, { fetchImpl = fetch, now = Date.now(), subject = "https://prafful-chavan.github.io/life-ledger/" } = {}) {
  if (!allowed(device.endpoint)) return { ok: false, status: 0, gone: false };
  const res = await fetchImpl(device.endpoint, {
    method: "POST",
    headers: { Authorization: vapidHeader(device.endpoint, keys, subject, now), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "normal" },
    body: encrypt(JSON.stringify(message), device),
  });
  return { ok: res.status >= 200 && res.status < 300, status: res.status, gone: res.status === 404 || res.status === 410 };
}

module.exports = { newKeys, encrypt, vapidHeader, send, allowed };
