import { restoreDemo } from "./replay";
import postgres from "postgres";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
export type Row = Record<string, any>;
export type Query = (sql: string, args?: any[]) => Promise<Row[]>;
export const live = process.env.APP_MODE === "live";
export const origin = () => process.env.SITE_URL || "http://localhost:3000";
export async function auth() {
  const jar = await cookies();
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (list) => {
          try {
            for (const x of list) jar.set(x.name, x.value, x.options);
          } catch {}
        },
      },
    },
  );
}
export const demoUser = "00000000-0000-4000-8000-000000000007";
export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL,
};
export async function session(write = false) {
  const jar = await cookies();
  const demo = !live || jar.get("preview")?.value === "yes";
  if (!demo) {
    if (!jar.getAll().some((c) => c.name.startsWith("sb-")))
      return { demo, id: null, key: "" };
    const {
      data: { user },
    } = await (await auth()).auth.getUser();
    return { demo, id: user?.email_confirmed_at ? user.id : null, key: "" };
  }
  let key = jar.get("sandbox")?.value || "";
  if (!/^[a-f0-9]{32}$/.test(key)) key = "";
  if (!key && write) {
    key = crypto.randomUUID().replaceAll("-", "");
    jar.set("sandbox", key, cookieOptions);
  }
  const actor = jar.get("actor")?.value || "";
  return {
    demo,
    id: /^00000000-0000-4000-8000-0000000000(0[1-9]|1[0-2])$/.test(actor)
      ? actor
      : demoUser,
    key,
  };
}
export type Session = Awaited<ReturnType<typeof session>>;
const cache = globalThis as typeof globalThis & {
  sd?: Promise<PGlite>;
  pool?: postgres.Sql;
  schemas?: Map<string, string>;
};
async function local() {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  await db.exec("create role dream_server");
  return db;
}
export async function database<T>(
  s: Session,
  work: (q: Query) => Promise<T>,
): Promise<T> {
  if (!s.demo) {
    const sql = (cache.pool ??= postgres(process.env.DATABASE_URL!, {
      prepare: false,
      ssl: "require",
      max: 3,
      idle_timeout: 12,
      connect_timeout: 8,
    }));
    return (await sql.begin(async (tx) => {
      await tx.unsafe("set local search_path=dream,pg_catalog");
      return work(async (str, args = []) =>
        Array.from(await tx.unsafe(str, args)),
      );
    })) as T;
  }
  const db = await (cache.sd ??= local());
  const changes = s.key
    ? (await cookies()).get("demo_changes")?.value || ""
    : "";
  const schema = "demo" + s.key;
  const used = (cache.schemas ??= new Map());
  return db.transaction(async (tx) => {
    if (used.has(schema) && used.get(schema) !== changes) {
      await tx.exec("drop schema if exists " + schema + " cascade");
      used.delete(schema);
    }
    if (
      !(await tx.query("select 1 from pg_namespace where nspname=$1", [schema]))
        .rows.length
    ) {
      if (used.size >= 24) {
        const first = used.keys().next().value!;
        await tx.exec("drop schema if exists " + first + " cascade");
        used.delete(first);
      }
      const dir = join(process.cwd(), "supabase/migrations");
      const sql = readdirSync(dir)
        .filter((f) => f.endsWith(".sql"))
        .sort()
        .map(
          (f) => readFileSync(join(dir, f), "utf8").split("-- Hosted only")[0],
        )
        .join("\n")
        .replace(/\bdream\b/g, schema);
      await tx.exec(
        sql + readFileSync(join(process.cwd(), "lib/demo.sql"), "utf8"),
      );
      if (changes)
        await restoreDemo(
          changes,
          async (sql, args = []) => (await tx.query<Row>(sql, args)).rows,
        );
    }
    used.delete(schema);
    used.set(schema, changes);
    await tx.exec("set local search_path=" + schema + ",pg_catalog");
    return work(
      async (sql, args = []) => (await tx.query<Row>(sql, args)).rows,
    );
  });
}
