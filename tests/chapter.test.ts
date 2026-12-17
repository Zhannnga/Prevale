import {
  watchSite,
  advance,
  trialStatus,
  decree,
  light,
  found,
} from "../src/civilization";
import { works, civicRules, bearers, vows } from "../src/undertakings";
import { neighbors } from "../src/distribution";
import { metrics } from "../src/development";
import { produce } from "../src/industry";
import { recipes } from "../src/content";
import { valid } from "../src/construction";
import { newCompany } from "../src/expansion";
import { offers, deal } from "../src/diplomacy";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  appoint,
  canAppoint,
  contract,
  enlist,
  placeWork,
} from "../src/company";
import { frontier as tuning, techniques } from "../src/frontier";
import { create } from "../src/state";
import { Simulation } from "../src/simulation";
import { projects, field, landmarks } from "../src/chapter";
import {
  buildings,
  equipment,
  lines,
  upgrades,
  workers,
  survey,
  Goods,
} from "../src/content";
import { build, improve } from "../src/construction";
import { tier, beds, buy, craft, unlocked } from "../src/progression";
import { point, key, distance, tile } from "../src/world";
import { quantity, resource } from "../src/ecology";
import { route, open } from "../src/navigation";
import { recruit, send, equip } from "../src/exploration";
import { offer, roomAt, loadLimit, hire, train, outfit } from "../src/workers";

import {
  complete,
  progress,
  approachFind,
  resolve,
  trade,
  bridge,
  relay,
  passage,
} from "../src/settlement";
import { decode, saveVersion } from "../src/persistence";
import { development, atStage } from "../src/development";
import { overview } from "../src/opportunities";
import { drawer } from "../src/ui";

test("isolated diagonal ground cannot strand a returning gatherer", () => {
  const s = create(52),
    a = { x: 3, z: 1 },
    b = { x: 4, z: 2 };
  s.seen = new Set([key(a), key(b)]);
  assert(!route(s, a, b, 0));
  s.seen.add("4,1");
  assert(route(s, a, b, 0));
  assert(route(s, { x: 4.2, z: 2.1 }, a, 0));
});
const idle = { x: 0, z: 0 };
test("legacy migration, one-time field choices and bounded exchanges", () => {
  const s = create(52);
  const old = { ...s, version: 5, seen: [...s.seen] };
  assert.deepEqual(decode(JSON.stringify(old)), s);
  assert(!drawer(s, "book").includes(landmarks.tower.name));
  s.stock = { wood: 1000, stone: 1000, food: 1000 };
  const k = "1,2";
  s.finds[k] = "tower";
  assert(resolve(s, k, "post"));
  assert(!resolve(s, k, "salvage"));
  assert(!passage(s, k));
  s.expeditions = 4;
  assert(complete(s, "trail"));
  assert(!complete(s, "trail"));
  assert(passage(s, k));
  assert(passage(s, "home"));
  s.plans.push("fair", "relay");
  s.deliveries = field.service;
  assert(trade(s, "wood", "food"));
  assert(!trade(s, "wood", "food"));
  s.bag = { stone: 8 };
  const before = s.stock.stone;
  assert(relay(s));
  assert(!relay(s));
  assert.equal(s.stock.stone, before + 8);
  assert.deepEqual(
    decode(JSON.stringify({ ...s, version: 6, seen: [...s.seen] })),
    s,
  );
});
test("a crossing extends navigation only on paid surveyed tiles", () => {
  const s = create(2);
  const p = [...s.seen]
    .map(point)
    .find(
      (p) => tile(s.seed, p.x, p.z).water && open(s, { ...p, z: p.z - 1 }),
    )!;
  assert(p);
  s.hero = { x: p.x, z: p.z - 1 };
  s.stock = { wood: 100, stone: 100, food: 100 };
  const seen = new Set(s.seen);
  assert(!bridge(s, p));
  s.plans.push("ferry");
  assert(!open(s, p));
  assert(!bridge(s, { x: 999, z: 0 }));
  assert(bridge(s, p));
  assert(!bridge(s, p));
  assert(route(s, s.hero, p, 0));
  const sim = new Simulation(s);
  sim.select(p);
  for (let i = 0; i < 15; i++) sim.tick(0.1, idle);
  assert.equal(key(s.hero), key(p));
  assert.deepEqual(s.seen, seen);
  s.finds[key({ ...p, z: p.z - 1 })] = "slide";
  assert(!open(s, { ...p, z: p.z - 1 }));
  assert(resolve(s, key({ ...p, z: p.z - 1 }), "break"));
  assert(open(s, { ...p, z: p.z - 1 }));
});

