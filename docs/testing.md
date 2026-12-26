# Verification and Launch Checklist

Use Node 24. Run npx playwright install webkit for automated WebKit checks. Run a separate local demo server with npm run dev -- --hostname 127.0.0.1 --port 3141. The browser scripts accept BASE to select a different isolated demo.

```sh
npm run lint
npm run check
npm test
npm run build
node tests/flow.mjs
PREVIEW=1 node tests/accessibility.mjs
node tests/visual.mjs '' games wishlists member/mochi game/620 discussions thread/1 wishlist gifts settings notifications admin about
```

The visual script writes temporary screenshots under /tmp. Run only with synthetic content. The flow script switches fictional members, completes a gift, checks the balance, publishes a wishlist and posts a thread and reply. It must never be pointed at real member accounts.

## Checks Performed

- ESLint, TypeScript, a production Next.js build and ten automated database and Steam validation checks passed. OpenID transport is mocked. PGlite queues operations even when two reservations are submitted concurrently. This does not reproduce independent database connections.
- Desktop and mobile checks rendered the main routes at 1400 and 390 pixels. The demo flow passed locally and against the public deployment. An automated axe scan covered twelve public views and twelve demo views at WCAG 2.0 and 2.1 A/AA tags. It does not establish full accessibility compliance.
- The hosted Supabase project accepted migrations. A restricted database connection read the catalog, and local live-mode requests rendered public and authentication screens. A cleanup request with a valid ticket returned zero files in the new empty bucket. Random and reused tickets were rejected. This does not prove deletion of a real object.
- The retention smoke test is **only for an isolated staging database**. It actually deletes any expired evidence in its target. After checking the database and URL, use node --env-file=.env.local tests/retention.mjs.

## Before Real Users

- [ ] Complete email confirmation, password recovery, expired-session, logout, rate limiting and account deletion drills using dedicated test identities. Require strong passwords and enable available leaked-password controls. Verify admin MFA separately.
- [ ] Test Steam OpenID through the real provider, cancellation, timeout, concurrent callbacks, duplicate linking and private profiles. The live catalog import passed. Verify opt-in history checks and outages with an authorized key. Never create a paid test purchase without separate approval.
- [ ] Repeat the native concurrent reservation test in isolated hosted staging. Include cancellation, reinstatement after disputes, a reversal while another gift is reserved, suspended participants and duplicate approval. Reconcile any negative balance before new approvals.
- [ ] Exercise Storage policies with multiple users and moderators. Try invalid content, missing metadata, file replacement, guessed paths, blocked accounts, expired access and cleanup failures. Verify a harmless staged image is actually deleted. Enable production uploads only after successful deletion and monitoring.
- [ ] Review abuse workflows for forged images, reciprocal pairs, inexpensive-game farming, account farms and harassment. Test direct action authorization, nested replies, reporting, blocking, appeals and account sanctions independently. Staff moderation requires human judgment.
- [ ] Review privacy, terms, branding, publisher artwork permissions, regional age rules and accessibility with qualified reviewers. Complete keyboard and screen-reader checks, concurrency and load tests, secret rotation, incident response, backup restoration and independent security review.
- [ ] Publish an operator identity, reliable security contact, support and data rights process, retention schedule, moderator staffing policy and incident escalation process. The current policy pages are drafts.

## Native Database and WebKit Checks

Run the optional native test with embedded-postgres 17.12.0-beta.19 in a separate temporary directory. Set EMBEDDED_PG to its absolute dist/index.js file and run node tests/postgres.mjs. It starts its own cluster on port 53743 and creates test-only roles, a simulated auth.uid function and Storage tables. It never uses DATABASE_URL. Independent sessions exercise the database pilot trigger, concurrent incoming reservations, reviewer restrictions, balance reversal and evidence policy expiration. This tests PostgreSQL policies, not Supabase file delivery.

Use node --env-file=.env.local tests/catalog.mjs for the read-only PostgreSQL JSON binding regression. Run node tests/assets.mjs to check three Steam asset types for each curated AppID. Run LIVE=1 BASE=... node tests/accessibility.mjs against public screens. PREVIEW=1 selects the isolated demo for protected-screen checks. The gift walkthrough explicitly enters demo mode before changing anything. Use temporary, synthetic data for screenshots.
