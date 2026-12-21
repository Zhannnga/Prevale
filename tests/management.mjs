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
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (id) => page.locator('[data-id="' + id + '"]').click();
  const observe = () =>
    page.evaluate(async () => {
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
    });
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage["kingdom.world.1"]));
  const map = async (x, z) => {
    const [px, py] = await page.evaluate(
      ([x, z]) => {
        const cam = window.view.camera;
        const p = cam.position.clone().set(x, 0, z).project(cam);
        return [((1 + p.x) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
      },
      [x, z],
    );
    await page.mouse.move(px, py);
    await page.waitForTimeout(100);
    await page.mouse.click(px, py);
  };
  await page.goto("http://127.0.0.1:5173");
  await click("worlds");
  await click("new:1");
  await page.evaluate(
    () =>
      (crypto.getRandomValues = (a) => {
        a[0] = 52;
        return a;
      }),
  );
  await observe();
  await click("create:standard");
  await page.waitForFunction(() => window.view);
  await page.evaluate(() => {
    window.view.sim.s.stock = { wood: 1200, food: 1200, stone: 1200 };
  });
  await click("build");
  await click("place:shed");
  await map(4, -2);
  await page.waitForFunction(() => window.view.sim.s.sites.length === 2);
  await click("upgrade");
  await click("settlement");
  await click("improve:1");
  await page.waitForFunction(() => window.view.sim.s.sites[1].level === 2);
  const paid = (await read()).sites[1].paid;
  await click("relocate:1");
  await map(-4, -2);
  await page.waitForFunction(() => window.view.sim.s.sites[1].x < -3.9);
  const moved = (await read()).sites[1];
  assert.equal(moved.level, 2);
  assert.deepEqual(moved.paid, paid);
  await click("upgrade");
  await click("settlement");
  await click("demolish:1");
  await click("demolishConfirm:1");
  await page.waitForFunction(() => window.view.sim.s.sites.length === 1);
  await click("close");
  await click("build");
  await click("clearLand");
  await map(1, 3);
  await map(1, 3);
  await page.waitForFunction(() => window.view.sim.s.clearedNodes["1,3"]);
  assert.equal((await read()).clearedNodes["1,3"], true);
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const s = window.view.sim.s;
    s.sites[0].level = 2;
    s.gear.wood = "broadAxe";
    s.sites.push({ id: "hall", x: 4, z: -2, level: 1 });
  });
  await click("crew");
  await click("hire:forester:0");
  await click("workerProfile:0");
  assert(await page.locator('[data-id="reassign:0:1"]').isVisible());
  await page.screenshot({ path: "/private/tmp/prevale-worker-profile.png" });
  await click("reassign:0:1");
  await page.waitForFunction(() => window.view.sim.s.hands[0].base === 1);
  assert.equal((await read()).hands[0].base, 1);
  await click("pause");
  await click("save");
  await page.reload();
  await observe();
  await click("worlds");
  await click("load:1");
  await page.waitForFunction(() => window.view?.sim.s.hands[0]?.base === 1);
  assert.equal(
    await page.evaluate(() => window.view.sim.s.clearedNodes["1,3"]),
    true,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Building move, paid salvage, permanent clearing, worker profile, reassignment and reload passed.",
  );
} finally {
  await browser.close();
}
