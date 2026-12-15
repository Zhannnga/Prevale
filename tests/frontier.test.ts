import { test } from "node:test";
import assert from "node:assert/strict";
import { create, type Game } from "../src/state";
import { companions, frontierSites, techniques } from "../src/frontier";
import { available, contract, enlist, escort, placeWork } from "../src/company";
import { complete, passage, resolve } from "../src/settlement";
import { send, travel } from "../src/exploration";
import { overview, review } from "../src/opportunities";
import { key, point } from "../src/world";
import { open } from "../src/navigation";
import { drawer, hud } from "../src/ui";
import { quantity, take, recover, resource } from "../src/ecology";
import { decode, saveVersion } from "../src/persistence";
import { price } from "../src/economy";
import { survey } from "../src/content";
import { landmarks } from "../src/chapter";

const roundTrip = (s: Game) =>
  decode(JSON.stringify({ ...s, seen: [...s.seen], version: saveVersion }));
function ready() {
  const s = create(52, "hard");
  s.stock = { wood: 5000, food: 5000, stone: 5000 };
  s.scout = 1;
  return s;
}
function activate(s: Game, id: string, developed = false) {
  s.company[id] = { recruited: true, developed, uses: 0 };
}
const silent = () => {};
function finish(s: Game) {
  for (let i = 0; s.trip && i < 100; i++) travel(s, 1, silent);
  assert.equal(s.trip, null);
}

test("survey and journal cannot introduce a stranger or preview private actions", () => {
  const s = ready();
  s.finds["1,2"] = "canvas";
  s.finds["-1,2"] = "raft";
  s.finds["0,3"] = "shelter";
  const before = structuredClone(s);
  const ui = hud(s) + drawer(s, "book") + drawer(s, "company");
  assert(!ui.includes('data-id="company"'));
  for (const c of Object.values(companions)) assert(!ui.includes(c.name));
  for (const t of Object.values(techniques)) assert(!ui.includes(t.name));
  for (const id of Object.keys(companions)) assert(!enlist(s, id, "join"));
  assert(!send(s, { x: 8, z: 2 }, "ridge"));
  assert(!placeWork(s, "fruit", { x: 1, z: 3 }));
  assert(!escort(s, "escort"));
  assert.deepEqual(s, before);
  assert(resolve(s, "1,2", "visit"));
  assert(!resolve(s, "1,2", "visit"));
  assert(hud(s).includes('data-id="company"'));
  assert(drawer(s, "company").includes(companions.linn.name));
  assert(!drawer(s, "company").includes(companions.oswin.name));
  assert(!enlist(s, "linn", "join"));
  review(s);
  s.resolved = 4;
  assert(overview(s).fresh.has("join:linn"));
  assert(drawer(s, "book").includes("go:company:join:linn"));
  const cost = price(s, contract(s, "linn")!.price);
  s.stock.stone = cost.stone - 1;
  const old = structuredClone(s);
  assert(!enlist(s, "linn", "join"));
  assert.deepEqual(s, old);
  s.stock.stone++;
  assert(enlist(s, "linn", "join"));
  assert.equal(s.stock.stone, 0);
  assert(!enlist(s, "linn", "join"));
  assert(!enlist(s, "linn", "develop"));
  assert(!available(s, "search"));
  assert.equal(s.hands.length, 0);
  assert.deepEqual(roundTrip(s), s);
});

test("directed and broad surveys charge once, stay contiguous and resume both legs", () => {
  const s = ready(),
    p = { x: 8, z: 2 };
  activate(s, "linn");
  const old = s.stock.food;
  assert(!send(s, { x: 400, z: 2 }, "ridge"));
  assert(!send(s, p, "search"));
  assert(send(s, p, "ridge"));
  assert(!send(s, p, "ridge"));
  const copy = roundTrip(s);
  assert(!copy.seen.has(key(p)));
  for (let i = 0; i < 100 && !copy.trip?.returning; i++)
    travel(copy, 1, silent);
  assert(copy.trip?.returning);
  assert.equal(copy.company.linn.uses, 1);
  assert.equal(copy.stock.food, old - price(s, techniques.ridge.cost).food);
  const back = roundTrip(copy);
  finish(s);
  finish(back);
  assert.deepEqual(s, back);
  const mode = techniques.ridge;
  assert(mode.kind === "survey");
  for (let i = 0; i < survey.counts[0] + mode.extra; i++)
    assert(s.seen.has(key({ x: 8 + i, z: 2 })));
  assert(!s.seen.has("8,3"));
  assert(!s.seen.has("13,2"));
  s.company.linn.developed = true;
  const prev = new Set(s.seen),
    count = Object.keys(s.finds).length;
  assert(send(s, { x: 0, z: -6 }, "search"));
  finish(s);
  assert.equal(Object.keys(s.finds).length, count + 1);
  for (const k of s.seen) {
    if (prev.has(k)) continue;
    const { x, z } = point(k);
    assert(
      [
        { x: x + 1, z },
        { x: x - 1, z },
        { x, z: z + 1 },
        { x, z: z - 1 },
      ].some((q) => prev.has(key(q)) && open(s, q)),
    );
    prev.add(k);
  }
});

