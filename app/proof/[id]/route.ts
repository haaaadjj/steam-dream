import { auth, database, session } from "../../../lib/db";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const s = await session();
  const denied = () => new Response(null, { status: 404 });
  if (s.demo || !s.id) return denied();
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return denied();
  const [e] = await database(s, (q) =>
    q(
      `select e.path from evidence e join gifts g on g.id=e.gift join members m on m.id=$1 cross join rules r where e.gift=$2 and m.ok and m.admin and m.id not in(g.sender,g.recipient) and e.created>now()-r.retention*interval '1 day'`,
      [s.id, id],
    ),
  );
  if (!e) return denied();
  const { data } = await (
    await auth()
  ).storage
    .from("gift-evidence")
    .download(e.path);
  if (!data) return denied();
  return new Response(data, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/octet-stream",
      "Content-Disposition": 'attachment; filename="redacted-evidence"',
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
