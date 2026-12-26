import { createClient } from "@supabase/supabase-js";
import { database, live } from "../../lib/db";
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !live ||
    !secret ||
    req.headers.get("Authorization") !== "Bearer " + secret
  )
    return new Response(null, { status: 403 });
  const backend = { demo: false, id: null, key: "" } as const;
  const paths = await database(backend, async (q) => {
    await q("select expire_gifts()");
    await q("delete from attempts where created<now()-interval '1 day'");
    await q("delete from challenges where expires<now()");
    return (
      await q(
        "select path from evidence,rules where created<now()-retention*interval '1 day' limit 500",
      )
    ).map((e) => e.path);
  });
  if (paths.length) {
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!key) return new Response(null, { status: 503 });
    const client = createClient(process.env.SUPABASE_URL!, key, {
      auth: { persistSession: false },
    });
    const { error } = await client.storage.from("gift-evidence").remove(paths);
    if (error) return new Response(null, { status: 502 });
    await database(backend, (q) =>
      q("delete from evidence where path=any($1::text[])", [paths]),
    );
  }
  return Response.json({ expired: paths.length });
}
