<img src="public/emblem.svg" width="68" height="68" alt="Mechanical arm holding a wrapped gift">

# Steam Dream

[Open Steam Dream](https://steam-dream-eta.vercel.app) · [Architecture](docs/architecture.md) · [Database](docs/database.md) · [Launch guide](docs/deployment.md) · [Testing](docs/testing.md)

Steam Dream is an independent pay-it-forward community for PC players. Browse public requests, look up a game, meet players in its discussion board and choose someone to help. The only place to make a purchase is Steam. There are no keys, wallets, direct trades or guaranteed rewards here.

**Limited pilot.** Live mode uses a dedicated Supabase project. Explore Demo opens a separate fictional community. Real reservations require both players to be individually approved in the database. Email delivery may be limited to the project team until custom SMTP is verified. Never put personal information in the demo.

## Try a Gift

1. Open Explore Demo. Choose Gift Game on Mochi’s wishlist as NightOwl. Reserve, review checkout, mark sent and request confirmation. The demo skips purchases entirely.
2. Open Demo Mode and switch to Mochi. Confirm acceptance in Gift Center.
3. Switch to Nova, open Administration and review the gift. Enter a fictional review note and approve. NightOwl cannot approve their own transaction.
4. Switch back to NightOwl to see the new balance. As Nova, revoke the gift to see the reversal. Reset the demo from the account menu.

The demo uses temporary PostgreSQL in WebAssembly. An HTTP-only browser cookie holds a compact history of fictional actions for up to one day, 50 changes or the cookie size limit. It may reset across upgrades. Reset before switching between incompatible demo versions.

## Local Development

Use Node.js 24, npm and Git. No accounts, Docker or keys are required for the demo.

```sh
git clone https://github.com/haaaadjj/steam-dream.git
cd steam-dream
npm ci
npm run dev
```

Open [localhost](http://localhost:3000). For a production build run the following commands.

```sh
npm run lint
npm run check
npm test
npm run build
npm start
```

The project uses Next.js App Router, TypeScript, Tailwind CSS, Inter, Lucide, Supabase Auth, private Storage and PostgreSQL. Read [the launch guide](docs/deployment.md) before setting APP_MODE to live.

## Trust and Privacy

- Email verification and a unique Steam OpenID link are required to gift. Public Steam data is optional. A private profile is never an automatic fraud verdict.
- One reviewed outgoing gift earns one opportunity. A reviewed incoming gift consumes one. One active incoming reservation is allowed. Newcomers with approval may receive one explicitly sponsored starter gift without spending an opportunity.
- Moderators review acceptance, repeat pairings, reports and optional redacted evidence. An ownership signal cannot establish who paid or whether a refund occurred. Report suspected abuse from Gift Center. Steam Dream never represents its decisions as Valve verification.
- Published lists, member handles, linked Steam IDs, visible discussions and reputation are public. History requires both participants to opt in. Activity also requires both activity preferences. Email, private evidence and internal decisions are excluded from public profiles.
- Rank starts at Newcomer. A linked account becomes a Verified Member. One completion earns Contributor. By default five completions to at least three people earn Generous Member, and fifteen to at least five earn Community Champion. Active disputes and restrictions can limit rank. Discussion votes confer no contribution credit.
- The default feed favors eligible members then earlier publication. Sorting by contribution is optional. Operators should monitor concentration and adjust discovery as the community grows.

Read [security guidance](SECURITY.md), [contribution instructions](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Draft user-facing policies are at /privacy, /terms and /guidelines.

## Rights and Attribution

The MIT license applies to original software and documentation. The mint emblem is an original SVG. The browser loads publisher artwork directly from Steam by AppID. External artwork, logos, trademarks and Steam data are excluded from the code license. No Steam image files are bundled. Check permissions for your use before redistribution or commercial use. Game names, marks and underlying works belong to their respective owners. Inter is distributed under the SIL Open Font License and Lucide under its own ISC/MIT terms. See installed packages for notices.

Steam Dream is independent and unaffiliated with Valve. Steam is a trademark of Valve Corporation. Review the [Steam branding guidelines](https://partner.steamgames.com/doc/marketing/branding) and [Web API terms](https://steamcommunity.com/dev/apiterms) before publication or using a custom domain. The project name has not been cleared by Valve.
