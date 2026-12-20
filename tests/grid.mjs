import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1152, height: 720 },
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
    View.prototype.draw = function (t) {
      draw.call(this, t);
      if (this.sim) window.view = this;
    };
  });
  await click("worlds");
  await click("new:1");
  await click("create:standard");
  await page.waitForFunction(() => window.view);
  const visible = () => page.evaluate(() => window.view.grid.visible);
  const hover = async (p, y = 0) => {
    const px = await page.evaluate(
      ([p, y]) => {
        const cam = window.view.camera;
        const q = cam.position.clone().set(p.x, y, p.z).project(cam);
        return [((q.x + 1) * innerWidth) / 2, ((1 - q.y) * innerHeight) / 2];
      },
      [p, y],
    );
    await page.mouse.move(...px);
    return px;
  };
  assert.equal(await visible(), false);
  await page.keyboard.press("g");
  await page.waitForFunction(() => window.view.grid.visible);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("ka.grid")),
    "on",
  );
  await page.keyboard.press("g");
  await page.waitForFunction(() => !window.view.grid.visible);
  await page.evaluate(() => {
    window.view.sim.s.stock = { wood: 400, food: 400, stone: 400 };
  });
  await click("build");
  await click("custom");
  await hover({ x: 1, z: 2 });
  await page.waitForFunction(
    () =>
      window.view.grid.visible &&
      window.view.gridTarget?.p &&
      Math.round(window.view.gridTarget.p.x) === 1 &&
      Math.round(window.view.gridTarget.p.z) === 2,
  );
  assert.equal(await page.evaluate(() => window.view.gridTarget.ok), true);
  await page.screenshot({ path: "/private/tmp/prevale-grid-construction.png" });
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !window.view.grid.visible);
  const target = await page.evaluate(async () => {
    const v = window.view,
      s = v.sim.s;
    const { surveySelectable } = await import("/src/exploration.ts");
    s.scout = 1;
    const { neighbors } = await import("/src/distribution.ts");
    const { point, key, distance } = await import("/src/world.ts");
    const candidates = [...s.seen]
      .flatMap((id) => neighbors(point(id)))
      .filter((p) => !s.seen.has(key(p)));
    return candidates
      .filter((p) => {
        const q = v.camera.position.clone().set(p.x, 0, p.z).project(v.camera);
        return (
          Math.abs(q.x) < 0.87 && Math.abs(q.y) < 0.72 && surveySelectable(s, p)
        );
      })
      .sort((a, b) => distance(a, s.hero) - distance(b, s.hero))[0];
  });
  assert.ok(target);
  await click("crew");
  await click("order");
  const px = await hover(target);
  await page.waitForFunction(
    ({ x, z }) =>
      window.view.gridTarget?.ok &&
      window.view.gridTarget.p.x === x &&
      window.view.gridTarget.p.z === z,
    target,
  );
  await page.screenshot({ path: "/private/tmp/prevale-grid-expedition.png" });
  const before = await page.evaluate(() => [...window.view.sim.s.seen]);
  await page.mouse.click(...px);
  await page.waitForFunction(() => window.view.sim.s.trip);
  const actual = await page.evaluate(() => window.view.sim.s.trip.destination);
  assert.deepEqual(actual, target);
  assert.deepEqual(
    await page.evaluate(() => [...window.view.sim.s.seen]),
    before,
  );
  await page.keyboard.press("Escape"); // settings
  await click("settings");
  await click("grid");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("ka.grid")),
    "on",
  );
  await click("back");
  await click("close");
  const frames = await page.evaluate(async () => {
    const v = window.view,
      s = v.sim.s;
    for (let x = -48; x <= 48; x++)
      for (let z = -48; z <= 48; z++)
        if (x * x + z * z <= 48 * 48) s.seen.add(x + "," + z);
    const draw = v.draw.bind(v);
    let samples = [];
    v.draw = (t) => {
      v.zoom = 132;
      const start = performance.now();
      draw(t);
      samples.push(performance.now() - start);
    };
    await new Promise((r) => setTimeout(r, 800));
    const measure = async (enabled) => {
      v.gridEnabled = enabled;
      samples = [];
      await new Promise((r) => setTimeout(r, 1000));
      return {
        frames: samples.length,
        calls: v.renderer.info.render.calls,
        p95: samples.sort((a, b) => a - b)[Math.floor(samples.length * 0.95)],
      };
    };
    const on = await measure(true);
    const off = await measure(false);
    v.draw = draw;
    v.gridEnabled = true;
    return { on, off, tiles: s.seen.size };
  });
  console.log("Wide grid", frames);
  assert.ok(frames.on.frames >= 20 && frames.off.frames >= 20);
  assert.ok(frames.on.calls - frames.off.calls <= 4);
  await page.reload();
  assert.equal(
    await page.evaluate(() => localStorage.getItem("ka.grid")),
    "on",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
