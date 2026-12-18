import { buildings, harvest, Point, workers } from "./content";
import { Game } from "./state";
import { frontierRules } from "./regions";
import { disk, distance, tile, key, point } from "./world";
import { resource } from "./ecology";
import { spend } from "./economy";
import { open, route, segmentDistance } from "./navigation";
import { unlocked } from "./progression";
export function valid(s: Game, id: string, p: Point) {
  const b = buildings[id];
  if (
    s.storey ||
    !Object.hasOwn(buildings, id) ||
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
      s.frames[key({ x, z })] ||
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
    ].every((h) => distance(h, p) > b.radius + 0.2) &&
    keepsAccess(s, id, p)
  );
}
// A permanent site must leave existing delivery runs and the way home intact.
function keepsAccess(s: Game, id: string, p: Point) {
  const draft = { ...s, sites: [...s.sites, { ...p, id, level: 1 }] };
  const door = (t: Point) => ({ x: t.x, z: t.z + harvest.door });
  if (
    Object.values(workers).some(
      (w) => w.station === id || w.otherStations?.includes(id),
    ) &&
    !open(draft, door(p))
  )
    return false;
  for (const hand of s.hands) {
    const end = door(s.sites[hand.base]);
    if (!route(draft, hand, end, 0, 20) && route(s, hand, end, 0, 20))
      return false;
  }
  const home = door(s.sites[0]);
  if (!open(draft, home) && open(s, home)) return false;
  if (!route(draft, s.hero, home, 0) && route(s, s.hero, home, 0)) return false;
  // Unlike walls, permanent buildings cannot be taken down. Protect the
  // last path to a known camp, including one beyond the ordinary walk limit.
  for (const bond of Object.values(s.bonds)) {
    const dest = point(bond.site);
    if (
      !route(draft, home, dest, 0, frontierRules.visitRange) &&
      route(s, home, dest, 0, frontierRules.visitRange)
    )
      return false;
  }
  return true;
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
