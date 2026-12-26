# Security

Only the latest main branch is maintained. This prelaunch software has not received an independent audit.

[Report a vulnerability privately](https://github.com/haaaadjj/steam-dream/security/advisories/new). Include affected routes, version, impact and minimal steps using synthetic accounts. Never put passwords, database URLs, Steam IDs of real members, access tokens, private screenshots, receipts, gift evidence or exports into public issues or pull requests. Use the in-app report process for community conduct.

Test only in an isolated environment you control. Do not contact or access real members, bypass Steam restrictions, or make purchases to demonstrate a report. A maintainer should acknowledge privately, evaluate scope, preserve minimal redacted logs and coordinate a fix before public disclosure.

If access is suspected, pause live mode and review sessions, database grants, changed moderator roles, Storage policies and logs. Revoke affected sessions, rotate affected keys at the issuing service, restore trusted deployments and review obligations to affected people. Deleting an exposed credential from Git does not make it safe again.

Never expose the database role, cron secret or Steam key to the browser. The Edge Function uses platform-managed credentials. Evidence is sensitive even after metadata removal. Redact names, contact information, payment information, keys and transaction numbers before upload. Never ask for a Steam password.
