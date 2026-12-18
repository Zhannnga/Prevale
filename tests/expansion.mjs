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
  const [character, site] = await p.evaluate(async () => {
    const s = window.view.sim.s;
    const { send, travel } = await import("/src/exploration.ts");
    const { landmarks } = await import("/src/chapter.ts");
    const { newCompany } = await import("/src/expansion.ts");
    s.stock = { wood: 500, stone: 500, food: 500 };
    s.plans = ["charter"];
    s.expeditions = 24;
    s.resolved = 11;
    s.scout = 2;
    s.company.linn = { recruited: true, developed: true, uses: 2 };
    s.company.oswin = { recruited: true, developed: true, uses: 2 };
    s.sites.push(
      { id: "shed", x: 4, z: -2, level: 2 },
      { id: "hall", x: -4, z: -2, level: 2 },
    );
    for (let i = 0; i < 24; i++) {
      const frontier = [...s.seen]
        .map((k) => k.split(",").map(Number))
        .sort((a, b) => a[1] - b[1]);
      if (!frontier.some(([x, z]) => send(s, { x, z: z - 1 })))
        throw Error("No survey");
      while (s.trip) travel(s, 1, () => {});
      for (const [site, id] of Object.entries(s.finds)) {
        const member = landmarks[id].choices.visit?.meet;
        if (member && newCompany[member] && ["tamsin", "mara"].includes(member))
          return [member, site];
      }
    }
    throw Error("No introduced character");
  });
  await click("book");
  const list = p.locator('[data-key="sites"]');
  if (!(await list.evaluate((el) => el.open)))
    await list.locator("summary").click();
  await click("visit:" + site);
  await p.mouse.move(20, 20);
  await p
    .locator('[data-id="resolve:' + site + ':visit"]')
    .click({ timeout: 28000 });
  await click("profile:" + character);
  await click("join:" + character);
  await p.reload();
  await observe();
  await click("worlds");
  await click("load:1");
  await p.waitForFunction(
    (id) => window.view?.sim.s.company[id]?.recruited,
    character,
  );
  assert.deepEqual(errors, []);
  console.log("New introduction, recruit and reload passed");
} finally {
  await browser.close();
}
