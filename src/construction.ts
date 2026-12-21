import { atStage, development, metrics } from "./development";
import {
  balance,
  buildingRules,
  buildings,
  harvest,
  Point,
  workers,
  type Goods,
} from "./content";
import { Game, type Site } from "./state";
import { frontierRules } from "./regions";
import { disk, distance, tile, key, point } from "./world";
import { resource } from "./ecology";
import { add, price, spend } from "./economy";
import { open, route, segmentDistance } from "./navigation";
import { beds, unlocked } from "./progression";
export function valid(s: Game, id: string, p: Point, moving?: number) {
  const b = buildings[id];
  if (
    s.storey ||
    s.stairJourney ||
    !Object.hasOwn(buildings, id) ||
    id === "home" ||
    (moving === undefined && !unlocked(s, b)) ||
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
      (t, i) =>
        i === moving ||
        distance(t, p) > buildings[t.id].radius + b.radius + 0.4,
    ) &&
    [
      s.hero,
      ...s.hands,
      ...(s.trip ? [s.trip, ...s.trip.path, ...s.trip.back] : []),
    ].every((h) => distance(h, p) > b.radius + 0.2) &&
    keepsAccess(s, id, p, moving)
  );
}
// A permanent site must leave existing delivery runs and the way home intact.
function keepsAccess(s: Game, id: string, p: Point, moving?: number) {
  const sites =
    moving === undefined
      ? [...s.sites, { ...p, id, level: 1 }]
      : s.sites.map((site, i) => (i === moving ? { ...site, ...p } : site));
  const draft = { ...s, sites };
  const door = (t: Point) => ({ x: t.x, z: t.z + harvest.door });
  const entrance = door(p);
  if (
    Object.values(workers).some(
      (w) => w.station === id || w.otherStations?.includes(id),
    ) &&
    (!open(draft, entrance) ||
      resource(draft, entrance) ||
      !route(draft, s.hero, entrance, 0))
  )
    return false;
  for (const hand of s.hands) {
    const end = door(draft.sites[hand.base]);
    if (
      !route(draft, hand, end, 0, balance.workerRouteLimit) &&
      (hand.base === moving ||
        route(s, hand, door(s.sites[hand.base]), 0, balance.workerRouteLimit))
    )
      return false;
  }
  const home = door(s.sites[0]);
  if (!open(draft, home) && open(s, home)) return false;
  if (!route(draft, s.hero, home, 0) && route(s, s.hero, home, 0)) return false;
  // Preserve the last path to a known camp, including one beyond the
  // ordinary walk limit.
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
  s.sites.push({ ...p, id, level: 1, paid: price(s, buildings[id].price) });
  return true;
}
export function improve(s: Game, i: number) {
  const t = s.sites[i];
  if (
    !t ||
    s.stairJourney ||
    t.level !== 1 ||
    !unlocked(s, buildings[t.id].upgrade) ||
    !spend(s, buildings[t.id].upgrade.price)
  )
    return false;
  const paid = t.paid ?? price(s, buildings[t.id].price);
  for (const [r, n] of Object.entries(price(s, buildings[t.id].upgrade.price)))
    add(paid, r, n);
  t.paid = paid;
  t.level++;
  return true;
}

function paidMaterials(s: Game, site: Site): Goods {
  const paid = { ...(site.paid ?? price(s, buildings[site.id].price)) };
  if (!site.paid && site.level > 1)
    for (const [id, n] of Object.entries(
      price(s, buildings[site.id].upgrade.price),
    ))
      add(paid, id, n);
  return paid;
}
export function relocationCost(s: Game, index: number): Goods {
  const site = s.sites[index];
  if (!site || site.id === "home") return {};
  return Object.fromEntries(
    Object.entries(paidMaterials(s, site)).map(([id, n]) => [
      id,
      Math.ceil(n * buildingRules.relocationFraction),
    ]),
  );
}
export function relocate(s: Game, index: number, p: Point) {
  const site = s.sites[index];
  if (!site || site.id === "home" || !valid(s, site.id, p, index)) return false;
  if (distance(site, p) < 0.05) return false;
  const cost = relocationCost(s, index);
  // The fee is already scaled, and never contributes to future salvage.
  if (Object.entries(cost).some(([id, n]) => !(s.stock[id] >= n))) return false;
  for (const [id, n] of Object.entries(cost)) add(s.stock, id, -n);
  s.sites = s.sites.map((t, i) => (i === index ? { ...t, ...p } : t));
  for (const hand of s.hands)
    if (hand.base === index) {
      delete hand.target;
      hand.work = 0;
    }
  return true;
}
export function demolitionRefund(s: Game, index: number): Goods {
  const site = s.sites[index];
  if (!site || site.id === "home") return {};
  const paid = paidMaterials(s, site);
  return Object.fromEntries(
    Object.entries(paid).map(([id, n]) => [
      id,
      Math.floor(n * buildingRules.demolitionRefund),
    ]),
  );
}
export function demolitionBlock(s: Game, index: number) {
  const site = s.sites[index];
  if (!site || site.id === "home" || s.storey || s.stairJourney)
    return "The farmhouse is the settlement anchor. Stand on the ground to manage other buildings.";
  if (s.hands.some((h) => h.base === index))
    return "Reassign the workers at this building first.";
  const draft = {
    ...s,
    sites: s.sites.filter((_, i) => i !== index),
    hands: s.hands.map((h) => ({
      ...h,
      base: h.base > index ? h.base - 1 : h.base,
    })),
  };
  draft.buildRecord = {
    buildings: metrics.buildings(s),
    improvements: metrics.improvements(s),
  };
  if (beds(draft) < s.hands.length) return "Keep enough beds for your workers.";
  if (!atStage(draft, development(s).id))
    return "This building supports your current settlement stage.";
  return "";
}
export function demolish(s: Game, index: number) {
  if (demolitionBlock(s, index)) return false;
  const refund = demolitionRefund(s, index);
  s.buildRecord = {
    buildings: metrics.buildings(s),
    improvements: metrics.improvements(s),
  };
  s.sites = s.sites.filter((_, i) => i !== index);
  for (const h of s.hands) if (h.base > index) h.base--;
  for (const [id, n] of Object.entries(refund)) add(s.stock, id, n);
  return true;
}
