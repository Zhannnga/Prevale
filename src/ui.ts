import { settlementName, locationName } from "./locationNames";
import {
  demolitionBlock,
  demolitionRefund,
  relocationCost,
} from "./construction";
import { quantity } from "./ecology";
import { inventory } from "./inventory";
import { handbook, knownWorker, workerRequirements } from "./handbook";
import { introduction } from "./collection";
import { key } from "./world";
import { icons, emblem, requirements } from "./illustrations";
import { skillTree } from "./skillTree";
import { development } from "./development";
import {
  atWorkplace,
  productionOffer,
  productionStatus,
  productionTime,
} from "./industry";
import { atInn } from "./settlement";
import { benefit } from "./development";
import {
  survey,
  harvest,
  household,
  balance,
  buildings,
  parts,
  difficulties,
  Goods,
  resources,
  recipes,
  industryRules,
  upgrades,
  workers,
} from "./content";
import type { overview } from "./opportunities";
import { collection } from "./collection";
import { journal } from "./journal";
import { field } from "./chapter";

import { workshop } from "./workshop";
import { amount, price } from "./economy";
import {
  offer,
  accepts,
  storageLimit,
  loadLimit,
  roomAt,
  reassignmentBlock,
  workerRouteInfo,
} from "./workers";
import { beds, capacity, unlocked } from "./progression";
import { Game } from "./state";
import { slots, Saves } from "./persistence";
const emptySlot =
  '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="16" cy="16" r="13"/><path d="M16 9V23M9 16H23"/></svg>';
export const button = (id: string, label: string, style = "primary") =>
  `<button class="${style}" data-id="${id}">${label}</button>`;
export const message = (html: string, variant = "") =>
  `<section class="menu panel ${variant}">${html}</section>`;
