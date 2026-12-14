import test from "node:test";
import assert from "node:assert/strict";
import { create, Game } from "../src/state";
import { Saves, decode } from "../src/persistence";
import { Simulation } from "../src/simulation";
import { build, improve, valid } from "../src/construction";
import { automate, hire, source, train } from "../src/workers";
import { buy, capacity, beds, unlocked } from "../src/progression";
import { amount, price } from "../src/economy";
import { balance, buildings, workers } from "../src/content";
import { tile, key, point, distance } from "../src/world";
import { reveal } from "../src/exploration";
const idle = { x: 0, z: 0 };
function run(sim: Simulation, seconds: number, dir = idle) {
  for (let i = 0; i < seconds * 20; i++) sim.tick(0.05, dir);
}
function rich() {
  const s = create(52);
  s.stock = { stone: 5000, wood: 5000, food: 5000 };
  return s;
}
function place(s: Game, id: string) {
  const p = [...s.seen].map(point).find((q) => valid(s, id, q));
  assert(p);
  assert(build(s, id, p));
  return p;
}
function storage() {
  const m = new Map<string, string>();
  return new Saves({
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  });
}
test("world creation, independent difficulty and deletion", () => {
  const db = storage();
  assert.equal(db.load(1), null);
  for (const i of [1, 2, 3])
    db.save(i, create(i, i === 2 ? "hard" : "standard"));
  const a = db.load(2)!;
  assert.equal(price(a, { wood: 10 }).wood, 14);
  a.stock.wood++;
  db.save(2, a);
  db.remove(3);
  assert.deepEqual(db.load(1), create(1));
  assert.equal(db.load(3), null);
  assert.deepEqual(db.load(2), a);
  assert.throws(() => db.load(0));
});
test("movement, pack limit, drop off, no offline work and continued play", () => {
  const s = create(7),
    sim = new Simulation(s),
    db = storage();
  sim.nearest();
  run(sim, 60);
  assert.equal(amount(s.bag), 10);
  assert.equal(s.stock.food, 2);
  db.save(1, s);
  const next = db.load(1)!;
  assert.deepEqual(next, s);
  const loaded = new Simulation(next);
  run(loaded, 0.25, { x: 0, z: -1 });
  assert.equal(next.stock.food, 12);
  loaded.select({ x: -3, z: 1 });
  run(loaded, 5);
  assert(next.bag.wood > 0);
  const seen = next.seen.size;
  run(loaded, 5, { x: -1, z: 0 });
  assert.equal(next.seen.size, seen);
  assert(next.seen.has(key(next.hero)));
  db.save(1, next);
  assert.deepEqual(next, db.load(1));
});
test("transactions, discovery, terrain and occupancy", () => {
  const s = create(52),
    before = structuredClone(s);
  const p = [...s.seen].map(point).find((q) => valid(s, "shed", q))!;
  assert(p);
  assert(!build(s, "shed", p));
  assert(!buy(s, "tools"));
  assert(!improve(s, 0));
  assert.deepEqual(s, before);
  const g = rich();
  assert(!valid(g, "shed", { x: 100, z: 100 }));
  assert(!valid(g, "shed", g.hero));
  assert(!valid(g, "shed", { x: -3, z: 1 }));
  const water = [...g.seen]
    .map(point)
    .find((q) => tile(g.seed, q.x, q.z).water)!;
  assert(water);
  assert(!build(g, "shed", water));
  const q = place(g, "shed");
  assert.equal(g.stock.wood, 4945);
  assert(!build(g, "shed", q));
  assert(improve(g, 1));
  assert(!improve(g, 1));
});
test("milestones, paid hiring, visible travel, deliveries, training and worker reload", () => {
  const s = rich();
  assert(!buy(s, "paths"));
  assert(buy(s, "satchel"));
  assert.equal(capacity(s), 20);
  assert(!buy(s, "satchel"));
  assert(!hire(s, "forester", 0));
  assert(!buy(s, "training"));
  place(s, "shed");
  assert(improve(s, 0));
  assert(buy(s, "tools"));
  s.effort = buildings.hall.effort! - 1;
  assert(!unlocked(s, buildings.hall));
  s.effort++;
  assert(unlocked(s, buildings.hall));
  assert.equal(s.hands.length, 0);
  reveal(s.seen, { x: -6, z: 0 });
  place(s, "hall");
  assert(source(s, "forester", 2));
  const original = s.stock.food;
  s.stock.food = 0;
  assert(!hire(s, "forester", 2));
  s.stock.food = original;
  assert(hire(s, "forester", 2));
  assert(s.stock.food < original);
  assert(!hire(s, "forester", 2));
  assert.equal(beds(s), 1);
  const start = { ...s.hands[0] };
  automate(s, 0.1);
  assert(distance(start, s.hands[0]) > 0);
  assert(train(s, 0));
  assert(!train(s, 0));
  assert(buy(s, "training"));
  const db = storage();
  db.save(1, s);
  const next = db.load(1)!;
  assert.deepEqual(next, s);
  run(new Simulation(next), 80);
  assert(next.stock.wood > s.stock.wood);
  assert(improve(next, 2));
  assert.equal(beds(next), 3);
});
test("migration, retired content, future version protection", () => {
  const s = create(4);
  const v = {
    ...s,
    seen: [...s.seen],
    version: 1,
    owned: ["axe", "retired"],
    sites: [...s.sites, { id: "old" }],
    hands: [{ base: 1, id: "forester" }],
  };
  const g = decode(JSON.stringify(v));
  assert.deepEqual(g.owned, ["tools"]);
  assert.equal(g.sites.length, 1);
  assert.equal(g.hands.length, 0);
  assert.throws(() => decode(JSON.stringify({ ...v, version: 99 })));
});
test("standard play from starting goods through first automatic delivery", () => {
  const s = create(52),
    sim = new Simulation(s);
  const gather = (x: number, z: number) => {
    const type = resource(s, { x, z });
    let left = capacity(s);
    for (let attempt = 0; left > 0 && attempt < 12; attempt++) {
      const options = [...s.seen]
        .map(point)
        .filter((p) => resource(s, p) === type && quantity(s, p))
        .sort((a, b) => distance(a, s.hero) - distance(b, s.hero));
      for (const p of options) {
        sim.select(p);
        if (sim.target) break;
      }
      if (!sim.target) {
        run(sim, 20);
        continue;
      }
      const before = s.stock[type] + (s.bag[type] || 0);
      for (let i = 0; sim.target && i < 1200; i++) sim.tick(0.05, idle);
      left -= s.stock[type] + (s.bag[type] || 0) - before;
    }
    assert(left <= 0);
    sim.select({ x: 0, z: 2 });
    run(sim, 6);
    assert.equal(amount(s.bag), 0);
  };
  let trips = 0;
  while (s.effort < buildings.hall.effort! && trips < 100) {
    const p = [
      [-3, 1],
      [3, 1],
      [-3, 1],
      [1, 3],
    ][trips++ % 4];
    gather(p[0], p[1]);
    if (!s.owned.includes("tools")) buy(s, "tools");
    if (!s.owned.includes("satchel")) buy(s, "satchel");
  }
  assert.equal(s.owned.length, 2);
  assert(improve(s, 0));
  assert(build(s, "shed", { x: 4, z: -2 }));
  assert(build(s, "hall", { x: -4, z: -2 }));
  assert.equal(s.hands.length, 0);
  assert(!hire(s, "forester", 2));
  for (const [id, [x, z]] of Object.entries({
    wood: [-3, 1],
    stone: [3, 1],
    food: [1, 3],
  })) {
    for (let i = 0; i < 30 && s.stock[id] < workers.forester.price[id]; i++)
      gather(x, z);
  }
  assert(hire(s, "forester", 2));
  const before = s.stock.wood;
  run(sim, 60);
  assert(s.stock.wood > before);
});
import { take, resource, quantity } from "../src/ecology";
import { survey, ecology } from "../src/content";
import { send, recruit, equip } from "../src/exploration";
import { route } from "../src/navigation";
test("frontier is closed until a paid expedition surveys it and returns", () => {
  const s = rich(),
    sim = new Simulation(s),
    db = storage(),
    before = new Set(s.seen);
  const dest = { x: 8, z: 2 };
  assert(!route(s, s.hero, dest, 2));
  sim.select(dest);
  run(sim, 6, { x: 1, z: 0 });
  assert.deepEqual(s.seen, before);
  assert(s.seen.has(key(s.hero)));
  s.hero = { x: 0, z: 2 };
  assert(!recruit(s));
  s.effort = survey.effort;
  buy(s, "tools");
  buy(s, "satchel");
  improve(s, 0);
  assert(!send(s, dest));
  assert(recruit(s));
  assert(!recruit(s));
  assert(!send(s, { x: 99, z: 99 }));
  const food = s.stock.food;
  s.stock.food = 0;
  assert(!send(s, dest));
  s.stock.food = food;
  assert(send(s, dest));
  assert(!send(s, dest));
  assert(!equip(s));
  run(sim, 0.5);
  db.save(1, s);
  const g = db.load(1)!;
  assert.deepEqual(s, g);
  const next = new Simulation(g);
  run(next, 12);
  assert(!g.trip);
  assert(g.seen.has(key(dest)));
  assert(g.seen.size - before.size <= survey.counts[0]);
  for (const id of g.seen)
    if (!before.has(id))
      assert(distance(point(id), dest) <= survey.counts[0] - 1);
  next.select(dest);
  run(next, 5);
  assert(distance(g.hero, dest) < 1.1);
  assert(equip(g));
  assert(!equip(g));
});
test("empty starting region recovers after spending everything, only during play", () => {
  for (const seed of [0, 8, 52, 109, 99999]) {
    const s = create(seed),
      sim = new Simulation(s),
      db = storage();
    buyAfterSaving(s);
    for (const p of [...s.seen].map(point)) take(s, p, 999);
    for (const p of [...s.seen].map(point)) assert.equal(take(s, p, 999), 0);
    sim.nearest();
    run(sim, 10);
    assert.equal(s.effort, 0);
    db.save(1, s);
    const g = db.load(1)!;
    assert.deepEqual(g.nodes, s.nodes);
    const loaded = new Simulation(g);
    run(loaded, 75);
    assert(
      Object.keys(g.nodes).length > 0 &&
        Object.keys(g.nodes).length < Object.keys(s.nodes).length,
    );
    run(loaded, 100);
    for (const type in ecology) {
      const nodes = [...g.seen]
        .map(point)
        .filter(
          (p) =>
            resource(g, p) === type && quantity(g, p) && route(g, g.hero, p, 1),
        );
      assert(nodes.length >= 3);
      loaded.select(nodes[0]);
      run(loaded, 8);
      assert(g.bag[type] > 0);
      loaded.select({ x: 0, z: 2 });
      run(loaded, 5);
    }
  }
  function buyAfterSaving(s: Game) {
    s.stock = { wood: 32, food: 30, stone: 0 };
    assert(buy(s, "satchel"));
    assert.equal(amount(s.stock), 0);
  }
});
test("a worker and the player cannot collect the same last unit", () => {
  const s = rich();
  s.sites.push({ id: "hall", level: 1, x: -4, z: -2 });
  improve(s, 0);
  assert(hire(s, "forester", 1));
  const h = s.hands[0],
    p = h.target!,
    sim = new Simulation(s);
  take(s, p, quantity(s, p) - 1);
  h.x = p.x;
  h.z = p.z;
  s.hero = { ...p };
  sim.select(p);
  h.work = balance.workerWork;
  sim.work = balance.work;
  sim.tick(0.05, idle);
  assert.equal(h.load + amount(s.bag), 1);
  assert.equal(quantity(s, p), 0);
  const seen = new Set(s.seen);
  run(sim, 12);
  assert.notDeepEqual(h.target, p);
  assert.deepEqual(s.seen, seen);
});
test("phase one worlds retain explored tiles and existing sites", () => {
  const s = rich();
  place(s, "shed");
  reveal(s.seen, { x: 10, z: 1 });
  const { plants, nodes, scout, trip, ...legacy } = s;
  const g = decode(
    JSON.stringify({ ...legacy, seen: [...s.seen], version: 2 }),
  );
  assert.deepEqual(g, { ...s, plants: {} });
});
