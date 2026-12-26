// Optional, isolated native PostgreSQL test. Never connects to the configured live database.
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const { default: PG } = await import(
  process.env.EMBEDDED_PG || "embedded-postgres"
);
const cluster = new PG({
  databaseDir: mkdtempSync(join(tmpdir(), "sd-pg-")),
  user: "postgres",
  password: randomUUID(),
  port: 53743,
  persistent: false,
  onLog: () => {},
});
await cluster.initialise();
await cluster.start();
const clients = Array.from({ length: 3 }, () => cluster.getPgClient());
const [admin, one, two] = clients;
try {
  await Promise.all(clients.map((c) => c.connect()));
  await admin.query(`create role authenticated;create role dream_server;create schema storage;create schema auth;
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select,insert on storage.objects to authenticated;`);
  for (const f of readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await admin.query(readFileSync("supabase/migrations/" + f, "utf8"));
  await admin.query("set search_path=dream,pg_catalog");
  const actors = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  for (const [i, id] of actors.entries()) {
    await admin.query(
      "insert into profiles(id,handle,name,admin,welcome) values($1,$2::text,$2::text,$3,'approved')",
      [id, "player" + i, i === 3],
    );
    await admin.query("insert into identities(member,steam) values($1,$2)", [
      id,
      String(70000000000000000n + BigInt(i)),
    ]);
    await admin.query(
      "insert into wishlists(member,published) values($1,now())",
      [id],
    );
  }
  const item = (
    await admin.query(
      "insert into items(member,app,reason,priority) values($1,620,'Puzzle',3) returning id",
      [actors[0]],
    )
  ).rows[0].id;
  for (const c of [one, two])
    await c.query("set role dream_server;set search_path=dream,pg_catalog");
  const reserve = (c, n) =>
    c.query("select reserve_gift($1,$2,true) id", [actors[n], item]);
  await assert.rejects(reserve(one, 1), /pilot/);
  await assert.rejects(
    one.query("insert into gift_pilot(member) select id from profiles"),
    /permission denied/,
  );
  await admin.query("insert into gift_pilot(member) select id from profiles");
  await one.query("begin");
  const gift = (await reserve(one, 1)).rows[0].id;
  const contention = assert.rejects(reserve(two, 2), /Unavailable|duplicate/);
  await new Promise((resolve) => setTimeout(resolve, 100));
  await one.query("commit");
  await contention;
  console.log("PostgreSQL pilot enforcement and competing reservations passed");
  const move = (n, s) =>
    one.query("select move_gift($1,$2,$3,$4)", [
      actors[n],
      gift,
      s,
      "review completed",
    ]);
  await move(1, "Awaiting Steam Purchase");
  await move(1, "Sent");
  await one.query("insert into evidence(gift,path) values($1,'opaque')", [
    gift,
  ]);
  const assume = async (n) => {
    await two.query("reset role; set role authenticated");
    await two.query("select set_config('test.uid',$1,false)", [actors[n]]);
  };
  const see = async () =>
    (await two.query("select 1 from storage.objects")).rowCount;
  await assume(2);
  await assert.rejects(
    two.query("insert into storage.objects values('gift-evidence','opaque')"),
    /row-level security/,
  );
  await assume(1);
  await two.query(
    "insert into storage.objects values('gift-evidence','opaque')",
  );
  for (const n of [0, 1, 2, 3]) {
    await assume(n);
    assert.equal(await see(), n === 3 ? 1 : 0);
  }
  await admin.query("update evidence set created=now()-interval '200 days'");
  assert.equal(await see(), 0);
  console.log(
    "Storage policy simulation passed for unrelated user, sender, recipient, reviewer and expiration",
  );
  await move(1, "Awaiting Recipient Confirmation");
  await move(0, "Under Review");
  await assert.rejects(move(1, "Completed"));
  await move(3, "Completed");
  await move(3, "Completed");
  await move(3, "Revoked");
  assert.equal(
    (await one.query("select balance from members where id=$1", [actors[1]]))
      .rows[0].balance,
    0,
  );
  console.log("Independent approval, idempotency and reversal passed");
} finally {
  await Promise.allSettled(clients.map((c) => c.end()));
  await cluster.stop();
}
