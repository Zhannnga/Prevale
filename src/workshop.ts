import { price } from "./economy";
import {
  balance,
  equipment,
  finishes,
  hides,
  lines,
  resources,
} from "./content";
import { tier, nextEquipment, bonus } from "./progression";
import { bill } from "./illustrations";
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
        "#" +
        hides[level].toString(16) +
        '"/><path d="M11 20H49L45 32H15Z"/><path fill="none" d="M22 13V7H38V13M19 33V52M41 33V52"/><rect x="26" y="27" width="8" height="10"/>' +
        (level === 1
          ? '<path stroke="#f8d184" d="M14 37H46M14 42H46M14 47H46"/>'
          : "") +
        (level >= 4 ? '<path stroke-width="4" d="M14 8V56M46 8V56"/>' : "") +
        (level === 3 || level === 5
          ? '<rect x="6" y="6" width="48" height="11" rx="4" fill="#abb780"/><path d="M20 6V17M40 6V17"/>'
          : "") +
        (level === 5 ? '<path d="M3 29H15V51H3ZM45 29H57V51H45Z"/>' : "") +
        (level >= 2 ? '<path d="M7 34H16V47H7ZM44 34H53V47H44Z"/>' : "")
      : '<g transform="rotate(30 30 30)"><rect fill="#9d572b" x="25" y="' +
        (slot === "food" ? 30 : 10) +
        '" width="7" height="' +
        (slot === "food" ? 25 : 45) +
        '" rx="2"/>' +
        (level >= 2 ? '<path d="M24 20H33V37H24Z"/>' : "") +
        (level >= 3 ? '<path fill="#f5de9d" d="M23 36H34V40H23Z"/>' : "") +
        heads[slot] +
        (level === 4
          ? '<path stroke="#d59533" stroke-width="3" d="M25 43H32M25 48H32M25 53H32"/>'
          : "") +
        (level && level < 4 ? '<path d="M24 43H33V51H24Z"/>' : "") +
        "</g>") +
    "</g></svg>"
  );
}
export function workshop(s: Game) {
  return Object.entries(lines)
    .map(([slot, line]) => {
      const level = tier(s, slot),
        id = nextEquipment(s, slot);
      function item(n: number) {
        const it = equipment[line[n]],
          stat =
            slot === "pack"
              ? it.capacity! + bonus(s, "carry") + " carrying capacity"
              : (it.yield ?? 1) +
                " " +
                resources[slot].label.toLowerCase() +
                " / " +
                (
                  it.seconds! /
                  (1 + Math.min(balance.maxGather, bonus(s, "gather")))
                ).toFixed(2) +
                " s";
        return `<div class="wearing">${preview(slot, n)}<div><small>${n === level ? "Equipped" : "Upgrade"} · ${n + 1}</small><strong>${it.name}</strong>${stat}</div></div>`;
      }
      return `<section class="gear-row" data-slot="${slot}">${item(level)}${id ? `<b>➜</b>${item(level + 1)}<div class="order">${bill(s, equipment[id].price)}<button class="primary" data-id="craft:${slot}:${id}" aria-disabled="${Object.entries(price(s, equipment[id].price)).some(([k, n]) => (s.stock[k] ?? 0) < n)}" aria-label="Craft and equip ${equipment[id].name}">Craft & equip</button></div>` : "<small>Best available</small>"}</section>`;
    })
    .join("");
}
