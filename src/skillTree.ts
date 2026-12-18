import { skills } from "./content";
import type { Game } from "./state";
import { unlocked, bonus, capacity } from "./progression";
import { price } from "./economy";
import { bill, emblem } from "./illustrations";

export function skillTree(s: Game) {
  const ids = Object.keys(skills);
  const children = (id?: string) =>
    ids.filter((k) => skills[k].needs?.find((parent) => skills[parent]) === id);
  function node(id: string): string {
    const u = skills[id],
      owned = s.owned.includes(id);
    if (!owned && !unlocked(s, u))
      return '<div class="mystery" title="Learn the preceding skill to reveal this path">?</div>';
    const available = Object.entries(price(s, u.price)).every(
      ([k, n]) => s.stock[k] >= n,
    );
    const next = children(id);
    return `<div class="talent ${owned ? "learned" : available ? "ready" : "short"}" data-skill="${id}">
 <div class="seal">${emblem(u.effect)}</div>
 <strong>${u.name}</strong><small>${u.description}</small>
 ${owned ? "<b>✓ Learned</b>" : `<div>${bill(s, u.price)}</div><button class="primary" data-id="buy:${id}" aria-label="Learn ${u.name}" title="${available ? u.description : "Gather and store the missing goods"}" aria-disabled="${!available}">${available ? "Learn" : "Needs goods"}</button>`}
 </div>${next.length ? '<div class="link"></div>' + next.map(node).join("") : owned ? '<small class="end">◆ Complete</small>' : ""}`;
  }
  const totals: Record<string, string> = {
    gather: "Gathering +" + Math.round(100 * bonus(s, "gather")) + "%",
    stride:
      "Walking +" +
      Math.round(100 * (bonus(s, "stride") + bonus(s, "pace"))) +
      "%",
    carry: "Pack · " + capacity(s),
  };
  return (
    '<div class="branches">' +
    children()
      .map(
        (id) =>
          `<section><h3>${totals[skills[id].effect]}</h3>${node(id)}</section>`,
      )
      .join("") +
    "</div>"
  );
}
