import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 820 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e.message);
  });
  const click = (id) =>
    p.locator('[data-id="' + id + '"]').click({ timeout: 4000 });
  const shot = async (name) => {
    await p.waitForTimeout(420);
    await p.screenshot({ path: "/private/tmp/prevale-" + name + ".png" });
  };
  await p.goto("http://127.0.0.1:5173");
  await shot("title");
  await click("worlds");
  await click("new:1");
  await click("create:standard");
  await shot("hud");
  await click("pause");
  await shot("pause");
  assert(await p.locator(".pause-menu").isVisible());
  await click("settings");
  assert(await p.locator('input[data-volume="master"]').isVisible());
  await click("back");
  await click("close");
  await click("upgrade");
  await shot("skills");
  const unavailable = p.locator('[data-id="buy:rhythm"]');
  assert(await unavailable.isDisabled());
  const initialBackground = await unavailable.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await unavailable.hover();
  assert.equal(
    await unavailable.evaluate((el) => getComputedStyle(el).backgroundColor),
    initialBackground,
  );
  assert.equal(await p.locator('[data-id="buy:rhythm2"]').count(), 0);
  await click("gear");
  await shot("gear");
  await p.setViewportSize({ width: 480, height: 620 });
  await shot("small");
  await p.locator("nav [data-id=upgrade]").click();
  await shot("small-skills");
  assert(
    await p
      .locator(".branches")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await p.keyboard.press("Escape");
  await click("pause");
  await click("exit");
  await shot("saves");
  await p.evaluate(() => {
    const s = JSON.parse(localStorage["kingdom.world.1"]);
    assertTime(s);
    function assertTime(s) {
      if (!(s.played > 0)) throw Error("No time");
    }
    s.stock = { wood: 100, stone: 100, food: 100 };
    localStorage["kingdom.world.1"] = JSON.stringify(s);
  });
  await click("load:1");
  await click("upgrade");
  await p.locator('[data-id="buy:rhythm"]').focus();
  await p.keyboard.press("Enter");
  await p.setViewportSize({ width: 1366, height: 820 });
  await shot("learned");
  assert(await p.locator('[data-id="buy:rhythm2"]').count());
  await click("pause");
  await click("exit");
  await p.evaluate(() => {
    const s = JSON.parse(localStorage["kingdom.world.1"]);
    s.company.linn = { recruited: true, developed: false, uses: 0 };
    s.scout = 1;
    localStorage["kingdom.world.1"] = JSON.stringify(s);
  });
  await click("load:1");
  await click("company");
  await shot("roster");
  assert(
    await p.locator(".roster img").evaluate((el) => el.naturalWidth === 192),
  );
  await click("profile:linn");
  await shot("profile");
  await click("technique:ridge");
  assert.equal(await p.locator(".drawer").count(), 0);
  await p.keyboard.press("Escape");
  await click("pause");
  await click("exit");
  await click("delete:1");
  await click("worlds");
  assert(await p.locator('[data-id="load:1"]').isVisible());
  await click("delete:1");
  await click("erase:1");
  assert(await p.locator('[data-id="new:1"]').isVisible());
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
