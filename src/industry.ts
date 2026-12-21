import { activeMandate } from "./undertakings";
import { atHome } from "./settlement";
import {
  balance,
  buildings,
  harvest,
  industryRules,
  recipes,
  workers,
} from "./content";
import { crosses } from "./architecture";
import { price, add } from "./economy";
import { route, follow } from "./navigation";
import { unlocked } from "./progression";
import { countries, district } from "./regions";
import type { Game, Hand } from "./state";
import type { Point } from "./content";
import { distance, hash, key } from "./world";

export const emptyIndustry = () => ({ batches: {} as Record<string, number> });
export function productionOffer(
  s: Game,
  base: number,
  id: string,
  hand?: Hand,
) {
  const site = s.sites[base];
  if (!site || !Object.hasOwn(recipes, id)) return;
  const recipe = recipes[id];
  if (site.id !== recipe.station || !unlocked(s, recipe)) return;
  if (recipe.local && (!hand || hand.level < 2)) return;
  // Older worlds permitted an efficient assignment at a sister workshop.
  // Honour the existing job until the player changes it.
  if (recipe.efficient && site.level < 2 && hand?.recipe !== id) return;
  if (
    hand &&
    (!recipe.automated || hand.base !== base || (recipe.efficient && !hand.kit))
  )
    return;
  return recipe;
}
export function atWorkplace(s: Game, base: number) {
  const site = s.sites[base];
  if (
    site &&
    activeMandate(s, "foundry") &&
    atHome(s) &&
    s.hands.some(
      (h) => h.base === base && h.level > 1 && workers[h.id].production,
    )
  )
    return true;
  return (
    !!site &&
    !s.storey &&
    !s.stairJourney &&
    distance(site, s.hero) <= buildings[site.id].radius + balance.deposit &&
    !crosses(s, s.hero, site)
  );
}
export type Production =
  | "Ready"
  | "Not enough materials"
  | "Keeping supplies in reserve"
  | "Local stock target reached"
  | "Output storage full";
export function productionStatus(
  s: Game,
  id: string,
  automated = false,
  limit = Infinity,
  count = 1,
): Production {
  const recipe = recipes[id];
  if (
    recipe.local &&
    Object.entries(recipe.output).some(
      ([r, n]) => (s.stock[r] ?? 0) + n * count > industryRules.localLimit,
    )
  )
    return "Local stock target reached";
  if (
    Object.entries(recipe.output).some(
      ([r, n]) => (s.stock[r] ?? 0) + n * count > limit,
    )
  )
    return "Output storage full";
  const inputs = Object.entries(price(s, recipe.cost)).map(
    ([r, n]) => [r, n * count] as const,
  );
  if (inputs.some(([r, n]) => (s.stock[r] ?? 0) < n))
    return "Not enough materials";
  if (
    automated &&
    inputs.some(
      ([r, n]) => (s.stock[r] ?? 0) - n < (industryRules.reserve[r] ?? 0),
    )
  )
    return "Keeping supplies in reserve";
  return "Ready";
}
function make(s: Game, id: string, count = 1) {
  const recipe = recipes[id];
  for (const [r, n] of Object.entries(price(s, recipe.cost)))
    add(s.stock, r, -n * count);
  for (const [r, n] of Object.entries(recipe.output))
    add(s.stock, r, n * count);
  s.batches[id] = (s.batches[id] ?? 0) + count;
}
export function produce(s: Game, base: number, id: string, count = 1) {
  if (count !== 1 && count !== 5) return false;
  if (
    !productionOffer(s, base, id) ||
    !atWorkplace(s, base) ||
    productionStatus(s, id, false, Infinity, count) !== "Ready"
  )
    return false;
  make(s, id, count);
  return true;
}
export function assign(s: Game, index: number, id: string) {
  const hand = s.hands[index],
    def = hand && workers[hand.id];
  if (!def?.production) return false;
  if (id && !productionOffer(s, hand.base, id, hand)) return false;
  if (hand.recipe === id) return false;
  hand.recipe = id;
  hand.work = 0;
  return true;
}
export function productionTime(s: Game, h: Hand) {
  const recipe = recipes[h.recipe ?? ""];
  return recipe
    ? recipe.seconds / (1 + (h.level - 1) * balance.trainedRate)
    : 1;
}
const productionRoutes = new WeakMap<
  Hand,
  {
    frames: Game["frames"];
    sites: Game["sites"];
    count: number;
    base: number;
    path: Point[];
    retry: number;
  }
>();
export function process(
  s: Game,
  h: Hand,
  dt: number,
  limit: number,
  canPlan = () => true,
) {
  const site = s.sites[h.base];
  const door = { x: site.x, z: site.z + harvest.door };
  if (distance(h, door) > 0.04) {
    let plan = productionRoutes.get(h);
    if (
      !plan ||
      plan.frames !== s.frames ||
      plan.sites !== s.sites ||
      plan.count !== s.sites.length ||
      plan.base !== h.base
    ) {
      if (!canPlan()) return;
      const path = route(s, h, door, 0, balance.workerRouteLimit);
      plan = {
        frames: s.frames,
        sites: s.sites,
        count: s.sites.length,
        base: h.base,
        path: path ?? [],
        retry: path ? 0 : harvest.retry,
      };
      productionRoutes.set(h, plan);
    }
    if (plan.path.length) follow(h, plan.path, dt * balance.workerSpeed);
    else if ((plan.retry -= dt) <= 0) productionRoutes.delete(h);
    return;
  }
  productionRoutes.delete(h);
  const id = h.recipe;
  if (
    !id ||
    !productionOffer(s, h.base, id, h) ||
    productionStatus(s, id, true, limit) !== "Ready"
  )
    return;
  h.work += dt;
  if (h.work >= productionTime(s, h)) {
    make(s, id);
    h.work = 0;
  }
}

// Use only otherwise empty, newly charted cells. Persist the result in the
// same terrain override table used for restored and planted deposits.
export function surveyDeposit(s: Game, fresh: Point[], border: Point) {
  if (!unlocked(s, industryRules.entry)) return;
  const candidates = fresh.filter(
    (p) =>
      s.seen.has(key(p)) &&
      !s.finds[key(p)] &&
      !s.plants[key(p)] &&
      countries[district(s.seed, p)]?.deposit,
  );
  if (!candidates.length) return;
  const kit = s.owned.includes("surveyHammer");
  if (
    hash(s.seed + 191, border.x, border.z) >=
    (kit ? industryRules.kitChance : industryRules.depositChance)
  )
    return;
  const p = candidates[0],
    id = countries[district(s.seed, p)].deposit!;
  s.plants[key(p)] = id;
  return id;
}

export function validateIndustry(s: Game) {
  if (
    !s.batches ||
    typeof s.batches !== "object" ||
    Array.isArray(s.batches) ||
    Object.entries(s.batches).some(
      ([id, n]) =>
        !Object.hasOwn(recipes, id) || !Number.isSafeInteger(n) || n < 0,
    )
  )
    throw Error("Invalid production ledger");
  for (const h of s.hands) {
    if (h.recipe === undefined) continue;
    if (
      !workers[h.id].production ||
      typeof h.recipe !== "string" ||
      (h.recipe && !productionOffer(s, h.base, h.recipe, h))
    )
      throw Error("Invalid workshop assignment");
  }
}
