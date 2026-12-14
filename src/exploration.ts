import { disk, key, point } from "./world";
import { balance, Point, survey } from "./content";
import type { Game } from "./state";
import { open, route, follow } from "./navigation";
import { spend } from "./economy";
import { unlocked } from "./progression";

export type Trip = Point & {
  path: Point[];
  back: Point[];
  destination: Point;
  returning: boolean;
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
export function send(s: Game, p: Point) {
  const destination = point(key(p));
  if (!s.scout || s.trip || s.seen.has(key(p))) return false;
  for (const border of neighbors(destination)) {
    if (!open(s, border)) continue;
    const path = route(s, s.hero, border, 0);
    if (!path) continue;
    if (!spend(s, survey.supplies)) return false;
    const back = [{ ...s.hero }, ...path].reverse().slice(1);
    s.trip = { ...s.hero, path, back, destination, returning: false };
    return true;
  }
  return false;
}
export function travel(s: Game, dt: number, feedback: (text: string) => void) {
  const t = s.trip;
  if (!t || follow(t, t.path, dt * survey.speed)) return;
  if (t.returning) {
    s.expeditions++;
    s.trip = null;
    feedback("Explorer returned");
    return;
  }
  // Survey from the last reachable tile. Only expand through adjoining fog.
  const queue = [t.destination];
  let left = survey.counts[s.scout - 1];
  while (queue.length && left > 0) {
    const next = queue.shift()!,
      id = key(next);
    if (s.seen.has(id)) continue;
    s.seen.add(id);
    left--;
    if (open(s, next)) queue.push(...neighbors(next));
  }
  t.path = t.back;
  t.back = [];
  t.returning = true;
  feedback("Survey complete · Returning");
}
