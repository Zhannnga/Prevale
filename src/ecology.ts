import { countries, district, frontierRules } from "./regions";
import { contribute, policy } from "./relations";
import { frontier } from "./frontier";
import { benefit } from "./development";
import { ecology, harvest, patches, Point, startingNodes } from "./content";
import type { Game } from "./state";
import { hash, key, point, tile } from "./world";

export type Deposit = { left: number; remaining: number; duration: number };
export function resource(s: Game, p: Point) {
  const id = key(p);
  if (!s.seen.has(id)) return "";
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
