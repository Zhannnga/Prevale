import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 820 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const click = (id, scope = "") =>
    page.locator(scope + ' [data-id="' + id + '"]').click();
  const shot = async (name) => {
    await page.waitForTimeout(150);
    await page.screenshot({ path: "/private/tmp/prevale-" + name + ".png" });
  };
  await page.goto("http://127.0.0.1:5173");
  await click("worlds");
  await click("new:1");
  await click("create:standard");
  await click("book", ".bottom");
  assert(
    await page
      .locator(".stage-title")
      .innerText()
      .then((t) => t.includes("Homestead")),
  );
  assert((await page.locator(".drawer.book progress").count()) > 0);
  await shot("journal-refined");
  await click("journal:options");
  assert(await page.locator('[data-key="options"]').evaluate((el) => el.open));
  await click("inventory", ".bar");
  assert(
    await page
      .locator(".drawer.inventory")
      .innerText()
      .then((t) => t.includes("per resource") && t.includes("0/10")),
  );
  await shot("inventory-refined");
  await click("handbook", ".drawer");
  assert.equal(await page.locator(".handbook-topic").count(), 6);
  await page.locator('[data-key="guide-storage"] summary').click();
  assert(
    await page
      .locator('[data-key="guide-storage"]')
      .innerText()
      .then((t) => t.includes("hard total capacity")),
  );
  await page.setViewportSize({ width: 480, height: 620 });
  await shot("handbook-small");
  assert(
    await page
      .locator(".drawer")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await page.keyboard.press("Escape");
  await click("pause");
  await click("exit");
  // Existing save format. Simulate a stock target already reached so UI can
  // be checked without a long collection session.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage["kingdom.world.1"]);
    s.sites[0].level = 2;
    s.stock.wood = 999;
    s.bag = { food: 4 };
    s.hands.push({
      id: "forester",
      x: 0,
      z: 2,
      base: 0,
      level: 1,
      work: 0,
      rest: 0,
      load: 0,
      kit: false,
    });
    localStorage["kingdom.world.1"] = JSON.stringify(s);
  });
  await click("load:1");
  await click("inventory", ".bar");
  const inventory = await page.locator(".drawer.inventory").innerText();
  assert(
    inventory.includes("4/10") &&
      inventory.includes("above target") &&
      inventory.includes("Waiting workers"),
  );
  await click("crew", ".drawer");
  assert(
    await page
      .locator(".drawer.crew")
      .innerText()
      .then((t) => t.includes("Automation at stock target")),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Journal, stock targets, handbook, small layout and saved worker status passed.",
  );
} finally {
  await browser.close();
}
