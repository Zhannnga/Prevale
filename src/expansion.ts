// Optional company stories are kept separate from the original story pool.
import type { Companion } from "./frontier";
import type { Choice, Landmark } from "./chapter";
import type { Goods, Registry, Requirements } from "./content";

export const rarity = {
  common: { chance: 0.34, limit: 3 },
  uncommon: { chance: 0.19, limit: 5 },
  rare: { chance: 0.07, limit: 8 },
};
type Profile = Omit<Companion, "counsel" | "practiceTask">;
export const newCompany: Registry<Profile> = {
  tamsin: {
    name: "Tamsin · Stonewright",
    story: "She reads the cracks in a wall the way others read a letter.",
    coat: 0x9c4534,
    trim: 0xf0b063,
    hair: 0x48281e,
    dress: "apron",
    specialty: "Repairs old roads and masonry with less new stone.",
    join: {
      task: "Raise different settlement buildings",
      metric: "buildings",
      target: 2,
      price: { stone: 36, food: 28 },
    },
    hospitality: {
      task: "Improve settlement buildings",
      metric: "improvements",
      target: 2,
      price: { food: 56, wood: 12 },
    },
    develop: {
      task: "Lay paths or build in stone",
      metric: "masonry",
      target: 4,
      price: { stone: 54, wood: 24 },
      practice: 0,
      effect:
        "Use one less stone for each stone wall and slate roof. Repair some trails with dressed paving.",
    },
  },
  ivo: {
    name: "Ivo · Hearth steward",
    story:
      "He always leaves a place at the table for someone who has travelled farther than he has.",
    coat: 0xaf7424,
    trim: 0xefe2ce,
    hair: 0x5a3730,
    dress: "apron",
    specialty:
      "Host neighbours for less at home or at the inn. He can turn neglected shelters into welcoming stops.",
    join: {
      task: "Meet a neighbouring community",
      metric: "greetings",
      target: 1,
      price: { food: 43, wood: 18 },
    },
    hospitality: {
      task: "Build different kinds of buildings beyond the farmhouse",
      metric: "buildings",
      target: 3,
      price: { food: 59 },
    },
    develop: {
      task: "Welcome different communities",
      metric: "feasts",
      target: 2,
      price: { food: 58, wood: 28 },
      practice: 0,
      effect: "Hold regional feasts at connected posts as well as home.",
    },
  },
  mara: {
    name: "Mara · Fell guide",
    story:
      "She has walked every branch of the river, though she still marks the banks with red ribbons.",
    coat: 0x3f685b,
    trim: 0xee7148,
    hair: 0x322d2c,
    dress: "scarf",
    specialty:
      "Guide survey parties and find safe ways through flooded country.",
    join: {
      task: "Survey the frontier",
      metric: "survey",
      target: 14,
      price: { food: 40, wood: 24 },
    },
    hospitality: {
      task: "Investigate distinct landmarks",
      metric: "resolve",
      target: 10,
      price: { food: 66 },
    },
    develop: {
      task: "Link camps to your roads or clear regional trails",
      metric: "passages",
      target: 2,
      price: { food: 58, wood: 22 },
      practice: 0,
      effect: "Offer a longer search along the banks.",
    },
  },
  edric: {
    name: "Edric · Quarry keeper",
    story:
      "He has a quiet word for every kind of stone and a louder one for anyone who wastes it.",
    coat: 0x435e84,
    trim: 0xd0b690,
    hair: 0x605e63,
    dress: "cap",
    specialty:
      "Reopens exhausted workings and wastes less stone when sorting ore.",
    join: {
      task: "Receive deliveries from gathering crews",
      metric: "service",
      target: 95,
      price: { food: 36, wood: 40 },
    },
    hospitality: {
      task: "Train workers",
      metric: "crew",
      target: 2,
      price: { food: 68, stone: 22 },
    },
    develop: {
      task: "Outfit workers",
      metric: "outfitted",
      target: 1,
      price: { stone: 54, wood: 36 },
      practice: 0,
      effect:
        "Open one renewable quarry. Your mason can work it if it lies near a workplace.",
    },
  },
  nessa: {
    name: "Nessa · Route broker",
    story:
      "She remembers who promised what at every market, and which promise was worth keeping.",
    coat: 0x613974,
    trim: 0xeac781,
    hair: 0x24273a,
    dress: "scarf",
    specialty:
      "Trade with friendly communities from connected posts. She negotiates when towns have competing needs.",
    join: {
      task: "Earn the friendship of two communities",
      metric: "friends",
      target: 2,
      price: { wood: 51, food: 46 },
    },
    hospitality: {
      task: "Connect two camps to the post roads",
      metric: "linked",
      target: 2,
      price: { food: 95, stone: 18 },
    },
    develop: {
      task: "Sign agreements with different communities",
      metric: "pacts",
      target: 2,
      price: { stone: 53, food: 60 },
      practice: 0,
      effect:
        "Trade with friendly communities from the farmhouse or inn even without a trading pact.",
    },
  },
  alis: {
    name: "Alis · Charter reader",
    story:
      "She carries a bundle of copied records wrapped in oilcloth. She has never lost one to rain.",
    coat: 0x2e6882,
    trim: 0xe7ba42,
    hair: 0x9d563a,
    dress: "cap",
    specialty:
      "Read old boundary records and resolve claims that neither town can settle alone.",
    join: {
      task: "Recover civic records",
      metric: "records",
      target: 3,
      price: { wood: 58, stone: 44, food: 29 },
    },
    hospitality: {
      task: "Complete settlement projects",
      metric: "projects",
      target: 9,
      price: { food: 99, wood: 30 },
    },
    develop: {
      task: "Complete a joint regional project or extend the post roads",
      metric: "jointWorks",
      target: 2,
      price: { wood: 64, stone: 55 },
      practice: 0,
      effect: "Ratify neutral meeting grounds as shared delivery posts.",
    },
  },
};

