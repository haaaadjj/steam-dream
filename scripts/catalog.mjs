// Import a reviewed list of Steam AppIDs only. Never take titles from clients.
import postgres from "postgres";
import { steam } from "../lib/steam.ts";
const apps = Array.from(new Set(process.argv.slice(2).map(Number)));
if (
  !apps.length ||
  apps.length > 50 ||
  apps.some((n) => !Number.isSafeInteger(n) || n < 1 || n > 2147483647)
)
  throw Error("Provide 1–50 positive AppIDs");
if (!process.env.DATABASE_URL || !process.env.STEAM_WEB_API_KEY)
  throw Error("Configure the server database and Steam Web API key first.");
const db = postgres(process.env.DATABASE_URL, {
  ssl: "require",
  prepare: false,
  max: 1,
});
try {
  for (const app of apps) {
    const result = await steam("IStoreService/GetAppList/v1", {
      last_appid: String(app - 1),
      max_results: "1",
      include_games: "true",
      include_dlc: "false",
      include_software: "false",
      include_videos: "false",
      include_hardware: "false",
    });
    const title = result?.apps
      ?.find((item) => item.appid === app)
      ?.name?.trim();
    if (!title) {
      console.warn("No verified match. Skipping", app);
      process.exitCode = 1;
      continue;
    }
    await db.begin(async (tx) => {
      await tx.unsafe(
        "insert into dream.games(app,title) values($1,$2) on conflict(app) do update set title=excluded.title",
        [app, title],
      );
      await tx.unsafe(
        "insert into dream.metadata(app) values($1) on conflict(app) do update set cached=now()",
        [app],
      );
    });
    console.log("Updated", app);
  }
} finally {
  await db.end();
}
