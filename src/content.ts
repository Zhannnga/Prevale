import type { Metric } from "./development";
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
  work: 2.1,
  workerWork: 2.36,
  workerRest: 1.6,
  workerStorage: 240,
  hallEffort: 640,
  trainedRate: 0.35,
  extraLoad: 3,
  haulingPace: 0.3,
  maxPack: 40,
  maxYield: 2,
  maxGather: 0.2,
  maxStride: 0.18,
  stationSlots: [1, 3],
  load: 6,
  search: 10,
  sourceCandidates: 4,
  workerPlansPerTick: 3,
  workerRouteLimit: 20,
  workerHireRouteLimit: 14,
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
  start?: number;
  tool?: string;
  fixedLot?: boolean;
}> = {
  ore: {
    label: "Bog ore",
    model: "ore",
    color: "#a25841",
    tool: "stone",
    fixedLot: true,
  },
  clay: {
    label: "Clay",
    model: "clay",
    color: "#b97a5e",
    tool: "stone",
    fixedLot: true,
  },
  iron: { label: "Bar iron", model: "bar", color: "#7894a1" },
  brick: { label: "Fired brick", model: "brick", color: "#c06a40" },
  wood: { label: "Timber", model: "pine", color: "#a45b32", start: 3 },
  stone: { label: "Stone", model: "rock", color: "#758291", start: 1 },
  food: { label: "Food", model: "berry", color: "#b74336", start: 2 },
};
export const biomes: Registry<{ colors: number[]; density: number }> = {
  meadow: { colors: [0xb5d969, 0xbdda68, 0xb1d265, 0xb7d969], density: 0.16 },
  grove: { colors: [0x95c357, 0xa2cb60, 0x9dc759], density: 0.48 },
};
export const characters: Registry<{ color: number }> = {
  artisan: { color: 0x487d66 },
  prospector: { color: 0xa2794d },
  hero: { color: 0x2365ad },
  hand: { color: 0xae482a },
};
export const factions: Registry<unknown> = {};
export type Effect =
  | "unload"
  | "tending"
  | "localLore"
  | "roadStep"
  | "homeward"
  | "portage"
  | "innTrade"
  | "prospect"
  | "gather"
  | "stride"
  | "carry"
  | "pace"
  | "training"
  | "beds"
  | "range";
