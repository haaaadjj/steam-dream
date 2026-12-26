set search_path=dream,pg_catalog;
insert into games(app,title) values
(292030,'The Witcher 3: Wild Hunt'),(1174180,'Red Dead Redemption 2'),(1088850,'Marvel’s Guardians of the Galaxy'),(646570,'Slay the Spire'),(632360,'Risk of Rain 2'),(105600,'Terraria'),(1057090,'Ori and the Will of the Wisps'),(387290,'Ori and the Blind Forest: Definitive Edition'),(892970,'Valheim'),(264710,'Subnautica'),(728880,'Overcooked! 2'),(1426210,'It Takes Two'),(620980,'Beat Saber'),(220,'Half-Life 2'),(400,'Portal'),(550,'Left 4 Dead 2'),(546560,'Half-Life: Alyx'),(2379780,'Balatro'),(2358720,'Black Myth: Wukong'),(1817070,'Marvel’s Spider-Man Remastered'),(1593500,'God of War'),(1151640,'Horizon Zero Dawn Complete Edition'),(2050650,'Resident Evil 4'),(883710,'Resident Evil 2'),(814380,'Sekiro: Shadows Die Twice'),(374320,'Dark Souls III'),(582010,'Monster Hunter: World'),(1446780,'Monster Hunter Rise'),(1687950,'Persona 5 Royal'),(774171,'Muse Dash'),(1113000,'Persona 4 Golden'),(1817190,'Marvel’s Spider-Man: Miles Morales'),(1290000,'PowerWash Simulator'),(251570,'7 Days to Die'),(322330,'Don’t Starve Together'),(1222140,'Detroit: Become Human')
on conflict(app) do nothing;
insert into metadata(app) select app from games on conflict(app) do nothing;
-- Hosted only
create table dream.gift_pilot(member uuid primary key references dream.profiles(id), approved_at timestamptz default now());
alter table dream.gift_pilot enable row level security;
grant select on dream.gift_pilot to dream_server;
create policy read_pilot on dream.gift_pilot for select to dream_server using(true);
create function dream.require_pilot() returns trigger language plpgsql set search_path=dream,pg_catalog as $$
begin
 if (select count(*) from gift_pilot where member in(new.sender,new.recipient))<>2 then raise exception 'Gifting pilot only'; end if;
 return new;
end $$;
revoke all on function dream.require_pilot() from public;
create trigger gate_pilot before insert on dream.gifts for each row execute function dream.require_pilot();
reset search_path;
