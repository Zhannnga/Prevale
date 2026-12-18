import { civicRules } from "./undertakings";
import { expansionSites } from "./expansion";
import { regionalSites } from "./regions";
import { companions, frontierSites } from "./frontier";
import type { Metric } from "./development";
export type Benefit =
  | "roads"
  | "recovery"
  | "bridge"
  | "relay"
  | "travel"
  | "surveyPace"
  | "rooms"
  | "market"
  | "load"
  | "workplaces";
import type { Goods, Registry, Requirements } from "./content";

// The discovery gate controls when a goal can be shown. The objective uses
// only actions the player can already perform when the goal is shown.
type Project = Requirements & {
  name: string;
  task: string;
  effect: string;
  price: Goods;
  progress: Metric;
  grants?: Partial<Record<Benefit, number>>;
  target: number;
};
export const projects: Registry<Project> = {
  commons: {
    grants: { recovery: 0.25 },
    name: "Common ground",
    task: "Gather from different sites",
    progress: "variety",
    target: 5,
    price: { wood: 18, food: 10 },
    effect:
      "Let the land rest between harvests. Trees and fruit bushes grow back 25% faster.",
  },
  ferry: {
    grants: { bridge: 1 },
    name: "River works",
    needs: ["shed"],
    task: "Upgrade two different kinds of gathering tool",
    progress: "craft",
    target: 2,
    price: { stone: 38, wood: 48 },
    effect:
      "Stand at the water’s edge and choose Footbridge in Build. Cross surveyed water one span at a time.",
  },
  relay: {
    grants: { relay: 1 },
    name: "Pack relay",
    needs: ["basket", "shed"],
    task: "Learn personal skills",
    progress: "skills",
    target: 2,
    price: { food: 42, wood: 36 },
    effect:
      "Far from home with a heavy pack? Choose Send pack to pay in food and send everything to storage.",
  },
  trail: {
    grants: { travel: 1, surveyPace: 0.15 },
    name: "Wayfarers’ compact",
    expeditions: 1,
    task: "Complete expeditions",
    progress: "survey",
    target: 4,
    price: { wood: 70, food: 55 },
    effect:
      "Your explorer travels 15% faster. Once they return, empty your pack and pay food in the journal to travel between home and a post.",
  },
  quarters: {
    grants: { rooms: 1 },
    name: "Shared quarters",
    needs: ["shed+", "hall"],
    deliveries: 1,
    task: "Train a worker",
    progress: "crew",
    target: 1,
    price: { wood: 72, food: 35 },
    effect:
      "A spare bed lets you hire one more worker wherever there’s a free workstation.",
  },
  fair: {
    grants: { market: 1 },
    name: "Market charter",
    deliveries: 1,
    needs: ["hall"],
    task: "Receive goods from workers",
    progress: "service",
    target: 48,
    price: { wood: 98, stone: 52, food: 45 },
    effect:
      "Trade spare goods for what you need in the journal at home. Every 24 goods your workers deliver earn one trade.",
  },
  guild: {
    name: "Master builders",
    needs: ["hall+"],
    expeditions: 2,
    task: "Visit surveyed sites and choose what to do there",
    progress: "resolve",
    target: 4,
    price: { wood: 190, stone: 140, food: 110 },
    effect:
      "Your builders can now put up a workplace with a bed for a worker. Find it in Build.",
  },
  festival: {
    grants: { load: 2 },
    name: "Harvest fair",
    needs: ["fair", "trail"],
    task: "Trade at the market",
    progress: "trade",
    target: 5,
    price: { food: 160, wood: 110, stone: 65 },
    effect:
      "After the fair, each worker can carry two extra goods on every trip.",
  },
  supplyGuild: {
    name: "Guild orders",
    needs: ["hall"],
    routes: [
      { minimum: { industry: 2 } },
      { minimum: { industry: 1, friends: 1 } },
    ],
    progress: "industry",
    target: 1,
    task: "Establish a production chain",
    price: { wood: 72, food: 42, stone: 46 },
    effect:
      "Friendly communities will accept finished goods in return for supplies. Each delivery uses an existing trade order.",
  },
  exchange: {
    name: "Common weights",
    task: "Earn the friendship of two communities",
    progress: "friends",
    target: 2,
    minimum: { pacts: 1 },
    needs: ["charter"],
    price: { wood: 90, stone: 72, food: 55 },
    effect:
      "Merchants renew orders after two expeditions instead of three. Carry papers between friends to turn their camps into delivery posts.",
  },
  roads: {
    name: "Road council",
    task: "Develop companions",
    progress: "masters",
    target: 2,
    stage: "town",
    needs: ["trail"],
    minimum: { records: 3 },
    price: { stone: 180, wood: 200, food: 165 },
    effect:
      "Skip the trip home. Once your explorer returns, travel straight from post to post with an empty pack.",
    grants: { roads: 1 },
  },
  charter: {
    grants: { workplaces: 1 },
    name: "Town charter",
    needs: ["guild"],
    routes: [
      { needs: ["festival"] },
      { achievement: "craftsmanship", needs: ["paths", "quarters"] },
    ],
    task: "Train workers",
    progress: "crew",
    target: 2,
    price: { wood: 240, food: 190, stone: 210 },
    effect:
      "Your settlement becomes a town. Each workplace gains a bed and a workstation, including those you build later.",
  },
};
export const field = {
  reach: 1.6,
  bridge: { wood: 16, stone: 6 },
  relay: { food: 3 },
  travel: { food: 5 },

  tradeSize: 32,
  tradeBatch: 5,
  tradeReturn: 18,
  service: 24,
};
export type Choice = Requirements & {
  seal?: boolean;
  next?: string;
  path?: boolean;
  description?: string;
  surround?: boolean;
  meet?: string;
  record?: boolean;
  name: string;
  cost: Goods;
  grant?: Goods;
  plant?: string;
  post?: boolean;
};
export type Landmark = (
  { once: true; rarity: { chance: number; limit: number } } | { once?: false }
) & {
  regional?: boolean;
  expansion?: boolean;
  district?: string;
  terrain?: string;
  appears?: Requirements;
  shape?: "hamlet" | "tent" | "arch" | "cart" | "thorns" | "dial";
  name: string;
  story: string;
  color: number;
  blocked?: boolean;
  choices: Registry<Choice>;
};
export const landmarks: Registry<Landmark> = {
  ...frontierSites,
  ...regionalSites,
  ...expansionSites,
  orchard: {
    name: "Wild orchard",
    terrain: "food",
    story: "An old orchard has survived beneath the brambles.",
    color: 0xc24323,
    choices: {
      pick: { name: "Pick the fruit · 18 food", cost: {}, grant: { food: 18 } },
      prune: {
        name: "Tend a renewable fruit plot",
        needs: ["sickle"],
        cost: { wood: 12, stone: 5 },
        plant: "food",
      },
    },
  },
  tower: {
    name: "Fallen waypost",
    story: "The beams can be salvaged or rebuilt as a field drop-off.",
    color: 0x3176bc,
    choices: {
      salvage: { name: "Salvage · 14 timber", cost: {}, grant: { wood: 14 } },
      post: {
        name: "Restore the post",
        cost: { wood: 42, stone: 24 },
        post: true,
      },
    },
  },
  slide: {
    blocked: true,
    name: "Rockfall",
    terrain: "stone",
    story: "Loose boulders bar this trail. Work from an adjacent tile.",
    color: 0xd98420,
    choices: {
      break: {
        name: "Clear and reclaim 15 stone",
        cost: { food: 6 },
        grant: { stone: 15 },
      },
      quarry: {
        name: "Open a renewable outcrop",
        needs: ["bronzePick"],
        cost: { wood: 20, food: 12 },
        plant: "stone",
      },
    },
  },
  grove: {
    name: "Coppice",
    terrain: "wood",
    story: "An abandoned woodland plot lies under the moss.",
    color: 0x338150,
    choices: {
      logs: {
        name: "Collect fallen logs · 16 timber",
        cost: {},
        grant: { wood: 16 },
      },
      tend: {
        name: "Restore a renewable woodlot",
        needs: ["broadAxe"],
        cost: { stone: 10, food: 12 },
        plant: "wood",
      },
    },
  },
};

