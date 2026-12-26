import { Spotlight, Artwork } from "../artwork";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  BookOpen,
  ChevronDown,
  Gift,
  Heart,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { act } from "../../lib/actions";
import { live, Row } from "../../lib/db";
import { load, sorts } from "../../lib/data";
import { Avatar, Cover, Logo } from "../art";
import { Modal, Sort, Submit } from "../widgets";
import { articles } from "../articles";
export const dynamic = "force-dynamic";
const repo = "https://github.com/haaaadjj/steam-dream";
const store = (app: number) =>
  "https://store.steampowered.com/app/" + app + "/";
const date = (t: string | number) =>
  new Date(t).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
function since(t: string) {
  const h = (Date.now() - new Date(t).getTime()) / 3600000;
  return h < 1
    ? "Just now"
    : h < 24
      ? Math.floor(h) + "h ago"
      : Math.floor(h / 24) + "d ago";
}
type Node = React.ReactNode;
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string>>;
};
export default async function Page(props: Props) {
  const path = (await props.params).path || [],
    params = await props.searchParams;
  const [r = "", slug = ""] = path,
    back = "/" + path.join("/");
  const {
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
    byApp,
  } = await load(r, slug, params);
  const home = !r,
    tab = params.tab,
    own = members[0],
    demo = s.demo;
  if (
    path.length > 2 ||
    (r === "member" && !profile) ||
    (r === "game" && !game) ||
    (r === "thread" && !threads.length)
  )
    notFound();
  if (
    [
      "wishlist",
      "settings",
      "gifts",
      "notifications",
      "onboarding",
      "admin",
    ].includes(r) &&
    !s.id
  )
    redirect("/login");
  if (s.id && !me && r !== "onboarding" && !articles[r])
    redirect("/onboarding");
  if (r === "onboarding" && me) redirect("/settings");
  if (r === "admin" && !admin) notFound();
  function form(
    op: string,
    label: Node,
    target: string | number = "",
    children?: Node,
    style = "btn",
    action = "",
  ) {
    return (
      <form action={act} className={children ? "fields" : "inline-flex"}>
        {Object.entries({ op, target, back, action })
          .filter(([, v]) => v !== "")
          .map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        {children}
        <Submit style={style}>{label}</Submit>
      </form>
    );
  }
  const search = (placeholder: string, action = back) => (
    <form className="search" action={action}>
      {tab && action === back && <input type="hidden" name="tab" value={tab} />}
      <Search size={18} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        defaultValue={params.q}
        name="q"
      />
      <button aria-label="Search">
        <ArrowRight size={18} />
      </button>
    </form>
  );
  const nav = [
    ["", "Home"],
    ["wishlists", "Wishlists"],
    ["games", "Games"],
    ["discussions", "Discussions"],
    ["gifts", "Gift Center"],
  ].map(([key, label]) => (
    <Link
      key={key}
      href={"/" + key}
      aria-current={
        key ===
        ({ game: "games", member: "wishlists", thread: "discussions" }[r] ?? r)
          ? "page"
          : undefined
      }
    >
      {label}
    </Link>
  ));
  const personal = (
    <>
      <Link href="/notifications">
        <Bell />
        Notifications
      </Link>
      <Link href="/wishlist">
        <Heart />
        My Wishlist
      </Link>
      {me && (
        <Link href={"/member/" + me.handle}>
          <Users />
          My Profile
        </Link>
      )}
      <Link href="/settings">
        <Settings />
        Settings
      </Link>
      {me?.admin && (
        <Link href="/admin">
          <ShieldCheck />
          Administration
        </Link>
      )}
      <Link href="/how">
        <BookOpen />
        How Gifting Works
      </Link>
      {demo
        ? form("exit", live ? "Leave Demo" : "Reset Demo", "", null, "textbtn")
        : form("logout", "Log Out", "", null, "textbtn")}
    </>
  );
  const flag = (target: string) => (
    <Modal style="subtle" label="Report">
      <h2>Report a Concern</h2>
      {form(
        "report",
        "Submit Report",
        target,
        <label>
          What happened?
          <textarea name="reason" maxLength={1000} required />
        </label>,
      )}
    </Modal>
  );
  const name = (m: Row) => (
    <Link className="name" href={"/member/" + m.handle}>
      <Avatar n={m.avatar} />
      <span>
        <strong>
          {m.name}
          {m.steam && (
            <BadgeCheck aria-label="Steam linked" className="check" />
          )}
        </strong>
        <small>{m.rank || "@" + m.handle}</small>
      </span>
    </Link>
  );
  const status = (m: Row) => (
    <span className={"status " + (m.eligible || m.newcomer ? "ready" : "")}>
      <i />
      {m.eligible
        ? "Eligible"
        : m.newcomer
          ? "Welcome Pool"
          : m.busy
            ? "Reserved"
            : "Not Eligible"}
    </span>
  );
  function gift(m: Row, i: Row) {
    if (m.id === me?.id)
      return (
        <Link href="/wishlist" className="subtle">
          Edit Wishlist
        </Link>
      );
    if (!demo && (!me?.pilot || !m.pilot))
      return (
        <Link href="/how" className="subtle">
          Gifting Pilot
        </Link>
      );
    if (!m.eligible && !m.newcomer)
      return (
        <Link href="/how" className="subtle">
          Why Ineligible?
        </Link>
      );
    return (
      <Modal
        style="btn small"
        label={
          <>
            <Gift />
            Gift Game
          </>
        }
      >
        <h2>Gift {byApp(i.app).title}</h2>
        <p>
          Reserve this game for {m.name} for 24 hours.{" "}
          {demo
            ? "This is a simulation. No purchases or messages will be sent."
            : "Only purchase through Steam after checking region, ownership and friendship requirements."}
        </p>
        {!me?.steam ? (
          <Link className="btn" href={me ? "/settings" : "/login"}>
            Sign In and Link Steam
          </Link>
        ) : (
          form(
            "reserve",
            "Reserve Gift",
            i.id,
            m.newcomer ? (
              <label>
                <input type="checkbox" name="welcome" required /> I choose to
                give a starter gift through the Welcome Pool.
              </label>
            ) : null,
          )
        )}
      </Modal>
    );
  }
  const item = (m: Row, i: Row) => (
    <div className="row" key={i.id}>
      <Cover game={byApp(i.app)} />
      <div className="grow">
        <Link href={"/game/" + i.app}>
          <b>{byApp(i.app).title}</b>
        </Link>
        <small>
          Priority {i.priority}/5 · {date(i.created)}
        </small>
        <p>{i.reason}</p>
      </div>
      {gift(m, i)}
    </div>
  );
  const empty = (text: string) => <p className="box empty">{text}</p>;
  const pager = (rows: Row[]) => {
    const url = (n: number) =>
      back + "?" + new URLSearchParams({ ...params, page: String(n) });
    return (
      <div className="flex gap-5">
        {page > 1 && <Link href={url(page - 1)}>← Previous</Link>}
        {rows.length > 12 && <Link href={url(page + 1)}>Next →</Link>}
      </div>
    );
  };
  const feed = (
    <>
      {members.length ? (
        <div className="cards">
          {members.slice(0, 12).map((m) => (
            <article key={m.id} className="box wish">
              <div className="between">
                {name(m)}
                {status(m)}
              </div>
              <p>{m.description || m.title}</p>
              <div className="covers">
                {m.items.slice(0, 3).map((i: Row) => (
                  <Cover key={i.id} game={byApp(i.app)} />
                ))}
              </div>
              <div className="between meta">
                <span>
                  <Gift />
                  {m.given} given · {m.received} received
                </span>
                <time>{since(m.published)}</time>
              </div>
              <div className="between">
                <Link className="view" href={"/member/" + m.handle}>
                  View Wishlist <ArrowRight />
                </Link>
                {gift(m, m.items[0])}
              </div>
            </article>
          ))}
        </div>
      ) : (
        empty(
          "No matching wishlists. Try a different filter or publish your own.",
        )
      )}
      {pager(members)}
    </>
  );
  const priority = (i?: Row) => (
    <>
      <label>
        Why do you want this game?
        <textarea
          required
          maxLength={300}
          name="reason"
          defaultValue={i?.reason}
        />
      </label>
      <label>
        Priority · 5 is highest
        <select name="priority" defaultValue={i?.priority || 3}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
    </>
  );
  const add = (g: Row) => (
    <Modal
      label={
        <>
          <Plus />
          Add to Wishlist
        </>
      }
      style="btn small"
    >
      <h2>{g.title}</h2>
      {me ? (
        form("add", "Add Game", g.app, priority())
      ) : (
        <Link href="/login">Sign in to continue →</Link>
      )}
    </Modal>
  );
  const catalog = (
    <div className="catalog">
      {games.slice(0, 12).map((g) => (
        <article key={g.app}>
          <Cover game={g} />
          <Link href={"/game/" + g.app} title={g.title}>
            <b>{g.title}</b>
          </Link>
          <small>{g.genre}</small>
          {add(g)}
        </article>
      ))}
    </div>
  );
  const spoiler = (c: Row) =>
    c.spoiler ? (
      <details>
        <summary>Spoiler · Show</summary>
        <p>{c.body}</p>
      </details>
    ) : (
      <p>{c.body}</p>
    );
  const reply = (parent?: number) => (
    <Modal label="Reply" style="view">
      <h2>Post a Reply</h2>
      {form(
        "reply",
        "Reply",
        slug,
        <>
          <input type="hidden" name="parent" value={parent || ""} />
          <label>
            Reply
            <textarea required name="body" maxLength={2000} />
          </label>
          <label>
            <input type="checkbox" name="spoiler" /> Contains spoilers
          </label>
        </>,
      )}
    </Modal>
  );
  const discussion = (
    <>
      {!home && (
        <div className="toolbar">
          {search("Search discussions…")}
          <Sort options={["Newest", "Top"]} value={params.sort} />
          <Modal
            label={
              <>
                <Plus />
                New Thread
              </>
            }
          >
            <h2>Start a Discussion</h2>
            {me ? (
              form(
                "thread",
                "Publish Thread",
                "",
                <>
                  <label>
                    Game
                    <select name="game" defaultValue={game?.app}>
                      {games.map((g) => (
                        <option key={g.app} value={g.app}>
                          {g.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Topic
                    <select name="category">
                      <option>Gameplay</option>
                      <option>Recommendations</option>
                      <option>Co-op</option>
                      <option>General</option>
                    </select>
                  </label>
                  <label>
                    Title
                    <input required name="title" maxLength={120} />
                  </label>
                  <label>
                    Message
                    <textarea required name="body" maxLength={3000} />
                  </label>
                  <label>
                    <input type="checkbox" name="spoiler" /> Contains spoilers
                  </label>
                </>,
              )
            ) : (
              <Link href="/login">Sign In</Link>
            )}
          </Modal>
        </div>
      )}
      {threads.length
        ? threads.slice(0, 12).map((t) => (
            <div className="row" key={t.id}>
              <Cover game={byApp(t.app)} wide />
              <div className="grow">
                <Link href={"/thread/" + t.id}>
                  <b>{t.title}</b>
                </Link>
                <small>
                  {t.game} · {t.category} · {t.name} · {since(t.created)}
                </small>
              </div>
              <span className="meta">
                <ArrowUp />
                {t.votes} <MessageSquare />
                {t.replies}
              </span>
            </div>
          ))
        : empty("No discussions yet. Start a thread about this game.")}
      {pager(threads)}
    </>
  );
  const activity = gifts.slice(0, home ? 4 : 12).map((g) => (
    <div className="row" key={g.id}>
      <Gift />
      <div>
        <Link href={"/member/" + g.sender_handle}>{g.giver}</Link> gifted{" "}
        <b>{byApp(g.app).title}</b> to{" "}
        <Link href={"/member/" + g.recipient_handle}>{g.receiver}</Link>
        <small>
          {date(g.changed)}
          {g.first_received && " · First gift received"}
          {[1, rules.generous, rules.champion].includes(g.ordinal) &&
            " · " + g.ordinal + " given"}
        </small>
        {g.thanks && <p>“{g.thanks}”</p>}
      </div>
    </div>
  ));
  const header = (title: string, side?: Node) => (
    <div className="between section">
      <h2>{title}</h2>
      {side}
    </div>
  );
  const more = (href: string) => (
    <Link className="view" href={href}>
      View All <ArrowRight />
    </Link>
  );
  const switcher = (
    <Modal
      label={
        <>
          <span className="dot" />
          Demo Mode
          <ChevronDown size={13} />
        </>
      }
      style="demo"
    >
      <h2>Demo Mode</h2>
      <p>
        All members and activity are fictional. Up to 50 actions are stored
        temporarily in this browser. Do not enter personal information. No
        purchases are made. Switch roles to test gift confirmation and review.
        For a gift from NightOwl to Mochi, confirm as Mochi and review as Nova.
      </p>
      {form(
        "switch",
        "Switch Member",
        "",
        <label>
          Demo member
          <select name="target" defaultValue={me?.id}>
            {actors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.admin ? " · Moderator" : ""}
              </option>
            ))}
          </select>
        </label>,
      )}
      {form("exit", live ? "Leave Demo" : "Reset Demo", "", null, "view")}
    </Modal>
  );
  function center(g: Row) {
    const sender = me!.id === g.sender,
      recipient = me!.id === g.recipient,
      state = g.state;
    const move = (to: string, label = to, review = false) =>
      form(
        "move",
        label,
        g.id,
        review ? (
          <label>
            Review rationale
            <input name="reason" required minLength={5} />
          </label>
        ) : to === "Under Review" && !demo && process.env.STEAM_WEB_API_KEY ? (
          <label>
            <input type="checkbox" name="checkOwnership" /> Check my Steam
            library for this game and save a positive ownership signal for
            review. This cannot identify the giver.
          </label>
        ) : to === "Sent" &&
          !demo &&
          process.env.EVIDENCE_ENABLED === "true" ? (
          <label>
            Optional redacted screenshot · under 1 MB
            <input
              type="file"
              name="proof"
              accept="image/png,image/jpeg,image/webp"
            />
          </label>
        ) : null,
        "btn small",
        to,
      );
    return (
      <article className="box stack" key={g.id}>
        <div className="row">
          <Cover game={byApp(g.app)} wide />
          <div>
            <small>
              #{g.id} · {g.giver} → {g.receiver}
            </small>
            <h3>{byApp(g.app).title}</h3>
            <b className="accent">{state}</b>
            {g.starter && <small>Starter gift</small>}
          </div>
        </div>
        {admin ? (
          <>
            <p>
              {g.pairs} other gifts between these accounts · Ownership signal{" "}
              {g.ownership ? "present" : "unavailable"}. Check value, prior
              exchanges, redaction and independent evidence. Ownership alone
              proves neither purchase nor sender.
            </p>
            {g.path && !sender && !recipient && (
              <a href={"/proof/" + g.id}>View Private Evidence ↗</a>
            )}
            {!sender && !recipient && (
              <>
                {state === "Under Review" &&
                  move("Completed", "Approve Credit", true)}
                {state === "Completed" &&
                  move("Revoked", "Revoke Credit", true)}
                {state === "Disputed" &&
                  move(
                    "Awaiting Recipient Confirmation",
                    "Request Confirmation Again",
                    true,
                  )}
                {[
                  "Under Review",
                  "Sent",
                  "Awaiting Recipient Confirmation",
                  "Disputed",
                ].includes(state) && move("Cancelled", "Reject Gift", true)}
              </>
            )}
          </>
        ) : (
          <>
            {["Reserved", "Awaiting Steam Purchase"].includes(state) && (
              <small>Expires {new Date(g.expires).toUTCString()}</small>
            )}
            {sender &&
              state === "Reserved" &&
              move("Awaiting Steam Purchase", "Review Steam Checkout")}
            {sender && state === "Awaiting Steam Purchase" && (
              <>
                <p>
                  {demo
                    ? "Demo only. Simulate checkout below."
                    : "Open the public Steam wishlist if visible. Confirm the exact game, recipient, ownership, regional restrictions and gift option at Steam checkout. You may need to add the recipient as a friend. Never send keys. Redact names, payment details and order numbers from evidence."}
                </p>
                {!demo && (
                  <div className="tools">
                    <a href={"https://steamcommunity.com/profiles/" + g.steam}>
                      Verified Steam Profile ↗
                    </a>
                    <a
                      href={
                        "https://store.steampowered.com/wishlist/profiles/" +
                        g.steam +
                        "/"
                      }
                    >
                      Steam Wishlist ↗
                    </a>
                    <a href={store(g.app)}>Steam Store ↗</a>
                  </div>
                )}
                {move("Sent", "Mark Sent")}
              </>
            )}
            {sender && state === "Sent" && (
              <>
                {!g.path &&
                  !demo &&
                  process.env.EVIDENCE_ENABLED === "true" &&
                  move("Sent", "Retry Evidence Upload")}
                {move(
                  "Awaiting Recipient Confirmation",
                  "Request Confirmation",
                )}
              </>
            )}
            {recipient &&
              state === "Awaiting Recipient Confirmation" &&
              move("Under Review", "I Accepted the Gift")}
            {["Reserved", "Awaiting Steam Purchase"].includes(state) &&
              move("Cancelled", "Cancel Reservation")}
            {[
              "Sent",
              "Awaiting Recipient Confirmation",
              "Under Review",
            ].includes(state) && move("Disputed", "Dispute Gift")}
            {recipient &&
              state === "Completed" &&
              form(
                "thanks",
                "Save Thank-You",
                g.id,
                <label>
                  Message visible with public history
                  <textarea
                    name="reason"
                    defaultValue={g.thanks}
                    maxLength={300}
                  />
                </label>,
              )}
            {flag("gift/" + g.id)}
          </>
        )}
      </article>
    );
  }
  const moderate = (target: string, action: string, label: string) =>
    form(
      "moderate",
      label,
      target,
      <label>
        Moderator note
        <input required minLength={5} name="reason" />
      </label>,
      "btn small",
      action,
    );
  let body: Node;
  if (home)
    body = (
      <>
        <Spotlight
          games={[1245620, 1086940, 367520, 1091500]
            .map(byApp)
            .filter(Boolean)
            .map((g) => ({ app: g.app, title: g.title }))}
        >
          <h1>
            Gift a Game.
            <br />
            <em>Make Their Day.</em>
          </h1>
          <p>
            Build a wishlist, discover games on Steam, and help another player
            find their next favorite.
          </p>
          <div className="tools">
            <Link className="btn" href={me ? "/wishlists" : "/register"}>
              <Gift />
              {me ? "Explore Wishlists" : "Create a Wishlist"}
            </Link>
            <Link className="btn secondary" href="/how">
              How It Works <ArrowUpRight />
            </Link>
          </div>
        </Spotlight>
        {!demo && (
          <>
            {header(
              "Discover Games",
              <Link className="view" href="/games">
                Browse All <ArrowRight />
              </Link>,
            )}
            <div className="catalog picks">
              {[367520, 1091500, 413150, 1145360, 1086940, 620]
                .map(byApp)
                .filter(Boolean)
                .map((g) => (
                  <article key={g.app}>
                    <Cover game={g} />
                    <Link href={"/game/" + g.app}>
                      <b>{g.title}</b>
                    </Link>
                    <small>{g.genre}</small>
                  </article>
                ))}
            </div>
          </>
        )}
        {header(
          "Community Wishlists",
          <div className="tools">
            <Sort options={sorts} value={params.sort} />
            {more("/wishlists")}
          </div>,
        )}
        {members.length ? (
          feed
        ) : (
          <section className="start">
            <Gift />
            <div>
              <h3>Share Your First Wishlist</h3>
              <p>
                Pick a game, write why you want to play it, and publish your
                list. Gifting is limited to approved testers.
              </p>
            </div>
            <Link className="btn" href={me ? "/wishlist" : "/register"}>
              Get Started <ArrowRight />
            </Link>
            {!me && form("preview", "Explore Demo", "", null, "view")}
          </section>
        )}
        {threads.length > 0 && (
          <>
            {header("Latest Discussions", more("/discussions"))}
            {discussion}
          </>
        )}
        {activity.length > 0 && (
          <>
            {header("Community Activity", more("/activity"))}
            {activity}
          </>
        )}
      </>
    );
  else if (r === "wishlists")
    body = (
      <>
        <h1>Explore Wishlists</h1>
        <div className="toolbar">
          {search("Search by game or member…")}
          <Sort options={sorts} value={params.sort} />
          <Link className="btn" href="/wishlist">
            <Heart />
            My Wishlist
          </Link>
        </div>
        {feed}
      </>
    );
  else if (r === "games")
    body = (
      <>
        <h1>Browse Games</h1>
        {search("Search titles, genres, studios or AppIDs…")}
        {catalog}
        <p className="noresults">
          No matching games in the local catalog.{" "}
          <a
            className="view"
            href={
              "https://store.steampowered.com/search/?term=" +
              encodeURIComponent(params.q || "")
            }
          >
            Search Steam ↗
          </a>
        </p>
        {pager(games)}
      </>
    );
  else if (r === "game" && game)
    body = (
      <>
        <section className="feature">
          <Artwork
            app={game.app}
            title={game.title}
            priority
            format="heroArt"
          />
          <Cover game={game} />
          <div>
            <small>
              {[game.genre, game.studio].filter(Boolean).join(" · ")}
            </small>
            <h1>{game.title}</h1>
            <p>
              {counts?.total} requesting · {counts?.ready} eligible
            </p>
            <div className="tools">
              {add(game)}
              <a className="view" href={store(game.app)}>
                Steam Store <ArrowUpRight />
              </a>
            </div>
          </div>
        </section>
        <div className="tabs">
          {["Overview", "Wishlists", "Discussions"].map((x) => (
            <Link
              key={x}
              aria-current={(tab || "Overview") === x ? "page" : undefined}
              href={back + "?tab=" + x}
            >
              {x}
            </Link>
          ))}
        </div>
        {tab === "Discussions" ? (
          discussion
        ) : (
          <>
            {!tab || tab === "Overview" ? (
              <p>
                {game.genre && game.studio && (
                  <>
                    {game.title} is a {game.genre.toLowerCase()} game from{" "}
                    {game.studio}.{" "}
                  </>
                )}
                Check Steam for current availability and system requirements. ·
                AppID {game.app}
              </p>
            ) : null}
            {header("Member Requests")}
            {members.slice(0, 12).map((m) => (
              <article key={m.id} className="box stack">
                {name(m)}
                <small>
                  {m.given} given · {m.received} received · {m.helped} helped
                </small>
                {item(
                  m,
                  m.items.find((i: Row) => i.app === game.app),
                )}
              </article>
            ))}
            {!members.length && empty("Nobody has requested this game yet.")}
            {pager(members)}
          </>
        )}
      </>
    );
  else if (r === "member" && profile) {
    const m = profile;
    body = (
      <>
        <section className={"banner b" + m.banner}>
          {name(m)}
          <p>
            @{m.handle} · Member since {date(m.joined)}
          </p>
          <p>{m.bio}</p>
          <div className="tools">
            {status(m)}
            <span>
              {m.given} given · {m.received} received · {m.helped} helped
            </span>
            {!demo && m.steam && (
              <a href={"https://steamcommunity.com/profiles/" + m.steam}>
                Steam ↗
              </a>
            )}
          </div>
        </section>
        <div className="tools">
          {[
            m.given > 0 && "First Gift",
            m.helped >= 5 && "Five Unique Recipients",
            m.helped >= 3 &&
              m.given >= rules.generous &&
              m.ok &&
              !m.flagged &&
              "Trusted Giver",
            m.received >= 2 && "Reliable Recipient",
            m.founding && "Founding Member",
          ]
            .filter(Boolean)
            .map((b) => (
              <span className="badge" key={b}>
                <ShieldCheck />
                {b}
              </span>
            ))}
        </div>
        {me && m.id !== me.id && (
          <div className="tools">
            {form("block", "Block Member", m.id, null, "subtle")}
            {flag("member/" + m.handle)}
          </div>
        )}
        {header(own?.title || "Wishlist")}
        <p>{own?.description}</p>
        {own?.items.length
          ? own.items.map((i: Row) => item(m, i))
          : empty("No public requests.")}
        {m.history && (
          <>
            {header("Public Gift History")}
            {activity}
            {pager(gifts)}
          </>
        )}
      </>
    );
  } else if (r === "wishlist")
    body = (
      <>
        <div className="between">
          <h1>My Wishlist</h1>
          <Link className="btn" href="/games">
            <Plus />
            Add Game
          </Link>
        </div>
        <p>
          {own.items.length} of {rules.max_games} games ·{" "}
          {own.hidden
            ? "Hidden by moderation"
            : own.published
              ? "Published"
              : "Private draft"}
        </p>
        <details className="box" open={!own.published}>
          <summary>Edit Wishlist</summary>
          {form(
            "list",
            "Save Wishlist",
            "",
            <>
              <label>
                Title
                <input name="title" required defaultValue={own.title} />
              </label>
              <label>
                Description
                <textarea name="description" defaultValue={own.description} />
              </label>
              <label>
                <input
                  type="checkbox"
                  name="public"
                  defaultChecked={!!own.published}
                />{" "}
                Publish wishlist
              </label>
            </>,
          )}
        </details>
        {own.items.map((i: Row) => (
          <div className="row" key={i.id}>
            <Cover game={byApp(i.app)} />
            <div className="grow">
              <h3>{byApp(i.app).title}</h3>
              <p>{i.reason}</p>
              <small>
                Priority {i.priority} · Updated {date(i.updated)}
              </small>
            </div>
            <Modal label="Edit" style="view">
              <h2>Edit Request</h2>
              {form("edit", "Save", i.id, priority(i))}
            </Modal>
            {form("remove", "Remove", i.id, null, "subtle")}
          </div>
        ))}
      </>
    );
  else if (r === "discussions")
    body = (
      <>
        <h1>Discussions</h1>
        {discussion}
      </>
    );
  else if (r === "thread") {
    const t = threads[0];
    const replies = (id: number | null, depth = 0): Node =>
      comments
        .filter((c) => c.parent === id)
        .map((c) => (
          <div className={depth < 5 ? "reply" : "stack"} key={c.id}>
            {name(c)}
            {spoiler(c)}
            <div className="tools">
              {reply(c.id)}
              {flag("comments/" + c.id)}
            </div>
            {replies(c.id, depth + 1)}
          </div>
        ));
    body = (
      <div className="narrow">
        <Link href={"/game/" + t.app + "?tab=Discussions"}>
          {t.game} / {t.category}
        </Link>
        <h1>{t.title}</h1>
        {name(t)}
        {spoiler(t)}
        <div className="tools">
          {form(
            "vote",
            <>
              <ArrowUp />
              {t.votes} {t.voted ? "Upvoted" : "Upvote"}
            </>,
            t.id,
            null,
            "btn secondary",
          )}
          {reply()}
          {flag("threads/" + t.id)}
        </div>
        {replies(null)}
      </div>
    );
  } else if (r === "gifts")
    body = (
      <div className="narrow">
        <h1>Gift Center</h1>
        {!demo && !me?.pilot && (
          <p>
            Reservations are limited to approved testers. You can publish a
            wishlist now.
          </p>
        )}
        {demo && switcher}
        <section className="box stack">
          {status(me!)}
          <h3>{me!.balance} Receiving Opportunities</h3>
          <p>
            {!me!.ok
              ? "Account restricted."
              : !me!.steam
                ? "Link Steam in Settings."
                : me!.busy
                  ? "One incoming gift is already reserved."
                  : me!.newcomer
                    ? "Approved for one starter gift."
                    : me!.balance < 1
                      ? "Complete a reviewed outgoing gift to receive."
                      : "You can receive one gift at a time."}{" "}
            Gifts are never guaranteed.
          </p>
          <Link href="/wishlists" className="view">
            Explore Wishlists →
          </Link>
        </section>
        {gifts.length
          ? gifts.slice(0, 12).map(center)
          : empty("Your reservations and gifts will appear here.")}
        {pager(gifts)}
      </div>
    );
  else if (r === "activity")
    body = (
      <>
        <h1>Community Activity</h1>
        {activity.length ? activity : empty("No public gifts yet.")}
        {pager(gifts)}
        {header("Latest Discussions")}
        {discussion}
      </>
    );
  else if (r === "notifications")
    body = (
      <>
        <div className="between">
          <h1>Notifications</h1>
          {form("read", "Mark All Read", "", null, "view")}
        </div>
        {notes.length
          ? notes.slice(0, 12).map((n) => (
              <Link className="row" key={n.id} href={n.link}>
                <Bell />
                {n.body}
                <small>
                  {n.seen ? "Read" : "New"} · {since(n.created)}
                </small>
              </Link>
            ))
          : empty("All caught up.")}
        {pager(notes)}
      </>
    );
  else if (r === "settings" || r === "onboarding")
    body = (
      <div className="narrow">
        <h1>{me ? "Account Settings" : "Set Up Your Profile"}</h1>
        {me && name(me)}
        {form(
          "profile",
          "Save Profile",
          "",
          <>
            {!me && (
              <label>
                Username · 3–24 letters, numbers or underscores
                <input required name="handle" pattern="[a-zA-Z0-9_]{3,24}" />
              </label>
            )}
            <label>
              Display name
              <input
                required
                name="name"
                maxLength={48}
                defaultValue={me?.name}
              />
            </label>
            {me && (
              <>
                <label>
                  Bio
                  <textarea name="bio" maxLength={400} defaultValue={me.bio} />
                </label>
                <label>
                  Avatar
                  <select name="avatar" defaultValue={me.avatar}>
                    {[
                      "Slate",
                      "Amber",
                      "Violet",
                      "Mint",
                      "Rose",
                      "Gold",
                      "Ocean",
                      "Cloud",
                    ].map((x, i) => (
                      <option key={i} value={i}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Banner
                  <select name="banner" defaultValue={me.banner}>
                    <option value={0}>Aurora</option>
                    <option value={1}>Dusk</option>
                    <option value={2}>Forest</option>
                  </select>
                </label>
                {[
                  [
                    "history",
                    "Public gift history and thanks when both members opt in",
                  ],
                  ["activity", "Include public gifts in community activity"],
                  ["alerts", "Receive in-app notifications"],
                ].map(([k, l]) => (
                  <label key={k}>
                    <input type="checkbox" name={k} defaultChecked={me[k]} />
                    {l}
                  </label>
                ))}
              </>
            )}
          </>,
        )}
        {me && (
          <>
            {header("Steam Account")}
            {me.steam ? (
              <p>
                <BadgeCheck className="check" />{" "}
                {demo
                  ? "Simulated Steam identity"
                  : "Steam linked · " + me.steam}
              </p>
            ) : (
              form(
                "steam",
                "Link Through Steam",
                "",
                <>
                  <p>
                    Sign in on Steam to verify your account. Your linked Steam
                    ID will be public and unique to this profile.
                  </p>
                  {process.env.STEAM_WEB_API_KEY && (
                    <label>
                      <input type="checkbox" name="historySignals" /> Request my
                      public Steam account age and game count and store them in
                      Singapore for reviewer checks.
                    </label>
                  )}
                </>,
              )
            )}
            {header("Welcome Pool")}
            <p>
              New members can request review after linking Steam. Minimum
              membership · {rules.welcome_days} days. One starter gift per
              identity.
            </p>
            {me.welcome === "none" && !me.given && me.steam ? (
              form("welcome", "Request Review")
            ) : (
              <p>Status · {me.given ? "Contributor" : me.welcome}</p>
            )}
            {header("Account Standing")}
            <p>{me.ok ? "Active" : me.standing}</p>
            {form(
              "appeal",
              "Submit Appeal",
              "",
              <label>
                Appeal a decision
                <textarea name="reason" required />
              </label>,
            )}
            {blocks.map((b) => (
              <div key={b.id} className="row">
                {b.name}
                {form("unblock", "Unblock", b.id, null, "view")}
              </div>
            ))}
            {!demo && <Link href="/recover">Reset Password</Link>}
          </>
        )}
      </div>
    );
  else if (admin)
    body = (
      <>
        <h1>Administration</h1>
        <div className="tabs">
          {["Gifts", "Members", "Reports", "Rules", "Audit"].map((x) => (
            <Link
              key={x}
              href={"/admin?tab=" + x}
              aria-current={(tab || "Gifts") === x ? "page" : undefined}
            >
              {x}
            </Link>
          ))}
        </div>
        {tab === "Members" ? (
          <>
            {search("Find username…")}
            {accounts.slice(0, 12).map((a) => (
              <details className="box" key={a.id}>
                <summary>
                  {a.name} · {a.standing} · Welcome {a.welcome}
                </summary>
                <p>
                  Joined {date(a.joined)} · Steam since{" "}
                  {a.since_at ? date(a.since_at * 1000) : "unknown"} · Games{" "}
                  {a.game_count ?? "private or unknown"}
                </p>
                {form(
                  "moderate",
                  "Apply Decision",
                  a.id,
                  <>
                    <label>
                      Action
                      <select name="action">
                        {[
                          "warn",
                          "restricted",
                          "suspended",
                          "banned",
                          "active",
                          "hide",
                          "approve",
                        ].map((x) => (
                          <option key={x} value={x}>
                            {x === "hide"
                              ? "Toggle wishlist visibility"
                              : x === "approve"
                                ? "Approve Welcome Pool"
                                : x}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Days · blank for indefinite
                      <input type="number" name="days" min="1" />
                    </label>
                    <label>
                      Private reason
                      <input name="reason" required minLength={5} />
                    </label>
                  </>,
                )}
              </details>
            ))}
            {pager(accounts)}
          </>
        ) : tab === "Reports" ? (
          reports.length ? (
            reports.map((a) => (
              <article className="box" key={a.id}>
                <h3>{a.target}</h3>
                <small>By {a.member}</small>
                <p>{a.detail}</p>
                {/^(comments|threads)\/\d+$/.test(a.target) &&
                  moderate(
                    a.target.split("/")[1],
                    a.target.split("/")[0],
                    "Toggle Visibility",
                  )}
                {moderate(a.id, "resolve", "Resolve")}
              </article>
            ))
          ) : (
            empty("No pending reports.")
          )
        ) : tab === "Audit" ? (
          audit.map((a) => (
            <div className="box" key={a.id}>
              {a.action} · {a.target}
              <p>{a.reason}</p>
              <small>
                {date(a.created)} · {a.actor}
              </small>
            </div>
          ))
        ) : tab === "Rules" ? (
          form(
            "moderate",
            "Update Rules",
            "rules",
            <>
              {Object.keys(rules)
                .filter((k) => k !== "id")
                .map((k) => (
                  <label key={k}>
                    {k.replaceAll("_", " ")}
                    <input
                      type="number"
                      required
                      name={k}
                      defaultValue={rules[k]}
                    />
                  </label>
                ))}
              <label>
                Private rationale
                <input required minLength={5} name="reason" />
              </label>
            </>,
            "btn",
            "rules",
          )
        ) : (
          <>
            {gifts.length
              ? gifts.slice(0, 12).map(center)
              : empty("No gifts to review.")}
            {pager(gifts)}
          </>
        )}
      </>
    );
  else if (["login", "register", "recover", "reset"].includes(r)) {
    const title = (
      {
        login: "Sign In",
        register: "Create Account",
        recover: "Recover Password",
        reset: "Set Password",
      } as Record<string, string>
    )[r];
    body = (
      <section className="box narrow auth">
        <Logo />
        <h1>{title}</h1>
        {(r === "register" || r === "recover") && live && (
          <p>
            Use an address approved for the email pilot. Open your confirmation
            link in this browser.
          </p>
        )}
        {live ? (
          form(
            r,
            title,
            "",
            <>
              {r !== "reset" && (
                <label>
                  Email
                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                  />
                </label>
              )}
              {r !== "recover" && (
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    minLength={r === "login" ? 1 : 12}
                    required
                    autoComplete={
                      r === "login" ? "current-password" : "new-password"
                    }
                  />
                </label>
              )}
            </>,
          )
        ) : (
          <p>Demo only. Live accounts are disabled.</p>
        )}
        <div className="tools">
          <Link href={r === "login" ? "/register" : "/login"}>
            {r === "login" ? "Create Account" : "Sign In"}
          </Link>
          <Link href="/recover">Forgot Password?</Link>
        </div>
        {form("preview", "Explore Demo", "", null, "view")}
      </section>
    );
  } else if (articles[r])
    body = (
      <article className="narrow prose">
        <h1>{articles[r][0]}</h1>
        {articles[r]
          .slice(1)
          .map((x, i) => (i % 2 ? <p key={x}>{x}</p> : <h3 key={x}>{x}</h3>))}
        {r === "about" && (
          <a href={repo}>Source Code and Contribution Guide ↗</a>
        )}
        {r === "how" && (
          <>
            <p>
              Contributor starts at one reviewed gift. Generous Member requires{" "}
              {rules.generous} gifts to at least three people. Community
              Champion requires {rules.champion} gifts to at least five.
              Disputes and restrictions can limit rank.
            </p>
            <Link className="btn" href="/wishlists">
              Explore Wishlists
            </Link>
          </>
        )}
      </article>
    );
  else notFound();
  return (
    <>
      <header>
        <div className="shell bar">
          <Logo />
          <nav>{nav}</nav>
          <div className="tools account">
            {demo
              ? switcher
              : !me && (
                  <div className="trydemo">
                    {form("preview", "Explore Demo", "", null, "subtle")}
                  </div>
                )}
            <Modal label={<Search aria-label="Search games" />} style="icon">
              <h2>Find a Game</h2>
              {search("Search games…", "/games")}
              {search("Search wishlists…", "/wishlists")}
            </Modal>
            {me ? (
              <>
                <Link
                  className="icon bell"
                  href="/notifications"
                  aria-label="Notifications"
                >
                  <Bell />
                  {+unread > 0 && <i />}
                </Link>
                <Modal
                  style="icon user"
                  label={
                    <>
                      <Avatar n={me.avatar} />
                      <ChevronDown size={14} />
                      <span className="sr-only">Account</span>
                    </>
                  }
                >
                  <h2>{me.name}</h2>
                  <div className="menu">{personal}</div>
                </Modal>
              </>
            ) : (
              <>
                <Link href="/login">Sign In</Link>
                <Link href="/register" className="btn small">
                  Join Free
                </Link>
              </>
            )}
            <Modal style="icon mobile" label={<Menu aria-label="Navigation" />}>
              <h2>Menu</h2>
              <div className="menu">
                {nav}
                {me && personal}
                {!demo && form("preview", "Explore Demo")}
              </div>
            </Modal>
          </div>
        </div>
      </header>
      <main className="shell">
        {(params.ok || params.error) && (
          <div
            role="status"
            className={"notice " + (params.error ? "bad" : "")}
          >
            {params.ok || params.error}
            <Link href={back}>Dismiss</Link>
          </div>
        )}
        {body}
      </main>
      <footer className="shell">
        <div className="tools">
          <Link href="/about">About & Open Source</Link>
          <Link href="/how">How Gifting Works</Link>
          <Link href="/guidelines">Guidelines</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href={repo}>GitHub ↗</a>
          {!demo && form("preview", "Explore Demo", "", null, "view")}
        </div>
        <small>
          Independent community. No affiliation with Valve Corporation. Steam is
          a trademark of Valve Corporation. Game artwork belongs to the
          respective publishers.
        </small>
      </footer>
    </>
  );
}
