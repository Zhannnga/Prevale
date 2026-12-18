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
import { beds, capacity, unlocked, bonus } from "./progression";
import { Game } from "./state";
import { slots, Saves } from "./persistence";
const crest = `<svg class="crest" viewBox="0 0 100 86"><path fill="#173f37" stroke="#a87228" stroke-width="3" d="M14 7Q50 15 86 7V40Q85 66 50 82Q15 66 14 40Z"/><path fill="none" stroke="#eec377" d="M20 14Q50 20 80 14V41Q77 65 50 75Q23 63 20 41Z"/><path fill="#f4c05c" d="M28 30L41 39L50 24L59 39L72 30L66 50H34ZM34 53H66V57H34Z"/></svg>`;
const icon = (saved: boolean) =>
  `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">${saved ? '<path d="M3 28V6H7V10H11V6H15V14H19V6H23V10H27V6H30V28H20V22Q16 16 12 22V28Z"/>' : '<circle cx="16" cy="16" r="13"/><path d="M16 9V23M9 16H23"/>'}</svg>`;
export const button = (id: string, label: string, style = "primary") =>
  `<button class="${style}" data-id="${id}">${label}</button>`;
export const message = (html: string) =>
  `<section class="menu panel">${html}</section>`;
export function menu(saves: Saves) {
  return message(
    crest +
      '<h1>Kingdom<span>Ascension</span></h1><div class="rule">Choose a world</div>' +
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
              icon(!!s) +
                "<span><small>World 0" +
                i +
                (s ? " · " + difficulties[s.difficulty].label : "") +
                "</small>" +
                (bad ? "Unavailable" : s ? "Continue" : "New world") +
                "</span><i>" +
                "›" +
                "</i>",
              "world " + (s || i === 1 ? "" : "empty"),
            ) +
            (s || bad ? button("delete:" + i, "✕", "text danger") : "") +
            "</div>"
          );
        })
        .join("") +
      button("settings", "⚙ &nbsp; Settings", "text"),
  );
}
const icons: Record<string, string> = {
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
          `<span title="${resources[id].label}"><svg viewBox="0 0 26 26">${icons[id] || ""}</svg><em style="font-style:normal">${resources[id].label}</em> ${n}</span>`,
      )
      .join("") +
    '<b title="' +
    goods(s.bag) +
    '">Pack ' +
    amount(s.bag) +
    "/" +
    capacity(s) +
    "</b>"
  );
}
export function hud(s: Game) {
  return (
    '<div class="top"><div class="bar"></div>' +
    button("pause", "Ⅱ", "action") +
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
      ["focus", "◎ Follow [F]"],
    ]
      .map(([id, label]) => button(id, label, "action"))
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
      if (page === "upgrade")
        body +=
          "<p>Gathering +" +
          Math.round(bonus(s, "gather") * 100) +
          "% · Walking +" +
          Math.round((bonus(s, "stride") + bonus(s, "pace")) * 100) +
          "% · Pack " +
          capacity(s) +
          "</p>";
      if (page === "gear") body += workshop(s, entry);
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
    '<section class="drawer panel">' +
    button("close", "×", "close") +
    "<h2>" +
    title +
    "</h2>" +
    body +
    "</section>"
  );
}
