import { chromium } from "playwright";
import sharp from "sharp";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
p.on("pageerror", (e) => console.log(e.message.slice(0, 140)));
for (const width of [1400, 390]) {
  await p.setViewportSize({ width, height: 960 });
  for (const path of process.argv.slice(2)) {
    const res = await p.goto(
      (process.env.BASE || "http://127.0.0.1:3141") + "/" + path,
      { waitUntil: "networkidle" },
    );
    console.log(
      width,
      path,
      res.status(),
      await p.evaluate(() => [
        document.body.scrollWidth,
        document.body.innerText.slice(0, 35),
      ]),
    );
    await sharp(await p.screenshot())
      .resize(width === 1400 ? 900 : 350)
      .jpeg()
      .toFile("/tmp/sd" + width + path.replace(/\W/g, "") + ".jpg");
  }
}
await b.close();
