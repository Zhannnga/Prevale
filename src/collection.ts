import { locationName } from "./locationNames";
import { hash, point } from "./world";
import { atHome, atInn } from "./settlement";
import { companions, frontier, techniques } from "./frontier";
import {
  available,
  allowance,
  contract,
  canAppoint,
  supportsOffice,
} from "./company";
import type { Game } from "./state";
import type { Entry } from "./journal";

function status(s: Game, id: string) {
  const m = s.company[id];
  return s.adviser === id
    ? "Adviser"
    : m.developed
      ? "Master"
      : m.recruited
        ? "Recruited"
        : "Acquaintance";
}
const portrait = (id: string) => `<img alt="" data-portrait="${id}">`;
export function collection(s: Game, entry: Entry, id: string) {
  if (!Object.hasOwn(s.company, id)) {
    return (
      '<div class="roster">' +
      Object.keys(s.company)
        .map((key) => {
          const name = companions[key].name;
          return `<button class="paper" data-id="profile:${key}">${portrait(key)}<strong>${name}</strong><small>${status(s, key)}</small></button>`;
        })
        .join("") +
      "</div>"
    );
  }
  const c = companions[id],
    m = s.company[id],
    offer = contract(s, id);
  let html = `<button class="text" data-id="roster">‹ All companions</button>
 <div class="biography">${portrait(id)}<div><h3>${c.name}</h3><b>${status(s, id)}</b></div></div>
 <p><i>${c.story}</i></p>`;
  if (m.developed) html += entry("Mastery", c.develop.effect);
  if (c.specialty) html += entry("Specialty", c.specialty);
  for (const [key, t] of Object.entries(techniques)) {
    if (t.owner !== id || (!m.recruited && t.advanced)) continue;
    if (!m.recruited) {
      html += entry(t.name, t.description);
      continue;
    }
    if (!available(s, key)) continue;
    const active =
      t.kind === "place"
        ? allowance(s, key) > 0
        : t.kind === "survey"
          ? !!s.scout && !s.trip
          : true;
    const note =
      t.kind === "place"
        ? " Choose clear ground beside you. " +
          allowance(s, key) +
          " left to place."
        : !active && !s.scout
          ? " Recruit an explorer in Workers first."
          : !active
            ? " Wait for the explorer to return."
            : "";
    html += entry(
      t.name,
      t.description + note,
      t.cost,
      active ? "technique:" + key : "",
      t.kind === "place"
        ? "Place"
        : t.kind === "survey"
          ? "Plan expedition"
          : "Return",
    );
  }
  const hosted = contract(s, id, true);
  if (hosted) {
    html += entry(
      "Recruit with a feast",
      hosted.task +
        " · " +
        hosted.progress +
        "/" +
        hosted.target +
        ". A feast at the farmhouse covers the recruitment fee." +
        (atHome(s) || atInn(s)
          ? ""
          : s.sites.some((t) => t.id === "inn")
            ? " Visit home or an inn to host."
            : " Return home to host."),
      hosted.price,
      hosted.ready ? "host:" + id : "",
      "Host and recruit",
    );
  }
  if (m.recruited && c.counsel) {
    const seat = c.counsel;
    const active = s.adviser === id;
    const ready = canAppoint(s, id);
    const supported = supportsOffice(s, id);
    const details = !m.developed
      ? (supported ? seat.effect + " " : "") +
        "Finish their training and earn their trust to appoint them as adviser."
      : !supported
        ? seat.hint
        : seat.effect +
          (active
            ? ""
            : " Choose one adviser at home between expeditions." +
              (s.adviser
                ? " Replaces " + companions[s.adviser].name + "."
                : ""));
    html += entry(
      active ? "Serving as adviser" : "Earn their trust",
      seat.task + " · " + (m.service ?? 0) + "/" + seat.target + ". " + details,
      !active && m.developed && supported ? frontier.councilPrice : undefined,
      ready ? "appoint:" + id : "",
      "Appoint adviser",
    );
  }
  if (offer) {
    const practice = offer.practice
      ? "<br>" + c.practiceTask + " · " + m.uses + "/" + offer.practice
      : "";
    html += entry(
      m.recruited ? "Development" : "Or pay the hiring fee",
      offer.task +
        " · " +
        offer.progress +
        "/" +
        offer.target +
        practice +
        (m.recruited ? "<br>" + c.develop.effect : ""),
      offer.price,
      offer.ready ? offer.action + ":" + id : "",
      m.recruited ? "Develop" : "Recruit",
    );
  }
  return html;
}

// Called only after a successful encounter has added this member to the world.
export function introduction(s: Game, id: string, place: string) {
  if (!Object.hasOwn(s.company, id)) return "";
  const member = companions[id];
  const p = place ? point(place) : s.hero;
  const style = hash(s.seed + 277, p.x, p.z) > 0.5 ? "letter" : "portrait";
  const [name, role] = member.name.split(" · ");
  return `<section class="drawer panel introduction ${style}" aria-label="New acquaintance">
    <button class="close" data-id="close" aria-label="Dismiss">×</button>
    <div class="introduction-place">${place ? locationName(s, place, "landmark") : "A chance meeting"}</div>
    <div class="introduction-art">${portrait(id)}</div>
    <div class="introduction-copy"><small>New acquaintance</small><h2>${name}</h2>${role ? `<h3>${role}</h3>` : ""}<p>${member.story}</p>
    <button class="primary" data-id="profile:${id}">Meet ${name}</button>
    <button class="text" data-id="company">Open company</button></div>
    </section>`;
}
