import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  if (
    process.env.APP_MODE === "live" &&
    req.cookies.get("preview")?.value !== "yes" &&
    req.cookies.getAll().some((c) => c.name.startsWith("sb-"))
  ) {
    const auth = createServerClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll(list) {
            for (const c of list) req.cookies.set(c.name, c.value);
            res = NextResponse.next({ request: req });
            for (const c of list) res.cookies.set(c.name, c.value, c.options);
            res.headers.set("Cache-Control", "private, no-store");
          },
        },
      },
    );
    await auth.auth.getClaims();
  }
  return res;
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icon.svg|favicon.ico|.*\\.webp$).*)",
  ],
};
