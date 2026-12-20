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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 400));
  });
  const shot = async (name) => {
    await page.waitForTimeout(580);
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
  };
  const click = (id) => page.locator('[data-id="' + id + '"]').click();
  await page.goto("http://127.0.0.1:5173");
  await shot("title");
  await click("worlds");
  await page.locator('[data-id="new:1"]').click();
  await page.evaluate(async () => {
    const { View } = await import(
      performance
        .getEntriesByType("resource")
        .find((entry) => new URL(entry.name).pathname === "/src/render.ts").name
    );
    const draw = View.prototype.draw;
    View.prototype.draw = function (time) {
      draw.call(this, time);
      if (this.sim) window.cameraView = this;
    };
  });
  await page.locator('[data-id="create:standard"]').click();
  await page.waitForFunction(() => !!window.cameraView, null, {
    timeout: 4000,
  });
  await shot("settlement");
  // No geometry or picking proxies may exist in completely uncharted chunks.
  await page.evaluate(() => {
    const v = window.cameraView;
    if (v.terrain(100, 100).children.length)
      throw Error("Fog contains geometry");
    if (!v.clouds.visible || !v.clouds.bank.count)
      throw Error("Missing cloud bank");
  });
  await click("upgrade");
  await click("gear");
  await shot("workshop");
  assert.ok(
    await page
      .locator("img[data-model]")
      .evaluateAll(
        (imgs) => imgs.length >= 4 && imgs.every((i) => i.naturalWidth > 0),
      ),
  );
  await click("close");
  await page.mouse.move(550, 360);
  await page.mouse.wheel(0, -630);
  await shot("close");
  assert.deepEqual(errors, []);
  const profile = async (zoom, large = false) => {
    const stats = await page.evaluate(
      async ({ zoom, large }) => {
        const v = window.cameraView,
          s = v.sim.s;
        const { buildings, household } = await import("/src/content.ts");
        if (large && s.sites.length === 1) {
          for (let x = -48; x <= 48; x++)
            for (let z = -48; z <= 48; z++)
              if (x * x + z * z <= 48 * 48) s.seen.add(x + "," + z);
          const ids = Object.keys(buildings);
          for (let i = 1; i < 32; i++)
            s.sites.push({
              id: ids[i % ids.length],
              x: ((i % 8) - 4) * 4,
              z: (Math.floor(i / 8) - 2) * 4 - 2,
              level: 2,
            });
          for (let i = 0; i < 12; i++)
            s.hands.push({
              id: household.profession,
              base: 0,
              x: i / 10,
              z: 2,
              level: 1,
              load: 0,
              work: 0,
              rest: 0,
              kit: false,
            });
        }
        const seen = s.seen.size;
        const draw = v.draw;
        const samples = [];
        let last,
          intervals = [];
        v.draw = function (t) {
          this.zoom = zoom;
          const start = performance.now();
          draw.call(this, t);
          if (last !== undefined) intervals.push((t - last) * 1000);
          last = t;
          samples.push(performance.now() - start);
        };
        await new Promise((resolve) => setTimeout(resolve, 1550));
        v.draw = draw;
        if (seen !== s.seen.size) throw Error("Camera changed discovery");
        for (const id of v.chunks.keys())
          if (!v.mapped.has(id)) throw Error("Unmapped chunk");
        if (samples.length < 5) throw Error("Too few frames");
        if (v.clouds.bank.count !== v.clouds.bank.userData.edgeCount)
          throw Error("Reveal did not finish");
        for (const group of v.chunks.values()) {
          for (const mesh of group.children) {
            for (const { x, z } of Object.values(mesh.userData.hits ?? {}))
              if (!s.seen.has(x + "," + z)) throw Error("Unseen selectable");
          }
        }
        const p95 = (arr) =>
          +arr.sort((a, b) => a - b)[Math.floor(arr.length * 0.95)]?.toFixed(1);
        return {
          cap: localStorage.getItem("ka.fps") ?? "60",
          quality: v.quality,
          zoom,
          tiles: seen,
          calls: v.renderer.info.render.calls,
          tri: v.renderer.info.render.triangles,
          fps: Math.round(
            (1000 * intervals.length) / intervals.reduce((a, b) => a + b, 0),
          ),
          p95: p95(intervals.slice(3)),
          draw: p95(samples.slice(3)),
          peak: +Math.max(...samples).toFixed(1),
        };
      },
      { zoom, large },
    );
    console.log(JSON.stringify(stats));
  };
  await profile(13);
  await profile(13, true);
  await profile(132);
  for (const preset of ["medium", "low", "high"]) {
    await click("pause");
    await click("settings");
    await click("graphics");
    if (preset !== "medium") await click("fps");
    assert.equal(
      await page.evaluate(() => localStorage.getItem("ka.graphics")),
      preset,
    );
    await click("back");
    await click("close");
    if (preset !== "high") await profile(26);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
