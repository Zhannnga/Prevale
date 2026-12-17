import { visibleWork } from "./civilization";
import { works } from "./undertakings";
import { siteChoice } from "./settlement";
import { contract, canAppoint } from "./company";
import { companions, frontier } from "./frontier";
import { field, landmarks, milestones, projects, stages } from "./chapter";
import {
  buildings,
  resources,
  equipment,
  lines,
  survey,
  upgrades,
  workers,
  type Goods,
} from "./content";
import { achieved, development, metrics, benefit } from "./development";
import { beds, unlocked, nextEquipment } from "./progression";
import type { Game } from "./state";
import { offer, roomAt } from "./workers";

export type Opportunity = {
  action: string;
  page: string;
  name: string;
  cost: Goods;
  note?: string;
};

// Stable action IDs also point at the corresponding control in the game.
// Only enumerate actions whose discovery gates have already been met.
export function opportunities(s: Game) {
  const list: Opportunity[] = [];
  for (const slot of Object.keys(lines)) {
    const id = nextEquipment(s, slot);
    if (id)
      list.push({
        action: "craft:" + slot + ":" + id,
        page: "gear",
        name: equipment[id].name,
        cost: equipment[id].price,
      });
  }
  for (const [id, u] of Object.entries(upgrades)) {
    if (!s.owned.includes(id) && unlocked(s, u))
      list.push({
        action: "buy:" + id,
        page: u.group === "Skills" ? "upgrade" : "settlement",
        name: u.name,
        cost: u.price,
      });
  }
  for (const [id, b] of Object.entries(buildings)) {
    if (id !== "home" && unlocked(s, b) && !s.sites.some((t) => t.id === id))
      list.push({
        action: "place:" + id,
        page: "build",
        name: b.name,
        cost: b.price,
      });
  }
  if (benefit(s, "bridge"))
    list.push({
      action: "cross",
      page: "build",
      name: "Footbridge",
      cost: field.bridge,
      note: "Stand beside surveyed water.",
    });
  const hasRoom = s.hands.length < beds(s);
  s.sites.forEach((t, i) => {
    const b = buildings[t.id];
    if (t.level === 1 && unlocked(s, b.upgrade))
      list.push({
        action: "improve:" + i,
        page: "settlement",
        name: "Improve " + b.name + " · " + (i + 1),
        cost: b.upgrade.price,
      });
    for (const [id, r] of Object.entries(workers)) {
      const cost = offer(s, id, i);
      if (!cost) continue;
      const note =
        roomAt(s, i) <= 0
          ? "Needs a free workstation."
          : !hasRoom
            ? "Needs a free room."
            : r.production
              ? "Uses stored inputs and pauses at the reserve."
              : "Requires nearby " +
                resources[r.resource].label.toLowerCase() +
                ".";
      list.push({
        action: "hire:" + id + ":" + i,
        page: "crew",
        name: r.name + " · " + b.name + " " + (i + 1),
        cost,
        note,
      });
    }
  });
  s.hands.forEach((h, i) => {
    const r = workers[h.id];
    if (!h.kit)
      list.push({
        action: (h.level === 1 ? "train:" : "outfit:") + i,
        page: "crew",
        name: (h.level === 1 ? "Train " : "Equip ") + r.name + " #" + (i + 1),
        cost: h.level === 1 ? r.training : r.kit,
      });
  });
  if (!s.scout && unlocked(s, survey))
    list.push({
      action: "scout",
      page: "crew",
      name: "Recruit explorer",
      cost: survey.price,
    });
  if (s.scout && !s.trip) {
    list.push({
      action: "order",
      page: "crew",
      name: "Plan expedition",
      cost: survey.supplies,
    });
    if (s.scout === 1)
      list.push({
        action: "equip",
        page: "crew",
        name: "Survey kit",
        cost: survey.upgrade,
      });
  }
  for (const id of Object.keys(s.company)) {
    if (canAppoint(s, id))
      list.push({
        action: "appoint:" + id,
        page: "company",
        name: "Appoint " + companions[id].name,
        cost: frontier.councilPrice,
        note: companions[id].counsel!.effect,
      });
    const hosted = contract(s, id, true);
    if (hosted?.ready)
      list.push({
        action: "host:" + id,
        page: "company",
        name: "Host and recruit " + companions[id].name,
        cost: hosted.price,
        note: "An alternative to the usual recruitment fee.",
      });
    const offer = contract(s, id);
    if (offer?.ready)
      list.push({
        action: offer.action + ":" + id,
        page: "company",
        name:
          (offer.action === "join" ? "Recruit " : "Develop ") +
          companions[id].name,
        cost: offer.price,
      });
  }
  return list;
}
export function overview(s: Game) {
  const stage = development(s),
    next = stages[stages.indexOf(stage) + 1];
  const earned: string[] = [],
    active: string[] = [];
  const keys = ["stage:" + stage.id];
  for (const [id, m] of Object.entries(milestones)) {
    if (achieved(s, id)) {
      earned.push(id);
      keys.push("earned:" + id);
    } else if (!m.show || unlocked(s, m.show)) {
      active.push(id);
      keys.push("goal:" + id);
    }
  }
  const plans = Object.keys(projects).filter(
    (id) => !s.plans.includes(id) && unlocked(s, projects[id]),
  );
  for (const id of plans) {
    const p = projects[id];
    keys.push("project:" + id);
    if (metrics[p.progress](s) >= p.target) keys.push("ready:" + id);
  }
  const actions = opportunities(s);
  keys.push(
    ...Object.entries(s.company).map(
      ([id, m]) =>
        "member:" +
        id +
        ":" +
        (m.developed ? "master" : m.recruited ? "joined" : "known"),
    ),
    ...actions.map((a) => a.action),
    ...s.plans.map((id) => "done:" + id),
    ...Object.entries(s.finds).flatMap(([k, id]) => {
      const base = "site:" + k;
      if (landmarks[id].expansion)
        return [
          base,
          base + ":" + id,
          ...Object.keys(landmarks[id].choices)
            .filter((action) => siteChoice(s, k, action))
            .map((action) => base + ":" + id + ":" + action),
        ];
      if (!landmarks[id].once) return [base];
      return [
        base,
        ...Object.keys(landmarks[id].choices)
          .filter((action) => siteChoice(s, k, action))
          .map((action) => base + ":" + action),
      ];
    }),
  );
  if (s.plans.includes("charter")) {
    for (const id of Object.keys(works))
      if (visibleWork(s, id))
        keys.push("work:" + id + ":" + (s.works[id]?.steps.length ?? 0));
    for (const id of s.relay) keys.push("signal:" + id);
  }
  const read = new Set(s.reviewed);
  const fresh = new Set(keys.filter((id) => !read.has(id)));
  return { stage, next, earned, active, plans, actions, fresh, keys };
}
export function review(s: Game) {
  // Keep recurring actions acknowledged across trips. Retire resolved site IDs.
  s.reviewed = [
    ...new Set([
      ...s.reviewed.filter((k) => !k.startsWith("site:")),
      ...overview(s).keys,
    ]),
  ];
}
