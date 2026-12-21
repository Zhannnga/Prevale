import { emptyChronicle } from "./undertakings";
import { emptyIndustry } from "./industry";
import { emptyRegions } from "./regions";
import { emptyBuild } from "./architecture";
import { emptyFrontier } from "./frontier";
import { Point, Goods, resources, startingNodes } from "./content";
import type { Deposit } from "./ecology";
import { reveal, Trip } from "./exploration";
export type Site = Point & { id: string; level: number; paid?: Goods };
export type StairJourney = {
  tile: string;
  from: number;
  start: Point;
  elapsed: number;
};
export type Hand = Point & {
  id: string;
  level: number;
  base: number;
  load: number;
  work: number;
  kit: boolean;
  recipe?: string;
  rest: number;
  target?: Point;
};
export function create(seed: number, difficulty = "standard") {
  const hero = { x: 0, z: 2 },
    seen = new Set<string>();
  reveal(seen, hero);
  return {
    seed,
    played: 0,
    tracked: false,
    ...emptyBuild(),
    ...emptyChronicle(),
    ...emptyRegions(),
    ...emptyIndustry(),
    ...emptyFrontier(),
    reviewed: [] as string[],
    plans: [] as string[],
    worked: [] as string[],
    finds: {} as Record<string, string>,
    posts: [] as string[],
    bridges: [] as string[],
    resolved: 0,
    trades: 0,
    plants: { ...startingNodes },
    nodes: {} as Record<string, Deposit>,
    clearedNodes: {} as Record<string, true>,
    buildRecord: { buildings: 0, improvements: 0 },
    stairJourney: null as StairJourney | null,
    scout: 0,
    trip: null as Trip | null,
    difficulty,
    hero,
    seen,
    stock: Object.fromEntries(
      Object.entries(resources)
        .filter(([, r]) => r.start !== undefined)
        .map(([id, r]) => [id, r.start!]),
    ) as Goods,
    bag: {} as Goods,
    effort: 0,
    focus: 0,
    deliveries: 0,
    expeditions: 0,
    sites: [{ x: 0, z: 0, id: "home", level: 1 }] as Site[],
    hands: [] as Hand[],
    gear: {} as Record<string, string>,
    owned: [] as string[],
  };
}
export type Game = ReturnType<typeof create>;
