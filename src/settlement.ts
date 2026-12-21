import { activeMandate } from "./undertakings";
import { countries, district, frontierRules } from "./regions";
import { crosses } from "./architecture";
import { contribute, policy } from "./relations";
import { frontier } from "./frontier";
import { balance, buildings, Point, resources } from "./content";
import { projects, landmarks, field } from "./chapter";
import type { Game } from "./state";
import { add, amount, spend, price } from "./economy";
import { tier, metrics, benefit } from "./development";
import { unlocked, bonus } from "./progression";
import { distance, key, point, tile } from "./world";
import { open, route } from "./navigation";

export function progress(s: Game, id: string) {
  return metrics[projects[id].progress](s);
}
export function complete(s: Game, id: string) {
  const def = projects[id];
  if (
    !def ||
    s.plans.includes(id) ||
    !unlocked(s, def) ||
    progress(s, id) < def.target ||
    !spend(s, def.price)
  )
    return false;
  s.plans.push(id);
  return true;
}
export function unload(s: Game) {
  for (const [id, n] of Object.entries(s.bag)) add(s.stock, id, n);
  s.bag = {};
}
export function relay(s: Game) {
  if (!benefit(s, "relay") || !amount(s.bag) || !spend(s, field.relay))
    return false;
  unload(s);
  return true;
}
export const inReach = (s: Game, p: Point) =>
  !s.storey &&
  !s.stairJourney &&
  distance(s.hero, p) <= field.reach &&
  !crosses(s, s.hero, p);
export const atInn = (s: Game, level = 1) =>
  !s.storey &&
  !s.stairJourney &&
  s.sites.some(
    (t) =>
      t.id === "inn" &&
      t.level >= level &&
      distance(s.hero, t) <= balance.deposit + buildings.inn.radius &&
      !crosses(s, s.hero, t),
  );
export const atHome = (s: Game) =>
  !s.storey &&
  !s.stairJourney &&
  distance(s.hero, s.sites[0]) <= balance.deposit + buildings.home.radius &&
  !crosses(s, s.hero, s.sites[0]);
export const nearPost = (s: Game, except = "") =>
  !s.storey &&
  !s.stairJourney &&
  s.posts.some((k) => k !== except && inReach(s, point(k)));
export const marketAccess = (s: Game) =>
  atHome(s) ||
  (s.owned.includes("innTrade") && atInn(s)) ||
  (policy(s, "caravans") && nearPost(s));
export const tradeYield = (s: Game) =>
  field.tradeReturn + (policy(s, "caravans") ? frontier.caravanGoods : 0);
// Round each lot before multiplying, just as for separate trades.
export const tradeCost = (s: Game, from: string, count = 1) =>
  price(s, { [from]: field.tradeSize })[from] * count;
