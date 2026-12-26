import { NextResponse } from "next/server";
import { auth, origin, live } from "../../../lib/db";
export async function GET(req: Request) {
  const u = new URL(req.url),
    code = u.searchParams.get("code");
  if (
    live &&
    code &&
    !(await (await auth()).auth.exchangeCodeForSession(code)).error
  ) {
    const r = NextResponse.redirect(
      origin() + (u.searchParams.has("reset") ? "/reset" : "/onboarding"),
    );
    r.cookies.delete("preview");
    return r;
  }
  return NextResponse.redirect(
    origin() + "/login?error=Link+expired+or+invalid",
  );
}
