import { activeMandate, civicRules } from "./undertakings";
import { surveyDeposit } from "./industry";
import { regionalSurvey } from "./diplomacy";
import { countries, district, frontierRules } from "./regions";
import { buildingRules, pathSpeed } from "./architecture";
import { atInn, inReach } from "./settlement";
import { landmarks } from "./chapter";
import { encounter, expandedEncounter, neighbors } from "./distribution";
import { policy } from "./relations";
import { techniques } from "./frontier";
import { available } from "./company";
import { resource } from "./ecology";
import { disk, key, point } from "./world";
import { balance, Point, survey } from "./content";
import type { Game } from "./state";
import { open, route, follow } from "./navigation";
import { price, spend } from "./economy";
import { benefit, tier } from "./development";
import { bonus, unlocked } from "./progression";

export type Trip = Point & {
  path: Point[];
  back: Point[];
  destination: Point;
  returning: boolean;
  inn?: boolean;
  localKit?: boolean;
  atlas?: boolean;
  lookout?: boolean;
  technique?: string;
  heading?: Point;
};
export function reveal(seen: Set<string>, p: Point) {
  disk(p, balance.sight, (x, z) => seen.add(key({ x, z })));
}
export function recruit(s: Game) {
  if (s.scout || !unlocked(s, survey) || !spend(s, survey.price)) return false;
  s.scout = 1;
  return true;
}
export function equip(s: Game) {
  if (s.scout !== 1 || s.trip || !spend(s, survey.upgrade)) return false;
  s.scout++;
  return true;
}
// Only consult the known approach; the destination's contents stay concealed.
function approach(s: Game, destination: Point) {
  if (
    s.storey ||
    s.stairJourney ||
    !s.scout ||
    s.trip ||
    s.seen.has(key(destination))
  )
    return;
  for (const border of neighbors(destination)) {
    if (!open(s, border)) continue;
    const path = route(s, s.hero, border, 0);
    if (path) return { border, path };
  }
}
export function surveySelectable(s: Game, p: Point, method = "") {
  const mode = available(s, method);
  if (method && mode?.kind !== "survey") return false;
  if (
    Object.entries(price(s, mode?.cost ?? survey.supplies)).some(
      ([id, n]) => !(s.stock[id] >= n),
    )
  )
    return false;
  return !!approach(s, point(key(p)));
}
export function send(s: Game, p: Point, method = "") {
  const mode = available(s, method);
  if (method && mode?.kind !== "survey") return false;
  const destination = point(key(p));
  const result = approach(s, destination);
  if (result) {
    const { border, path } = result;
    if (!spend(s, mode?.cost ?? survey.supplies)) return false;
    const back = [{ ...s.hero }, ...path].reverse().slice(1);
    s.trip = { ...s.hero, path, back, destination, returning: false };
    const local = countries[district(s.seed, point(key(s.hero)))];
    if (local && tier(s, local.staple) >= frontierRules.expert)
      s.trip.localKit = true;
    if (activeMandate(s, "atlas")) s.trip.atlas = true;
    if (
      Object.values(s.watches).some(
        (w) => w.kind === "lookout" && inReach(s, point(w.site)),
      )
    )
      s.trip.lookout = true;
    if (atInn(s, 2)) s.trip.inn = true;
    if (mode?.kind === "survey") {
      s.trip.technique = method;
      if (!mode.search)
        s.trip.heading = {
          x: destination.x - border.x,
          z: destination.z - border.z,
        };
    }
    return true;
  }
  return false;
}
export function travel(s: Game, dt: number, feedback: (text: string) => void) {
  const t = s.trip;
  if (
    !t ||
    follow(
      t,
      t.path,
      dt *
        survey.speed *
        (1 +
          bonus(s, "pace") +
          benefit(s, "surveyPace") +
          pathSpeed(s, t) +
          (t.inn ? buildingRules.innPace : 0)),
    )
  )
    return;
  if (t.returning) {
    s.expeditions++;
    s.trip = null;
    feedback("Explorer returned");
    return;
  }
  // Survey from the last reachable tile. Only expand through adjoining fog.
  // A blocking encounter may occupy only a leaf of this survey. Keep the
  // established approach to every newly mapped tile intact.
  const queue = [{ p: t.destination, from: "" }];
  const approaches = new Set<string>();
  const fresh: Point[] = [];
  const method = t.technique && techniques[t.technique];
  const mode = method && method.kind === "survey" ? method : undefined;
  let left =
    survey.counts[s.scout - 1] +
    (mode?.extra ?? 0) +
    (t.lookout ? civicRules.watchSight : 0) +
    (t.atlas ? civicRules.coverage : 0) +
    Number(!!t.localKit) +
    (countries[s.partner]?.service === "guides" ? 1 : 0);

  while (queue.length && left > 0) {
    const { p: next, from } = queue.shift()!,
      id = key(next);
    if (s.seen.has(id)) continue;
    if (from) approaches.add(from);
    s.seen.add(id);
    left--;
    if (open(s, next)) {
      if (!resource(s, next)) fresh.push(next);
      const adjacent = t.heading
        ? [{ x: next.x + t.heading.x, z: next.z + t.heading.z }]
        : neighbors(next);
      for (const p of adjacent) queue.push({ p, from: id });
    }
  }
  // Only place an encounter on ground actually surveyed in this trip.
  // Training requires reaching land. A paid survey of water still maps it.
  if (mode && open(s, t.destination)) s.company[mode.owner].uses++;
  const guided = !!mode?.search || (!mode && s.scout > 1 && policy(s, "maps"));
  const regional = regionalSurvey(s, fresh, approaches, guided);
  if (regional) s.finds[key(regional.position)] = regional.id;
  const site = encounter(
    s,
    t.destination,
    guided,
    fresh.filter((p) => !s.finds[key(p)]),
    approaches,
  );
  if (site) {
    const k = key(site.position);
    s.finds[k] = site.id;
    if (mode) s.guided.push(k);
  }
  const expanded = expandedEncounter(
    s,
    fresh.filter((p) => !s.finds[key(p)]),
    approaches,
    guided,
    !!mode?.regionalGuide,
  );
  if (expanded) {
    const k = key(expanded.position);
    s.finds[k] = expanded.id;
    if (mode) s.guided.push(k);
  }
  const deposit = surveyDeposit(s, fresh, t.destination);
  if (regional || site || expanded)
    feedback(
      [regional, site, expanded]
        .map((v) => v && landmarks[v.id].name)
        .filter(Boolean)
        .join(" · ") + " · See journal",
    );
  else
    feedback(
      deposit
        ? "Useful deposit charted · Returning"
        : "Survey complete · Returning",
    );
  t.path = t.back;
  t.back = [];
  t.returning = true;
}
