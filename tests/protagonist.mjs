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
      if (window.heroShot) this.zoom = window.heroShot.zoom;
      draw.call(this, t);
      if (!this.sim) return;
      window.view = this;
      if (window.heroShot) {
        const hero = this.figures[0],
          shot = window.heroShot;
        hero.rotation.y = shot.yaw;
        if (shot.straight) {
          // Keep the same environment, material and sun; only move the test camera.
          const cam = this.camera;
          cam.position.set(
            hero.position.x + 0.2,
            hero.position.y + 1.03,
            hero.position.z + 4,
          );
          cam.lookAt(hero.position.x, hero.position.y + 0.59, hero.position.z);
          cam.updateMatrixWorld();
        }
        this.marker.visible = !shot.straight;
        this.renderer.render(this.scene, this.camera);
      }
    };
  });
  await click("worlds");
  await click("new:1");
  // Fixed seed keeps the same clearing and unobstructed front/rear camera.
  await page.evaluate(() => {
    const original = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (array) => {
      if (array instanceof Uint32Array && array.length === 1) {
        array[0] = 12;
        return array;
      }
      return original(array);
    };
  });
  await click("create:standard");
  await page.waitForFunction(() => window.view?.figures.length);
  const out = process.env.SHOTS;
  const shot = async (name, yaw, zoom = 2.6, straight = false) => {
    await page.evaluate(
      ({ yaw, zoom, straight }) => (window.heroShot = { yaw, zoom, straight }),
      { yaw, zoom, straight },
    );
    await page.waitForTimeout(250);
    if (out)
      await page.screenshot({
        path:
          name === "rear-check"
            ? "/private/tmp/prevale-advanced-pack-check.png"
            : out + "/" + name + ".png",
      });
  };
  await shot("gameplay-default", 0.4, 13);
  await shot("gameplay", 0.4);
  await shot("front", 0, 1.95, true);
  await shot("rear", Math.PI, 1.95, true);
  const packs = await page.evaluate(async () => {
    const { lines } = await import("/src/content.ts");
    const { heroPackModel, dispose } = await import("/src/art.ts");
    const { Box3 } = await import(
      performance
        .getEntriesByType("resource")
        .find((e) => new URL(e.name).pathname.endsWith("/three.js")).name
    );
    const hero = window.view.figures[0],
      cargo = hero.getObjectByName("cargo"),
      tool = hero.getObjectByName("tool");
    if (hero.children[2] !== tool.parent || hero.children[3] !== cargo)
      throw Error("Animation pivots changed");
    return lines.pack.map((id, rank) => {
      const pack = heroPackModel(rank);
      const box = new Box3().setFromObject(pack);
      const signature = JSON.stringify(
        pack.children.map((m) => [
          m.instanceMatrix.array,
          m.instanceColor.array,
        ]),
      );
      dispose(pack);
      return {
        id,
        top: box.max.y,
        front: box.max.z,
        width: box.max.x - box.min.x,
        signature,
      };
    });
  });
  assert.equal(new Set(packs.map((p) => p.signature)).size, packs.length);
  for (const [rank, pack] of packs.entries()) {
    assert.ok(pack.top < 0.74 && pack.front < 0 && pack.width < 0.46);
    await page.evaluate((id) => (window.view.sim.s.gear.pack = id), pack.id);
    await page.waitForFunction(
      (rank) =>
        window.view.figures[0].getObjectByName("cargo").userData.rank === rank,
      rank,
    );
  }
  // Check the most extensive pack from the back without exposing later gear in screenshots.
  await shot("rear-check", Math.PI, 1.95, true);
  await page.evaluate(() => {
    window.view.sim.s.gear = {};
    delete window.heroShot;
  });
  await page.waitForFunction(
    () => window.view.figures[0].getObjectByName("cargo").userData.rank === 0,
  );
  await page.keyboard.press("e");
  await page.waitForFunction(
    () => window.view.figures[0].getObjectByName("tool").visible,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Protagonist pivots, all pack appearances, equipment attachment and live gathering passed.",
  );
} finally {
  await browser.close();
}
