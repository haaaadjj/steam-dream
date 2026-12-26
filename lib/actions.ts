"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth, database, session, origin, cookieOptions, live } from "./db";
import { mutate, Notice, fail } from "./mutate";
import { saveDemo } from "./replay";
export async function act(form: FormData) {
  const val = (k: string) => String(form.get(k) ?? "").trim();

  const op = val("op"),
    back = val("back").match(/^\/(?!\/)[a-z0-9/_-]*$/i)?.[0] || "/";
  const jar = await cookies();
  let next = back,
    msg = "Changes saved";
  try {
    if (op === "preview" || op === "exit") {
      jar.delete("actor");
      jar.delete("sandbox");
      jar.delete("demo_changes");
      if (op === "preview") jar.set("preview", "yes", cookieOptions);
      else jar.delete("preview");
      next = "/";
      msg = "";
    } else if (
      ["login", "register", "recover", "reset", "logout"].includes(op)
    ) {
      if (!live) fail("Live accounts are disabled in this isolated demo.");
      const client = (await auth()).auth;
      const email = val("email"),
        password = String(form.get("password") || "");
      const cb = origin() + "/auth/callback";
      if (["register", "reset"].includes(op) && password.length < 12)
        fail("Use at least 12 characters.");
      const result =
        op === "logout"
          ? await client.signOut()
          : op === "reset"
            ? await client.updateUser({ password })
            : op === "recover"
              ? await client.resetPasswordForEmail(email, {
                  redirectTo: cb + "?reset=1",
                })
              : op === "register"
                ? await client.signUp({
                    email,
                    password,
                    options: { emailRedirectTo: cb },
                  })
                : await client.signInWithPassword({ email, password });
      if (result.error)
        fail("Authentication failed. Check your details or try again later.");
      jar.delete("preview");
      next = op === "login" ? "/onboarding" : op === "logout" ? "/" : "/login";
      msg =
        op === "register" || op === "recover"
          ? "Check your email for a link. Open it in this browser."
          : op === "reset"
            ? "Password updated"
            : "";
    } else {
      const s = await session(true),
        id = s.id;
      if (!id) fail("Sign in first.");
      if (op === "switch" && s.demo) {
        jar.set("actor", val("target"), cookieOptions);
        next = "/gifts";
        msg = "Demo member changed";
      } else {
        const photo = form.get("proof");
        if (!s.demo && op === "move" && photo instanceof File && photo.size) {
          if (
            photo.size > 1048576 ||
            !["image/jpeg", "image/png", "image/webp"].includes(photo.type)
          )
            fail("Choose a redacted image under 1 MB.");
          const { default: sharp } = await import("sharp");
          const decoded = sharp(Buffer.from(await photo.arrayBuffer()), {
            limitInputPixels: 16000000,
          });
          const { format } = await decoded.metadata();
          if (!format || !["png", "jpeg", "webp"].includes(format))
            fail("Unsupported image.");
          const cleaned = await decoded
            .rotate()
            .resize({
              width: 2200,
              height: 2200,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 88 })
            .toBuffer();
          form.set(
            "proof",
            new File([new Uint8Array(cleaned)], "proof.webp", {
              type: "image/webp",
            }),
          );
        }
        const update = await database(s, (q) =>
          mutate(q, form, id, s.demo, origin),
        );
        next = update.next || back;
        msg = update.msg;
        const { proof } = update;
        if (s.demo) saveDemo(jar, s.key, id, form);
        if (proof) {
          const { error } = await (
            await auth()
          ).storage
            .from("gift-evidence")
            .upload(proof, form.get("proof") as File);
          if (error) {
            await database(s, (q) =>
              q("delete from evidence where path=$1", [proof]),
            );
            fail("Sent status saved. Evidence upload failed. Retry Mark Sent.");
          }
        }
      }
    }
  } catch (e) {
    redirect(
      back +
        "?error=" +
        encodeURIComponent(
          e instanceof Notice
            ? e.message
            : (e as { code?: string }).code === "23505"
              ? "Already registered, listed or reserved."
              : "Unable to save. Check your details and refresh.",
        ),
    );
  }
  redirect(next + (msg ? "?ok=" + encodeURIComponent(msg) : ""));
}
