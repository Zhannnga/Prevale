// Permanent facts come from authoritative world records. Reading the journal,
// loading a save or rebuilding a view cannot pay a reward or advance a counter.
import { works, finished } from "./undertakings";
import { recipes, workers, lines, skills } from "./content";
import { esteem } from "./regions";

import { milestones, stages, projects, type Benefit } from "./chapter";
import type { Game } from "./state";

export const tier = (s: Game, slot: string) =>
  Math.max(0, lines[slot].indexOf(s.gear[slot]));
const batches = (s: Game, resource: string) =>
  Object.entries(s.batches).reduce(
    (n, [id, count]) => n + (recipes[id]?.output[resource] ? count : 0),
    0,
  );
export const metrics = {
  guildOrders: (s: Game) => Number(s.plans.includes("supplyGuild")),
  trainedArtisans: (s: Game) =>
    s.hands.filter((h) => h.level > 1 && workers[h.id].production).length,
  inns: (s: Game) =>
    s.sites.filter((t) => t.id === "inn" && t.level > 1).length,
  orders: (s: Game) => Object.values(s.bonds).reduce((n, b) => n + b.trades, 0),
  wildHarvest: (s: Game) => s.wildHarvest,
  firings: (s: Game) => batches(s, "brick"),
  forgings: (s: Game) => batches(s, "iron"),
  works: (s: Game) =>
    Object.keys(s.works).filter((id) => !works[id]?.region && finished(s, id))
      .length,
  fires: (s: Game) =>
    Object.keys(s.works).filter((id) => works[id]?.region && finished(s, id))
      .length,
  legacy: (s: Game) => Number(!!s.legacy),
  industry: (s: Game) =>
    new Set(
      Object.keys(s.batches)
        .filter((id) => recipes[id]?.automated && s.batches[id] > 0)
        .map((id) => recipes[id].station),
    ).size,

  greetings: (s: Game) =>
    Object.values(s.bonds).filter((b) => b.welcomed).length,
  feasts: (s: Game) => Object.values(s.bonds).filter((b) => b.hosted).length,
  passages: (s: Game) =>
    s.cleared + Object.values(s.bonds).filter((b) => b.linked).length,
  jointWorks: (s: Game) =>
    Number(s.plans.includes("exchange")) * 2 +
    Object.values(s.bonds).filter((b) => b.linked).length,
  masonry: (s: Game) =>
    Object.values(s.frames)
      .flatMap(Object.values)
      .filter((p) => ["path", "paving", "masonry", "slate"].includes(p.id))
      .length,
  linked: (s: Game) => Object.values(s.bonds).filter((b) => b.linked).length,
  neighbours: (s: Game) => Object.keys(s.bonds).length,
  friends: (s: Game) =>
    Object.values(s.bonds).filter((b) => esteem(b) >= 2).length,
  pacts: (s: Game) => Object.values(s.bonds).filter((b) => b.signed).length,
  surveyKit: (s: Game) => Number(s.scout > 1),
  appointed: (s: Game) => Number(!!s.adviser),
  posts: (s: Game) => s.posts.length,
  contacts: (s: Game) => Object.keys(s.company).length,
  recruits: (s: Game) =>
    Object.values(s.company).filter((m) => m.recruited).length,
  masters: (s: Game) =>
    Object.values(s.company).filter((m) => m.developed).length,
  records: (s: Game) => s.records,
  variety: (s: Game) => s.worked.length,
  craft: (s: Game) =>
    Object.keys(lines).filter((k) => k !== "pack" && tier(s, k) > 0).length,
  kit: (s: Game) => Object.keys(lines).reduce((n, k) => n + tier(s, k), 0),
  skills: (s: Game) => s.owned.filter((k) => skills[k]).length,
  buildings: (s: Game) =>
    Math.max(
      s.buildRecord.buildings,
      new Set(s.sites.map((t) => t.id)).size - 1,
    ),
  improvements: (s: Game) =>
    Math.max(
      s.buildRecord.improvements,
      s.sites.filter((t) => t.level > 1).length,
    ),
  projects: (s: Game) => s.plans.length,
  workers: (s: Game) => s.hands.length,
  service: (s: Game) => s.deliveries,
  crew: (s: Game) => s.hands.filter((h) => h.level > 1).length,
  outfitted: (s: Game) => s.hands.filter((h) => h.kit).length,
  survey: (s: Game) => s.expeditions,
  discoveries: (s: Game) => s.resolved + Object.keys(s.finds).length,
  resolve: (s: Game) => s.resolved,
  trade: (s: Game) => s.trades,
  bridges: (s: Game) => s.bridges.length,
  charter: (s: Game) => Number(s.plans.includes("charter")),
};
export type Metric = keyof typeof metrics;
export function achieved(s: Game, id: string) {
  const m = milestones[id];
  return !!m && metrics[m.metric](s) >= m.target;
}
export function development(s: Game) {
  // A later earned rank also covers imported worlds missing older counters.
  for (let i = stages.length - 1; i >= 0; i--) {
    const stage = stages[i];
    const done = stage.goals.filter((id) => achieved(s, id)).length;
    if (done >= stage.required) return stage;
  }
  return stages[0];
}
export function atStage(s: Game, id: string) {
  const index = stages.findIndex((t) => t.id === id);
  return index >= 0 && stages.indexOf(development(s)) >= index;
}
export function benefit(s: Game, key: Benefit) {
  return s.plans.reduce(
    (total, id) => total + (projects[id]?.grants?.[key] ?? 0),
    0,
  );
}
