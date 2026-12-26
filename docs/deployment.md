# Deployment Guide

## Demo

Use Node 24 and npm ci. Import this repository into a **new** Vercel Next.js project, or use the Vercel CLI from a clean checkout with a new project name. Leave APP_MODE unset or set it to demo. No paid resources or live credentials are needed for the local demo. Review the [Vercel plan terms](https://vercel.com/docs/plans/hobby) before hosting. The hosted application uses live mode with an optional isolated demo. It uses a direct Vercel deployment. Git pushes only trigger deployments if a repository integration has been connected separately.

## Isolated Live Staging

1. Create a dedicated [Supabase project](https://supabase.com/dashboard/new) and check its projected cost. Never reuse a production app's database, bucket, secrets or Auth user pool. The project created for this repository already has the migrations and function. Skip provisioning again on that project.
2. For a fresh database, create the role dream_server with LOGIN, NOINHERIT, no bypass RLS, no administrative privileges and a strong randomly generated password using a secure database client. Example for an operator in psql using an administrative connection.

```sql
create role dream_server login noinherit;
\password dream_server
```

3. Review and apply the SQL files under supabase/migrations in order with the Supabase SQL editor or a correctly linked Supabase CLI project. Apply each exactly once. Never apply lib/demo.sql. Ensure dream is not exposed by PostgREST. Confirm that gift-evidence is private. Run database security advisors.
4. Deploy supabase/functions/purge-evidence as a Supabase Edge Function. Its gateway JWT verification must be disabled **only for this function** because its handler requires a database-backed, one-time ticket instead. It uses the built-in environment for the database URL and service credentials. It cannot accept arbitrary paths. Validate the handler in isolated staging before allowing evidence.
5. Enable email confirmation under [Supabase Auth](https://supabase.com/docs/guides/auth/passwords). Configure an approved SMTP provider, rate limits and the site origin. Allow the exact URLs /auth/callback and /auth/callback?reset=1 under that origin. Include localhost equivalents only for local development. Disable unneeded providers and anonymous accounts. Test sign-up and password recovery in the same browser used to request the email.
6. Copy .env.example to .env.local only when starting from scratch. Set the values below locally or in the new project's [Vercel environment settings](https://vercel.com/docs/environment-variables). Never prefix these variables with NEXT_PUBLIC. Do not print secrets or pass them as shell arguments. Use separate values for staging and production. Restrict deployment access and keep secrets out of untrusted PR builds.
7. After reviewing the first verified member's Auth UUID, grant moderator access from the SQL editor with a parameterized update to dream.profiles.admin for that UUID only. Confirm the UUID against Auth and the verified identity. App users cannot change roles. Provision at least two independent reviewers and require MFA on administrator accounts. Staff must recuse themselves from their own transactions.
8. Verify [the launch checklist](testing.md) before enabling public registration. To switch environments, set APP_MODE in the target environment and redeploy. For an incident, disable live mode, pause approvals and restrict the deployment while investigating. Keep database backups and rollback plans separate.

## Environment

| Name | Purpose |
| --- | --- |
| APP_MODE | Exactly live enables real sessions. Defaults to demo. |
| SITE_URL | Trusted HTTPS origin, no trailing slash. Local default is http://localhost:3000. Must match Steam callback and Auth redirects. |
| SUPABASE_URL | Dedicated project API origin from the Connect panel. |
| SUPABASE_PUBLISHABLE_KEY | Publishable key for cookie-based Auth and user-scoped Storage requests. |
| DATABASE_URL | Server-only transaction pooler URI, port 6543, for dream_server with project suffix. URL-encode the password. Keep TLS enabled. Never use the project owner's credentials. |
| CRON_SECRET | Unique random server secret, at least 32 random bytes. Vercel sends it as a bearer token to /maintenance daily at 04:00 UTC. |
| EVIDENCE_ENABLED | Keep false until private access and retention tests pass. Set true in staging for supervised tests. |
| STEAM_WEB_API_KEY | Optional server-only key authorized for your site. Obtain and review terms via [Steam](https://steamcommunity.com/dev/apikey). OpenID does not require an API key. Authorization must explicitly cover this application. Never assume coverage just because the operator is the same. |

## Catalog and Operations

After validating Steam API access in staging, import reviewed AppIDs with the following command. It checks the official list response before writing and never fetches artwork.

```sh
node --env-file=.env.local scripts/catalog.mjs 620 2161700
```

An empty or unavailable Steam result skips the game. The scheduled job expands the searchable catalog. An entry does not guarantee a game can be purchased or gifted. Review Supabase quotas, database performance, email delivery, storage use, cron logs and Vercel usage regularly. Free plan limits and availability can change.

## Live Pilot Controls

Set the Site URL to the public origin in [Supabase Auth URL settings](https://supabase.com/dashboard). Allow the two exact callback URLs above. Use a project-team email with the default mailer. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before opening registration broadly. Verify access from the same Safari profile that requested the email.

A database operator must approve each verified test participant by inserting their Auth UUID into dream.gift_pilot. The application has no grant to write this table. Remove approval to stop new reservations. Existing commitments require a separate decision. Do not disable the database trigger without a reviewed migration and completed launch checklist. Only enable evidence after a complete private Storage test.

The daily maintenance endpoint is protected by CRON_SECRET. It deletes expired records, then imports the next catalog page when STEAM_WEB_API_KEY is present. A successful HTTP response can still report an unavailable catalog. Check the returned state and database cursor. Never log request headers. Vercel secrets require redeployment after changes. Keep the key out of local development unless authorized.
