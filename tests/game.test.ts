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
  assert(next.seen.size > seen);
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
test("accelerated active play reaches the effort gate without a timer", () => {
  const s = create(8),
    sim = new Simulation(s);
  let ticks = 0;
  while (s.effort < buildings.hall.effort! && ticks < 50000) {
    if (!sim.target) {
      if (amount(s.bag)) run(sim, 0.2, { x: 0, z: -1 });
      sim.select({ x: 1, z: 3 });
    }
    sim.tick(0.05, idle);
    ticks++;
  }
  assert(s.effort >= buildings.hall.effort!);
  console.log(
    "Simulated minutes",
    ticks / 1200,
    "base stroke seconds",
    balance.work,
  );
});
test("standard play from starting goods through first automatic delivery", () => {
  const s = create(52),
    sim = new Simulation(s);
  const gather = (x: number, z: number) => {
    sim.select({ x, z });
    assert(sim.target);
    for (let i = 0; sim.target && i < 1050; i++) sim.tick(0.05, idle);
    assert.equal(amount(s.bag), capacity(s));
    sim.select({ x: 0, z: 2 });
    run(sim, 4);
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
