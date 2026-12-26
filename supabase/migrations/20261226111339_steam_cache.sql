-- Hosted only
create table dream.steam_usage(day date primary key, calls integer not null check(calls between 1 and 1000));
create table dream.catalog_sync(singleton boolean primary key default true check(singleton),cursor_id int default 0,updated timestamptz);
insert into dream.catalog_sync default values;
alter table dream.steam_usage enable row level security;
alter table dream.catalog_sync enable row level security;
grant select,insert,update on dream.steam_usage to dream_server;
grant select,update on dream.catalog_sync to dream_server;
create policy usage_server on dream.steam_usage to dream_server using(true) with check(true);
create policy sync_server on dream.catalog_sync to dream_server using(true) with check(true);
create index game_name on dream.games(lower(title));
