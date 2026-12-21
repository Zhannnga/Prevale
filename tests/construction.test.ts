import assert from "node:assert/strict";
import test from "node:test";
import { create, type Game } from "../src/state";
import { assemble, brush, plan } from "../src/assembly";
import { buildingRules, parts, crosses, pathSpeed } from "../src/architecture";
import { send, travel } from "../src/exploration";
import { build, valid, improve } from "../src/construction";
import { point, key } from "../src/world";
import { decode, saveVersion } from "../src/persistence";
import { price } from "../src/economy";
import { Simulation } from "../src/simulation";
import { route } from "../src/navigation";
import { automate, hire, storageLimit } from "../src/workers";
import { contract, enlist, placeWork } from "../src/company";
import { drawer } from "../src/ui";
import { palette } from "../src/palette";

const a = { x: 0, z: 2 },
  b = { x: 1, z: 2 },
  idle = { x: 0, z: 0 };
function setup(seed = 52, difficulty = "standard") {
  const s = create(seed, difficulty);
  s.stock = { wood: 2000, stone: 2000, food: 1000 };
  return s;
}
const put = (s: Game, id: string, p = a, level = 0, turn = 0, remove = false) =>
  assemble(s, { id, level, turn, remove }, p);
const reload = (s: Game) =>
  decode(JSON.stringify({ ...s, seen: [...s.seen], version: saveVersion }));
