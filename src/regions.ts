import type { Goods, Point, Registry, Requirements } from "./content";
import type { Landmark } from "./chapter";
import { hash, point } from "./world";

const independentSurveys = 30;
export const frontierRules = {
  independentSurveys,
  salvageBonus: 12,
  entry: {
    routes: [
      { needs: ["roads"] },
      { needs: ["charter"], minimum: { appointed: 1 } },
      { needs: ["charter"], expeditions: independentSurveys },
    ],
  } as Requirements,
  visitRange: 96,
  inner: 10,
  band: 8,
  supply: 1.45,
  delay: 2,
  pity: 5,
  chance: 0.38,
  risk: 0.23,
  maxRisks: 2,
  guidedBonus: 0.25,
  expert: 2,
  orchardRate: 1.5,
  renewal: 3,
  deliveries: 60,
  pact: 2,
  provisions: { food: 20 },
  feast: { food: 52 },
  lodging: { food: 30 },
  relief: { food: 18, wood: 8 },
  reserve: 6,
  convoy: { food: 24, wood: 16 },
};
type Country = {
  land: string;
  travel: string;
  tint: number;
  staple: string;
  deposit?: string;
  industrialOrder?: Goods;
  exportOrder?: { cost: Goods; cargo: Goods };
  people: string;
  banner: number;
  story: string;
  demand: Goods;
  emergency: Goods;
  cargo: Goods;
  job: string;
  materials: Goods;
  craft: Goods;
  hazard: string;
  remedy: string;
  payment: Goods;
  service: "caravan" | "guides" | "orchards";
  promise: string;
};
export const countries: Registry<Country> = {
  crags: {
    land: "Ochre Heights",
    travel: "A good pick lets surveyors follow the ridgeline farther.",
    tint: 0xc9af78,
    staple: "stone",
    deposit: "ore",
    industrialOrder: { wood: 25 },
    exportOrder: { cost: { brick: 8 }, cargo: { stone: 22, food: 9 } },
    people: "Kiln League",
    banner: 0xb75932,
    story:
      "The quarry carts bring ore down the slopes. The potters need timber to keep their kilns warm.",
    demand: { wood: 32 },
    emergency: { food: 30 },
    cargo: { stone: 20 },
    job: "Shore up the kiln bank",
    materials: { wood: 46, food: 24 },
    craft: { wood: 21, food: 10 },
    hazard: "Rockfall",
    remedy: "Cut a safe pass",
    payment: { stone: 16 },
    service: "caravan",
    promise: "Their wagons let you trade with every friend from home.",
  },
  fen: {
    land: "Reedbanks",
    travel: "A good harvesting tool helps surveyors cut through reeds.",
    tint: 0x83c5a3,
    staple: "food",
    deposit: "clay",
    industrialOrder: { stone: 24 },
    exportOrder: { cost: { iron: 6 }, cargo: { food: 25, wood: 9 } },
    people: "Merefolk",
    banner: 0x237798,
    story:
      "The boat families bring in fish. They need dry stone for their quays.",
    demand: { stone: 34 },
    emergency: { wood: 32 },
    cargo: { food: 23 },
    job: "Stock the ferry kitchens",
    materials: { stone: 26, wood: 38 },
    craft: { wood: 22, stone: 8 },
    hazard: "Flooded trail",
    remedy: "Lay a raised walk",
    payment: { wood: 17 },
    service: "guides",
    promise: "Their pilots chart one extra tile on each expedition.",
  },
  weald: {
    land: "Amberwood",
    travel: "A good axe opens longer sightlines for surveyors.",
    tint: 0x8aae56,
    staple: "wood",
    deposit: "clay",
    industrialOrder: { food: 27 },
    exportOrder: { cost: { iron: 6 }, cargo: { wood: 24, food: 8 } },
    people: "Alder Council",
    banner: 0x73569b,
    story:
      "The coppice keepers float logs downstream. Their crews need provisions.",
    demand: { food: 36 },
    emergency: { stone: 34 },
    cargo: { wood: 23 },
    job: "Replant a windbreak",
    materials: { food: 40, stone: 22 },
    craft: { food: 20, stone: 10 },
    hazard: "Prowling pack",
    remedy: "Fence off a safe trail",
    payment: { wood: 15 },
    service: "orchards",
    promise: "Their gardeners speed recovery on your tended plots by half.",
  },
};
const ids = Object.keys(countries);
export function district(seed: number, p: Point) {
  const r = Math.hypot(p.x, p.z);
  if (r < frontierRules.inner) return "";
  const angle =
    Math.atan2(p.z, p.x) / (2 * Math.PI) + 1 + hash(seed + 713, 0, 0);
  return ids[
    (Math.floor(angle * ids.length) +
      Math.floor((r - frontierRules.inner) / frontierRules.band)) %
      ids.length
  ];
}
export const regionalSites: Registry<Landmark> = {};
for (const [id, c] of Object.entries(countries)) {
  regionalSites[id] = {
    regional: true,
    name: c.people,
    story: c.story,
    color: c.banner,
    shape: "hamlet",
    choices: {},
  };
  regionalSites[id + "Risk"] = {
    regional: true,
    name: c.hazard,
    story:
      "Take another route for free or help travellers through. Clearing the trail earns local goodwill and a seal if you have room.",
    color: c.banner,
    shape: "thorns",
    blocked: true,
    choices: {
      supply: {
        name: "Supply a relief party",
        cost: frontierRules.relief,
        seal: true,
      },
      craft: {
        name: c.remedy,
        cost: c.payment,
        minimum: { kit: 5 },
        seal: true,
      },
      escort: {
        name: "Send trained workers with provisions",
        cost: { food: 9 },
        minimum: { crew: 1 },
        seal: true,
      },
      guide: {
        name: "Let a seasoned companion lead",
        cost: {},
        minimum: { masters: 1 },
        seal: true,
      },
    },
  };
}
export type Bond = {
  site: string;
  welcomed: boolean;
  hosted: boolean;
  helped: boolean;
  trades: number;
  rushed: boolean;
  order: number;
  delivered: number;
  rescued: boolean;
  linked: boolean;
  signed: boolean;
};
export const emptyRegions = () => ({
  bonds: {} as Record<string, Bond>,
  seals: 0,
  partner: "",
  dispatch: "",
  misses: 0,
  lastRegion: -100,
  cleared: 0,
});
export const esteem = (b: Bond) =>
  Number(b.helped || b.rescued) + Number(b.hosted) + Number(b.trades > 0);
