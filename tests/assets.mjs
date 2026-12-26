import { asset } from "../lib/assets.ts";
import { readFileSync, readdirSync } from "node:fs";
const dir = "supabase/migrations";
const games = readdirSync(dir).flatMap((f) =>
  [...readFileSync(dir + "/" + f, "utf8").matchAll(/\((\d+),'([^']+)'\)/g)].map(
    (m) => [+m[1], m[2]],
  ),
);
let index = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (index < games.length) {
      const [app, title] = games[index++];
      const checks = [];
      for (const type of ["cover", "header", "heroArt"]) {
        try {
          const r = await fetch(asset(app, type), {
            method: "HEAD",
            signal: AbortSignal.timeout(12000),
            redirect: "error",
          });
          checks.push(
            r.ok && r.headers.get("content-type")?.startsWith("image/")
              ? "ok"
              : type + "-" + r.status,
          );
        } catch {
          checks.push(type + "-offline");
        }
      }
      console.log(app, title, checks.join(" "));
      if (checks.some((x) => x !== "ok")) process.exitCode = 1;
    }
  }),
);
