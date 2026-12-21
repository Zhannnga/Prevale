import { route, clearSegment } from "./navigation";
import { countries, district, frontierRules } from "./regions";
import { contribute, policy } from "./relations";
import { frontier } from "./frontier";
import { benefit } from "./development";
import {
  balance,
  ecology,
  harvest,
  patches,
  Point,
  startingNodes,
} from "./content";
import type { Game } from "./state";
import { hash, key, point, tile, disk, distance } from "./world";

export type Deposit = { left: number; remaining: number; duration: number };
export function resource(s: Game, p: Point) {
  const id = key(p);
  if (!s.seen.has(id)) return "";
  if (s.clearedNodes[id]) return "";
  const q = point(id);
  return s.plants[id] ?? tile(s.seed, q.x, q.z).node;
}
// Traits are derived only for known resource tiles, including restored plots.
export function patch(s: Game, p: Point) {
  if (!resource(s, p)) return;
  const q = point(key(p));
  return patches[Math.floor(hash(s.seed + 407, q.x, q.z) * patches.length)];
}
export function supply(s: Game, p: Point) {
  const type = resource(s, p);
  if (!type) return 0;
  const rich = countries[district(s.seed, point(key(p)))]?.staple === type;
  return Math.round(
    ecology[type].capacity *
      patch(s, p)!.capacity *
      (rich ? frontierRules.supply : 1),
  );
}
export function quantity(s: Game, p: Point) {
  const type = resource(s, p);
  return type ? (s.nodes[key(p)]?.left ?? supply(s, p)) : 0;
}
export function managedPlot(s: Game, id: string) {
  return (
    (s.plants[id] === "food" || s.plants[id] === "wood") &&
    !Object.hasOwn(startingNodes, id)
  );
}
export function take(s: Game, p: Point, request: number) {
  const id = key(p),
    type = resource(s, p);
  if (!type || !Number.isSafeInteger(request) || request < 1) return 0;
  const left = quantity(s, p),
    n = Math.min(left, request);
  if (!n) return 0;
  const def = ecology[type],
    q = point(id);
  const duration =
    def.recovery *
    patch(s, q)!.recovery *
    (1 + harvest.jitter * hash(s.seed + 123, q.x, q.z));
  if (managedPlot(s, id)) contribute(s, "harvest", n);
  s.nodes[id] = { left: left - n, duration, remaining: duration };
  return n;
}
// Clearing is a deliberate land-use decision. No free salvage or regrowth.
// Keep at least one reachable renewable source of each basic good near the
// original settlement, even if the player spends their entire stock.
export function clearingBlock(s: Game, p: Point) {
  const id = key(p),
    q = point(id),
    type = resource(s, q);
  if (s.storey || s.stairJourney || !["wood", "stone", "food"].includes(type))
    return "Choose a surveyed tree, fruit plot or stone deposit.";
  if (distance(s.hero, q) > balance.reach || !clearSegment(s, s.hero, q))
    return "Walk beside the resource first.";
  const start = { x: 0, z: 2 };
  if (distance(start, q) <= balance.sight) {
    let reserve = false;
    const home = { x: s.sites[0].x, z: s.sites[0].z + harvest.door };
    disk(start, balance.sight, (x, z) => {
      const cell = { x, z };
      if (
        !reserve &&
        key(cell) !== id &&
        resource(s, cell) === type &&
        route(s, home, cell, harvest.approach, balance.workerRouteLimit)
      )
        reserve = true;
    });
    if (!reserve)
      return "Keep a reachable renewable supply near the farmhouse.";
  }
  return "";
}
export function clearResource(s: Game, p: Point) {
  if (clearingBlock(s, p)) return false;
  const id = key(p);
  s.clearedNodes[id] = true;
  delete s.nodes[id];
  delete s.plants[id];
  for (const hand of s.hands)
    if (hand.target && key(hand.target) === id) {
      delete hand.target;
      hand.work = 0;
    }
  return true;
}
export function stage(node: Deposit) {
  return Math.floor(harvest.stages * (1 - node.remaining / node.duration));
}
export function recover(s: Game, dt: number, changed: Set<string>) {
  for (const id in s.nodes) {
    const node = s.nodes[id];
    const prev = stage(node);
    node.remaining -=
      dt *
      (managedPlot(s, id) && countries[s.partner]?.service === "orchards"
        ? frontierRules.orchardRate
        : 1) *
      (managedPlot(s, id) && policy(s, "nurseries")
        ? frontier.nurseryRate
        : 1) *
      (resource(s, point(id)) !== "stone" ? 1 + benefit(s, "recovery") : 1);
    if (node.remaining <= 0) {
      delete s.nodes[id];
      changed.add(id);
    } else if (!node.left && prev !== stage(node)) changed.add(id);
  }
}