export type Requirements = {
  companion?: string;
  master?: string;
  needs?: string[];
  achievement?: string;
  stage?: string;
  routes?: Requirements[];
  minimum?: Partial<Record<Metric, number>>;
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
  rhythm3: {
    name: "Steady hands III",
    needs: ["rhythm2"],
    stage: "village",
    effect: "gather",
    value: 0.04,
    price: { wood: 70, stone: 56 },
    group: "Skills",
    description: "+4% base gathering speed.",
  },
  stride3: {
    name: "Sure footing III",
    needs: ["stride2"],
    stage: "village",
    effect: "stride",
    value: 0.02,
    price: { food: 58, stone: 36 },
    group: "Skills",
    description: "+2% base walking speed.",
  },
  packing3: {
    name: "Load balance III",
    needs: ["packing2"],
    stage: "village",
    effect: "unload",
    value: 0.65,
    price: { wood: 66, food: 48 },
    group: "Skills",
    description: "Drop off goods from farther away as you pass buildings.",
  },
  tending: {
    name: "Careful tending",
    needs: ["rhythm3"],
    stage: "town",
    effect: "tending",
    value: 1,
    price: { wood: 74, food: 60 },
    group: "Skills",
    description: "Gain an extra focus per swing on planted food and timber.",
  },
  localLore: {
    name: "Local lore",
    needs: ["rhythm3"],
    stage: "city",
    effect: "localLore",
    value: 1,
    price: { stone: 84, food: 62 },
    group: "Skills",
    description:
      "A focused strike takes one more good from a region’s specialty, if it lasts.",
  },
  roadStep: {
    name: "Road stride",
    needs: ["stride3"],
    stage: "town",
    effect: "roadStep",
    value: 0.12,
    price: { stone: 76, food: 54 },
    group: "Skills",
    description: "Walk 12% faster on paths and paving.",
  },
  homeward: {
    name: "Homeward",
    needs: ["stride3", "trail", "inn"],
    stage: "city",
    effect: "homeward",
    value: 1,
    price: { wood: 86, food: 68 },
    group: "Skills",
    description: "Take the post road home from an inn for the usual fare.",
  },
  portage: {
    name: "Light freight",
    needs: ["packing3", "trail"],
    stage: "town",
    effect: "portage",
    value: 6,
    price: { wood: 72, stone: 60 },
    group: "Skills",
    description: "Take up to six goods on the post roads.",
  },
  innTrade: {
    name: "Travelling seller",
    needs: ["packing3", "fair", "inn"],
    stage: "city",
    effect: "innTrade",
    value: 1,
    price: { wood: 82, food: 65 },
    group: "Skills",
    description: "Use your market trades at any inn.",
  },
};
export type Item = Requirements & {
  name: string;
  price: Goods;
  seconds?: number;
  yield?: number;
  capacity?: number;
};
// Compare rates as yield per stroke divided by stroke duration. The two
// middle purchases split the previous jump to a double harvest.
const cutting = [
  { seconds: balance.work },
  { seconds: 1.4 },
  { seconds: 1.14 },
  { seconds: 1.85, yield: 2, needs: ["shed"] },
  {
    seconds: 1.54,
    yield: 2,
    needs: ["shed+", "hall"],
    deliveries: 60,
    expeditions: 2,
  },
];
export const equipment: Registry<Item> = {
  stoneAxe: { name: "Flint axe", price: {}, ...cutting[0] },
  broadAxe: {
    name: "Bronze axe",
    price: { wood: 38, stone: 25 },
    ...cutting[1],
  },
  socketAxe: {
    name: "Socketed axe",
    price: { wood: 36, stone: 32 },
    ...cutting[2],
  },
  ironAxe: { name: "Iron axe", price: { wood: 48, stone: 40 }, ...cutting[3] },
  steelAxe: {
    name: "Steel felling axe",
    price: { wood: 96, stone: 78, food: 32 },
    ...cutting[4],
  },
  stonePick: { name: "Stone pick", price: {}, ...cutting[0] },
  bronzePick: {
    name: "Bronze pick",
    price: { wood: 34, stone: 30 },
    ...cutting[1],
  },
  socketPick: {
    name: "Socketed pick",
    price: { wood: 30, stone: 38 },
    ...cutting[2],
  },
  ironPick: {
    name: "Iron pick",
    price: { wood: 52, stone: 38 },
    ...cutting[3],
  },
  steelPick: {
    name: "Steel quarry pick",
    price: { wood: 85, stone: 94, food: 30 },
    ...cutting[4],
  },
  hook: { name: "Flint hook", price: {}, ...cutting[0] },
  sickle: {
    name: "Bronze sickle",
    price: { food: 36, wood: 28 },
    ...cutting[1],
  },
  socketHook: {
    name: "Socketed billhook",
    price: { food: 38, stone: 26 },
    ...cutting[2],
  },
  ironSickle: {
    name: "Iron sickle",
    price: { food: 50, stone: 36 },
    ...cutting[3],
  },
  steelSickle: {
    name: "Steel reaping hook",
    price: { food: 90, stone: 68, wood: 40 },
    ...cutting[4],
  },
  pouch: { name: "Cloth bag", price: {}, capacity: balance.pack },
  basket: { name: "Wicker pack", price: { wood: 45, food: 27 }, capacity: 16 },
  satchel: {
    name: "Leather pack",
    price: { food: 52, wood: 54 },
    capacity: 22,
  },
  roll: {
    name: "Traveller’s roll",
    needs: ["home+"],
    price: { wood: 70, food: 52, stone: 25 },
    capacity: 26,
  },
  frame: {
    name: "Framed pack",
    needs: ["shed+"],
    deliveries: 40,
    expeditions: 1,
    price: { wood: 92, food: 72, stone: 50 },
    capacity: 30,
  },
  pannier: {
    name: "Braced panniers",
    needs: ["hall+"],
    deliveries: 240,
    expeditions: 4,
    price: { wood: 132, food: 90, stone: 80 },
    capacity: 36,
  },
};
export const lines: Registry<string[]> = {
  wood: ["stoneAxe", "broadAxe", "socketAxe", "ironAxe", "steelAxe"],
  stone: ["stonePick", "bronzePick", "socketPick", "ironPick", "steelPick"],
  food: ["hook", "sickle", "socketHook", "ironSickle", "steelSickle"],
  pack: ["pouch", "basket", "satchel", "roll", "frame", "pannier"],
};
export const finishes = [
  0x89847b, 0xd58b3d, 0xb47a35, 0x98a7b1, 0x486782, 0xe3bd70,
];
export const hides = [
  0xb39868, 0xd8a04e, 0x954522, 0x536944, 0x663a25, 0x793632,
];
export const upgrades: Registry<Upgrade> = {
  ...skills,
  surveyHammer: {
    name: "Survey hammer",
    description:
      "Find a deposit whenever a survey leaves clear ground in a suitable district. Gather it with your pick.",
    group: "Settlement",
    needs: ["forge"],
    minimum: { industry: 1 },
    price: { iron: 8, wood: 12, food: 12 },
    effect: "prospect",
    value: 1,
  },

  paths: {
    name: "Trail craft",
    group: "Settlement",
    price: { wood: 154, stone: 92, food: 75 },
    needs: ["satchel", "shed"],
    effect: "pace",
    value: 0.25,
    description: "Clear the trails so everyone travels 25% faster.",
  },
  training: {
    name: "Apprenticeship",
    group: "Settlement",
    price: { food: 185, wood: 170, stone: 90 },
    needs: ["hall"],
    deliveries: 36,
    effect: "training",
    value: 0.25,
    description:
      "Teach your workers better techniques. They gather 25% faster between trips.",
  },
};
export const buildingRules = {
  height: 1.46,
  refund: 0.75,
  demolitionRefund: 0.5,
  relocationFraction: 0.1,
  stairTime: 0.72,
  pathPace: 0.22,
  pavingPace: 0.35,
  storage: 18,
  chests: 4,
  innRadius: [5, 8],
  innRest: 0.6,
  innPace: 0.25,
};
type Part = Requirements & {
  name: string;
  slot: "base" | "edge" | "prop" | "roof";
  cost: Goods;
  ground?: boolean;
  upper?: boolean;
  freestanding?: boolean;
  solid?: boolean;
  stone?: boolean;
};
export const parts: Registry<Part> = {
  foundation: {
    name: "Foundation",
    slot: "base",
    ground: true,
    freestanding: true,
    cost: { wood: 4 },
  },
  wall: { name: "Timber wall", slot: "edge", solid: true, cost: { wood: 3 } },
  window: { name: "Window", slot: "edge", solid: true, cost: { wood: 4 } },
  door: { name: "Doorway", slot: "edge", cost: { wood: 4 } },
  roof: { name: "Thatch", slot: "roof", cost: { wood: 4 } },
  stairs: { name: "Stairs", slot: "prop", ground: true, cost: { wood: 9 } },
  floor: { name: "Upper floor", slot: "base", upper: true, cost: { wood: 4 } },
  fence: {
    name: "Fence",
    freestanding: true,
    slot: "edge",
    solid: true,
    cost: { wood: 2 },
  },
  paving: {
    name: "Brick paving",
    slot: "base",
    ground: true,
    freestanding: true,
    needs: ["kiln+"],
    cost: { brick: 2 },
  },
  path: {
    name: "Path",
    freestanding: true,
    slot: "base",
    ground: true,
    cost: { stone: 2 },
  },
  bench: { name: "Bench", slot: "prop", cost: { wood: 3 } },
  planter: {
    name: "Flowers",
    freestanding: true,
    slot: "prop",
    cost: { wood: 2, food: 1 },
  },
  chest: {
    name: "Chest",
    slot: "prop",
    needs: ["shed"],
    cost: { wood: 14, stone: 6 },
  },
  masonry: {
    name: "Stone wall",
    slot: "edge",
    stone: true,
    solid: true,
    needs: ["shed"],
    cost: { stone: 4 },
  },
  slate: {
    name: "Slate roof",
    slot: "roof",
    stone: true,
    needs: ["hall"],
    cost: { stone: 5, wood: 2 },
  },
};

