# Contributing

Read the [conduct rules](CODE_OF_CONDUCT.md) and [architecture](docs/architecture.md). Fork the repository, run npm ci with Node 24 and use the local demo. Open an issue for substantial product or schema changes. For vulnerabilities follow [SECURITY.md](SECURITY.md) instead.

Keep changes focused. Run lint, type checking, automated tests and the production build. Add regression tests for changed behavior and include desktop and mobile checks for UI work. Explain accessibility, data exposure, moderation and abuse implications in the pull request. Use only fictional examples.

Create new timestamped migrations with the Supabase CLI. Review RLS, grants, role checks, indexes, constraints, search paths and transaction ordering. Never edit an applied migration or introduce live fixtures. Provide rollback and verification notes. Use a local or isolated staging database.

Do not contribute secrets, environment files, exports, verification material, unlicensed artwork or private data. Original code contributions are under the MIT license.
