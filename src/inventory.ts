import { amount } from "./economy";
import { productionOffer, productionStatus } from "./industry";
import { emblem, icons } from "./illustrations";
import { capacity, unlocked } from "./progression";
import { storageLimit } from "./workers";
import { recipes, resources, workers, industryRules } from "./content";
import type { Game } from "./state";

export const resourceIcon = (id: string) =>
  `<svg class="resource-icon" viewBox="0 0 26 26" aria-hidden="true">${icons[id]}</svg>`;
export function meter(value: number, max: number, label: string) {
  return `<progress class="ledger-meter" max="${Math.max(1, max)}" value="${Math.max(0, Math.min(value, max))}" aria-label="${label}"></progress>`;
}
export function knownResources(s: Game) {
  const ids = new Set(
    Object.keys(resources).filter((id) => resources[id].start !== undefined),
  );
  for (const id of [...Object.keys(s.stock), ...Object.keys(s.bag)])
    ids.add(id);
  for (const [key, id] of Object.entries(s.plants))
    if (s.seen.has(key)) ids.add(id);
  for (const [id, recipe] of Object.entries(recipes)) {
    if (
      s.batches[id] ||
      s.sites.some((_, i) => productionOffer(s, i, id)) ||
      s.hands.some((h) => h.recipe === id)
    )
      for (const good of [
        ...Object.keys(recipe.output),
        ...Object.keys(recipe.cost),
      ])
        ids.add(good);
  }
  return [...ids].filter((id) => Object.hasOwn(resources, id));
}
export function inventory(
  s: Game,
  button: (id: string, label: string, style?: string) => string,
) {
  const cap = capacity(s),
    packed = amount(s.bag),
    limit = storageLimit(s);
  const items = knownResources(s);
  const pack = items
    .filter((id) => s.bag[id] > 0)
    .map(
      (id) =>
        `<span class="pack-good">${resourceIcon(id)} ${resources[id].label} <b>${s.bag[id]}</b></span>`,
    )
    .join("");
  const stock = items
    .map((id) => {
      const n = s.stock[id] ?? 0;
      return `<div class="stock-row"><div>${resourceIcon(id)}<strong>${resources[id].label}</strong><b>${n}</b></div>${meter(n, limit, resources[id].label + " automated stock")}<small>${n >= limit ? "Automation at limit" : Math.max(0, limit - n) + " room for automation"}${n > limit ? " · " + (n - limit) + " above target" : ""}</small></div>`;
    })
    .join("");
  const waiting = s.hands
    .map((h) => {
      const worker = workers[h.id];
      if (worker.production) {
        const status = h.recipe
          ? productionStatus(s, h.recipe, true, limit)
          : "Paused";
        return status === "Ready"
          ? ""
          : `<li><b>${worker.name}</b> · ${status}</li>`;
      }
      if ((s.stock[worker.resource] ?? 0) >= limit)
        return `<li><b>${worker.name}</b> · ${resources[worker.resource].label} automation at limit</li>`;
      if (!h.target && !h.load && !h.rest)
        return `<li><b>${worker.name}</b> · Looking for a reachable source</li>`;
      return "";
    })
    .join("");
  return `<section class="ledger-section"><h3>${emblem("carry")} Backpack <b>${packed}/${cap}</b></h3>${meter(packed, cap, "Backpack capacity")}<div class="pack-goods">${pack || "<p>Pack is empty.</p>"}</div><small>Walk near a building to unload. Your pack holds ${cap} goods in total.</small></section>
  <section class="ledger-section"><h3>${emblem("build")} Settlement stock</h3><p>Shared goods for purchases and construction. Workers stop at <b>${limit} per resource</b>. Manual deposits${unlocked(s, industryRules.entry) ? " and manual batches" : ""} can exceed this target.</p><div class="stock-list">${stock}</div></section>
  ${waiting ? `<section class="ledger-section"><h3>${emblem("crew")} Waiting workers</h3><ul class="waiting">${waiting}</ul>${button("crew", "Open workers", "paper")}</section>` : ""}
  ${button("handbook", "Storage and production guide", "text")}`;
}
