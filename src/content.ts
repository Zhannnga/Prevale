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
  workerWork: 6,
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
export type Effect = "yield" | "carry" | "pace" | "training" | "beds" | "range";
type Recipe = {
  name: string;
  price: Goods;
  needs?: string[];
  effort?: number;
  description: string;
};
export const upgrades: Registry<
  Recipe & { effect: Effect; value: number; group: string }
> = {
  tools: {
    name: "Iron tools",
    group: "Personal",
    price: { wood: 44, stone: 34 },
    effect: "yield",
    value: 1,
    description: "Gather two units per stroke.",
  },
  satchel: {
    name: "Leather pack",
    group: "Personal",
    price: { food: 30, wood: 32 },
    effect: "carry",
    value: 10,
    description: "Carry ten extra goods.",
  },
  paths: {
    name: "Trail craft",
    group: "Settlement",
    price: { wood: 154, stone: 92, food: 75 },
    needs: ["satchel"],
    effect: "pace",
    value: 0.25,
    description: "Everyone travels 25% faster.",
  },
  training: {
    name: "Apprenticeship",
    group: "Settlement",
    price: { food: 185, wood: 170, stone: 90 },
    needs: ["hall"],
    effect: "training",
    value: 0.5,
    description: "All hands work 50% faster.",
  },
};
export const buildings: Registry<
  Recipe & {
    model: string;
    radius: number;
    beds: number;
    upgrade: { price: Goods; effect: Effect; value: number; text: string };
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
    needs: ["home+", "tools", "shed"],
    effort: 780,
    price: { wood: 220, stone: 130, food: 100 },
    radius: 1.5,
    beds: 0,
    description:
      "Hire hands here. Short trips to nearby forests and outcrops increase deliveries.",
    upgrade: {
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
  }
> = {
  forester: {
    name: "Forester",
    price: { wood: 340, food: 360, stone: 200 },
    resource: "wood",
    station: "hall",
    character: "hand",
    description: "Hauls local timber.",
    training: { food: 120, stone: 80 },
  },
  mason: {
    name: "Stoneworker",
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