export const industryRules = {
  entry: {
    needs: ["hall"],
    routes: [{ needs: ["charter"] }, { expeditions: 12, minimum: { crew: 2 } }],
  } as Requirements,
  reserve: { wood: 28, stone: 24, food: 24 } as Goods,
  depositChance: 0.44,
  kitChance: 1,
  tradeLot: 9,
  localLimit: 60,
  preparationSeconds: 24,
};
type RecipeBatch = Requirements & {
  name: string;
  station: string;
  cost: Goods;
  output: Goods;
  seconds: number;
  automated?: boolean;
  local?: boolean;
  efficient?: boolean;
};
export const recipes: Registry<RecipeBatch> = {
  assay: {
    name: "Assay with the quarry keeper",
    station: "forge",
    companion: "edric",
    cost: { stone: 6, food: 2 },
    output: { ore: 4 },
    seconds: 0,
  },
  sortOre: {
    name: "Sort ore from quarried stone",
    station: "forge",
    cost: { stone: 9, food: 2 },
    output: { ore: 4 },
    seconds: 0,
  },
  smelt: {
    name: "Smelt iron",
    station: "forge",
    cost: { ore: 4, wood: 4 },
    output: { iron: 3 },
    seconds: 18,
    automated: true,
  },
  bankedFire: {
    name: "Smelt with a banked fire",
    station: "forge",
    needs: ["forge+"],
    cost: { ore: 4, wood: 2 },
    output: { iron: 3 },
    seconds: 25,
    automated: true,
    efficient: true,
  },
  washClay: {
    name: "Wash clay from local earth",
    station: "kiln",
    cost: { stone: 5, food: 4 },
    output: { clay: 5 },
    seconds: 0,
  },
  fireBrick: {
    name: "Fire bricks",
    station: "kiln",
    cost: { clay: 5, wood: 3 },
    output: { brick: 4 },
    seconds: 15,
    automated: true,
  },
  stackKiln: {
    name: "Stack a slow firing",
    station: "kiln",
    needs: ["kiln+"],
    cost: { clay: 5, wood: 1 },
    output: { brick: 4 },
    seconds: 22,
    automated: true,
    efficient: true,
  },
};
// A trained artisan can prepare one local lot and finish it in the same
// shift. Derive the bill from the same recipes used at the workbench.
for (const [id, name, prep, finish] of [
  ["localIron", "Sort stone and smelt iron", "sortOre", "smelt"],
  ["localBrick", "Wash earth and fire bricks", "washClay", "fireBrick"],
  ["assayedIron", "Assay and smelt with the quarry keeper", "assay", "smelt"],
]) {
  const start = recipes[prep],
    end = recipes[finish];
  const cost = { ...start.cost };
  for (const [r, n] of Object.entries(end.cost)) {
    if (start.output[r] === n) continue;
    cost[r] = (cost[r] ?? 0) + n;
  }
  recipes[id] = {
    ...end,
    name,
    cost,
    local: true,
    companion: start.companion,
    seconds: end.seconds + industryRules.preparationSeconds,
  };
}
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
  forge: {
    ...industryRules.entry,
    name: "Bloomery",
    model: "forge",
    radius: 0.75,
    beds: 1,
    price: { wood: 94, stone: 68, food: 38 },
    description:
      "Sort local stone for ore, then smelt it with timber. A smelter keeps the furnace working while you explore.",
    upgrade: {
      price: { brick: 16, wood: 42, stone: 32 },
      effect: "beds",
      value: 1,
      text: "Add a bed and unlock fuel-saving smelting.",
    },
  },
  kiln: {
    ...industryRules.entry,
    name: "Brick kiln",
    model: "kiln",
    radius: 0.75,
    beds: 1,
    price: { wood: 78, stone: 62, food: 42 },
    description:
      "Wash clay from local earth or bring it from abroad. Fire bricks by hand or recruit a kiln tender.",
    upgrade: {
      price: { iron: 12, wood: 34, stone: 25 },
      effect: "beds",
      value: 1,
      text: "Add a bed and unlock fuel-saving firing.",
    },
  },
  home: {
    name: "Farmhouse",
    model: "home",
    price: {},
    radius: 1.45,
    beds: 0,
    description:
      "Walk near a functional building to empty your backpack into shared settlement stock. Manual deposits can exceed the automatic stock target.",
    upgrade: {
      price: { wood: 72, stone: 46, food: 26 },
      effect: "beds",
      value: 1,
      text: "The spare room adds one bed. With an upgraded gathering tool, you can hire your first worker here.",
    },
  },
  shed: {
    name: "Storehouse",
    model: "shed",
    storage: [200, 480],
    price: { wood: 76, stone: 40 },
    radius: 1,
    beds: 0,
    description:
      "Raises the automatic stock target by 200 per resource. Build near a gathering spot to shorten your own trips. Manual deposits remain possible above the target.",
    upgrade: {
      price: { wood: 110, stone: 80 },
      effect: "range",
      value: 2.5,
      text: "The automatic stock allowance rises from 200 to 480 per resource. You can unload from 2.5 tiles farther away.",
    },
  },
  inn: {
    name: "Wayside inn",
    model: "inn",
    needs: ["hall", "trail"],
    price: { wood: 120, stone: 85, food: 80 },
    radius: 1.25,
    beds: 1,
    description: `Host guests here and give a worker a bed. Crews based within ${buildingRules.innRadius[0]} tiles rest ${Math.round((1 - buildingRules.innRest) * 100)}% less between trips.`,
    upgrade: {
      deliveries: 100,
      price: { wood: 130, food: 90, stone: 75 },
      effect: "beds",
      value: 1,
      text: `Add a second bed and serve crews within ${buildingRules.innRadius[1]} tiles. Expeditions from the inn travel ${buildingRules.innPace * 100}% faster.`,
    },
  },
  lodge: {
    name: "Woodland lodge",
    needs: ["guild"],
    price: { wood: 165, food: 80, stone: 110 },
    model: "shed",
    radius: 1,
    beds: 1,
    description:
      "Build among trees so your timber crew spends less time walking. A new lodge starts with one bed and one workstation.",
    upgrade: {
      price: { wood: 125, stone: 110 },
      effect: "beds",
      value: 1,
      text: "A new wing adds one bed and two workstations.",
    },
  },
  hall: {
    name: "Guild hall",
    model: "hall",
    needs: ["home+", "shed"],
    routes: [{ effort: balance.hallEffort }, { stage: "village" }],
    price: { wood: 165, stone: 95, food: 70 },
    radius: 1.5,
    beds: 0,
    description:
      "Hire workers here. A hall near trees and stone means shorter trips and more deliveries.",
    upgrade: {
      deliveries: 80,
      expeditions: 2,
      price: { wood: 240, stone: 150, food: 110 },
      effect: "beds",
      value: 2,
      text: "The new wing adds two beds and two workstations.",
    },
  },
};
export const workers: Registry<
  Recipe & {
    resource: string;
    station: string;
    otherStations?: string[];
    production?: string;
    character: string;
    training: Goods;
    kit: Goods;
    workFactor: number;
  }
