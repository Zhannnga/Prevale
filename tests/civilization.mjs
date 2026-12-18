// Use an isolated Playwright context and a test-only snapshot sent directly
// from the earned-stock simulation. Never write a save file to the checkout.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

export async function playConclusion(world, vow) {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1152, height: 720 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (id) =>
      page.locator('[data-id="' + id + '"]').click({ timeout: 8000 });
    await page.goto("http://127.0.0.1:5173");
    await page.evaluate((snapshot) => {
      localStorage["ka.fps"] = "30";
      localStorage["kingdom.world.1"] = JSON.stringify(snapshot);
    }, world);
    await page.reload();
    await click("worlds");
    await click("load:1");
    await click("book");
    await click("found:" + vow);
    await page
      .getByText(/Journey complete · A craft/)
      .waitFor({ timeout: 5000 });
    await page.reload();
    await click("worlds");
    await click("load:1");
    await click("book");
    await page
      .getByText(/Journey complete · A craft/)
      .waitFor({ timeout: 5000 });
    await click("decree:court");
    const after = await page.evaluate(() =>
      JSON.parse(localStorage["kingdom.world.1"]),
    );
    assert.equal(after.legacy, vow);
    assert.equal(after.mandate, "court");
    assert.equal(after.deputy, world.mandate);
    assert.deepEqual(after.seen, world.seen);
    await click("build");
    await click("custom");
    await page.keyboard.press("Escape");
    assert.deepEqual(errors, []);
    console.log(
      "Completion, reloading, civic choices and construction passed in Chrome",
    );
  } finally {
    await browser.close();
  }
}
