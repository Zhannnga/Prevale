import { key, point, distance } from "./world";

import { atHome } from "./settlement";
import { atStage, metrics } from "./development";
import { projects, milestones } from "./chapter";
import { buildings, upgrades, parts } from "./content";
import { unlocked } from "./progression";
import { countries, frontierRules } from "./regions";
import {
  watchSite,
  atCamp,
  canRelay,
  friends,
  trialStatus,
  visibleWork,
} from "./civilization";
import {
  works,
  finished,
  vows,
  civicRules,
  bearers,
  type Trial,
} from "./undertakings";
import type { Game } from "./state";
import type { Entry } from "./journal";

function villageAdvice(s: Game) {
  const has = (id: string) => unlocked(s, { needs: [id] });
  const hall = buildings.hall;
  if (!has("home+")) return "Improve your farmhouse to make room for a worker.";
  if (!has("shed")) return "Build a storehouse to expand your settlement.";
  if (!has("hall"))
    return (
      "Build the " + hall.name + " near the resources your workers will gather."
    );
  if (!has("hall+")) {
    if (!s.hands.length) return "Hire a worker to supply the village.";
    const n = hall.upgrade.deliveries!;
    if (s.deliveries < n)
      return (
        "Let workers deliver goods (" +
        s.deliveries +
        "/" +
        n +
        "). Spend surplus stock if the stores fill."
      );
    if (!s.scout)
      return "Improve your pack and tools, then keep gathering and check Workers for new recruits.";
    if (!unlocked(s, hall.upgrade))
      return (
        "Send your explorer on expeditions (" +
        s.expeditions +
        "/" +
        hall.upgrade.expeditions +
        ")."
      );
    return "Improve the " + hall.name + " for more beds and workstations.";
  }
  if (!has("guild"))
    return (
      "Investigate surveyed sites and finish " + projects.guild.name + " below."
    );
  if (unlocked(s, projects.charter)) return "";
  const trade = ["fair", "trail", "festival"].find((id) => !has(id));
  const craft = !has("shed+")
    ? "improve your storehouse"
    : !has("quarters")
      ? metrics.crew(s) === 0
        ? "train a worker"
        : "finish " + projects.quarters.name
      : !has("paths")
        ? unlocked(s, upgrades.paths)
          ? "learn " + upgrades.paths.name
          : "improve your pack"
        : "learn personal skills (" +
          metrics.skills(s) +
          "/" +
          milestones.craftsmanship.target +
          ")";
  const market =
    trade && unlocked(s, projects[trade])
      ? "finish " + projects[trade].name
      : "develop trade through worker deliveries";
  return (
    "Choose a way forward. For trade, " +
    market +
    ". For craftsmanship, " +
    craft +
    "."
  );
}
export function civicJournal(
  s: Game,
  entry: Entry,
  button: (id: string, label: string, style?: string) => string,
) {
  if (!atStage(s, "town")) {
    if (!atStage(s, "village")) return "";
    const hint = villageAdvice(s);
    return hint ? entry("Growing your village", hint) : "";
  }
  if (!atStage(s, "city")) {
    let text = "Continue building and exploring. ";
    if (!metrics.masters(s))
      text += metrics.contacts(s)
        ? "Help someone in your company master their craft. "
        : "Look for travellers on new expeditions. ";
    if (!metrics.pacts(s)) {
      if (!unlocked(s, frontierRules.entry))
        text +=
          (unlocked(s, projects.roads)
            ? "Finish " + projects.roads.name + " or keep sending expeditions ("
            : "Keep sending expeditions (") +
          s.expeditions +
          "/" +
          frontierRules.independentSurveys +
          ")" +
          (metrics.masters(s) ? " or appoint a trusted adviser" : "") +
          " to open new roads. ";
      else
        text += metrics.neighbours(s)
          ? "Visit a community, earn two marks and sign a pact. "
          : "Survey distant land for signs of neighbours. ";
    }
    if (!metrics.guildOrders(s)) {
      if (unlocked(s, projects.supplyGuild))
        text +=
          "Finish " + projects.supplyGuild.name + " in the projects below.";
      else if (!metrics.industry(s))
        text +=
          "Build a workshop, walk up to it and make your first finished goods.";
      else
        text += "Bring a second craft into production or befriend a community.";
    }
    return entry("A town with a future", text);
  }
  const visit = (id: string) =>
    button(
      "visit:" + s.bonds[id].site,
      "Walk to " + countries[id].people,
      "paper",
    );
  function choice(id: string, t: Trial, action: string) {
    const { task, target, value, local, ready, cost, shelter } = trialStatus(
      s,
      id,
      t,
    );
    const places = {
      relay: "Stand at your relay · " + s.watches[id]?.site,
      watch: "Stand on a suitable site",
      home: "Return home",
      field: "Walk into a district beyond home",
      camp: "Visit " + (countries[id]?.people ?? ""),
      friend: "Visit any friendly camp",
      post: "Stand beside a post",
      workshop: "Go to a workshop",
    };
    const wait =
      (action.startsWith("found:") || action.startsWith("signal:")) && s.trip;
    const hint = [
      task
        ? task +
          (t.fresh ? " since this step began" : "") +
          " · " +
          Math.min(value, target) +
          "/" +
          target
        : "",
      t.test?.[0] === "service" && value < target
        ? "Spend or trade goods if workers stop at full stores"
        : "",
      t.shelter
        ? shelter
          ? "Shelter ready"
          : "On one foundation within " +
            civicRules.campRange +
            " tiles of this camp, build " +
            t.shelter.map((id) => parts[id].name.toLowerCase()).join(" and ")
        : "",
      !local ? places[t.where] : "",
      wait ? "Wait for your explorer" : "",
    ]
      .filter(Boolean)
      .join(". ");
    return entry(
      t.label,
      hint,
      cost,
      ready && !wait ? action : "",
      action.startsWith("found:") ? "Make this vow" : "Choose",
    );
  }
  let html = "";
  if (s.legacy) {
    html += entry(
      "Journey complete · " + vows[s.legacy].name,
      "From your farmhouse you see the fires answering across the valleys. The banners of " +
        s.relay.map((id) => countries[id].people).join(" and ") +
        " fly over the hall. " +
        vows[s.legacy].tale +
        " The people call this land Prevale. Your world stays open. Keep building, exploring and finishing the work you began.",
    );
  } else if (atStage(s, "concord")) {
    html += entry(
      "The answering fires",
      "One last journey. Kindle two watchfires, then return home to found Prevale. Choose a different party for each. Take the flame to a camp or signal from its relay between expeditions. " +
        s.relay.length +
        "/" +
        civicRules.fires +
        " lit.",
    );
    if (s.relay.length < civicRules.fires) {
      for (const id of friends(s).filter((id) => canRelay(s, id))) {
        const here = atCamp(s, id);
        html +=
          '<details data-key="signal-' +
          id +
          '"><summary>' +
          countries[id].people +
          "</summary>";
        for (const [party, t] of Object.entries(bearers))
          if (!s.bearers.includes(party))
            html += choice(id, t, "signal:" + id + ":" + party);
        html +=
          (here ? "" : visit(id)) +
          button("visit:" + s.watches[id].site, "Walk to relay", "paper") +
          "</details>";
      }
    } else {
      html +=
        "<p>Choose the promise your people will remember. It stays in your history. Every path remains open afterward.</p>";
      for (const [id, v] of Object.entries(vows))
        html += choice("", { ...v.trial, label: v.name }, "found:" + id);
    }
  }
  if (atStage(s, "league") && metrics.fires(s) < civicRules.fires)
    html += entry(
      "A league of friends",
      "The old watchfires once guided travellers through the dark. Help any two friends rebuild theirs. Each needs two marks of trust. Survey more distant land to meet others.",
    );
  html += entry(
    "Civic undertakings",
    s.legacy
      ? "Two civic works can now run together. Choose a new one at home between expeditions. Your current choice stays on as the second."
      : "Work on several at once. Choose one approach at each step. The first finished civic work takes effect at once. Switch between them at home between expeditions. Only one is active.",
  );
  let history = "";
  for (const [id, w] of Object.entries(works)) {
    if (!visibleWork(s, id)) continue;
    const index = s.works[id]?.steps.length ?? 0;
    const name = (w.region ? countries[id].people + " · " : "") + w.name;
    if (finished(s, id)) {
      const active = s.mandate === id;
      const second = s.deputy === id;
      const switchable = !active && !w.region;
      history += entry(
        "✓ " + name + (active ? " · Active" : second ? " · Second" : ""),
        w.effect + (switchable ? " Switch at home between expeditions." : ""),
        switchable ? civicRules.change : undefined,
        switchable && atHome(s) && !s.trip ? "decree:" + id : "",
        second ? "Make primary" : "Put into effect",
      );
      continue;
    }
    const step = w.steps[index];
    html +=
      '<details data-key="work-' +
      id +
      '"><summary>' +
      name +
      " · " +
      index +
      "/" +
      w.steps.length +
      "</summary><p>" +
      step.story +
      "</p><p>When complete · " +
      w.effect +
      "</p>";
    if (step.options.lookout) {
      const p = point(key(s.hero));
      const here = distance(p, s.sites[0]);
      const spacing = Math.min(
        ...Object.values(s.watches).map((w) => distance(point(w.site), p)),
      );
      html +=
        "<p>Stand at least " +
        civicRules.watchRange +
        " tiles from home (" +
        here.toFixed(1) +
        ") and " +
        civicRules.separation +
        " from another relay" +
        (isFinite(spacing) ? " (" + spacing.toFixed(1) + ")" : "") +
        ". A vacant post costs less. " +
        (watchSite(s, key(p)) ? "Suitable site · " : "Current tile · ") +
        key(p) +
        "</p>";
    }
    for (const [k, t] of Object.entries(step.options)) {
      html += choice(id, t, "undertake:" + id + ":" + index + ":" + k);
    }
    if (w.region && !atCamp(s, id)) html += visit(id);
    else if (Object.values(step.options).some((t) => t.where === "friend"))
      html += friends(s)
        .filter((k) => !atCamp(s, k))
        .map(visit)
        .join("");
    html += "</details>";
  }
  for (const [id, w] of Object.entries(s.watches))
    history += entry(
      countries[id].people + " · " + w.site,
      w.kind === "lookout"
        ? "Launch expeditions here to chart three extra tiles."
        : "Fill friendly orders from this post.",
    );
  return html + history;
}
