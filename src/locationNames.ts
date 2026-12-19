import { district } from "./regions";
import type { Game } from "./state";
import { hash, point } from "./world";

export function settlementName(seed: number) {
  return (
    ["Ash", "Birch", "Oak", "Willow", "Hazel", "Pine", "Elm", "Alder"][
      Math.abs(seed) % 8
    ] +
    ["ford", "field", "haven", "wick", "brook", "moor", "vale", "stead"][
      Math.floor(Math.abs(seed) / 8) % 8
    ]
  );
}

type LocationKind = "landmark" | "post" | "deposit" | "relay" | "workplace";
const adjectives = [
  "Golden",
  "Quiet",
  "Old",
  "Silver",
  "Green",
  "Bright",
  "Little",
  "High",
  "Low",
  "Hidden",
  "Far",
  "Fox",
  "Misty",
  "Sunlit",
  "West",
  "East",
  "White",
  "Russet",
  "Dawn",
  "Dusky",
  "Long",
  "Fair",
  "Wild",
  "Spring",
];
const roots: Record<string, string[]> = {
  crags: [
    "Flint",
    "Granite",
    "Lark",
    "Slate",
    "Copper",
    "Eagle",
    "Raven",
    "Heath",
    "Heather",
    "Bramble",
    "Quartz",
    "Ash",
    "Rowan",
    "Thistle",
    "Chalk",
    "Juniper",
  ],
  fen: [
    "Reed",
    "Willow",
    "Heron",
    "Swan",
    "Rush",
    "Otter",
    "Sedge",
    "Kingfisher",
    "Mallow",
    "Fern",
    "Birch",
    "Frog",
    "Alder",
    "Waterlily",
    "Wren",
    "Lotus",
  ],
  weald: [
    "Oak",
    "Pine",
    "Hazel",
    "Deer",
    "Acorn",
    "Ivy",
    "Beech",
    "Holly",
    "Elm",
    "Badger",
    "Rowan",
    "Fern",
    "Thrush",
    "Hawthorn",
    "Chestnut",
    "Moss",
  ],
  home: [
    "Clover",
    "Ash",
    "Foxglove",
    "Maple",
    "Lark",
    "Robin",
    "Briar",
    "Apple",
    "Poppy",
    "Hare",
    "Meadow",
    "Sparrow",
    "Broom",
    "Barley",
    "Rose",
    "Wheat",
  ],
};
const endings: Record<LocationKind, string[]> = {
  landmark: [
    "Hollow",
    "Crossing",
    "Rise",
    "Dell",
    "Reach",
    "Nook",
    "Bend",
    "Glade",
  ],
  post: ["Post", "Waystop", "Rest", "Roadhouse"],
  deposit: ["Bank", "Patch", "Vein", "Bed", "Plot", "Field"],
  relay: ["Beacon", "Lookout", "Relay", "Watch"],
  workplace: ["Yard", "Croft", "Close", "Court", "Garth", "End"],
};

// The name depends on the world and location alone, never on discovery order,
// registry iteration or random simulation state. The category provides context.
export function locationName(s: Game, position: string, kind: LocationKind) {
  if (!s.seen.has(position)) return "Uncharted ground";
  if (kind === "workplace" && position === "0,0") return settlementName(s.seed);
  const p = point(position);
  const pool = roots[district(s.seed, p) || "home"];
  // Map the local grid into the word pool with an invertible permutation.
  // This avoids chance collisions among nearby sites in the same district.
  const suffixes = endings[kind];
  const count = adjectives.length * pool.length * suffixes.length;
  const width = 48;
  const wrap = (n: number, m: number) => ((n % m) + m) % m;
  const cell = wrap(p.x, width) + width * wrap(p.z, Math.floor(count / width));
  const offset = Math.floor(hash(s.seed + 8041, 0, 0) * count);
  const index = wrap(cell * 73 + offset, count);
  return (
    adjectives[index % adjectives.length] +
    " " +
    pool[Math.floor(index / adjectives.length) % pool.length] +
    " " +
    suffixes[Math.floor(index / (adjectives.length * pool.length))]
  );
}
