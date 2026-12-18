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
  await page.goto("http://127.0.0.1:5173");
  await page.locator('[data-id="worlds"]').click();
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
  const state = () =>
    page.evaluate(() => {
      const v = window.cameraView;
      return {
        zoom: v.zoom,
        center: v.center,
        hero: v.sim.s.hero,
        seen: [...v.sim.s.seen],
        chunks: v.chunks.size,
        calls: v.renderer.info.render.calls,
      };
    });
  const initial = await state();
  const settle = () => page.waitForTimeout(450);
  const wheel = (dx, dy, ctrlKey = false) =>
    page.evaluate(
      ({ dx, dy, ctrlKey }) => {
        const canvas = document.querySelector("canvas");
        return !canvas.dispatchEvent(
          new WheelEvent("wheel", {
            cancelable: true,
            bubbles: true,
            deltaX: dx,
            deltaY: dy,
            ctrlKey,
          }),
        );
      },
      { dx, dy, ctrlKey },
    );
  assert(await wheel(75, 35));
  await settle();
  const free = await state();
  assert(free.center.x > 1 && free.zoom === initial.zoom);
  await page.keyboard.down("d");
  await page.waitForTimeout(300);
  await page.keyboard.up("d");
  await settle();
  assert(Math.abs((await state()).center.x - free.center.x) < 0.01);
  await page.keyboard.press("f");
  await settle();
  const follow = await state();
  assert(Math.abs(follow.hero.x - follow.center.x) < 0.01);
  assert(await wheel(0, -42, true));
  await settle();
  const pinched = await state();
  assert(pinched.zoom < initial.zoom);
  await page.evaluate(() => {
    for (const [type, scale] of [
      ["gesturestart", 1],
      ["gesturechange", 0.8],
      ["gestureend", 0.8],
    ]) {
      const event = Object.assign(new Event(type, { cancelable: true }), {
        scale,
      });
      if (document.querySelector("canvas").dispatchEvent(event))
        throw Error("Gesture was not captured");
    }
  });
  await settle();
  assert((await state()).zoom > pinched.zoom);
  await page.keyboard.down("+");
  await page.waitForTimeout(1300);
  await page.keyboard.up("+");
  await settle();
  const near = await state();
  assert(near.zoom < 3);
  await page.screenshot({ path: "/private/tmp/ka-close.png" });
  await page.keyboard.down("-");
  await page.waitForTimeout(2350);
  await page.keyboard.up("-");
  await settle();
  const far = await state();
  assert(far.zoom >= 71.9);
  assert.deepEqual(far.seen, initial.seen);
  assert(
    far.chunks <=
      new Set(
        initial.seen.map((id) =>
          id
            .split(",")
            .map((n) => Math.floor(Number(n) / 8))
            .join(","),
        ),
      ).size,
  );
  const frames = await page.evaluate(async () => {
    const v = window.cameraView;
    let frames = 0;
    const draw = v.draw.bind(v);
    v.draw = (t) => {
      frames++;
      draw(t);
    };
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return frames;
  });
  console.log({
    near: near.zoom,
    far: far.zoom,
    chunks: far.chunks,
    calls: far.calls,
    frames,
  });
  await page.screenshot({ path: "/private/tmp/ka-far.png" });
  await page.mouse.move(480, 320);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(730, 320);
  await page.mouse.up({ button: "right" });
  await settle();
  assert((await state()).center.x < far.center.x - 5);
  assert.deepEqual((await state()).seen, initial.seen);
  await page.keyboard.press("f");
  const count = await page.evaluate(() => {
    const seen = window.cameraView.sim.s.seen;
    for (let x = -48; x <= 48; x++)
      for (let z = -48; z <= 48; z++)
        if (x * x + z * z <= 48 * 48) seen.add(x + "," + z);
    return seen.size;
  });
  await settle();
  await wheel(0, 300, true);
  await page.waitForFunction(
    () => Math.abs(window.cameraView.zoom - window.cameraView.maxZoom) < 0.1,
  );
  const large = await page.evaluate(async () => {
    const v = window.cameraView;
    let frames = 0;
    const draw = v.draw.bind(v);
    v.draw = (t) => {
      frames++;
      draw(t);
    };
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const Vector3 = v.camera.position.constructor;
    const inside = [...v.sim.s.seen].every((id) => {
      const [x, z] = id.split(",").map(Number);
      const p = new Vector3(x, 0, z).project(v.camera);
      return Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1;
    });
    return {
      frames,
      inside,
      tiles: v.sim.s.seen.size,
      calls: v.renderer.info.render.calls,
    };
  });
  console.log(large);
  assert(large.inside && large.tiles === count);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
