import { balance as b, Point, workers } from "./content";
import { route, follow } from "./navigation";
import { Hand, Game } from "./state";
import { add, spend } from "./economy";
import { beds, bonus, unlocked } from "./progression";
import { distance, disk, key, tile } from "./world";
export function source(s: Game, id: string, i: number) {
  const site = s.sites[i],
    r = workers[id];
  if (!site || !r || site.id !== r.station) return;
  const candidates: Point[] = [];
  disk(site, b.search, (x, z) => {
    const p = { x, z };
    if (s.seen.has(key(p)) && tile(s.seed, x, z).node === r.resource)
      candidates.push(p);
  });
  return candidates
    .sort((a, b) => distance(a, site) - distance(b, site))
    .find((p) => route(s, { x: site.x, z: site.z + 1.55 }, p, 0.84, 14));
}
export function hire(s: Game, id: string, base: number) {
  const r = workers[id],
    target = source(s, id, base);
  if (
    !target ||
    !unlocked(s, r) ||
    s.hands.length >= beds(s) ||
    !spend(s, r.price)
  )
    return false;
  const { x, z } = s.sites[base];
  s.hands.push({
    x,
    z: z + 1.55,
    id,
    base,
    level: 1,
    work: 0,
    load: 0,
    target,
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
  { sites: number; path: Point[]; returning: boolean }
>();
export function automate(s: Game, dt: number) {
  for (const h of s.hands) {
    const id = workers[h.id].resource,
      home = s.sites[h.base];
    h.target ??= source(s, h.id, h.base);
    if (!h.target) continue;
    const full = h.load >= b.load;
    let plan = routes.get(h);
    if (!plan || plan.sites !== s.sites.length || plan.returning !== full) {
      const path = route(
        s,
        h,
        full ? { x: home.x, z: home.z + 1.55 } : h.target,
        full ? 0 : 0.84,
        20,
      );
      if (!path) {
        h.target = undefined;
        continue;
      }
      plan = { sites: s.sites.length, path, returning: full };
      routes.set(h, plan);
    }
    if (follow(h, plan.path, dt * b.workerSpeed * (1 + bonus(s, "pace"))))
      continue;
    if (full) {
      add(s.stock, id, h.load);
      h.load = 0;
      h.target = source(s, h.id, h.base);
    } else if (
      (h.work += dt * (1 + bonus(s, "training") + (h.level - 1) * 0.5)) >=
      b.workerWork
    ) {
      h.work = 0;
      h.load++;
    }
  }
}
