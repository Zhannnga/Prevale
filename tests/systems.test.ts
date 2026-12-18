import { test } from "node:test";
import assert from "node:assert/strict";
import { create, type Game } from "../src/state";
import { decode, saveVersion } from "../src/persistence";
import { appoint, enlist, placeWork } from "../src/company";
import { policy } from "../src/relations";
import { field, landmarks } from "../src/chapter";
import { companions, frontier } from "../src/frontier";
import { Simulation } from "../src/simulation";
import { overview } from "../src/opportunities";
import { drawer } from "../src/ui";
import { price } from "../src/economy";
import { resource, quantity, take, recover } from "../src/ecology";
import { encounter } from "../src/distribution";
import { distance, key, point } from "../src/world";
import { open, route } from "../src/navigation";
import { send, travel } from "../src/exploration";
import { resolve, approachFind, trade, tradeYield } from "../src/settlement";

const reload = (s: Game) =>
  decode(JSON.stringify({ ...s, seen: [...s.seen], version: saveVersion }));
function fixture(seed = 17, difficulty = "standard") {
  const s = create(seed, difficulty);
  s.stock = { wood: 5000, food: 5000, stone: 5000 };
  s.scout = 2;
  return s;
}
function finish(s: Game) {
  for (let i = 0; i < 100 && s.trip; i++) travel(s, 1, () => {});
  assert(!s.trip);
}
function frontierOrder(s: Game, method = "", west = false) {
  const p = [...s.seen]
    .map(point)
    .filter((p) => open(s, p))
    .sort((a, b) => distance(a, s.hero) - distance(b, s.hero));
  assert(
    p.some(({ x, z }) =>
      send(s, west ? { x: x - 1, z } : { x, z: z - 1 }, method),
    ),
  );
  finish(s);
}
test("hospitality is a voluntary local alternative and cannot double recruit or spend", () => {
  for (const difficulty of ["gentle", "standard", "hard"]) {
    const s = fixture(17, difficulty);
    s.finds["1,2"] = "canvas";
    assert(resolve(s, "1,2", "visit"));
    assert(!enlist(s, "linn", "host"));
    s.plans = ["commons", "trail", "relay"];
    s.hero = { x: 4, z: 2 };
    assert(!enlist(s, "linn", "host"));
    s.hero = { x: 0, z: 2 };
    assert(!enlist(s, "linn", "join"));
    assert(overview(s).fresh.has("host:linn"));
    assert(drawer(s, "company", undefined, "linn").includes("host:linn"));
    const cost = price(s, companions.linn.hospitality.price);
    s.stock.food = cost.food - 1;
    const before = structuredClone(s);
    assert(!enlist(s, "linn", "host"));
    assert.deepEqual(before, s);
    s.stock.food++;
    assert(enlist(s, "linn", "host"));
    assert.equal(s.stock.food, 0);
    assert(!enlist(s, "linn", "join") && !enlist(s, "linn", "host"));
    assert.deepEqual(reload(s), s);
  }
});

test("actual field outcomes earn trust and one paid appointment changes production or trade", () => {
  let s = fixture(52, "gentle");
  s.company.oswin = { recruited: true, developed: true, uses: 2 };
  s.company.bren = { recruited: true, developed: true, uses: 2 };
  const p = { x: 1, z: 2 };
  assert(placeWork(s, "fruit", p));
  const natural = { x: 1, z: 3 };
  take(s, natural, 10);
  assert(!s.company.oswin.service);
  assert(!appoint(s, "oswin"));
  take(s, p, quantity(s, p));
  assert(!take(s, p, 1));
  recover(s, 300, new Set());
  take(s, p, quantity(s, p));
  assert.equal(s.company.oswin.service, companions.oswin.counsel!.target);
  assert(appoint(s, "oswin"));
  const old = s.nodes[key(p)].remaining;
  recover(s, 3, new Set());
  assert.equal(s.nodes[key(p)].remaining, old - 3 * frontier.nurseryRate);
  assert(!appoint(s, "oswin"));
  s.posts.push("4,2");
  const sim = new Simulation(s);
  for (let i = 0; i < 3; i++) {
    s.hero = { x: 4, z: 2 };
    s.bag = { wood: 8 };
    sim.tick(0.1, { x: -1, z: 0 });
  }
  assert.equal(s.company.bren.service, 24);
  assert(!appoint(s, "bren"));
  s.hero = { x: 0, z: 2 };
  assert(!appoint(s, "bren"));
  s.plans.push("fair");
  assert(overview(s).fresh.has("appoint:bren"));
  assert(appoint(s, "bren"));
  s = reload(s);
  assert(!policy(s, "nurseries"));
  assert(policy(s, "caravans"));
  s.hero = { x: 4, z: 2 };
  assert(!trade(s, "wood", "stone"));
  s.deliveries = field.service;
  assert(tradeYield(s) < price(s, { wood: field.tradeSize }).wood);
  const start = s.stock.stone;
  assert(trade(s, "wood", "stone"));
  assert.equal(
    s.stock.stone - start,
    field.tradeReturn + frontier.caravanGoods,
  );
  assert(!trade(s, "wood", "stone"));
});

