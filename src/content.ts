export type Registry<T> = Record<string, T>;
export type Goods = Record<string, number>;
export type Point = { x: number; z: number };
export const balance = {
  chunk: 8,
  sight: 7.8,
  reach: 1.65,
  deposit: 0.95,
  speed: 3.45,
  workerSpeed: 1.55,
  pack: 10,
  work: 2.2,
  workerWork: 2.55,
  workerRest: 1.6,
  workerStorage: 240,
  trainedRate: 0.35,
  extraLoad: 3,
  maxPack: 32,
  maxYield: 2,
  maxGather: 0.2,
  maxStride: 0.18,
  stationSlots: [1, 3],
  load: 6,
  search: 10,
  autosave: 15000,
};
export const difficulties: Registry<{ label: string; cost: number }> = {
  gentle: { label: "Gentle", cost: 0.72 },
  standard: { label: "Standard", cost: 1 },
  hard: { label: "Demanding", cost: 1.35 },
};
export const resources: Registry<{
  label: string;
  model: string;
  color: string;
  start: number;
}> = {
  wood: { label: "Timber", model: "pine", color: "#a45b32", start: 3 },
  stone: { label: "Stone", model: "rock", color: "#758291", start: 1 },
  food: { label: "Food", model: "berry", color: "#b74336", start: 2 },
};
export const biomes: Registry<{ colors: number[]; density: number }> = {
  meadow: { colors: [0xb5d969, 0xbdda68, 0xb1d265, 0xb7d969], density: 0.16 },
  grove: { colors: [0x95c357, 0xa2cb60, 0x9dc759], density: 0.48 },
};
export const characters: Registry<{ color: number }> = {
  hero: { color: 0x2365ad },
  hand: { color: 0xae482a },
};
export const factions: Registry<unknown> = {};
export type Effect =
  "gather" | "stride" | "carry" | "pace" | "training" | "beds" | "range";
export type Requirements = {
  needs?: string[];
  effort?: number;
  deliveries?: number;
  any?: string[];
  expeditions?: number;
};
type Recipe = Requirements & {
  name: string;
  price: Goods;

  description: string;
};
type Upgrade = Recipe & {
  effect: Effect;
  value: number;
  group: "Skills" | "Settlement";
};
export const skills: Registry<Upgrade> = {
  rhythm: {
    name: "Steady hands I",
    price: { wood: 52, stone: 43 },
    effect: "gather",
    value: 0.1,
    group: "Skills",
    description: "+10% base gathering speed.",
  },
  rhythm2: {
    name: "Steady hands II",
    needs: ["rhythm"],
    price: { wood: 52, stone: 44, food: 28 },
    effect: "gather",
    value: 0.06,
    group: "Skills",
    description: "+6% more base gathering speed.",
  },
  stride: {
    name: "Sure footing I",
    price: { food: 50, wood: 34 },
    effect: "stride",
    value: 0.1,
    group: "Skills",
    description: "+10% base walking speed for you.",
  },
  stride2: {
    name: "Sure footing II",
    needs: ["stride"],
    price: { food: 65, stone: 24 },
    effect: "stride",
    value: 0.06,
    group: "Skills",
    description: "+6% more base walking speed for you.",
  },
  packing: {
    name: "Load balance I",
    price: { food: 44, wood: 61 },
    effect: "carry",
    value: 2,
    group: "Skills",
    description: "Carry two extra goods.",
  },
  packing2: {
    name: "Load balance II",
    needs: ["packing"],
    price: { wood: 64, food: 46 },
    effect: "carry",
    value: 2,
    group: "Skills",
    description: "Carry two more goods.",
  },
};
export type Item = Requirements & {
  name: string;
  price: Goods;
  seconds?: number;
  yield?: number;
  capacity?: number;
};
export const equipment: Registry<Item> = {
  stoneAxe: { name: "Flint axe", price: {}, seconds: balance.work },
  broadAxe: {
    name: "Bronze axe",
    price: { wood: 38, stone: 25 },
    seconds: 1.45,
  },
  ironAxe: {
    name: "Iron axe",
    needs: ["shed"],
    price: { wood: 75, stone: 68 },
    seconds: 2,
    yield: 2,
  },
  stonePick: { name: "Stone pick", price: {}, seconds: balance.work },
  bronzePick: {
    name: "Bronze pick",
    price: { wood: 34, stone: 30 },
    seconds: 1.45,
  },
  ironPick: {
    name: "Iron pick",
    needs: ["shed"],
    price: { wood: 90, stone: 56 },
    seconds: 2,
    yield: 2,
  },
  hook: { name: "Flint hook", price: {}, seconds: balance.work },
  sickle: {
    name: "Bronze sickle",
    price: { food: 32, wood: 24 },
    seconds: 1.4,
  },
  ironSickle: {
    name: "Iron sickle",
    needs: ["shed"],
    price: { food: 84, stone: 58 },
    seconds: 2,
    yield: 2,
  },
  pouch: { name: "Cloth bag", price: {}, capacity: balance.pack },
  basket: { name: "Wicker pack", price: { wood: 45, food: 27 }, capacity: 16 },
  satchel: {
    name: "Leather pack",
    price: { food: 75, wood: 70 },
    capacity: 22,
  },
  frame: {
    name: "Framed pack",
    needs: ["shed+"],
    deliveries: 40,
    expeditions: 1,
    price: { wood: 140, food: 110, stone: 80 },
    capacity: 28,
  },
};
export const lines: Registry<string[]> = {
  wood: ["stoneAxe", "broadAxe", "ironAxe"],
  stone: ["stonePick", "bronzePick", "ironPick"],
  food: ["hook", "sickle", "ironSickle"],
  pack: ["pouch", "basket", "satchel", "frame"],
};
export const finishes = [0x89847b, 0xd58b3d, 0xbdd3e0, 0xe3bd70];
export const upgrades: Registry<Upgrade> = {
  ...skills,

  paths: {
    name: "Trail craft",
    group: "Settlement",
    price: { wood: 154, stone: 92, food: 75 },
    needs: ["satchel", "shed"],
    effect: "pace",
    value: 0.25,
    description: "Everyone travels 25% faster.",
  },
  training: {
    name: "Apprenticeship",
    group: "Settlement",
    price: { food: 185, wood: 170, stone: 90 },
    needs: ["hall"],
    deliveries: 36,
    effect: "training",
    value: 0.25,
    description: "All hands gain 25% base work speed.",
  },
};
export const buildings: Registry<
  Recipe & {
    model: string;
    radius: number;
    storage?: number[];
    beds: number;
    upgrade: Requirements & {
      price: Goods;
      effect: Effect;
      value: number;
      text: string;
    };
  }
