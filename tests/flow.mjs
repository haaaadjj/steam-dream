import { webkit } from "playwright";
import assert from "node:assert/strict";
const browser = await webkit.launch();
const p = await browser.newPage();
const base = process.env.BASE || "http://127.0.0.1:3141";
p.setDefaultTimeout(45000);
const go = async (route) => p.goto(base + route, { waitUntil: "networkidle" });
const click = async (text) => {
  const button = p.getByRole("button", { name: text, exact: true }).first();
  const isForm = await button.evaluate((b) => Boolean(b.form));
  const posted = isForm
    ? p.waitForResponse((r) => r.request().method() === "POST")
    : null;
  await button.click();
  if (posted) await (await posted).finished();
  await p.waitForLoadState("networkidle");
  await p.waitForTimeout(500);
  console.log(text, p.url().slice(-75));
  if (p.url().includes("error=")) throw Error("Failed action");
};
const switchTo = async (label) => {
  await click("Demo Mode");
  await p.locator("dialog[open] select").selectOption({ label });
  await click("Switch Member");
};
try {
  await go("/");
  if (!(await p.getByRole("button", { name: "Demo Mode" }).count())) {
    await click("Explore Demo");
    await p.getByRole("button", { name: "Demo Mode" }).first().waitFor();
  }
  assert.match(await p.innerText("main"), /Mochi/);
  await click("Gift Game");
  await click("Reserve Gift");
  await click("Review Steam Checkout");
  await click("Mark Sent");
  await click("Request Confirmation");
  await switchTo("Mochi");
  await click("I Accepted the Gift");
  await switchTo("Nova · Moderator");
  await go("/admin");
  await p.locator("[name=reason]").first().fill("reviewed the gift");
  await click("Approve Credit");
  await switchTo("NightOwl · Moderator");
  await go("/gifts");
  assert.match(await p.innerText("main"), /6 Receiving/);
  await go("/games");
  await click("Add to Wishlist");
  await p.locator("dialog[open] textarea").fill("I love Elden Ring");
  await click("Add Game");
  await p.locator("input[name=public]").check();
  await click("Save Wishlist");
  await go("/discussions");
  await click("New Thread");
  await p.locator("dialog[open] [name=title]").fill("My test topic");
  await p.locator("dialog[open] textarea").fill("What is your favorite build?");
  await click("Publish Thread");
  await click("Reply");
  await p.locator("dialog[open] textarea").fill("Test response");
  await p
    .locator("dialog[open] button[type=submit], dialog[open] form button")
    .first()
    .click();
  await p.getByText("Test response", { exact: true }).waitFor();
  assert.match(await p.innerText("main"), /Test response/);
} finally {
  console.log((await p.innerText("main")).slice(0, 350));
  await browser.close();
}
