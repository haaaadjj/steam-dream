import { steam } from "./steam";
import type { Query } from "./db";
// Only trusted catalog records are accepted. Requests cannot supply an arbitrary title.
export async function syncGames(q: Query) {
  if (!process.env.STEAM_WEB_API_KEY) return { state: "no_key" };
  const [state] = await q(
    "select cursor_id from catalog_sync for update skip locked",
  );
  if (!state) return { state: "busy" };
  const data = await steam("IStoreService/GetAppList/v1", {
    include_games: "true",
    include_dlc: "false",
    include_software: "false",
    include_hardware: "false",
    include_videos: "false",
    last_appid: String(state.cursor_id),
    max_results: "10000",
  });
  if (!Array.isArray(data?.apps)) return { state: "unavailable" };
  const rows = data.apps.filter(
    (g) =>
      Number.isSafeInteger(g.appid) &&
      g.appid > 0 &&
      g.appid <= 2147483647 &&
      typeof g.name === "string" &&
      g.name.trim() &&
      g.name.length <= 150,
  );
  await q(
    `with imported as (insert into games(app,title) select distinct on(appid) appid,name from jsonb_to_recordset($1::text::jsonb) as x(appid int,name text) on conflict(app) do update set title=excluded.title returning app)
 insert into metadata(app) select app from imported on conflict(app) do update set cached=now()`,
    [JSON.stringify(rows.map(({ appid, name }) => ({ appid, name })))],
  );
  const next = data.have_more_results
    ? data.last_appid || data.apps.at(-1)?.appid
    : 0;
  await q("update catalog_sync set cursor_id=$1,updated=now()", [next || 0]);
  return { state: "ok", count: rows.length, more: Boolean(next) };
}
