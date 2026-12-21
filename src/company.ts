import { companions, frontier, techniques } from "./frontier";
import { trusted } from "./relations";
import { unlocked } from "./progression";
import { metrics } from "./development";
import { amount, spend } from "./economy";
import { resource } from "./ecology";
import { open } from "./navigation";
import { landing, atHome, atInn, inReach } from "./settlement";
import { key, point, tile } from "./world";
import type { Point } from "./content";
import type { Game } from "./state";

// The collection, journal links and simulation use the same current offer.
export function contract(s: Game, id: string, host = false) {
  const member = s.company[id],
    def = companions[id];
  if (
    !Object.hasOwn(s.company, id) ||
    !def ||
    member.developed ||
    (host && member.recruited)
  )
    return;
  const step = member.recruited
    ? def.develop
    : host
      ? def.hospitality
      : def.join;
  const progress = metrics[step.metric](s);
  const practice = member.recruited ? def.develop.practice : 0;
  return {
    ...step,
    progress,
    practice,
    action: member.recruited ? "develop" : host ? "host" : "join",
    ready:
      progress >= step.target &&
      member.uses >= practice &&
      (!host || atHome(s) || atInn(s)),
  };
}
export function enlist(s: Game, id: string, action: string) {
  const deal = contract(s, id, action === "host");
  if (!deal?.ready || deal.action !== action || !spend(s, deal.price))
    return false;
  if (action === "join" || action === "host") s.company[id].recruited = true;
  else s.company[id].developed = true;
  return true;
}
export function supportsOffice(s: Game, id: string) {
  const seat = companions[id]?.counsel;
  return !!seat && unlocked(s, seat.needs ?? {});
}
export function canAppoint(s: Game, id: string) {
  return (
    s.adviser !== id &&
    trusted(s, id) &&
    supportsOffice(s, id) &&
    atHome(s) &&
    !s.trip
  );
}
export function appoint(s: Game, id: string) {
  if (!canAppoint(s, id) || !spend(s, frontier.councilPrice)) return false;
  s.adviser = id;
  return true;
}
export function available(s: Game, id: string) {
  const t = techniques[id];
  if (!Object.hasOwn(techniques, id)) return;
  const m = s.company[t.owner];
  if (m?.recruited && (!t.advanced || m.developed)) return t;
}
export function allowance(s: Game, id: string) {
  const t = available(s, id);
  if (t?.kind !== "place") return 0;
  const m = s.company[t.owner];
  return (
    (t.limit ??
      (t.plant
        ? m.developed
          ? frontier.trainedLimit
          : frontier.plotLimit
        : frontier.postLimit)) - m.uses
  );
}
export function placeWork(s: Game, id: string, p: Point) {
  const t = available(s, id);
  if (t?.kind !== "place" || allowance(s, id) <= 0) return false;
  const k = key(p),
    q = point(k);
  if (
    s.frames[k] ||
    !open(s, q) ||
    !inReach(s, q) ||
    tile(s.seed, q.x, q.z).water ||
    resource(s, q) ||
    s.finds[k] ||
    s.posts.includes(k) ||
    !spend(s, t.cost)
  )
    return false;
  if (t.plant) {
    s.plants[k] = t.plant;
    delete s.clearedNodes[k];
  } else s.posts.push(k);
  s.company[t.owner].uses++;
  return true;
}
export function escort(s: Game, id: string) {
  const t = available(s, id);
  if (
    s.storey ||
    s.stairJourney ||
    t?.kind !== "return" ||
    s.trip ||
    amount(s.bag) ||
    atHome(s)
  )
    return false;
  const p = landing(s);
  if (!p || !spend(s, t.cost)) return false;
  Object.assign(s.hero, p);
  return true;
}
