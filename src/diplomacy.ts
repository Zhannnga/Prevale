import { activeMandate, civicRules, finished } from "./undertakings";
import { industryRules, resources } from "./content";
import { workers } from "./content";
import { countries, district, esteem, frontierRules as rules } from "./regions";
import { hash, key, point } from "./world";
import { tier } from "./development";
import { atHome, atInn, inReach, nearPost } from "./settlement";
import { unlocked } from "./progression";
import { add, spend } from "./economy";
import type { Game } from "./state";
import type { Point, Goods } from "./content";

// Reserve one new clear tile. Never reroll an old survey or cover another site.
export function regionalSurvey(
  s: Game,
  fresh: Point[],
  approaches: Set<string>,
  guided: boolean,
) {
  if (!unlocked(s, rules.entry) || s.expeditions - s.lastRegion < rules.delay)
    return;
  const land = fresh.filter((p) => district(s.seed, p));
  if (!land.length) return;
  const roll = hash(s.seed + 818, land[0].x, land[0].z);
  const missing = Object.keys(countries).filter((id) => !s.bonds[id]);
  const native = land.find((p) => missing.includes(district(s.seed, p)));
  const overdue = missing.length && ++s.misses >= rules.pity;
  if (
    overdue ||
    (native && roll < rules.chance + (guided ? rules.guidedBonus : 0))
  ) {
    const p = native ?? land[0],
      site = key(p);
    const id = native
      ? district(s.seed, p)
      : missing[Math.floor(roll * missing.length)];
    s.bonds[id] = {
      site,
      welcomed: false,
      helped: false,
      hosted: false,
      trades: 0,
      rushed: false,
      order: 0,
      delivered: 0,
      rescued: false,
      linked: false,
      signed: false,
    };
    s.misses = 0;
    s.lastRegion = s.expeditions;
    return { id, position: p };
  }
  const leaf = land.find((p) => !approaches.has(key(p)));
  if (
    leaf &&
    Object.values(s.finds).filter((id) => id.endsWith("Risk")).length <
      rules.maxRisks &&
    roll > 1 - rules.risk &&
    Object.keys(s.bonds).length
  ) {
    s.lastRegion = s.expeditions;
    return { id: district(s.seed, leaf) + "Risk", position: leaf };
  }
}
type Offer = {
  useRush?: boolean;
  cargo?: Goods;
  title: string;
  cost: Goods;
  hint: string;
  ready: boolean;
};
export function offers(s: Game, id: string) {
  const choices: Record<string, Offer> = {};
  const b = s.bonds[id],
    c = countries[id];
  if (
    !Object.hasOwn(s.bonds, id) ||
    !c ||
    s.finds[b.site] !== id ||
    !s.seen.has(b.site)
  )
    return choices;
  const local = inReach(s, point(b.site)),
    home = atHome(s) || atInn(s),
    visiting = "Visit their camp.";
  if (!b.welcomed) {
    choices.meet = {
      title: "Introduce yourself",
      cost: {},
      ready: local,
      hint: visiting,
    };
    return choices;
  }
  const service = countries[s.partner]?.service;
  const friendly = esteem(b) >= 2;
  const broker = s.company.nessa;
  const connected =
    nearPost(s) &&
    Object.values(s.bonds).some((t) => t.linked && inReach(s, point(t.site)));
  const market =
    local ||
    (friendly &&
      (Object.values(s.watches).some(
        (w) => w.kind === "stall" && inReach(s, point(w.site)),
      ) ||
        (finished(s, id) && nearPost(s)) ||
        (home && (service === "caravan" || !!broker?.developed)) ||
        (connected && !!broker?.recruited)));
  const remaining = Math.max(
    0,
    rules.renewal -
      Number(s.plans.includes("exchange")) -
      (activeMandate(s, "court") ? civicRules.renewal : 0) +
      b.order -
      s.expeditions,
  );
  const deliveries = Math.max(0, rules.deliveries + b.delivered - s.deliveries);
  // Keep a paid early order for the next shortage if normal trading has
  // reopened while the player was away.
  const regular = !b.trades || !remaining || !deliveries;
  const useRush = b.rushed && !regular;
  const open = useRush || regular;
  const earn = s.seals < rules.reserve ? " · +1 seal" : " · seal purse full";
  // Disruptions redirect local demand until the last affected trail reopens.
  const disrupted = Object.values(s.finds).includes(id + "Risk");
  choices.trade = {
    useRush,
    title:
      (disrupted ? "Trail closed · Relief order for " : "Exchange for ") +
      Object.entries(c.cargo)
        .map(([k, n]) => n + " " + k)
        .join(", ") +
      (useRush ? " · Early order" : earn),
    cost: disrupted ? c.emergency : c.demand,
    ready: market && open,
    hint: !open
      ? "Next order after " +
        remaining +
        " more expeditions or " +
        deliveries +
        " more goods delivered by workers."
      : visiting,
  };
  if (c.deposit && c.industrialOrder && unlocked(s, industryRules.entry)) {
    choices.materials = {
      useRush,
      title:
        "Import " + industryRules.tradeLot + " " + resources[c.deposit].label,
      cargo: { [c.deposit]: industryRules.tradeLot },
      cost: c.industrialOrder,
      ready: market && open && !disrupted,
      hint: disrupted
        ? "Clear the local trail before importing."
        : choices.trade.hint,
    };
  }
  if (c.exportOrder && friendly && s.plans.includes("supplyGuild")) {
    const order = c.exportOrder;
    choices.export = {
      useRush,
      title:
        "Supply a guild order · " +
        Object.entries(order.cargo)
          .map(([r, n]) => n + " " + resources[r].label)
          .join(", "),
      ...order,
      ready: market && open && !disrupted,
      hint: disrupted
        ? "Clear the local trail before exporting."
        : choices.trade.hint,
    };
  }
  if (!b.hosted)
    choices.host = {
      title: "Share a feast" + earn,
      cost: atInn(s) || s.company.ivo?.recruited ? rules.lodging : rules.feast,
      ready: home || (connected && !!s.company.ivo?.developed),
      hint:
        "Return home" +
        (s.sites.some((t) => t.id === "inn")
          ? " or host at the inn for less"
          : "") +
        ".",
    };
  const expert =
    tier(s, c.staple) >= rules.expert ||
    s.hands.some((h) => h.level > 1 && workers[h.id].resource === c.staple);
  if (!b.helped && !b.rescued)
    choices.aid = {
      title: c.job + (expert ? " · skilled help" : "") + earn,
      cost: expert ? c.craft : c.materials,
      ready: local,
      hint: visiting,
    };
  if (esteem(b) >= 2 && s.partner !== id)
    choices.pact = {
      title: (b.signed ? "Renew" : "Sign") + " pact · " + rules.pact + " seals",
      cost: rules.provisions,
      ready: local && s.seals >= rules.pact && !s.trip,
      hint: "Visit with two seals between expeditions. " + c.promise,
    };
  if (s.plans.includes("exchange") && esteem(b) >= 2) {
    const others = Object.entries(s.bonds).filter(
      ([k, t]) => k !== id && esteem(t) >= 2 && (!b.linked || !t.linked),
    );
    if (!s.dispatch && others.length)
      choices.load = {
        title: "Carry guild papers to another friend",
        cost: rules.convoy,
        ready: local,
        hint: visiting,
      };
    if (s.dispatch === id)
      choices.cancel = {
        title: "Abandon papers · no refund",
        cost: {},
        ready: true,
        hint: "",
      };
    else if (s.dispatch && others.some(([k]) => k === s.dispatch))
      choices.link = {
        title: "Open a post road from " + countries[s.dispatch].people,
        cost: {},
        ready: local,
        hint: visiting,
      };
  }
  if (b.trades && !open)
    choices.rush = {
      title: "Reopen this order · 1 seal",
      ready: market && s.seals >= 1,
      cost: {},
      hint: "Bring one seal to market.",
    };
  return choices;
}
export function deal(s: Game, id: string, action: string) {
  const list = offers(s, id),
    o = list[action];
  if (!Object.hasOwn(list, action) || !o.ready || !spend(s, o.cost))
    return false;
  const b = s.bonds[id];
  if (action === "load") s.dispatch = id;
  else if (action === "cancel") s.dispatch = "";
  else if (action === "link") {
    for (const town of [b, s.bonds[s.dispatch]]) {
      if (!town.linked) s.posts.push(town.site);
      town.linked = true;
    }
    s.dispatch = "";
  } else if (action === "meet") b.welcomed = true;
  else if (action === "pact") {
    s.partner = id;
    b.signed = true;
    s.seals -= rules.pact;
  } else if (action === "rush") {
    s.seals--;
    b.rushed = true;
  } else {
    if (action === "host") b.hosted = true;
    if (action === "aid") b.helped = true;
    if (action === "trade" || o.cargo) {
      for (const [r, n] of Object.entries(o.cargo ?? countries[id].cargo))
        add(s.stock, r, n);
      b.order = s.expeditions;
      b.delivered = s.deliveries;
      b.trades++;
      if (o.useRush) {
        b.rushed = false;
        return true;
      }
    }
    s.seals = Math.min(rules.reserve, s.seals + 1);
  }
  return true;
}
