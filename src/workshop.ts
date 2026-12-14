import {
  balance,
  equipment,
  finishes,
  lines,
  resources,
  Goods,
} from "./content";
import { tier, unlocked, bonus } from "./progression";
import type { Game } from "./state";

function preview(slot: string, level: number) {
  const metal = "#" + finishes[level].toString(16);
  const heads: Record<string, string> = {
    wood: '<path d="M16 13L42 9L52 35L30 31L26 22H16Z"/><path fill="#fff4cc" d="M42 9L52 35L46 34L37 11Z"/>',
    stone:
      '<path d="M3 28L14 15L28 11L47 15L57 27L42 22L22 21Z"/><path fill="#fff4cc" d="M5 26L15 16L18 21Z"/>',
    food: '<path d="M25 31Q53 13 19 6Q61 4 46 28L31 39Z"/><path fill="#fff4cc" d="M29 31Q46 21 36 12Q50 22 32 34Z"/>',
  };
  return (
    '<svg class="item" viewBox="0 0 60 60" aria-hidden="true"><g stroke="#553823" stroke-width="1.7" stroke-linejoin="round" fill="' +
    metal +
    '">' +
    (slot === "pack"
      ? '<rect x="11" y="13" width="38" height="40" rx="7" fill="' +
        ["#bcac84", "#d2a252", "#985326", "#764123"][level] +
        '"/><path d="M11 20H49L45 32H15Z"/><path fill="none" d="M22 13V7H38V13M19 33V52M41 33V52"/><rect x="26" y="27" width="8" height="10"/>' +
        (level >= 2 ? '<path d="M7 34H16V47H7ZM44 34H53V47H44Z"/>' : "")
      : '<g transform="rotate(30 30 30)"><rect fill="#9d572b" x="25" y="' +
        (slot === "food" ? 30 : 10) +
        '" width="7" height="' +
        (slot === "food" ? 25 : 45) +
        '" rx="2"/>' +
        heads[slot] +
        (level ? '<path d="M24 43H33V51H24Z"/>' : "") +
        "</g>") +
    "</g></svg>"
  );
}
export function workshop(
  s: Game,
  entry: (
    name: string,
    desc: string,
    cost?: Goods,
    id?: string,
    label?: string,
  ) => string,
) {
  return (
    "<p>Craft from stored goods. Each item equips automatically.</p>" +
    Object.entries(lines)
      .map(([slot, line]) => {
        const level = tier(s, slot),
          current = equipment[line[level]],
          nextId = line[level + 1],
          next = equipment[nextId];
        const stats = (it: typeof current) =>
          slot === "pack"
            ? it.capacity! + bonus(s, "carry") + " carrying capacity"
            : (it.yield ?? 1) +
              " " +
              resources[slot].label.toLowerCase() +
              " every " +
              (
                it.seconds! /
                (1 + Math.min(balance.maxGather, bonus(s, "gather")))
              ).toFixed(2) +
              " s";
        const canCraft = next && unlocked(s, next);
        return (
          '<section class="gear-row"><div class="wearing">' +
          preview(slot, level) +
          "<div><small>Equipped</small><strong>" +
          current.name +
          "</strong>" +
          stats(current) +
          "</div></div>" +
          (canCraft
            ? entry(
                preview(slot, level + 1) + next.name,
                stats(next),
                next.price,
                "craft:" + slot + ":" + nextId,
                "Craft & equip",
              )
            : "") +
          "</section>"
        );
      })
      .join("")
  );
}
