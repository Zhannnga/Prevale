import { buildings, Point } from "./content";
import { Game } from "./state";
import { distance, key, point, tile } from "./world";
export function open(s: Game, p: Point) {
  const q = point(key(p));
  return (
    s.seen.has(key(p)) &&
    !tile(s.seed, q.x, q.z).water &&
    s.sites.every((t) => distance(t, p) >= buildings[t.id].radius)
  );
}
export function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const t = Math.min(
    1,
    Math.max(
      0,
      ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1),
    ),
  );
  return distance(p, { x: a.x + t * dx, z: a.z + t * dz });
}
// Bounded, local routes through discovered land. Prefer direct walks across clear ground.
export function route(
  s: Game,
  start: Point,
  end: Point,
  reach: number,
  limit = 48,
): Point[] | undefined {
  if (!s.seen.has(key(end))) return;
  const clear = (a: Point, b: Point) => {
    // Check every tile interval, including short crossings near a fog corner.
    const cuts = [0, 1];
    for (const axis of ["x", "z"] as const) {
      const lo = Math.min(a[axis], b[axis]),
        hi = Math.max(a[axis], b[axis]);
      for (let edge = Math.floor(lo + 0.5) + 0.5; edge < hi; edge++)
        cuts.push((edge - a[axis]) / (b[axis] - a[axis]));
    }
    cuts.sort((u, v) => u - v);
    for (let i = 1; i < cuts.length; i++) {
      const t = (cuts[i - 1] + cuts[i]) / 2;
      if (!open(s, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }))
        return false;
    }
    return (
      open(s, b) &&
      s.sites.every(
        (site) => segmentDistance(site, a, b) >= buildings[site.id].radius,
      )
    );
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
