import {
  beside,
  blocked,
  buildingRules,
  crosses,
  deck,
  parts,
  steps,
  type Frame,
} from "./architecture";
import { harvest, buildings, type Goods, type Point } from "./content";
import { resource } from "./ecology";
import { price, add } from "./economy";
import { open, route } from "./navigation";
import { unlocked } from "./progression";
import type { Game } from "./state";
import { key, point, tile, distance } from "./world";

export type Brush = {
  id: string;
  turn: number;
  level: number;
  remove: boolean;
};
export const brush = (): Brush => ({
  id: "foundation",
  turn: 0,
  level: 0,
  remove: false,
});
export const slotOf = (id: string, h: number, i: number) =>
  h + parts[id].slot + (parts[id].slot === "edge" ? i : "");
export function checkStack(f: Frame) {
  const stairs = f["0prop"]?.id === "stairs";
  if (stairs && f["1base"]) return "The stairs already include a landing";
  if (deck(f) && f["0base"]?.id !== "foundation")
    return "Keep a foundation under the upper floor";
  if (deck(f) && f["0roof"]) return "Take down the lower roof first";
  for (const [slot, piece] of Object.entries(f)) {
    const h = Number(slot[0]);
    if (h && !deck(f)) return "Build an upper floor first";
    if (!h && !parts[piece.id].freestanding && f["0base"]?.id !== "foundation")
      return "Lay a foundation first";
    if (h && slot === "1prop" && stairs) return "Keep the landing clear";
  }
  return "";
}
// Every connected upstairs room needs a way back down, including after edits.
export function accessible(s: Game) {
  const reached = new Set<string>(),
    queue: Point[] = [];
  let count = 0;
  for (const [k, f] of Object.entries(s.frames)) {
    if (deck(f)) count++;
    if (f["0prop"]?.id === "stairs") {
      reached.add(k);
      queue.push(point(k));
    }
  }
  for (let n = 0; n < queue.length; n++)
    for (let i = 0; i < 4; i++) {
      const p = beside(queue[n], i),
        k = key(p);
      if (reached.has(k) || !deck(s.frames[k]) || blocked(s, queue[n], i, 1))
        continue;
      reached.add(k);
      queue.push(p);
    }
  return count === reached.size;
}
function groundAccess(s: Game, p: Point, i: number, before: Game) {
  const q = beside(p, i);
  if (open(s, p) && open(s, q) && !route(s, p, q, 0))
    return "Leave a way around or use a doorway";
  if (s.trip) {
    const path = [s.trip, ...s.trip.path, ...s.trip.back];
    if (path.some((v, j) => j > 0 && crosses(s, path[j - 1], v)))
      return "Wait for the explorer to return";
  }
  for (const h of s.hands) {
    const base = s.sites[h.base];
    const door = { x: base.x, z: base.z + harvest.door };
    if (!route(s, h, door, 0, 20) && route(before, h, door, 0, 20))
      return "Keep the route to work open";
  }
  return "";
}

