import assert from "node:assert/strict";
import test from "node:test";
import { create, type Game } from "../src/state";
import { buildings, industryRules, recipes } from "../src/content";
import { build, improve, valid } from "../src/construction";
import { assign, produce, productionStatus } from "../src/industry";
import { hire, train, outfit, storageLimit } from "../src/workers";
import { Simulation } from "../src/simulation";
import { send, travel } from "../src/exploration";
import { decode, saveVersion } from "../src/persistence";
import { resource, take } from "../src/ecology";
import { deal } from "../src/diplomacy";
import { complete, trade } from "../src/settlement";
import { drawer } from "../src/ui";
import { point, key } from "../src/world";
import { price } from "../src/economy";
const reload = (s: Game) =>
  decode(JSON.stringify({ ...s, version: saveVersion, seen: [...s.seen] }));
function prepared(seed = 52, difficulty = "standard") {
  const s = create(seed, difficulty);
  s.stock = { wood: 3000, stone: 2500, food: 2000 };
  s.plans.push("charter");
  s.scout = 2;
  s.expeditions = 20;
  s.sites.push({ id: "hall", level: 2, x: -4, z: -2 });
  return s;
}
function plant(s: Game, id: string) {
  const p = [...s.seen].map(point).find((p) => valid(s, id, p));
  assert(p);
  assert(build(s, id, p));
  return s.sites.length - 1;
}
function visit(s: Game, base: number) {
  const site = s.sites[base];
  s.hero = { x: site.x, z: site.z + 1.55 };
}
function tick(s: Game, seconds: number) {
  const sim = new Simulation(s);
  for (let i = 0; i < seconds * 10; i++) sim.tick(0.1, { x: 0, z: 0 });
}
test("both chains work from local supplies in any order, with bulk payment and cross-upgrades", () => {
  for (const [seed, difficulty] of [
    [12, "gentle"],
    [52, "standard"],
    [99, "hard"],
  ] as const) {
    const s = prepared(seed, difficulty),
      forge = plant(s, "forge"),
      kiln = plant(s, "kiln");
    assert(!produce(s, forge, "sortOre"));
    visit(s, forge);
    assert(!produce(s, forge, "smelt"));
    assert(!produce(s, forge, "sortOre", 1000));
    for (let i = 0; i < 3; i++) assert(produce(s, forge, "sortOre", 5));
    for (let i = 0; i < 2; i++) assert(produce(s, forge, "smelt", 5));
    assert.equal(s.stock.iron, 30);
    assert(improve(s, kiln));
    visit(s, kiln);
    for (let i = 0; i < 3; i++) assert(produce(s, kiln, "washClay", 5));
    for (let i = 0; i < 2; i++) assert(produce(s, kiln, "stackKiln", 5));
    assert(improve(s, forge));
    assert(complete(s, "supplyGuild"));
    assert.equal(
      s.stock.brick,
      40 - price(s, buildings.forge.upgrade.price).brick,
    );
    assert.deepEqual(reload(s), s);
  }
});
test("workers pause for shortages and storage, specialize after outfit, and resume a paid batch once", () => {
  let s = prepared();
  const forge = plant(s, "forge"),
    kiln = plant(s, "kiln");
  visit(s, kiln);
  assert(produce(s, kiln, "washClay", 5));
  assert(produce(s, kiln, "fireBrick", 5));
  assert(improve(s, forge));
  visit(s, forge);
  assert(produce(s, forge, "sortOre", 5));
  assert(produce(s, forge, "smelt"));
  assert(hire(s, "smelter", forge));
  assert(!assign(s, 0, "bankedFire"));
  s.stock.wood = industryRules.reserve.wood + 1;
  tick(s, 30);
  assert.equal(
    productionStatus(s, "smelt", true),
    "Keeping supplies in reserve",
  );
  assert.equal(s.stock.iron, 3);
  s.stock.wood = 250;
  s.stock.iron = storageLimit(s) - 1;
  tick(s, 30);
  assert.equal(s.batches.smelt, 1);
  s.stock.iron = 20;
  tick(s, 10);
  assert(s.hands[0].work > 0);
  s = reload(s);
  tick(s, 9);
  assert.equal(s.batches.smelt, 2);
  assert(train(s, 0));
  assert(outfit(s, 0));
  assert(assign(s, 0, "bankedFire"));
  const timber = s.stock.wood;
  tick(s, 19);
  assert.equal(s.batches.bankedFire, 1);
  assert.equal(timber - s.stock.wood, 2);
  assert(assign(s, 0, ""));
  const batches = { ...s.batches };
  tick(s, 40);
  assert.deepEqual(s.batches, batches);
});
test("surveyed materials vary by region and never appear in fog or overwrite old deposits", () => {
  const materials = new Set<string>();
  for (const seed of [1, 3, 8, 12, 31, 52, 73, 99]) {
    const s = prepared(seed);
    const initial = { ...s.plants };
    for (let i = 0; i < 18; i++) {
      const frontier = [...s.seen].map(point).sort((a, b) => a.z - b.z);
      assert(frontier.some(({ x, z }) => send(s, { x, z: z - 1 })));
      for (let t = 0; t < 160 && s.trip; t++) travel(s, 1, () => {});
      assert(!s.trip);
    }
    for (const [k, id] of Object.entries(initial))
      assert.equal(s.plants[k], id);
    for (const [k, id] of Object.entries(s.plants)) {
      if (id !== "ore" && id !== "clay") continue;
      assert(s.seen.has(k));
      assert(!s.finds[k]);
      materials.add(id);
      assert(take(s, point(k), 2) > 0);
    }
    assert(!resource(s, point("712,981")));
    assert.deepEqual(reload(s), s);
  }
  assert.deepEqual(materials, new Set(["ore", "clay"]));
});
test("import and export share a regional order, while local supply stays available", () => {
  const s = prepared(),
    forge = plant(s, "forge");
  const k = "0,-15";
  s.seen.add(k);
  s.finds[k] = "crags";
  s.bonds.crags = {
    site: k,
    welcomed: true,
    trades: 0,
    order: 0,
    delivered: 0,
    rushed: false,
    helped: true,
    hosted: true,
    signed: false,
    rescued: false,
    linked: false,
  };
  s.hero = point(k);
  assert(deal(s, "crags", "materials"));
  assert.equal(s.stock.ore, industryRules.tradeLot);
  assert(!deal(s, "crags", "trade"));
  assert(!deal(s, "crags", "materials"));
  assert(!trade(s, "wood", "iron"));
  visit(s, forge);
  assert(produce(s, forge, "smelt"));
  assert(complete(s, "supplyGuild"));
  s.stock.brick = 8;
  s.expeditions += 3;
  s.hero = point(k);
  assert(deal(s, "crags", "export"));
  assert.equal(s.stock.brick, 0);
  assert(!deal(s, "crags", "materials"));
});
test("v11 opens with no production history and the starting journal conceals new materials", () => {
  const s = create(12),
    { batches, ...old } = s;
  assert.deepEqual(
    decode(JSON.stringify({ ...old, version: 11, seen: [...s.seen] })),
    s,
  );
  const book = drawer(s, "book");
  for (const r of Object.values(recipes)) assert(!book.includes(r.name));
  assert(!drawer(s, "build").includes(buildings.kiln.name));
});
test("new harvesting specialists require a reachable source and deliver from the shared ledger", () => {
  for (const [station, job, input] of [
    ["forge", "prospector", "ore"],
    ["kiln", "clayDigger", "clay"],
  ] as const) {
    const s = prepared();
    const base = plant(s, station),
      site = s.sites[base];
    assert(!hire(s, job, 999));
    assert(!hire(s, job, base));
    const target = [...s.seen]
      .map(point)
      .find(
        (p) =>
          Math.hypot(p.x - site.x, p.z - site.z) > 2.4 &&
          Math.hypot(p.x - site.x, p.z - site.z) < 4 &&
          !resource(s, p),
      );
    assert(target);
    s.plants[key(target)] = input;
    assert(hire(s, job, base));
    s.stock[input] = 0;
    const delivered = s.deliveries;
    tick(s, 60);
    assert(s.stock[input] >= 6);
    assert(s.deliveries > delivered);
    assert(s.nodes[key(target)]);
    assert.deepEqual(reload(s), s);
  }
});

