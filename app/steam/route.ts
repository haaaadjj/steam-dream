import { database, session, origin } from "../../lib/db";
import { steam, verify } from "../../lib/steam";
import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const s = await session(),
    p = new URL(req.url).searchParams,
    t = p.get("state");
  try {
    if (
      !s.demo &&
      s.id &&
      t &&
      (await database(
        s,
        async (q) =>
          (
            await q(
              "delete from challenges where member=$1 and token=$2 and expires>now() returning member",
              [s.id, t],
            )
          ).length,
      ))
    ) {
      const id = await verify(p, origin() + "/steam?state=" + t);
      if (id) {
        const [account, games] =
          id && t.startsWith("signals-")
            ? await Promise.all([
                steam("ISteamUser/GetPlayerSummaries/v2", { steamids: id }),
                steam("IPlayerService/GetOwnedGames/v1", { steamid: id }),
              ])
            : [null, null];
        await database(s, (q) =>
          q(
            "insert into identities(member,steam,since_at,game_count) values($1,$2,$3,$4)",
            [
              s.id,
              id,
              account?.players?.[0]?.timecreated ?? null,
              games?.game_count ?? null,
            ],
          ),
        );
        return NextResponse.redirect(origin() + "/settings?ok=Steam+linked");
      }
    }
  } catch {}
  return NextResponse.redirect(
    origin() + "/settings?error=Steam+link+failed+or+already+in+use",
  );
}
