import postgres from "npm:postgres@3.4.9";
import { createClient } from "npm:@supabase/supabase-js@2.121.0";

const db = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  prepare: false,
  max: 1,
  idle_timeout: 5,
});
const storage = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
).storage;
Deno.serve(async (request) => {
  const token = request.headers.get("x-cleanup-ticket");
  if (
    request.method !== "POST" ||
    !token ||
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(token)
  )
    return new Response(null, { status: 403 });
  const [ticket] =
    await db`delete from dream.cleanup_tickets where token=${token} and expires>now() returning expires`;
  if (!ticket) return new Response(null, { status: 403 });
  const count = await db.begin(async (tx) => {
    const files =
      await tx`select path from dream.evidence,dream.rules where created<now()-retention*interval '1 day' limit 500 for update of evidence skip locked`;
    if (!files.length) return 0;
    const paths = files.map((f) => f.path);
    const { error } = await storage.from("gift-evidence").remove(paths);
    if (error) throw new Error("Storage deletion failed");
    await tx`delete from dream.evidence where path in ${tx(paths)}`;
    return files.length;
  });
  return Response.json({ expired: count });
});
