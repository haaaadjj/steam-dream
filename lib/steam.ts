import postgres from "postgres";
export const provider = "https://steamcommunity.com/openid/login";
export const ns = "http://specs.openid.net/auth/2.0";
const allowed = new Set([
  "ISteamUser/GetPlayerSummaries/v2",
  "IPlayerService/GetOwnedGames/v1",
  "IStoreService/GetAppList/v1",
]);
type SteamResult = {
  players?: { timecreated?: number }[];
  games?: { appid: number }[];
  game_count?: number;
  apps?: { appid: number; name: string }[];
  have_more_results?: boolean;
  last_appid?: number;
};
const cache = new Map<
  string,
  { until: number; result: Promise<SteamResult | null> }
>();
let pool: postgres.Sql | undefined;
async function budget() {
  if (!process.env.DATABASE_URL) return false;
  pool ??= postgres(process.env.DATABASE_URL, {
    ssl: "require",
    prepare: false,
    max: 1,
    idle_timeout: 2,
    connect_timeout: 5,
  });
  const [row] =
    await pool`insert into dream.steam_usage(day,calls) values((now() at time zone 'utc')::date,1)
 on conflict(day) do update set calls=steam_usage.calls+1 where steam_usage.calls<1000 returning calls`;
  return Boolean(row);
}
export async function steam(path: string, args: Record<string, string>) {
  const key = process.env.STEAM_WEB_API_KEY?.trim();
  if (!key || !allowed.has(path)) return null;
  const query = new URLSearchParams(args);
  query.sort();
  const id = path + "?" + query;
  const prev = cache.get(id);
  if (prev && prev.until > Date.now()) return prev.result;
  const result = (async () => {
    try {
      if (!(await budget())) return null;
      const response = await fetch(
        "https://api.steampowered.com/" + path + "/?" + query,
        {
          headers: { "x-webapi-key": key },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(7000),
        },
      );
      if (response.ok) return (await response.json()).response as SteamResult;
    } catch {}
    return null;
  })();
  if (cache.size >= 128) cache.delete(cache.keys().next().value!);
  cache.set(id, { until: Date.now() + 120000, result });
  if (!(await result)) cache.delete(id);
  return result;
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