test("settlement progression requires independent work, field visits and trained staff", () => {
  const s = create(52);
  s.effort = 2000;
  s.stock = { wood: 5000, stone: 5000, food: 5000 };
  assert(!drawer(s, "book").includes(projects.charter.name));
  assert(!drawer(s, "build").includes(buildings.lodge.name));
  assert(
    improve(s, 0) &&
      build(s, "shed", { x: 4, z: -2 }) &&
      build(s, "hall", { x: -4, z: -2 }),
  );
  assert(hire(s, "forester", 2));
  assert(!complete(s, "fair"));
  s.deliveries = field.service * 5;
  assert(complete(s, "fair"));
  assert(!improve(s, 2));
  s.expeditions = 4;
  assert(improve(s, 2) && complete(s, "trail"));
  assert(!complete(s, "guild"));
  s.resolved = 4;
  assert(complete(s, "guild"));
  assert(drawer(s, "build").includes(buildings.lodge.name));
  const load = loadLimit(s.hands[0], s);
  assert(!complete(s, "festival"));
  for (let i = 0; i < 5; i++) assert(trade(s, "wood", "food"));
  assert(complete(s, "festival"));
  assert.equal(
    loadLimit(s.hands[0], s),
    load + projects.festival.grants!.load!,
  );
  assert(train(s, 0) && !complete(s, "charter"));
  assert(improve(s, 1) && hire(s, "mason", 2) && train(s, 1));
  const before = beds(s),
    slots = roomAt(s, 2);
  assert(complete(s, "charter"));
  assert.equal(roomAt(s, 2), slots + 1);
  assert.equal(beds(s), before + 2);
  assert(!complete(s, "charter"));
});