const entry: Requirements = {
  routes: [
    { minimum: { greetings: 1 } },
    { needs: ["charter"], minimum: { masters: 2 } },
  ],
};
const rareEntry: Requirements = {
  routes: [{ minimum: { friends: 1 } }, { needs: ["roads"], expeditions: 32 }],
};
function meeting(
  name: string,
  story: string,
  district: string,
  rank: keyof typeof rarity,
  meet: string,
  appears: Requirements,
  shape: Landmark["shape"],
): Landmark {
  return {
    expansion: true,
    once: true,
    district,
    rarity: rarity[rank],
    name,
    story,
    appears,
    shape,
    color: newCompany[meet].trim,
    choices: { visit: { name: "Stop and speak", cost: {}, meet } },
  };
}
function site(
  name: string,
  story: string,
  district: string,
  shape: Landmark["shape"],
  choices: Registry<Choice>,
  appears: Requirements = entry,
): Landmark {
  return {
    expansion: true,
    once: true,
    district,
    rarity: rarity.uncommon,
    name,
    story,
    shape,
    choices,
    appears,
    color: 0xb5a17e,
  };
}
const pay = (
  name: string,
  cost: Goods,
  description: string,
  outcome: Partial<Choice>,
): Choice => ({ name, cost, description, ...outcome });
export const expansionSites: Registry<Landmark> = {
  limecamp: meeting(
    "Lime burner’s camp",
    "Someone has sorted the rubble into neat piles by the road.",
    "crags",
    "common",
    "tamsin",
    entry,
    "tent",
  ),
  kettle: meeting(
    "Wayside kitchen",
    "There is stew on the coals and a clean bowl on the bench.",
    "weald",
    "common",
    "ivo",
    entry,
    "hamlet",
  ),
  ribbon: meeting(
    "Ribbon on the bank",
    "A red scrap on a pole marks a dry route through the reeds.",
    "fen",
    "uncommon",
    "mara",
    { ...entry, expeditions: 12 },
    "cart",
  ),
  face: meeting(
    "Worked bluff",
    "The marks on the rock are fresh. Someone is testing the old seam.",
    "crags",
    "uncommon",
    "edric",
    { ...entry, minimum: { crew: 1 } },
    "arch",
  ),
  scales: meeting(
    "Travelling scales",
    "A set of brass scales hangs over an empty market table.",
    "fen",
    "rare",
    "nessa",
    rareEntry,
    "hamlet",
  ),
  copying: meeting(
    "Scribe’s shelter",
    "A waxed cloth covers a half-copied map.",
    "weald",
    "rare",
    "alis",
    { ...rareEntry, needs: ["charter"] },
    "tent",
  ),
  washout: site(
    "Washed-out causeway",
    "The bank is firm enough to rebuild. A good path here would serve gatherers and travellers.",
    "crags",
    "arch",
    {
      stone: pay(
        "Spread crushed stone",
        { stone: 28 },
        "Mark the old crossing and recover the timber supports.",
        { grant: { wood: 18 } },
      ),
      repair: pay(
        "Rebuild with a stonewright",
        { stone: 12, wood: 5 },
        "Lay a permanent path on this tile.",
        { companion: "tamsin", path: true },
      ),
      master: pay(
        "Set dressed paving",
        { stone: 6, wood: 4 },
        "Lay a permanent path on this tile and recover the timber supports.",
        { master: "tamsin", path: true, grant: { wood: 18 } },
      ),
    },
  ),
  soup: site(
    "Cold hearth",
    "The shelters are dry but no one tends the fire. The hillside orchard has survived.",
    "weald",
    "hamlet",
    {
      orchard: pay(
        "Care for the orchard",
        { food: 15 },
        "Restore a renewable source of food here.",
        { plant: "food" },
      ),
      welcome: pay(
        "Reopen the guest shelter",
        { wood: 32, food: 18 },
        "Turn this site into a delivery post.",
        { companion: "ivo", post: true },
      ),
    },
  ),
  ferry: site(
    "Sunken ferry landing",
    "The old mooring is visible at low water. Search the bank to see what can be saved.",
    "fen",
    "cart",
    {
      search: pay(
        "Follow the old bank",
        { food: 8 },
        "Find a sheltered landing. Return with supplies to finish the work.",
        { next: "landingWorks" },
      ),
      guide: pay(
        "Have a guide mark the bank",
        {},
        "Find the landing and bring back enough timber to start repairs.",
        { companion: "mara", next: "landingWorks", grant: { wood: 18 } },
      ),
    },
  ),
  landingWorks: site(
    "Sheltered landing",
    "The old landing could shelter a delivery post or supply timber for other work.",
    "fen",
    "arch",
    {
      dismantle: pay(
        "Salvage the sound timber",
        {},
        "Bring timber back to your settlement.",
        { grant: { wood: 27 } },
      ),
      repair: pay(
        "Restore the landing",
        { wood: 28, stone: 15 },
        "Create a permanent delivery post.",
        { post: true },
      ),
    },
    { expeditions: Number.MAX_SAFE_INTEGER },
  ),
  seam: site(
    "Buried quarry",
    "A thin seam shows where the wall fell in. The old piles are still there.",
    "crags",
    "arch",
    {
      salvage: pay("Sift the rubble", { food: 10 }, "Recover loose stone.", {
        grant: { stone: 30 },
      }),
      restore: pay(
        "Open the seam",
        { wood: 24, food: 14 },
        "Restore a renewable stone deposit here.",
        { companion: "edric", plant: "stone" },
      ),
    },
  ),
  tariff: site(
    "Divided market",
    "Two sets of stallholders both claim the covered market. Their ledgers disagree.",
    "fen",
    "hamlet",
    {
      defer: pay(
        "Pay for remaining stock",
        { food: 22 },
        "The owners split the proceeds and close the stalls.",
        { grant: { stone: 16, wood: 14 } },
      ),
      share: pay(
        "Broker a shared market",
        { food: 16, wood: 18 },
        "Keep the market open as a permanent delivery post.",
        { companion: "nessa", post: true, minimum: { friends: 1 } },
      ),
    },
  ),
  boundary: site(
    "Weathered boundary",
    "The marks on the stone record an old agreement. Rain has worn away the last line.",
    "weald",
    "dial",
    {
      copy: pay(
        "Copy the surviving marks",
        { wood: 12 },
        "Save the record for your council.",
        { record: true },
      ),
      ratify: pay(
        "Ratify shared ground",
        { food: 30, stone: 18 },
        "Keep a record and establish a neutral delivery post.",
        { master: "alis", minimum: { friends: 2 }, post: true, record: true },
      ),
    },
    rareEntry,
  ),
  scree: {
    ...site(
      "Loose scree",
      "Stones slide across a short branch of the trail. The main road still leads around it.",
      "crags",
      "thorns",
      {
        rubble: pay(
          "Clear a way by hand",
          { food: 18, wood: 11 },
          "Clear the trail and take loose stone home.",
          { grant: { stone: 17 } },
        ),
        brace: pay(
          "Brace the slope",
          { wood: 8 },
          "A stonewright can reopen this trail and lay a path.",
          { companion: "tamsin", path: true },
        ),
      },
    ),
    blocked: true,
  },
  seedfall: site(
    "Storm-felled grove",
    "The trunks can go to the mill. The sheltered roots are healthy enough to regrow.",
    "weald",
    "cart",
    {
      timber: pay(
        "Collect the fallen trunks",
        { food: 8 },
        "Take a single load of timber.",
        { grant: { wood: 27 } },
      ),
      tend: pay(
        "Dress the roots and replant",
        { food: 15, stone: 9 },
        "Create a renewable stand of timber.",
        {
          routes: [{ companion: "oswin" }, { minimum: { crew: 2 } }],
          plant: "wood",
        },
      ),
    },
  ),
  witness: site(
    "Ferry ledger",
    "The ferryman has kept both copies of a pledge. You can carry them to the council or keep a landing here.",
    "fen",
    "dial",
    {
      record: pay(
        "Copy the pledge",
        { wood: 9 },
        "Recover a record for the council.",
        { record: true },
      ),
      charter: pay(
        "Witness the pledge",
        { food: 20, stone: 14 },
        "Keep the landing open as a shared delivery post and recover a record.",
        { companion: "alis", minimum: { pacts: 1 }, post: true, record: true },
      ),
    },
    rareEntry,
  ),
};
