import { webkit } from "playwright";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const browser = await webkit.launch();
const p = await browser.newPage();
const base = process.env.BASE || "http://127.0.0.1:3141";
if (process.env.PREVIEW)
  await p.context().addCookies([{ name: "preview", value: "yes", url: base }]);
try {
  for (const route of process.env.LIVE
    ? [
        "",
        "games",
        "login",
        "register",
        "recover",
        "game/620",
        "wishlists",
        "discussions",
        "how",
        "privacy",
        "terms",
        "about",
      ]
    : [
        "",
        "games",
        "wishlists",
        "game/620",
        "member/mochi",
        "discussions",
        "thread/1",
        "gifts",
        "settings",
        "notifications",
        "wishlist",
        "admin",
      ]) {
    await p.goto((process.env.BASE || "http://127.0.0.1:3141") + "/" + route, {
      waitUntil: "networkidle",
    });
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const failures = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          },
        })
      ).violations.map((v) => [v.id, v.nodes[0].target]),
    );
    console.log(route, JSON.stringify(failures));
    if (failures.length) process.exitCode = 1;
  }
} finally {
  await browser.close();
}
