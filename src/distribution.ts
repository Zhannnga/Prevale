import { district } from "./regions";
import { landmarks } from "./chapter";
import type { Point } from "./content";
import { frontier } from "./frontier";
import { unlocked } from "./progression";
import type { Game } from "./state";
import { distance, hash, key, point, tile } from "./world";

export const neighbors = ({ x, z }: Point) => [
  { x: x + 1, z },
  { x: x - 1, z },
  { x, z: z + 1 },
  { x, z: z - 1 },
];

// Independent streams per stable ID. New entries don't reroll existing sites.
function stream(seed: number, id: string) {
  for (const ch of id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return seed;
}
function surroundings(s: Game, p: Point) {
  const terrain = new Set<string>();
  for (const q of neighbors(p)) {
    if (!s.seen.has(key(q))) continue;
    const t = tile(s.seed, q.x, q.z);
    terrain.add(t.water ? "water" : t.node);
  }
  return {
    p,
    terrain,
    separated: s.specialPlaces.every(
      (k) => distance(point(k), p) >= frontier.separation,
    ),
  };
}

const introducesCompanion = (id: string) =>
  Object.values(landmarks[id].choices).some((option) => !!option.meet);
const companionReady = (s: Game, id: string) =>
  !introducesCompanion(id) ||
  s.expeditions - s.lastCompanion >= frontier.companionSpacing;
function recordIntroduction(s: Game, id: string, p: Point) {
  if (!introducesCompanion(id)) return;
  s.lastCompanion = s.expeditions;
  const k = key(p);
  if (!s.specialPlaces.includes(k)) s.specialPlaces.push(k);
}

// Called exactly once at survey arrival, only with newly reached, clear land.
// Rank the tile and encounter together. Misses count eligible opportunities,
// so an old world's expedition count cannot exhaust a new site's grace period.
export function encounter(
  s: Game,
  destination: Point,
  search: boolean,
  ground: Point[],
  approaches: Set<string>,
) {
  if (!ground.length) return;
  const cells = ground.map((p) => surroundings(s, p));
  const canBlock = ground.some((q) => !approaches.has(key(q)));
  const eligible = Object.keys(landmarks).filter(
    (id) =>
      !landmarks[id].regional &&
      !landmarks[id].expansion &&
      (!landmarks[id].blocked || canBlock) &&
      unlocked(s, landmarks[id].appears ?? {}),
  );
  const roll = (seed: number) => hash(seed, destination.x, destination.z);
  function candidate(id: string) {
    const def = landmarks[id],
      seed = stream(s.seed, id);
    let best = -Infinity,
      position = ground[0],
      affinity = false;
    for (const { p, terrain, separated } of cells) {
      if (def.blocked && approaches.has(key(p))) continue;
      const fit = !!def.terrain && terrain.has(def.terrain);
      const score =
        hash(seed, p.x, p.z) + (fit ? 1 : 0) + (def.once && separated ? 2 : 0);
      if (score > best) {
        best = score;
        position = p;
        affinity = fit;
      }
    }
    return { id, position, seed, affinity };
  }
  if (s.expeditions - s.lastSpecial >= frontier.spacing) {
    let winner: ReturnType<typeof candidate> | undefined,
      highest = -Infinity;
    for (const id of eligible) {
      const def = landmarks[id];
      if (!def.once || s.history.includes(id) || !companionReady(s, id))
        continue;
      const c = candidate(id),
        r = def.rarity;
      const age = s.waiting[id] ?? 0;
      const region = hash(
        c.seed + 41,
        Math.floor(c.position.x / frontier.region),
        Math.floor(c.position.z / frontier.region),
      );
      const chance =
        r.chance +
        (region - 0.5) * frontier.regionalBias +
        (c.affinity ? frontier.affinity : 0) +
        (search ? frontier.searchBonus : 0);
      const overdue = age >= r.limit;
      s.waiting[id] = age + 1;
      const score = overdue
        ? 2 + age - r.limit + roll(c.seed + 19)
        : chance - roll(c.seed + 11);
      if (!overdue && (!cells.some((t) => t.separated) || score < 0)) continue;
      if (score > highest) {
        winner = c;
        highest = score;
      }
    }
    if (winner) {
      s.history.push(winner.id);
      s.specialPlaces.push(key(winner.position));
      delete s.waiting[winner.id];
      s.lastSpecial = s.expeditions;
      recordIntroduction(s, winner.id, winner.position);
      return winner;
    }
  }
  if (
    !search &&
    s.resolved + Object.keys(s.finds).length >= frontier.first &&
    roll(s.seed + 91) >= frontier.chance
  )
    return;
  const common = eligible.filter((id) => !landmarks[id].once);
  const pool = common.filter((id) => !s.recent.includes(id));
  let winner: ReturnType<typeof candidate> | undefined,
    highest = -Infinity;
  // Weighted sampling without giving a larger surveyed patch multiple rolls.
  for (const id of pool.length ? pool : common) {
    const c = candidate(id);
    const score =
      roll(c.seed + 73) ** (1 / (c.affinity ? frontier.commonAffinity : 1));
    if (score > highest) {
      winner = c;
      highest = score;
    }
  }
  if (winner) s.recent = [...s.recent, winner.id].slice(-frontier.recent);
  return winner;
}

// Give expanded stories their own opportunity after legacy and regional sites.
export function expandedEncounter(
  s: Game,
  ground: Point[],
  approaches: Set<string>,
  guided: boolean,
  localFocus = false,
) {
  if (!ground.length) return;
  let winner: { id: string; position: Point; score: number } | undefined;
  for (const [id, def] of Object.entries(landmarks)) {
    if (
      !def.expansion ||
      !def.once ||
      s.history.includes(id) ||
      !companionReady(s, id) ||
      !unlocked(s, def.appears ?? {})
    )
      continue;
    const seed = stream(s.seed, id);
    const safe = def.blocked
      ? ground.filter((p) => !approaches.has(key(p)))
      : ground;
    if (!safe.length) continue;
    const separated = safe.filter((p) =>
      s.specialPlaces.every(
        (k) => distance(point(k), p) >= frontier.separation,
      ),
    );
    const age = s.waiting[id] ?? 0;
    const roll = hash(seed, ground[0].x, ground[0].z);
    const intro = introducesCompanion(id);
    const pool = intro && separated.length ? separated : safe;
    const native = pool.filter((p) => district(s.seed, p) === def.district);
    s.waiting[id] = age + 1;
    // Prefer local discoveries and meeting people before finding their work.
    const score =
      age >= def.rarity.limit
        ? 2 + (age - def.rarity.limit) / 4 + roll / 5
        : def.rarity.chance +
          (native.length ? (localFocus ? 0.45 : 0.25) : 0) +
          (guided ? 0.1 : 0) +
          (intro ? 0.09 : 0) -
          roll;
    if (
      score < 0 ||
      (winner && winner.score >= score) ||
      (intro && !separated.length && age < def.rarity.limit)
    )
      continue;
    const candidates = native.length ? native : pool;
    winner = {
      id,
      position: candidates.reduce((a, b) =>
        hash(seed, a.x, a.z) > hash(seed, b.x, b.z) ? a : b,
      ),
      score,
    };
  }
  if (winner) {
    s.history.push(winner.id);
    recordIntroduction(s, winner.id, winner.position);
    delete s.waiting[winner.id];
  }
  return winner;
}
