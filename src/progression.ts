import {
  equipment,
  resources,
  lines,
  buildings,
  Effect,
  Requirements,
  upgrades,
  balance,
} from "./content";
import {
  tier,
  achieved,
  atStage,
  benefit,
  metrics,
  type Metric,
} from "./development";
export { tier } from "./development";
import { Game } from "./state";
import { spend } from "./economy";
export function bonus(s: Game, type: Effect) {
  return s.owned.reduce(
    (n, id) => n + (upgrades[id].effect === type ? upgrades[id].value : 0),
    0,
  );
}
export const capacity = (s: Game) =>
  Math.min(balance.maxPack, item(s, "pack").capacity! + bonus(s, "carry"));
export const beds = (s: Game) =>
  benefit(s, "rooms") +
  s.sites.reduce((n, t) => {
    const b = buildings[t.id];
    return (
      n +
      b.beds +
      (t.id !== "home" ? benefit(s, "workplaces") : 0) +
      (t.level > 1 && b.upgrade.effect === "beds" ? b.upgrade.value : 0)
    );
  }, 0);

export const item = (s: Game, slot: string) =>
  equipment[
    lines[resources[slot]?.tool ?? slot][tier(s, resources[slot]?.tool ?? slot)]
  ];
export const seconds = (s: Game, slot: string) =>
  item(s, slot).seconds! /
  (1 + Math.min(balance.maxGather, bonus(s, "gather")));
function has(s: Game, id: string) {
  return (
    s.plans.includes(id) ||
    s.owned.includes(id) ||
    Object.keys(lines).some((slot) =>
      lines[slot].slice(0, tier(s, slot) + 1).includes(id),
    ) ||
    s.sites.some((t) => id === t.id || (t.level > 1 && id === t.id + "+"))
  );
}
export const unlocked = (s: Game, r: Requirements): boolean =>
  (!r.master || !!s.company[r.master]?.developed) &&
  (!r.companion || !!s.company[r.companion]?.recruited) &&
  s.deliveries >= (r.deliveries ?? 0) &&
  s.expeditions >= (r.expeditions ?? 0) &&
  s.effort >= (r.effort ?? 0) &&
  (!r.stage || atStage(s, r.stage)) &&
  (!r.minimum ||
    Object.entries(r.minimum).every(
      ([id, n]) => metrics[id as Metric](s) >= n,
    )) &&
  (!r.achievement || achieved(s, r.achievement)) &&
  (!r.routes || r.routes.some((route) => unlocked(s, route))) &&
  (!r.any || r.any.some((id) => has(s, id))) &&
  (r.needs || []).every((id) => has(s, id));
export function nextEquipment(s: Game, slot: string) {
  const line = lines[slot];
  if (!Array.isArray(line)) return;
  const id = line[tier(s, slot) + 1];
  return id && unlocked(s, equipment[id]) ? id : undefined;
}
export function craft(s: Game, slot: string, id: string) {
  if (!id || nextEquipment(s, slot) !== id || !spend(s, equipment[id].price))
    return false;
  s.gear[slot] = id;
  return true;
}
export function buy(s: Game, id: string) {
  const r = upgrades[id];
  if (!r || s.owned.includes(id) || !unlocked(s, r) || !spend(s, r.price))
    return false;
  s.owned.push(id);
  return true;
}