export function clearLot(s: Game, p: Point) {
  const k = key(p);
  return (
    s.seen.has(k) &&
    !tile(s.seed, p.x, p.z).water &&
    !resource(s, p) &&
    !s.finds[k] &&
    !s.posts.includes(k) &&
    s.sites.every((t) => distance(t, p) >= buildings[t.id].radius + 0.45)
  );
}
export function partPrice(s: Game, id: string) {
  const part = parts[id];
  const cost = { ...part.cost };
  if (part.stone && s.company.tamsin?.developed && cost.stone > 1) cost.stone--;
  return price(s, cost);
}
export function plan(s: Game, b: Brush, pos: Point) {
  const { id, level: h, turn: i, remove } = b,
    d = parts[id];
  if (
    s.storey ||
    s.stairJourney ||
    !Object.hasOwn(parts, id) ||
    ![0, 1].includes(h) ||
    !Number.isInteger(i) ||
    !steps[i] ||
    !Number.isFinite(pos.x + pos.z)
  )
    return "Choose a valid piece on the ground";
  const k = key(pos),
    p = point(k);
  if (!s.seen.has(k)) return "Choose surveyed land";
  const slot = slotOf(id, h, i);
  const f = { ...s.frames[k] },
    old = f[slot];
  if (remove && !old) return "No matching piece here";
  if (!remove) {
    if (!unlocked(s, d)) return "Unavailable";
    if (!clearLot(s, p)) return "Choose clear land away from buildings";
    if ((d.ground && h) || (d.upper && !h)) return "Switch storeys";
    if (
      d.slot === "edge" &&
      s.frames[key(beside(p, i))]?.[slotOf(id, h, (i + 2) % 4)]
    )
      return "Edit this edge from the neighbouring tile";
    if (old?.id === id && old.turn === i) return "Already built";
  }
  const refund: Goods = {};
  const rotate = !remove && old?.id === id;
  if (old && !rotate)
    for (const [r, n] of Object.entries(old.paid))
      refund[r] = Math.floor(n * buildingRules.refund);
  const cost = remove || rotate ? {} : partPrice(s, id);
  if (remove) delete f[slot];
  else f[slot] = { id, turn: i, paid: rotate ? old.paid : cost };
  const issue = checkStack(f);
  if (issue) return issue;
  const frames = { ...s.frames };
  if (Object.keys(f).length) frames[k] = f;
  else delete frames[k];
  const draft = { ...s, frames };
  if ((h || id === "stairs" || old?.id === "stairs") && !accessible(draft))
    return "Connect each upper room to stairs";
  if (!h && !remove && d.solid) {
    const reason = groundAccess(draft, p, i, s);
    if (reason) return reason;
  }
  for (const [r, n] of Object.entries(cost))
    if (!(s.stock[r] + (refund[r] ?? 0) >= n))
      return "Insufficient stored supplies";
  return { frames, cost, refund, old };
}
export function assemble(s: Game, b: Brush, p: Point) {
  const result = plan(s, b, p);
  if (typeof result === "string") return result;
  for (const [r, n] of Object.entries(result.refund)) add(s.stock, r, n);
  for (const [r, n] of Object.entries(result.cost)) add(s.stock, r, -n);
  s.frames = result.frames;
  return "";
}
export function validateFrames(s: Game) {
  if (
    ![0, 1].includes(s.storey) ||
    !s.frames ||
    typeof s.frames !== "object" ||
    Array.isArray(s.frames)
  )
    throw Error("Invalid floors");
  for (const [k, f] of Object.entries(s.frames)) {
    const p = point(k);
    if (
      !Number.isSafeInteger(p.x) ||
      !Number.isSafeInteger(p.z) ||
      key(p) !== k ||
      !clearLot(s, p) ||
      !f ||
      !Object.keys(f).length
    )
      throw Error("Invalid lot");
    for (const [slot, v] of Object.entries(f)) {
      const h = Number(slot[0]);
      if (
        !v ||
        !Object.hasOwn(parts, v.id) ||
        ![0, 1].includes(h) ||
        !Number.isInteger(v.turn) ||
        !steps[v.turn] ||
        slot !== slotOf(v.id, h, v.turn)
      )
        throw Error("Invalid part");
      const d = parts[v.id];
      if (
        (h && d.ground) ||
        (!h && d.upper) ||
        !v.paid ||
        Object.entries(v.paid).some(
          ([id, n]) =>
            !Object.hasOwn(d.cost, id) ||
            !Number.isSafeInteger(n) ||
            n < 0 ||
            n > price(s, d.cost)[id],
        )
      )
        throw Error("Invalid materials");
      if (
        d.slot === "edge" &&
        s.frames[key(beside(p, v.turn))]?.[slotOf(v.id, h, (v.turn + 2) % 4)]
      )
        throw Error("Overlapping walls");
    }
    if (checkStack(f)) throw Error("Unsupported piece");
  }
  if (!accessible(s) || (s.storey && !deck(s.frames[key(s.hero)])))
    throw Error("Missing stairs");
}
