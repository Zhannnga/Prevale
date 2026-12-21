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
  await p.evaluate(() => {
    const s = window.view.sim.s;
    s.stock = { wood: 400, stone: 400, food: 100 };
  });
  const place = async (x, z, y = 0) => {
    const [px, py] = await p.evaluate(
      ([x, z, y]) => {
        const cam = window.view.camera;
        const pt = cam.position.clone().set(x, y, z).project(cam);
        return [((1 + pt.x) * innerWidth) / 2, ((1 - pt.y) * innerHeight) / 2];
      },
      [x, z, y],
    );
    await p.mouse.move(px, py);
    await p.waitForTimeout(65);
    await p.mouse.click(px, py);
  };
  await click("build");
  await click("custom");
  await place(0, 2);
  await place(1, 2);
  await click("part:stairs");
  await place(0, 2);
  await click("part:door");
  await place(0, 2);
  await click("part:window");
  await p.keyboard.press("r");
  await place(1, 2);
  await p.keyboard.press("q");
  await click("part:floor");
  await place(1, 2, 1.46);
  await click("part:roof");
  await place(1, 2, 1.46);
  await p.screenshot({ path: "/private/tmp/ka-palette.png" });
  const read = () =>
    p.evaluate(() => JSON.parse(localStorage["kingdom.world.1"]));
  const built = await read();
  assert.equal(built.frames["1,2"]["1roof"].id, "roof");
  assert.equal(built.frames["1,2"]["0edge1"].id, "window");
  await p.keyboard.press("x");
  await place(1, 2, 1.46);
  assert(!(await read()).frames["1,2"]["1roof"]);
  await p.keyboard.press("Escape");
  await p.keyboard.press("Space");
  await p.waitForFunction(
    () => JSON.parse(localStorage["kingdom.world.1"]).storey === 1,
  );
  assert.equal((await read()).storey, 1);
  await p.reload();
  await observe();
  await click("worlds");
  await click("load:1");
  await p.waitForFunction(() => window.view?.sim.s.storey === 1);
  await place(1, 2, 1.46);
  await p.waitForFunction(() => window.view.sim.s.hero.x > 0.98, null, {
    timeout: 3000,
  });
  await place(0, 2, 1.46);
  await p.waitForFunction(() => window.view.sim.s.hero.x < 0.02, null, {
    timeout: 3000,
  });
  await p.keyboard.press("Space");
  await p.waitForFunction(
    () => JSON.parse(localStorage["kingdom.world.1"]).storey === 0,
  );
  assert.equal((await read()).storey, 0);
  await click("pause");
  await click("settings");
  if ((await p.locator('[data-id="fps"]').innerText()).includes("60"))
    await click("fps");
  await click("back");
  await click("close");
  const stats = await p.evaluate(async () => {
    const v = window.view,
      s = v.sim.s;
    const { clearLot } = await import("/src/assembly.ts");
    // Stand outside the stairwell so the cutaway cannot hide the roofs.
    s.hero.x = -1;
    const sample = s.frames["1,2"];
    let count = 0;
    for (let x = -30; x <= 30; x++)
      for (let z = -30; z <= 30; z++) {
        const id = x + "," + z;
        s.seen.add(id);
        if (count >= 1000 || Math.abs(x) < 3 || !clearLot(s, { x, z }))
          continue;
        s.frames[id] = {
          "0base": sample["0base"],
          "0edge1": sample["0edge1"],
          "0roof": { id: "roof", turn: 1, paid: { wood: 4 } },
        };
        count++;
      }
    v.zoom = 70;
    const draw = v.draw.bind(v);
    let frames = 0;
    v.draw = (t) => {
      v.zoom = 70;
      draw(t);
      frames++;
    };
    await new Promise((r) => setTimeout(r, 500));
    frames = 0;
    await new Promise((r) => setTimeout(r, 1500));
    return {
      roofs: v.roofs,
      lots: count,
      frames,
      calls: v.renderer.info.render.calls,
      tiles: s.seen.size,
    };
  });
  console.log(stats);
  assert.equal(stats.lots, 1000);
  assert(stats.roofs);
  assert(stats.frames >= 30 && stats.calls < 500);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
