import type { InstancedMesh } from "three";
import { assemble, brush } from "../src/assembly";
import { amount } from "../src/economy";
import test from "node:test";
import assert from "node:assert/strict";
import { create, Game } from "../src/state";
import { Simulation } from "../src/simulation";
import { build, improve } from "../src/construction";
import {
  balance,
  equipment,
  parts,
  lines,
  buildings,
  workers,
  upgrades,
  skills,
  Goods,
} from "../src/content";
import {
  craft,
  item,
  buy,
  capacity,
  bonus,
  unlocked,
} from "../src/progression";
import { resource, quantity } from "../src/ecology";
import { point, distance } from "../src/world";
import { hire, train, outfit, loadLimit } from "../src/workers";
import { decode } from "../src/persistence";
import { drawer } from "../src/ui";

const idle = { x: 0, z: 0 };
function play(
  seed: number,
  plan: string[],
  mistakes: boolean,
  decorate = false,
) {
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
        : (buildings[id]?.price ?? equipment[id]?.price ?? upgrades[id].price);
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
          : equipment[id]
            ? craft(
                s,
                Object.keys(lines).find((k) => lines[k].includes(id))!,
                id,
              )
            : buy(s, id),
      id,
    );
    if (decorate && id === "shed") {
      // Spend earned stock, including a change of mind and partial salvage.
      for (const [part, x] of [
        ["foundation", 1],
        ["wall", 1],
        ["window", 1],
        ["roof", 1],
        ["chest", 1],
        ["path", 0],
      ] as const) {
        afford(parts[part].cost);
        assert.equal(
          assemble(s, { ...brush(), id: part, turn: 1 }, { x, z: 2 }),
          "",
        );
      }
    }
    if (!first) {
      first = time;
      const competing = Object.values(lines).filter((line) =>
        Object.entries(equipment[line[1]].price).some(
          ([k, n]) => s.stock[k] < n,
        ),
      );
      assert(competing.length >= 2);
    }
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
    play(
      52,
      [
        "broadAxe",
        "basket",
        "bronzePick",
        "sickle",
        "shed",
        "socketAxe",
        "ironAxe",
        "socketPick",
        "ironPick",
        "home",
        "hall",
      ],
      false,
    ),
    play(12, ["shed", "basket", "broadAxe", "home", "hall"], false),
    play(99, ["sickle", "packing", "basket", "shed", "home", "hall"], true),
  ];
  for (const r of results) {
    console.log(
      "First purchase / paid help / shortage minutes",
      ...[r.first, r.hire, r.waiting].map((t) => (t / 60).toFixed(1)),
      "10 min delivery",
      r.production,
    );
    assert(
      r.first >= 100 &&
        r.first < 600 &&
        r.hire > 1800 &&
        r.hire < 5400 &&
        r.waiting / r.hire < 0.12,
    );
  }
});
test("optional building leaves the same recruitment route viable on earned stock", () => {
  const plan = ["basket", "broadAxe", "shed", "home", "hall"];
  for (const seed of [12, 52, 99]) {
    const baseline = play(seed, plan, false),
      extra = play(seed, plan, false, true);
    console.log(
      "Construction spending, minutes to hire before and after",
      seed,
      Math.round(baseline.hire / 60),
      Math.round(extra.hire / 60),
    );
    assert(extra.hire < baseline.hire + 600);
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
    if (skills[id].stage) {
      assert(!buy(s, id));
      continue;
    }
    assert(buy(s, id));
    assert(!buy(s, id));
  }
  assert(craft(s, "pack", "basket"));
  assert(craft(s, "pack", "satchel"));
  assert(!craft(s, "pack", "frame"));
  assert.equal(capacity(s), 26);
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
  s.stock.wood = 0;
  const sim = new Simulation(s);
  for (let i = 0; i < 9000; i++) sim.tick(0.1, idle);
  assert(
    s.deliveries > 80 &&
      s.deliveries <= (900 * (1 + balance.trainedRate)) / balance.workerWork,
  );
  assert(!improve(s, 2));
  s.stock.wood = 2000;
  s.expeditions = 2;
  assert(improve(s, 2));
  assert(!hire(s, "mason", 2));
  assert(improve(s, 1));
  assert(hire(s, "mason", 2));
  const saved = { ...s, seen: [...s.seen] };
  assert.deepEqual(decode(JSON.stringify({ ...saved, version: 5 })), s);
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

test("workshop is sequential, independent, and honors old purchases", () => {
  const s = funded();
  assert(!craft(s, "wood", "ironAxe"));
  assert(!craft(s, "wood", "bronzePick"));
  const old = s.stock.wood;
  assert(craft(s, "wood", "broadAxe"));
  assert(!craft(s, "wood", "broadAxe"));
  assert.equal(s.stock.wood, old - equipment.broadAxe.price.wood);
  assert(!craft(s, "wood", "ironAxe"));
  assert(!drawer(s, "gear").includes(equipment.ironAxe.name));
  assert.equal(item(s, "stone"), equipment.stonePick);
  assert.equal(item(s, "food"), equipment.hook);
  const legacy = decode(
    JSON.stringify({
      ...s,
      gear: undefined,
      owned: ["tools", "satchel", "packing"],
      seen: [...s.seen],
      version: 4,
    }),
  );
  assert.equal(capacity(legacy), 24);
  for (const slot of ["wood", "stone", "food"])
    assert.equal(item(legacy, slot).yield, 2);
  const empty = create(3);
  assert(!craft(empty, "food", "sickle"));
  assert.deepEqual(empty.gear, {});
});
test("delivered output includes depletion, walking, rest and unloading", () => {
  for (const profession of Object.keys(workers).filter(
    (id) => lines[workers[id].resource],
  )) {
    const type = workers[profession].resource;
    for (const largerPack of [false, true])
      for (const seed of [52, 12, 99]) {
        const base = funded();
        base.seed = seed;
        assert(improve(base, 0));
        assert(build(base, "shed", { x: 4, z: -2 }));
        assert(improve(base, 1));
        assert(build(base, "hall", { x: -4, z: -2 }));
        base.expeditions = 2;
        base.deliveries = 100;
        assert(craft(base, "pack", "basket"));
        if (largerPack) assert(craft(base, "pack", "satchel"));
        const rank = largerPack ? 3 : seed === 12 ? 1 : seed === 52 ? 2 : 3;
        for (const id of lines[type].slice(1, rank + 1))
          assert(craft(base, type, id));
        const auto = structuredClone(base);
        auto.plans.push("commons");
        base.plans.push("commons");
        assert(
          hire(
            auto,
            profession,
            base.sites.findIndex((t) => t.id === workers[profession].station),
          ),
        );
        auto.stock[type] = 0;
        const manual = new Simulation(base),
          worker = new Simulation(auto);
        const initial = base.stock[type],
          paid = auto.stock[type];
        let delay = 0;
        for (let i = 0; i < 12000; i++) {
          worker.tick(0.05, idle);
          if (!manual.target && !manual.path.length && --delay <= 0) {
            if (amount(base.bag)) {
              manual.select({ x: 0, z: 2 });
              delay = 25;
            } else {
              const opts = [...base.seen]
                .map(point)
                .filter((p) => resource(base, p) === type && quantity(base, p))
                .sort(
                  (a, b) => distance(a, base.hero) - distance(b, base.hero),
                );
              for (const p of opts) {
                manual.select(p);
                if (manual.target) break;
              }
              if (!manual.target) delay = 20;
            }
          }
          manual.tick(0.05, idle);
        }
        const output = auto.stock[type] - paid,
          personal = base.stock[type] - initial,
          ratio = output / personal;
        console.log(
          type,
          seed,
          capacity(base),
          personal,
          output,
          Math.round(ratio * 100) + "%",
        );
        assert(personal > 0 && ratio >= 0.3 && ratio <= 0.5);
      }
  }
});
import { storageLimit } from "../src/workers";
test("warehouse limits stop accumulation, then release workers without losing goods", () => {
  const s = funded();
  improve(s, 0);
  build(s, "shed", { x: 4, z: -2 });
  build(s, "hall", { x: -4, z: -2 });
  assert(hire(s, "forester", 2));
  const limit = storageLimit(s);
  s.stock.wood = limit - 3;
  const sim = new Simulation(s);
  for (let i = 0; i < 6000; i++) sim.tick(0.1, idle);
  assert.equal(s.stock.wood, limit);
  assert.equal(s.deliveries, 3);
  s.stock.wood += 5;
  sim.tick(0.1, idle);
  assert.equal(s.stock.wood, limit + 5);
  assert(improve(s, 1));
  assert(storageLimit(s) > limit);
  const before = s.stock.wood;
  for (let i = 0; i < 600; i++) sim.tick(0.1, idle);
  assert(s.stock.wood > before);
});

import { heroPackModel, toolModel, dispose } from "../src/art";
test("all tiers improve effective stats, have distinct models and persist by ID", () => {
  const s = funded();
  assert(
    improve(s, 0) &&
      build(s, "shed", { x: 4, z: -2 }) &&
      build(s, "hall", { x: -4, z: -2 }),
  );
  assert(improve(s, 1));
  s.expeditions = 4;
  s.deliveries = 240;
  assert(improve(s, 2));
  for (const [slot, line] of Object.entries(lines)) {
    const models = new Set<string>();
    let previous = 0;
    assert(line.length >= 5);
    for (const [rank, id] of line.entries()) {
      const html = drawer(s, "gear");
      assert(html.includes(equipment[id].name));
      for (const later of line.slice(Math.max(rank, 1) + 1))
        assert(!html.includes(equipment[later].name));
      if (rank) assert(craft(s, slot, id));
      const model =
        slot === "pack" ? heroPackModel(rank) : toolModel(slot, rank);
      models.add(
        JSON.stringify(
          model.children.map((m) => (m as InstancedMesh).instanceMatrix.array),
        ),
      );
      dispose(model);
      let output = capacity(s);
      if (slot !== "pack") {
        const copy = structuredClone(s),
          sim = new Simulation(copy);
        const node = [...copy.seen]
          .map(point)
          .find((p) => resource(copy, p) === slot)!;
        copy.hero = { ...node };
        sim.select(node);
        let ticks = 0;
        while (amount(copy.bag) < 8 && ticks < 900) {
          sim.tick(1 / 30, idle);
          ticks++;
        }
        assert.equal(amount(copy.bag), 8);
        output = (8 * 30) / ticks;
      }
      assert(output >= previous * 1.14);
      previous = output;
      assert.deepEqual(
        decode(JSON.stringify({ ...s, version: 6, seen: [...s.seen] })),
        s,
      );
    }
    assert.equal(models.size, line.length);
  }
  assert(buy(s, "packing") && buy(s, "packing2"));
  assert.equal(capacity(s), balance.maxPack);
});