// Run from actual starting inventory. Each decision includes time to read, walk,
// choose a target or reconsider. No stock grants or direct milestone edits.
const strategies = (["equipment", "settlement", "frontier"] as const).flatMap(
  (focus) => [
    { focus, strikes: false, single: false },
    { focus, strikes: true, single: false },
    ...(focus === "settlement" ? [{ focus, strikes: true, single: true }] : []),
  ],
);
for (const seed of [52, 12, 99])
  for (const { focus, strikes, single } of strategies) {
    const name = `2h ${focus} ${seed} strikes=${strikes}${single ? " single workshop" : ""}`;
    test(name, async () => {
      const s = create(seed),
        sim = new Simulation(s);
      const active = [0, 0, 0, 0];
      let limit = 7200,
        time = 0,
        gather = 0,
        trips = 0,
        shortage = 0,
        visits = 0;
      const events: { at: number; kind: string }[] = [];
      function tick(seconds: number) {
        for (let i = 0; i < Math.round(seconds * 10) && time < limit; i++) {
          if (sim.target && !sim.path.length) {
            gather += 0.1;
            if (time < 7200) active[Math.floor(time / 1800)] += 0.1;
          }
          if (strikes && sim.target && !sim.path.length && sim.ready)
            sim.nearest();
          sim.tick(0.1, idle);
          time += 0.1;
        }
      }
      function walk(p: { x: number; z: number }) {
        sim.select(p);
        for (let i = 0; sim.path.length && i < 450; i++) tick(0.1);
        sim.stop();
      }
      function act(kind: string) {
        events.push({ at: time, kind });
        tick(9);
      }
      function trip(type: string) {
        trips++;
        if (focus === "frontier" && trips % 7 === 0) type = "food";
        const list = [...s.seen]
          .map(point)
          .filter(
            (p) =>
              resource(s, p) === type && quantity(s, p) && !s.finds[key(p)],
          )
          .sort((a, b) => distance(s.hero, a) - distance(s.hero, b));
        if (trips % 5 === 0) list.reverse();
        for (const p of list) {
          sim.select(p);
          if (sim.target) break;
        }
        if (!sim.target) {
          shortage += 5;
          tick(5);
          return;
        }
        for (let i = 0; i < 800 && sim.target; i++) tick(0.1);
        walk({ x: 0, z: 2 });
        tick(focus === "frontier" ? 5 : 2);
      }
      const priorities = {
        equipment: [
          "broadAxe",
          "basket",
          "sickle",
          "bronzePick",
          "rhythm",
          "shed",
          "socketAxe",
          "ironAxe",
          "socketPick",
          "ironPick",
          "home",
          "socketHook",
          "ironSickle",
          "scout",
          "satchel",
          "hall",
          "forester",
        ],
        settlement: [
          "broadAxe",
          "home",
          "forester",
          "basket",
          "shed",
          "scout",
          "sickle",
          "socketAxe",
          "ironAxe",
          "bronzePick",
          "hall",
          "socketPick",
          "ironPick",
          "socketHook",
          "ironSickle",
          "satchel",
        ],
        frontier: [
          "sickle",
          "basket",
          "home",
          "broadAxe",
          "scout",
          "shed",
          "bronzePick",
          "socketHook",
          "ironSickle",
          "socketAxe",
          "ironAxe",
          "hall",
          "forester",
          "socketPick",
          "ironPick",
          "satchel",
        ],
      };
      const queue = [
        ...priorities[focus],
        "packing",
        "stride",
        "shed+",
        ...(focus === "equipment" ? ["roll", "steelPick", "frame"] : []),
        "train",
        "gleaner",
        "outfit",
        "paths",
        "hall+",
        "training",
        "mason",
        "kit",
        ...(focus === "equipment" ? [] : ["roll", "frame"]),
        "pannier",
        "rhythm2",
        "stride2",
        "packing2",
      ];
      const arrived = new Set<string>();
      const affordable = (cost: Goods) =>
        Object.entries(cost).every(([k, n]) => (s.stock[k] ?? 0) >= n);
      let lastSurvey = -1000;
      while (time < 7200) {
        const base = s.sites.findIndex((t) => t.id === "hall"),
          depot = s.sites.findIndex((t) => t.id === "shed");
        const pending = Object.keys(s.finds).find((k) => !arrived.has(k));
        if (pending) {
          arrived.add(pending);
          const path = approachFind(s, pending);
          if (path) {
            sim.path = path;
            tick(10);
            const options = Object.keys(landmarks[s.finds[pending]].choices);
            if (options.reverse().some((id) => resolve(s, pending, id))) {
              visits++;
              act("field");
            }
            walk({ x: 0, z: 2 });
          }
          continue;
        }
        if (
          s.scout &&
          s.expeditions < 16 &&
          time - lastSurvey > 265 &&
          affordable(survey.supplies)
        ) {
          const fringe = [...s.seen]
            .map(point)
            .filter((p) => open(s, p))
            .sort((a, b) => b.x - a.x);
          if (fringe.some((p) => send(s, { ...p, x: p.x + 1 }))) {
            lastSurvey = time;
            act("survey");
            continue;
          }
        }
        const plan = Object.keys(projects).find(
          (k) =>
            !s.plans.includes(k) &&
            unlocked(s, projects[k]) &&
            progress(s, k) >= projects[k].target &&
            affordable(projects[k].price),
        );
        if (plan && complete(s, plan)) {
          act("project");
          continue;
        }
        const order = [...queue].find((id) => {
          if (arrived.has(id)) return false;
          if (equipment[id]) {
            const slot = Object.keys(lines).find((k) => lines[k].includes(id))!;
            return (
              lines[slot][tier(s, slot) + 1] === id &&
              unlocked(s, equipment[id])
            );
          }
          if (id === "scout") return unlocked(s, survey);
          if (id === "hall") return unlocked(s, buildings.hall);
          if (id === "hall+")
            return base >= 0 && unlocked(s, buildings.hall.upgrade);
          if (id === "kit") return !!s.scout;
          if (id === "train" || id === "outfit") return !!s.hands.length;
          if (id === "forester" && focus === "settlement")
            return !!offer(s, id, 0);
          if (workers[id])
            return (
              base >= 0 && unlocked(s, workers[id]) && s.hands.length < beds(s)
            );
          return unlocked(s, upgrades[id] ?? {});
        });
        if (!order) {
          tick(5);
          continue;
        }
        const cost: Goods =
          order === "forester" && focus === "settlement"
            ? offer(s, order, 0)!
            : order === "scout"
              ? survey.price
              : order === "kit"
                ? survey.upgrade
                : order === "train"
                  ? workers.forester.training
                  : order === "outfit"
                    ? workers.forester.kit
                    : order === "home" || order.endsWith("+")
                      ? buildings[order.replace("+", "")].upgrade.price
                      : (
                          buildings[order] ??
                          workers[order] ??
                          equipment[order] ??
                          upgrades[order]
                        ).price;
        const missing = Object.keys(cost).filter((k) => s.stock[k] < cost[k]);
        if (missing.length) {
          const extra = Object.keys(s.stock).find(
            (k) => s.stock[k] > (cost[k] ?? 0) + field.tradeSize,
          );
          if (extra && trade(s, extra, missing[0])) {
            act("trade");
            continue;
          }
          trip(missing[0]);
          continue;
        }
        const id = order;
        const slot = Object.keys(lines).find((k) => lines[k].includes(id));
        const ok = slot
          ? craft(s, slot, id)
          : id === "home"
            ? improve(s, 0)
            : id === "shed+"
              ? improve(s, depot)
              : id === "hall+"
                ? improve(s, base)
                : id === "scout"
                  ? recruit(s)
                  : id === "kit"
                    ? equip(s)
                    : id === "train"
                      ? train(s, 0)
                      : id === "outfit"
                        ? outfit(s, 0)
                        : workers[id]
                          ? hire(
                              s,
                              id,
                              id === "gleaner"
                                ? depot
                                : id === "forester" && focus === "settlement"
                                  ? 0
                                  : base,
                            )
                          : buildings[id]
                            ? build(s, id, {
                                x: id === "shed" ? 4 : -4,
                                z: -2,
                              })
                            : buy(s, id);
        if (!ok) {
          trip("food");
          continue;
        }
        if (id === "scout" && focus === "settlement") assert(s.deliveries > 0);
        arrived.add(id);
        act(
          slot
            ? "gear"
            : workers[id]
              ? "hire"
              : buildings[id] || id.endsWith("+")
                ? "build"
                : id === "scout"
                  ? "recruit"
                  : id === "train" || id === "outfit"
                    ? "staff"
                    : "upgrade",
        );
      }
      const windows = Array.from({ length: 4 }, (_, i) =>
        events.filter((e) => Math.floor(e.at / 1800) === i),
      );
      const variety = windows.map((w) => new Set(w.map((e) => e.kind)).size);
      const first = events.find((e) => e.kind === "gear")!.at;
      assert(first > 80 && first <= 300);
      const hireTime = events.find((e) => e.kind === "hire")!.at,
        explorerTime = events.find((e) => e.kind === "recruit")!.at;
      if (focus === "settlement")
        assert(hireTime < explorerTime && s.deliveries > 0);
      console.log(
        "First collector, survey and deliveries",
        Math.round(hireTime / 60),
        Math.round(explorerTime / 60),
        s.deliveries,
      );
      assert(events.filter((e) => e.kind === "gear").length >= 10);
      console.log(focus, strikes ? "active" : "continuous", {
        firstGear: Math.round(first),
        firstHire: Math.round(hireTime / 60),
        gear: events.filter((e) => e.kind === "gear").length,
        decisions: windows.map((w) => w.length),
        variety,
        manual: Math.round(gather / 72),
        byPeriod: active.map((a) => Math.round(a / 18)),
        shortage,
        visits,
        staff: s.hands.length,
        plans: s.plans.length,
        effort: s.effort,
      });
      assert(s.hands.length && visits > 1 && s.plans.length >= 3);
      assert(variety.every((v) => v >= 3));
      assert(active[3] < active[0]);
      assert(shortage < 360);
      assert(atStage(s, "village"));
      assert(overview(s).earned.length >= 7);
      // Continue the workforce runs beyond the timing sample. Finish from
      // real earnings and verify the world remains playable afterward.
      if (focus === "settlement") {
        limit = 10800;
        function fund(cost: Goods) {
          while (time < limit && !affordable(cost)) {
            const missing = Object.keys(cost).find(
              (id) => (s.stock[id] ?? 0) < cost[id],
            )!;
            trip(missing);
          }
          assert(affordable(cost));
        }
        const second = s.hands[1];
        fund(workers[second.id].training);
        assert(train(s, 1));
        for (const id of ["guild", "festival", "charter"]) {
          if (s.plans.includes(id)) continue;
          fund(projects[id].price);
          assert(complete(s, id), id);
        }
        assert.equal(development(s).id, "town");
        console.log(
          "Current scope completed in minutes",
          Math.round(time / 60),
        );
        const effort = s.effort;
        trip("stone");
        assert(s.effort > effort);
        // Keep playing on the same economy, with no injected goods or goals.
        limit = 4 * 3600;
        for (let step = 0; step < 30 && !s.plans.includes("roads"); step++) {
          for (const [k, type] of Object.entries(s.finds)) {
            const choices = landmarks[type].choices;
            const choice = Object.keys(choices)
              .reverse()
              .find((id) => unlocked(s, choices[id]));
            if (!choice) continue;
            fund(choices[choice].cost);
            const path = approachFind(s, k);
            if (!path) continue;
            sim.path = path;
            tick(18);
            if (resolve(s, k, choice)) act("investigate");
            walk({ x: 0, z: 2 });
          }
          for (const id of Object.keys(s.company)) {
            const feast = contract(s, id, true);
            const offer = !strikes && feast?.ready ? feast : contract(s, id);
            if (offer?.ready) {
              fund(offer.price);
              assert(enlist(s, id, offer.action));
              act(offer.action);
            }
          }
          for (const id of ["fruit", "wayhouse"]) {
            const t = techniques[id],
              m = s.company[t.owner];
            if (!m?.recruited || m.uses >= 2) continue;
            fund(t.cost);
            const choices = [...s.seen]
              .map(point)
              .filter((p) => distance(s.sites[0], p) > 3)
              .sort((a, b) => distance(s.hero, a) - distance(s.hero, b));
            for (const p of choices) {
              if (resource(s, p) || !open(s, p) || s.posts.includes(key(p)))
                continue;
              walk(p);
              if (placeWork(s, id, p)) {
                act("fieldwork");
                break;
              }
            }
            walk({ x: 0, z: 2 });
          }
          if (s.records === 3 && progress(s, "roads") >= 2) {
            fund(projects.roads.price);
            assert(complete(s, "roads"));
            break;
          }
          const method = !s.company.linn?.recruited
            ? ""
            : s.company.linn.developed
              ? "search"
              : "ridge";
          fund(method ? techniques[method].cost : survey.supplies);
          const frontier = [...s.seen]
            .map(point)
            .filter((p) => open(s, p) && !s.seen.has(key({ ...p, z: p.z - 1 })))
            .sort((a, b) => distance(s.hero, a) - distance(s.hero, b));

          assert(frontier.some((p) => send(s, { ...p, z: p.z - 1 }, method)));
          tick(45);
          assert(!s.trip);
        }
        assert(s.plans.includes("roads"));
        if (!strikes) assert(events.some((e) => e.kind === "host"));
        if (s.scout === 1) {
          fund(survey.upgrade);
          assert(equip(s));
        }
        assert(canAppoint(s, "linn"), "resolve guided sites to build trust");
        fund(tuning.councilPrice);
        assert(appoint(s, "linn"));
        assert(overview(s).earned.includes("adviser"));
        assert.equal(
          ["linn", "oswin", "bren"].filter((id) => s.company[id]?.developed)
            .length,
          3,
        );
        console.log(
          "Extended simulation minutes",
          Math.round(time / 60),
          "orders",
          s.expeditions,
        );
        limit = 6 * 3600;
        const home = { x: 0, z: 2 };
        walk(home);
        for (let n = 0; n < 40 && Object.keys(s.bonds).length < 2; n++) {
          fund(survey.supplies);
          const frontier = [...s.seen]
            .map(point)
            .filter((p) => open(s, p) && !s.seen.has(key({ ...p, z: p.z - 1 })))
            .sort((a, b) => a.z - b.z);
          assert(frontier.some((p) => send(s, { ...p, z: p.z - 1 })));
          while (s.trip && time < limit) tick(1);
          assert(!s.trip);
        }
        assert(Object.keys(s.bonds).length >= 2);
        for (const [id, bond] of Object.entries(s.bonds).slice(0, 2)) {
          const visit = () => {
            const path = approachFind(s, bond.site);
            assert(path);
            sim.path = path;
            while (sim.path.length && time < limit) tick(0.5);
          };
          visit();
          assert(deal(s, id, "meet"));
          act("meet");
          walk(home);
          const menu = offers(s, id);
          const task = strikes && menu.aid ? "aid" : "host";
          const total = { ...menu.trade.cost };
          for (const cost of [menu[task].cost, { food: 20 }])
            for (const [r, v] of Object.entries(cost))
              total[r] = (total[r] ?? 0) + v;
          fund(total);
          if (task === "host") {
            assert(deal(s, id, task));
            act(task);
          }
          visit();
          if (task === "aid") {
            assert(deal(s, id, task));
            act(task);
          }
          assert(deal(s, id, "trade"));
          act("trade");
          assert(deal(s, id, "pact"));
          act("pact");
          walk(home);
        }
        fund(projects.exchange.price);
        assert(complete(s, "exchange"));
        fund({ food: 24, wood: 16 });
        for (const [i, [id, b]] of Object.entries(s.bonds)
          .slice(0, 2)
          .entries()) {
          const path = approachFind(s, b.site);
          assert(path);
          sim.path = path;
          while (sim.path.length && time < limit) tick(0.5);
          assert(deal(s, id, i ? "link" : "load"));
          act("courier");
        }
        assert(overview(s).earned.includes("network"));
        const regionalTime = time;
        function visits(k: string) {
          const path = approachFind(s, k);
          assert(path);
          sim.path = path;
          while (sim.path.length && time < limit) tick(0.5);
        }
        const newMembers = () =>
          Object.keys(s.company).filter(
            (id) => Object.hasOwn(newCompany, id) && s.company[id].recruited,
          );
        for (let order = 0; order < 18 && newMembers().length < 2; order++) {
          for (const [k, type] of Object.entries(s.finds)) {
            const option = landmarks[type]?.choices.visit;
            if (!option?.meet || !newCompany[option.meet]) continue;
            visits(k);
            assert(resolve(s, k, "visit"));
            act("meeting");
          }
          walk(home);
          for (const id of Object.keys(newCompany)) {
            const offer = contract(s, id, !strikes)?.ready
              ? contract(s, id, !strikes)
              : contract(s, id);
            if (!offer?.ready || offer.action === "develop") continue;
            fund(offer.price);
            assert(enlist(s, id, offer.action));
            act(offer.action);
            if (newMembers().length === 2) break;
          }
          if (newMembers().length >= 2) break;
          const method = strikes ? "search" : "";
          fund(method ? techniques[method].cost : survey.supplies);
          const candidates = [...s.seen]
            .map(point)
            .filter((p) => open(s, p))
            .sort((a, b) => a.z - b.z);
          assert(candidates.some((p) => send(s, { ...p, z: p.z - 1 }, method)));
          while (s.trip && time < limit) tick(1);
          assert(!s.trip);
        }
        assert(newMembers().length >= 2);
        console.log(
          "Company minutes",
          seed,
          strikes,
          Math.round(time / 60),
          Math.round((time - regionalTime) / 60),
        );

        console.log(
          "Regional minutes",
          seed,
          strikes,
          Math.round(time / 60),
          s.expeditions,
        );
        const industryStart = time;
        walk(home);
        for (const [building, prep, recipe, worker] of strikes
          ? [
              ["forge", "sortOre", "smelt", "smelter"],
              ["kiln", "washClay", "fireBrick", "potter"],
            ]
          : [
              ["kiln", "washClay", "fireBrick", "potter"],
              ["forge", "sortOre", "smelt", "smelter"],
            ]) {
          if (single && building === "kiln") continue;
          fund(buildings[building].price);
          const lot = [...s.seen]
            .map(point)
            .sort((a, b) => distance(a, home) - distance(b, home))
            .find((p) => valid(s, building, p));
          assert(lot);
          assert(build(s, building, lot));
          act("workshop");
          const index = s.sites.length - 1;
          const doorstep = { x: lot.x, z: lot.z + 1.55 };
          const supplies = { ...recipes[prep].cost };
          for (const [r, n] of Object.entries(recipes[recipe].cost)) {
            if (r === "ore" || r === "clay") continue;
            supplies[r] = (supplies[r] ?? 0) + n + 28;
          }
          for (const [r, n] of Object.entries(workers[worker].price))
            supplies[r] = (supplies[r] ?? 0) + n;
          fund(supplies);
          walk(doorstep);
          assert(produce(s, index, prep));
          assert(produce(s, index, recipe));
          act("trial");
          assert(hire(s, worker, index));
          act("hire artisan");
          walk(home);
          fund(recipes[prep].cost);
          walk(doorstep);
          assert(produce(s, index, prep));
          tick(30);
          assert(s.batches[recipe] >= 2);
          walk(home);
        }
        fund(projects.supplyGuild.price);
        assert(complete(s, "supplyGuild"));
        console.log(
          "Economic minutes",
          seed,
          strikes,
          Math.round(time / 60),
          Math.round((time - industryStart) / 60),
        );
        assert.deepEqual(
          decode(
            JSON.stringify({ ...s, version: saveVersion, seen: [...s.seen] }),
          ),
          s,
        );
        limit = 12 * 3600;
        assert.equal(development(s).id, "city");
        const resume = () => {
          const restored = decode(
            JSON.stringify({ ...s, version: saveVersion, seen: [...s.seen] }),
          );
          assert.deepEqual(restored, s);
          Object.assign(s, restored);
        };
        const travelHome = () => {
          const path = route(s, s.hero, home, 0, 96);
          assert(path);
          sim.path = path;
          while (sim.path.length && time < limit) tick(0.5);
          sim.stop();
        };
        // Source finished goods entirely through recipes. Queue five input
        // lots at a time and let a hired artisan run while we gather.
        const doorstep = (station: string) => {
          const index = s.sites.findIndex((t) => t.id === station);
          const lot = s.sites[index];
          walk({ x: lot.x, z: lot.z + 1.55 });
          return index;
        };
        function stock(cost: Goods) {
          travelHome();
          for (const [r, prep, station] of [
            ["iron", "sortOre", "forge"],
            ["brick", "washClay", "kiln"],
          ]) {
            while ((s.stock[r] ?? 0) < (cost[r] ?? 0) && time < limit) {
              const needs: Goods = { wood: 60 };
              for (const [id, n] of Object.entries(recipes[prep].cost))
                needs[id] = n * 5 + 35;
              fund(needs);
              const base = doorstep(station);
              assert(produce(s, base, prep, 5));
              act("supply");
              travelHome();
              const start = s.stock[r] ?? 0;
              for (let i = 0; i < 5 && (s.stock[r] ?? 0) < start + 15; i++) {
                if ((s.stock[r] ?? 0) >= (cost[r] ?? 0)) break;
                const missing = ["stone", "food", "wood"].find(
                  (k) => s.stock[k] < (cost[k] ?? 0) + 50,
                );
                if (missing) trip(missing);
                else tick(21);
              }
            }
          }
          fund(
            Object.fromEntries(
              Object.entries(cost).filter(
                ([k]) => k !== "brick" && k !== "iron",
              ),
            ),
          );
          travelHome();
        }
        function step(id: string, option: string) {
          const n = s.works[id]?.steps.length ?? 0;
          const t = works[id].steps[n].options[option];
          stock(t.cost);
          if (t.where === "watch") {
            for (let tries = 0; tries < 40; tries++) {
              const target = [...s.seen].find(
                (k) => watchSite(s, k) && route(s, s.hero, point(k), 0, 96),
              );
              if (target) {
                sim.path = route(s, s.hero, point(target), 0, 96)!;
                while (sim.path.length && time < limit) tick(0.5);
                break;
              }
              stock(survey.supplies);
              const frontier = [...s.seen]
                .map(point)
                .filter((p) => open(s, p))
                .sort((a, b) => b.x - a.x);
              assert(frontier.some((p) => send(s, { ...p, x: p.x + 1 })));
              while (s.trip && time < limit) tick(1);
              stock(t.cost);
            }
          }
          if (t.where === "workshop") doorstep("forge");
          if (t.where === "camp") visits(s.bonds[id].site);
          if (t.where === "friend" || t.where === "post" || t.where === "field")
            visits(Object.values(s.bonds)[0].site);
          assert(
            advance(s, id, n, option),
            JSON.stringify({
              id,
              n,
              option,
              status: trialStatus(s, id, t),
              stock: s.stock,
            }),
          );
          assert(!advance(s, id, n, option));
          act("undertaking");
          travelHome();
        }
        function explore() {
          stock(survey.supplies);
          const candidates = [...s.seen]
            .map(point)
            .filter((p) => open(s, p))
            .sort((a, b) => distance(a, home) - distance(b, home));
          assert(candidates.some((p) => neighbors(p).some((q) => send(s, q))));
          while (s.trip && time < limit) tick(1);
          assert(!s.trip);
          act("expedition");
        }
        for (const [i, h] of s.hands.entries()) {
          if (h.level === 1) {
            stock(workers[h.id].training);
            assert(train(s, i));
            act("training");
          }
        }
        step("granary", strikes ? "bands" : "vault");
        if (strikes) {
          step("foundry", "mentor");
          step("court", "council");
          // Earn fresh testimony at known sites, ordering new expeditions if needed.
          while (
            metrics.resolve(s) - s.works.court.baseline.resolve < 4 &&
            time < limit
          ) {
            const site = Object.entries(s.finds).find(([, id]) =>
              ["tower", "orchard", "slide", "grove"].includes(id),
            );
            if (!site) {
              explore();
              continue;
            }
            const [k, id] = site;
            const option = Object.keys(landmarks[id].choices)[0];
            stock(landmarks[id].choices[option].cost);
            visits(k);
            assert(resolve(s, k, option));
            act("testimony");
            travelHome();
          }
          step("court", "field");
          step("court", "oaths");
          step("foundry", "metal");
          step("foundry", single ? "abroad" : "local");
        } else {
          step("atlas", "records");
          step("roadsmen", "posts");
          for (let i = 0; i < 10; i++) explore();
          step("atlas", "see");
          step("atlas", "tutor");
          step("roadsmen", "run");
          for (const [i, h] of s.hands.entries()) {
            if (metrics.outfitted(s) >= 3) break;
            if (h.kit) continue;
            stock(workers[h.id].kit);
            assert(outfit(s, i));
            act("outfit");
          }
          step("roadsmen", "staff");
        }
        while (
          metrics.service(s) - s.works.granary.baseline.service < 300 &&
          time < limit
        )
          trip("stone");
        step("granary", "hands");
        step("granary", strikes ? "hands" : "pact");
        assert.equal(development(s).id, "league");
        resume();
        stock(civicRules.change);
        assert(decree(s, "granary"));
        const allies = Object.keys(s.bonds).slice(0, 2);
        if (!strikes) allies.reverse();
        for (const id of allies) step(id, "crew");
        for (const id of allies) {
          if (id === "fen") {
            for (let i = 0; i < 7; i++) explore();
            step(id, "pilots");
          } else {
            const t = id === "crags" ? "crew" : "poles";
            const count = works[id].steps[1].options[t].test![1];
            while (
              s.deliveries - s.works[id].baseline.service < count &&
              time < limit
            )
              trip("food");
            step(id, t);
          }
          step(id, strikes ? "stall" : "lookout");
          resume();
          step(id, strikes ? "iron" : "brick");
        }
        assert.equal(development(s).id, "concord");
        for (const [i, id] of allies.entries()) {
          const party = strikes
            ? ["company", single ? "pilgrim" : "guild"][i]
            : ["wardens", "pilgrim"][i];
          stock(bearers[party].cost);
          if (bearers[party].where === "camp") visits(s.bonds[id].site);
          else {
            const path = route(s, s.hero, point(s.watches[id].site), 0, 96);
            assert(path);
            sim.path = path;
            while (sim.path.length && time < limit) tick(0.5);
          }
          if (
            party === "pilgrim" &&
            !trialStatus(s, id, bearers[party]).ready
          ) {
            const previous = structuredClone(s);
            assert(!light(s, id, party));
            assert.deepEqual(s, previous);
            stock(equipment.steelPick.price);
            assert(craft(s, "stone", "steelPick"));
            act("gear");
            stock(bearers[party].cost);
            visits(s.bonds[id].site);
          }
          if (i) assert(!light(s, id, s.bearers[0]));
          assert(
            light(s, id, party),
            JSON.stringify({
              id,
              party,
              status: trialStatus(s, id, bearers[party]),
            }),
          );
          assert(!light(s, id, party));
          act("signal");
          resume();
        }
        if (single) assert.equal(metrics.industry(s), 1);
        const vow = single
          ? "paths"
          : seed === 12 && strikes
            ? "hearth"
            : strikes
              ? "craft"
              : "paths";
        stock(vows[vow].trial.cost);
        if (
          !single &&
          process.env.PREVALE_CHROME === "1" &&
          seed === 52 &&
          strikes
        ) {
          stock({ ...vows[vow].trial.cost, food: 100 });
          const browserModule = "./civilization.mjs";
          const { playConclusion } = await import(browserModule);
          await playConclusion(
            { ...s, seen: [...s.seen], version: saveVersion },
            vow,
          );
        }
        assert(found(s, vow));
        assert(!found(s, vow));
        assert.equal(development(s).id, "realm");
        console.log(
          "Fresh through completion",
          single ? "specialist" : "both",
          seed,
          strikes,
          Math.round(time / 60),
          "minutes",
          s.expeditions,
          "expeditions",
          s.resolved,
          "sites",
          s.deliveries,
          "deliveries",
        );
        resume();
        stock(civicRules.change);
        assert(decree(s, strikes ? "court" : "atlas"));
        assert.equal(s.deputy, "granary");
        const before = s.seen.size;
        explore();
        assert(s.seen.size > before);
        const effortAfter = s.effort;
        trip("food");
        assert(s.effort > effortAfter);
        step(strikes ? "atlas" : "foundry", strikes ? "records" : "guild");
        assert.equal(s.legacy, vow);
        resume();
      }
    });
  }
