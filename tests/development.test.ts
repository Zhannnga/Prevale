import assert from "node:assert/strict";
import test from "node:test";
import { create, Game } from "../src/state";
import {
  buildings,
  equipment,
  lines,
  workers,
  upgrades,
  balance,
  survey,
} from "../src/content";
import { milestones, projects, landmarks, stages } from "../src/chapter";
import { achieved, benefit, development, metrics } from "../src/development";
import { opportunities, overview, review } from "../src/opportunities";
import { drawer } from "../src/ui";
import { buy, craft, unlocked } from "../src/progression";
import { build, improve } from "../src/construction";
import { hire, storageLimit, train } from "../src/workers";
import { complete } from "../src/settlement";
import { decode, saveVersion } from "../src/persistence";
import { recruit, send, travel } from "../src/exploration";
import { take } from "../src/ecology";
function rich() {
  const s = create(52);
  s.stock = { food: 5000, stone: 5000, wood: 5000 };
  return s;
}
function links(s: Game) {
  const journal = drawer(s, "book");
  for (const a of opportunities(s)) {
    assert(journal.includes('data-id="go:' + a.page + ":" + a.action + '"'));
    assert(drawer(s, a.page).includes('data-id="' + a.action + '"'), a.action);
  }
}
test("journal reads are pure, use difficulty prices and never preview locked branches", () => {
  const s = create(12, "hard"),
    original = structuredClone(s);
  const book = drawer(s, "book");
  assert(
    book.includes(
      "3/" + Math.ceil(equipment.broadAxe.price.wood * 1.35) + " Timber",
    ),
  );
  for (const r of [
    ...Object.values(landmarks),
    ...Object.values(workers),
    buildings.hall,
    buildings.lodge,
    upgrades.rhythm2,
    ...stages.slice(1),
    ...Object.values(projects).slice(1),
  ])
    assert(!book.includes(r.name), r.name);
  assert(!book.includes(milestones.fieldwork.task));
  s.expeditions = 1;
  assert(!drawer(s, "book").includes(milestones.fieldwork.task));
  s.expeditions = 0;
  for (const ids of Object.values(lines))
    for (const id of ids.slice(2)) assert(!book.includes(equipment[id].name));
  assert(!book.includes("Explorer") && !book.includes("Recruit explorer"));
  links(s);
  assert.deepEqual(s, original);
});
test("multiple orders of investment earn the same development benefit, never twice", () => {
  for (const personal of [true, false]) {
    const s = rich();
    const before = storageLimit(s);
    assert(improve(s, 0));
    if (personal) assert(craft(s, "food", "sickle"));
    else assert(build(s, "shed", { x: 4, z: -2 }));
    assert.equal(development(s), stages[0]);
    assert(buy(s, "stride"));
    assert.equal(development(s), stages[1]);
    assert.equal(
      storageLimit(s),
      before + stages[1].storage + (personal ? 0 : buildings.shed.storage![0]),
    );
    const limit = storageLimit(s);
    review(s);
    assert.equal(overview(s).fresh.size, 0);
    assert(buy(s, "stride2"));
    assert.equal(storageLimit(s), limit);
    assert(!buy(s, "stride2"));
    links(s);
  }
});
test("journal announcements survive a round trip with a working crew and expedition", () => {
  const s = rich();
  review(s);
  assert(craft(s, "wood", "broadAxe"));
  assert(overview(s).fresh.has("earned:tools"));
  assert(overview(s).fresh.has("craft:wood:socketAxe"));
  assert(improve(s, 0) && hire(s, "forester", 0));
  assert(craft(s, "pack", "basket"));
  s.effort = survey.effort;
  assert(recruit(s) && send(s, { x: 8, z: 2 }));
  take(s, { x: 1, z: 3 }, 4);
  travel(s, 0.1, () => {});
  review(s);
  assert(train(s, 0));
  const migrated = decode(
    JSON.stringify({
      ...s,
      version: 6,
      reviewed: undefined,
      seen: [...s.seen],
    }),
  );
  assert.deepEqual(migrated, { ...s, reviewed: [] });
  assert.equal(development(migrated), development(s));
  const restored = decode(
    JSON.stringify({ ...s, version: 7, seen: [...s.seen] }),
  );
  assert.deepEqual(restored, s);
  assert(overview(restored).fresh.has("outfit:0"));
  assert(!overview(restored).fresh.has("earned:tools"));
  links(restored);
  assert.throws(() =>
    decode(JSON.stringify({ ...s, version: saveVersion + 1, seen: [...s.seen] })),
  );
});
test("diverse development can replace repeated manual labour but cannot skip infrastructure", () => {
  const s = rich();
  for (const id of ["stride", "stride2", "packing", "packing2"])
    assert(buy(s, id));
  for (const id of ["broadAxe", "socketAxe"]) assert(craft(s, "wood", id));
  assert(
    craft(s, "pack", "basket") &&
      craft(s, "pack", "satchel") &&
      craft(s, "food", "sickle"),
  );
  assert(improve(s, 0) && hire(s, "forester", 0));
  assert(!unlocked(s, buildings.hall));
  s.deliveries = milestones.deliveries.target;
  assert.equal(development(s).id, "village");
  assert(!unlocked(s, buildings.hall));
  assert(build(s, "shed", { x: 4, z: -2 }));
  assert.equal(s.effort, 0);
  assert(build(s, "hall", { x: -4, z: -2 }));
  assert(!complete(s, "charter"));
  links(s);
});
test("an alternative development route still requires exploration and trained workers", () => {
  const s = rich();
  s.effort = balance.hallEffort;
  assert(
    improve(s, 0) &&
      build(s, "shed", { x: 4, z: -2 }) &&
      build(s, "hall", { x: -4, z: -2 }),
  );
  assert(
    craft(s, "pack", "basket") &&
      craft(s, "pack", "satchel") &&
      buy(s, "paths"),
  );
  assert(hire(s, "forester", 2) && train(s, 0));
  s.deliveries = 100;
  assert(improve(s, 1) && complete(s, "quarters"));
  for (const id of ["stride", "stride2", "packing", "packing2"])
    assert(buy(s, id));
  assert(!improve(s, 2));
  s.expeditions = 4;
  assert(improve(s, 2));
  s.resolved = 4;
  assert(complete(s, "guild"));
  assert(unlocked(s, projects.charter) && !complete(s, "charter"));
  assert(hire(s, "mason", 2) && train(s, 1));
  const before = structuredClone(s.stock);
  s.stock.food = 0;
  assert(!complete(s, "charter"));
  assert.equal(s.stock.wood, before.wood);
  s.stock.food = before.food;
  assert(complete(s, "charter"));
  assert(!complete(s, "charter"));
  assert.equal(s.trades, 0);
  assert(achieved(s, "township"));
  assert(drawer(s, "book").includes("Continue building"));
  assert.equal(benefit(s, "workplaces"), 1);
  links(s);
});
test("travel bonuses apply to actual routes without revealing extra terrain", () => {
  const s = rich();
  s.scout = 1;
  s.expeditions = 4;
  assert(send(s, { x: 8, z: 2 }));
  const t = structuredClone(s);
  assert(complete(t, "trail"));
  const boosted = structuredClone(t);
  boosted.owned.push("paths");
  for (const game of [s, t, boosted]) travel(game, 0.1, () => {});
  const distance = (g: Game) =>
    Math.hypot(g.trip!.x - g.hero.x, g.trip!.z - g.hero.z);
  assert(distance(s) < distance(t) && distance(t) < distance(boosted));
  assert.deepEqual(boosted.seen, s.seen);
});
test("development definitions reference real, distinct milestones", () => {
  for (const stage of stages) {
    assert(
      new Set(stage.goals).size === stage.goals.length &&
        stage.required <= stage.goals.length,
    );
    for (const id of stage.goals) assert(milestones[id]);
  }
  for (const m of Object.values(milestones))
    assert(m.target > 0 && metrics[m.metric]);
  for (const p of Object.values(projects))
    assert(p.target > 0 && metrics[p.progress]);
});