export function title(saves: Saves) {
  const last = Number(localStorage.getItem("prevale.last"));
  let resume = "";
  if (slots.includes(last)) {
    try {
      const s = saves.load(last);
      if (s)
        resume = button(
          "load:" + last,
          "Continue · " + settlementName(s.seed),
          "",
        );
    } catch {
      /* damaged slots stay in the picker */
    }
  }
  return `<section class="opening"><h1>Prevale</h1><nav>${resume}${button("worlds", resume ? "Settlements" : "Play", "")}${button("settings", "Settings", "")}</nav></section>`;
}
export function menu(saves: Saves) {
  return message(
    "<h2>Choose a settlement</h2>" +
      slots
        .map((i) => {
          let s,
            bad = false;
          try {
            s = saves.load(i);
          } catch {
            bad = true;
          }
          return (
            '<div class="slot">' +
            button(
              (bad ? "broken" : s ? "load" : "new") + ":" + i,
              (s
                ? `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 3h26v13q0 8-13 14Q3 24 3 16z" fill="${["#35594b", "#355177", "#953e31", "#674066"][Math.abs(s.seed) % 4]}" stroke="#b07b33" stroke-width="2"/><path fill="#ffda8d" d="M16 6l8 8-8 9-8-9z"/></svg>`
                : emptySlot) +
                "<span><small>World 0" +
                i +
                (s ? " · " + difficulties[s.difficulty].label : "") +
                "</small>" +
                (bad
                  ? "Unavailable"
                  : s
                    ? settlementName(s.seed) +
                      (s.tracked
                        ? '<small title="Time tracked since the interface update">'
                        : "<small>") +
                      development(s).name +
                      " · " +
                      (s.tracked ? "Tracked " : "") +
                      Math.floor(s.played / 3600) +
                      "h " +
                      (Math.floor(s.played / 60) % 60) +
                      "m</small>"
                    : "New world") +
                "</span><i>" +
                "›" +
                "</i>",
              "world " + (s || i === 1 ? "" : "empty"),
            ) +
            (s || bad
              ? `<button class="text danger" data-id="delete:${i}" title="Delete world ${i}" aria-label="Delete world ${i}">✕</button>`
              : "") +
            "</div>"
          );
        })
        .join("") +
      button("back", "Back", "text"),
  );
}
export function goods(g: Goods) {
  return Object.entries(g)
    .map(([id, n]) => n + " " + resources[id].label)
    .join(" · ");
}
export function counters(s: Game) {
  return (
    Object.entries(s.stock)
      .map(
        ([id, n]) =>
          `<span aria-label="${resources[id].label} ${n}" title="${resources[id].label}"><svg viewBox="0 0 26 26">${icons[id] || ""}</svg><em style="font-style:normal">${resources[id].label}</em> ${n}</span>`,
      )
      .join("") +
    '<button class="pack-counter" data-id="inventory" aria-label="Inventory and backpack" title="Open inventory · Pack · ' +
    goods(s.bag) +
    '">' +
    emblem("carry") +
    "<em>Pack</em> " +
    amount(s.bag) +
    "/" +
    capacity(s) +
    "</button>"
  );
}
export function hud(s: Game) {
  return (
    '<div class="top"><div class="bar"></div>' +
    '<button class="action" data-id="pause" title="Pause · Esc" aria-label="Pause">Ⅱ</button>' +
    '</div><div class="bottom">' +
    [
      ["build", "Build"],
      ["upgrade", "Upgrades"],
      ["crew", "Workers"],
      ...(Object.keys(s.company).length ? [["company", "Company"]] : []),
      ["book", Object.keys(s.finds).length ? "Journal •" : "Journal"],
      ...(benefit(s, "relay")
        ? [["relay", "Send pack · " + price(s, field.relay).food + " food"]]
        : []),
      ["focus", "Follow"],
    ]
      .map(
        ([id, label]) =>
          `<button class="action" data-id="${id}" title="${label}${id === "focus" ? " · F" : ""}" aria-label="${label}">${emblem(id)}<span>${id === "relay" ? "Send " + requirements(s, price(s, field.relay), { compact: true }) : label}</span></button>`,
      )
      .join("") +
    '</div><div class="hint"></div>'
  );
}
export function drawer(
  s: Game,
  page: string,
  snapshot?: ReturnType<typeof overview>,
  member = "",
  place = "",
) {
  const entry = (
    name: string,
    desc: string,
    cost?: Goods,
    id = "",
    label = "Upgrade",
  ) =>
    '<div class="entry"><h3>' +
    name +
    "</h3><p>" +
    desc +
    "</p>" +
    (cost
      ? "<small>" +
        requirements(s, price(s, cost), {
          icon: ["book", "settlement", "site"].includes(page),
          progress: page === "book" || page === "company",
        }) +
        "</small>" +
        (id ? button(id, label) : "")
      : "") +
    "</div>";
  const list = Object.entries(buildings).filter(([, r]) => unlocked(s, r));
  let title = "",
    body = "";
  if (page === "company") {
    title = "Company";
    body = collection(s, entry, member);
  }
  if (page === "build") {
    title = "Construction";
    body =
      button("custom", "Build by hand") +
      button("clearLand", "Clear resources", "paper") +
      list
        .filter(([id]) => id !== "home")
        .map(([id, r]) =>
          entry(r.name, r.description, r.price, "place:" + id, "Place"),
        )
        .join("");
  }
  if (page === "build" && benefit(s, "bridge"))
    body += entry(
      "Footbridge",
      "Stand beside surveyed water and place a span. Walk onto it to build the next one.",
      field.bridge,
      "cross",
      "Place span",
    );
  if (page === "book") {
    title = "Progression journal";
    body =
      '<nav class="journal-nav">' +
      button("inventory", "Inventory", "paper") +
      button("handbook", "Handbook", "paper") +
      "</nav>" +
      journal(s, entry, button, snapshot);
  }
  if (page === "inventory") {
    title = "Inventory";
    body = inventory(s, button);
  }
  if (page === "handbook") {
    title = "Handbook";
    body = handbook(s, entry, button);
  }
  if (page === "introduction") {
    return introduction(s, member, place);
  }
  if (["upgrade", "gear", "settlement", "site"].includes(page)) {
    const group =
      page === "upgrade"
        ? "Skills"
        : page === "gear"
          ? "Equipment"
          : "Settlement";
    title =
      page === "site" ? "Improvements" : page === "gear" ? "Workshop" : group;
    if (page !== "site") {
      body =
        '<nav class="choices">' +
        [
          ["upgrade", "Skills"],
          ["gear", "Workshop"],
          ["settlement", "Settlement"],
        ]
          .map(([id, name]) =>
            button(id, name, id === page ? "primary" : "paper"),
          )
          .join("") +
        "</nav>";
      if (page === "upgrade") body += skillTree(s);
      else if (page === "gear") body += workshop(s);
      else
        body +=
          '<div class="settlement-heading">' +
          emblem("build") +
          "<div><h3>" +
          settlementName(s.seed) +
          "</h3><p>" +
          development(s).name +
          "</p></div></div>" +
          Object.entries(upgrades)
            .filter(
              ([id, u]) =>
                u.group === group && (s.owned.includes(id) || unlocked(s, u)),
            )
            .map(([id, u]) => {
              const owned = s.owned.includes(id);
              const parent = u.needs?.find((k) => upgrades[k]?.group === group);
              return entry(
                (parent ? "↳ " : "") + u.name + (owned ? " ✓" : ""),
                u.description,
                owned ? undefined : u.price,
                "buy:" + id,
                group === "Skills" ? "Learn" : "Upgrade",
              );
            })
            .join("");
    }
    if (page === "settlement" || page === "site") {
      body += s.sites
        .map((t, i) => {
          const r = buildings[t.id];
          const main = entry(
            emblem("build") + r.name + " · " + t.level,
            '<small class="place-label">' +
              locationName(s, key(t), "workplace") +
              "</small>" +
              r.description +
              (t.level > 1
                ? "<br><b>Fully improved</b> · " + r.upgrade.text
                : unlocked(s, r.upgrade)
                  ? "<br><b>Upgrade</b> · " + r.upgrade.text
                  : ""),
            t.level === 1 && unlocked(s, r.upgrade)
              ? r.upgrade.price
              : undefined,
            "improve:" + i,
          );
          const local = atWorkplace(s, i);
          const batches = Object.keys(recipes)
            .flatMap((id) => {
              const recipe = productionOffer(s, i, id);
              if (!recipe) return [];
              return (
                entry(
                  recipe.name,
                  "Makes " +
                    goods(recipe.output) +
                    ". " +
                    (local ? "" : "Walk near the workplace to make a batch."),
                  recipe.cost,
                  local ? "produce:" + i + ":" + id : "",
                  "Make batch",
                ) +
                (local &&
                productionStatus(s, id, false, Infinity, 5) === "Ready"
                  ? button(
                      "batch:" + i + ":" + id,
                      "Make five batches · " +
                        requirements(
                          s,
                          Object.fromEntries(
                            Object.entries(price(s, recipe.cost)).map(
                              ([id, n]) => [id, n * 5],
                            ),
                          ),
                        ),
                      "paper",
                    )
                  : "")
              );
            })
            .join("");
          let management = "";
          if (t.id !== "home") {
            const reason = demolitionBlock(s, i);
            const refund = goods(demolitionRefund(s, i));
            management =
              button(
                "relocate:" + i,
                "Move building · " + requirements(s, relocationCost(s, i)),
                "paper",
              ) +
              (reason
                ? "<p>" + reason + "</p>"
                : member === "demolish:" + i
                  ? "<p>Remove this building permanently. Recover " +
                    (refund || "nothing") +
                    ".</p>" +
                    button(
                      "demolishConfirm:" + i,
                      "Confirm demolition",
                      "paper danger",
                    ) +
                    button("cancelDemolish", "Cancel", "text")
                  : button(
                      "demolish:" + i,
                      "Demolish · " +
                        (refund ? "Recover " + refund : "No salvage"),
                      "text danger",
                    ));
          }
          return (
            '<section data-site="' +
            i +
            '">' +
            main +
            batches +
            management +
            "</section>"
          );
        })
        .join("");
    }
  }
  if (page === "crew") {
    const selected = member.startsWith("worker:")
      ? Number(member.slice(7))
      : -1;
    const individual = s.hands[selected];
    title = individual
      ? workers[individual.id].name + " #" + (selected + 1)
      : "Workers · " + s.hands.length + "/" + beds(s);
    if (individual) body = button("workerList", "‹ All workers", "text");
    else {
      if (!beds(s))
        body = "<p>Improve your farmhouse to make room for a worker.</p>";
      else if (
        !s.hands.length &&
        !s.sites.some((_, i) =>
          Object.keys(workers).some((id) => offer(s, id, i)),
        )
      )
        body =
          "<p>Improve a gathering tool in the workshop to attract a local hire.</p>";
      if (s.hands.length || s.sites.some((t) => t.id === "hall"))
        body +=
          "<p>Workers pause at " +
          storageLimit(s) +
          " stored goods per resource. You can still unload by hand.</p>";
      body +=
        button("handbook", "Recruitment and workplace guide", "text") +
        button("inventory", "Check stores", "text");
      if (s.scout || unlocked(s, survey)) {
        if (!s.scout)
          body += entry(
            "Explorer",
            "Survey the frontier from your character’s location.",
            survey.price,
            "scout",
            "Recruit",
          );
        else if (s.trip)
          body += entry(
            "Explorer",
            s.trip.returning
              ? "Returning to camp"
              : "Travelling to the frontier",
          );
        else {
          body += entry(
            "Explorer",
            "Choose fog beside reachable land. Supplies are spent on departure." +
              (atInn(s, 2) ? " You’ll travel faster from here." : ""),
            survey.supplies,
            "order",
            "Plan expedition",
          );
          if (s.scout === 1)
            body += entry(
              "Survey kit",
              "Your explorer can map one extra tile on each expedition.",
              survey.upgrade,
              "equip",
            );
        }
      }
      s.sites.forEach((t, i) => {
        for (const [id, r] of Object.entries(workers)) {
          const cost = offer(s, id, i);
          if (cost)
            body += entry(
              r.name +
                " · " +
                buildings[t.id].name +
                " · " +
                locationName(s, key(t), "workplace"),
              r.description +
                (t.id === "home"
                  ? " Only one worker can start here. Training removes the farmhouse slowdown."
                  : "") +
                (t.id === "home"
                  ? " "
                  : " Free workstations · " +
                    Math.max(0, roomAt(s, i)) +
                    ". ") +
                workerRequirements(s, id, i),
              cost,
              "hire:" + id + ":" + i,
              "Recruit",
            );
          else if (
            knownWorker(s, id) &&
            (t.id !== "home" || !s.hands.length) &&
            (t.id !== "home" || id === "forester") &&
            accepts(id, t.id)
          )
            body += entry(
              r.name,
              "Recruitment requirements · " + workerRequirements(s, id, i),
              t.id === "home" ? household.price : r.price,
            );
        }
      });
    }
    s.hands.forEach((h, i) => {
      if (individual && i !== selected) return;
      const def = workers[h.id];
      const route = workerRouteInfo(s, h);
      const workplace = s.sites[h.base];
      const workplaceName =
        buildings[workplace.id].name +
        " · " +
        locationName(s, key(workplace), "workplace");
      const detail = individual
        ? "<p><b>Workplace</b> · " +
          workplaceName +
          "<br>Training · " +
          h.level +
          "/2 · " +
          (h.kit ? "Equipped" : "Standard gear") +
          (route?.seconds
            ? "<br>" +
              (route.returning ? "Delivering" : "Travelling") +
              " · " +
              Math.ceil(route.seconds) +
              " s remaining"
            : "") +
          (h.target
            ? "<br>Source · " +
              locationName(s, key(h.target), "deposit") +
              " · " +
              quantity(s, h.target) +
              " remaining"
            : "") +
          "</p>" +
          button("locateWorker:" + i, "Find worker on map", "paper") +
          s.sites
            .map((site, b) =>
              reassignmentBlock(s, i, b, false)
                ? ""
                : button(
                    "reassign:" + i + ":" + b,
                    "Reassign to " +
                      buildings[site.id].name +
                      " · " +
                      locationName(s, key(site), "workplace"),
                    "paper",
                  ),
            )
            .join("")
        : button(
            "workerProfile:" + i,
            "View " + def.name + " #" + (i + 1) + " · " + workplaceName,
            "paper",
          );
      body += detail;
      if (def.production) {
        const current = h.recipe;
        const state =
          Math.hypot(h.x - workplace.x, h.z - workplace.z - harvest.door) > 0.04
            ? "Travelling to workplace"
            : current
              ? productionStatus(s, current, true, storageLimit(s))
              : "Paused";
        const options = Object.keys(recipes)
          .flatMap((id) => {
            const r = productionOffer(s, h.base, id, h);
            return r && id !== current
              ? button(
                  "assign:" + i + ":" + id,
                  r.name +
                    " · " +
                    requirements(s, price(s, r.cost)) +
                    " → " +
                    goods(r.output),
                  "paper",
                )
              : [];
          })
          .join("");
        const upgrade = h.level === 1 ? "train" : !h.kit ? "outfit" : "";
        body += entry(
          individual ? "Production and development" : def.name + " #" + (i + 1),
          (current
            ? recipes[current].name +
              " · " +
              (state === "Ready"
                ? productionTime(s, h).toFixed(0) + " s per batch"
                : state)
            : state) +
            (current
              ? ". Uses " +
                requirements(s, price(s, recipes[current].cost)) +
                " for " +
                goods(recipes[current].output)
              : "") +
            (h.level > 1
              ? ". Local preparation stops at " +
                industryRules.localLimit +
                " finished goods"
              : "") +
            ". Keeps " +
            goods(industryRules.reserve) +
            " for other work. " +
            (upgrade === "train"
              ? "Train to work faster and prepare local supplies without repeated trips."
              : upgrade === "outfit"
                ? "Equipped artisans can choose the improved workplace’s fuel-saving recipe."
                : ""),
          upgrade === "train" ? def.training : upgrade ? def.kit : undefined,
          upgrade ? upgrade + ":" + i : "",
          upgrade === "train" ? "Train" : "Equip",
        );
        body +=
          options +
          (current ? button("assign:" + i, "Pause production", "paper") : "");
        return;
      }
      const action = h.level === 1 ? "train" : !h.kit ? "outfit" : "";
      body += entry(
        individual ? "Duties and development" : def.name + " #" + (i + 1),
        ((s.stock[def.resource] ?? 0) >= storageLimit(s)
          ? "Automation at stock target · spend goods or expand automatic storage"
          : h.rest
            ? "Resting"
            : route?.returning || h.load >= loadLimit(h, s)
              ? "Returning"
              : h.target
                ? route?.seconds
                  ? "Travelling to source"
                  : "Gathering"
                : "Looking for supplies") +
          " · " +
          "Load " +
          h.load +
          "/" +
          loadLimit(h, s) +
          " · " +
          (action === "train"
            ? "Training adds " +
              Math.round(balance.trainedRate * 100) +
              "% base productivity." +
              (s.sites[h.base].id === "home"
                ? " Removes the farmhouse slowdown too."
                : "")
            : action
              ? "Hauling gear adds " +
                balance.extraLoad +
                " goods per trip and " +
                Math.round(balance.haulingPace * 100) +
                "% return speed."
              : "Trained and equipped."),
        action === "train" ? def.training : action ? def.kit : undefined,
        action + ":" + i,
        action === "train" ? "Train" : "Equip",
      );
    });
  }
  return (
    '<section class="drawer panel ' +
    page +
    '">' +
    '<button class="close" data-id="close" aria-label="Close" title="Close · Esc">×</button>' +
    "<h2>" +
    title +
    "</h2>" +
    body +
    "</section>"
  );
}
