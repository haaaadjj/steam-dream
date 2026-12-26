import postgres from "postgres";
import assert from "node:assert/strict";
const sql = postgres(process.env.DATABASE_URL, {
  prepare: false,
  ssl: "require",
  max: 1,
});
try {
  const [{ token }] = await sql.unsafe(
    "insert into dream.cleanup_tickets default values returning token",
  );
  const invoke = async (t) =>
    fetch(process.env.SUPABASE_URL + "/functions/v1/purge-evidence", {
      method: "POST",
      headers: { "x-cleanup-ticket": t },
      redirect: "error",
    });
  assert.equal((await invoke(crypto.randomUUID())).status, 403);
  const r = await invoke(token);
  console.log(r.status);
  assert.equal(r.status, 200);
  console.log("Expired files:", (await r.json()).expired);
  assert.equal((await invoke(token)).status, 403);
  console.log("Replay denied");
} finally {
  await sql.end();
}
