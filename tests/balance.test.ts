import test from "node:test";
import assert from "node:assert/strict";
import { create, Game } from "../src/state";
import { Simulation } from "../src/simulation";
import { build, improve } from "../src/construction";
import {
  balance,
  buildings,
  workers,
  upgrades,
  skills,
  Goods,
} from "../src/content";
import { buy, capacity, bonus, unlocked } from "../src/progression";
import { resource, quantity } from "../src/ecology";
import { point, distance } from "../src/world";
import { hire, train, outfit, loadLimit } from "../src/workers";
import { decode } from "../src/persistence";
import { drawer } from "../src/ui";

const idle = { x: 0, z: 0 };
function play(seed: number, plan: string[], mistakes: boolean) {
  const s = create(seed),
    sim = new Simulation(s);
  let time = 0,
    waiting = 0,
    first = 0,
    trips = 0;
  const step = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      sim.tick(0.1, idle);
      time += 0.1;
    }
  };
  function trip(type: string) {
    const options = [...s.seen]
      .map(point)
      .filter((p) => resource(s, p) === type && quantity(s, p))
      .sort((a, b) => distance(a, s.hero) - distance(b, s.hero));
    if (mistakes && trips % 3 === 0) options.reverse();
    for (const p of options) {
      sim.select(p);
      if (sim.target) break;
    }
    if (!sim.target) {
      waiting += 5;
      step(5);
      return;
    }
    trips++;
    for (let i = 0; sim.target && i < 600; i++) step(0.1);
    sim.select({ x: 0, z: 2 });
    for (let i = 0; sim.path.length && i < 120; i++) step(0.1);
    step(mistakes ? 5 : 2);
  }
  function afford(cost: Goods) {
    for (let i = 0; i < 350; i++) {
      const missing = Object.keys(cost).filter((k) => s.stock[k] < cost[k]);
      if (!missing.length) return;
      trip(mistakes && trips % 6 === 3 ? "food" : missing[0]);
    }
    assert.fail("Unavailable resource");
  }
  for (const id of plan) {
    const cost =
      id === "home"
        ? buildings.home.upgrade.price
        : (buildings[id]?.price ?? upgrades[id].price);
    afford(cost);
    if (id === "hall") {
      while (!unlocked(s, buildings.hall) && time < 6000)
        trip(["food", "wood", "stone"][trips % 3]);
    }
    assert(
      id === "home"
        ? improve(s, 0)
        : buildings[id]
          ? build(s, id, { x: id === "shed" ? 4 : -4, z: -2 })
          : buy(s, id),
      id,
    );
    first ||= time;
  }
  const base = s.sites.findIndex((t) => t.id === "hall");
  assert(!s.hands.length);
  afford(workers.forester.price);
  for (let i = 0; i < 50 && !s.hands.length; i++) {
    if (!hire(s, "forester", base)) step(5);
  }
  assert.equal(s.hands.length, 1);
  const before = s.stock.wood;
  step(600);
  const production = s.stock.wood - before;
  assert(production > 0 && production <= Math.ceil(600 / balance.workerWork));
  assert.equal(s.deliveries, production);
  return { first, hire: time - 600, waiting, production };
}
test("equipment, infrastructure and mixed spending remain viable", () => {
  const results = [
    play(52, ["rhythm", "shed", "tools", "satchel", "home", "hall"], false),
    play(12, ["packing", "shed", "home", "hall"], false),
    play(
      99,
      [
        "stride",
        "packing",
        "stride2",
        "satchel",
        "shed",
        "tools",
        "home",
        "hall",
      ],
      true,
    ),
  ];
  for (const r of results) {
    console.log(
      "First purchase / paid help / shortage minutes",
      ...[r.first, r.hire, r.waiting].map((t) => (t / 60).toFixed(1)),
      "10 min delivery",
      r.production,
    );
    assert(
      r.first >= 180 &&
        r.first < 600 &&
        r.hire > 1800 &&
        r.hire < 5400 &&
        r.waiting / r.hire < 0.12,
    );
  }
});
function funded() {
  const s = create(52);
  s.stock = { wood: 10000, stone: 10000, food: 10000 };
  s.effort = 5000;
  return s;
}
test("personal specialization stays bounded and cannot replace workers or surveys", () => {
  const s = funded();
  assert(!drawer(s, "upgrade").includes(skills.rhythm2.name));
  assert(!buy(s, "rhythm2"));
  assert(!buy(s, "tools"));
  for (const id in skills) {
    assert(buy(s, id));
    assert(!buy(s, id));
  }
  assert(buy(s, "satchel"));
  assert.equal(capacity(s), balance.maxPack);
  assert(bonus(s, "gather") <= balance.maxGather);
  assert(!buy(s, "training"));
  assert(!hire(s, "mason", 0));
  assert(improve(s, 0));
  assert(build(s, "shed", { x: 4, z: -2 }));
  assert(build(s, "hall", { x: -4, z: -2 }));
  assert(!improve(s, 2));
  assert(!hire(s, "mason", 2));
  assert(!drawer(s, "crew").includes(workers.mason.name));
  assert(hire(s, "forester", 2));
  assert(!outfit(s, 0));
  assert(train(s, 0));
  assert(outfit(s, 0));
  assert(!outfit(s, 0));
  assert.equal(loadLimit(s.hands[0]), balance.load + balance.extraLoad);
  const sim = new Simulation(s);
  for (let i = 0; i < 9000; i++) sim.tick(0.1, idle);
  assert(
    s.deliveries > 80 &&
      s.deliveries <= (900 * (1 + balance.trainedRate)) / balance.workerWork,
  );
  assert(!improve(s, 2));
  s.expeditions = 2;
  assert(improve(s, 2));
  assert(!hire(s, "mason", 2));
  assert(improve(s, 1));
  assert(hire(s, "mason", 2));
  const saved = { ...s, seen: [...s.seen] };
  assert.deepEqual(decode(JSON.stringify({ ...saved, version: 4 })), s);
  const legacy = decode(
    JSON.stringify({
      ...saved,
      version: 3,
      hands: s.hands.map(({ kit, ...h }) => h),
    }),
  );
  assert.equal(legacy.hands.length, 2);
  assert(!legacy.hands[0].kit);
  assert.equal(legacy.hands[0].level, 2);
  assert.deepEqual(legacy.owned, s.owned);
});
