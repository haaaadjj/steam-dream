// Read-only driver regression. No changes are made to the catalog.
import postgres from "postgres";
import assert from "node:assert/strict";
const sql = postgres(process.env.DATABASE_URL, {
  ssl: "require",
  prepare: false,
  max: 1,
  connect_timeout: 10,
});
try {
  const [row] = await sql.unsafe(
    "select appid,name from jsonb_to_recordset($1::text::jsonb) as x(appid int,name text)",
    [JSON.stringify([{ appid: 620, name: "Portal 2" }])],
  );
  assert.equal(row.appid, 620);
  assert.equal(row.name, "Portal 2");
  console.log("JSON record binding passed");
} finally {
  await sql.end();
}