test("guided work credits resolved sites only, persists in flight and cannot be farmed by reopening menus", () => {
  let s = fixture();
  s.company.linn = { recruited: true, developed: true, uses: 4 };
  for (let trial = 0; trial < 8 && !s.adviser; trial++) {
    frontierOrder(s, "search");
    if (!s.guided.length) continue;
    s = reload(s);
    const id = s.guided[0];
    const path = approachFind(s, id)!;
    if (path.length) s.hero = path.at(-1)!;
    const choice = Object.keys(landmarks[s.finds[id]].choices)[0];
    assert(resolve(s, id, choice));
    assert(!resolve(s, id, choice));
    assert(!s.guided.includes(id));
    s.hero = { x: 0, z: 2 };
    drawer(s, "company");
    if (s.company.linn.service === 2) assert(appoint(s, "linn"));
  }
  assert(policy(s, "maps"));
  const count = s.resolved + Object.keys(s.finds).length;
  frontierOrder(s);
  assert.equal(s.resolved + Object.keys(s.finds).length, count + 1);
});
test("a dangerous site allows retreat, preparation and one resolution", () => {
  const s = fixture();
  s.finds["1,2"] = "den";
  const old = structuredClone(s);
  assert(open(s, point("1,2")));
  assert(!resolve(s, "1,2", "watch"));
  assert(!resolve(s, "1,2", "quiet"));
  assert.deepEqual(s, old);
  s.company.oswin = { recruited: true, developed: false, uses: 0 };
  assert(resolve(s, "1,2", "watch"));
  assert(!resolve(s, "1,2", "lure"));
  assert(s.posts.includes("1,2"));
});
test("v8 migration retains a recruited party, active trip, known and resolved sites", () => {
  const s = fixture();
  s.company.oswin = { recruited: true, developed: true, uses: 4 };
  s.history = ["raft", "canvas"];
  s.finds["1,2"] = "canvas";
  s.resolved = 5;
  assert(send(s, { x: 8, z: 2 }));
  const { adviser, waiting, specialPlaces, guided, ...legacy } = s;
  const migrated = decode(
    JSON.stringify({ ...legacy, version: 8, seen: [...s.seen] }),
  );
  assert.deepEqual(migrated, { ...s, specialPlaces: ["1,2"] });
  finish(migrated);
  assert.equal(migrated.expeditions, 1);
  assert.deepEqual(reload(migrated), migrated);
});
test("48 seeded frontiers vary in order and placement, with bounded recovery and walkable approaches", () => {
  const first = new Set<string>(),
    locations = new Set<string>();
  let worst = 0;
  for (let seed = 1; seed <= 48; seed++) {
    let s = fixture(seed);
    s.plans = ["charter"];
    s.deliveries = 150;
    const west = seed % 2 === 0;
    for (let n = 0; n < 32 && Object.keys(s.company).length < 3; n++) {
      const prev = new Set(s.seen);
      frontierOrder(s, "", west);
      if (n % 4 === 0) s = reload(s);
      for (const k of s.seen) {
        if (prev.has(k)) continue;
        if (open(s, point(k)))
          assert(
            route(s, s.hero, point(k), 0),
            "disconnected survey " + seed + " " + k,
          );
        const type = s.finds[k];
        if (!type) continue;
        assert(!resource(s, point(k)));
        const path = approachFind(s, k);
        assert(path);
        if (path.length) s.hero = path.at(-1)!;
        const option = Object.keys(landmarks[type].choices)[0];
        if (
          landmarks[type].choices[option].meet &&
          !Object.keys(s.company).length
        ) {
          first.add(type);
          locations.add(k);
        }
        resolve(s, k, option);
        s.hero = { x: 0, z: 2 };
      }
    }
    assert.equal(Object.keys(s.company).length, 3, "seed " + seed);
    assert.equal(new Set(s.history).size, s.history.length);
    worst = Math.max(worst, s.expeditions);
  }
  assert(first.size >= 2);
  assert(locations.size >= 8);
  console.log("Distribution sample", first.size, locations.size, worst);
});

test("the harvest ledger continues beyond the first project for later alternatives", () => {
  const s = fixture(),
    sim = new Simulation(s);
  s.finds["1,2"] = "raft";
  assert(resolve(s, "1,2", "visit"));
  for (const k of s.seen) {
    const p = point(k);
    if (!resource(s, p) || !open(s, p)) continue;
    s.hero = p;
    sim.select(p);
    for (let i = 0; i < 4; i++) sim.tick(0.1, { x: 0, z: 0 });
    sim.stop();
    if (s.worked.length >= companions.oswin.hospitality.target) break;
  }
  s.hero = { x: 0, z: 2 };
  assert(enlist(s, "oswin", "host"));
});

test("only eligible surveys consume fallback attempts and native terrain wins placement ties", () => {
  const s = fixture(52);
  const near = { x: 3, z: 2 },
    away = { x: 0, z: 2 };
  // One candidate touches the natural outcrop. An artificial plot by the
  // other candidate cannot change the natural distribution.
  s.plants["1,2"] = "stone";
  const def = landmarks.canvas;
  assert(def.once);
  s.expeditions = 1;
  encounter(s, near, false, [near], new Set());
  assert.deepEqual(s.waiting, {});
  s.expeditions = 2;
  s.specialPlaces = [key(near), key(away)];
  for (let n = 0; n < def.rarity.limit; n++) {
    assert.notEqual(
      encounter(s, near, false, [away, near], new Set())?.id,
      "canvas",
    );
    s.expeditions++;
  }
  const resumed = reload(s);
  const found = encounter(resumed, near, false, [away, near], new Set());
  assert.equal(found?.id, "canvas");
  assert.deepEqual(found?.position, near);
  assert(!resumed.waiting.canvas);
  assert(!resumed.company.linn);
  assert(!encounter(resumed, near, false, [], new Set()));
});
