/** A request to the gateway that hangs is dropped and asked again; an email is never given a limit, so it cannot go out twice. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const V = require("../mcp/vault-client.js");
const { sendMail } = require("../mcp/mailer.js");
const reply = (o, status = 200, headers = {}) => new Response(typeof o === "string" ? o : JSON.stringify(o), { status, headers });

(async () => {
  const keep = setInterval(() => {}, 1000);   // AbortSignal.timeout alone does not keep Node running
  const url = "https://example.test/exec";
  const hang = (u, init) => new Promise((_, no) => init.signal.addEventListener("abort", () => no(init.signal.reason)));

  await assert.rejects(V.postFollow(url, "{}", hang, 30), (e) => e.name === "TimeoutError");
  const second = (u, init) => (init.method === "POST" ? Promise.resolve(reply("", 302, { location: "https://example.test/out" })) : hang(u, init));
  await assert.rejects(V.postFollow(url, "{}", second, 30), (e) => e.name === "TimeoutError", "the redirect step is limited too");

  // Reading the vault: a hung request is followed by another one, each with a limit
  const vault = await V.encryptVault({ data: { expenses: [{ id: "x" }] } }, "made-up");
  let n = 0;
  const got = await V.fetchState({ gatewayUrl: url, password: "made-up", waitMs: 1, fetchImpl: async (u, init) => {
    assert.ok(init.signal instanceof AbortSignal);
    if (++n === 1) throw new DOMException("timed out", "TimeoutError");
    return reply({ ok: true, vault, rev: 7 });
  } });
  assert.strictEqual(got.rev, 7);
  assert.strictEqual(n, 2);
  assert.strictEqual(V.ANSWER_MS, 60000);

  // Saving, and the nightly expense read, pass the limit on
  await V.updateWith({ gatewayUrl: url, password: "made-up", make: () => null, fetchImpl: async (u, init) => { assert.ok(init.signal instanceof AbortSignal); return reply({ ok: true, vault, rev: 7 }); } });
  assert.ok(/fetchImpl, V\.ANSWER_MS\)/.test(fs.readFileSync(path.join(__dirname, "../mcp/daily-refresh.js"), "utf8")));

  let signal = "unset";
  await sendMail({ gatewayUrl: url, password: "made-up", subject: "s", text: "t", fetchImpl: async (u, init) => { signal = init.signal; return reply({ ok: true, sent: true }); } });
  assert.strictEqual(signal, undefined, "no limit on an email");

  clearInterval(keep);
  console.log("gateway timeout tests passed");
})().catch((e) => { console.error(e); process.exit(1); });
