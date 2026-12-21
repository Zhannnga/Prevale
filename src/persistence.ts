import { key } from "./world";
import { price } from "./economy";
import { emptyChronicle } from "./undertakings";
import { validateChronicle } from "./civilization";
import { emptyIndustry, validateIndustry } from "./industry";
import { emptyRegions, validateRegions } from "./regions";
import {
  harvest,
  buildings,
  lines,
  difficulties,
  resources,
  upgrades,
  workers,
} from "./content";
import {
  emptyRelations,
  emptyFrontier,
  companions,
  techniques,
} from "./frontier";
import { landmarks, projects } from "./chapter";
import { accepts } from "./workers";
import { Game } from "./state";
import { emptyBuild } from "./architecture";
import { validateFrames } from "./assembly";
export const saveVersion = 14;
export const slots = [1, 2, 3];
type Save = Omit<Game, "seen"> & { seen: string[]; version: number };
export function decode(raw: string): Game {
  const data: Save = JSON.parse(raw);
  if (data.version === 1) {
    data.effort ??= 0;
    data.owned = data.owned.map((id) => (id === "axe" ? "tools" : id));
    data.version = 2;
  }
  if (data.version === 2) {
    data.nodes = {};
    data.plants = {};
    data.scout = 0;
    data.trip = null;
    data.version = 3;
  }
  if (data.version === 3) {
    data.deliveries = 0;
    data.expeditions = 0;
    for (const h of data.hands) h.kit = false;
    data.version = 4;
  }
  if (data.version === 4) {
    data.gear = {};
    if (data.owned.includes("tools"))
      Object.assign(data.gear, {
        wood: "ironAxe",
        stone: "ironPick",
        food: "ironSickle",
      });
    if (data.owned.includes("satchel")) data.gear.pack = "satchel";
    for (const h of data.hands) h.rest = 0;
    data.version = 5;
  }
  if (data.version === 5) {
    Object.assign(data, {
      plans: [],
      worked: [],
      finds: {},
      posts: [],
      bridges: [],
      resolved: 0,
      trades: 0,
      version: 6,
    });
  }
  if (data.version === 6) {
    data.reviewed = [];
    data.version = 7;
  }
  if (data.version === 7) Object.assign(data, emptyFrontier(), { version: 8 });
  if (data.version === 8) {
    Object.assign(data, emptyRelations(), { version: 9 });
    // Retain locations we actually know. Never reconstruct resolved sites by
    // rerolling old terrain, or credit work whose outcome wasn't recorded.
    data.specialPlaces = Object.keys(data.finds).filter(
      (k) => landmarks[data.finds[k]]?.once,
    );
  }
  if (data.version === 9) Object.assign(data, emptyBuild(), { version: 10 });
  if (data.version === 10) Object.assign(data, emptyRegions(), { version: 11 });
  if (data.version === 11)
    Object.assign(data, emptyIndustry(), { version: 12 });
  if (data.version === 12)
    Object.assign(data, emptyChronicle(), { version: 13 });
  if (data.version === 13) {
    data.clearedNodes ??= {};
    data.buildRecord ??= { buildings: 0, improvements: 0 };
    data.stairJourney ??= null;
    data.lastCompanion ??= data.history.some(
      (id) =>
        landmarks[id] &&
        Object.values(landmarks[id].choices).some((o) => o.meet),
    )
      ? data.expeditions
      : -2;
    for (const [k, id] of Object.entries(data.finds))
      if (
        landmarks[id] &&
        Object.values(landmarks[id].choices).some((o) => o.meet) &&
        !data.specialPlaces.includes(k)
      )
        data.specialPlaces.push(k);
    data.version = 14;
  }
  if (data.version === 14) {
    if (
      !data.waiting ||
      typeof data.waiting !== "object" ||
      Array.isArray(data.waiting) ||
      !Array.isArray(data.specialPlaces) ||
      !Array.isArray(data.guided) ||
      typeof data.adviser !== "string"
    )
      throw Error("Invalid exploration state");
    for (const [id, n] of Object.entries(data.waiting)) {
      if (!landmarks[id]?.once) delete data.waiting[id];
      else if (!Number.isSafeInteger(n) || n < 0)
        throw Error("Invalid discovery counter");
    }
    if (
      !data.company ||
      Array.isArray(data.company) ||
      typeof data.company !== "object" ||
      !Array.isArray(data.history) ||
      !Array.isArray(data.recent) ||
      !Number.isSafeInteger(data.lastSpecial) ||
      !Number.isSafeInteger(data.lastCompanion) ||
      data.lastCompanion > data.expeditions ||
      !Number.isSafeInteger(data.records) ||
      data.records < 0
    )
      throw Error("Invalid frontier");
    for (const [id, m] of Object.entries(data.company)) {
      if (!Object.hasOwn(companions, id)) {
        delete data.company[id];
        continue;
      }
      if (
        !m ||
        typeof m.recruited !== "boolean" ||
        typeof m.developed !== "boolean" ||
        (m.service !== undefined &&
          (!m.recruited ||
            !Number.isSafeInteger(m.service) ||
            m.service < 0 ||
            m.service > (companions[id].counsel?.target ?? 0))) ||
        !Number.isSafeInteger(m.uses) ||
        m.uses < 0 ||
        (!m.recruited && (m.developed || m.uses))
      )
        throw Error("Invalid companion");
    }
    if (data.adviser) {
      const member = data.company[data.adviser];
      if (
        !member?.developed ||
        (member.service ?? 0) <
          (companions[data.adviser]?.counsel?.target ?? Infinity)
      )
        data.adviser = "";
    }
    if (data.trip?.technique) {
      const mode = techniques[data.trip.technique],
        member = mode && data.company[mode.owner];
      if (
        mode?.kind !== "survey" ||
        !member?.recruited ||
        (mode.advanced && !member.developed)
      )
        throw Error("Invalid survey");
    }
    const heading = data.trip?.heading;
    if (
      heading &&
      (!data.trip?.technique ||
        !Number.isInteger(heading.x) ||
        !Number.isInteger(heading.z) ||
        Math.abs(heading.x) + Math.abs(heading.z) !== 1)
    )
      throw Error("Invalid heading");
    if (
      !Array.isArray(data.reviewed) ||
      data.reviewed.some((id) => typeof id !== "string")
    )
      throw Error("Invalid journal");
    data.focus ??= 0;
    if (
      !Number.isSafeInteger(data.focus) ||
      data.focus < 0 ||
      data.focus > harvest.focus
    )
      throw Error("Invalid focus");
    data.plans = [
      ...new Set(data.plans.filter((id) => Object.hasOwn(projects, id))),
    ];
    const surveyed = new Set(data.seen);
    const knownTile = (k: string) => /^-?\d+,-?\d+$/.test(k) && surveyed.has(k);
    data.specialPlaces = [...new Set(data.specialPlaces.filter(knownTile))];
    data.posts = data.posts.filter(knownTile);
    data.bridges = data.bridges.filter(knownTile);
    for (const [k, id] of Object.entries(data.finds))
      if (!Object.hasOwn(landmarks, id) || !knownTile(k)) delete data.finds[k];
    data.guided = [
      ...new Set(data.guided.filter((k) => knownTile(k) && data.finds[k])),
    ];
    if (
      ![data.resolved, data.trades].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      )
    )
      throw Error("Invalid progress");
  }
  for (const slot of Object.keys(data.gear ?? {}))
    if (!lines[slot]?.includes(data.gear[slot])) delete data.gear[slot];
  if (
    data.version !== saveVersion ||
    !data.gear ||
    !Number.isSafeInteger(data.deliveries) ||
    !Number.isSafeInteger(data.expeditions) ||
    !Number.isFinite(data.seed) ||
    !data.hero ||
    !Array.isArray(data.seen) ||
    !data.sites.some((t) => t.id === "home")
  )
    throw Error("Unsupported save");
  for (const g of [data.stock, data.bag])
    if (Object.values(g).some((n) => !Number.isFinite(n) || n < 0))
      throw Error("Invalid resource count");
  if (!difficulties[data.difficulty]) data.difficulty = "standard";
  if (!Number.isFinite(data.played) || data.played < 0) {
    data.played = 0;
    data.tracked = true;
  }
  data.tracked = !!data.tracked;
  const original = data.sites;
  data.sites = original.filter((t) => buildings[t.id]);
  data.hands = data.hands.filter((h) => {
    h.base = data.sites.indexOf(original[h.base]);
    return (
      workers[h.id] &&
      data.sites[h.base] &&
      accepts(h.id, data.sites[h.base].id)
    );
  });
  if (
    !Number.isFinite(data.hero.x + data.hero.z + data.effort) ||
    !Array.isArray(data.hands) ||
    !Array.isArray(data.owned) ||
    data.sites.some((t) => !Number.isFinite(t.x + t.z + t.level)) ||
    data.hands.some(
      (h) => !Number.isFinite(h.x + h.z + h.work + h.load + h.level),
    )
  )
    throw Error("Invalid save");
  data.owned = [...new Set(data.owned.filter((id) => upgrades[id]))];
  for (const g of [data.stock, data.bag])
    for (const id of Object.keys(g)) if (!resources[id]) delete g[id];
  for (const id in resources)
    if (resources[id].start !== undefined) data.stock[id] ??= 0;
  const { version, ...state } = data;
  const game = { ...state, seen: new Set(data.seen) };
  for (const site of game.sites)
    if (site.paid) {
      const def = buildings[site.id];
      const base = price(game, def.price),
        upgrade = site.level > 1 ? price(game, def.upgrade.price) : {};
      if (
        typeof site.paid !== "object" ||
        Array.isArray(site.paid) ||
        Object.entries(site.paid).some(
          ([id, n]) =>
            !resources[id] ||
            !Number.isSafeInteger(n) ||
            n < 0 ||
            n > (base[id] ?? 0) + (upgrade[id] ?? 0),
        )
      )
        throw Error("Invalid building payment");
    }
  validateRegions(game);
  validateChronicle(game);
  validateIndustry(game);
  validateFrames(game);
  if (
    !game.clearedNodes ||
    typeof game.clearedNodes !== "object" ||
    Array.isArray(game.clearedNodes) ||
    Object.entries(game.clearedNodes).some(
      ([k, v]) =>
        !game.seen.has(k) || v !== true || !!game.plants[k] || !!game.nodes[k],
    ) ||
    !game.buildRecord ||
    ![game.buildRecord.buildings, game.buildRecord.improvements].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  )
    throw Error("Invalid settlement records");
  if (game.stairJourney) {
    const t = game.stairJourney;
    if (
      t.from !== game.storey ||
      !game.seen.has(t.tile) ||
      game.frames[t.tile]?.["0prop"]?.id !== "stairs" ||
      !Number.isFinite(t.start?.x + t.start?.z + t.elapsed) ||
      t.elapsed < 0 ||
      t.elapsed > 3 ||
      key(t.start) !== t.tile ||
      key(game.hero) !== t.tile
    )
      throw Error("Invalid stair journey");
  }
  return game;
}
export class Saves {
  constructor(
    private store: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  ) {}
  key(i: number) {
    if (!slots.includes(i)) throw Error("Invalid slot");
    return "kingdom.world." + i;
  }
  load(i: number) {
    const raw = this.store.getItem(this.key(i));
    return raw === null ? null : decode(raw);
  }
  save(i: number, s: Game) {
    this.store.setItem(
      this.key(i),
      JSON.stringify({ ...s, version: saveVersion, seen: [...s.seen] }),
    );
  }
  remove(i: number) {
    this.store.removeItem(this.key(i));
  }
}
