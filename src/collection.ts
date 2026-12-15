import { atHome } from "./settlement";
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
            " placements left."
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
        "Host at the farmhouse",
        hosted.task +
          " · " +
          hosted.progress +
          "/" +
          hosted.target +
          ". Offer a welcome feast instead of the usual fee." +
          (atHome(s) ? "" : " Return home to host."),
        hosted.price,
        hosted.ready ? "host:" + id : "",
        "Host and recruit",
      );
    }
    if (m.recruited) {
      const seat = c.counsel;
      const active = s.adviser === id;
      const ready = canAppoint(s, id);
      const supported = supportsOffice(s, id);
      const details = !m.developed
        ? "Develop this companion to advise the settlement."
        : !supported
          ? seat.hint
          : seat.effect +
            (active
              ? ""
              : " Appoint one adviser at home while the explorer is idle." +
                (s.adviser
                  ? " Replaces " + companions[s.adviser].name + "."
                  : ""));
      html += entry(
        active ? "Serving as adviser" : "Trust",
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
        ? " · Field uses " + m.uses + "/" + offer.practice
        : "";
      html += entry(
        m.recruited ? "Development" : "Terms of service",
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
