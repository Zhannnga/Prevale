import assert from "node:assert/strict";
import test from "node:test";
import { expansionSites, newCompany } from "../src/expansion";
import { create, type Game } from "../src/state";
import { contract, enlist, available, placeWork } from "../src/company";
import { resolve, siteChoice } from "../src/settlement";
import { open } from "../src/navigation";
import { encounter, expandedEncounter } from "../src/distribution";
import { frontier } from "../src/frontier";
import { landmarks } from "../src/chapter";
import { frontierRules } from "../src/regions";
import { decode, saveVersion } from "../src/persistence";
import { drawer } from "../src/ui";
import { key } from "../src/world";
import { offers } from "../src/diplomacy";

const reload = (s: Game) =>
  decode(JSON.stringify({ ...s, seen: [...s.seen], version: saveVersion }));
function prepared(seed = 32) {
  const s = create(seed);
  s.stock = { wood: 5000, stone: 5000, food: 5000 };
  s.plans = [
    "commons",
    "relay",
    "trail",
    "fair",
    "guild",
    "festival",
    "charter",
    "roads",
    "exchange",
  ];
  s.expeditions = 35;
  s.deliveries = 160;
  s.records = 3;
  s.resolved = 12;
  s.sites.push(
    { id: "shed", x: 4, z: -2, level: 2 },
    { id: "hall", x: -4, z: -2, level: 2 },
    { id: "inn", x: 0, z: -6, level: 1 },
  );
  s.hands.push(
    ...[1, 2].map((base) => ({
      id: base === 1 ? "gleaner" : "forester",
      base,
      x: s.sites[base].x,
      z: 0,
      level: 2,
      kit: true,
      load: 0,
      rest: 0,
      work: 0,
    })),
  );
  s.company.linn = { recruited: true, developed: true, uses: 3 };
  s.company.oswin = { recruited: true, developed: true, uses: 3 };
  for (const [id, k] of [
    ["fen", "0,-12"],
    ["weald", "0,-13"],
  ]) {
    s.seen.add(k);
    s.finds[k] = id;
    s.posts.push(k);
    s.bonds[id] = {
      site: k,
      welcomed: true,
      hosted: true,
      helped: false,
      rescued: false,
      trades: 1,
      rushed: false,
      order: 0,
      delivered: 0,
      signed: true,
      linked: true,
    };
  }
  for (const x of [-2, -1, 1, 2])
    s.frames[x + ",2"] = {
      "0base": { id: "path", turn: 0, paid: { stone: 2 } },
    };
  return s;
}
test("new introductions have deterministic geographic bias, bounded misses and no duplicate meetings", () => {
  const first = new Set<string>();
  for (let seed = 1; seed <= 20; seed++) {
    const run = (saveMid: boolean) => {
      let s = prepared(seed);
      const log = [];
      for (let i = 0; i < 40; i++) {
        const p = { x: i % 2, z: -14 - i };
        s.seen.add(key(p));
        const found = expandedEncounter(s, [p], new Set(), i % 2 === 0);
        if (found) log.push(found.id);
        s.expeditions++;
        if (i === 19 && saveMid) s = reload(s);
      }
      assert.equal(new Set(log).size, log.length);
      for (const [id, def] of Object.entries(expansionSites)) {
        if (Object.values(def.choices).some((o) => o.meet))
          assert(log.includes(id), id);
      }
      return log;
    };
    const a = run(false);
    assert.deepEqual(a, run(true));
    first.add(a[0]);
  }
  assert(first.size >= 3);
  const s = create(32);
  assert.equal(
    expandedEncounter(s, [{ x: 0, z: -12 }], new Set(), false),
    undefined,
  );
  for (const c of Object.values(newCompany))
    assert(
      !drawer(s, "book").includes(c.name) &&
        !drawer(s, "company").includes(c.name),
    );
});
test("all recruits support distinct paid recruitment and hospitality contracts with persistent mastery", () => {
  for (const action of ["join", "host"]) {
    for (const id of Object.keys(newCompany)) {
      const s = prepared();
      const [site] = Object.entries(expansionSites).find(
        ([, v]) => v.choices.visit?.meet === id,
      )!;
      assert(!enlist(s, id, action));
      s.finds["0,2"] = site;
      assert(resolve(s, "0,2", "visit"));
      assert(!resolve(s, "0,2", "visit"));
      assert(drawer(s, "company").includes(newCompany[id].name));
      const stock = s.stock;
      s.stock = { wood: 0, stone: 0, food: 0 };
      assert(!enlist(s, id, action));
      s.stock = stock;
      assert(enlist(s, id, action));
      assert(!enlist(s, id, action));
      assert(contract(s, id)?.ready);
      assert(enlist(s, id, "develop"));
      assert(!enlist(s, id, "develop"));
      assert.deepEqual(reload(s), s);
    }
  }
});
test("revisits, alternate resolutions, useful works and non-blocking survey placement", () => {
  let s = prepared();
  s.finds["0,2"] = "ferry";
  assert(resolve(s, "0,2", "search"));
  assert.equal(s.finds["0,2"], "landingWorks");
  assert(!resolve(s, "0,2", "search"));
  s = reload(s);
  assert(resolve(s, "0,2", "repair"));
  assert(s.posts.includes("0,2"));
  s.finds["0,3"] = "scree";
  assert(!open(s, { x: 0, z: 3 }));
  assert(!siteChoice(s, "0,3", "brace"));
  s.company.tamsin = { recruited: true, developed: false, uses: 0 };
  assert(resolve(s, "0,3", "brace"));
  assert(open(s, { x: 0, z: 3 }));
  assert.equal(s.frames["0,3"]["0base"].id, "path");
  s.company.edric = { recruited: true, developed: true, uses: 0 };
  assert(available(s, "quarry"));
  assert(placeWork(s, "quarry", { x: 1, z: 2 }) === false);
  assert(placeWork(s, "quarry", { x: 0, z: 4 }) === false);
  s.hero = { x: 1, z: 3 };
  assert(
    placeWork(s, "quarry", { x: 1, z: 4 }) ||
      placeWork(s, "quarry", { x: 2, z: 3 }),
  );
  assert.equal(s.company.edric.uses, 1);
  assert(!placeWork(s, "quarry", { x: 2, z: 4 }));
  assert.deepEqual(reload(s), s);
  const p = { x: 0, z: -15 };
  s.waiting.scree = 90;
  const found = expandedEncounter(s, [p], new Set([key(p)]), false);
  assert.notEqual(found?.id, "scree");
});
test("regional specialists make new actions available while keeping trust gates", () => {
  const s = prepared();
  s.hero = { x: 0, z: 2 };
  assert(!offers(s, "fen").trade.ready);
  s.company.nessa = { recruited: true, developed: false, uses: 0 };
  s.hero = { x: 0, z: -13 };
  assert(offers(s, "fen").trade.ready);
  s.hero = { x: 0, z: 2 };
  assert(!offers(s, "fen").trade.ready);
  s.company.nessa.developed = true;
  assert(offers(s, "fen").trade.ready);
  s.bonds.fen.hosted = false;
  s.company.ivo = { recruited: true, developed: true, uses: 0 };
  s.hero = { x: 0, z: -12 };
  assert(offers(s, "fen").host.ready);
  assert.deepEqual(offers(s, "fen").host.cost, frontierRules.lodging);
});

