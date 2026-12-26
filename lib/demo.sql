insert into profiles(id,handle,name,avatar,banner,joined,history,activity,founding,admin)
select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,lower(h),h,n,n%3,now()-interval '90 days',true,true,n<=3,n in (7,12)
from unnest(array['Mochi','PixelPunk','LunaByte','Fern','Cosmo','Nori','NightOwl','Ash','Pippin','Atlas','Ember','Nova']) with ordinality a(h,n);
insert into identities(member,steam) select id,(70000000000000000+avatar)::text from profiles;
insert into wishlists(member,title,description,published,updated) select id,name||'’s Wishlist',(array['I love getting lost in beautiful worlds and challenging boss fights.','Roguelikes, pixel art, and just one more run.','Looking for a story to sink a few hundred hours into.','Cozy evenings and little adventures.','I play puzzles with my brother on weekends.','Exploring my first RPG!'])[avatar],now()-(7-avatar)*interval '3 hours',now()-avatar*interval '2 hours' from profiles where avatar<=6;
insert into wishlists(member) select id from profiles where avatar>6;
update profiles set welcome='approved' where avatar=6;
insert into items(member,app,reason,priority)
select p.id,m.app,(array['I’ve been saving this one for a rainy weekend.','My friends keep recommending it for the soundtrack.','I’d love to share a playthrough with my sister.'])[i],6-i from profiles p join (values(1,0,1,2),(2,4,5,11),(3,6,3,8),(4,2,10,5),(5,7,9,1),(6,8,0,4)) v(n,a,b,c) on p.avatar=v.n cross join generate_series(1,3) i join metadata m on m.poster=(array[a,b,c])[i];
do $$ declare a profiles;b profiles;num int;it int;begin
for a in select * from profiles where avatar<=5 or avatar=7 loop
for j in 1..(array[8,4,6,2,3,0,5])[a.avatar] loop
select * into b from profiles where avatar=8+((j-1)%5);
insert into items(member,app,reason,priority,fulfilled) select b.id,app,'For my next adventure',3,true from games where app not in(select app from items where member=b.id) limit 1 returning id into it;
insert into gifts(sender,recipient,item,state,changed) values(a.id,b.id,it,'Completed',now()-(a.avatar+j)*interval '1 day') returning id into num;
insert into ledger(gift,member,amount) values(num,a.id,1),(num,b.id,-1);
insert into reputation_events values(num,a.id,1);
end loop;end loop;end $$;
insert into threads(member,app,title,category,body,created) select id,case avatar when 1 then 1245620 when 2 then 620 else 413150 end,(array['What was your favorite area to explore?','Looking for a co-op puzzle partner','Best farm layout for a first playthrough?'])[avatar],(array['Gameplay','Co-op','Recommendations'])[avatar],(array['The first view of Liurnia made me stop and take a screenshot. Which view stuck with you?','I’m revisiting the co-op chambers this weekend. Any tips for playing with a beginner?','I want plenty of space for animals but would love a river too. What would you pick?'])[avatar],now()-avatar*interval '2 hours' from profiles where avatar<=3;
insert into comments(thread,member,body) select 1,id,'The underground sky was such a surprise.' from profiles where avatar=4;
insert into notifications(member,body,link) select id,'Welcome to the Steam Dream demo. Explore a wishlist to try gifting.','/wishlists' from profiles where avatar=7;
