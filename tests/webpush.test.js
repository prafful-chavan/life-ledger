// Web Push: the encryption reproduces the worked example in RFC 8291, and the signature verifies against the public key.
const assert = require("assert");
const crypto = require("crypto");
const P = require("../mcp/webpush.js");

const device = { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" };
const out = P.encrypt("When I grow up, I want to be a watermelon", device, { salt: "DGv6ra1nlYgDCS1FRnbzlw", privateKey: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw" });
assert.strictEqual(out.toString("base64url"), "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
assert.notStrictEqual(P.encrypt("x", device).toString("hex"), P.encrypt("x", device).toString("hex"), "a new salt and key every time");

const keys = P.newKeys();
const header = P.vapidHeader("https://web.push.apple.com/abc", keys, "https://example.test/", 1000000000000);
const [, jwt, k] = header.match(/^vapid t=([^,]+), k=(.+)$/);
assert.strictEqual(k, keys.publicKey);
const [h, c, sig] = jwt.split(".");
const pub = Buffer.from(keys.publicKey, "base64url");
const key = crypto.createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33).toString("base64url") } });
assert.ok(crypto.verify("sha256", Buffer.from(`${h}.${c}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64url")));
assert.deepStrictEqual(JSON.parse(Buffer.from(c, "base64url")), { aud: "https://web.push.apple.com", exp: 1000000000 + 43200, sub: "https://example.test/" });

for (const good of ["https://web.push.apple.com/a", "https://fcm.googleapis.com/fcm/send/a", "https://updates.push.services.mozilla.com/a", "https://db5p.notify.windows.com/a"]) assert.ok(P.allowed(good), good);
for (const bad of ["http://web.push.apple.com/a", "https://web.push.apple.com.evil.test/a", "https://evil.test/a", "https://fcm.googleapis.com.evil.test/", "nonsense", undefined]) assert.ok(!P.allowed(bad), String(bad));

(async () => {
  const calls = [];
  const fake = (status) => async (url, init) => { calls.push({ url, init }); return { status }; };
  const d = { ...device, endpoint: "https://fcm.googleapis.com/fcm/send/a" };
  assert.deepStrictEqual(await P.send(d, { title: "t" }, keys, { fetchImpl: fake(201) }), { ok: true, status: 201, gone: false });
  assert.strictEqual(calls[0].init.headers["Content-Encoding"], "aes128gcm");
  assert.ok(!calls[0].init.body.includes("title"), "the message leaves encrypted");
  assert.deepStrictEqual(await P.send(d, {}, keys, { fetchImpl: fake(410) }), { ok: false, status: 410, gone: true });
  assert.deepStrictEqual(await P.send(d, {}, keys, { fetchImpl: fake(500) }), { ok: false, status: 500, gone: false });
  assert.deepStrictEqual(await P.send({ ...d, endpoint: "https://evil.test/" }, {}, keys, { fetchImpl: fake(201) }), { ok: false, status: 0, gone: false });
  assert.strictEqual(calls.length, 3, "an unknown host is never contacted");
  console.log("webpush: ok");
})();
