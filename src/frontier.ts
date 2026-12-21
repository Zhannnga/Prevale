// Frontier content is part of the chapter registry. Site descriptions are
// public on survey. Company records are private until a personal introduction.
import { newCompany } from "./expansion";
import type { Goods, Registry, Requirements } from "./content";
import type { Metric } from "./development";
import type { Landmark } from "./chapter";

type Contract = {
  task: string;
  metric: Metric;
  target: number;
  price: Goods;
};
export type Companion = {
  name: string;
  story: string;
  coat: number;
  trim: number;
  hair: number;
  dress: "brim" | "wreath" | "hood" | "apron" | "scarf" | "cap";
  specialty?: string;
  practiceTask?: string;
  join: Contract;
  hospitality: Contract;
  counsel?: {
    needs?: Requirements;
    hint?: string;
    service: "investigate" | "harvest" | "deliver";
    task: string;
    target: number;
    effect: string;
    policy: "maps" | "nurseries" | "caravans";
  };
  develop: Contract & { practice: number; effect: string };
};
export const companions: Registry<Companion> = {
  linn: {
    practiceTask: "Lead expeditions onto land with Linn",
    name: "Linn · Chart keeper",
    hospitality: {
      task: "Complete settlement projects",
      metric: "projects",
      target: 3,
      price: { food: 106, wood: 42, stone: 12 },
    },
    counsel: {
      service: "investigate",
      needs: { minimum: { surveyKit: 1 } },
      hint: "Get the survey kit in Workers before appointing Linn.",
      task: "Visit sites marked Guided in the journal and choose what to do there",
      target: 2,
      policy: "maps",
      effect:
        "With Linn as adviser, even ordinary expeditions find a site whenever they uncover clear ground.",
    },
    story:
      "“I grew up walking these ridges. Pick a spot along the fog and I’ll guide your explorer farther into the wilds.”",
    coat: 0x315890,
    trim: 0xeeb446,
    hair: 0x632b1f,
    dress: "brim",
    join: {
      task: "Visit surveyed sites and choose what to do there",
      metric: "resolve",
      target: 4,
      price: { food: 64, wood: 60, stone: 30 },
    },
    develop: {
      practice: 3,
      task: "Complete expeditions",
      metric: "survey",
      target: 14,
      price: { wood: 110, food: 95, stone: 52 },
      effect:
        "Linn learns to search a wider area and find a site wherever there’s clear new ground.",
    },
  },
  oswin: {
    practiceTask: "Plant fruit with Oswin",
    name: "Oswin · Groundskeeper",
    hospitality: {
      task: "Gather from different trees, bushes or outcrops",
      metric: "variety",
      target: 9,
      price: { food: 130, wood: 54, stone: 24 },
    },
    counsel: {
      service: "harvest",
      task: "Harvest food or timber from planted or restored plots",
      target: 32,
      policy: "nurseries",
      effect:
        "With Oswin as adviser, fruit and timber grow back twice as fast on plots you plant or restore.",
    },
    story:
      "“I saved a few cuttings from the flood. Give me a patch of ground near your workers and I’ll grow fruit for them to gather.”",
    coat: 0x32754b,
    trim: 0xd86e36,
    hair: 0xe3d4ae,
    dress: "wreath",
    join: {
      task: "Upgrade two different kinds of gathering tool",
      metric: "craft",
      target: 2,
      price: { wood: 65, stone: 55, food: 82 },
    },
    develop: {
      practice: 2,
      task: "Improve buildings",
      metric: "improvements",
      target: 2,
      price: { food: 105, wood: 125, stone: 85 },
      effect:
        "Oswin learns to grow timber and can tend six plots in all, up from three.",
    },
  },
  bren: {
    practiceTask: "Build posts with Bren",
    name: "Bren · Road warden",
    hospitality: {
      task: "Establish field posts",
      metric: "posts",
      target: 2,
      price: { food: 168, wood: 94, stone: 55 },
    },
    counsel: {
      service: "deliver",
      needs: { needs: ["fair"] },
      hint: "Open a market at home before appointing Bren.",
      task: "Carry goods to a post and walk up to unload",
      target: 24,
      policy: "caravans",
      effect:
        "With Bren as adviser, you can trade at any post. Every trade gives you four extra goods, even at home.",
    },
    story:
      "“I used to keep the passes open. I’ll build posts along your routes so you can unload miles from home.”",
    coat: 0x993d32,
    trim: 0x93bdc8,
    hair: 0x432f26,
    dress: "hood",
    join: {
      task: "Receive goods from workers",
      metric: "service",
      target: 120,
      price: { stone: 102, wood: 128, food: 75 },
    },
    develop: {
      practice: 2,
      task: "Train workers",
      metric: "crew",
      target: 2,
      price: { stone: 155, wood: 130, food: 125 },
      effect:
        "Bren learns to take you straight home from anywhere, even far from a post.",
    },
  },
};
Object.assign(companions, newCompany);
export type Technique = {
  owner: string;
  advanced?: boolean;
  name: string;
  description: string;
  cost: Goods;
} & (
  | { kind: "survey"; extra: number; search?: boolean; regionalGuide?: boolean }
  | { kind: "place"; plant?: string; limit?: number }
  | { kind: "return" }
);
export const techniques: Registry<Technique> = {
  bank: {
    owner: "mara",
    kind: "survey",
    extra: 1,
    regionalGuide: true,
    search: true,
    name: "Read the banks",
    description:
      "Search the surrounding land for a find. Maps one extra tile. Favours local characters and landmarks.",
    cost: { food: 23, wood: 11 },
  },
  windingBank: {
    owner: "mara",
    advanced: true,
    kind: "survey",
    extra: 3,
    search: true,
    regionalGuide: true,
    name: "Follow the river bends",
    description: "Map three extra tiles and favour local discoveries.",
    cost: { food: 33, wood: 12, stone: 5 },
  },
  quarry: {
    owner: "edric",
    advanced: true,
    kind: "place",
    plant: "stone",
    limit: 1,
    name: "Open a quarry",
    description: "Establish a renewable stone deposit on clear land.",
    cost: { wood: 42, food: 28 },
  },
  ridge: {
    owner: "linn",
    kind: "survey",
    extra: 2,
    name: "Trace a ridge",
    description:
      "Pick a foggy tile at the map’s edge. Linn leads your explorer straight ahead for up to two extra tiles. Water stops the party.",
    cost: { food: 20, wood: 10 },
  },
  search: {
    owner: "linn",
    advanced: true,
    kind: "survey",
    extra: 3,
    search: true,
    name: "Search the surrounds",
    description:
      "Linn searches the surrounding land, mapping up to three extra tiles. Any clear new ground guarantees a find.",
    cost: { food: 30, wood: 16, stone: 4 },
  },
  fruit: {
    owner: "oswin",
    kind: "place",
    plant: "food",
    name: "Plant fruit",
    description:
      "Plant a fruit bush. You and nearby workers can pick it again once it grows back.",
    cost: { wood: 32, stone: 22, food: 12 },
  },
  coppice: {
    owner: "oswin",
    advanced: true,
    kind: "place",
    plant: "wood",
    name: "Plant coppice",
    description:
      "Plant trees for timber. Cut them down and fresh shoots will grow back.",
    cost: { stone: 36, food: 38 },
  },
  wayhouse: {
    owner: "bren",
    kind: "place",
    name: "Raise a wayhouse",
    description:
      "Build a post. Walk up to it to send everything in your pack to storage.",
    cost: { wood: 68, stone: 45, food: 20 },
  },
  escort: {
    owner: "bren",
    advanced: true,
    kind: "return",
    name: "Guide home",
    description:
      "Bren takes you straight home. Empty your pack first and wait for your explorer to return.",
    cost: { food: 16, wood: 5 },
  },
};

