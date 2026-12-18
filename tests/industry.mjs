import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.goto("http://127.0.0.1:5173");
  const click = (id) =>
    p.locator('[data-id="' + id + '"]').click({ timeout: 4000 });
  await click("worlds");
  await click("new:1");
  const observe = () =>
    p.evaluate(async () => {
      const { View } = await import(
        performance
          .getEntriesByType("resource")
          .find((e) => new URL(e.name).pathname === "/src/render.ts").name
      );
      const draw = View.prototype.draw;
      View.prototype.draw = function (t) {
        draw.call(this, t);
        if (this.sim) window.view = this;
      };
      localStorage["ka.fps"] = "30";
    });
  await observe();
  await click("create:standard");
  await p.waitForFunction(() => window.view, null, { timeout: 4000 });
  const base = await p.evaluate(async () => {
    const s = window.view.sim.s;
    const { valid, build } = await import("/src/construction.ts");
    s.stock = { wood: 500, stone: 500, food: 500 };
    s.plans = ["charter"];
    s.sites.push({ id: "hall", level: 2, x: -4, z: -2 });
    for (const k of s.seen) {
      const [x, z] = k.split(",").map(Number);
      if (valid(s, "forge", { x, z }) && build(s, "forge", { x, z })) {
        s.hero = { x, z: z + 1.55 };
        return s.sites.length - 1;
      }
    }
    throw Error("No workplace lot");
  });
  await click("upgrade");
  await click("settlement");
  await click("produce:" + base + ":sortOre");
  await click("produce:" + base + ":smelt");
  await click("crew");
  await click("hire:smelter:" + base);
  await click("train:0");
  await click("assign:0:localIron");
  await p.waitForFunction(
    () => window.view.sim.s.hands[0].recipe === "localIron",
  );
  await click("assign:0");
  await p.reload();
  await observe();
  await click("worlds");
  await click("load:1");
  await p.waitForFunction(
    () =>
      window.view?.sim.s.stock.iron === 3 &&
      window.view.sim.s.hands[0].recipe === "",
  );
  await p.evaluate(() => {
    const s = window.view.sim.s;
    s.hero = { x: 0, z: 2 };
    s.plans.push("fair");
    s.deliveries = 120;
    s.stock.wood = 160;
    s.stock.food = 0;
  });
  await click("book");
  await click("bulkTrade:wood:food");
  const after = await p.evaluate(() =>
    JSON.parse(localStorage["kingdom.world.1"]),
  );
  assert.equal(after.trades, 5);
  assert.equal(after.stock.wood, 0);
  assert.equal(after.stock.food, 90);
  assert.deepEqual(errors, []);
  console.log(
    "Production, recruitment, assignments, reload and bulk exchange passed",
  );
} finally {
  await browser.close();
}
