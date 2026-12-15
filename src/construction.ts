import { buildings, Point } from "./content";
import { Game } from "./state";
import { disk, distance, tile, key } from "./world";
import { resource } from "./ecology";
import { spend } from "./economy";
import { segmentDistance } from "./navigation";
import { unlocked } from "./progression";
export function valid(s: Game, id: string, p: Point) {
  const b = buildings[id];
  if (
    !b ||
    id === "home" ||
    !unlocked(s, b) ||
    !Number.isFinite(p.x + p.z) ||
    !s.seen.has(key(p))
  )
    return false;
  if (s.trip) {
    const path = [s.trip, ...s.trip.path, ...s.trip.back];
    if (
      path.some(
        (q, i) => i > 0 && segmentDistance(p, path[i - 1], q) < b.radius + 0.2,
      )
    )
      return false;
  }
  let ok = true;
  disk(p, b.radius + 0.65, (x, z) => {
    const t = tile(s.seed, x, z);
    if (
      s.finds[key({ x, z })] ||
      s.posts.includes(key({ x, z })) ||
      t.water ||
      resource(s, { x, z }) ||
      !s.seen.has(key({ x, z }))
    )
      ok = false;
  });
  return (
    ok &&
    s.sites.every(
      (t) => distance(t, p) > buildings[t.id].radius + b.radius + 0.4,
    ) &&
    [
      s.hero,
      ...s.hands,
      ...(s.trip ? [s.trip, ...s.trip.path, ...s.trip.back] : []),
    ].every((h) => distance(h, p) > b.radius + 0.2)
  );
}
export function build(s: Game, id: string, p: Point) {
  if (!valid(s, id, p) || !spend(s, buildings[id].price)) return false;
  s.sites.push({ ...p, id, level: 1 });
  return true;
}
export function improve(s: Game, i: number) {
  const t = s.sites[i];
  if (
    !t ||
    t.level !== 1 ||
    !unlocked(s, buildings[t.id].upgrade) ||
    !spend(s, buildings[t.id].upgrade.price)
  )
    return false;
  t.level++;
  return true;
}
