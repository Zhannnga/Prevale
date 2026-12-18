import assert from "node:assert/strict";
import test from "node:test";
import { create, type Game } from "../src/state";
import { decode, saveVersion } from "../src/persistence";
import { advance, decree, light, found, watchSite } from "../src/civilization";
import {
  works,
  vows,
  emptyChronicle,
  activeMandate,
} from "../src/undertakings";
import { development } from "../src/development";
import { drawer } from "../src/ui";
import { send } from "../src/exploration";
import { passage } from "../src/settlement";
import { offers } from "../src/diplomacy";
import { atWorkplace } from "../src/industry";
import { assemble, clearLot, brush } from "../src/assembly";
import { point, key } from "../src/world";

const reload = (s: Game) =>
  decode(JSON.stringify({ ...s, version: saveVersion, seen: [...s.seen] }));
function fixture() {
  const s = create(42, "hard");
  s.scout = 2;
  s.stock = { wood: 5000, stone: 5000, food: 5000, brick: 100, iron: 100 };
  s.plans.push("charter", "supplyGuild");
  s.company.linn = { recruited: true, developed: true, uses: 4 };
  for (const [id, site] of [
    ["fen", "0,-14"],
    ["weald", "1,-14"],
  ]) {
    s.seen.add(site);
    s.finds[site] = id;
    s.bonds[id] = {
      site,
      welcomed: true,
      signed: true,
      helped: true,
      hosted: true,
      rescued: false,
      linked: false,
      trades: 1,
      order: 0,
      delivered: 0,
      rushed: false,
    };
  }
  s.partner = "fen";
  return s;
}
function done(s: Game, id: string) {
  s.works[id] = {
    steps: works[id].steps.map((step) => Object.keys(step.options)[0]),
    baseline: {},
  };
}
test("v12 migration credits prior work, preserves fog and trips, and hides unearned chapters", () => {
  const s = fixture();
  assert(send(s, { x: 8, z: 2 }));
  const old: Record<string, unknown> = { ...s, version: 12, seen: [...s.seen] };
  for (const id of Object.keys(emptyChronicle())) delete old[id];
  assert.deepEqual(decode(JSON.stringify(old)), s);
  const book = drawer(s, "book");
  assert(book.includes(works.court.name));
  assert(!book.includes(works.fen.name));
  assert(!book.includes(vows.paths.name));
  assert(!advance(s, "fen", 0, "pledge"));
  assert(!light(s, "fen", "guild") && !found(s, "paths"));
  s.company.linn.developed = false;
  assert.equal(development(s).id, "town");
  assert(!drawer(s, "book").includes(works.court.name));
  assert(!advance(s, "court", 0, "guests"));
});
test("fresh credit, payment, location and stale commands stay guarded across saves", () => {
  let s = fixture();
  s.resolved = 30;
  s.stock.food = 120;
  const before = structuredClone(s);
  assert(!advance(s, "court", 0, "guests"));
  assert.deepEqual(s, before);
  s.stock.food = 500;
  assert(advance(s, "court", 0, "guests"));
  assert.equal(s.stock.food, 378);
  assert(!advance(s, "court", 0, "guests"));
  s = reload(s);
  s.hero = point(s.bonds.fen.site);
  assert(!advance(s, "court", 1, "field"));
  s.resolved += 4;
  assert(advance(s, "court", 1, "field"));
  assert(!advance(s, "court", 2, "oaths"));
  s.hero = { x: 0, z: 2 };
  assert(advance(s, "court", 2, "oaths"));
  assert(activeMandate(s, "court"));
  s.expeditions = 2;
  s.hero = point(s.bonds.fen.site);
  assert(offers(s, "fen").trade.ready);
  assert.deepEqual(reload(s), s);
});
test("switching specializations changes real services, and a paid expedition keeps its coverage", () => {
  const s = fixture();
  for (const id of ["atlas", "roadsmen", "foundry"]) done(s, id);
  s.posts.push("1,2");
  assert(decree(s, "roadsmen"));
  s.bag = { food: 5 };
  assert(passage(s, "1,2"));
  assert(decree(s, "atlas"));
  assert(!passage(s, "home"));
  assert(send(s, { x: 8, z: 2 }));
  assert(!decree(s, "foundry"));
  assert.equal(reload(s).trip?.atlas, true);
  const other = fixture();
  done(other, "foundry");
  other.sites.push({ id: "forge", level: 1, x: 4, z: -2 });
  other.hands.push({
    id: "smelter",
    level: 2,
    x: 4,
    z: 0,
    work: 0,
    load: 0,
    rest: 0,
    base: 1,
    kit: false,
  });
  assert(!atWorkplace(other, 1));
  assert(decree(other, "foundry"));
  assert(atWorkplace(other, 1));
});
test("watch posts respect fog, spacing, costs and identity across reloads", () => {
  const s = fixture();
  for (const id of ["atlas", "roadsmen", "foundry"]) done(s, id);
  assert(advance({ ...s, hero: point(s.bonds.fen.site) }, "fen", 0, "pledge"));
  s.expeditions = 7;
  s.hero = point(s.bonds.fen.site);
  assert(advance(s, "fen", 1, "pilots"));
  assert(!watchSite(s, "0,-14"));
  assert(!watchSite(s, "0,-20"));
  assert(!advance(s, "fen", 2, "stall"));
  const site = "0,-20";
  s.seen.add(site);
  s.posts.push(site);
  s.hero = point(site);
  const before = s.stock.wood;
  assert(advance(s, "fen", 2, "stall"));
  assert.equal(s.stock.wood, before - Math.ceil(44 * 1.35));
  assert.equal(s.posts.length, 1);
  s.seen.add("1,-20");
  assert(!watchSite(s, "1,-20"));
  assert(offers(s, "weald").trade.ready);
  assert.deepEqual(reload(s), s);
  s.relay = ["fen"];
  assert.throws(() => reload(s));
  s.relay = [];
  delete s.watches.fen;
  assert.throws(() => reload(s));
});

test("regional building alternatives require a real nearby structure and full trust at handover", () => {
  for (const id of ["fen", "weald", "crags"]) {
    let s = fixture();
    if (id === "crags") {
      s.bonds.crags = s.bonds.weald;
      delete s.bonds.weald;
      s.finds[s.bonds.crags.site] = id;
    }
    s.sites.push(
      { id: "shed", x: -4, z: -2, level: 1 },
      { id: "hall", x: 4, z: -2, level: 1 },
    );
    for (const work of ["atlas", "roadsmen", "foundry"]) done(s, work);
    s.hero = point(s.bonds[id].site);
    const [option, trial] = Object.entries(works[id].steps[1].options).find(
      ([, t]) => t.shelter,
    )!;
    assert(advance(s, id, 0, "pledge"));
    const empty = structuredClone(s);
    assert(!advance(s, id, 1, option));
    assert.deepEqual(s, empty);
    for (let x = -4; x <= 4; x++)
      for (let z = -20; z < -5; z++) s.seen.add(key({ x, z }));
    const lot = [1, 2, 3, 4, 5]
      .map((offset) => ({ x: s.hero.x, z: s.hero.z - offset }))
      .find((p) => clearLot(s, p))!;
    assert(lot);
    for (const part of ["foundation", ...trial.shelter!]) {
      assert.equal(assemble(s, { ...brush(), id: part }, lot), "");
    }
    s = reload(s);
    s.bonds[id].hosted = false;
    assert(!advance(s, id, 1, option));
    s.bonds[id].hosted = true;
    assert(advance(s, id, 1, option));
    assert(!advance(s, id, 1, option));
    assert.deepEqual(reload(s), s);
  }
});
