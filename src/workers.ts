import { activeMandate, civicRules } from "./undertakings";
import { process, productionTime, productionOffer } from "./industry";
import { buildingRules, extraStorage, pathSpeed } from "./architecture";
import {
  balance as b,
  buildings,
  harvest,
  household,
  Point,
  workers,
} from "./content";
import { benefit, development } from "./development";
import { take, resource, quantity } from "./ecology";
import { route, follow, travelTime } from "./navigation";
import { Hand, Game } from "./state";
import { add, spend } from "./economy";
import { beds, bonus, unlocked } from "./progression";
import { distance, disk, key } from "./world";
export const accepts = (id: string, site: string) =>
  ((id === household.profession || id === household.alternative) &&
    site === household.station) ||
  workers[id]?.station === site ||
  workers[id]?.otherStations?.includes(site);
export function offer(s: Game, id: string, base: number) {
  const site = s.sites[base],
    worker = workers[id];
  if (!site || !worker || !accepts(id, site.id)) return;
  if (site.id === household.station)
    return !s.hands.length &&
      unlocked(s, household) &&
      (id !== household.alternative ||
        unlocked(s, { needs: [household.alternativeTool] }))
      ? household.price
      : undefined;
  return unlocked(s, worker) ? worker.price : undefined;
}
export function workTime(s: Game, h: Hand) {
  if (workers[h.id].production) return productionTime(s, h);
  return (
    b.workerWork *
    (h.level === 1 && s.sites[h.base].id === household.station
      ? household.workFactor
      : workers[h.id].workFactor)
  );
}
const door = (site: Point) => ({ x: site.x, z: site.z + harvest.door });
function pace(s: Game, h: Hand, returning: boolean) {
  return (
    1 +
    bonus(s, "pace") +
    (h.kit && returning ? b.haulingPace : 0) +
    (activeMandate(s, "granary") ? civicRules.crewPace : 0)
  );
}
type Delivery = { path: Point[]; site: number; seconds: number };
function deliveryRoute(s: Game, h: Hand, from: Point): Delivery | undefined {
  const base = s.sites[h.base];
  const candidates = s.sites
    .map((site, i) => ({ site, i }))
    .filter(
      ({ site, i }) =>
        i === h.base ||
        (site.id === "shed" && distance(base, site) <= b.search),
    )
    .sort(
      (a, c) => distance(from, door(a.site)) - distance(from, door(c.site)),
    );
  let best: Delivery | undefined;
  for (const { site, i } of candidates) {
    // Even a fully paved direct route cannot beat this lower bound.
    if (
      best &&
      distance(from, door(site)) /
        (b.workerSpeed * (pace(s, h, true) + buildingRules.pavingPace)) >=
        best.seconds
    )
      continue;
    const path = route(s, from, door(site), 0, b.workerRouteLimit);
    if (!path) continue;
    const seconds = travelTime(s, from, path, b.workerSpeed, pace(s, h, true));
    if (!best || seconds < best.seconds) best = { path, site: i, seconds };
  }
  return best;
}
const searchOffset = new WeakMap<Hand, number>();
type Source = { target: Point; path: Point[]; seconds: number };
function selectSource(
  s: Game,
  h: Hand,
  limit = b.workerRouteLimit,
): Source | undefined {
  const site = s.sites[h.base],
    def = workers[h.id];
  if (!site || !def || def.production || !accepts(h.id, site.id)) return;
  const reserved = new Map<string, number>();
  for (const other of s.hands) {
    if (
      other === h ||
      !other.target ||
      other.load >= loadLimit(other, s) ||
      other.rest > 0
    )
      continue;
    const id = key(other.target);
    reserved.set(
      id,
      (reserved.get(id) ?? 0) + loadLimit(other, s) - other.load,
    );
  }
  const room = Math.max(
    1,
    Math.min(loadLimit(h, s), storageLimit(s) - (s.stock[def.resource] ?? 0)),
  );
  const gatherTime =
    workTime(s, h) / (1 + bonus(s, "training") + (h.level - 1) * b.trainedRate);
  const candidates: {
    p: Point;
    optimistic: number;
    yield: number;
    available: number;
  }[] = [];
  disk(site, b.search, (x, z) => {
    const p = { x, z };
    if (resource(s, p) !== def.resource) return;
    const available = quantity(s, p);
    if (!available) return;
    // Reservations influence preference, without making a scarce deposit exclusive.
    const free = Math.max(0, available - (reserved.get(key(p)) ?? 0));
    const n = Math.min(room, free || available);
    const penalty = free ? 1 : 0.45;
    const optimistic =
      (n * penalty) /
      (gatherTime * n + b.workerRest + distance(h, p) / b.workerSpeed);
    candidates.push({ p, optimistic, yield: n * penalty, available: n });
  });
  candidates.sort(
    (a, c) =>
      c.optimistic - a.optimistic || distance(a.p, h) - distance(c.p, h),
  );
  const offset = searchOffset.get(h) ?? 0;
  const batch =
    limit === b.workerHireRouteLimit
      ? candidates
      : candidates.slice(offset, offset + b.sourceCandidates * 3);
  let best: Source | undefined,
    score = -Infinity,
    checked = 0;
  for (const candidate of batch) {
    if (best && checked >= b.sourceCandidates) break;
    checked++;
    const path = route(s, h, candidate.p, harvest.workerReach, limit);
    if (!path) continue;
    const end = path[path.length - 1] ?? h;
    const delivery = deliveryRoute(s, h, end);
    if (!delivery) continue;
    const seconds =
      travelTime(s, h, path, b.workerSpeed, pace(s, h, false)) +
      delivery.seconds +
      candidate.available * gatherTime +
      b.workerRest;
    const value = candidate.yield / seconds;
    if (value > score) {
      score = value;
      best = { target: candidate.p, path, seconds };
    }
  }
  if (best) searchOffset.delete(h);
  else
    searchOffset.set(
      h,
      offset + b.sourceCandidates * 3 >= candidates.length
        ? 0
        : offset + b.sourceCandidates * 3,
    );
  return best;
}
export function source(s: Game, id: string, i: number) {
  const site = s.sites[i];
  if (!site || !workers[id] || workers[id].production) return;
  const h: Hand = {
    ...door(site),
    id,
    base: i,
    level: 1,
    kit: false,
    load: 0,
    rest: 0,
    work: 0,
  };
  return selectSource(s, h, b.workerHireRouteLimit)?.target;
}
export const roomAt = (s: Game, base: number) =>
  (s.sites[base].id === "home" ? 0 : benefit(s, "workplaces")) +
  b.stationSlots[s.sites[base].level - 1] -
  s.hands.filter((h) => h.base === base).length;
