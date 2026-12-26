import { database, session, Row } from "./db";
export const sorts = [
  "Recommended",
  "Recently Published",
  "Recently Updated",
  "Waiting Longest",
  "Eligible Members",
  "Highest Contributors",
  "Welcome Pool",
];
export async function load(
  route: string,
  slug: string,
  params: Record<string, string>,
) {
  const s = await session();
  const page = Math.min(100000, Math.max(1, Math.floor(+params.page) || 1)),
    search = "%" + String(params.q || "").slice(0, 80) + "%",
    sort = sorts.indexOf(params.sort);
  const app = /^[1-9][0-9]{0,8}$/.test(slug) ? Number(slug) : 0;
  const accountPage = ["login", "register", "reset", "recover"].includes(route);
  if (accountPage && !s.demo && !s.id) {
    const empty = (): Row[] => [];
    return {
      s,
      me: null,
      admin: false,
      rules: {} as Row,
      unread: 0,
      games: empty(),
      game: null,
      profile: null,
      members: empty(),
      counts: null,
      threads: empty(),
      comments: empty(),
      gifts: empty(),
      accounts: empty(),
      reports: empty(),
      audit: empty(),
      notes: empty(),
      blocks: empty(),
      actors: empty(),
      page,
      byApp: (_: number): Row => {
        throw new Error("No game data on account routes");
      },
    };
  }
  return database(s, async (q) => {
    const one = async (sql: string, a: any[] = []) => (await q(sql, a))[0];
    await q("select expire_gifts()");
    const me = s.id
      ? await one("select * from members where id=$1", [s.id])
      : null;
    if (me && !s.demo)
      me.pilot = Boolean(
        await one("select 1 from gift_pilot where member=$1", [me.id]),
      );
    const admin = route === "admin" && me?.admin && me.ok;
    const id = me?.id ?? null;
    const rules = await one("select * from rules");
    const unread = id
      ? (
          await one(
            "select count(*) n from notifications where member=$1 and not seen",
            [id],
          )
        ).n
      : 0;
    const blocked =
      "not exists(select 1 from blocks b where (b.member=$1 and b.target=m.id) or (b.target=$1 and b.member=m.id))";
    const games =
      accountPage ||
      [
        "admin",
        "gifts",
        "notifications",
        "settings",
        "onboarding",
        "privacy",
        "terms",
        "guidelines",
        "how",
        "about",
        "wishlist",
        "wishlists",
        "member",
      ].includes(route)
        ? []
        : route === "games"
          ? await q(
              "select * from games join metadata using(app) where $1='%%' or title ilike $1 or genre ilike $1 or studio ilike $1 or app::text=$3 order by (app::text=$3) desc,(lower(title)=lower($3)) desc,poster nulls last,title,app limit 13 offset $2",
              [
                search,
                (page - 1) * 12,
                String(params.q || "")
                  .trim()
                  .slice(0, 80),
              ],
            )
          : await q(
              "select * from games join metadata using(app) where poster is not null or app=$1 order by poster nulls last",
              [app],
            );
    const game = games.find((g) => g.app === app);
    const profile =
      route === "member"
        ? await one(
            "select * from members m where handle=$2 and (ok or id=$1) and " +
              blocked,
            [id, slug],
          )
        : null;
    const own = route === "wishlist" || route === "member";
    const home = !route;
    const members =
      home || route === "wishlists" || own || route === "game"
        ? await q(
            `
select m.*,${s.demo ? "true" : "exists(select 1 from gift_pilot gp where gp.member=m.id)"} pilot,w.title,w.description,w.published,w.updated,w.hidden,
coalesce((select json_agg(i order by i.priority desc,i.id) from items i where i.member=m.id and not fulfilled),'[]') items
from members m join wishlists w on w.member=m.id where ${blocked}
and ((m.ok and w.published is not null and not w.hidden) or (m.id=$1 and $2))
and ($3::uuid is null or m.id=$3)
and (m.name ilike $4 or m.handle ilike $4 or w.title ilike $4 or exists(select 1 from items i join games g using(app) where i.member=m.id and not fulfilled and g.title ilike $4))
and ($5=0 or exists(select 1 from items i where i.member=m.id and i.app=$5 and not fulfilled))
${own ? "" : "and exists(select 1 from items i where i.member=m.id and not fulfilled)"}
${sort === 4 ? "and eligible" : sort === 6 ? "and newcomer" : ""}
order by ${["eligible desc,w.published asc", "w.published desc", "w.updated desc", "w.published asc", "w.published asc", "given desc", "w.published asc"][sort] || "eligible desc,w.published asc"},m.id limit ${home ? 3 : 13} offset $6`,
            [
              id,
              own,
              own
                ? profile?.id || id || "00000000-0000-0000-0000-000000000000"
                : null,
              search,
              route === "game" ? app : 0,
              home ? 0 : (page - 1) * 12,
            ],
          )
        : [];
    const counts = game
      ? await one(
          `select count(*) total,count(*) filter(where eligible) ready from members m join wishlists w on w.member=m.id join items i on i.member=m.id where ${blocked} and ok and published is not null and not hidden and not fulfilled and app=$2`,
          [id, app],
        )
      : null;
    const threads = ["activity", "", "discussions", "thread", "game"].includes(
      route,
    )
      ? await q(
          `select t.*,m.handle,m.name,m.avatar,g.title game,(select count(*) from votes where thread=t.id) votes,(select count(*) from comments where thread=t.id and not hidden) replies,exists(select 1 from votes where thread=t.id and member=$1) voted from threads t join members m on t.member=m.id join games g using(app) where not t.hidden and m.ok and ${blocked} and (t.title ilike $2 or t.body ilike $2 or g.title ilike $2) and ($3=0 or t.app=$3) and ($4=0 or t.id=$4) order by ${params.sort === "Top" ? "votes desc," : ""}t.created desc limit ${home ? 3 : 13} offset $5`,
          [
            id,
            search,
            route === "game" ? app : 0,
            route === "thread" ? app : 0,
            home ? 0 : (page - 1) * 12,
          ],
        )
      : [];
    const comments =
      route === "thread"
        ? await q(
            `select c.*,m.name,m.handle,m.avatar from comments c join members m on c.member=m.id where thread=$2 and not hidden and ok and ${blocked} order by c.created limit 200`,
            [id, app],
          )
        : [];
    const gifts =
      admin ||
      (route === "gifts" && me) ||
      profile?.history ||
      ["activity", ""].includes(route)
        ? await q(
            `select g.*,a.name giver,b.name receiver,b.steam,b.handle recipient_handle,a.handle sender_handle,i.app,e.path,
(select count(*)::int from gifts x where x.sender=g.sender and x.state='Completed' and (x.changed,x.id)<=(g.changed,g.id)) ordinal,
not exists(select 1 from gifts x where x.recipient=g.recipient and x.state='Completed' and (x.changed,x.id)<(g.changed,g.id)) first_received,
(select count(*) from gifts x where (x.sender,x.recipient) in ((g.sender,g.recipient),(g.recipient,g.sender)) and x.id<>g.id) pairs
from gifts g join members a on a.id=g.sender join members b on b.id=g.recipient join items i on i.id=g.item left join evidence e on e.gift=g.id
where ${admin ? "true" : route === "gifts" ? "$1 in(g.sender,g.recipient)" : "g.state='Completed' and a.ok and b.ok and a.history and b.history and not exists(select 1 from blocks z where (z.member=$2 and z.target in(g.sender,g.recipient)) or (z.target=$2 and z.member in(g.sender,g.recipient))) and ($1::uuid is null or $1 in (g.sender,g.recipient))" + (profile ? "" : " and a.activity and b.activity")} order by ${admin ? "(g.state in ('Under Review','Disputed')) desc," : ""}g.changed desc limit 13 offset ${(page - 1) * 12}`,
            admin ? [] : route === "gifts" ? [id] : [profile?.id ?? null, id],
          )
        : [];
    const required = new Set<number>([
      ...members.flatMap((m) => m.items.map((i: Row) => i.app)),
      ...gifts.map((g) => g.app),
      ...threads.map((t) => t.app),
    ]);
    for (const g of games) required.delete(g.app);
    if (required.size)
      games.push(
        ...(await q(
          "select * from games join metadata using(app) where app=any($1::int[])",
          [Array.from(required)],
        )),
      );
    const accounts = admin
      ? await q(
          "select * from members where handle ilike $1 order by (welcome='pending') desc,joined desc limit 13 offset $2",
          [search, (page - 1) * 12],
        )
      : [];
    const reports = admin
      ? await q(
          "select * from reports where not resolved order by created limit 100",
        )
      : [];
    const audit = admin
      ? await q("select * from moderation order by created desc limit 50")
      : [];
    const notes =
      route === "notifications" && id
        ? await q(
            "select * from notifications where member=$1 order by created desc limit 13 offset $2",
            [id, (page - 1) * 12],
          )
        : [];
    const blocks =
      route === "settings" && id
        ? await q(
            "select p.* from profiles p join blocks b on b.target=p.id where b.member=$1",
            [id],
          )
        : [];
    const actors = s.demo
      ? await q("select id,name,admin from profiles order by handle")
      : [];
    return {
      s,
      me,
      admin,
      rules,
      unread,
      games,
      game,
      profile,
      members,
      counts,
      threads,
      comments,
      gifts,
      accounts,
      reports,
      audit,
      notes,
      blocks,
      actors,
      page,
      byApp: (n: number) => games.find((x) => x.app === n) as Row,
    };
  });
}
