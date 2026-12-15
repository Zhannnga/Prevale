import type { Goods, Registry, Requirements } from "./content";

// The discovery gate controls when a goal can be shown. The objective uses
// only actions the player can already perform when the goal is shown.
type Project = Requirements & {
  name: string;
  task: string;
  effect: string;
  price: Goods;
  progress:
    | "variety"
    | "skills"
    | "craft"
    | "survey"
    | "service"
    | "resolve"
    | "trade"
    | "crew";
  target: number;
};
export const projects: Registry<Project> = {
  commons: {
    name: "Common ground",
    task: "Gather from different sites",
    progress: "variety",
    target: 5,
    price: { wood: 18, food: 10 },
    effect: "Resting trees and bushes recover 25% faster.",
  },
  ferry: {
    name: "River works",
    needs: ["shed"],
    task: "Equip improved gathering tools in different trades",
    progress: "craft",
    target: 2,
    price: { stone: 38, wood: 48 },
    effect: "Use Build at the shore to cross surveyed water.",
  },
  relay: {
    name: "Pack relay",
    needs: ["basket", "shed"],
    task: "Learn personal skills",
    progress: "skills",
    target: 2,
    price: { food: 42, wood: 36 },
    effect: "Send a loaded pack to storage from the field for food.",
  },
  trail: {
    name: "Wayfarers’ compact",
    expeditions: 1,
    task: "Complete expeditions",
    progress: "survey",
    target: 4,
    price: { wood: 70, food: 55 },
    effect: "Enable fast travel home from restored sites and back.",
  },
  quarters: {
    name: "Shared quarters",
    needs: ["shed+", "hall"],
    deliveries: 1,
    task: "Train a worker",
    progress: "crew",
    target: 1,
    price: { wood: 72, food: 35 },
    effect: "Make room for one more worker at home.",
  },
  fair: {
    name: "Market charter",
    deliveries: 1,
    needs: ["hall"],
    task: "Receive goods from workers",
    progress: "service",
    target: 48,
    price: { wood: 98, stone: 52, food: 45 },
    effect:
      "Exchange surplus goods at home. Worker deliveries support each trade.",
  },
  guild: {
    name: "Master builders",
    needs: ["hall+"],
    expeditions: 2,
    task: "Resolve frontier sites",
    progress: "resolve",
    target: 4,
    price: { wood: 190, stone: 140, food: 110 },
    effect: "Unlock a new workplace with accommodation.",
  },
  festival: {
    name: "Harvest fair",
    needs: ["fair", "trail"],
    task: "Trade at the market",
    progress: "trade",
    target: 5,
    price: { food: 160, wood: 110, stone: 65 },
    effect: "Workers bring two more goods per trip.",
  },
  charter: {
    name: "Town charter",
    needs: ["guild", "festival"],
    task: "Train workers",
    progress: "crew",
    target: 2,
    price: { wood: 240, food: 190, stone: 210 },
    effect:
      "Establish the township. Every workplace gains one station and one room.",
  },
};
export const field = {
  reach: 1.6,
  bridge: { wood: 16, stone: 6 },
  relay: { food: 3 },
  travel: { food: 5 },
  recovery: 0.25,
  tradeSize: 32,
  tradeReturn: 18,
  service: 24,
  bonusLoad: 2,
};
export type Choice = {
  name: string;
  cost: Goods;
  grant?: Goods;
  plant?: string;
  post?: boolean;
  needs?: string[];
};
export const landmarks: Registry<{
  name: string;
  story: string;
  color: number;
  blocked?: boolean;
  choices: Registry<Choice>;
}> = {
  orchard: {
    name: "Wild orchard",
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

export const findChance = 0.62;
export const findsOrder = ["tower", "orchard", "slide", "grove"];
