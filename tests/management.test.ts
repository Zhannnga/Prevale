import test from "node:test";
import assert from "node:assert/strict";
import { create, type Game, type Hand } from "../src/state";
import {
  build,
  improve,
  valid,
  relocate,
  demolish,
  demolitionBlock,
  demolitionRefund,
  relocationCost,
} from "../src/construction";
import {
  clearResource,
  clearingBlock,
  resource,
  quantity,
  recover,
} from "../src/ecology";
import { automate, source, reassign, storageLimit } from "../src/workers";
import { clearSegment, route, travelTime } from "../src/navigation";
import { assemble } from "../src/assembly";
import { stairPose } from "../src/architecture";
import { Simulation } from "../src/simulation";
import { decode, saveVersion } from "../src/persistence";
import { metrics } from "../src/development";
import { key, point, distance, disk } from "../src/world";
import { balance, harvest } from "../src/content";
const reload = (s: Game) =>
  decode(JSON.stringify({ ...s, version: saveVersion, seen: [...s.seen] }));
const rich = (seed = 52) => {
  const s = create(seed);
  s.stock = { wood: 2000, stone: 2000, food: 2000 };
  return s;
};
const hand = (base: number, p = { x: 0, z: 1.55 }): Hand => ({
  ...p,
  id: "forester",
  base,
  level: 2,
  kit: true,
  work: 0,
  rest: 0,
  load: 0,
});
const idle = { x: 0, z: 0 };

test("clearing a resource persists, enables construction and does not mint goods", () => {
  for (const seed of [12, 52, 99]) {
    let s = rich(seed);
    for (const [id, p] of [
      ["wood", { x: -2, z: 3 }],
      ["stone", { x: 2, z: 3 }],
      ["food", { x: 1, z: 3 }],
    ] as const) {
      s.hero = { ...p };
      assert.equal(resource(s, p), id);
      const before = { ...s.stock };
      assert.equal(clearingBlock(s, p), "");
      assert(clearResource(s, p));
      assert(!clearResource(s, p));
      assert.equal(resource(s, p), "");
      assert.equal(quantity(s, p), 0);
      assert.deepEqual(s.stock, before);
      recover(s, 100000, new Set());
      s = reload(s);
      assert.equal(resource(s, p), "");
      assert.equal(
        assemble(s, { id: "foundation", turn: 0, level: 0, remove: false }, p),
        "",
      );
    }
    assert(!clearResource(s, { x: 200, z: 200 }));
  }
});
test("clearing protects a final reachable renewable starter resource", () => {
  const s = rich();
  const sources: { x: number; z: number }[] = [];
  disk({ x: 0, z: 2 }, balance.sight, (x, z) => {
    const p = { x, z };
    if (resource(s, p) === "wood") sources.push(p);
  });
  for (const p of sources.slice(1)) {
    s.clearedNodes[key(p)] = true;
    delete s.plants[key(p)];
  }
  s.hero = { ...sources[0] };
  assert.equal(resource(s, s.hero), "wood");
  assert(!clearResource(s, s.hero));
});
test("relocation preserves level, paid goods, storage and workers; demolition remaps indices and salvages once", () => {
  let s = rich();
  const a = { x: 4, z: -2 },
    b = { x: -4, z: -2 };
  assert(build(s, "shed", a));
  assert(improve(s, 1));
  const before = { ...s.stock },
    paid = { ...s.sites[1].paid };
  const cap = storageLimit(s);
  const movingCost = relocationCost(s, 1);
  assert(relocate(s, 1, b));
  assert.deepEqual(s.sites[1], { ...b, id: "shed", level: 2, paid });
  for (const [id, n] of Object.entries(movingCost))
    assert.equal(s.stock[id], before[id] - n);
  assert.equal(storageLimit(s), cap);
  assert(!relocate(s, 0, { x: 3, z: 2 }));
  assert(build(s, "shed", a));
  const saved = reload(s);
  assert.deepEqual(saved, s);
  const record = metrics.buildings(s);
  const refund = demolitionRefund(s, 1);
  assert(demolish(s, 1));
  assert.equal(metrics.buildings(s), record);
  for (const [id, n] of Object.entries(refund))
    assert.equal(s.stock[id], saved.stock[id] + n);
  assert(!demolish(s, 0));
  assert.deepEqual(reload(s), s);
});
test("worker reassignment retains training, kit and cargo and requires a free compatible workplace", () => {
  const s = rich();
  s.sites[0].level = 2;
  s.sites.push(
    { id: "hall", x: 4, z: -2, level: 2 },
    { id: "hall", x: -4, z: -2, level: 2 },
  );
  s.hands.push(hand(1, { x: 4, z: -0.45 }));
  const h = s.hands[0];
  h.load = 2;
  h.target = { x: -2, z: 3 };
  h.work = 0.5;
  assert(!demolish(s, 1));
  assert(reassign(s, 0, 2));
  assert.equal(h.base, 2);
  assert.equal(h.load, 2);
  assert.equal(h.level, 2);
  assert(h.kit);
  assert(!h.target);
  assert.equal(h.work, 0);
  assert(demolish(s, 1));
  assert.equal(h.base, 1);
  assert(!reassign(s, 0, 1));
  assert.deepEqual(reload(s), s);
  s.stock.wood = 0;
  for (let i = 0; i < 600; i++) automate(s, 0.05);
  assert(s.deliveries >= 2);
});
test("shortcuts use safe segments and paths create measurable time savings", () => {
  const s = rich();
  const start = { x: 0, z: 2 },
    end = { x: 3, z: 2 };
  s.frames["0,2"] = { "0edge1": { id: "fence", turn: 1, paid: { wood: 2 } } };
  const path = route(s, start, end, 0)!;
  assert(path.length >= 2);
  for (let i = 0; i < path.length; i++)
    assert(clearSegment(s, i ? path[i - 1] : start, path[i]));
  assert(!clearSegment(s, start, end));
  const original = travelTime(s, start, path, balance.workerSpeed, 1);
  for (const p of path)
    s.frames[key(p)] = {
      ...(s.frames[key(p)] ?? {}),
      "0base": { id: "path", turn: 0, paid: { stone: 2 } },
    };
  assert(travelTime(s, start, path, balance.workerSpeed, 1) <= original);
});
test("a depleted source is replaced and reservations spread workers across available deposits", () => {
  const s = rich();
  s.sites[0].level = 2;
  s.sites.push({ id: "hall", x: -4, z: -2, level: 2 });
  s.stock.wood = 0;
  s.hands.push(hand(1, { x: -4, z: -0.45 }), hand(1, { x: -4, z: -0.45 }));
  // Leave two reachable deposits, one only large enough for a single crew.
  const first = { x: -3, z: 1 },
    second = { x: -2, z: 3 };
  for (const id of s.seen)
    if (
      resource(s, point(id)) === "wood" &&
      id !== key(first) &&
      id !== key(second)
    ) {
      s.clearedNodes[id] = true;
      delete s.plants[id];
    }
  s.nodes[key(first)] = { left: 8, duration: 90, remaining: 90 };
  s.nodes[key(second)] = { left: 8, duration: 90, remaining: 90 };
  automate(s, 0.05);
  assert(s.hands.every((h) => h.target));
  assert.notEqual(key(s.hands[0].target!), key(s.hands[1].target!));
  const target = s.hands[0].target!;
  s.nodes[key(target)] = { left: 0, duration: 90, remaining: 90 };
  for (let i = 0; i < 100; i++) automate(s, 0.05);
  assert(
    (s.hands[0].target && key(s.hands[0].target) !== key(target)) ||
      s.hands[0].load > 0,
  );
});
test("stair traversal moves continuously and survives a save halfway", () => {
  const s = rich(),
    p = { x: 0, z: 2 };
  assert.equal(
    assemble(s, { id: "foundation", level: 0, turn: 0, remove: false }, p),
    "",
  );
  assert.equal(
    assemble(s, { id: "stairs", level: 0, turn: 1, remove: false }, p),
    "",
  );
  const sim = new Simulation(s);
  assert(sim.climb());
  sim.tick(0.35, idle);
  assert(s.stairJourney);
  assert(stairPose(s)!.elevation > 0);
  assert.equal(s.storey, 0);
  const copy = reload(s),
    continued = new Simulation(copy);
  for (let i = 0; i < 30; i++) {
    sim.tick(0.05, idle);
    continued.tick(0.05, idle);
  }
  assert.deepEqual(copy, s);
  assert.equal(s.storey, 1);
  assert.equal(s.stairJourney, null);
  assert(distance(s.hero, p) < 0.5);
  assert(continued.climb());
  for (let i = 0; i < 30; i++) continued.tick(0.05, idle);
  assert.equal(copy.storey, 0);
  assert.equal(copy.stairJourney, null);
});