export function hiringBlock(s: Game, base: number) {
  if (roomAt(s, base) <= 0)
    return s.sites[base].level === 1
      ? "Improve this workplace or build another for a free workstation."
      : "This workplace is full. Build another to make room.";
  if (s.hands.length >= beds(s))
    return "All beds are taken. Add a bed before hiring.";
  return "";
}
export const loadLimit = (h: Hand, s?: Game) =>
  (s ? benefit(s, "load") : 0) + b.load + (h.kit ? b.extraLoad : 0);
export function outfit(s: Game, i: number) {
  const h = s.hands[i];
  if (!h || h.kit || h.level < 2 || !spend(s, workers[h.id].kit)) return false;
  h.kit = true;
  return true;
}
export function hire(s: Game, id: string, base: number) {
  const cost = offer(s, id, base),
    target = source(s, id, base);
  if (
    !cost ||
    (!target && !workers[id]?.production) ||
    hiringBlock(s, base) ||
    !spend(s, cost)
  )
    return false;
  const { x, z } = s.sites[base];
  s.hands.push({
    x,
    z: z + harvest.door,
    id,
    base,
    level: 1,
    kit: false,
    rest: 0,
    work: 0,
    load: 0,
    ...(target ? { target } : {}),
    ...(workers[id].production ? { recipe: workers[id].production } : {}),
  });
  return true;
}
export function train(s: Game, i: number) {
  const h = s.hands[i];
  if (!h || h.level !== 1 || !spend(s, workers[h.id].training)) return false;
  h.level++;
  return true;
}
type WorkerRoute = {
  frames: Game["frames"];
  sites: Game["sites"];
  count: number;
  path: Point[];
  returning: boolean;
  destination: string;
  delivery?: number;
};
const routes = new WeakMap<Hand, WorkerRoute>();
const retry = new WeakMap<Hand, number>();
function recordRoute(
  s: Game,
  h: Hand,
  path: Point[],
  returning: boolean,
  destination: string,
  delivery?: number,
) {
  const plan = {
    frames: s.frames,
    sites: s.sites,
    count: s.sites.length,
    path,
    returning,
    destination,
    delivery,
  };
  routes.set(h, plan);
  return plan;
}
function routeValid(
  s: Game,
  plan: WorkerRoute | undefined,
  returning: boolean,
  destination: string,
) {
  return (
    !!plan &&
    plan.frames === s.frames &&
    plan.sites === s.sites &&
    plan.count === s.sites.length &&
    plan.returning === returning &&
    plan.destination === destination
  );
}
export function workerRouteInfo(s: Game, h: Hand) {
  const plan = routes.get(h);
  if (
    !plan ||
    plan.frames !== s.frames ||
    plan.sites !== s.sites ||
    plan.count !== s.sites.length
  )
    return;
  return {
    seconds: travelTime(
      s,
      h,
      plan.path,
      b.workerSpeed,
      pace(s, h, plan.returning),
    ),
    returning: plan.returning,
    delivery: plan.delivery,
  };
}
export const storageLimit = (s: Game) =>
  s.sites.reduce(
    (sum, t) => sum + (buildings[t.id].storage?.[t.level - 1] ?? 0),
    extraStorage(s) + b.workerStorage + development(s).storage,
  );