test("fieldwork respects terrain, limited capacity, ecology, development and travel rules", () => {
  const s = ready();
  activate(s, "oswin");
  activate(s, "bren");
  const p = { x: 1, z: 2 },
    q = { x: -1, z: 2 };
  assert(!placeWork(s, "fruit", { x: 30, z: 2 }));
  assert(!placeWork(s, "fruit", { x: 1, z: 3 }));
  assert(!placeWork(s, "coppice", p));
  s.finds[key(p)] = "tower";
  assert(!placeWork(s, "wayhouse", p));
  delete s.finds[key(p)];
  assert(placeWork(s, "fruit", p));
  assert(!placeWork(s, "wayhouse", p));
  assert.equal(resource(s, p), "food");
  take(s, p, quantity(s, p));
  assert.equal(quantity(s, p), 0);
  const restored = roundTrip(s);
  assert.deepEqual(restored, s);
  recover(restored, 10000, new Set());
  assert(quantity(restored, p) > 0);
  assert(placeWork(s, "fruit", q));
  assert(!enlist(s, "oswin", "develop"));
  s.sites[0].level = 2;
  s.sites.push({ id: "shed", level: 2, x: 4, z: -2 });
  assert(enlist(s, "oswin", "develop"));
  assert(!enlist(s, "oswin", "develop"));
  s.hero = { x: 3, z: 3 };
  for (const k of ["-2,2", "-2,-2", "2,-2", "3,2"]) {
    s.hero = point(k);
    assert(placeWork(s, "coppice", s.hero), k);
  }
  s.hero = { x: 3, z: 3 };
  assert(!placeWork(s, "fruit", { x: 2, z: 2 }));
  assert(placeWork(s, "wayhouse", { x: 2, z: 2 }));
  assert(!escort(s, "escort"));
  s.company.bren.developed = true;
  s.bag = { wood: 1 };
  assert(!escort(s, "escort"));
  s.bag = {};
  assert(escort(s, "escort"));
  assert.deepEqual(s.hero, { x: 0, z: 2 });
  assert(!escort(s, "escort"));
  assert.deepEqual(roundTrip(s), s);
});

test("locked investigations can be revisited and the road project needs both branches", () => {
  let s = ready();
  const id = "1,2";
  s.finds[id] = "ford";
  assert(!resolve(s, id, "drain"));
  review(s);
  s = roundTrip(s);
  activate(s, "oswin", true);
  assert(drawer(s, "book").includes("Ready to revisit"));
  assert(resolve(s, id, "drain"));
  s.finds[id] = "dial";
  s.seen.delete("2,2");
  assert(!resolve(s, id, "read"));
  assert(!resolve(s, id, "align"));
  assert(!drawer(s, "book").includes("Linn"));
  s.seen.add("2,2");
  assert(resolve(s, id, "align"));
  s.finds[id] = "gate";
  assert(!resolve(s, id, "restore"));
  s.plans.push("trail", "charter");
  assert(!resolve(s, id, "restore"));
  activate(s, "bren");
  assert(resolve(s, id, "restore"));
  assert.equal(s.records, 3);
  assert(!complete(s, "roads"));
  s.posts.push("4,2");
  assert(passage(s, "4,2"));
  assert(!passage(s, id));
  s.company.bren.developed = true;
  assert(complete(s, "roads"));
  assert(passage(s, id));
  assert.deepEqual(roundTrip(s), s);
});

test("seeded placement uses surveyed clear land, has no duplicate unique sites and survives reloads", () => {
  function run(seed: number, reload: boolean) {
    let s = ready();
    s.seed = seed;
    const log: string[] = [];
    for (let i = 0; i < 24; i++) {
      const seen = new Set(s.seen);
      assert(
        [...s.seen]
          .map(point)
          .filter((p) => open(s, p))
          .some((p) => send(s, { ...p, z: p.z - 1 })),
      );
      if (reload) s = roundTrip(s);
      finish(s);
      for (const [k, id] of Object.entries(s.finds)) {
        if (seen.has(k)) continue;
        assert(s.seen.has(k) && !resource(s, point(k)));
        if (landmarks[id].once) assert(!log.includes(id));
        log.push(id);
      }
    }
    assert(log.includes("canvas"));
    assert(!log.includes("shelter"));
    assert(!log.includes("gate"));
    assert(!Object.keys(s.company).length);
    assert.equal(new Set(s.history).size, s.history.length);
    for (const id of s.history) assert(frontierSites[id].once);
    return log;
  }
  const a = run(52, false);
  assert.deepEqual(a, run(52, true));
  assert.notDeepEqual(a, run(12, true));
});

test("real v7 save defaults preserve an active order, old sites, stock and achievements", () => {
  const s = ready();
  s.expeditions = 14;
  s.resolved = 9;
  s.finds["1,2"] = "orchard";
  s.plans.push("trail");
  s.gear.wood = "ironAxe";
  review(s);
  assert(send(s, { x: 8, z: 2 }));
  const { company, history, recent, records, lastSpecial, ...old } = s;
  const migrated = decode(
    JSON.stringify({ ...old, version: 7, seen: [...s.seen] }),
  );
  assert.deepEqual(migrated, s);
  finish(migrated);
  assert.equal(migrated.finds["1,2"], "orchard");
  assert.deepEqual(migrated.stock, s.stock);
  assert.equal(migrated.expeditions, 15);
  assert.deepEqual(roundTrip(migrated), migrated);
  assert.throws(() =>
    decode(
      JSON.stringify({
        ...migrated,
        version: saveVersion,
        seen: [...migrated.seen],
        company: { linn: { recruited: false, developed: true, uses: 2 } },
      }),
    ),
  );
});
