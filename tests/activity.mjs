import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:5173");
  const click = (id) => page.locator('[data-id="' + id + '"]').click();
  await click("worlds");
  await click("new:1");
  await page.evaluate(async () => {
    const { View } = await import(
      performance
        .getEntriesByType("resource")
        .find((e) => new URL(e.name).pathname === "/src/render.ts").name
    );
    const draw = View.prototype.draw;
    View.prototype.draw = function (t) {
      draw.call(this, t);
      if (this.sim) window.game = this.sim;
    };
  });
  await click("create:standard");
  await page.waitForFunction(() => window.game);
  await page.keyboard.press("e");
  await page.waitForFunction(() => window.game.s.effort > 0);
  const snapshot = () =>
    page.evaluate(() => {
      const { s, work, path, target } = window.game;
      return {
        work,
        path,
        target,
        hero: s.hero,
        bag: s.bag,
        stock: s.stock,
        workers: s.hands,
        trip: s.trip,
        nodes: s.nodes,
      };
    });
  async function frozen(reason) {
    const before = await snapshot();
    await page.waitForTimeout(2400);
    const after = await snapshot();
    console.log(reason, before.bag, after.bag);
    assert.deepEqual(after, before);
  }
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await frozen("Visible but unfocused");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.waitForFunction(() => window.game.s.effort >= 2);
  await click("pause");
  await frozen("Paused");
  await click("close");
  await page.evaluate(async () => {
    const { s } = window.game;
    const { send } = await import("/src/exploration.ts");
    const { hire } = await import("/src/workers.ts");
    s.stock = { wood: 120, food: 120, stone: 120 };
    s.sites[0].level = 2;
    s.gear.wood = "broadAxe";
    s.scout = 1;
    if (!hire(s, "forester", 0) || !send(s, { x: 8, z: 2 }))
      throw Error("Fixture failed");
    window.game.select({ x: 2, z: 3 });
  });
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await frozen("Unfocused with moving crew and expedition");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  const other = await context.newPage();
  await other.bringToFront();
  await page.waitForFunction(() => !document.hasFocus(), null, {
    polling: 50,
    timeout: 5000,
  });
  await frozen("Second tab");
  await page.bringToFront();
  await page.waitForFunction(() => document.hasFocus(), null, {
    timeout: 5000,
  });
  // Headless Chrome can keep background tabs visible. Exercise the separate
  // visibility-only path deterministically, with the tab still focused.
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await frozen("Hidden document");
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForFunction(() => window.game.s.effort >= 3);
  await page.keyboard.down("d");
  await page.waitForTimeout(220);
  await page.keyboard.up("d");
  assert.equal(await page.evaluate(() => !!window.game.target), false);
  console.log("Resumed and interrupted gathering");
} finally {
  await browser.close();
}