test("one prepared lot feeds one batch across difficulties", () => {
  for (const difficulty of ["gentle", "standard", "hard"]) {
    const s = prepared(52, difficulty);
    for (const [station, prep, finish, raw] of [
      ["forge", "sortOre", "smelt", "ore"],
      ["kiln", "washClay", "fireBrick", "clay"],
    ]) {
      const base = plant(s, station);
      visit(s, base);
      assert(produce(s, base, prep));
      assert(produce(s, base, finish));
      assert.equal(s.stock[raw], 0);
      assert(!produce(s, base, finish));
    }
  }
});

test("local shifts need training and a deliberate assignment, preserve reserves and stop at target", () => {
  for (const [station, prep, finish, worker, local, output] of [
    ["forge", "sortOre", "smelt", "smelter", "localIron", "iron"],
    ["kiln", "washClay", "fireBrick", "potter", "localBrick", "brick"],
  ]) {
    let s = prepared(52, "hard");
    const base = plant(s, station);
    visit(s, base);
    assert(produce(s, base, prep) && produce(s, base, finish));
    assert(hire(s, worker, base));
    assert(!assign(s, 0, local));
    assert(train(s, 0));
    assert(!produce(s, base, local));
    assert(!assign(s, 0, "assayedIron"));
    assert(assign(s, 0, local));
    const start = s.stock[output];
    s.stock.stone =
      industryRules.reserve.stone + price(s, recipes[local].cost).stone - 1;
    tick(s, 60);
    assert.equal(s.stock[output], start);
    s.stock.stone++;
    tick(s, 10);
    s = reload(s);
    tick(s, 45);
    assert.equal(s.stock[output], start * 2);
    assert.equal(s.stock.stone, industryRules.reserve.stone);
    s.stock.stone = 2000;
    tick(s, 850);
    assert.equal(s.stock[output], industryRules.localLimit);
    assert.equal(s.batches[local], industryRules.localLimit / start - 1);
    assert.deepEqual(reload(s), s);
    if (station === "forge") {
      s.company.edric = { recruited: true, developed: false, uses: 0 };
      assert(assign(s, 0, "assayedIron"));
      assert(recipes.assayedIron.cost.stone < recipes[local].cost.stone);
    }
  }
});

test("upgrades belong to their workplace and existing cross-workplace assignments survive", () => {
  const s = prepared();
  const forge = plant(s, "forge");
  const other = plant(s, "forge");
  s.stock.brick = 30;
  assert(improve(s, other));
  visit(s, forge);
  assert(produce(s, forge, "sortOre", 5) && produce(s, forge, "smelt"));
  assert(hire(s, "smelter", forge) && train(s, 0));
  s.stock.iron = 25;
  assert(outfit(s, 0));
  assert(!produce(s, forge, "bankedFire"));
  assert(!assign(s, 0, "bankedFire"));
  s.hands[0].recipe = "bankedFire";
  const old = reload(s);
  tick(old, 19);
  assert.equal(old.batches.bankedFire, 1);
  assert(assign(old, 0, "smelt") && !assign(old, 0, "bankedFire"));
});
