import type { Query } from "./db";
import { ns, provider, steam } from "./steam";
export class Notice extends Error {}
export function fail(
  message = "This action is unavailable. Check your account and try again.",
): never {
  throw new Notice(message);
}

export async function mutate(
  q: Query,
  form: FormData,
  id: string,
  demo: boolean,
  origin: () => string,
) {
  const val = (k: string) => String(form.get(k) ?? "").trim();
  const need = (k: string) => val(k) || fail("Complete all required fields.");
  const op = val("op");
  let next = "",
    msg = "Changes saved";
  const target = val("target"),
    reason = val("reason"),
    num = Number(target),
    action = val("action");
  let proof = "";
  const one = async (sql: string, a: any[] = []) => (await q(sql, a))[0];
  await q("select 1 from profiles where id=$1 for update", [id]);
  const me = await one("select * from members where id=$1", [id]);
  if (!me && op === "profile") {
    const h = need("handle").toLowerCase();
    await q("insert into profiles(id,handle,name) values($1,$2,$3)", [
      id,
      h,
      need("name"),
    ]);
    await q("insert into wishlists(member) values($1)", [id]);
    next = "/settings";
    return { next, msg, proof };
  }
  if (!me) fail("Finish onboarding first.");
  if (!me.ok && !["appeal", "block", "read"].includes(op))
    fail("Account restricted. You can appeal in Settings.");
  if (
    !demo &&
    Number(
      (
        await one(
          "select count(*) from attempts where member=$1 and created>now()-interval '1 hour' and ($2=kind or $2='all')",
          [id, op],
        )
      ).count,
    ) >=
      ({
        reserve: 6,
        thread: 5,
        reply: 25,
        report: 10,
        add: 18,
        appeal: 2,
      }[op] ?? 60)
  )
    fail("Hourly limit reached. Please try later.");
  await q("insert into attempts(member,kind) values($1,$2)", [id, op]);
  await q("select expire_gifts()");
  switch (op) {
    case "profile":
      await q(
        "update profiles set name=$2,bio=$3,avatar=$4,banner=$5,history=$6,activity=$7,alerts=$8 where id=$1",
        [
          id,
          need("name"),
          val("bio"),
          +val("avatar"),
          +val("banner"),
          form.has("history"),
          form.has("activity"),
          form.has("alerts"),
        ],
      );
      break;
    case "steam": {
      if (demo || me.steam) fail();
      const token =
        (form.has("historySignals") ? "signals-" : "identity-") +
        crypto.randomUUID();
      await q(
        "insert into challenges values($1,$2,now()+interval '10 minutes') on conflict(member) do update set token=excluded.token,expires=excluded.expires",
        [id, token],
      );
      next =
        provider +
        "?" +
        new URLSearchParams({
          "openid.ns": ns,
          "openid.mode": "checkid_setup",
          "openid.return_to": origin() + "/steam?state=" + token,
          "openid.realm": origin() + "/",
          "openid.identity": ns + "/identifier_select",
          "openid.claimed_id": ns + "/identifier_select",
        });
      msg = "";
      break;
    }
    case "welcome":
      if (!me.steam || me.given || me.welcome !== "none") fail();
      await q("update profiles set welcome='pending' where id=$1", [id]);
      break;
    case "list":
      await q(
        "update wishlists set title=$2,description=$3,published=case when $4 then coalesce(published,now()) end,updated=now() where member=$1",
        [id, need("title"), val("description"), form.has("public")],
      );
      break;
    case "add":
    case "edit":
    case "remove":
      if (op === "add") {
        if (
          !(await one(
            "select 1 from rules where max_games>(select count(*) from items where member=$1 and not fulfilled)",
            [id],
          ))
        )
          fail("Wishlist full.");
        if (
          !(await one(
            "insert into items(member,app,reason,priority) values($1,$2,$3,$4) on conflict(member,app) do update set archived=false,fulfilled=false,reason=excluded.reason,priority=excluded.priority,updated=now() where items.archived returning id",
            [id, num, need("reason"), +val("priority")],
          ))
        )
          fail("This game is already on your wishlist or fulfilled.");
        next = "/wishlist";
      } else {
        if (
          await one(
            "select 1 from gifts where item=$1 and state not in ('Cancelled','Expired','Revoked')",
            [num],
          )
        )
          fail("Reserved or completed requests cannot be edited.");
        if (op === "edit")
          await q(
            "update items set priority=$3,reason=$4,updated=now() where member=$1 and id=$2",
            [id, num, +val("priority"), need("reason")],
          );
        else
          await q(
            "update items set archived=true,fulfilled=true,updated=now() where member=$1 and id=$2 and not fulfilled",
            [id, num],
          );
      }
      await q("update wishlists set updated=now() where member=$1", [id]);
      break;
    case "reserve":
      if (
        !demo &&
        !(await one(
          "select 1 from items i where i.id=$2 and (select count(*) from gift_pilot gp where gp.member in ($1,i.member))=2",
          [id, num],
        ))
      )
        fail("Both players need gifting pilot approval.");
      await q("select reserve_gift($1,$2,$3)", [id, num, form.has("welcome")]);
      next = "/gifts";
      msg = "Gift reserved for 24 hours";
      break;
    case "move": {
      await q("select move_gift($1,$2,$3,$4)", [id, num, action, reason]);
      if (action === "Sent" && !demo) {
        if (
          process.env.EVIDENCE_ENABLED !== "true" &&
          (form.get("proof") as File)?.size
        )
          fail("Uploads disabled until retention is configured.");
        const file = form.get("proof");
        if (file instanceof File && file.size) {
          if (
            file.size > 1048576 ||
            !["image/png", "image/webp", "image/jpeg"].includes(file.type)
          )
            fail("Choose a redacted PNG, JPEG or WebP under 1 MB.");
          proof = crypto.randomUUID();
          await q("insert into evidence(gift,path) values($1,$2)", [
            num,
            proof,
          ]);
        }
      }
      if (action === "Under Review" && !demo && form.has("checkOwnership")) {
        const game = await one(
          "select app from gifts join items on items.id=gifts.item where gifts.id=$1",
          [num],
        );
        const data = await steam("IPlayerService/GetOwnedGames/v1", {
          steamid: me.steam,
          "appids_filter[0]": String(game.app),
        });
        if (data?.games?.some((g: { appid: number }) => g.appid === game.app))
          await q("update gifts set ownership=true where id=$1", [num]);
      }
      msg = "Gift updated";
      break;
    }
    case "thanks":
      await q(
        "update gifts set thanks=$3 where id=$1 and recipient=$2 and state='Completed'",
        [num, id, reason],
      );
      break;
    case "block":
      await q("insert into blocks values($1,$2) on conflict do nothing", [
        id,
        target,
      ]);
      next = "/settings";
      break;
    case "unblock":
      await q("delete from blocks where member=$1 and target=$2", [id, target]);
      break;
    case "report":
    case "appeal":
      await q("insert into reports(member,target,detail) values($1,$2,$3)", [
        id,
        op === "appeal" ? "appeal/" + id : target,
        need("reason"),
      ]);
      msg = "Sent for moderation";
      break;
    case "read":
      await q("update notifications set seen=true where member=$1", [id]);
      break;
    case "thread": {
      const t = await one(
        "insert into threads(member,app,title,category,body,spoiler) values($1,$2,$3,$4,$5,$6) returning id",
        [
          id,
          +val("game"),
          need("title"),
          need("category"),
          need("body"),
          form.has("spoiler"),
        ],
      );
      next = "/thread/" + t.id;
      break;
    }
    case "reply":
    case "vote": {
      const thread = await one(
        "select member from threads where id=$1 and not hidden",
        [num],
      );
      if (!thread) fail();
      const parent = val("parent")
        ? await one(
            "select member from comments where id=$1 and thread=$2 and not hidden",
            [+val("parent"), num],
          )
        : thread;
      if (
        !parent ||
        (await one(
          "select 1 from blocks where (member=$1 and target in ($2,$3)) or (target=$1 and member in ($2,$3))",
          [id, parent.member, thread.member],
        ))
      )
        fail();
      if (op === "vote") {
        if (
          !(await one(
            "delete from votes where member=$1 and thread=$2 returning member",
            [id, num],
          ))
        )
          await q("insert into votes values($1,$2)", [id, num]);
      } else {
        await q(
          "insert into comments(thread,parent,member,body,spoiler) values($1,$2,$3,$4,$5)",
          [num, +val("parent") || null, id, need("body"), form.has("spoiler")],
        );
        if (parent.member !== id)
          await q("select notify_member($1,'Someone replied to you',$2)", [
            parent.member,
            "/thread/" + num,
          ]);
      }
      break;
    }
    case "moderate": {
      if (!me.admin || need("reason").length < 5)
        fail("Moderator access and a review note are required.");
      let who = target;
      if (action === "rules") {
        await q(
          "update rules set max_games=$1,generous=$2,champion=$3,welcome_days=$4,retention=$5",
          [
            "max_games",
            "generous",
            "champion",
            "welcome_days",
            "retention",
          ].map((k) => +need(k)),
        );
        who = "";
      } else if (["threads", "comments"].includes(action)) {
        who = (
          await one(
            "update " +
              (action === "threads" ? "threads" : "comments") +
              " set hidden=not hidden where id=$1 returning member",
            [num],
          )
        ).member;
      } else if (action === "resolve")
        who = (
          await one(
            "update reports set resolved=true where id=$1 returning member",
            [num],
          )
        ).member;
      else {
        if (id === target) fail();
        if (action === "approve") {
          if (
            !(await one(
              "update profiles set welcome='approved' where id=$1 and welcome='pending' and joined<=now()-(select welcome_days from rules)*interval '1 day' returning id",
              [target],
            ))
          )
            fail("Waiting period incomplete.");
        } else if (action === "hide")
          await q("update wishlists set hidden=not hidden where member=$1", [
            target,
          ]);
        else if (action !== "warn")
          await q(
            "update profiles set standing=$2,until_at=case when $3>0 and $2<>'banned' then now()+$3*interval '1 day' end where id=$1",
            [target, action, +val("days")],
          );
      }
      if (who)
        await q("select notify_member($1,$2,'/settings')", [
          who,
          "Moderator decision · " + action,
        ]);
      await q(
        "insert into moderation(actor,target,action,reason) values($1,$2,$3,$4)",
        [id, target, action, reason],
      );
      break;
    }
    default:
      fail();
  }

  return { next, msg, proof };
}
