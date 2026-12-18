import type { Game } from "./state";
import { atStage, metrics } from "./development";
import { atHome, inReach, nearPost } from "./settlement";
import { atWorkplace } from "./industry";
import { countries, district, esteem } from "./regions";
import { clearLot } from "./assembly";
import { distance, key, point } from "./world";
import { spend } from "./economy";
import {
  civicRules,
  finished,
  works,
  vows,
  bearers,
  type Trial,
} from "./undertakings";

export function visibleWork(s: Game, id: string) {
  if (!Object.hasOwn(works, id) || !atStage(s, "city")) return false;
  if (!works[id].region) return true;
  const b = s.bonds[id];
  return (
    atStage(s, "league") &&
    !!b &&
    esteem(b) >= 2 &&
    s.seen.has(b.site) &&
    s.finds[b.site] === id
  );
}
export const friends = (s: Game) =>
  Object.keys(s.bonds).filter((id) => esteem(s.bonds[id]) >= 2);
export const atCamp = (s: Game, id: string) =>
  !!s.bonds[id] &&
  s.seen.has(s.bonds[id].site) &&
  inReach(s, point(s.bonds[id].site));
export function watchSite(s: Game, k: string) {
  if (!s.seen.has(k) || s.frames[k] || s.finds[k]) return false;
  const p = point(k);
  return (
    distance(p, s.sites[0]) >= civicRules.watchRange &&
    Object.values(s.watches).every(
      (w) => distance(point(w.site), p) >= civicRules.separation,
    ) &&
    (s.posts.includes(k) || clearLot(s, p))
  );
}
function atTrial(s: Game, id: string, where: Trial["where"]) {
  if (s.storey) return false;
  const here = key(s.hero);
  switch (where) {
    case "watch":
      return watchSite(s, here) && inReach(s, point(here));
    case "relay":
      return !!s.watches[id] && inReach(s, point(s.watches[id].site));
    case "home":
      return atHome(s);
    case "camp":
      return atCamp(s, id);
    case "friend":
      return friends(s).some((k) => atCamp(s, k));
    case "post":
      return nearPost(s);
    case "workshop":
      return s.sites.some(
        (site, i) => ["kiln", "forge"].includes(site.id) && atWorkplace(s, i),
      );
    case "field":
      return s.seen.has(here) && !!district(s.seed, point(here));
  }
}
export function trialStatus(s: Game, id: string, t: Trial) {
  const local = atTrial(s, id, t.where);
  const [metric, target, task] = t.test ?? [null, 0, ""];
  const value =
    metric === "localTrust"
      ? esteem(s.bonds[id])
      : metric
        ? metrics[metric](s) -
          (t.fresh ? (s.works[id]?.baseline[metric] ?? 0) : 0)
        : 0;
  const cost =
    t.where === "watch" && s.posts.includes(key(s.hero))
      ? civicRules.reuse
      : t.cost;
  // Check the existing structure at handover. Removing pieces before
  // payment cannot leave credit behind, and later edits remain free.
  const shelter =
    !t.shelter ||
    Object.entries(s.frames).some(
      ([k, frame]) =>
        s.seen.has(k) &&
        distance(point(k), point(s.bonds[id].site)) <= civicRules.campRange &&
        t.shelter!.every((part) =>
          Object.entries(frame).some(
            ([slot, piece]) => slot.startsWith("0") && piece.id === part,
          ),
        ),
    );
  return {
    local,
    shelter,
    ready: local && shelter && value >= target,
    task,
    value,
    target,
    cost,
  };
}
// Freeze only the counters the next step needs. Other achievements are
// lifetime facts. Multiple projects can share a single successful outing.
function baseline(s: Game, id: string, index: number) {
  const values: Record<string, number> = {};
  for (const t of Object.values(works[id].steps[index]?.options ?? {})) {
    const metric = t.test?.[0];
    if (t.fresh && metric && metric !== "localTrust")
      values[metric] = metrics[metric](s);
  }
  return values;
}
export function advance(s: Game, id: string, step: number, option: string) {
  if (!visibleWork(s, id) || step !== (s.works[id]?.steps.length ?? 0))
    return false;
  const options = works[id].steps[step]?.options;
  if (!options || !Object.hasOwn(options, option)) return false;
  const t = options[option];
  const { ready, cost } = trialStatus(s, id, t);
  if (!ready || !spend(s, cost)) return false;
  if (t.where === "watch") {
    const site = key(s.hero);
    if (!s.posts.includes(site)) s.posts.push(site);
    s.watches[id] = { site, kind: option };
  }
  s.works[id] = {
    steps: [...(s.works[id]?.steps ?? []), option],
    baseline: baseline(s, id, step + 1),
  };
  if (finished(s, id) && !works[id].region && !s.mandate) s.mandate = id;
  return true;
}
export function decree(s: Game, id: string) {
  if (
    !visibleWork(s, id) ||
    works[id].region ||
    !finished(s, id) ||
    s.mandate === id ||
    !atHome(s) ||
    s.trip ||
    !spend(s, civicRules.change)
  )
    return false;
  if (s.legacy) s.deputy = s.mandate;
  s.mandate = id;
  return true;
}
export function canRelay(s: Game, id: string) {
  return (
    atStage(s, "concord") &&
    !s.legacy &&
    s.relay.length < civicRules.fires &&
    visibleWork(s, id) &&
    !!works[id].region &&
    finished(s, id) &&
    !s.relay.includes(id)
  );
}
export function light(s: Game, id: string, bearer: string) {
  if (
    !canRelay(s, id) ||
    s.trip ||
    !Object.hasOwn(bearers, bearer) ||
    s.bearers.includes(bearer) ||
    !trialStatus(s, id, bearers[bearer]).ready ||
    !spend(s, bearers[bearer].cost)
  )
    return false;
  s.bearers.push(bearer);
  s.relay.push(id);
  return true;
}
export function found(s: Game, id: string) {
  if (
    !Object.hasOwn(vows, id) ||
    s.legacy ||
    !atStage(s, "concord") ||
    s.relay.length !== civicRules.fires ||
    s.trip
  )
    return false;
  const t = vows[id].trial;
  if (!trialStatus(s, "", t).ready || !spend(s, t.cost)) return false;
  s.legacy = id;
  return true;
}

