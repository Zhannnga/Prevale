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
  await page.goto("http://127.0.0.1:5173");
  await page.evaluate(async () => {
    const { View } = await import(
      performance
        .getEntriesByType("resource")
        .find((e) => new URL(e.name).pathname === "/src/render.ts").name
    );
    const draw = View.prototype.draw;
    View.prototype.draw = function (time) {
      draw.call(this, time);
      if (this.sim) window.view = this;
    };
  });
  await click("worlds");
  await click("new:1");
  await click("create:standard");
  await page.waitForFunction(() => window.view);
  const stock = async (wood, stone, food) => {
    await page.evaluate(
      ({ wood, stone, food }) =>
        Object.assign(window.view.sim.s.stock, { wood, stone, food }),
      { wood, stone, food },
    );
    await page.waitForFunction(() => {
      const { stock } = window.view.sim.s;
      const reqs = [...document.querySelectorAll(".requirement")];
      return (
        reqs.length &&
        reqs.every((el) => {
          const have =
            (stock[el.dataset.good] ?? 0) + Number(el.dataset.credit ?? 0);
          const funded = have >= Number(el.dataset.price);
          return (
            el.classList.contains("funded") === funded &&
            el.classList.contains("unfunded") !== funded
          );
        })
      );
    });
  };
  const colors = async () =>
    page.locator(".drawer .requirement").evaluateAll((nodes) => {
      const result = {};
      for (const el of nodes)
        result[el.classList.contains("funded") ? "funded" : "unfunded"] =
          getComputedStyle(el).color;
      return result;
    });
  const mixed = { funded: "rgb(54, 93, 68)", unfunded: "rgb(146, 60, 48)" };
  await click("upgrade");
  await stock(100, 0, 100);
  assert.deepEqual(await colors(), mixed);
  const rhythm = page.locator('[data-id="buy:rhythm"]');
  assert.equal(await rhythm.getAttribute("aria-disabled"), "true");
  await stock(100, 100, 100);
  assert.equal(await rhythm.getAttribute("aria-disabled"), "false");
  await stock(100, 0, 100);
  await page.screenshot({ path: "/private/tmp/prevale-cost-skills.png" });
  await click("gear");
  assert.deepEqual(await colors(), mixed);
  await stock(0, 100, 0);
  assert.deepEqual(await colors(), mixed);
  await page.screenshot({ path: "/private/tmp/prevale-cost-workshop.png" });
  await click("settlement");
  await stock(100, 0, 100);
  assert.deepEqual(await colors(), mixed);
  await click("build");
  assert.deepEqual(await colors(), mixed);
  await page.screenshot({ path: "/private/tmp/prevale-cost-construction.png" });
  await click("custom");
  await stock(100, 0, 100);
  const palette = page.locator(".kit .requirement");
  assert.equal(
    await palette.first().evaluate((el) => el.classList.contains("funded")),
    true,
  );
  await stock(0, 0, 0);
  assert.equal(
    await palette.first().evaluate((el) => el.classList.contains("unfunded")),
    true,
  );
  await stock(100, 0, 100);
  const [px, py] = await page.evaluate(() => {
    const cam = window.view.camera;
    const p = cam.position.clone().set(1, 0, 2).project(cam);
    return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
  });
  await page.mouse.move(px, py);
  const hint = page.locator(".hint .requirement");
  await hint.waitFor();
  assert.equal(
    await hint.evaluate((el) => getComputedStyle(el).color),
    "rgb(185, 224, 187)",
  );
  await page.keyboard.press("Escape");
  await click("book");
  await page.locator('[data-key="options"] summary').click();
  await stock(100, 0, 100);
  assert.deepEqual(await colors(), mixed);
  await stock(0, 100, 0);
  assert.deepEqual(await colors(), mixed);
  await page.screenshot({ path: "/private/tmp/prevale-cost-journal.png" });
  // Numeric progress and labels follow the same stock calculation.
  const results = await page
    .locator(".drawer .requirement")
    .evaluateAll((els) =>
      els.every((el) => {
        const required = Number(el.dataset.price),
          stored = window.view.sim.s.stock[el.dataset.good] ?? 0;
        const have = el.querySelector("[data-have]");
        return (
          (!have ||
            parseInt(have.textContent) === Math.min(stored, required)) &&
          el.title.includes(stored + " stored")
        );
      }),
    );
  assert.ok(results);
  // An available expedition uses the same per-resource display in Workers.
  await page.evaluate(() => {
    window.view.sim.s.scout = 1;
  });
  await click("crew");
  await stock(100, 0, 0);
  await page.waitForFunction(() => document.querySelector('[data-id="order"]'));
  const expedition = page
    .locator(".entry")
    .filter({ has: page.locator('[data-id="order"]') });
  assert.ok(await expedition.locator(".requirement").count());
  await stock(100, 100, 100);
  assert.equal(await expedition.locator(".unfunded").count(), 0);
  // Verify a scaled price and a construction refund using the shared HTML renderer.
  await page.evaluate(async () => {
    const { requirements, refreshRequirements, bill } =
      await import("/src/illustrations.ts");
    const s = {
      ...window.view.sim.s,
      difficulty: "hard",
      stock: { wood: 9, stone: 20, food: 0 },
    };
    const root = document.createElement("div");
    root.innerHTML = bill(s, { wood: 7, stone: 7, food: 7 });
    const wood = root.querySelector('[data-good="wood"]');
    if (wood.dataset.price !== "10" || !wood.classList.contains("unfunded"))
      throw Error("Incorrect scaled price");
    root.innerHTML = requirements(s, { wood: 10 }, { credit: { wood: 1 } });
    if (!root.firstElementChild.classList.contains("funded"))
      throw Error("Refund should cover missing wood");
    s.stock.wood = 8;
    refreshRequirements(root, s);
    if (!root.firstElementChild.classList.contains("unfunded"))
      throw Error("Refund label did not update");
  });
  assert.deepEqual(errors, []);
  console.log(
    "Mixed affordability, live updates, skill action state, construction hint and journal passed.",
  );
} finally {
  await browser.close();
}