export function automate(
  s: Game,
  dt: number,
  changed = new Set<string>(),
  sound?: (resource: string, location: Point, deposit: boolean) => void,
) {
  if (!s.hands.length) return;
  const limit = storageLimit(s);
  let remainingPlans = b.workerPlansPerTick;
  const canPlan = () => {
    if (remainingPlans <= 0) return false;
    remainingPlans--;
    return true;
  };
  for (const h of s.hands) {
    if (workers[h.id].production) {
      process(s, h, dt, limit, canPlan);
      continue;
    }
    if (h.rest > 0) {
      h.rest = Math.max(0, h.rest - dt);
      continue;
    }
    const id = workers[h.id].resource;
    const room = limit - (s.stock[id] ?? 0);
    if (room <= 0) {
      h.work = 0;
      continue;
    }
    if (h.target && (!quantity(s, h.target) || resource(s, h.target) !== id)) {
      delete h.target;
      h.work = 0;
      routes.delete(h);
      retry.delete(h);
    }
    if (!h.target && !h.load) {
      const wait = (retry.get(h) ?? 0) - dt;
      if (wait > 0) {
        retry.set(h, wait);
        continue;
      }
      if (!canPlan()) continue;
      const choice = selectSource(s, h);
      if (!choice) {
        retry.set(h, harvest.retry);
        continue;
      }
      h.target = choice.target;
      retry.delete(h);
      recordRoute(s, h, choice.path, false, key(choice.target));
    }
    const full = h.load >= Math.min(room, loadLimit(h, s)) || !h.target;
    const destination = full ? "delivery" : key(h.target!);
    let plan = routes.get(h);
    if (!routeValid(s, plan, full, destination)) {
      const wait = (retry.get(h) ?? 0) - dt;
      if (wait > 0) {
        retry.set(h, wait);
        continue;
      }
      if (!canPlan()) continue;
      const delivery = full ? deliveryRoute(s, h, h) : undefined;
      const path = full
        ? delivery?.path
        : route(s, h, h.target!, harvest.workerReach, b.workerRouteLimit);
      if (!path) {
        routes.delete(h);
        h.work = 0;
        delete h.target;
        retry.set(h, harvest.retry);
        continue;
      }
      retry.delete(h);
      plan = recordRoute(s, h, path, full, destination, delivery?.site);
    }
    if (
      follow(
        h,
        plan!.path,
        dt * b.workerSpeed * (pace(s, h, full) + pathSpeed(s, h)),
      )
    )
      continue;
    if (full) {
      const home = s.sites[plan!.delivery ?? h.base];
      const delivered = Math.min(room, h.load);
      add(s.stock, id, delivered);
      s.deliveries += delivered;
      h.load -= delivered;
      if (delivered) sound?.(id, h, true);
      const served = s.sites.some(
        (t) =>
          t.id === "inn" &&
          distance(home, t) <= buildingRules.innRadius[t.level - 1],
      );
      h.rest = b.workerRest * (served ? buildingRules.innRest : 1);
      delete h.target;
      routes.delete(h);
      h.work = 0;
    } else if (
      (h.work +=
        dt * (1 + bonus(s, "training") + (h.level - 1) * b.trainedRate)) >=
      workTime(s, h)
    ) {
      h.work = 0;
      const gathered = take(s, h.target!, 1);
      h.load += gathered;
      if (gathered) sound?.(id, h.target!, false);
      changed.add(key(h.target!));
    }
  }
}

export function reassignmentBlock(
  s: Game,
  i: number,
  base: number,
  checkRoute = true,
) {
  const hand = s.hands[i],
    site = s.sites[base];
  if (
    !hand ||
    !site ||
    s.storey ||
    s.stairJourney ||
    hand.base === base ||
    !accepts(hand.id, site.id)
  )
    return "Choose another compatible workplace.";
  if (
    site.id === "home" &&
    (site.level < 2 ||
      s.hands.some((other) => other !== hand && other.base === base))
  )
    return "The farmhouse has room for only one household worker.";
  if (roomAt(s, base) <= 0) return "No free workstation.";
  if (checkRoute && !route(s, hand, door(site), 0, b.workerRouteLimit))
    return "The worker needs a reachable route to the workplace.";
  return "";
}
export function reassign(s: Game, i: number, base: number) {
  if (reassignmentBlock(s, i, base)) return false;
  const h = s.hands[i],
    previous = h.recipe;
  h.base = base;
  h.work = 0;
  delete h.target;
  routes.delete(h);
  retry.delete(h);
  searchOffset.delete(h);
  if (
    workers[h.id].production &&
    previous &&
    !productionOffer(s, base, previous, h)
  )
    h.recipe = "";
  return true;
}
