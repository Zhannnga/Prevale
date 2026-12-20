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
  await page.addInitScript(() => localStorage.setItem("ka.fps", "30"));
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
  await page.waitForFunction(() => !!window.cameraView);
  const result = await page.evaluate(async () => {
    const v = window.cameraView;
    const { create } = await import("/src/state.ts");
    const { household } = await import("/src/content.ts");
    const sim = v.sim,
      s = create(123);
    sim.s = s;
    v.reset(sim);
    // Isolate CPU scene preparation from hardware / software GPU differences.
    const render = v.renderer.render;
    v.renderer.render = () => {};
    const worker = {
      id: household.profession,
      level: 1,
      x: 0,
      z: 2,
      work: 0,
      base: 0,
      load: 0,
      rest: 0,
    };
    s.hands.push(worker);
    const dirty = [],
      steady = [];
    let time = performance.now() / 1000,
      turn = 0,
      arm = 0,
      workerTurn = 0,
      workerHits = 0,
      hidden = 0;
    v.draw(time);
    const hero = v.figures[0];
    for (let n = 0; n < 480; n++) {
      const lastLoad = worker.load,
        workerYaw = v.figures[1].rotation.y;
      const yaw = hero.rotation.y,
        a = hero.children[2].rotation.x;
      if (n === 60) sim.select({ x: -2, z: 3 });
      sim.tick(1 / 60, { x: n < 30 ? 1 : n < 60 ? -1 : 0, z: 0 });
      if (n % 6 === 0) sim.changed.add("-2,3");
      const list = sim.changed.size ? dirty : steady;
      const start = performance.now();
      v.draw((time += 1 / 60));
      list.push(performance.now() - start);
      if (worker.load > lastLoad) {
        workerHits++;
        if (!v.figures[1].getObjectByName("tool").visible) hidden++;
      }
      workerTurn = Math.max(
        workerTurn,
        Math.abs(v.figures[1].rotation.y - workerYaw),
      );
      if (
        Math.hypot(hero.position.x - s.hero.x, hero.position.z - s.hero.z) >
        1e-8
      )
        throw Error("Delayed player movement");
      const d = hero.rotation.y - yaw;
      turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))));
      arm = Math.max(arm, Math.abs(hero.children[2].rotation.x - a));
      if (
        sim.target &&
        !sim.moving &&
        s.effort &&
        !hero.getObjectByName("tool").visible
      )
        hidden++;
    }
    const discovery = [];
    for (let x = -20; x <= 20; x++)
      for (let z = -20; z <= 20; z++) s.seen.add(x + "," + z);
    v.zoom = 40;
    v.draw((time += 1 / 60));
    const unchanged = v.chunks.get("0,0"),
      changed = v.chunks.get("2,0");
    for (let n = 0; n < 20; n++) {
      s.seen.add("21," + n);
      const start = performance.now();
      v.draw((time += 1 / 60));
      discovery.push(performance.now() - start);
    }
    v.renderer.render = render;
    const stats = (xs) =>
      [0.5, 0.95, 1].map(
        (q) =>
          +xs.sort((a, b) => a - b)[Math.ceil(xs.length * q) - 1].toFixed(2),
      );
    return {
      discovery: stats(discovery),
      dirty: stats(dirty),
      steady: stats(steady),
      turn,
      arm,
      hidden,
      workerTurn,
      workerHits,
      hits: s.effort,
      reused:
        !!unchanged &&
        unchanged === v.chunks.get("0,0") &&
        changed !== v.chunks.get("2,0"),
    };
  });
  console.log(result);
  assert.ok(result.hits > 1 && result.workerHits > 0);
  assert.ok(
    result.turn > 0 &&
      result.turn < 0.3 &&
      result.workerTurn > 0 &&
      result.workerTurn < 0.3,
  );
  assert.ok(result.arm > 0 && result.arm < 0.33);
  assert.equal(result.hidden, 0);
  assert.ok(result.reused);
  await page.waitForTimeout(500);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
