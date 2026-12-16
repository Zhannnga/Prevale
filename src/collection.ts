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

function portrait(id: string) {
  const { coat, trim, hair, dress } = companions[id];
  const ink = (n: number) => "#" + n.toString(16).padStart(6, "0");
  const costume = {
    brim: '<path d="M5 19L14 16L18 6L36 10L38 17L46 21H5Z"/><path fill="#faf0b6" d="M32 15L38 3L41 7Z"/>',
    wreath:
      '<path d="M11 17L9 8L20 14L24 6L29 14L39 9L36 17Z"/><path fill="' +
      ink(hair) +
      '" d="M13 25L24 31L35 25L33 36L24 41L15 35Z"/>',
    apron: '<path d="M11 18L12 11L36 11L39 18Z"/><path d="M15 37H33V48H15Z"/>',
    scarf:
      '<path d="M8 20L10 14L34 10L41 19Z"/><path d="M14 30H34L38 42L29 43L27 36H15Z"/>',
    cap: '<path d="M8 20L13 7H34L39 14L44 21H8Z"/>',
    hood:
      '<path fill="' +
      ink(coat) +
      '" d="M6 37L10 13L25 3L39 14L43 39L35 34L34 21L24 14L14 21L13 33Z"/><path d="M12 29L36 32L33 38L12 35Z"/>',
  };
  return (
    '<svg aria-hidden="true" width="54" height="54" viewBox="0 0 48 48" style="float:left;margin-right:10px"><rect width="48" height="48" rx="9" fill="#163e39"/><path fill="' +
    ink(coat) +
    '" d="M3 48L6 37L24 30L42 37L45 48Z"/><path fill="' +
    ink(hair) +
    '" d="M10 33V17L23 8L38 14V34Z"/><path fill="#eab278" d="M14 17H34V29L24 35L14 29Z"/><path fill="#33221c" d="M17 21H20V25H17ZM28 21H31V25H28Z"/><g fill="' +
    ink(trim) +
    '"><path d="M9 37L32 48H22L6 40Z"/>' +
    costume[dress] +
    "</g></svg>"
  );
}
export function collection(s: Game, entry: Entry) {
  let html = "";
  for (const [id, m] of Object.entries(s.company)) {
    const c = companions[id],
      offer = contract(s, id);
    const status = m.developed
      ? "Master"
      : m.recruited
        ? "Recruited"
        : "Acquaintance";
    html += entry(portrait(id) + c.name, "<b>" + status + "</b> · " + c.story);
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
            ? !s.trip
            : true;
      const note =
        t.kind === "place"
          ? " Choose clear ground beside you. " +
            allowance(s, key) +
            " left to place."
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
        seat.task +
          " · " +
          (m.service ?? 0) +
          "/" +
          seat.target +
          ". " +
          details,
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
  }
  return html;
}
