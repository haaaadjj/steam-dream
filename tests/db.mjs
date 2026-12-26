import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const db = new PGlite();
const q = async (s) => (await db.query(s)).rows[0];
await db.exec(
  "create role dream_server; create role outsider;" +
    readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map(
        (f) =>
          readFileSync("supabase/migrations/" + f, "utf8").split(
            "-- Hosted only",
          )[0],
      )
      .join("\n") +
    readFileSync("lib/demo.sql", "utf8"),
);
const user = (n) => "(select id from profiles where avatar=" + n + ")";
const item = (n) =>
  "(select id from items where member=" + user(n) + " limit 1)";
const reserve = (a, b, opt = false) =>
  q("select reserve_gift(" + user(a) + "," + item(b) + "," + opt + ") id");
const move = (a, id, s) =>
  q(
    "select move_gift(" +
      user(a) +
      "," +
      id +
      ",'" +
      s +
      "','reviewed evidence')",
  );
await test("self, newcomer consent, duplicate and blocked reservations", async () => {
  await assert.rejects(reserve(1, 1));
  await assert.rejects(reserve(2, 6));
  await reserve(2, 6, true);
  await q("insert into blocks values(" + user(5) + "," + user(2) + ")");
  await assert.rejects(reserve(2, 5));
  let results = await Promise.allSettled([reserve(2, 1), reserve(3, 1)]);
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
});
await test("confirmation, staff checks, idempotent credit and reversal", async () => {
  const { id } = await reserve(3, 4);
  await assert.rejects(move(3, id, "Completed"));
  for (const s of [
    "Awaiting Steam Purchase",
    "Sent",
    "Awaiting Recipient Confirmation",
  ])
    await move(3, id, s);
  await assert.rejects(move(3, id, "Under Review"));
  await move(4, id, "Under Review");
  await assert.rejects(move(4, id, "Completed"));
  await move(7, id, "Completed");
  await move(7, id, "Completed");
  assert.deepEqual(
    await q("select given,balance from members where avatar=3"),
    { given: 7, balance: 7 },
  );
  await move(7, id, "Revoked");
  assert.deepEqual(
    await q("select given,balance from members where avatar=3"),
    { given: 6, balance: 6 },
  );
});
await test("reservation expiry frees the opportunity without credit", async () => {
  const { id } = await reserve(1, 3);
  await q("update gifts set expires=now()-interval '2 hours' where id=" + id);
  await assert.rejects(move(1, id, "Awaiting Steam Purchase"));
  await q("select expire_gifts()");
  assert.equal(
    (await q("select state from gifts where id=" + id)).state,
    "Expired",
  );
  assert.equal(
    (await q("select eligible from members where avatar=3")).eligible,
    true,
  );
});
await test("starter gift never reopens even after revocation", async () => {
  const { id } = await q("select id from gifts where starter");
  for (const state of [
    "Awaiting Steam Purchase",
    "Sent",
    "Awaiting Recipient Confirmation",
  ])
    await move(2, id, state);
  await move(6, id, "Under Review");
  await move(7, id, "Completed");
  assert.deepEqual(
    await q("select eligible,newcomer,balance from members where avatar=6"),
    { eligible: false, newcomer: false, balance: 0 },
  );
  await move(7, id, "Revoked");
  await assert.rejects(reserve(2, 6, true));
});
await test("disputes require fresh confirmation and an independent reviewer", async () => {
  const { id } = await reserve(7, 3);
  for (const state of [
    "Awaiting Steam Purchase",
    "Sent",
    "Awaiting Recipient Confirmation",
  ])
    await move(7, id, state);
  await move(3, id, "Disputed");
  await assert.rejects(move(12, id, "Completed"));
  await move(12, id, "Awaiting Recipient Confirmation");
  await move(3, id, "Under Review");
  await assert.rejects(move(7, id, "Completed"));
  await move(12, id, "Completed");
});
await test("RLS denies reads and writes even with underlying table grants", async () => {
  await db.exec(
    "grant usage on schema dream to outsider;grant select,insert,update on profiles to outsider;set role outsider",
  );
  assert.equal(await q("select * from profiles"), undefined);
  await assert.rejects(
    q(
      "insert into profiles(id,handle,name,admin) values(gen_random_uuid(),'intruder','intruder',true)",
    ),
  );
  await db.exec(
    "reset role; revoke all on profiles from outsider;revoke usage on schema dream from outsider",
  );
});
await test("outsider denied", async () => {
  await db.exec("set role outsider");
  await assert.rejects(q("select * from dream.profiles"));
  await db.close();
});
