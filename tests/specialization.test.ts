import assert from "node:assert/strict";
import test from "node:test";
import { create } from "../src/state";
import { buy, bonus } from "../src/progression";
import { decode, saveVersion } from "../src/persistence";
import { skills, balance, harvest } from "../src/content";
import { skillTree } from "../src/skillTree";
import { marketAccess, passage } from "../src/settlement";
import { Simulation } from "../src/simulation";
import { patch, quantity } from "../src/ecology";

test("personal branches open with development and preserve earlier purchases", () => {
  const s = create(53);
  s.stock = { food: 5000, wood: 5000, stone: 5000 };
  for (const id of [
    "stride",
    "stride2",
    "packing",
    "packing2",
    "rhythm",
    "rhythm2",
  ])
    assert(buy(s, id));
  assert(!buy(s, "stride3"));
  assert(!skillTree(s).includes(skills.stride3.name));
  s.plans.push("charter");
  assert(!buy(s, "roadStep"));
  for (const id of ["stride3", "packing3", "rhythm3", "roadStep", "tending"])
    assert(buy(s, id), id);
  assert(!buy(s, "portage"));
  s.plans.push("trail", "fair", "supplyGuild");
  assert(buy(s, "portage"));
  assert(!skillTree(s).includes(skills.homeward.name));
  s.company.linn = { recruited: true, developed: true, uses: 4 };
  s.bonds.fen = {
    site: "0,-14",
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
  s.seen.add("0,-14");
  s.finds["0,-14"] = "fen";
  s.sites.push({ id: "inn", level: 1, x: 5, z: 4 });
  s.hero = { x: 5, z: 5 };
  assert(!marketAccess(s));
  for (const id of ["innTrade", "homeward", "localLore"])
    assert(buy(s, id), id);
  assert(marketAccess(s));
  assert.equal(bonus(s, "gather"), balance.maxGather);
  s.bag = { wood: 7 };
  assert(!passage(s, "home"));
  s.bag = { wood: 6 };
  assert(passage(s, "home"));
  assert.equal(s.bag.wood, 6);
  const loaded = decode(
    JSON.stringify({ ...s, version: saveVersion, seen: [...s.seen] }),
  );
  assert.deepEqual(loaded.owned, s.owned);
  for (const id in skills) assert(!buy(loaded, id));
});
test("tending speeds focus without creating goods", () => {
  const s = create(26),
    sim = new Simulation(s),
    p = { x: 1, z: 2 };
  s.hero = { x: 0, z: 2 };
  s.plants["1,2"] = "food";
  s.owned.push("tending");
  sim.target = p;
  const n = quantity(s, p);
  for (let i = 0; i < 100 && !sim.impact; i++) sim.tick(0.05, { x: 0, z: 0 });
  assert.equal(s.focus, Math.min(harvest.focus, patch(s, p)!.charge + 1));
  assert.equal(n - quantity(s, p), s.bag.food);
});
