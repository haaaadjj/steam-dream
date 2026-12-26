create schema dream;
set search_path=dream;
create table rules(id int primary key check(id=1), max_games int check(max_games between 1 and 50), generous int check(generous>=2), champion int check(champion>generous), welcome_days int check(welcome_days>=0), retention int check(retention between 1 and 180));
insert into rules values(1,10,5,15,7,30);
create table profiles(id uuid primary key, handle text unique not null check(handle ~ '^[a-z0-9_]{3,24}$'), name varchar(48) not null, bio varchar(400) default '', avatar int default 0, banner int default 0, joined timestamptz default now(), admin boolean default false, standing text default 'active' check(standing in ('active','restricted','suspended','banned')), until_at timestamptz, history boolean default false, activity boolean default false, alerts boolean default true, welcome text default 'none', founding boolean default false);
create table identities(member uuid primary key references profiles, steam text unique not null check(steam ~ '^[0-9]{17}$'), linked timestamptz default now(), since_at bigint, game_count int);
create table challenges(member uuid primary key references profiles, token text unique, expires timestamptz);
create table games(app int primary key check(app>0), title varchar(150) not null);
create table metadata(app int primary key references games, genre text, studio text, poster int, cached timestamptz default now());
insert into games values(1245620,'Elden Ring'),(367520,'Hollow Knight'),(413150,'Stardew Valley'),(1091500,'Cyberpunk 2077'),(1145360,'Hades'),(504230,'Celeste'),(1086940,'Baldur’s Gate 3'),(620,'Portal 2'),(2161700,'Persona 3 Reload'),(753640,'Outer Wilds'),(1868140,'Dave the Diver'),(588650,'Dead Cells');
insert into metadata(app,genre,studio,poster) values(1245620,'Action RPG','FromSoftware',0),(367520,'Metroidvania','Team Cherry',1),(413150,'Farming Sim','ConcernedApe',2),(1091500,'Action RPG','CD Projekt Red',3),(1145360,'Roguelike','Supergiant Games',4),(504230,'Platformer','Maddy Makes Games',5),(1086940,'RPG','Larian Studios',6),(620,'Puzzle','Valve',7),(2161700,'JRPG','ATLUS',8),(753640,'Exploration','Mobius Digital',9),(1868140,'Adventure','MINTROCKET',10),(588650,'Roguelike','Motion Twin',11);
create table wishlists(member uuid primary key references profiles,title varchar(72) default 'My Wishlist',description varchar(240) default '',published timestamptz,updated timestamptz default now(),hidden boolean default false);
create table items(id serial primary key,member uuid references wishlists, app int references games,reason varchar(300) not null,priority int check(priority between 1 and 5),created timestamptz default now(),updated timestamptz default now(),fulfilled boolean default false,unique(member,app),unique(id,member));
create index requests on items(app) where not fulfilled;
create table gifts(id serial primary key,item int,sender uuid not null references profiles,recipient uuid not null references identities,starter boolean not null default false,state text not null default 'Reserved' check(state in ('Reserved','Awaiting Steam Purchase','Sent','Awaiting Recipient Confirmation','Under Review','Completed','Cancelled','Expired','Disputed','Revoked')),created timestamptz default now(),changed timestamptz default now(),expires timestamptz default now()+interval '24 hours',thanks varchar(300),ownership boolean,check(sender<>recipient),foreign key(item,recipient) references items(id,member));
create unique index incoming on gifts(recipient) where state not in ('Completed','Cancelled','Expired','Revoked');
create unique index starter_once on gifts(recipient) where starter and state in ('Completed','Revoked');
create index outgoing on gifts(sender,created);
create table ledger(gift int references gifts,member uuid references profiles,amount int check(abs(amount)=1),reversal boolean default false,created timestamptz default now(),primary key(gift,member,reversal));
create table reputation_events(gift int references gifts,member uuid references profiles,amount int check(abs(amount)=1),primary key(gift,amount));
create table badges(name text primary key);
insert into badges values('First Gift'),('Five Unique Recipients'),('Trusted Giver'),('Reliable Recipient'),('Founding Member');
create table evidence(gift int references gifts primary key,path text unique not null,created timestamptz default now());
create table blocks(member uuid references profiles,target uuid references profiles,primary key(member,target),check(member<>target));
create table threads(id serial primary key,member uuid references profiles,app int references games,title varchar(120) not null,category varchar(40),body varchar(3000) not null,spoiler boolean default false,hidden boolean default false,created timestamptz default now());
create index boards on threads(app,created);
create table comments(id serial primary key,thread int references threads,parent int,member uuid references profiles,body varchar(2000) not null,spoiler boolean default false,hidden boolean default false,created timestamptz default now(),unique(id,thread),foreign key(parent,thread) references comments(id,thread));
create index replies on comments(thread);
create table votes(member uuid references profiles,thread int references threads,primary key(member,thread));
create table notifications(id serial primary key,member uuid references profiles,body text,link text,seen boolean default false,created timestamptz default now());
create index inbox on notifications(member,created);
create table reports(id serial primary key,member uuid references profiles,target text,detail varchar(1000) not null,resolved boolean default false,created timestamptz default now());
create table moderation(id serial primary key,actor uuid references profiles,target text,action text,reason varchar(500) not null,created timestamptz default now());
create table attempts(member uuid,kind text,created timestamptz default now());
create index throttles on attempts(member,created);
create view members with(security_invoker=true) as
with stats as (select sender,count(*)::int given,count(distinct recipient)::int helped from gifts where state='Completed' group by sender),
balances as (select member,sum(amount)::int balance from ledger group by member),
base as (select p.*,i.steam,i.since_at,i.game_count,coalesce(s.given,0) given,coalesce(s.helped,0) helped,coalesce(b.balance,0) balance,
(select count(*)::int from gifts where recipient=p.id and state='Completed') received,
exists(select 1 from gifts where recipient=p.id and state not in ('Completed','Cancelled','Expired','Revoked')) busy,
(standing='active' or (standing in ('restricted','suspended') and until_at<=now())) is true as ok,
exists(select 1 from gifts where sender=p.id and state='Disputed') flagged
from profiles p left join identities i on i.member=p.id left join stats s on s.sender=p.id left join balances b on b.member=p.id)
select base.*,ok and steam is not null and not busy and balance>0 eligible,
ok and steam is not null and not busy and balance=0 and given=0 and welcome='approved' and not exists(select 1 from gifts where recipient=base.id and starter and state in ('Completed','Revoked')) newcomer,
case when steam is null then 'Newcomer' when not ok or flagged then 'Verified Member' when given>=champion and helped>=5 then 'Community Champion' when given>=generous and helped>=3 then 'Generous Member' when given>0 then 'Contributor' else 'Verified Member' end rank
from base cross join (select generous,champion from rules) r;

