import { balance, buildings, lines, skills, Point, resources } from "./content";
import { projects, landmarks, field } from "./chapter";
import type { Game } from "./state";
import { add, amount, spend } from "./economy";
import { unlocked, tier } from "./progression";
import { distance, key, point, tile } from "./world";
import { open, route } from "./navigation";

export function progress(s: Game, id: string) {
  switch (projects[id].progress) {
    case "variety":
      return s.worked.length;
    case "craft":
      return Object.keys(lines).filter((k) => k !== "pack" && tier(s, k) > 0)
        .length;
    case "skills":
      return s.owned.filter((k) => skills[k]).length;
    case "survey":
      return s.expeditions;
    case "service":
      return s.deliveries;
    case "resolve":
      return s.resolved;
    case "trade":
      return s.trades;
    case "crew":
      return s.hands.filter((h) => h.level > 1).length;
  }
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
  if (!s.plans.includes("relay") || !amount(s.bag) || !spend(s, field.relay))
    return false;
  unload(s);
  return true;
}
export const atHome = (s: Game) =>
  distance(s.hero, s.sites[0]) <= balance.deposit + buildings.home.radius;
export function trade(s: Game, from: string, to: string) {
  if (
    !s.plans.includes("fair") ||
    !atHome(s) ||
    !Object.hasOwn(resources, from) ||
    !Object.hasOwn(resources, to) ||
    from === to ||
    s.deliveries < (s.trades + 1) * field.service ||
    !spend(s, { [from]: field.tradeSize })
  )
    return false;
  s.trades++;
  add(s.stock, to, field.tradeReturn);
  return true;
}
export function bridge(s: Game, p: Point) {
  const id = key(p),
    q = point(id);
  if (
    !s.plans.includes("ferry") ||
    !s.seen.has(id) ||
    !tile(s.seed, q.x, q.z).water ||
    s.bridges.includes(id) ||
    distance(s.hero, q) > field.reach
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
  if (!s.finds[id] || !s.seen.has(id)) return;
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
    if (!open(s, q)) continue;
    const path = route(s, s.hero, q, 0);
    if (path) return path;
  }
}
export function resolve(s: Game, id: string, choice: string) {
  const option = landmarks[s.finds[id]]?.choices[choice];
  if (
    !option ||
    !s.seen.has(id) ||
    distance(s.hero, point(id)) > field.reach ||
    !unlocked(s, option) ||
    !spend(s, option.cost)
  )
    return false;
  if (option.grant)
    for (const [r, n] of Object.entries(option.grant)) add(s.stock, r, n);
  if (option.post) s.posts.push(id);
  if (option.plant) s.plants[id] = option.plant;
  delete s.finds[id];
  s.resolved++;
  return true;
}
export function passage(s: Game, id: string) {
  if (!s.plans.includes("trail") || s.trip || amount(s.bag)) return false;
  const home = id === "home";
  if (
    home
      ? !s.posts.some((k) => distance(point(k), s.hero) <= field.reach)
      : !atHome(s) || !s.posts.includes(id)
  )
    return false;
  const p = home
    ? [
        { x: 0, z: 2 },
        { x: 0, z: -2 },
        { x: 2, z: 0 },
        { x: -2, z: 0 },
      ].find((q) => open(s, q))
    : point(id);
  if (!p || !open(s, p) || !spend(s, field.travel)) return false;
  Object.assign(s.hero, p);
  return true;
}