export function validateChronicle(s: Game) {
  const invalid = () => {
    throw Error("Invalid civic record");
  };
  if (
    !s.watches ||
    typeof s.watches !== "object" ||
    Array.isArray(s.watches) ||
    !s.works ||
    typeof s.works !== "object" ||
    Array.isArray(s.works) ||
    !Number.isSafeInteger(s.wildHarvest) ||
    s.wildHarvest < 0 ||
    typeof s.deputy !== "string" ||
    typeof s.mandate !== "string" ||
    typeof s.legacy !== "string" ||
    !Array.isArray(s.relay) ||
    !Array.isArray(s.bearers) ||
    s.bearers.length !== s.relay.length ||
    new Set(s.bearers).size !== s.bearers.length ||
    s.bearers.some(
      (id) => typeof id !== "string" || !Object.hasOwn(bearers, id),
    ) ||
    new Set(s.relay).size !== s.relay.length ||
    s.relay.length > civicRules.fires ||
    (s.trip?.lookout !== undefined && typeof s.trip.lookout !== "boolean") ||
    (s.trip?.atlas !== undefined && typeof s.trip.atlas !== "boolean")
  )
    invalid();
  for (const [id, record] of Object.entries(s.works)) {
    if (
      !Object.hasOwn(works, id) ||
      !record ||
      !Array.isArray(record.steps) ||
      !record.steps.length ||
      record.steps.length > works[id].steps.length ||
      record.steps.some(
        (v, i) =>
          typeof v !== "string" ||
          !Object.hasOwn(works[id].steps[i].options, v),
      ) ||
      !record.baseline ||
      typeof record.baseline !== "object" ||
      Array.isArray(record.baseline)
    )
      invalid();
  }
  for (const [id, record] of Object.entries(s.works)) {
    if (!visibleWork(s, id)) invalid();
    const current = baseline(s, id, record.steps.length);
    if (
      Object.keys(current).length !== Object.keys(record.baseline).length ||
      Object.entries(current).some(
        ([k, n]) =>
          !Number.isSafeInteger(record.baseline[k]) ||
          record.baseline[k] < 0 ||
          record.baseline[k] > n,
      )
    )
      invalid();
  }
  const stations = Object.keys(s.works).filter(
    (id) => works[id].region && s.works[id].steps.length >= 3,
  );
  if (
    stations.length !== Object.keys(s.watches).length ||
    stations.some((id) => {
      const w = s.watches[id];
      return (
        !w ||
        w.kind !== s.works[id].steps[2] ||
        !s.posts.includes(w.site) ||
        !s.seen.has(w.site) ||
        !!s.finds[w.site]
      );
    }) ||
    new Set(Object.values(s.watches).map((w) => w.site)).size !==
      stations.length
  )
    invalid();
  if (
    (s.deputy &&
      (!s.legacy ||
        s.deputy === s.mandate ||
        !finished(s, s.deputy) ||
        works[s.deputy].region)) ||
    (s.mandate && (!finished(s, s.mandate) || works[s.mandate].region)) ||
    s.relay.some(
      (id) =>
        typeof id !== "string" ||
        !Object.hasOwn(countries, id) ||
        !finished(s, id),
    ) ||
    (s.relay.length && metrics.fires(s) < civicRules.fires) ||
    (s.legacy &&
      (!Object.hasOwn(vows, s.legacy) || s.relay.length !== civicRules.fires))
  )
    invalid();
}
