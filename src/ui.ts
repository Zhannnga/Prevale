import { icons, emblem } from "./illustrations";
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
import { offer, hiringBlock, storageLimit, loadLimit, roomAt } from "./workers";
import { beds, capacity, unlocked } from "./progression";
import { Game } from "./state";
import { slots, Saves } from "./persistence";
const crest = `<svg class="crest" viewBox="0 0 180 70" aria-hidden="true"><g fill="#efbd62" stroke="#ffe1a3" stroke-width="1.5"><path d="M65 16l15 12L90 6l10 22 15-12-6 25H71zM72 46h36v4H72z"/><path fill="#325045" d="M90 20l5 10-5 7-5-7z"/>${["", "translate(180 0) scale(-1 1)"].map((t) => `<g transform="${t}"><path fill="none" d="M81 62Q37 58 24 17"/>${[0, 1, 2, 3].map((i) => `<path transform="translate(${27 + i * 11} ${28 + i * 10 - i * i}) rotate(${-i * 9})" d="M0 0Q-13-1-17-12Q-5-11 0 0Q-6-10 1-19Q7-9 0 0"/>`).join("")}</g>`).join("")}</g></svg>`;
function identity(seed: number) {
  return (
    ["Ash", "Birch", "Oak", "Willow", "Hazel", "Pine", "Elm", "Alder"][
      Math.abs(seed) % 8
    ] +
    ["ford", "field", "haven", "wick", "brook", "moor", "vale", "stead"][
      Math.floor(Math.abs(seed) / 8) % 8
    ]
  );
}
const emptySlot =
  '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="16" cy="16" r="13"/><path d="M16 9V23M9 16H23"/></svg>';
export const button = (id: string, label: string, style = "primary") =>
  `<button class="${style}" data-id="${id}">${label}</button>`;
export const message = (html: string) =>
  `<section class="menu panel">${html}</section>`;
export function menu(saves: Saves) {
  return message(
    '<div class="standard">' +
      crest +
      '<h1>Prevale</h1><div class="rule">Choose a settlement</div>' +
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
                    ? identity(s.seed) +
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
      button("settings", "⚙ &nbsp; Settings", "text") +
      "</div>",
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
    '<b title="Pack · ' +
    goods(s.bag) +
    '">' +
    emblem("carry") +
    amount(s.bag) +
    "/" +
    capacity(s) +
    "</b>"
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
          `<button class="action" data-id="${id}" title="${label}${id === "focus" ? " · F" : ""}" aria-label="${label}">${emblem(id)}<span>${id === "relay" ? "Send" : label}</span></button>`,
      )
      .join("") +
    '</div><div class="hint"></div>'
  );
}
export function drawer(
  s: Game,
  page: string,
  snapshot?: ReturnType<typeof overview>,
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
        Object.entries(price(s, cost))
          .map(
            ([key, n]) =>
              '<span data-good="' +
              key +
              '" data-price="' +
              n +
              '">' +
              (page === "book" || page === "company"
                ? Math.min(n, s.stock[key] ?? 0) + "/"
                : "") +
              n +
              " " +
              resources[key].label +
              "</span>",
          )
          .join(" · ") +
        "</small>" +
        (id ? button(id, label) : "")
      : "") +
    "</div>";
  const list = Object.entries(buildings).filter(([, r]) => unlocked(s, r));
  let title = "",
    body = "";
  if (page === "company") {
    title = "Company";
    body = collection(s, entry);
  }
  if (page === "build") {
    title = "Construction";
    body =
      button("custom", "Build by hand") +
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
      journal(s, entry, button, snapshot) +
      '<details data-key="handbook"><summary>Controls and building guide</summary>' +
      "<p>WASD to walk. Click the base of a tree, rock or berry bush to gather continuously. E selects a nearby source. Fresh sites give a quick first harvest. When the ring glows, press E or click the same site for an extra strike. Focus carries between sites. Gold marks larger supplies, green faster recovery and blue faster focus. Walk to stop. Bring your pack to a building. Supplies are finite. Leave depleted sites to recover while you work elsewhere. Only surveyed ground is accessible.</p><p>Pan with two fingers, right drag or arrows. Zoom with a pinch, mouse wheel or +/−. F follows your character. Click a building to improve it.</p>" +
      entry(
        "Build by hand",
        "Choose Build, then Build by hand. Click to lay foundations. R turns a piece or picks a wall edge. Add stairs, then press Q to extend the upper floor over foundations. X dismantles a matching piece. Esc finishes building. Stand on stairs and press Space to climb or descend. Only settlement buildings house workers.<br><b>Available</b> · " +
          Object.values(parts)
            .filter((d) => unlocked(s, d))
            .map((d) => d.name)
            .join(" · "),
      ) +
      list
        .map(([, r]) =>
          entry(
            r.name,
            r.description +
              (unlocked(s, r.upgrade)
                ? "<br><b>Upgrade</b> · " + r.upgrade.text
                : ""),
          ),
        )
        .join("") +
      "</details>";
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
        body += Object.entries(upgrades)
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
            r.name + " · " + t.level,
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
                      "Make five batches",
                      "paper",
                    )
                  : "")
              );
            })
            .join("");
          return (
            '<section data-site="' + i + '">' + main + batches + "</section>"
          );
        })
        .join("");
    }
  }
  if (page === "crew") {
    title = "Workers · " + s.hands.length + "/" + beds(s);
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
          s.trip.returning ? "Returning to camp" : "Travelling to the frontier",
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
            r.name + " · " + buildings[t.id].name + " " + (i + 1),
            r.description +
              (t.id === "home"
                ? " Only one worker can start here. Training removes the farmhouse slowdown."
                : "") +
              (t.id === "home"
                ? " "
                : " Free workstations · " + Math.max(0, roomAt(s, i)) + ". ") +
              hiringBlock(s, i),
            cost,
            "hire:" + id + ":" + i,
            "Recruit",
          );
      }
    });
    s.hands.forEach((h, i) => {
      const def = workers[h.id];
      if (def.production) {
        const current = h.recipe;
        const state = current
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
                    goods(price(s, r.cost)) +
                    " → " +
                    goods(r.output),
                  "paper",
                )
              : [];
          })
          .join("");
        const upgrade = h.level === 1 ? "train" : !h.kit ? "outfit" : "";
        body += entry(
          def.name + " #" + (i + 1),
          (current
            ? recipes[current].name +
              " · " +
              (state === "Ready"
                ? productionTime(s, h).toFixed(0) + " s per batch"
                : state)
            : state) +
            (current
              ? ". Uses " +
                goods(price(s, recipes[current].cost)) +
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
        def.name + " #" + (i + 1),
        ((s.stock[def.resource] ?? 0) >= storageLimit(s)
          ? "Storage full · spend goods or add storage"
          : h.rest
            ? "Resting"
            : h.load >= loadLimit(h, s)
              ? "Returning"
              : h.target
                ? "Gathering"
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
