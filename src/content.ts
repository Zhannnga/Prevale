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
  workerWork: 8,
  trainedRate: 0.35,
  extraLoad: 3,
  maxPack: 24,
  maxYield: 2,
  maxGather: 0.2,
  maxStride: 0.18,
  stationSlots: [1, 3],
  load: 4,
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
export const factions: Registry<unknown> = {},
  encounters: Registry<unknown> = {};
export type Effect =
  | "gather"
  | "stride"
  | "yield"
  | "carry"
  | "pace"
  | "training"
  | "beds"
  | "range";
export type Requirements = {
  needs?: string[];
  effort?: number;
  deliveries?: number;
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
  group: "Skills" | "Equipment" | "Settlement";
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
export const equipment: Registry<Upgrade> = {
  tools: {
    name: "Iron tools",
    group: "Equipment",
    needs: ["shed"],
    price: { wood: 96, stone: 84 },
    effect: "yield",
    value: 1,
    description: "Gather two units per stroke.",
  },
  satchel: {
    name: "Leather pack",
    group: "Equipment",
    price: { food: 75, wood: 70 },
    effect: "carry",
    value: 10,
    description: "Carry ten extra goods.",
  },
};
export const upgrades: Registry<Upgrade> = {
  ...skills,
  ...equipment,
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
    price: { wood: 55, stone: 24 },
    radius: 1,
    beds: 0,
    description: "Unload close to your gathering grounds to shorten trips.",
    upgrade: {
      price: { wood: 80, stone: 70 },
      effect: "range",
      value: 2,
      text: "Expand the unloading radius by two tiles.",
    },
  },
  hall: {
    name: "Guild hall",
    model: "hall",
    needs: ["home+", "shed"],
    effort: 680,
    price: { wood: 220, stone: 130, food: 100 },
    radius: 1.5,
    beds: 0,
    description:
      "Hire hands here. Short trips to nearby forests and outcrops increase deliveries.",
    upgrade: {
      deliveries: 80,
      expeditions: 2,
      price: { wood: 320, stone: 200, food: 170 },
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
    character: string;
    training: Goods;
    kit: Goods;
    workFactor: number;
  }
> = {
  forester: {
    name: "Forester",
    price: { wood: 240, food: 255, stone: 145 },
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
    workFactor: 1.15,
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
  needs: ["tools", "satchel", "home+"],
  effort: 590,
  price: { food: 145, stone: 90, wood: 125 },
  supplies: { food: 14, wood: 6 },
  upgrade: { food: 180, wood: 210, stone: 110 },
  speed: 3,
  counts: [3, 4],
  color: 0x13855a,
};