export function validateRegions(s: import("./state").Game) {
  const count = (v: number) => Number.isSafeInteger(v) && v >= 0;
  if (
    (s.trip?.localKit !== undefined && typeof s.trip.localKit !== "boolean") ||
    !s.bonds ||
    typeof s.bonds !== "object" ||
    Array.isArray(s.bonds) ||
    !count(s.seals) ||
    s.seals > frontierRules.reserve ||
    !count(s.cleared) ||
    !count(s.misses) ||
    !Number.isSafeInteger(s.lastRegion) ||
    typeof s.partner !== "string" ||
    (s.partner && !s.bonds[s.partner]?.signed)
  )
    throw Error("Invalid region state");
  if (
    typeof s.dispatch !== "string" ||
    (s.dispatch && !Object.hasOwn(s.bonds, s.dispatch))
  )
    throw Error("Invalid consignment");
  for (const [id, b] of Object.entries(s.bonds)) {
    if (
      !Object.hasOwn(countries, id) ||
      !b ||
      !district(s.seed, point(b.site)) ||
      b.linked !== s.posts.includes(b.site) ||
      s.finds[b.site] !== id ||
      ![b.order, b.delivered, b.trades].every(count) ||
      ![
        b.linked,
        b.welcomed,
        b.signed,
        b.rescued,
        b.helped,
        b.hosted,
        b.rushed,
      ].every((v) => typeof v === "boolean") ||
      (!b.welcomed && (b.hosted || b.trades || b.helped)) ||
      (b.rushed && !b.trades) ||
      ((b.signed || b.linked || s.dispatch === id) && esteem(b) < 2)
    )
      throw Error("Invalid community");
  }
  for (const [k, id] of Object.entries(s.finds))
    if (Object.hasOwn(countries, id) && s.bonds[id]?.site !== k)
      throw Error("Missing community");
}
