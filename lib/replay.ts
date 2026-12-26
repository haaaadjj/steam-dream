import type { cookies } from "next/headers";
import type { Query } from "./db";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { mutate, fail } from "./mutate";
type Change = [string, Record<string, string>];
const allowed = new Set(
  "op target action reason name avatar banner bio alerts history activity title description public priority welcome body category parent spoiler days max_games generous champion retention welcome_days game".split(
    " ",
  ),
);
function parse(value: string): Change[] {
  if (!value || value.length > 3600) return [];
  try {
    const list = JSON.parse(
      inflateRawSync(Buffer.from(value, "base64url"), {
        maxOutputLength: 32768,
      }).toString(),
    );
    return Array.isArray(list) && list.length <= 50 ? list : [];
  } catch {
    return [];
  }
}
// Only fictional actions are replayed. Never accept SQL, authentication, files or a live identity here.
export async function restoreDemo(value: string, q: Query) {
  for (const [id, fields] of parse(value)) {
    if (!/^00000000-0000-4000-8000-0000000000(0[1-9]|1[0-2])$/.test(id))
      continue;
    const form = new FormData();
    for (const [k, v] of Object.entries(fields))
      if (allowed.has(k)) form.set(k, v);
    await mutate(q, form, id, true, () => "");
  }
}
export function saveDemo(
  jar: Awaited<ReturnType<typeof cookies>>,
  key: string,
  id: string,
  form: FormData,
) {
  const changes = parse(jar.get("demo_changes")?.value || "");
  const fields: Record<string, string> = {};
  for (const [k, v] of form.entries())
    if (typeof v === "string" && allowed.has(k)) fields[k] = v;
  changes.push([id, fields]);
  const json = JSON.stringify(changes);
  const data = deflateRawSync(json).toString("base64url");
  if (
    changes.length > 50 ||
    Buffer.byteLength(json) > 32768 ||
    data.length > 3600
  )
    fail("Demo session full. Reset the demo from the account menu.");
  if (key)
    jar.set("demo_changes", data, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: !!process.env.VERCEL,
      maxAge: 86400,
    });
}
