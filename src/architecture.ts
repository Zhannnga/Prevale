import {
  balance,
  buildingRules,
  parts,
  type Goods,
  type Point,
} from "./content";
export { buildingRules, parts };
import type { Game } from "./state";
import { key, point, distance } from "./world";

export type Piece = { id: string; turn: number; paid: Goods };
export type Frame = Record<string, Piece>;
export const emptyBuild = () => ({
  frames: {} as Record<string, Frame>,
  storey: 0,
});
export const steps = [
  { x: 0, z: 1 },
  { x: 1, z: 0 },
  { x: 0, z: -1 },
  { x: -1, z: 0 },
];
export const beside = (p: Point, i: number) => ({
  x: p.x + steps[i].x,
  z: p.z + steps[i].z,
});
export const deck = (f?: Frame) =>
  !!f?.["1base"] || f?.["0prop"]?.id === "stairs";
export function pathSpeed(s: Game, p: Point) {
  const id = s.frames[key(p)]?.["0base"]?.id;
  if (id === "paving") return buildingRules.pavingPace;
  return id === "path" ? buildingRules.pathPace : 0;
}
export const stairsAt = (s: Game) =>
  s.frames[key(s.hero)]?.["0prop"]?.id === "stairs";
// The stair flight occupies one logical cell. Its visual tread direction is
// identical to the modular piece's rotation.
export function stairEndpoints(s: Game, id: string, from: number) {
  const stair = s.frames[id]?.["0prop"],
    center = point(id);
  if (stair?.id !== "stairs" || !steps[stair.turn]) return;
  const dir = steps[stair.turn],
    sign = from ? -1 : 1;
  return {
    start: {
      x: center.x + dir.x * 0.4 * sign,
      z: center.z + dir.z * 0.4 * sign,
    },
    end: { x: center.x - dir.x * 0.4 * sign, z: center.z - dir.z * 0.4 * sign },
  };
}
export function stairPose(s: Game) {
  const journey = s.stairJourney;
  if (!journey) return;
  const ends = stairEndpoints(s, journey.tile, journey.from);
  if (!ends) return;
  const approach = distance(journey.start, ends.start) / balance.speed;
  const t = Math.max(
    0,
    Math.min(1, (journey.elapsed - approach) / buildingRules.stairTime),
  );
  const a = journey.elapsed < approach ? journey.start : ends.start;
  const b = journey.elapsed < approach ? ends.start : ends.end;
  const u = journey.elapsed < approach ? journey.elapsed / approach : t;
  return {
    x: a.x + (b.x - a.x) * u,
    z: a.z + (b.z - a.z) * u,
    elevation: (journey.from ? 1 - t : t) * buildingRules.height,
    done: t === 1,
  };
}
export function edge(s: Game, p: Point, i: number, h = 0) {
  return (
    s.frames[key(p)]?.[h + "edge" + i] ??
    s.frames[key(beside(p, i))]?.[h + "edge" + ((i + 2) % 4)]
  );
}
export function blocked(s: Game, p: Point, i: number, h = 0) {
  const e = edge(s, p, i, h);
  return !!e && !!parts[e.id].solid;
}
// Trace grid boundaries including both possible passages at a corner.
export function crosses(s: Game, a: Point, b: Point, h = 0) {
  if (!Number.isFinite(a.x + a.z + b.x + b.z)) return true;
  let p = point(key(a));
  const end = point(key(b));
  const dx = b.x - a.x,
    dz = b.z - a.z,
    ix = dx > 0 ? 1 : 3,
    iz = dz > 0 ? 0 : 2;
  if (Math.abs(end.x - p.x) + Math.abs(end.z - p.z) > 2048) return true;
  while (p.x !== end.x || p.z !== end.z) {
    const tx = p.x === end.x ? Infinity : (p.x + steps[ix].x * 0.5 - a.x) / dx;
    const tz = p.z === end.z ? Infinity : (p.z + steps[iz].z * 0.5 - a.z) / dz;
    if (Math.abs(tx - tz) < 1e-8) {
      if (
        blocked(s, p, ix, h) ||
        blocked(s, p, iz, h) ||
        blocked(s, beside(p, ix), iz, h) ||
        blocked(s, beside(p, iz), ix, h)
      )
        return true;
      p = beside(beside(p, ix), iz);
    } else {
      const i = tx < tz ? ix : iz;
      if (blocked(s, p, i, h)) return true;
      p = beside(p, i);
    }
  }
  return false;
}
export function upperRoute(s: Game, start: Point, end: Point) {
  const from = key(start),
    to = key(end);
  if (!deck(s.frames[from]) || !deck(s.frames[to])) return;
  const queue = [from],
    parent = new Map([[from, ""]]);
  for (let n = 0; n < queue.length; n++) {
    const k = queue[n],
      p = point(k);
    if (k === to) {
      const path: Point[] = [];
      for (let id = k; id; id = parent.get(id)!) path.push(point(id));
      return path.reverse();
    }
    for (let i = 0; i < 4; i++) {
      const id = key(beside(p, i));
      if (parent.has(id) || !deck(s.frames[id]) || blocked(s, p, i, 1))
        continue;
      parent.set(id, k);
      queue.push(id);
    }
  }
}
// Recompute derived capacity only after an edit replaces the frame table.
const sizes = new WeakMap<Game["frames"], number>();
export function extraStorage(s: Game) {
  const cached = sizes.get(s.frames);
  if (cached !== undefined) return cached;
  let count = 0;
  for (const f of Object.values(s.frames))
    for (const h of [0, 1]) if (f[h + "prop"]?.id === "chest") count++;
  const total = Math.min(count, buildingRules.chests) * buildingRules.storage;
  sizes.set(s.frames, total);
  return total;
}