test("large simultaneous worker searches are spread across ticks", () => {
  const s = rich();
  disk({ x: 0, z: 0 }, 25, (x, z) => s.seen.add(key({ x, z })));
  s.stock = { wood: 0, food: 0, stone: 0 };
  for (let x = -12; x <= 12; x += 6)
    for (let z = -13; z <= -7; z += 6) {
      s.sites.push({ id: "hall", x, z, level: 2 });
      for (let i = 0; i < 3; i++)
        s.hands.push({
          ...hand(s.sites.length - 1, { x, z: z + 1.55 }),
          id: i === 2 ? "mason" : "forester",
        });
    }
  const started = () => s.hands.filter((h) => h.target).length;
  automate(s, 1 / 30);
  assert(started() <= balance.workerPlansPerTick);
  for (let i = 0; i < 30; i++) automate(s, 1 / 30);
  assert.equal(started(), s.hands.length);
});

test("safe routes avoid squeezing across an unexplored diagonal corner", () => {
  const s = rich();
  const a = { x: 0, z: 2 },
    b = { x: 1, z: 3 };
  s.seen.delete("1,2");
  assert(!clearSegment(s, a, b));
  const path = route(s, a, b, 0);
  assert(path?.length);
  for (let i = 0; i < path.length; i++)
    assert(clearSegment(s, i ? path[i - 1] : a, path[i]));
  const sim = new Simulation(s);
  sim.path = path;
  for (let i = 0; i < 100 && sim.path.length; i++) sim.tick(0.05, idle);
  assert.deepEqual(s.hero, b);
});
