import {
  buildings,
  household,
  resources,
  survey,
  workers,
  industryRules,
} from "./content";
import { unlocked } from "./progression";
import { emblem } from "./illustrations";
import { milestones, projects } from "./chapter";
import { metrics } from "./development";
import { offer, accepts, hiringBlock } from "./workers";
import type { Game } from "./state";
import type { Entry } from "./journal";

const topic = (
  id: string,
  title: string,
  body: string,
  icon: string,
  open = false,
) =>
  `<details class="handbook-topic" data-key="guide-${id}" ${open ? "open" : ""}><summary>${emblem(icon)}${title}</summary>${body}</details>`;

// An eligible profession or a profession employed in this world is known.
// The primary household hire becomes relevant as soon as a room is built.
export function knownWorker(s: Game, id: string) {
  return (
    s.hands.some((h) => h.id === id) ||
    s.sites.some((_, i) => offer(s, id, i)) ||
    (id === household.profession && s.sites[0].level > 1)
  );
}
export function workerRequirements(s: Game, id: string, base: number) {
  const def = workers[id],
    site = s.sites[base];
  if (!def || !site || !accepts(id, site.id) || !knownWorker(s, id)) return "";
  const local = site.id === household.station;
  const r = local ? household : def;
  const checks: string[] = [];
  if (local && s.hands.length)
    checks.push("The farmhouse is only available for the first hire.");
  if (
    local &&
    id === household.alternative &&
    !unlocked(s, { needs: [household.alternativeTool] })
  )
    checks.push("Improve your food-gathering tool.");
  for (const need of r.needs ?? []) {
    if (unlocked(s, { needs: [need] })) continue;
    const building = buildings[need.replace(/\+$/, "")];
    const project = projects[need];
    if (building && unlocked(s, building))
      checks.push(
        (need.endsWith("+") ? "Improve the " : "Build a ") +
          building.name.toLowerCase() +
          ".",
      );
    else if (project && unlocked(s, project))
      checks.push("Complete " + project.name + ".");
    else checks.push("Develop the settlement further.");
  }
  if (r.achievement && !unlocked(s, { achievement: r.achievement }))
    checks.push(milestones[r.achievement].task + ".");
  if (!local) {
    if (def.deliveries && s.deliveries < def.deliveries)
      checks.push(`Worker deliveries ${s.deliveries}/${def.deliveries}.`);
    if (def.expeditions && s.expeditions < def.expeditions)
      checks.push(`Expeditions ${s.expeditions}/${def.expeditions}.`);
    if (def.minimum?.industry && metrics.industry(s) < def.minimum.industry)
      checks.push("Make finished goods at a workplace.");
  }
  const block = hiringBlock(s, base);
  if (block) checks.push(block);
  if (!def.production)
    checks.push(
      "Requires reachable " +
        resources[def.resource].label.toLowerCase() +
        " near the workplace.",
    );
  if (!checks.length) return "Requires stored recruitment goods.";
  return checks.join(" ");
}
export function handbook(
  s: Game,
  entry: Entry,
  button: (id: string, label: string, style?: string) => string,
) {
  const workplaces = Object.entries(buildings).filter(
    ([id, d]) => unlocked(s, d) || s.sites.some((t) => t.id === id),
  );
  const jobs = Object.entries(workers).filter(([id]) => knownWorker(s, id));
  return (
    `<p class="book-intro">A practical guide to the work and customs of your settlement.</p>` +
    topic(
      "gather",
      "Gathering & equipment",
      "<p>Click a tree, rock or bush to gather continuously. E chooses a nearby source. When focus is full, E or another click makes an extra strike. Walk to stop. Leave depleted supplies to recover.</p><p>Tools change the speed and yield of gathering. Skills give permanent improvements. Packs have their own upgrades.</p>" +
        button("gear", "Open workshop", "paper"),
      "gather",
      true,
    ) +
    topic(
      "storage",
      "Backpack & stores",
      "<p>Your backpack has a hard total capacity. Walk past a building to unload. Settlement stock is shared by construction, hiring and crafting. Automated gathering pauses at the stock target. You can still unload by hand.</p><p>Spend stored goods or expand automatic storage to free room for workers.</p>" +
        (unlocked(s, industryRules.entry)
          ? "<p>Automated workshops also pause when materials run short, reserves would be used, or the output would exceed its stock target. Manual batches can exceed the general automation target.</p>"
          : "") +
        button("inventory", "Open inventory", "paper"),
      "carry",
    ) +
    topic(
      "workers",
      "Workers & workplaces",
      "<p>Recruitment needs a free bed, an eligible workplace and the required goods. The first household hire requires a room and an improved gathering tool. Gatherers also need a reachable supply. Training improves output and equipment changes carrying capacity.</p>" +
        jobs
          .map(([id, def]) =>
            entry(
              def.name,
              def.description +
                " " +
                s.sites
                  .map((site, i) =>
                    accepts(id, site.id) ? workerRequirements(s, id, i) : "",
                  )
                  .filter(Boolean)
                  .join(" "),
            ),
          )
          .join("") +
        button("crew", "Open workers", "paper"),
      "crew",
    ) +
    topic(
      "build",
      "Building & construction",
      "<p>Choose Build to place functional buildings or individual pieces. R rotates, Q switches floors, X removes a piece and Esc finishes. Stand at stairs and press Space to change floors. Functional buildings provide services; decorative homes do not house workers.</p>" +
        workplaces
          .map(([, d]) =>
            entry(
              d.name,
              d.description +
                (unlocked(s, d.upgrade)
                  ? "<br><b>Improvement</b> · " + d.upgrade.text
                  : ""),
            ),
          )
          .join(""),
      "build",
    ) +
    topic(
      "travel",
      "Exploration & movement",
      "<p>WASD walks. Arrow keys, two-finger pan or right-drag move the camera. Pinch, wheel or +/− zooms. F follows your character. Uncharted ground remains inaccessible.</p>" +
        (s.scout || unlocked(s, survey)
          ? "<p>Order an expedition from Workers and choose fog beside reachable ground. The explorer maps new land, then returns before another expedition can begin. Visit surveyed locations from your journal.</p>"
          : ""),
      "focus",
    ) +
    topic(
      "progress",
      "Settlement development",
      "<p>Milestones count actions you have already accomplished. A stage may accept several combinations of goals. Projects are separate undertakings with their own requirements and costs. Browse current opportunities in the journal and choose what suits your settlement.</p>" +
        button("book", "Open journal", "paper"),
      "book",
    )
  );
}
