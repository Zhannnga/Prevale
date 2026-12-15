import { landmarks } from "./chapter";
import { frontier, techniques } from "./frontier";
import { available } from "./company";
import { resource } from "./ecology";
import { disk, key, point, hash, tile } from "./world";
import { balance, Point, survey } from "./content";
import type { Game } from "./state";
import { open, route, follow } from "./navigation";
import { spend } from "./economy";
import { benefit } from "./development";
import { bonus, unlocked } from "./progression";

export type Trip = Point & {
  path: Point[];
  back: Point[];
  destination: Point;
  returning: boolean;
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
const neighbors = ({ x, z }: Point) => [
  { x: x + 1, z },
  { x: x - 1, z },
  { x, z: z + 1 },
  { x, z: z - 1 },
];
export function send(s: Game, p: Point, method = "") {
  const mode = available(s, method);
  if (method && mode?.kind !== "survey") return false;
  const destination = point(key(p));
  if (!s.scout || s.trip || s.seen.has(key(p))) return false;
  for (const border of neighbors(destination)) {
    if (!open(s, border)) continue;
    const path = route(s, s.hero, border, 0);
    if (!path) continue;
    if (!spend(s, mode?.cost ?? survey.supplies)) return false;
    const back = [{ ...s.hero }, ...path].reverse().slice(1);
    s.trip = { ...s.hero, path, back, destination, returning: false };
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
// One-off events wait for a suitable survey and never displace an existing
// object. Ordinary sites have a short exclusion window across reloads.
function encounter(s: Game, p: Point, search: boolean, ground: Point[]) {
  const eligible = Object.keys(landmarks).filter((id) =>
    unlocked(s, landmarks[id].appears ?? {}),
  );
  const draw = (ids: string[]) =>
    ids[Math.floor(hash(s.seed + 132, p.x, p.z) * ids.length)];
  if (s.expeditions - s.lastSpecial >= frontier.spacing) {
    // Prefer fitting surroundings, but never strand a world on a terrain roll.
    const local = new Set<string>();
    for (const q of ground.flatMap(neighbors)) {
      if (s.seen.has(key(q)))
        local.add(tile(s.seed, q.x, q.z).water ? "water" : resource(s, q));
    }
    const rare = eligible.filter((id) => {
      const def = landmarks[id];
      return (
        def.once &&
        !s.history.includes(id) &&
        (!def.terrain ||
          local.has(def.terrain) ||
          s.expeditions >=
            (def.appears?.expeditions ?? 0) + frontier.terrainGrace)
      );
    });
    if (rare.length) {
      const id = draw(rare);
      s.history.push(id);
      s.lastSpecial = s.expeditions;
      return id;
    }
  }
  if (
    !search &&
    s.resolved + Object.keys(s.finds).length >= frontier.first &&
    hash(s.seed + 91, p.x, p.z) >= frontier.chance
  )
    return;
  const common = eligible.filter((id) => !landmarks[id].once);
  const pool = common.filter((id) => !s.recent.includes(id));
  const id = draw(pool.length ? pool : common);
  if (id) s.recent = [...s.recent, id].slice(-frontier.recent);
  return id;
}
export function travel(s: Game, dt: number, feedback: (text: string) => void) {
  const t = s.trip;
  if (
    !t ||
    follow(
      t,
      t.path,
      dt * survey.speed * (1 + bonus(s, "pace") + benefit(s, "surveyPace")),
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
  const queue = [t.destination];
  const fresh: Point[] = [];
  const method = t.technique && techniques[t.technique];
  const mode = method && method.kind === "survey" ? method : undefined;
  let left = survey.counts[s.scout - 1] + (mode?.extra ?? 0);
  if (mode) s.company[mode.owner].uses++;
  while (queue.length && left > 0) {
    const next = queue.shift()!,
      id = key(next);
    if (s.seen.has(id)) continue;
    s.seen.add(id);
    left--;
    if (open(s, next)) {
      if (!resource(s, next)) fresh.push(next);
      if (t.heading)
        queue.push({ x: next.x + t.heading.x, z: next.z + t.heading.z });
      else queue.push(...neighbors(next));
    }
  }
  // Only place an encounter on ground actually surveyed in this trip.
  const type =
    fresh.length && encounter(s, t.destination, !!mode?.search, fresh);
  if (type) {
    const p = landmarks[type].blocked ? fresh[fresh.length - 1] : fresh[0];
    s.finds[key(p)] = type;
    feedback(landmarks[type].name + " · See journal");
  } else feedback("Survey complete · Returning");
  t.path = t.back;
  t.back = [];
  t.returning = true;
}
