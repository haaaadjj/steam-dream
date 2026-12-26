import { syncGames } from "../../lib/sync";
import { database, live } from "../../lib/db";
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !live ||
    !secret ||
    req.headers.get("Authorization") !== "Bearer " + secret
  )
    return new Response(null, { status: 403 });
  const token = await database(
    { demo: false, id: null, key: "" },
    async (q) => {
      await q("select expire_gifts()");
      await q("delete from attempts where created<now()-interval '1 day'");
      await q("delete from challenges where expires<now()");
      await q("delete from cleanup_tickets where expires<now()");
      const [ticket] = await q(
        "insert into cleanup_tickets default values returning token",
      );
      return ticket.token;
    },
  );
  const response = await fetch(
    process.env.SUPABASE_URL + "/functions/v1/purge-evidence",
    {
      method: "POST",
      redirect: "error",
      headers: { "x-cleanup-ticket": token },
      signal: AbortSignal.timeout(25000),
    },
  );
  if (!response.ok) return new Response(null, { status: 502 });
  const catalog = await database({ demo: false, id: null, key: "" }, syncGames);
  return Response.json({ expired: (await response.json()).expired, catalog });
}
