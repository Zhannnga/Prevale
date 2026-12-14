import { buildings, Effect, Requirements, upgrades, balance } from "./content";
import { Game } from "./state";
import { spend } from "./economy";
export function bonus(s: Game, type: Effect) {
  return s.owned.reduce(
    (n, id) => n + (upgrades[id].effect === type ? upgrades[id].value : 0),
    0,
  );
}
export const capacity = (s: Game) =>
  Math.min(balance.maxPack, balance.pack + bonus(s, "carry"));
export const beds = (s: Game) =>
  s.sites.reduce((n, t) => {
    const b = buildings[t.id];
    return (
      n +
      b.beds +
      (t.level > 1 && b.upgrade.effect === "beds" ? b.upgrade.value : 0)
    );
  }, 0);
export const unlocked = (s: Game, r: Requirements) =>
  s.deliveries >= (r.deliveries ?? 0) &&
  s.expeditions >= (r.expeditions ?? 0) &&
  s.effort >= (r.effort || 0) &&
  (r.needs || []).every(
    (id) =>
      s.owned.includes(id) ||
      s.sites.some((t) => id === t.id || (t.level > 1 && id === t.id + "+")),
  );
export function buy(s: Game, id: string) {
  const r = upgrades[id];
  if (!r || s.owned.includes(id) || !unlocked(s, r) || !spend(s, r.price))
    return false;
  s.owned.push(id);
  return true;
}
