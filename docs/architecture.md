# Architecture

## Request Boundary

The catch-all App Router server page renders the navigation and route-specific views. Client components handle dialogs, pending states and sorting. Search and pagination live in URLs. The browser requests official Steam library capsules, headers and library heroes using fixed HTTPS asset paths. The 600 × 900 portrait has a smaller Steam fallback, then a neutral title. Browser caching follows publisher CDN headers. SteamDB is a manual reference only. Cards use the Steam AppID as the lookup key. Local metadata is the display cache, with no live prices, player counts or inferred availability.

The session proxy refreshes Supabase cookies. Server handlers resolve the authenticated user with getUser and check the email confirmation timestamp. A profile is keyed by that UUID. All application writes enter lib/actions.ts and lib/mutate.ts. They validate the actor, standing, action and role inside a transaction. The acting live account is never taken from a form or user-editable JWT metadata. Server actions retain Next.js origin checks.

The database role is trusted server infrastructure. It can access application tables. Never hand it to a browser. Row policies deny direct member access. Resource authorization is enforced in the application and transaction functions. An independent security review is needed before real use.

## Steam Linking

A signed-in member starts a ten-minute challenge. The callback consumes a user-bound token once, checks the exact return URL, issuer, identifier format, signed fields and response freshness, then posts a direct check_authentication request to the fixed Steam provider. A uniqueness constraint prevents duplicate links. Failed links must start again. No Steam password is collected. See [Steam authentication](https://partner.steamgames.com/doc/features/auth).

Optional summaries and owned-game lookups provide account age, game count and a positive ownership indicator. Failures are treated as unknown. The catalog importer uses the [official app list](https://partner.steamgames.com/doc/webapi/IStoreService) and only accepts matching AppIDs.

## Isolation

Demo sessions use PGlite with ephemeral, randomly named schemas. Hosted-only DDL is skipped. The fixture file is never a Supabase migration. Demo changes can be reconstructed from a bounded, untrusted list of form inputs using the same mutation checks in forced demo mode. No raw SQL, authorization tokens, email, password, or file content are replayed. Demo actor selection has no effect on live access. Demo dates can change on replay. Separate browsers have independent sessions.

## Operational Limits

The browser never calls a purchasing API. In live mode Steam checkout happens outside the site. Neither Steam friendship nor refunds are automatically verified. Multiple accounts using different Steam identities, forged evidence and inexpensive-game farming require human judgment. The app limits actions by account, blocks pairs and shows repeat gift counts to reviewers. There is no automated monetary equivalence score. Review disputes, value, timing and participant history before approving. Treat suspicious patterns as prompts for review, never definitive proof.

The seeded catalog is small. The catalog, feeds and primary account lists paginate on the server. The renderer fetches featured titles and only the other AppIDs referenced by the current results. Replies currently cap at 200 per thread. Audit and report views have bounded recent windows. Add cursor pagination, query plans and load tests before expanding volume. Use separate isolated staging and production projects.

## Steam Integration Boundaries

Valve’s [API terms](https://steamcommunity.com/dev/apiterms) make the license application-specific. Use only an authorized key. If sharing is explicitly authorized, both applications must fit within the same 100,000-call daily ceiling. Steam Dream allows at most 1,000 calls per UTC day across instances. The independent application’s consumption is unknown. Monitor aggregate use. Requests are deduplicated per process for two minutes. The key travels in a server-side request header. No other application's cookies, users, database or credentials are needed.

The maintenance job imports one page of up to 10,000 game records from IStoreService/GetAppList and resumes via last_appid. Names and AppIDs are cached in Postgres. The initial 48 curated titles have explicit asset checks. Subsequent titles may lack a library capsule. Asset formats follow [Steamworks specifications](https://partner.steamgames.com/doc/store/assets/libraryassets). [SteamDB’s Portal 2 entry](https://steamdb.info/app/620/info/) illustrates how paths vary. The application never contacts SteamDB.

The checkout handoff opens the verified profile, a standard public wishlist path or a store page. Steam’s [wishlist sharing announcement](https://store.steampowered.com/oldnews/?enddate=1790838000&feed=steam_news) describes recipient-created links that can preselect the recipient. Steam Dream does not derive private sharing tokens or claim ordinary wishlist links preselect checkout. Check the recipient, region, friendship, edition and gift eligibility on Steam. [Refunds](https://store.steampowered.com/steam_refunds/) must be handled there. Use Report here to request a review. Identity, recipient acceptance, optional ownership signal and moderator review are separate decisions.
