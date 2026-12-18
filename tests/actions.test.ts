import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/state";
import { Simulation } from "../src/simulation";
import { harvest, household, workers, patches, survey } from "../src/content";
import { quantity, patch, resource, take } from "../src/ecology";
import { point, key } from "../src/world";
import { amount } from "../src/economy";
import { decode } from "../src/persistence";
import { craft, unlocked } from "../src/progression";
import { hire, offer } from "../src/workers";
import { improve } from "../src/construction";
import { drawer } from "../src/ui";
const idle = { x: 0, z: 0 },
  p = { x: 1, z: 3 };
function run(sim: Simulation, n: number) {
  for (let i = 0; i < n; i++) sim.tick(0.05, idle);
}
test("direct actions consume focus once and preserve continuous work", () => {
  const s = create(52),
    sim = new Simulation(s);
  s.hero = { x: 1, z: 2 };
  const initial = quantity(s, p);
  sim.select(p);
  run(sim, 5);
  assert.equal(amount(s.bag), 1);
  run(sim, 4);
  const work = sim.work;
  sim.select(p);
  sim.nearest();
  assert.equal(sim.work, work);
  assert.equal(amount(s.bag), 1);
  while (!sim.ready && sim.target) run(sim, 1);
  assert(sim.ready);
  run(sim, 3);
  const progress = sim.work,
    before = amount(s.bag);
  for (let i = 0; i < 100; i++) sim.select(p);
  run(sim, 4);
  assert(sim.impact?.strong);
  assert.equal(sim.work, progress);
  assert.equal(amount(s.bag), before + 1);
  assert.equal(s.focus, 0);
  assert.equal(initial - quantity(s, p), amount(s.bag));
  sim.stop();
  sim.select(p);
  run(sim, 5);
  assert.equal(amount(s.bag), before + 1);
  run(sim, 600);
  assert.equal(amount(s.bag), 10);
  assert.equal(initial - quantity(s, p), 10);
});
test("interruption and exhaustion cannot duplicate goods or waste a charge", () => {
  const s = create(99),
    sim = new Simulation(s);
  s.hero = { x: 1, z: 2 };
  s.focus = harvest.focus;
  sim.select(p);
  sim.nearest();
  sim.tick(0.05, { x: 1, z: 0 });
  assert.equal(amount(s.bag), 0);
  assert(sim.ready);
  sim.select(p);
  sim.nearest();
  take(s, p, quantity(s, p));
  run(sim, 6);
  assert.equal(amount(s.bag), 0);
  assert(!sim.target && sim.ready);
  const { focus, ...old } = s;
  const restore = (g: object) =>
    decode(JSON.stringify({ ...g, seen: [...s.seen], version: 6 }));
  assert.equal(restore(old).focus, 0);
  assert.deepEqual(restore(s), s);
});
test("traits are persistent, local to known supplies and shared across harvests", () => {
  const s = create(52);
  assert(!patch(s, { x: 90, z: 90 }));
  const types = new Set();
  for (const id of s.seen) {
    const q = point(id);
    if (!resource(s, q)) continue;
    const trait = patch(s, q)!;
    types.add(trait);
    assert.equal(trait, patch(create(52), q));
    const before = quantity(s, q);
    take(s, q, 1);
    assert.equal(quantity(s, q), before - 1);
    assert.equal(s.nodes[key(q)].left, before - 1);
  }
  assert.equal(types.size, patches.length);
});
test("a household hire can deliver while the player works elsewhere, before exploration", () => {
  const s = create(52),
    id = household.profession;
  s.stock = { wood: 500, food: 500, stone: 500 };
  assert(!offer(s, id, 0));
  assert(improve(s, 0));
  assert(!hire(s, id, 0));
  assert(craft(s, "wood", "broadAxe"));
  assert(!unlocked(s, survey));
  assert(drawer(s, "crew").includes(workers[id].name));
  assert.equal(offer(s, id, 0), household.price);
  assert(hire(s, id, 0));
  assert(!offer(s, id, 0) && !hire(s, id, 0));
  s.stock.wood = 0;
  const sim = new Simulation(s);
  sim.select(p);
  run(sim, 6000);
  assert.equal(amount(s.bag), 10);
  assert.equal(s.stock.wood, s.deliveries);
  console.log("First hire in five minutes", s.deliveries);
  assert(s.deliveries >= 48 && s.deliveries <= 90);
  assert.deepEqual(
    decode(JSON.stringify({ ...s, seen: [...s.seen], version: 6 })),
    s,
  );
});
test("optional strikes reduce time to fill a pack without changing the supply budget", () => {
  for (const seed of [12, 52, 99]) {
    function fill(active: boolean) {
      const s = create(seed),
        sim = new Simulation(s);
      s.hero = { x: 1, z: 2 };
      const initial = quantity(s, p);
      sim.select(p);
      let ticks = 0;
      while (sim.target && ticks < 600) {
        if (active && sim.ready) sim.nearest();
        run(sim, 1);
        ticks++;
      }
      assert.equal(amount(s.bag), 10);
      assert.equal(initial - quantity(s, p), 10);
      return ticks * 0.05;
    }
    const passive = fill(false),
      active = fill(true);
    console.log("Continuous and active seconds", passive, active);
    assert(active < passive && active > 0.6 * passive);
  }
});

test("one order beside a drop-off stops after one load until the player moves", () => {
  const s = create(52),
    sim = new Simulation(s);
  sim.nearest();
  run(sim, 12000);
  assert.equal(amount(s.bag), 10);
  assert.equal(s.effort, 10);
  assert.equal(sim.target, undefined);
  assert.equal(sim.path.length, 0);
  assert.deepEqual(s.stock, create(52).stock);
  sim.select({ x: 0, z: 2 });
  run(sim, 12000);
  assert.equal(amount(s.bag), 0);
  assert.equal(s.effort, 10);
  assert.equal(amount(s.stock), amount(create(52).stock) + 10);
});

test("the first worker can cover a food shortage, with a single household place", () => {
  const s = create(12);
  s.stock = { wood: 300, food: 300, stone: 300 };
  assert(improve(s, 0) && craft(s, "wood", "broadAxe"));
  assert(!hire(s, "gleaner", 0));
  assert(craft(s, "food", "sickle") && hire(s, "gleaner", 0));
  assert(!hire(s, "forester", 0));
  s.stock.food = 0;
  run(new Simulation(s), 6000);
  assert(s.deliveries > 40);
  assert.equal(s.stock.food, s.deliveries);
  assert.equal(s.effort, 0);
});