// Visibility and credit are separate. A player who satisfies a goal out of
// order gets credit immediately. Only open branches are offered as guidance.
export const milestones: Registry<{
  name: string;
  task: string;
  metric: Metric;
  target: number;
  show?: Requirements;
  page?: string;
}> = {
  commission: {
    name: "Goods beyond the gates",
    task: "Complete Guild orders after running two production chains or one with a friend",
    metric: "guildOrders",
    target: 1,
    show: { needs: ["charter"] },
  },
  publicTrust: {
    name: "A city at work",
    task: "Finish civic undertakings",
    metric: "works",
    target: civicRules.works,
    show: { stage: "city" },
  },
  lights: {
    name: "An answering light",
    task: "Light watchfires with different friends",
    metric: "fires",
    target: civicRules.fires,
    show: { stage: "league" },
  },
  founding: {
    name: "The founding of Prevale",
    task: "Carry the flame and speak a vow at home",
    metric: "legacy",
    target: 1,
    show: { stage: "concord" },
  },
  workshops: {
    name: "Hands at work",
    task: "Establish two production chains",
    metric: "industry",
    target: 2,
    show: { minimum: { industry: 1 } },
    page: "settlement",
  },
  network: {
    name: "Open roads",
    task: "Connect communities by carrying guild papers",
    metric: "linked",
    target: 2,
    show: { needs: ["exchange"] },
  },
  envoy: {
    name: "Good neighbours",
    task: "Earn two marks of trust with a community",
    metric: "friends",
    target: 1,
    show: { minimum: { neighbours: 1 } },
  },
  accord: {
    name: "A wider world",
    task: "Sign a regional pact",
    metric: "pacts",
    target: 1,
    show: { minimum: { friends: 1 } },
  },
  welcome: {
    name: "A place by the fire",
    task: "Recruit a companion",
    metric: "recruits",
    target: 1,
    show: { minimum: { contacts: 1 } },
    page: "company",
  },
  teaching: {
    name: "Shared expertise",
    task: "Develop a companion",
    metric: "masters",
    target: 1,
    show: { minimum: { recruits: 1 } },
    page: "company",
  },
  adviser: {
    name: "A trusted voice",
    task: "Appoint an adviser at home",
    metric: "appointed",
    target: 1,
    show: { minimum: { masters: 1 } },
    page: "company",
  },
  archive: {
    name: "The old roads",
    task: "Follow the trail on new expeditions and recover records",
    metric: "records",
    target: 3,
    show: { minimum: { records: 1 } },
  },
  tools: {
    name: "Tools of the trade",
    task: "Improve a gathering tool",
    metric: "craft",
    target: 1,
    page: "gear",
  },
  learner: {
    name: "First lesson",
    task: "Learn a personal skill",
    metric: "skills",
    target: 1,
    page: "upgrade",
  },
  builder: {
    name: "New foundations",
    task: "Construct a new type of building",
    metric: "buildings",
    target: 1,
    page: "build",
  },
  upkeep: {
    name: "Room to grow",
    task: "Improve a building",
    metric: "improvements",
    target: 1,
    page: "settlement",
  },
  publicWorks: {
    name: "Common purpose",
    task: "Complete a settlement project",
    metric: "projects",
    target: 1,
  },
  provisioned: {
    name: "Well supplied",
    task: "Craft equipment improvements",
    metric: "kit",
    target: 5,
    show: { achievement: "tools" },
    page: "gear",
  },
  staffed: {
    name: "Helping hands",
    task: "Recruit a resource worker",
    metric: "workers",
    target: 1,
    show: { needs: ["home+"], achievement: "tools" },
    page: "crew",
  },
  deliveries: {
    name: "Steady supply",
    task: "Receive goods from workers",
    metric: "service",
    target: 48,
    show: { achievement: "staffed" },
    page: "crew",
  },
  survey: {
    name: "Farther afield",
    task: "Complete expeditions",
    metric: "survey",
    target: 2,
    show: { expeditions: 1 },
    page: "crew",
  },
  stewardship: {
    name: "Stewardship",
    task: "Complete settlement projects",
    metric: "projects",
    target: 3,
    show: { achievement: "publicWorks" },
  },
  craftsmanship: {
    name: "Practised hands",
    task: "Learn personal skills",
    metric: "skills",
    target: 4,
    show: { achievement: "learner" },
    page: "upgrade",
  },
  fieldwork: {
    name: "Fieldwork",
    task: "Resolve surveyed sites",
    metric: "resolve",
    target: 4,
    show: { minimum: { discoveries: 1 } },
  },
  mentor: {
    name: "Mentorship",
    task: "Train workers",
    metric: "crew",
    target: 2,
    show: { achievement: "staffed" },
    page: "crew",
  },
  prepared: {
    name: "Well equipped",
    task: "Equip a trained worker",
    metric: "outfitted",
    target: 1,
    show: { minimum: { crew: 1 } },
    page: "crew",
  },
  crossing: {
    name: "Across the water",
    task: "Build a crossing",
    metric: "bridges",
    target: 1,
    show: { needs: ["ferry"] },
    page: "build",
  },
  exchange: {
    name: "Fair dealings",
    task: "Complete market exchanges",
    metric: "trade",
    target: 5,
    show: { needs: ["fair"] },
  },
  township: {
    name: "Township",
    task: "Complete the town charter",
    metric: "charter",
    target: 1,
    show: projects.charter,
  },
};
// Keep enough unique harvest locations for all current objectives.
export const workHistoryLimit = Math.max(
  ...Object.values(projects)
    .filter((p) => p.progress === "variety")
    .map((p) => p.target),
  ...[
    ...Object.values(milestones),
    ...Object.values(companions).flatMap((c) => [
      c.join,
      c.hospitality,
      c.develop,
    ]),
  ]
    .filter((goal) => goal.metric === "variety")
    .map((goal) => goal.target),
);
export const stages: {
  id: string;
  name: string;
  goals: string[];
  required: number;
  storage: number;
}[] = [
  { id: "home", name: "Homestead", goals: [], required: 0, storage: 0 },
  {
    id: "hamlet",
    name: "Hamlet",
    goals: ["tools", "learner", "builder", "upkeep", "publicWorks"],
    required: 3,
    storage: 40,
  },
  {
    id: "village",
    name: "Village",
    goals: [
      "provisioned",
      "deliveries",
      "survey",
      "stewardship",
      "craftsmanship",
    ],
    required: 3,
    storage: 90,
  },
  { id: "town", name: "Town", goals: ["township"], required: 1, storage: 150 },
  {
    id: "city",
    name: "Free city",
    goals: ["township", "commission", "teaching", "accord"],
    required: 4,
    storage: 210,
  },
  {
    id: "league",
    name: "League of valleys",
    goals: ["publicTrust"],
    required: 1,
    storage: 260,
  },
  {
    id: "concord",
    name: "Concord",
    goals: ["lights"],
    required: 1,
    storage: 310,
  },
  {
    id: "realm",
    name: "Prevale",
    goals: ["founding"],
    required: 1,
    storage: 370,
  },
];
