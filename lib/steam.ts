export const provider = "https://steamcommunity.com/openid/login";
export const ns = "http://specs.openid.net/auth/2.0";
export async function steam(path: string, args: Record<string, string>) {
  const key = process.env.STEAM_WEB_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch(
      "https://api.steampowered.com/" +
        path +
        "/?" +
        new URLSearchParams({ ...args, key }),
      {
        cache: "no-store",
        signal: AbortSignal.timeout(4500),
        redirect: "error",
      },
    );
    if (r.ok) return (await r.json()).response;
  } catch {}
  return null;
}
export async function verify(p: URLSearchParams, callback: string) {
  const id = p.get("openid.claimed_id") || "";
  const signed = p.get("openid.signed")?.split(",") || [];
  if (
    [...p.keys()].some((k) => p.getAll(k).length > 1) ||
    !/^https:\/\/steamcommunity\.com\/openid\/id\/\d{17}$/.test(id) ||
    p.get("openid.identity") !== id ||
    p.get("openid.mode") !== "id_res" ||
    p.get("openid.ns") !== ns ||
    p.get("openid.op_endpoint") !== provider ||
    p.get("openid.return_to") !== callback ||
    ![
      "claimed_id",
      "identity",
      "return_to",
      "response_nonce",
      "op_endpoint",
      "assoc_handle",
    ].every((k) => signed.includes(k))
  )
    return null;
  const date = Date.parse(p.get("openid.response_nonce")?.slice(0, 20) || "");
  if (!Number.isFinite(date) || Math.abs(Date.now() - date) > 600000)
    return null;
  const body = new URLSearchParams(
    [...p].filter(([k]) => k.startsWith("openid.")),
  );
  body.set("openid.mode", "check_authentication");
  const r = await fetch(provider, {
    method: "POST",
    body,
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  return r.ok && /^is_valid:true\r?$/m.test(await r.text())
    ? id.slice(-17)
    : null;
}
