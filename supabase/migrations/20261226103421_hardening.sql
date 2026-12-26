alter function dream.notify_member(uuid,text,text) set search_path=dream,pg_catalog;
alter function dream.reserve_gift(uuid,integer,boolean) set search_path=dream,pg_catalog;
alter function dream.expire_gifts() set search_path=dream,pg_catalog;
alter function dream.move_gift(uuid,integer,text,text) set search_path=dream,pg_catalog;
alter table dream.items add column archived boolean not null default false check(not archived or fulfilled);
create index gift_item on dream.gifts(item);
create index gift_recipient on dream.gifts(recipient,state);
create index by_member on dream.ledger(member);
create index target_blocks on dream.blocks(target);
create index by_thread on dream.votes(thread);
create index thread_authors on dream.threads(member);
create index comment_authors on dream.comments(member);
create index reports_author on dream.reports(member);
create index moderator_actions on dream.moderation(actor);
create index rep_member on dream.reputation_events(member);
-- Hosted only
create or replace function dream.can_access_proof(object_name text,writing boolean) returns boolean language sql security definer set search_path='' as $$
select exists(select 1 from dream.evidence e join dream.gifts g on g.id=e.gift join dream.members p on p.id=(select auth.uid()) cross join dream.rules r where e.path=object_name and p.ok and e.created>now()-r.retention*interval '1 day' and ((writing and g.sender=p.id and g.state='Sent') or (not writing and p.admin and p.id not in(g.sender,g.recipient)))) $$;
