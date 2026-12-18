import { activeMandate, civicRules } from "./undertakings";
import { process, productionTime } from "./industry";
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
import { route, follow } from "./navigation";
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
export function source(s: Game, id: string, i: number) {
  const site = s.sites[i],
    r = workers[id];
  if (!site || !r || r.production || !accepts(id, site.id)) return;
  const candidates: Point[] = [];
  disk(site, b.search, (x, z) => {
    const p = { x, z };
    if (resource(s, p) === r.resource && quantity(s, p)) candidates.push(p);
  });
  return candidates
    .sort((a, b) => distance(a, site) - distance(b, site))
    .find((p) =>
      route(
        s,
        { x: site.x, z: site.z + harvest.door },
        p,
        harvest.workerReach,
        14,
      ),
    );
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
const routes = new WeakMap<
  Hand,
  { frames: Game["frames"]; sites: number; path: Point[]; returning: boolean }
>();
const retry = new WeakMap<Hand, number>();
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
  for (const h of s.hands) {
    if (workers[h.id].production) {
      process(s, h, dt, limit);
      continue;
    }
    if (h.rest > 0) {
      h.rest = Math.max(0, h.rest - dt);
      continue;
    }
    const id = workers[h.id].resource,
      home = s.sites[h.base];
    const room = limit - (s.stock[id] ?? 0);
    if (room <= 0) {
      h.work = 0;
      continue;
    }
    if (h.target && (!quantity(s, h.target) || resource(s, h.target) !== id)) {
      delete h.target;
      h.work = 0;
      routes.delete(h);
    }
    if (!h.target && !h.load) {
      const wait = (retry.get(h) ?? 0) - dt;
      if (wait > 0) {
        retry.set(h, wait);
        continue;
      }
      const next = source(s, h.id, h.base);
      if (next) h.target = next;
      else delete h.target;
      if (!h.target) {
        retry.set(h, harvest.retry);
        continue;
      }
      retry.delete(h);
    }
    const full = h.load >= Math.min(room, loadLimit(h, s)) || !h.target;
    let plan = routes.get(h);
    if (
      !plan ||
      plan.frames !== s.frames ||
      plan.sites !== s.sites.length ||
      plan.returning !== full
    ) {
      const path = route(
        s,
        h,
        full ? { x: home.x, z: home.z + harvest.door } : h.target!,
        full ? 0 : harvest.workerReach,
        20,
      );
      if (!path) {
        routes.delete(h);
        h.work = 0;
        delete h.target;
        continue;
      }
      plan = { frames: s.frames, sites: s.sites.length, path, returning: full };
      routes.set(h, plan);
    }
    if (
      follow(
        h,
        plan.path,
        dt *
          b.workerSpeed *
          (1 +
            bonus(s, "pace") +
            (h.kit && full ? b.haulingPace : 0) +
            pathSpeed(s, h) +
            (activeMandate(s, "granary") ? civicRules.crewPace : 0)),
      )
    )
      continue;
    if (full) {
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
      const next = source(s, h.id, h.base);
      if (next) h.target = next;
      else delete h.target;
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
