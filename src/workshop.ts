import { price } from "./economy";
import { balance, equipment, lines, resources } from "./content";
import { tier, nextEquipment, bonus } from "./progression";
import { bill } from "./illustrations";
import type { Game } from "./state";

function preview(slot: string, level: number) {
  return `<img class="item" alt="" data-model="${slot}" data-tier="${level}">`;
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