export const frontier = {
  chance: 0.62,
  recent: 3,
  spacing: 3,
  companionSpacing: 2,
  region: 6,
  separation: 4,
  affinity: 0.28,
  regionalBias: 0.32,
  searchBonus: 0.16,
  commonAffinity: 2.4,
  councilPrice: { wood: 30, food: 38 },
  nurseryRate: 2,
  caravanGoods: 4,
  first: 2,
  plotLimit: 3,
  trainedLimit: 6,
  postLimit: 5,
};
export const frontierSites: Registry<Landmark> = {
  canvas: {
    name: "Wind-torn tent",
    story: "A light still burns under the torn canvas.",
    color: 0xeba139,
    shape: "tent",
    appears: { expeditions: 2 },
    rarity: { chance: 0.39, limit: 4 },
    terrain: "stone",
    once: true,
    choices: { visit: { name: "Share a fire", cost: {}, meet: "linn" } },
  },
  raft: {
    name: "Stranded handcart",
    story: "A wheel has sunk in the mud. Someone is calling for help.",
    color: 0x48945a,
    shape: "cart",
    terrain: "wood",
    appears: { expeditions: 2, minimum: { resolve: 1 } },
    rarity: { chance: 0.32, limit: 5 },
    once: true,
    choices: {
      visit: { name: "Help lift the cart", cost: { wood: 8 }, meet: "oswin" },
    },
  },
  shelter: {
    name: "Abandoned watch",
    story: "There are fresh footprints beneath the old arch.",
    color: 0x903723,
    shape: "arch",
    terrain: "stone",
    appears: { expeditions: 6, deliveries: 48, stage: "village" },
    rarity: { chance: 0.24, limit: 5 },
    once: true,
    choices: {
      visit: { name: "Answer the signal", cost: { food: 10 }, meet: "bren" },
    },
  },
  thorn: {
    name: "Thorn brake",
    story: "A living wall seals the trail. Work from the edge.",
    color: 0xa24875,
    shape: "thorns",
    blocked: true,
    terrain: "wood",
    appears: { expeditions: 4 },
    choices: {
      clear: {
        name: "Cut a passage · 12 timber",
        cost: { food: 4 },
        grant: { wood: 12 },
      },
      hedge: {
        name: "Weave a fruit hedge",
        companion: "oswin",
        plant: "food",
        cost: { stone: 10 },
      },
    },
  },
  den: {
    name: "Wolves at the storehouse",
    story:
      "A pack guards the stores. The trail stays open. Leave safely, bring provisions to draw the pack away or return with a trained worker or a companion.",
    terrain: "wood",
    shape: "cart",
    color: 0x923823,
    appears: { expeditions: 7, minimum: { resolve: 3 } },
    choices: {
      lure: {
        name: "Draw the pack away · recover 26 stone",
        cost: { food: 16 },
        grant: { stone: 26 },
      },
      watch: {
        name: "Organise a watch · secure a field post",
        cost: { wood: 32, food: 18 },
        routes: [{ minimum: { crew: 1 } }, { minimum: { recruits: 1 } }],
        post: true,
      },
      quiet: {
        name: "Recover supplies quietly · 30 food and 12 timber",
        cost: { stone: 8 },
        minimum: { outfitted: 1 },
        grant: { food: 30, wood: 12 },
      },
    },
  },
  convoy: {
    name: "Overturned wagon",
    story: "Only one load can be saved from the wreck.",
    color: 0x418593,
    shape: "cart",
    appears: { expeditions: 5 },
    choices: {
      tools: {
        name: "Recover masonry · 24 stone",
        cost: { wood: 5 },
        grant: { stone: 24 },
      },
      grain: { name: "Rescue grain · 26 food", cost: {}, grant: { food: 26 } },
      repair: {
        name: "Convert to a field depot",
        companion: "bren",
        cost: { stone: 16, wood: 26 },
        post: true,
      },
    },
  },
  ford: {
    name: "Flooded vault",
    story:
      "The stairwell is full of water. Bring two trained hands or a developed companion to direct the work.",
    color: 0x4a86b7,
    shape: "arch",
    terrain: "water",
    appears: { expeditions: 11, minimum: { resolve: 5, contacts: 1 } },
    rarity: { chance: 0.24, limit: 5 },
    once: true,
    choices: {
      drain: {
        name: "Drain the vault and copy the inscription",
        cost: { stone: 65, wood: 74, food: 38 },
        routes: [{ minimum: { crew: 2 } }, { minimum: { masters: 1 } }],
        record: true,
      },
    },
  },
  dial: {
    name: "Fractured sundial",
    story:
      "Develop a companion to interpret the markings. For a full reading, survey all four adjoining tiles.",
    color: 0xcc832c,
    shape: "dial",
    appears: { minimum: { records: 1 }, expeditions: 17 },
    terrain: "stone",
    rarity: { chance: 0.27, limit: 5 },
    once: true,
    choices: {
      align: {
        name: "Reconstruct the missing bearing",
        surround: true,
        cost: { stone: 114, food: 70, wood: 62 },
        minimum: { masters: 1 },
        record: true,
      },
      read: {
        name: "Read the shadows with Linn",
        companion: "linn",
        minimum: { masters: 1 },
        cost: { food: 85, wood: 35 },
        record: true,
      },
    },
  },
  gate: {
    name: "Hilltop refuge",
    story:
      "The bearing leads to an ancient way station. Establish a town and recruit two companions to restore it.",
    color: 0xd4ac53,
    shape: "arch",
    appears: { expeditions: 23, minimum: { records: 2, contacts: 2 } },
    terrain: "wood",
    rarity: { chance: 0.2, limit: 6 },
    once: true,
    choices: {
      restore: {
        name: "Restore the refuge as a post and recover its register",
        cost: { wood: 160, stone: 128, food: 95 },
        stage: "town",
        minimum: { recruits: 2 },
        record: true,
        post: true,
      },
    },
  },
};

export type Member = {
  recruited: boolean;
  developed: boolean;
  uses: number;
  service?: number;
};
export const emptyRelations = () => ({
  adviser: "",
  waiting: {} as Record<string, number>,
  specialPlaces: [] as string[],
  guided: [] as string[],
});
export const emptyFrontier = () => ({
  ...emptyRelations(),
  company: {} as Record<string, Member>,
  history: [] as string[],
  recent: [] as string[],
  lastSpecial: -frontier.spacing,
  lastCompanion: -frontier.companionSpacing,
  records: 0,
});
