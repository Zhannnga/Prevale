import { resources, type Goods } from "./content";
import type { Game } from "./state";
import { price } from "./economy";

const motifs: Record<string, string> = {
  build:
    '<path fill="#ffedbd" d="M6 16h20v12H6z"/><path fill="#ce6139" d="M1 17 16 3l15 14h-6l-9-8-9 8z"/><path fill="#905939" d="M13 28V18h6v10"/><path d="M6 17v11h20V17M3 28h26"/>',
  upgrade:
    '<path fill="#95b3bc" d="M3 11h26l-6 6h-4v5l5 4H8l5-4v-5z"/><path fill="#ffe197" d="M16 0l2 4 4 1-4 2-2 4-2-4-4-2 4-1zM26 2v6m-3-3h6"/>',
  crew: '<circle fill="#e39853" cx="8" cy="14" r="5"/><path fill="#bf7044" d="M1 27v-4q6-10 14 0v4z"/><path fill="#70aaa5" d="M10 29v-6q10-12 20 0v6z"/><circle fill="#ffda96" cx="20" cy="12" r="7"/><path fill="#a88253" d="M11 10h18l-4-6H15z"/>',
  company:
    '<path fill="#cc6747" d="M7 4h18v25l-9-6-9 6z"/><path d="M3 4h26" stroke="#f6d189"/><path d="M16 8l5 6-5 6-5-6z"/>',
  book: '<path fill="#f4d08b" d="M4 7 23 3l5 20-19 5z"/><path fill="#ad5138" d="M4 6 22 2l5 18-18 5z"/><path stroke="#ffe3a0" d="M8 6l4 16m1-11 8-2m-7 6 6-2"/><path fill="#cf4c34" d="M19 23l2 8 2-4 3 1-2-7"/>',
  focus:
    '<circle cx="16" cy="16" r="12" fill="#438581"/><path d="M23 6l-4 13-10 7 4-13z" fill="#fff5d4"/><path d="M23 6l-4 13-6-6z" fill="#e5683c"/>',
  gather:
    '<path d="M4 26 23 4l4 4L8 30z" fill="#ae6643"/><path fill="#acc6c9" d="M11 5l15 9-4 12-9-6 2-6-7-4z"/><path d="M13 20l9 6 1-4-9-5z" fill="#fff6d9"/>',
  stride:
    '<path d="M6 3h15l-3 16 10 4v5H6l3-16z" fill="#b66938"/><path d="M5 3h17v6H5zM6 24h23v5H6zM8 15l12 2-1 4-12-2z"/>',
  carry:
    '<path d="M11 8V3h10v5"/><rect x="5" y="7" width="22" height="22" rx="4" fill="#b36a3d"/><path d="M4 8h24l-2 9H6z" fill="#dc9e51"/><path d="M14 14h5v7h-5zM9 18v10m14-10v10"/>',
};
export function emblem(id: string) {
  return (
    '<svg class="emblem" viewBox="0 0 32 32" aria-hidden="true" fill="#ffda82" stroke="#39291e" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">' +
    motifs[id === "relay" ? "carry" : id] +
    "</svg>"
  );
}
export const icons: Record<string, string> = {
  ore: '<path fill="#a25841" d="M2 20L5 9L16 5L24 12L22 22H5Z"/><path fill="#ebad78" d="M7 13L15 9L17 12L10 16Z"/>',
  clay: '<path fill="#b97a5e" d="M1 21L6 13L10 13L16 8L22 13L25 22H3Z"/><path fill="#e5a980" d="M8 17L16 12L20 16Z"/>',
  iron: '<path fill="#7894a1" d="M2 16L7 9L23 8L25 17L20 21H2Z"/><path fill="#b1cdd5" d="M2 16L7 9L23 8L19 15Z"/>',
  brick:
    '<path fill="#c06a40" d="M2 14L12 7L24 11V19L14 24L2 20Z"/><path fill="#e09162" d="M2 14L12 7L24 11L14 18Z"/>',
  wood: '<path fill="#ae5d2d" d="M2 16L15 4Q24 3 23 13L10 24Z"/><circle fill="#ffcf84" cx="7" cy="20" r="5"/><circle fill="#b27642" cx="7" cy="20" r="2"/>',
  stone:
    '<path fill="#becdd1" d="M1 19L6 8L16 4L25 15L21 22H6Z"/><path fill="#778999" d="M6 22L12 14L16 4L25 15L21 22Z"/>',
  food: '<path fill="#92bf56" d="M12 9Q10 0 22 2Q20 9 12 9"/> <path fill="#f47042" d="M13 9C26 2 27 24 15 24H10C-1 24 0 3 13 9"/>',
};
type RequirementOptions = {
  icon?: boolean;
  progress?: boolean;
  compact?: boolean;
  credit?: Goods;
};

function requirementStatus(
  label: string,
  required: number,
  stored: number,
  credit: number,
) {
  const available = stored + credit;
  const missing = Math.max(0, required - available);
  return {
    funded: missing === 0,
    description:
      required +
      " " +
      label +
      " · " +
      stored +
      " stored" +
      (credit ? " + " + credit + " refunded" : "") +
      (missing ? " · " + missing + " more needed" : " · Affordable"),
  };
}

// Amounts are already adjusted for difficulty by the caller.
export function requirements(
  s: Game,
  cost: Goods,
  options: RequirementOptions = {},
) {
  return Object.entries(cost)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => {
      const label = resources[id].label;
      const stored = s.stock[id] ?? 0;
      const credit = options.credit?.[id] ?? 0;
      const status = requirementStatus(label, n, stored, credit);
      const icon =
        options.icon || options.compact
          ? `<svg class="resource-icon" viewBox="0 0 26 26" aria-hidden="true">${icons[id]}</svg>`
          : "";
      const quantity = n + (options.compact ? "" : " " + label);
      const display = options.progress
        ? `<span data-have>${Math.min(n, stored + credit)}/${quantity}</span>`
        : quantity;
      return `<span class="requirement${options.compact ? " cost" : ""}${status.funded ? " funded" : " unfunded"}" data-good="${id}" data-price="${n}"${credit ? ` data-credit="${credit}"` : ""} title="${status.description}" aria-label="${status.description}">${icon}${display}</span>`;
    })
    .join(options.compact ? "" : " · ");
}

// Also update long-lived controls such as the construction palette and HUD.
export function refreshRequirements(root: HTMLElement, s: Game) {
  for (const el of root.querySelectorAll<HTMLElement>(
    ".requirement[data-good]",
  )) {
    const id = el.dataset.good!;
    const required = Number(el.dataset.price);
    const stored = s.stock[id] ?? 0;
    const credit = Number(el.dataset.credit ?? 0);
    const status = requirementStatus(
      resources[id].label,
      required,
      stored,
      credit,
    );
    el.classList.toggle("funded", status.funded);
    el.classList.toggle("unfunded", !status.funded);
    el.title = status.description;
    el.setAttribute("aria-label", status.description);
    const display = el.querySelector("[data-have]");
    if (display)
      display.textContent =
        Math.min(required, stored + credit) +
        "/" +
        required +
        (el.classList.contains("cost") ? "" : " " + resources[id].label);
  }
}

export function bill(s: Game, cost: Goods) {
  return requirements(s, price(s, cost), { compact: true });
}
