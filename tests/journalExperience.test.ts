import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/state";
import { drawer } from "../src/ui";
import { storageLimit } from "../src/workers";
import { decode, saveVersion } from "../src/persistence";
import { locationName, settlementName } from "../src/locationNames";
import { knownResources } from "../src/inventory";
import { knownWorker, workerRequirements } from "../src/handbook";
import { companions } from "../src/frontier";
import { workers, buildings, resources } from "../src/content";
import { key } from "../src/world";

test("inventory reports backpack and automation separately and keeps hidden resources hidden", () => {
  const s = create(42),
    limit = storageLimit(s);
  assert.deepEqual(knownResources(s), ["wood", "stone", "food"]);
  assert(!drawer(s, "inventory").includes(resources.ore.label));
  s.stock.wood = limit + 30;
  s.bag = { food: 4 };
  const before = structuredClone(s),
    html = drawer(s, "inventory");
  assert(html.includes("4/10"));
  assert(html.includes("30 above target"));
  assert(html.includes("Manual deposits"));
  assert.deepEqual(s, before);
});
test("handbook reveals known professions and identifies an unmet recruitment condition", () => {
  const s = create(42);
  assert(!drawer(s, "handbook").includes(workers.mason.name));
  assert(!drawer(s, "handbook").includes(buildings.forge.name));
  s.sites[0].level = 2;
  assert(knownWorker(s, "forester"));
  assert(
    workerRequirements(s, "forester", 0).includes("Improve a gathering tool"),
  );
  assert(!knownWorker(s, "mason"));
  assert(!drawer(s, "handbook").includes(workers.mason.name));
  const before = structuredClone(s);
  drawer(s, "book");
  drawer(s, "handbook");
  drawer(s, "settlement");
  assert.deepEqual(s, before);
});
test("location labels are stable with discovery order and save reconstruction", () => {
  for (const seed of [12, 52, 99, 350123]) {
    const s = create(seed),
      positions = [...s.seen].slice(0, 40);
    const names = positions.map((p) => locationName(s, p, "landmark"));
    assert.equal(new Set(names).size, names.length);
    assert.equal(locationName(s, "1000,1000", "landmark"), "Uncharted ground");
    assert.equal(
      locationName(s, key(s.sites[0]), "workplace"),
      settlementName(seed),
    );
    const reopened = decode(
      JSON.stringify({
        ...s,
        version: saveVersion,
        seen: [...s.seen].reverse(),
      }),
    );
    assert.deepEqual(
      positions.map((p) => locationName(reopened, p, "landmark")),
      names,
    );
    s.posts.push(positions[0]);
    s.plans.push("trail");
    const label = locationName(s, positions[0], "post");
    const html = drawer(s, "book");
    assert(html.includes(label));
    assert(html.includes("passage:" + positions[0]));
  }
});
test("presentation requires already discovered membership and never changes world records", () => {
  const s = create(42);
  assert.equal(drawer(s, "introduction", undefined, "linn", "1,2"), "");
  s.company.linn = { recruited: false, developed: false, uses: 0 };
  const saved = structuredClone(s);
  const html = drawer(s, "introduction", undefined, "linn", "1,2");
  assert(html.includes(companions.linn.name.split(" · ")[0]));
  assert(html.includes("profile:linn"));
  assert(!html.includes(companions.oswin.name));
  assert.deepEqual(s, saved);
});