export function trade(s: Game, from: string, to: string, count = 1) {
  if (
    (count !== 1 && count !== field.tradeBatch) ||
    !benefit(s, "market") ||
    !marketAccess(s) ||
    resources[from]?.start === undefined ||
    resources[to]?.start === undefined ||
    from === to ||
    s.deliveries < (s.trades + count) * field.service ||
    !(s.stock[from] >= tradeCost(s, from, count))
  )
    return false;
  add(s.stock, from, -tradeCost(s, from, count));
  s.trades += count;
  add(s.stock, to, count * tradeYield(s));
  return true;
}
export function bridge(s: Game, p: Point) {
  const id = key(p),
    q = point(id);
  if (
    !benefit(s, "bridge") ||
    !s.seen.has(id) ||
    !tile(s.seed, q.x, q.z).water ||
    s.bridges.includes(id) ||
    !inReach(s, q)
  )
    return false;
  const connected = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ].some(([x, z]) => {
    const near = { x: q.x + x, z: q.z + z };
    return open(s, near) && distance(s.hero, near) < 1.1;
  });
  if (!connected || !spend(s, field.bridge)) return false;
  s.bridges.push(id);
  return true;
}
export function approachFind(s: Game, id: string) {
  if (
    s.storey ||
    s.stairJourney ||
    (!s.finds[id] && !s.posts.includes(id)) ||
    !s.seen.has(id)
  )
    return;
  const p = point(id);
  const opts = [
    p,
    ...[
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ].map(([x, z]) => ({ x: x + p.x, z: z + p.z })),
  ];
  for (const q of opts.sort(
    (a, b) => distance(a, s.hero) - distance(b, s.hero),
  )) {
    if (!open(s, q) || crosses(s, q, p)) continue;
    const path = route(s, s.hero, q, 0, frontierRules.visitRange);
    if (path) return path;
  }
}
export function surveyedSides(s: Game, id: string) {
  const p = point(id);
  return [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].filter(([dx, dz]) => s.seen.has(key({ x: p.x + dx, z: p.z + dz }))).length;
}
// Site readiness is independent of walking distance and current stock.
// Reuse it when marking a previously investigated site worth revisiting.
export function siteChoice(s: Game, id: string, choice: string) {
  const choices = landmarks[s.finds[id]]?.choices;
  if (!choices || !Object.hasOwn(choices, choice) || !s.seen.has(id)) return;
  const option = choices[choice];
  if (
    (option.meet && s.company[option.meet]) ||
    !unlocked(s, option) ||
    (option.surround && surveyedSides(s, id) < 4)
  )
    return;
  const land = countries[district(s.seed, point(id))];
  if (
    land &&
    option.grant?.[land.staple] &&
    tier(s, land.staple) >= frontierRules.expert
  ) {
    const type = land.staple,
      bonus = frontierRules.salvageBonus;
    return {
      ...option,
      grant: { ...option.grant, [type]: option.grant[type] + bonus },
      description: (
        (option.description ?? "") +
        " Your tool recovers " +
        bonus +
        " extra " +
        resources[type].label.toLowerCase() +
        " here."
      ).trim(),
    };
  }
  return option;
}
export function resolve(s: Game, id: string, choice: string) {
  const option = siteChoice(s, id, choice);
  if (!option || !inReach(s, point(id)) || !spend(s, option.cost)) return false;
  if (option.meet)
    s.company[option.meet] = { recruited: false, developed: false, uses: 0 };
  if (option.seal) {
    const bond = s.bonds[s.finds[id].slice(0, -4)];
    if (bond) bond.rescued = true;
    s.cleared++;
    s.seals = Math.min(frontierRules.reserve, s.seals + 1);
  }
  if (option.record) s.records++;
  if (option.grant)
    for (const [r, n] of Object.entries(option.grant)) add(s.stock, r, n);
  if (option.post) s.posts.push(id);
  if (option.plant) s.plants[id] = option.plant;
  if (!option.next && s.guided.includes(id)) {
    contribute(s, "investigate", 1);
    s.guided = s.guided.filter((k) => k !== id);
  }
  if (option.path)
    s.frames = {
      ...s.frames,
      [id]: { "0base": { id: "path", turn: 0, paid: {} } },
    };
  if (option.next) {
    s.finds[id] = option.next;
    return true;
  }
  delete s.finds[id];
  s.resolved++;
  return true;
}
export function passage(s: Game, id: string) {
  const lanterns = activeMandate(s, "roadsmen");
  if (
    (!benefit(s, "travel") && !lanterns) ||
    s.trip ||
    (!lanterns && amount(s.bag) > bonus(s, "portage"))
  )
    return false;
  const home = id === "home";
  const atPost = nearPost(s, id);
  if (
    home
      ? !atPost && !(s.owned.includes("homeward") && atInn(s))
      : !s.posts.includes(id) ||
        (!atHome(s) && !((benefit(s, "roads") || lanterns) && atPost))
  )
    return false;
  const p = home ? landing(s) : point(id);
  if (!p || !open(s, p) || !spend(s, field.travel)) return false;
  Object.assign(s.hero, p);
  return true;
}
export function landing(s: Game) {
  return [
    { x: 0, z: 2 },
    { x: 0, z: -2 },
    { x: 2, z: 0 },
    { x: -2, z: 0 },
  ].find((q) => open(s, q));
}