> = {
  smelter: {
    name: "Smelter",
    resource: "iron",
    production: "smelt",
    station: "forge",
    character: "artisan",
    workFactor: 1,
    minimum: { industry: 1 },
    price: { wood: 64, food: 54, stone: 36 },
    training: { food: 48, wood: 32 },
    kit: { iron: 6, stone: 24 },
    description:
      "Smelts stored ore and timber. Pauses when it needs materials, must preserve the reserve or reaches its automatic output target.",
  },
  potter: {
    name: "Kiln tender",
    resource: "brick",
    production: "fireBrick",
    station: "kiln",
    character: "artisan",
    workFactor: 1,
    minimum: { industry: 1 },
    price: { wood: 53, food: 62, stone: 32 },
    training: { food: 46, wood: 30 },
    kit: { brick: 8, wood: 20 },
    description:
      "Fires stored clay and timber. Pauses when it needs materials, must preserve the reserve or reaches its automatic output target.",
  },
  prospector: {
    name: "Prospector",
    resource: "ore",
    station: "forge",
    character: "prospector",
    workFactor: 1.3,
    price: { wood: 72, food: 66, stone: 42 },
    training: { food: 48, wood: 33 },
    kit: { iron: 5, wood: 21 },
    description:
      "Collects ore from a reachable deposit near the bloomery. Build near a surveyed seam.",
  },
  clayDigger: {
    name: "Clay digger",
    resource: "clay",
    station: "kiln",
    character: "prospector",
    workFactor: 1.06,
    price: { wood: 65, food: 60, stone: 36 },
    training: { food: 50, wood: 25 },
    kit: { brick: 8, wood: 22 },
    description: "Collects clay from a reachable bank near the kiln.",
  },
  gleaner: {
    name: "Forager",
    needs: ["commons", "shed+"],
    expeditions: 2,
    deliveries: 48,
    price: { food: 135, wood: 185, stone: 125 },
    resource: "food",
    station: "shed",
    character: "hand",
    description: "Picks nearby fruit and brings it back to storage.",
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
    description: "Cuts nearby trees and brings the timber back.",
    training: { food: 120, stone: 80 },
    kit: { wood: 155, stone: 70, food: 95 },
    workFactor: 1.13,
  },
  mason: {
    name: "Stoneworker",
    needs: ["shed+"],
    deliveries: 60,
    expeditions: 1,
    kit: { wood: 140, stone: 100, food: 90 },
    workFactor: 1.12,
    price: { wood: 380, food: 310, stone: 210 },
    resource: "stone",
    station: "hall",
    character: "hand",
    description: "Quarries nearby outcrops and brings the stone back.",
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
  ore: { capacity: 22, recovery: 170 },
  clay: { capacity: 26, recovery: 130 },
  wood: { capacity: 30, recovery: 89 },
  stone: { capacity: 36, recovery: 126 },
  food: { capacity: 20, recovery: 58 },
};
// A household can take on one local hand before it can staff workplaces.
export const household = {
  profession: "forester",
  alternative: "gleaner",
  alternativeTool: "sickle",
  station: "home",
  needs: ["home+"],
  achievement: "tools",
  price: { wood: 48, food: 42, stone: 28 },
  workFactor: 1.28,
};
export const patches = [
  {
    detail: "More supplies",
    capacity: 1.25,
    recovery: 1,
    charge: 1,
    color: 0xffd363,
  },
  {
    detail: "Recovers faster",
    capacity: 1,
    recovery: 0.7,
    charge: 1,
    color: 0x99e7a2,
  },
  {
    detail: "Double focus",
    capacity: 1,
    recovery: 1,
    charge: 2,
    color: 0x90def0,
  },
];
export const harvest = {
  focus: 5,
  opening: 0.22,
  strike: 0.18,
  jitter: 0.3,
  stages: 3,
  approach: 1.04,
  workerReach: 0.84,
  door: 1.55,
  retry: 2,
};
export const survey = {
  needs: ["basket", "home+"],
  achievement: "tools",
  effort: 340,
  price: { food: 92, stone: 52, wood: 78 },
  supplies: { food: 14, wood: 6 },
  upgrade: { food: 180, wood: 210, stone: 110 },
  speed: 3,
  counts: [3, 4],
  color: 0x13855a,
};
