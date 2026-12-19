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
    console.error(e);
    errors.push(e);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.goto("http://127.0.0.1:5173");
  const click = (id) =>
    p.locator('[data-id="' + id + '"]').click({ timeout: 5000 });
  await p.waitForTimeout(1300);
  await p.screenshot({ path: "/private/tmp/ka-menu.png" });
  await click("worlds");
  await click("new:1");
  await click("create:standard");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "/private/tmp/ka-game.png" });
  const readWorld = () =>
    p.evaluate(() => JSON.parse(localStorage["kingdom.world.1"]));
  const initial = await readWorld();
  assert.equal(await p.locator('[data-id="company"]').count(), 0);
  await click("book");
  assert((await p.locator(".development").innerText()).includes("Homestead"));
  await p.screenshot({ path: "/private/tmp/ka-journal.png" });
  await click("review");
  assert.equal(await p.locator('[data-id="book"]').innerText(), "Journal");
  await p.locator('[data-key="options"] summary').click();
  await click("go:gear:craft:wood:broadAxe");
  assert(await p.locator('[data-id="craft:wood:broadAxe"]').isVisible());
  await click("close");
  await p.keyboard.down("ArrowRight");
  await p.waitForTimeout(1000);
  await p.keyboard.up("ArrowRight");
  await click("pause");
  await click("save");
  assert.deepEqual((await readWorld()).seen, initial.seen);
  await click("close");
  await click("focus");
  await p.waitForTimeout(200);
  await p.mouse.click(602, 391);
  await p.waitForFunction(
    () =>
      document.querySelector(".bar").innerText.includes("1/10") ||
      JSON.parse(localStorage["kingdom.world.1"]).effort > 0,
    null,
    { timeout: 10000 },
  );
  await p.keyboard.down("d");
  await p.waitForTimeout(450);
  await p.keyboard.up("d");
  await click("pause");
  await click("save");
  await click("exit");
  await p.reload();
  await click("worlds");
  await click("load:1");
  const data = await p.evaluate(() =>
    JSON.parse(localStorage["kingdom.world.1"]),
  );
  assert(data.reviewed.length > 0);
  assert(data.effort >= 1 && data.hero.x > 0);
  console.log(data.hero, data.effort);
  await click("pause");
  await click("exit");
  await click("new:2");
  await click("create:hard");
  await click("pause");
  await click("exit");
  await click("delete:2");
  await click("erase:2");
  assert(
    await p.evaluate(
      () =>
        !!localStorage["kingdom.world.1"] && !localStorage["kingdom.world.2"],
    ),
  );
  await p.evaluate(() => {
    const g = JSON.parse(localStorage["kingdom.world.1"]);
    g.hero = { x: 0, z: 2 };
    g.stock = { wood: 500, stone: 500, food: 500 };
    localStorage["kingdom.world.1"] = JSON.stringify(g);
  });
  await p.reload();
  await click("worlds");
  await click("load:1");
  await click("build");
  await click("place:shed");
  await p.mouse.move(873, 290);
  await p.waitForTimeout(250);
  await p.mouse.click(873, 290);
  await p.waitForFunction(
    () => JSON.parse(localStorage["kingdom.world.1"]).sites.length === 2,
    null,
    { timeout: 3000 },
  );
  await click("upgrade");
  await click("buy:stride");
  await click("buy:stride2");
  await click("gear");
  assert((await p.locator(".gear-row").count()) === 4);
  await p.screenshot({ path: "/private/tmp/ka-workshop.png" });
  await click("craft:wood:broadAxe");
  assert.equal(await p.locator('[data-id="craft:wood:ironAxe"]').count(), 0);
  await click("craft:wood:socketAxe");
  assert.equal((await readWorld()).gear.wood, "socketAxe");
  await click("craft:wood:ironAxe");
  await click("craft:pack:basket");
  await click("craft:food:sickle");
  await click("craft:stone:bronzePick");
  await click("close");
  await p.keyboard.press("e");
  await p.waitForFunction(
    () => document.querySelector("aside").innerText.includes("food"),
    null,
    { timeout: 6000 },
  );
  await p.waitForFunction(
    () => document.querySelector(".hint").textContent.includes("Extra strike"),
    null,
    { timeout: 13000 },
  );
  await p.keyboard.press("e");
  await p.waitForFunction(
    () => document.querySelector(".harvest-gain").textContent.includes("✦"),
    null,
    { timeout: 4000 },
  );
  await p.screenshot({ path: "/private/tmp/ka-gather.png" });
  await click("pause");
  await click("settings");
  await click("fps");
  await click("graphics");
  await click("back");
  await click("close");
  const metrics = await p.evaluate(async () => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    let frames = 0;
    const draw = gl.drawElementsInstanced.bind(gl);
    let prev = 0;
    gl.drawElementsInstanced = (...args) => {
      const now = performance.now();
      if (now - prev > 8) frames++;
      prev = now;
      draw(...args);
    };
    const start = performance.now();
    await new Promise((resolve) => setTimeout(resolve, 1800));
    return {
      frames,
      ms: performance.now() - start,
      save: JSON.parse(localStorage["kingdom.world.1"]).gear,
    };
  });
  console.log(metrics);
  assert(
    metrics.frames > 0 &&
      metrics.save.wood === "ironAxe" &&
      metrics.save.pack === "basket",
  );
  await click("pause");
  await click("exit");
  await p.evaluate(() => {
    const g = JSON.parse(localStorage["kingdom.world.1"]);
    g.hero = { x: 0, z: 2 };
    g.effort = 2000;
    g.worked = ["3,1", "-3,1", "1,3", "-2,-3", "2,-3"];
    g.sites[0].level = 2;
    g.stock = { wood: 500, stone: 500, food: 500 };
    localStorage["kingdom.world.1"] = JSON.stringify(g);
  });
  await click("load:1");
  await click("crew");
  await click("book");
  await click("complete:commons");
  assert((await readWorld()).plans.includes("commons"));
  await p.locator('[data-key="earned"] summary').click();
  assert(
    (await p.locator('[data-key="earned"]').innerText()).includes(
      "Common ground",
    ),
  );
  assert.equal(await p.locator('[data-id="complete:commons"]').count(), 0);
  await click("crew");
  await click("scout");
  await click("order");
  await p.mouse.click(972, 499);
  assert((await readWorld()).trip);
  await p.waitForFunction(
    () => document.querySelector("aside").innerText.includes("returned"),
    null,
    { timeout: 15000 },
  );
  await click("pause");
  await click("save");
  const final = await readWorld();
  assert(
    !final.trip &&
      final.seen.length > initial.seen.length &&
      final.seen.length <= initial.seen.length + 3,
  );
  await click("exit");
  await p.evaluate(() => {
    const world = JSON.parse(localStorage["kingdom.world.1"]);
    world.finds["-4,2"] = "tower";
    world.sites.push({ id: "hall", level: 1, x: -4, z: -2 });
    world.stock = { wood: 2000, food: 2000, stone: 2000 };
    localStorage["kingdom.world.1"] = JSON.stringify(world);
  });
  await click("load:1");
  await click("crew");
  await click("hire:forester:2");
  await click("train:0");
  await click("outfit:0");
  assert((await readWorld()).hands[0].kit);
  await click("book");
  await p.locator('details[data-key="sites"] summary').click();
  await click("visit:-4,2");
  await click("resolve:-4,2:post");
  const restored = await readWorld();
  assert(restored.posts.includes("-4,2") && !restored.finds["-4,2"]);
  assert(restored.plans.includes("commons"));
  await click("pause");
  await click("exit");
  await p.evaluate(() => {
    const world = JSON.parse(localStorage["kingdom.world.1"]);
    world.hero = { x: 0, z: 2 };
    world.finds["1,2"] = "canvas";
    world.history.push("canvas");
    world.resolved = 4;
    world.finds["-1,2"] = "raft";
    world.history.push("raft");
    world.worked = world.seen.slice(0, 10);
    localStorage["kingdom.world.1"] = JSON.stringify(world);
  });
  await click("load:1");
  await click("book");
  assert(!(await p.locator(".drawer").innerText()).includes("Linn"));
  await click("resolve:1,2:visit");
  assert.equal(await p.locator(".introduction img").count(), 1);
  await click("profile:linn");
  await click("join:linn");
  await click("book");
  await click("resolve:-1,2:visit");
  await click("profile:oswin");
  await click("host:oswin");
  assert((await readWorld()).company.oswin.recruited);
  assert.equal(await p.locator('[data-id="join:oswin"]').count(), 0);
  await click("roster");
  await click("profile:linn");
  await click("technique:ridge");
  await p.keyboard.press("Escape");
  await click("pause");
  await click("exit");
  await click("load:1");
  await click("company");
  await click("profile:linn");
  assert((await readWorld()).company.linn.recruited);
  assert(await p.locator('[data-id="technique:ridge"]').isVisible());
  assert.equal(await p.locator('[data-id="technique:search"]').count(), 0);
  await click("pause");
  await click("exit");
  await p.evaluate(() => {
    const world = JSON.parse(localStorage["kingdom.world.1"]);
    world.company.oswin = {
      recruited: true,
      developed: true,
      uses: 2,
      service: 32,
    };
    localStorage["kingdom.world.1"] = JSON.stringify(world);
  });
  await click("load:1");
  await click("book");
  await p.locator('details[data-key="options"] summary').click();
  await click("go:company:appoint:oswin");
  await click("appoint:oswin");
  assert.equal((await readWorld()).adviser, "oswin");
  await click("pause");
  await click("exit");
  await p.evaluate((world) => {
    world.stock = { wood: 210, stone: 130, food: 130 };
    localStorage["kingdom.world.2"] = JSON.stringify(world);
  }, initial);
  await p.reload();
  await click("worlds");
  await click("load:2");
  await click("upgrade");
  await click("gear");
  await click("craft:wood:broadAxe");
  await click("settlement");
  await click("improve:0");
  await click("crew");
  assert.equal(await p.locator('[data-id="scout"]').count(), 0);
  await click("hire:forester:0");
  assert.equal(
    (await p.evaluate(() => JSON.parse(localStorage["kingdom.world.2"]))).hands
      .length,
    1,
  );
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
