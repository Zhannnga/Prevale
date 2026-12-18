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
  const id = await p.evaluate(async () => {
    const s = window.view.sim.s;
    const { send, travel } = await import("/src/exploration.ts");
    s.stock = { wood: 2500, stone: 2500, food: 2500 };
    s.plans = ["charter"];
    s.scout = 2;
    s.expeditions = 30;
    for (let i = 0; i < 20 && !Object.keys(s.bonds).length; i++) {
      const frontier = [...s.seen]
        .map((k) => k.split(",").map(Number))
        .sort((a, b) => a[1] - b[1]);
      if (!frontier.some(([x, z]) => send(s, { x, z: z - 1 })))
        throw Error("No survey");
      while (s.trip) travel(s, 1, () => {});
    }
    return Object.keys(s.bonds)[0];
  });
  assert(id);
  await click("book");
  await p.locator('[data-key="sites"] summary').click();
  const site = await p.evaluate((id) => window.view.sim.s.bonds[id].site, id);
  await click("visit:" + site);
  await p.mouse.move(20, 20);
  await p.locator('[data-id="deal:' + id + ':meet"]').click({ timeout: 20000 });
  await click("deal:" + id + ":trade");
  await click("deal:" + id + ":aid");
  await click("deal:" + id + ":pact");
  await p.reload();
  await observe();
  await click("worlds");
  await click("load:1");
  await p.waitForFunction((id) => window.view?.sim.s.partner === id, id);
  await click("book");
  assert.deepEqual(errors, []);
  console.log("Regional survey, walk, agreement and reload passed");
} finally {
  await browser.close();
}
