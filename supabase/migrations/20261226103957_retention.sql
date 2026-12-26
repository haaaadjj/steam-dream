-- Hosted only
create table dream.cleanup_tickets(token uuid primary key default gen_random_uuid(),expires timestamptz not null default now()+interval '90 seconds');
alter table dream.cleanup_tickets enable row level security;
grant select,insert,delete on dream.cleanup_tickets to dream_server;
create policy cleanup_backend on dream.cleanup_tickets to dream_server using(true) with check(true);
