import { emblem } from "./illustrations";
import { meter, resourceIcon } from "./inventory";
import { locationName, settlementName } from "./locationNames";
import { activeMandate } from "./undertakings";
import { civicJournal } from "./civicJournal";
import { industryRules } from "./content";
import { offers } from "./diplomacy";
import { countries, district, esteem, frontierRules } from "./regions";
import { companions } from "./frontier";
import { policy } from "./relations";
import { tier, benefit, metrics } from "./development";
import { field, projects, landmarks, milestones } from "./chapter";
import { resources, Goods } from "./content";
import { distance, point } from "./world";
import {
  progress,
  marketAccess,
  inReach,
  tradeYield,
  tradeCost,
  surveyedSides,
  siteChoice,
} from "./settlement";
import { unlocked, bonus } from "./progression";
import { overview } from "./opportunities";
import { price } from "./economy";
import type { Game } from "./state";

export type Entry = (
  name: string,
  text: string,
  cost?: Goods,
  id?: string,
  label?: string,
) => string;
type Button = (id: string, label: string, style?: string) => string;

const sectionIcons: Record<string, string> = {
  goals: "book",
  paths: "book",
  sites: "focus",
  options: "upgrade",
  other: "book",
  projects: "build",
  deposits: "gather",
  earned: "company",
  services: "carry",
};
const pages: Record<string, string> = {
  company: "Company",
  gear: "Workshop",
  upgrade: "Skills",
  build: "Build",
  crew: "Workers",
  settlement: "Settlement",
};
function section(
  key: string,
  title: string,
  content: string,
  expanded = false,
) {
  return content
    ? '<details data-key="' +
        key +
        '"' +
        (expanded ? " open" : "") +
        "><summary>" +
        emblem(sectionIcons[key] ?? "book") +
        title +
        "</summary>" +
        content +
        "</details>"
    : "";
}
export function journal(
  s: Game,
  entry: Entry,
  button: Button,
  snapshot = overview(s),
) {
  const { stage, next, earned, active, plans, actions, fresh } = snapshot;
  const mark = (id: string) =>
    fresh.has(id) ? '<small class="new">New ·</small> ' : "";
  const remaining = next
    ? next.required - next.goals.filter((id) => earned.includes(id)).length
    : 0;
  const upcoming = active.filter((id) => next?.goals.includes(id));
  const goal = (id: string) => {
    const m = milestones[id];
    const value = Math.min(metrics[m.metric](s), m.target);
    const label =
      '<span class="objective-copy">' +
      (m.target === 1
        ? '<span aria-hidden="true" class="goal-mark">◇</span> '
        : "") +
      (fresh.has("goal:" + id) && m.show
        ? '<small class="new">New</small> '
        : "") +
      m.task +
      "</span><b>" +
      value +
      "/" +
      m.target +
      "</b>";
    const progressBar = meter(value, m.target, m.task);
    return (
      '<div class="journal-goal">' +
      (m.page
        ? button("go:" + m.page, label, "objective")
        : '<div class="goal-label">' + label + "</div>") +
      (m.target > 1 ? progressBar : "") +
      "</div>"
    );
  };
  let html =
    '<div class="development"><div class="stage-title">' +
    emblem("build") +
    "<div><small>" +
    settlementName(s.seed) +
    "</small><h3>" +
    stage.name +
    "</h3></div>" +
    (stage.storage && fresh.has("stage:" + stage.id)
      ? '<span class="new">New</span>'
      : "") +
    "</div>" +
    '<div class="journal-stats"><span>' +
    emblem("build") +
    "<b>" +
    s.sites.length +
    "</b><small>Buildings</small></span><span>" +
    emblem("crew") +
    "<b>" +
    s.hands.length +
    "</b><small>Workers</small></span><span>" +
    emblem("book") +
    "<b>" +
    s.plans.length +
    "</b><small>Projects</small></span></div>";
  if (s.hands.length || s.scout)
    html +=
      '<div class="journal-records">' +
      (s.hands.length ? "Goods delivered " + s.deliveries : "") +
      (s.scout
        ? " · Expeditions " + s.expeditions + " · Sites resolved " + s.resolved
        : "") +
      "</div>";
  const here =
    countries[
      district(s.seed, { x: Math.round(s.hero.x), z: Math.round(s.hero.z) })
    ];
  if (here)
    html +=
      "<p>" +
      here.land +
      " · Rich in " +
      here.staple +
      ". " +
      here.travel +
      (tier(s, here.staple) >= frontierRules.expert
        ? " Depart here to chart one extra tile."
        : " Upgrade your tool twice.") +
      "</p>";
  if (unlocked(s, frontierRules.entry))
    html +=
      "<p>Survey clear land farther from home to meet neighbours. Guild seals " +
      s.seals +
      "/" +
      frontierRules.reserve +
      ".</p>";
  if (s.dispatch)
    html +=
      "<p>Carrying papers from " +
      countries[s.dispatch].people +
      ". Visit another friend to establish the route.</p>";
  if (metrics.contacts(s))
    html += button(
      "go:company",
      "Company · " +
        metrics.recruits(s) +
        " recruited · " +
        metrics.contacts(s) +
        " met",
      "paper",
    );
  if (s.adviser) html += "<p>Adviser · " + companions[s.adviser].name + "</p>";
  if (stage.storage)
    html += "<p>+" + stage.storage + " automatic storage per resource</p>";
  if (fresh.size) html += button("review", "Mark updates as seen", "text");
  html += "</div>";
  html +=
    '<nav class="journal-index" aria-label="Journal sections">' +
    (actions.length
      ? button("journal:options", "Opportunities " + actions.length, "paper")
      : "") +
    (plans.length
      ? button("journal:projects", "Projects " + plans.length, "paper")
      : "") +
    button(
      "journal:earned",
      "Accomplishments " + (earned.length + s.plans.length),
      "paper",
    ) +
    "</nav>";
  if (upcoming.length)
    html += section(
      "goals",
      "Active objectives · " +
        (next!.required - remaining) +
        "/" +
        next!.required,
      meter(
        next!.required - remaining,
        next!.required,
        "Settlement stage progress",
      ) +
        "<p>Complete " +
        remaining +
        " more to advance. Choose your own path.</p>" +
        upcoming.map(goal).join(""),
      true,
    );
  else if (!next) html += "<p>Continue building and exploring freely.</p>";
  else if (active.length)
    html += section(
      "paths",
      "Open objectives",
      active.map(goal).join(""),
      true,
    );
  else html += "<p>Continue with the opportunities and projects below.</p>";
  html += civicJournal(s, entry, button);
  let remote = "",
    nearby = "";
  for (const [key, id] of Object.entries(s.finds).sort(
    ([a], [b]) => distance(s.hero, point(a)) - distance(s.hero, point(b)),
  )) {
    const find = landmarks[id],
      near = inReach(s, point(key));
    const versioned = find.expansion ? "site:" + key + ":" + id : "site:" + key;
    const changed =
      !fresh.has("site:" + key) &&
      Object.keys(find.choices).some((action) =>
        fresh.has(versioned + ":" + action),
      );
    const heading =
      (changed ? "Ready to revisit · " : mark(versioned)) +
      find.name +
      (s.guided.includes(key) ? " · Guided" : "") +
      " · " +
      locationName(s, key, "landmark");
    if (s.bonds[id]) {
      const b = s.bonds[id],
        c = countries[id],
        land = countries[district(s.seed, point(key))];
      let panel = entry(
        heading + " · " + land.land,
        find.story + " Rich in " + land.staple + ".",
      );
      if (b.linked)
        panel += "<p>Connected to the post roads. Unload goods here.</p>";
      if (s.plans.includes("exchange") && esteem(b) >= 2 && !b.linked)
        panel +=
          "<p>Carry papers between two friends to make both camps delivery posts.</p>";
      if (!near) panel += button("visit:" + key, "Walk there");
      if (b.welcomed) {
        panel +=
          "<p>Trust " +
          esteem(b) +
          "/3 · " +
          [
            b.trades ? "Traded" : "",
            b.hosted ? "Hosted" : "",
            b.rescued ? "Trail cleared" : b.helped ? "Helped" : "",
          ]
            .filter(Boolean)
            .join(" · ") +
          "</p><p>Trade, host or help for one mark each. Two different marks open a pact. Only one pact can be active.</p>";
        if (esteem(b) >= 2)
          panel +=
            "<p>" +
            (s.partner === id ? "Active pact · " : "") +
            c.promise +
            "</p>";
      }
      for (const [action, o] of Object.entries(offers(s, id)))
        panel += entry(
          o.title,
          o.ready ? "" : o.hint,
          o.cost,
          o.ready ? "deal:" + id + ":" + action : "",
          "Accept",
        );
      if (near) nearby += panel;
      else remote += panel;
      continue;
    }
    if (!near) {
      remote +=
        entry(heading, find.story) + button("visit:" + key, "Walk there");
      continue;
    }
    nearby += entry(heading, find.story);
    if (!Object.keys(find.choices).some((action) => siteChoice(s, key, action)))
      nearby += "<p>Return when prepared. This site will remain here.</p>";
    for (const [action, option] of Object.entries(find.choices)) {
      const choice = siteChoice(s, key, action);
      if (!choice) {
        const member = option.master ?? option.companion;
        if (
          member &&
          s.company[member] &&
          !unlocked(s, { master: option.master, companion: option.companion })
        )
          nearby +=
            "<p>" +
            (option.master ? "Develop " : "Recruit ") +
            companions[member].name +
            " to prepare another approach.</p>";
        if (option.surround && unlocked(s, option))
          nearby += "<p>Surveyed sides · " + surveyedSides(s, key) + "/4</p>";
        continue;
      }
      nearby += entry(
        option.name,
        choice.description ?? "",
        option.cost,
        "resolve:" + key + ":" + action,
        "Choose",
      );
    }
  }
  html =
    (nearby
      ? '<div class="nearby-site"><h3>' +
        emblem("focus") +
        "Nearby discoveries</h3>" +
        nearby +
        "</div>"
      : "") +
    html +
    section("sites", "Surveyed sites · Walk to investigate", remote);
  const updates = actions.filter((a) => fresh.has(a.action)).length;
  const choices = actions
    .sort((a, b) => Number(fresh.has(b.action)) - Number(fresh.has(a.action)))
    .map((a) => {
      const amounts = Object.entries(price(s, a.cost))
        .map(([r, n]) => {
          const stored = s.stock[r] ?? 0;
          return (
            '<span class="' +
            (stored >= n ? "funded" : "") +
            '">' +
            resourceIcon(r) +
            Math.min(n, stored) +
            "/" +
            n +
            " " +
            resources[r].label +
            "</span>"
          );
        })
        .join(" · ");
      return (
        '<div class="entry opportunity">' +
        mark(a.action) +
        "<strong>" +
        emblem(
          a.page === "gear" ? "upgrade" : pages[a.page] ? a.page : "book",
        ) +
        a.name +
        "</strong><small>" +
        amounts +
        "</small>" +
        (a.note ? "<p>" + a.note + "</p>" : "") +
        button(
          "go:" + a.page + ":" + a.action,
          "Open " + pages[a.page],
          "text",
        ) +
        "</div>"
      );
    })
    .join("");
  html += section(
    "options",
    "Opportunities · " +
      actions.length +
      (updates ? " · " + updates + " new" : ""),
    choices,
  );
  const other =
    !upcoming.length && next
      ? []
      : active.filter((id) => !upcoming.includes(id));
  html += section(
    "other",
    "More objectives · " + other.length,
    other.map(goal).join(""),
  );
  let availableProjects = "";
  for (const id of plans) {
    const p = projects[id],
      n = Math.min(progress(s, id), p.target);
    availableProjects +=
      '<div class="project-row">' +
      entry(
        (mark("ready:" + id) || mark("project:" + id)) + p.name,
        '<span class="project-state">' +
          (n === p.target ? "Ready to fund" : "In progress") +
          "</span><br>" +
          p.task +
          " · " +
          n +
          "/" +
          p.target +
          meter(n, p.target, p.task) +
          p.effect,
        p.price,
        n === p.target ? "complete:" + id : "",
        "Complete",
      ) +
      "</div>";
  }
  html += section(
    "projects",
    "Settlement projects · " + plans.length,
    availableProjects,
    true,
  );
  let services = "";
  const lanterns = activeMandate(s, "roadsmen");
  if (
    (benefit(s, "travel") || lanterns) &&
    (s.posts.length || s.owned.includes("homeward"))
  ) {
    services += entry(
      "Post roads",
      lanterns
        ? "Travel with your pack between expeditions."
        : bonus(s, "portage")
          ? "Carry up to " + bonus(s, "portage") + " goods between expeditions."
          : "Travel empty-handed while no expedition is underway.",
      field.travel,
      "passage:home",
      s.owned.includes("homeward")
        ? "Return from post or inn"
        : "Return from post",
    );
    for (const id of s.posts)
      services += button(
        "passage:" + id,
        (benefit(s, "roads") || lanterns ? "Travel to " : "From home to ") +
          locationName(s, id, "post"),
        "paper",
      );
  }
  if (benefit(s, "market")) {
    const trades = Math.floor(s.deliveries / field.service) - s.trades;
    services += entry(
      "Market",
      trades +
        " trades available. Each " +
        field.service +
        " goods delivered by workers supports one trade. " +
        (marketAccess(s)
          ? ""
          : "Trade at home" +
            (policy(s, "caravans") ? ", at a post" : "") +
            (s.owned.includes("innTrade") ? " or at an inn" : "") +
            "."),
    );
    if (trades > 0 && marketAccess(s))
      for (const [from, r] of Object.entries(resources).filter(
        ([, r]) => r.start !== undefined,
      ))
        for (const [to, t] of Object.entries(resources).filter(
          ([, r]) => r.start !== undefined,
        ))
          if (from !== to) {
            services += entry(
              r.label + " → " + t.label,
              "",
              { [from]: field.tradeSize },
              "trade:" + from + ":" + to,
              "Receive " + tradeYield(s) + " " + t.label,
            );
            const cost = tradeCost(s, from, field.tradeBatch);
            if (trades >= field.tradeBatch && s.stock[from] >= cost)
              services += button(
                "bulkTrade:" + from + ":" + to,
                field.tradeBatch +
                  " trades · " +
                  cost +
                  " " +
                  r.label +
                  " → " +
                  field.tradeBatch * tradeYield(s) +
                  " " +
                  t.label,
                "paper",
              );
          }
  }
  html += section("services", "Settlement services", services, true);
  const deposits = Object.entries(s.plants).filter(
    ([k, id]) => s.seen.has(k) && resources[id]?.tool,
  );
  if (deposits.length)
    html += section(
      "deposits",
      "Surveyed deposits",
      deposits
        .map(([k, id]) =>
          button(
            "deposit:" + k,
            resources[id].label + " · " + locationName(s, k, "deposit"),
            "paper",
          ),
        )
        .join(""),
    );
  if (unlocked(s, industryRules.entry))
    html += entry(
      "Production",
      "Workshops can sort local supplies or refine deposits found on surveys. Walk up to a workplace to make a batch.",
    );

  const history =
    earned
      .map((id) =>
        entry(
          mark("earned:" + id) + "✓ " + milestones[id].name,
          milestones[id].task + " · " + milestones[id].target,
        ),
      )
      .join("") +
    s.plans
      .map((id) =>
        entry(
          mark("done:" + id) + "✓ " + projects[id].name,
          projects[id].effect,
        ),
      )
      .join("");
  html += section(
    "earned",
    "Accomplishments · " + (earned.length + s.plans.length),
    history || "<p>Completed milestones and projects will appear here.</p>",
  );
  return html;
}