test("legacy and expanded companion encounters share spacing and stable save/resume odds", () => {
  const intervals: number[] = [];
  for (let seed = 1; seed <= 20; seed++) {
    const run = (reloadEach: boolean) => {
      let s = prepared(seed);
      const log: { id: string; trip: number; position: string }[] = [];
      for (let trip = 0; trip < 50; trip++) {
        const p = { x: (trip % 3) - 1, z: -15 - trip };
        const q = { x: p.x + 1, z: p.z };
        s.seen.add(key(p));
        s.seen.add(key(q));
        if (reloadEach) s = reload(s);
        const prior = encounter(s, p, true, [p, q], new Set());
        if (prior) s.finds[key(prior.position)] = prior.id;
        const expanded = expandedEncounter(
          s,
          [p, q].filter((v) => !s.finds[key(v)]),
          new Set(),
          true,
        );
        if (expanded) s.finds[key(expanded.position)] = expanded.id;
        for (const found of [prior, expanded])
          if (
            found &&
            Object.values(landmarks[found.id].choices).some((o) => o.meet)
          )
            log.push({ id: found.id, trip, position: key(found.position) });
        s.expeditions++;
      }
      return log;
    };
    const continuous = run(false),
      resumed = run(true);
    assert.deepEqual(continuous, resumed);
    assert(continuous.length > 1);
    for (let i = 1; i < continuous.length; i++) {
      const gap = continuous[i].trip - continuous[i - 1].trip;
      assert(gap >= frontier.companionSpacing);
      intervals.push(gap);
    }
    assert.equal(new Set(continuous.map((x) => x.id)).size, continuous.length);
  }
  assert(intervals.length > 60);
  console.log(
    "Discovery spacing: seeds 20, consecutive introduction gaps",
    Math.min(...intervals),
    Math.max(...intervals),
    "surveys, deterministic save/resume.",
  );
});