test("frames snap, reserve land, reject unknown terrain and coexist with fieldwork", () => {
  const s = setup();
  assert(put(s, "wall"));
  assert(put(s, "foundation", { x: 200, z: 0 }));
  assert(put(s, "foundation", { x: 0, z: 0 }));
  assert(put(s, "foundation", { x: 3, z: 1 }));
  s.finds[key(b)] = "orchard";
  assert(put(s, "foundation", b));
  const lot = { x: 4, z: -2 };
  assert(valid(s, "shed", lot));
  assert.equal(put(s, "foundation", { x: 3.8, z: -1.6 }), "");
  assert(!valid(s, "shed", lot));
  s.company.oswin = { recruited: true, uses: 0, developed: false };
  s.hero = lot;
  assert(!placeWork(s, "fruit", lot));
  assert.deepEqual(reload(s), s);
});
test("two playable levels, connected floors, cutouts, stairs and safe removal", () => {
  const s = setup();
  assert.equal(put(s, "foundation"), "");
  assert.equal(put(s, "foundation", b), "");
  assert(put(s, "floor", b, 1));
  assert.equal(put(s, "stairs"), "");
  assert(put(s, "roof"));
  assert.equal(put(s, "floor", b, 1), "");
  assert(put(s, "wall", a, 1, 1));
  assert.equal(put(s, "door", a, 1, 1), "");
  assert.equal(put(s, "roof", b, 1), "");
  assert(put(s, "stairs", a, 0, 0, true));
  assert(put(s, "foundation", b, 0, 0, true));
  const sim = new Simulation(s);
  assert(sim.climb());
  assert(!send(s, { x: 8, z: 2 }));
  while (s.stairJourney) sim.tick(0.05, idle);
  sim.select(b);
  for (let i = 0; i < 15; i++) sim.tick(0.05, idle);
  assert.deepEqual(s.hero, b);
  assert(!sim.climb());
  for (let i = 0; i < 15; i++) sim.tick(0.05, { x: 1, z: 0 });
  assert.equal(key(s.hero), key(b));
  const restored = reload(s);
  assert.deepEqual(restored, s);
  const again = new Simulation(restored);
  again.select(a);
  for (let i = 0; i < 20; i++) again.tick(0.05, idle);
  assert(again.climb());
  while (restored.stairJourney) again.tick(0.05, idle);
  assert.equal(restored.storey, 0);
  for (const [id, p, level, turn] of [
    ["roof", b, 1, 0],
    ["floor", b, 1, 0],
    ["door", a, 1, 1],
    ["stairs", a, 0, 0],
  ] as const)
    assert.equal(put(restored, id, p, level, turn, true), "");
  assert(!again.climb());
});
test("paid replacements, reorientation and partial salvage remain atomic on each difficulty", () => {
  for (const difficulty of ["gentle", "standard", "hard"]) {
    const s = setup(12, difficulty),
      base = s.stock.wood;
    const cost = price(s, parts.foundation.cost).wood;
    const before = structuredClone(s);
    assert.equal(typeof plan(s, brush(), a), "object");
    assert.deepEqual(s, before);
    assert.equal(put(s, "foundation"), "");
    assert.equal(put(s, "foundation", a, 0, 2), "");
    assert.equal(s.stock.wood, base - cost);
    assert.equal(put(s, "wall"), "");
    s.stock.wood = 0;
    const snapshot = structuredClone(s);
    assert(put(s, "window"));
    assert.deepEqual(s, snapshot);
    s.stock.wood = 50;
    assert.equal(put(s, "window"), "");
    assert.equal(put(s, "window", a, 0, 0, true), "");
    assert(s.stock.wood <= 50 + price(s, parts.wall.cost).wood);
    const left = s.stock.wood;
    assert.equal(put(s, "foundation", a, 0, 0, true), "");
    assert.equal(s.stock.wood, left + Math.floor(cost * buildingRules.refund));
    assert(put(s, "foundation", a, 0, 0, true));
    assert.deepEqual(s.frames, {});
  }
});
test("walls block both directions and manual movement, doors reopen routes and sealed rooms are rejected", () => {
  const s = setup();
  assert.equal(put(s, "foundation"), "");
  assert.equal(put(s, "wall", a, 0, 1), "");
  assert(crosses(s, a, b) && crosses(s, b, a));
  assert(put(s, "fence", b, 0, 3));
  assert(route(s, a, b, 0)!.length > 1);
  const sim = new Simulation(s);
  for (let i = 0; i < 10; i++) sim.tick(0.05, { x: 1, z: 0 });
  assert.equal(key(s.hero), key(a));
  assert.equal(put(s, "window", a, 0, 3), "");
  assert(put(s, "wall", a, 0, 0));
  assert.equal(put(s, "door", a, 0, 0), "");
  assert(!crosses(s, a, { x: 0, z: 3 }));
  assert.equal(put(s, "door", a, 0, 1), "");
  assert.equal(route(s, a, b, 0)!.length, 1);
});
test("workers replan after fencing and active surveys keep their return routes", () => {
  const s = setup();
  s.sites[0].level = 2;
  s.gear.wood = "broadAxe";
  s.stock.wood = 100;
  assert(hire(s, "forester", 0));
  automate(s, 0.1);
  assert.equal(put(s, "fence", a, 0, 3), "");
  for (let i = 0; i < 750; i++) {
    const p = { ...s.hands[0] };
    automate(s, 0.1);
    assert(!crosses(s, p, s.hands[0]));
  }
  assert(s.deliveries > 0);
  s.scout = 1;
  s.stock.wood = 100;
  assert(send(s, { x: 8, z: 2 }));
  assert(put(s, "fence", a, 0, 1));
  for (let i = 0; i < 200 && s.trip; i++) travel(s, 0.1, () => {});
  assert(!s.trip);
  assert.equal(put(s, "fence", a, 0, 1), "");
});
test("progress gates, storage caps, walking pace and inn benefits", () => {
  const s = setup();
  assert(!palette(s, brush()).includes("Stone wall"));
  assert(!drawer(s, "build").includes("Wayside inn"));
  assert.equal(put(s, "path"), "");
  assert(pathSpeed(s, a) > 0);
  assert.equal(put(s, "foundation"), "");
  assert(put(s, "chest"));
  assert(build(s, "shed", { x: 4, z: -2 }));
  assert(palette(s, brush()).includes("Stone wall"));
  const initial = storageLimit(s);
  for (const k of ["0,2", "1,2", "-1,2", "2,2", "-2,2"]) {
    if (k !== "0,2") assert.equal(put(s, "foundation", point(k)), "");
    assert.equal(put(s, "chest", point(k)), "");
  }
  assert.equal(
    storageLimit(s),
    initial + buildingRules.chests * buildingRules.storage,
  );
  s.plans.push("trail");
  s.sites.push({ id: "hall", level: 1, x: -4, z: -2 });
  assert(drawer(s, "build").includes("Wayside inn"));
  const lot = [...s.seen].map(point).find((q) => valid(s, "inn", q));
  assert(lot && build(s, "inn", lot));
  s.deliveries = 200;
  assert(improve(s, 3));
  s.hero = { x: lot.x, z: lot.z - 1.55 };
  s.company.linn = { recruited: false, developed: false, uses: 0 };
  s.plans.push("commons", "relay");
  assert(contract(s, "linn", true)?.ready);
  assert(enlist(s, "linn", "host"));
  s.scout = 1;
  assert([...s.seen].map(point).some((q) => send(s, { x: q.x, z: q.z - 1 })));
  assert(s.trip?.inn);
  assert.deepEqual(reload(s), s);
});
test("legacy saves and invalid building records", () => {
  const s = setup();
  const { frames, storey, ...legacy } = s;
  assert.deepEqual(
    decode(JSON.stringify({ ...legacy, version: 9, seen: [...s.seen] })),
    s,
  );
  assert.equal(put(s, "foundation"), "");
  s.frames["0,2"]["0base"].paid.wood = 500;
  assert.throws(() => reload(s));
  s.frames["0,2"]["0base"].paid.wood = 4;
  s.storey = 1;
  assert.throws(() => reload(s));
});
test("field interactions respect walls and floor level", () => {
  const s = setup();
  s.company.oswin = { recruited: true, uses: 0, developed: false };
  assert.equal(put(s, "foundation"), "");
  assert.equal(put(s, "wall", a, 0, 1), "");
  assert(!placeWork(s, "fruit", b));
  assert.equal(put(s, "door", a, 0, 1), "");
  assert.equal(put(s, "stairs"), "");
  const sim = new Simulation(s);
  assert(sim.climb());
  assert(!placeWork(s, "fruit", b));
  while (s.stairJourney) sim.tick(0.05, idle);
  assert(sim.climb());
  while (s.stairJourney) sim.tick(0.05, idle);
  assert(placeWork(s, "fruit", b));
  assert.deepEqual(reload(s), s);
});
test("paths speed movement and the inn shortens delivery breaks only within range", () => {
  const s = setup();
  const sim = new Simulation(s);
  sim.tick(0.05, { x: 1, z: 0 });
  const step = s.hero.x;
  s.hero.x = 0;
  assert.equal(put(s, "path"), "");
  sim.tick(0.05, { x: 1, z: 0 });
  assert(Math.abs(s.hero.x - step * (1 + buildingRules.pathPace)) < 1e-8);
  s.sites[0].level = 2;
  s.gear.wood = "broadAxe";
  s.stock.wood = 100;
  assert(hire(s, "forester", 0));
  function restAt(x: number) {
    const world = structuredClone(s);
    world.sites.push({ id: "inn", level: 1, x, z: 0 });
    const h = world.hands[0];
    delete h.target;
    h.load = 1;
    automate(world, 0.1);
    assert.equal(world.deliveries, 1);
    return h.rest;
  }
  const normal = restAt(buildingRules.innRadius[0] + 1);
  assert(normal > 0);
  assert.equal(
    restAt(buildingRules.innRadius[0]),
    normal * buildingRules.innRest,
  );
});
test("permanent placement cannot strand a worker beyond a narrow approach", () => {
  const s = setup();
  s.sites[0].level = 2;
  s.gear.wood = "broadAxe";
  s.stock.wood = 100;
  assert(hire(s, "forester", 0));
  s.stock.wood = 500;
  const lot = { x: 4, z: -2 };
  const hand = s.hands[0];
  hand.x = 6;
  hand.z = -2;
  s.seen = new Set(
    [...s.seen].filter((k) => point(k).x < 3 || Math.abs(point(k).z + 2) <= 1),
  );
  for (let x = 3; x <= 6; x++)
    for (let z = -3; z <= -1; z++) s.seen.add(key({ x, z }));
  assert(!valid(s, "shed", lot), "A worker cannot spawn in fog");
  s.seen.add("4,0");
  assert(valid(s, "shed", lot));
  s.seen.add("4,-4");
  s.seen.add("3,0"); // The southern entrance remains accessible from home.
  // A larger footprint closes both side passages.
  s.effort = 5000;
  s.sites.push({ id: "shed", x: -4, z: -2, level: 1 });
  assert(!valid(s, "hall", lot));
  hand.x = 0;
  hand.z = 2;
  s.seen.delete("3,0");
  assert(!valid(s, "hall", lot), "The entrance needs a surveyed approach");
  s.seen.add("3,0");
  assert(valid(s, "hall", lot));
});

test("a permanent building cannot close the last corridor to a camp", () => {
  const s = setup(),
    lot = { x: 4, z: -2 };
  s.sites[0].level = 2;
  s.sites.push({ id: "shed", x: -4, z: -2, level: 1 });
  s.effort = 1000;
  s.seen = new Set([
    "2,-2",
    "6,-2",
    "0,2",
    "1,2",
    "2,2",
    "3,2",
    "4,2",
    "4,1",
    "4,0",
    "4,-1",
    "4,-2",
    "4,-3",
    "4,-4",
    "3,-1",
    "3,-2",
    "3,-3",
    "5,-1",
    "5,-2",
    "5,-3",
  ]);
  for (let z = -5; z >= -12; z--) s.seen.add("4," + z);
  s.finds["4,-12"] = "fen";
  assert(valid(s, "hall", lot));
  s.bonds.fen = {
    site: "4,-12",
    welcomed: true,
    helped: true,
    hosted: false,
    trades: 1,
    rushed: false,
    order: 0,
    delivered: 0,
    rescued: false,
    linked: false,
    signed: true,
  };
  assert(!valid(s, "hall", lot));
  assert(!build(s, "hall", lot));
});
