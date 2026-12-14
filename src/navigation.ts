import { buildings, Point } from "./content";
import { Game } from "./state";
import { distance, key, point, tile } from "./world";
export function open(s: Game, p: Point) {
  const q = point(key(p));
  return (
    !tile(s.seed, q.x, q.z).water &&
    s.sites.every((t) => distance(t, p) >= buildings[t.id].radius)
  );
}
// Bounded, local routes through discovered land. Prefer direct walks across clear ground.
export function route(
  s: Game,
  start: Point,
  end: Point,
  reach: number,
  limit = 48,
): Point[] | undefined {
  const clear = (a: Point, b: Point) => {
    const steps = Math.ceil(distance(a, b) * 5);
    for (let i = 1; i <= steps; i++) {
      const p = {
        x: a.x + ((b.x - a.x) * i) / steps,
        z: a.z + ((b.z - a.z) * i) / steps,
      };
      if (!s.seen.has(key(p)) || !open(s, p)) return false;
    }
    return true;
  };
  const finish = (p: Point) => {
    const d = distance(p, end);
    if (d <= reach) return [];
    const q = {
      x: end.x + ((p.x - end.x) * reach) / d,
      z: end.z + ((p.z - end.z) * reach) / d,
    };
    if (clear(p, q)) return [q];
  };
  if (distance(start, end) > limit) return;
  const direct = finish(start);
  if (direct) return direct;
  const queue = [start],
    parent = new Map<Point, Point>(),
    seen = new Set<string>();
  for (let i = 0; i < queue.length && i < limit * limit; i++) {
    const p = queue[i],
      q = point(key(p));
    if (distance(p, end) <= reach + 1.5) {
      const tail = finish(p);
      if (tail) {
        for (let t = p; t !== start; t = parent.get(t)!) tail.unshift(t);
        return tail;
      }
    }
    for (const [dx, dz] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const next = { x: q.x + dx, z: q.z + dz },
        id = key(next);
      if (seen.has(id) || !s.seen.has(id) || !clear(p, next)) continue;
      seen.add(id);
      queue.push(next);
      parent.set(next, p);
    }
  }
}
export function follow(p: Point, path: Point[], step: number) {
  const t = path[0];
  if (!t) return false;
  const d = distance(t, p);
  if (d <= step) {
    p.x = t.x;
    p.z = t.z;
    path.shift();
  } else {
    p.x += ((t.x - p.x) * step) / d;
    p.z += ((t.z - p.z) * step) / d;
  }
  return true;
}
