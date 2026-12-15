import { field, projects, landmarks } from "./chapter";
import { resources, Goods } from "./content";
import { distance, point } from "./world";
import { progress, atHome } from "./settlement";
import { unlocked } from "./progression";
import type { Game } from "./state";

type Entry = (
  name: string,
  text: string,
  cost?: Goods,
  id?: string,
  label?: string,
) => string;
type Button = (id: string, label: string, style?: string) => string;
export function journal(s: Game, entry: Entry, button: Button) {
  let html = "",
    remote = "";
  for (const [key, id] of Object.entries(s.finds).sort(
    ([a], [b]) => distance(s.hero, point(a)) - distance(s.hero, point(b)),
  )) {
    const find = landmarks[id],
      near = distance(s.hero, point(key)) <= field.reach;
    if (!near) {
      remote +=
        entry(find.name + " · " + key, find.story) +
        button("visit:" + key, "Walk there");
      continue;
    }
    html += entry(find.name + " · " + key, find.story + " Choose once.");
    for (const [action, option] of Object.entries(find.choices)) {
      if (unlocked(s, option))
        html += entry(
          option.name,
          "",
          option.cost,
          "resolve:" + key + ":" + action,
          "Choose",
        );
    }
  }
  if (remote)
    html +=
      "<details><summary>Surveyed sites · Walk to investigate</summary>" +
      remote +
      "</details>";
  if (s.plans.includes("trail") && s.posts.length) {
    html += entry(
      "Post roads",
      "Travel empty-handed from home or a restored post while no expedition is underway.",
      field.travel,
      "passage:home",
      "Return from post",
    );
    for (const id of s.posts)
      html += button("passage:" + id, "From home to " + id, "paper");
  }
  if (s.plans.includes("fair")) {
    const trades = Math.floor(s.deliveries / field.service) - s.trades;
    html += entry(
      "Market",
      trades +
        " trades available. Each " +
        field.service +
        " goods delivered by workers supports one trade. " +
        (atHome(s) ? "" : "Return home to trade."),
    );
    if (trades > 0 && atHome(s))
      for (const [from, r] of Object.entries(resources))
        for (const [to, t] of Object.entries(resources))
          if (from !== to)
            html += entry(
              r.label + " → " + t.label,
              "",
              { [from]: field.tradeSize },
              "trade:" + from + ":" + to,
              "Receive " + field.tradeReturn + " " + t.label,
            );
  }
  const available = Object.entries(projects).filter(([, p]) => unlocked(s, p));
  html += "<h3>Settlement projects</h3>";
  for (const [id, p] of available) {
    if (s.plans.includes(id)) continue;
    const n = Math.min(progress(s, id), p.target);
    html += entry(
      p.name,
      p.task + " · " + n + "/" + p.target + ". " + p.effect,
      n === p.target ? p.price : undefined,
      "complete:" + id,
      "Complete",
    );
  }
  for (const [id, p] of available)
    if (s.plans.includes(id)) html += entry("✓ " + p.name, p.effect);
  return html;
}