> = {
  home: {
    name: "Farmhouse",
    model: "home",
    price: {},
    radius: 1.45,
    beds: 0,
    description:
      "Your home and first drop-off. Walk close to any building to unload.",
    upgrade: {
      price: { wood: 90, stone: 60, food: 30 },
      effect: "beds",
      value: 1,
      text: "Add a room for one worker.",
    },
  },
  shed: {
    name: "Storehouse",
    model: "shed",
    storage: [200, 480],
    price: { wood: 84, stone: 42 },
    radius: 1,
    beds: 0,
    description:
      "Unload nearby and add 200 automatic storage spaces per resource.",
    upgrade: {
      price: { wood: 110, stone: 80 },
      effect: "range",
      value: 2.5,
      text: "Expand unloading by 2.5 tiles and add 280 automatic spaces per resource.",
    },
  },
  lodge: {
    name: "Woodland lodge",
    needs: ["guild"],
    price: { wood: 165, food: 80, stone: 110 },
    model: "shed",
    radius: 1,
    beds: 1,
    description: "A compact workplace for a local timber crew.",
    upgrade: {
      price: { wood: 125, stone: 110 },
      effect: "beds",
      value: 1,
      text: "One more room and additional workstations.",
    },
  },
  hall: {
    name: "Guild hall",
    model: "hall",
    needs: ["home+", "shed"],
    effort: 640,
    price: { wood: 165, stone: 95, food: 70 },
    radius: 1.5,
    beds: 0,
    description:
      "Hire hands here. Short trips to nearby forests and outcrops increase deliveries.",
    upgrade: {
      deliveries: 80,
      expeditions: 2,
      price: { wood: 240, stone: 150, food: 110 },
      effect: "beds",
      value: 2,
      text: "Add two worker rooms.",
    },
  },
};
export const workers: Registry<
  Recipe & {
    resource: string;
    station: string;
    otherStations?: string[];
    character: string;
    training: Goods;
    kit: Goods;
    workFactor: number;
  }
> = {
  gleaner: {
    name: "Forager",
    needs: ["commons", "shed+"],
    expeditions: 2,
    deliveries: 48,
    price: { food: 135, wood: 185, stone: 125 },
    resource: "food",
    station: "shed",
    character: "hand",
    description: "Gathers fruit around this storehouse.",
    training: { stone: 100, food: 90 },
    kit: { wood: 120, food: 120 },
    workFactor: 1.08,
  },
  forester: {
    name: "Forester",
    otherStations: ["lodge"],
    price: { wood: 175, food: 158, stone: 110 },
    resource: "wood",
    station: "hall",
    character: "hand",
    description: "Hauls local timber.",
    training: { food: 120, stone: 80 },
    kit: { wood: 155, stone: 70, food: 95 },
    workFactor: 1,
  },
  mason: {
    name: "Stoneworker",
    needs: ["shed+"],
    deliveries: 60,
    expeditions: 1,
    kit: { wood: 140, stone: 100, food: 90 },
    workFactor: 1.02,
    price: { wood: 380, food: 310, stone: 210 },
    resource: "stone",
    station: "hall",
    character: "hand",
    description: "Hauls local stone.",
    training: { food: 140, wood: 100 },
  },
};

export const startingNodes: Registry<string> = {
  "-2,3": "wood",
  "2,3": "stone",
  "0,-4": "food",
  "-1,4": "food",
  "1,-4": "stone",
  "-1,-4": "wood",
};
export const ecology: Registry<{ capacity: number; recovery: number }> = {
  wood: { capacity: 30, recovery: 95 },
  stone: { capacity: 36, recovery: 135 },
  food: { capacity: 20, recovery: 62 },
};
export const harvest = {
  jitter: 0.3,
  stages: 3,
  approach: 1.04,
  workerReach: 0.84,
  door: 1.55,
  retry: 2,
};
export const survey = {
  needs: ["basket", "home+"],
  any: ["broadAxe", "bronzePick", "sickle"],
  effort: 340,
  price: { food: 92, stone: 52, wood: 78 },
  supplies: { food: 14, wood: 6 },
  upgrade: { food: 180, wood: 210, stone: 110 },
  speed: 3,
  counts: [3, 4],
  color: 0x13855a,
};
