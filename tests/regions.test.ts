import test from "node:test";
import assert from "node:assert/strict";
import { create, type Game } from "../src/state";
import { offers, deal } from "../src/diplomacy";
import {
  countries,
  district,
  emptyRegions,
  frontierRules,
  esteem,
} from "../src/regions";
import { decode, saveVersion } from "../src/persistence";
import { send, travel } from "../src/exploration";
import { point, key } from "../src/world";
import { open } from "../src/navigation";
import { approachFind, resolve } from "../src/settlement";
import { drawer } from "../src/ui";
const reload = (s: Game) =>
  decode(JSON.stringify({ ...s, seen: [...s.seen], version: saveVersion }));
function run(seed: number, n = 22) {
  let s = create(seed);
  s.plans.push("charter");
  s.scout = 2;
  s.expeditions = 30;
  s.stock = { wood: 5000, stone: 5000, food: 5000 };
  for (let i = 0; i < n; i++) {
    const candidates = [...s.seen]
      .map(point)
      .filter((p) => open(s, p))
      .sort((a, b) => a.z - b.z);
    assert(candidates.some((p) => send(s, { x: p.x, z: p.z - 1 })));
    if (i % 5 === 0) s = reload(s);
    for (let j = 0; j < 200 && s.trip; j++) travel(s, 1, () => {});
    assert(!s.trip);
  }
  return s;
}
test("seeded districts stay hidden until surveyed and old worlds keep their land", () => {
  const s = create(33),
    book = drawer(s, "book");
  for (const c of Object.values(countries))
    assert(!book.includes(c.people) && !book.includes(c.land));
  const old: Record<string, unknown> = { ...s, seen: [...s.seen], version: 10 };
  for (const k of Object.keys(emptyRegions())) delete old[k];
  assert.deepEqual(decode(JSON.stringify(old)), s);
  assert.deepEqual(run(3), run(3));
});
test("single-direction travel recovers missed contacts and obstructions remain optional", () => {
  const first = new Set<string>();
  let risks = 0;
  for (let seed = 1; seed <= 16; seed++) {
    const s = run(seed, 28);
    first.add(Object.keys(s.bonds)[0]);
    assert.equal(Object.keys(s.bonds).length, 3, "seed " + seed);
    for (const b of Object.values(s.bonds)) {
      assert(district(seed, point(b.site)));
      assert(approachFind(s, b.site));
    }
    for (const [k, id] of Object.entries(s.finds)) {
      if (!id.endsWith("Risk")) continue;
      risks++;
      assert(!open(s, point(k)));
      const path = approachFind(s, k);
      assert(path, JSON.stringify({ seed, k, hero: s.hero }));
      if (path.length) s.hero = path.at(-1)!;
      const stock = s.stock;
      s.stock = { wood: 0, stone: 0, food: 0 };
      assert(!resolve(s, k, "supply"));
      assert(!resolve(s, k, "guide"));
      s.stock = stock;
      assert(resolve(s, k, "supply"));
      assert(!resolve(s, k, "supply"));
      assert(open(s, point(k)));
      assert.deepEqual(reload(s), s);
    }
  }
  assert(first.size >= 2 && risks > 0);
});
test("hospitality, finite orders, urgent exchange and switching partners are transactional", () => {
  let s = run(1, 28);
  for (const [id, b] of Object.entries(s.bonds)) {
    s.hero = { x: 0, z: 2 };
    assert(!deal(s, id, "meet"));
    s.hero = point(b.site);
    assert(deal(s, id, "meet"));
    assert(!deal(s, id, "meet"));
    const stock = s.stock;
    s.stock = { wood: 0, stone: 0, food: 0 };
    const before = structuredClone(s);
    assert(!deal(s, id, "trade"));
    assert.deepEqual(s, before);
    s.stock = stock;
    assert(deal(s, id, "trade"));
    assert(!deal(s, id, "trade"));
    assert(!deal(s, id, "host"));
    s.hero = { x: 0, z: 2 };
    assert(deal(s, id, "host"));
    assert(!deal(s, id, "host"));
    s.hero = point(b.site);
    assert(esteem(b) >= 2);
    assert(deal(s, id, "pact"));
    assert.equal(s.partner, id);
    assert(!deal(s, id, "pact"));
    s.deliveries += frontierRules.deliveries;
    assert(offers(s, id).trade.ready);
    assert(deal(s, id, "trade"));
    assert(deal(s, id, "rush"));
    const seals = s.seals;
    assert(deal(s, id, "trade"));
    assert.equal(s.seals, seals);
    assert.deepEqual(reload(s), s);
  }
  s.partner = "bogus";
  assert.throws(() => reload(s));
});
test("disruptions shift demand and a connected route persists across a courier save", () => {
  let s = run(9, 28);
  const risk = Object.values(s.finds).find((v) => v.endsWith("Risk"))!;
  const id = risk.slice(0, -4),
    other = Object.keys(s.bonds).find((k) => k !== id)!;
  for (const town of [id, other]) {
    s.hero = point(s.bonds[town].site);
    assert(deal(s, town, "meet"));
    if (town === id)
      assert.deepEqual(offers(s, id).trade.cost, countries[id].emergency);
    assert(deal(s, town, "trade"));
    assert(deal(s, town, "aid"));
  }
  for (const [k, v] of Object.entries(s.finds)) {
    if (v !== risk) continue;
    const path = approachFind(s, k)!;
    if (path.length) s.hero = path.at(-1)!;
    assert(resolve(s, k, "supply"));
  }
  assert.deepEqual(offers(s, id).trade.cost, countries[id].demand);
  assert(!deal(s, other, "load"));
  s.plans.push("exchange");
  s.hero = point(s.bonds[other].site);
  assert(deal(s, other, "load"));
  s = reload(s);
  assert(!deal(s, other, "link"));
  s.hero = point(s.bonds[id].site);
  assert(deal(s, id, "link"));
  assert(!deal(s, id, "link"));
  assert(s.posts.includes(s.bonds[other].site));
  assert.deepEqual(reload(s), s);
});

test("a paid early order survives natural renewal and pays no duplicate seal", () => {
  const s = run(1, 28),
    id = Object.keys(s.bonds)[0];
  s.hero = point(s.bonds[id].site);
  assert(deal(s, id, "meet") && deal(s, id, "trade") && deal(s, id, "rush"));
  s.expeditions += frontierRules.renewal;
  const next = reload(s);
  assert(deal(next, id, "trade"));
  assert(next.bonds[id].rushed);
  const seals = next.seals;
  assert(deal(next, id, "trade"));
  assert.equal(next.seals, seals);
  assert(!deal(next, id, "trade"));
});

test("equipped harvesters get a single local salvage premium on matching terrain", () => {
  for (const seed of [12, 52, 99]) {
    const s = create(seed);
    const k = "0,-16";
    const type = countries[district(seed, point(k))].staple;
    const [site, action, tool] =
      type === "wood"
        ? ["grove", "logs", "socketAxe"]
        : type === "food"
          ? ["orchard", "pick", "socketHook"]
          : ["slide", "break", "socketPick"];
    s.stock.food = 50;
    s.seen.add(k);
    s.hero = point(k);
    s.finds[k] = site;
    const basic = structuredClone(s);
    s.gear[type] = tool;
    assert(
      drawer(s, "book").includes(
        "extra " + (type === "wood" ? "timber" : type),
      ),
    );
    assert(resolve(basic, k, action) && resolve(s, k, action));
    assert.equal(s.stock[type] - basic.stock[type], frontierRules.salvageBonus);
    assert(!resolve(s, k, action));
  }
});
