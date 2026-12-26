# Database Reference

Apply migrations in timestamp order to a dedicated Supabase database. The runtime sets a transaction-local search path to dream and pg_catalog. Keep dream outside the Data API’s exposed schemas. Supabase Auth manages email and password records.

| Relations | Responsibilities |
| --- | --- |
| profiles, identities, challenges | Auth UUID, public profile, preferences, moderator status, unique Steam identity and expiring single-use challenges |
| games, metadata | AppID allowlist, title, genre, studio, illustrative poster index and cache timestamp |
| wishlists, items | One list per member, unique game per list, ordering, timestamps, active, archived and fulfilled state |
| gifts, evidence | Sender, recipient, exact request, workflow, expiry, private path, optional ownership signal and thanks |
| ledger, reputation_events, badges, members | Signed entries, contribution events, badge names and derived statistics view |
| threads, comments, votes | Game topics, same-thread reply parents, visibility and one vote per member per thread |
| notifications, blocks | Private status updates and directed exclusions enforced in either direction for interactions |
| reports, moderation, attempts, rules | Complaints and appeals, moderator notes, action throttles and thresholds |
| gift_pilot | Operator-maintained allowlist. The server can read it but cannot add testers. A database trigger checks both participants. |
| steam_usage, catalog_sync | Daily request counter and persistent catalog cursor |
| cleanup_tickets | Single-use credentials for the scheduled Storage cleanup function |

## Invariants

A member can publish before eligibility. A server-side profile lock serializes wishlist additions. The default limit is ten active items. Archival preserves transaction references. New games require curated catalog records. Publication and hiding are distinct.

reserve_gift locks participant rows, expires stale holds, checks standing, profile links, consent, blocks, item availability and the derived balance. A partial unique index covers every nonterminal incoming state. An open transaction holds a receiving opportunity by making the member busy. The actual debit occurs on completion. Reservations expire after 24 hours until marked sent. Later stages require a decision so a purchase cannot silently expire.

The sender moves Reserved → Awaiting Steam Purchase → Sent → Awaiting Recipient Confirmation. Only the recipient can move to Under Review. Only a nonparticipant moderator may complete it. Disputes can return to recipient confirmation or be cancelled by review. A completed gift can be revoked. Repeated transitions to the current state do not issue more credit.

A normal completion posts +1 to the giver and −1 to the recipient. A starter gift omits the recipient debit. Reversals append opposite entries, reopen the item and exclude revoked gifts from statistics. Balances may become negative. A revoked starter still consumes the one-time grant. Steam links are unique with no self-service unlink. Do not hard-delete identity records without considering replay and privacy obligations. Reconcile any dependent open reservation after a reversal before approving it.

## Evidence

The gift-evidence bucket is private. Only the sender in Sent can upload at a reserved random path. A separate, active moderator can read during the retention window. The application forces downloads. A private-schema security-definer helper checks auth.uid() with a fixed search path. Storage policies and metadata checks must both be tested with real accounts. The default review period is 30 days, adjustable from 1 to 180. The daily maintenance job requests deletion via the Edge Function. Monitor failures and retry missed purges. No scheduled deletion guarantee exists without that job.

The security advisor checks database configuration only. It cannot validate the application’s authorization logic. Offboarding, backups, deletion requests, legal retention, database access logs and emergency credential rotation need operator procedures.
