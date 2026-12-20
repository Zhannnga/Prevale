import { buildingRules, parts } from "./architecture";
import { type Brush, partPrice, plan } from "./assembly";
import { type Goods, type Point, resources } from "./content";
import { unlocked } from "./progression";
import { type Game } from "./state";
import { requirements } from "./illustrations";
import { button } from "./ui";
import { key } from "./world";

function materials(g: Goods) {
  return Object.entries(g)
    .filter(([, n]) => n)
    .map(([k, n]) => n + " " + resources[k].label)
    .join(" · ");
}
export function palette(s: Game, b: Brush) {
  const d = parts[b.id];
  const advice: Record<string, string> = {
    foundation:
      "Start on clear land. Add walls along the edges and a roof over each tile.",
    stairs:
      "Place on a foundation. Stairs include the landing. Stand here and press Space to climb or descend.",
    floor:
      "Extend from a landing over foundations. Walls below aren’t required.",
    paving:
      "Travellers move " +
      Math.round(buildingRules.pavingPace * 100) +
      "% faster on this tile.",
    path:
      "Everyone travels " +
      Math.round(buildingRules.pathPace * 100) +
      "% faster on the path.",
    chest:
      "Each of the first " +
      buildingRules.chests +
      " chests adds " +
      buildingRules.storage +
      " storage per resource for deliveries.",
    fence: "Fence the edge of a tile. Leave a gap for travellers.",
    door: "Leave an entrance for workers and travellers.",
  };
  const hint =
    advice[b.id] ??
    (d.slot === "edge"
      ? "Rotate to pick an edge. Leave a doorway or another way around."
      : d.slot === "roof"
        ? "Cover one tile. Roofs lift away when you step inside."
        : "Place on a floor. Rotate to change its facing.");
  const choices = Object.entries(parts)
    .filter(([, p]) => unlocked(s, p) && !(b.level ? p.ground : p.upper))
    .map(([id, p]) =>
      button("part:" + id, p.name, id === b.id ? "primary" : "paper"),
    )
    .join("");
  return (
    '<section class="drawer panel kit">' +
    button("close", "×", "close") +
    '<h3>Build by hand</h3><div class="tools">' +
    button("layer", b.level ? "Upper floor ⇅" : "Ground ⇅", "paper") +
    button("turn", "Rotate · R", "paper") +
    '</div><div class="tools">' +
    choices +
    "</div><p><b>" +
    d.name +
    "</b> · " +
    requirements(s, partPrice(s, b.id)) +
    "</p><p>" +
    hint +
    "</p>" +
    button(
      "strip",
      b.remove ? "Resume building" : "Dismantle · X",
      b.remove ? "primary" : "paper",
    ) +
    "<p>" +
    (b.remove
      ? "Click the matching edge, floor, roof or furnishing. Recover " +
        Math.round(buildingRules.refund * 100) +
        "% rounded down."
      : "Click to place or replace. Turn a piece in place for free. Press Q to switch floors.") +
    "</p></section>"
  );
}
export function inspect(s: Game, b: Brush, p: Point) {
  const result = plan(s, b, p);
  const title =
    parts[b.id].name +
    " · " +
    (b.level ? "Upper floor" : "Ground floor") +
    " · ";
  if (typeof result === "string") return { ok: false, html: title + result };
  const old = result.old;
  const action = b.remove
    ? "Remove " + parts[old!.id].name
    : old
      ? old.id === b.id
        ? "Rotate for free"
        : "Replace " + parts[old.id].name
      : "Place";
  return {
    ok: true,
    html:
      title +
      action +
      (materials(result.cost)
        ? " · Pay " + requirements(s, result.cost, { credit: result.refund })
        : "") +
      (old && (b.remove || old.id !== b.id)
        ? " · Recover " + (materials(result.refund) || "nothing")
        : ""),
  };
}
