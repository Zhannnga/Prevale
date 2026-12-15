import { field } from "./chapter";
import { ecology, harvest, Point } from "./content";
import type { Game } from "./state";
import { hash, key, point, tile } from "./world";

export type Deposit = { left: number; remaining: number; duration: number };
export function resource(s: Game, p: Point) {
  const id = key(p);
  if (!s.seen.has(id)) return "";
  const q = point(id);
  return s.plants[id] ?? tile(s.seed, q.x, q.z).node;
}
export function quantity(s: Game, p: Point) {
  const type = resource(s, p);
  return type ? (s.nodes[key(p)]?.left ?? ecology[type].capacity) : 0;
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
    def.recovery * (1 + harvest.jitter * hash(s.seed + 123, q.x, q.z));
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
      (s.plans.includes("commons") && resource(s, point(id)) !== "stone"
        ? 1 + field.recovery
        : 1);
    if (node.remaining <= 0) {
      delete s.nodes[id];
      changed.add(id);
    } else if (!node.left && prev !== stage(node)) changed.add(id);
  }
}
