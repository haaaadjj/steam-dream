import test from "node:test";
import assert from "node:assert/strict";
import { verify, provider, ns, steam } from "../lib/steam.ts";
const callback = "https://example.org/steam?state=test";
const identity = "https://steamcommunity.com/openid/id/70000000000000001";
function payload() {
  return new URLSearchParams({
    "openid.claimed_id": identity,
    "openid.identity": identity,
    "openid.signed":
      "claimed_id,identity,return_to,response_nonce,op_endpoint,assoc_handle",
    "openid.mode": "id_res",
    "openid.ns": ns,
    "openid.op_endpoint": provider,
    "openid.return_to": callback,
    "openid.response_nonce": new Date().toISOString().slice(0, 19) + "Znonce",
  });
}
test("OpenID rejects a modified callback, foreign authority, duplicates, stale nonce and missing signature fields", async () => {
  for (const [field, value] of [
    ["return_to", "https://example.com"],
    ["op_endpoint", "https://example.com"],
    ["response_nonce", "2000-01-01T00:00:00Znonce"],
    ["signed", "identity"],
    ["identity", identity + "1"],
  ]) {
    const p = payload();
    p.set("openid." + field, value);
    assert.equal(await verify(p, callback), null);
  }
  const p = payload();
  p.append("openid.identity", identity);
  assert.equal(await verify(p, callback), null);
});
test("OpenID requires a positive direct response from Steam (mock transport)", async (t) => {
  const remote = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, provider);
    assert.equal(options.body.get("openid.mode"), "check_authentication");
    return new Response("is_valid:false\n");
  });
  assert.equal(await verify(payload(), callback), null);
  remote.mock.mockImplementation(async () => new Response("is_valid:true\n"));
  assert.equal(await verify(payload(), callback), identity.slice(-17));
});
test("private or unavailable API data is unknown", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw Error("Offline");
  });
  assert.equal(await steam("IPlayerService/GetOwnedGames/v1", {}), null);
});
