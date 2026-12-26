import { chromium } from "playwright";
import sharp from "sharp";
const base = process.env.BASE || "http://127.0.0.1:3157";
const browser = await chromium.launch({ channel: "chrome" });
const tabs = await browser.newContext();
const page = await tabs.newPage();
const demo = !!process.env.PREVIEW;
if (demo) await tabs.addCookies([{ name: "preview", value: "yes", url: base }]);
page.on("pageerror", (e) =>
  console.log("Browser error", e.message.slice(0, 80)),
);
for (const width of [1400, 390]) {
  await page.setViewportSize({ width, height: 972 });
  for (const route of process.argv.slice(2)) {
    const r = await page.goto(base + "/" + route, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page
      .locator("h1")
      .first()
      .waitFor({ timeout: 12000 })
      .catch(() => {});
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((i) => {
          i.loading = "eager";
          return i.decode().catch(() => {});
        }),
      );
    });
    await page.waitForTimeout(250);
    console.log(
      width,
      route,
      r.status(),
      await page.evaluate(() => [
        document.body.scrollWidth,
        document.querySelector("main")?.innerText.slice(0, 55),
        document.querySelectorAll(".missing").length,
        ...Array.from(document.querySelectorAll(".art img")).map(
          (i) => i.naturalWidth,
        ),
      ]),
    );
    await sharp(await page.screenshot())
      .resize(width === 1400 ? 1024 : 364)
      .jpeg({ quality: 90 })
      .toFile(
        "/tmp/ref" +
          (demo ? "demo" : "") +
          width +
          route.replace(/\W/g, "") +
          ".jpg",
      );
  }
}
await browser.close();