create function notify_member(who uuid,msg text,url text) returns void language sql as $$
insert into notifications(member,body,link) select id,msg,url from profiles where id=who and alerts
$$;
create function expire_gifts() returns void language plpgsql as $$
declare g gifts;
begin
for g in update gifts set state='Expired',changed=now() where state in ('Reserved','Awaiting Steam Purchase') and expires<=now() returning * loop
perform notify_member(g.sender,'Reservation expired','/gifts');
perform notify_member(g.recipient,'Reservation expired','/gifts');
end loop;
end $$;
create function reserve_gift(who uuid,wish int,opt_in boolean) returns int language plpgsql as $$
declare dest uuid; r members; result int;
begin
select member into strict dest from items where id=wish and not fulfilled;
perform 1 from profiles where id in(who,dest) order by id for update;
perform expire_gifts();
select * into strict r from members where id=dest;
if who=dest or not (r.eligible or (r.newcomer and opt_in)) or not exists(select 1 from members where id=who and ok and steam is not null)
or not exists(select 1 from wishlists w join items i using(member) where i.id=wish and not fulfilled and published is not null and not hidden)
or exists(select 1 from blocks where (member,target) in ((who,dest),(dest,who))) then raise exception 'Unavailable'; end if;
insert into gifts(sender,recipient,item,starter) values(who,dest,wish,r.newcomer) returning id into result;
perform notify_member(dest,'A game on your wishlist was reserved','/gifts');
return result;
end $$;
create function move_gift(who uuid,num int,desired text,note text default '') returns void language plpgsql as $$
declare g gifts; staff boolean; active boolean; signum int;
begin
select * into strict g from gifts where id=num for update;
select admin and ok,ok into strict staff,active from members where id=who;
staff:=staff and who not in(g.sender,g.recipient);
if desired=g.state and (staff or who in(g.sender,g.recipient)) then return; end if;
if g.state in ('Reserved','Awaiting Steam Purchase') and g.expires<=now() then raise exception 'Expired'; end if;
if not coalesce((
(who=g.sender and active and ((g.state='Reserved' and desired='Awaiting Steam Purchase') or (g.state='Awaiting Steam Purchase' and desired='Sent') or (g.state='Sent' and desired='Awaiting Recipient Confirmation')))
or (who=g.recipient and active and g.state='Awaiting Recipient Confirmation' and desired='Under Review')
or (who in(g.sender,g.recipient) and ((desired='Cancelled' and g.state in ('Reserved','Awaiting Steam Purchase')) or (desired='Disputed' and g.state in ('Sent','Awaiting Recipient Confirmation','Under Review'))))
or (staff and length(trim(note))>=5 and ((desired='Completed' and g.state='Under Review') or (desired='Cancelled' and g.state in ('Sent','Awaiting Recipient Confirmation','Under Review','Disputed')) or (desired='Revoked' and g.state='Completed') or (desired='Awaiting Recipient Confirmation' and g.state='Disputed')))
),false) then raise exception 'Invalid transition'; end if;
if desired='Completed' and (select count(*) from members where id in(g.sender,g.recipient) and ok)<>2 then raise exception 'Restricted'; end if;
if desired in ('Completed','Revoked') then
signum:=case when desired='Completed' then 1 else -1 end;
insert into ledger values(num,g.sender,signum,signum=-1,now());
if not g.starter then insert into ledger values(num,g.recipient,-signum,signum=-1,now()); end if;
insert into reputation_events values(num,g.sender,signum);
update items set fulfilled=signum=1,updated=now() where id=g.item;
update profiles set welcome='used' where id=g.recipient and g.starter;
end if;
update gifts set state=desired,changed=now() where id=num;
if staff then insert into moderation(actor,target,action,reason) values(who,'gift/'||num,desired,note); end if;
perform notify_member(g.sender,'Gift #'||num||' · '||desired,'/gifts');
perform notify_member(g.recipient,'Gift #'||num||' · '||desired,'/gifts');
end $$;
do $$ declare t text; begin
for t in select tablename from pg_tables where schemaname=current_schema() loop
execute format('alter table %I enable row level security',t);
execute format('create policy backend on %I to dream_server using(true) with check(true)',t);
end loop;end $$;
grant usage on schema dream to dream_server;
grant select,insert,update,delete on all tables in schema dream to dream_server;
grant usage on all sequences in schema dream to dream_server;
revoke all on all functions in schema dream from public;
grant execute on all functions in schema dream to dream_server;
-- Hosted only
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('gift-evidence','gift-evidence',false,1048576,array['image/jpeg','image/png','image/webp']);
create function dream.can_access_proof(object_name text,writing boolean) returns boolean language sql security definer set search_path='' as $$
select exists(select 1 from dream.evidence e join dream.gifts g on g.id=e.gift join dream.members p on p.id=(select auth.uid()) where e.path=object_name and p.ok and ((writing and g.sender=p.id and g.state='Sent') or (not writing and p.admin and p.id not in(g.sender,g.recipient)))) $$;
revoke all on function dream.can_access_proof(text,boolean) from public;
grant execute on function dream.can_access_proof(text,boolean) to authenticated;
create policy upload_proof on storage.objects for insert to authenticated with check(bucket_id='gift-evidence' and dream.can_access_proof(name,true));
create policy review_proof on storage.objects for select to authenticated using(bucket_id='gift-evidence' and dream.can_access_proof(name,false));
reset search_path;
