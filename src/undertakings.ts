import type { Goods, Registry } from "./content";
import type { Metric } from "./development";

export type Trial = {
  label: string;
  cost: Goods;
  where:
    | "home"
    | "friend"
    | "camp"
    | "post"
    | "workshop"
    | "field"
    | "watch"
    | "relay";
  test?: [Metric | "localTrust", number, string];
  fresh?: boolean;
  shelter?: string[];
};
type Step = { story: string; options: Registry<Trial> };
type Work = {
  name: string;
  region?: boolean;
  effect: string;
  steps: Step[];
};
export const civicRules = {
  works: 3,
  fires: 2,
  change: { food: 18 },
  coverage: 2,
  renewal: 1,
  crewPace: 0.25,
  campRange: 6,
  watchRange: 14,
  separation: 9,
  watchSight: 3,
  reuse: { food: 36, wood: 44 } as Goods,
};
const home = (label: string, cost: Goods, test?: Trial["test"]): Trial => ({
  label,
  cost,
  test,
  where: "home",
});
const newWork = (
  where: Trial["where"],
  label: string,
  cost: Goods,
  test: NonNullable<Trial["test"]>,
): Trial => ({ label, cost, test, where, fresh: true });
export const works: Registry<Work> = {
  foundry: {
    name: "The travelling guild",
    effect:
      "Direct hand production from home at any workshop staffed by a trained artisan.",
    steps: [
      {
        story:
          "The masters want to send their apprentices out with patterns that any village can use. Who will teach them?",
        options: {
          guild: home("Give each craft a bench", { wood: 70, stone: 40 }, [
            "industry",
            2,
            "Run both production chains",
          ]),
          mentor: home(
            "Give a specialist their own school",
            { food: 75, wood: 55 },
            ["trainedArtisans", 1, "Train a production worker"],
          ),
        },
      },
      {
        story: "Prove the patterns work. Bring the first run to a workshop.",
        options: {
          metal: newWork(
            "workshop",
            "Fit iron gauges",
            { iron: 36, wood: 45 },
            ["forgings", 12, "Finish iron batches"],
          ),
          earth: newWork(
            "workshop",
            "Make fired moulds",
            { brick: 48, stone: 45 },
            ["firings", 12, "Finish brick batches"],
          ),
        },
      },
      {
        story: "The first apprentices are ready. Find them a place to teach.",
        options: {
          local: home("Set up teaching benches", { wood: 110, food: 70 }, [
            "trainedArtisans",
            2,
            "Train two production workers",
          ]),
          abroad: {
            where: "friend",
            label: "Exchange masters abroad",
            cost: { food: 95, stone: 60 },
            test: ["masters", 2, "Develop companions"],
          },
        },
      },
    ],
  },
  roadsmen: {
    name: "Lantern roads",
    effect:
      "Travel between posts without returning home, even with goods in your pack. The usual fare still applies.",
    steps: [
      {
        story:
          "Teamsters sleep beside their loads for fear of losing the road. Give them a chain of safe stops.",
        options: {
          inn: home("Put the innkeepers in charge", { wood: 60, food: 48 }, [
            "inns",
            1,
            "Improve an inn",
          ]),
          posts: home("Hire wardens for the posts", { food: 90, stone: 64 }, [
            "posts",
            2,
            "Establish posts or link friendly camps",
          ]),
        },
      },
      {
        story: "Test the road before the first night convoy leaves.",
        options: {
          run: newWork("post", "Mark a survey route", { wood: 50, food: 36 }, [
            "survey",
            6,
            "Return from expeditions",
          ]),
          route: newWork(
            "friend",
            "Send test consignments",
            { wood: 42, stone: 36 },
            ["orders", 4, "Fill regional orders"],
          ),
        },
      },
      {
        story: "Keep the lights burning in winter.",
        options: {
          paths: home("Set lamps in the paving", { wood: 65, stone: 40 }, [
            "masonry",
            10,
            "Lay paths, paving, stone walls or slate roofs",
          ]),
          staff: home("Send equipped patrols", { food: 112, wood: 95 }, [
            "outfitted",
            3,
            "Equip trained workers",
          ]),
        },
      },
    ],
  },
  atlas: {
    name: "An atlas of living waters",
    effect: "Survey two extra tiles on each expedition.",
    steps: [
      {
        story:
          "Old maps show streams where trees now stand. Decide whose maps to trust.",
        options: {
          records: home("Copy the old records", { wood: 45, food: 56 }, [
            "records",
            3,
            "Recover records on expeditions",
          ]),
          kit: home("Calibrate your own instruments", { stone: 75, wood: 65 }, [
            "kit",
            14,
            "Improve personal equipment",
          ]),
        },
      },
      {
        story:
          "Follow the changing waterline. Take readings where the familiar ground gives way to wilderness.",
        options: {
          see: newWork("field", "Trace the boundary", { food: 65 }, [
            "survey",
            10,
            "Return from expeditions",
          ]),
          find: newWork("field", "Record local accounts", { wood: 36 }, [
            "resolve",
            5,
            "Resolve surveyed sites",
          ]),
        },
      },
      {
        story: "The new charts need someone to read them.",
        options: {
          tutor: home("Teach the surveyors", { wood: 85, food: 56 }, [
            "masters",
            3,
            "Develop companions",
          ]),
          lend: {
            where: "friend",
            label: "Exchange local charts",
            cost: { wood: 65, stone: 64 },
            test: ["friends", 2, "Befriend communities"],
          },
        },
      },
    ],
  },
  granary: {
    name: "The winter promise",
    effect: "Gathering crews walk 25% faster on their rounds.",
    steps: [
      {
        story:
          "A poor harvest in one valley need never mean a hungry winter. Arrange shelter for the reserves.",
        options: {
          vault: home("Build dry vaults", { brick: 48, wood: 80 }),
          bands: home("Bind the grain bins", { iron: 36, wood: 105 }),
        },
      },
      {
        story: "Try the supply line while the roads are clear.",
        options: {
          hands: newWork(
            "home",
            "Fill the common stores",
            { food: 150, wood: 80 },
            ["service", 300, "Receive goods from workers"],
          ),
          gather: newWork(
            "field",
            "Lead a harvest party",
            { food: 105, stone: 48 },
            [
              "wildHarvest",
              64,
              "Personally gather regional staples in their own districts",
            ],
          ),
        },
      },
      {
        story: "Who will carry the last sack up the pass?",
        options: {
          hands: home("Organise relief crews", { food: 108, wood: 82 }, [
            "crew",
            4,
            "Train workers",
          ]),
          pact: {
            where: "friend",
            label: "Share the burden",
            cost: { food: 84, wood: 65 },
            test: ["linked", 2, "Connect friendly camps"],
          },
        },
      },
    ],
  },
  court: {
    name: "The open table",
    effect:
      "Friendly communities renew orders one expedition sooner, down to one expedition.",
    steps: [
      {
        story:
          "Traders want a fair hearing in a strange land. Invite witnesses.",
        options: {
          guests: home("Give guests a seat", { food: 90 }, [
            "feasts",
            2,
            "Host communities",
          ]),
          council: home("Convene the company", { food: 65, wood: 60 }, [
            "recruits",
            5,
            "Recruit companions",
          ]),
        },
      },
      {
        story: "Hear the disputes that keep wagons off the road.",
        options: {
          field: newWork(
            "friend",
            "Bring testimony from the road",
            { food: 65, stone: 55 },
            ["resolve", 4, "Resolve surveyed sites"],
          ),
          orders: newWork(
            "friend",
            "Compare merchants’ ledgers",
            { wood: 70, food: 48 },
            ["orders", 5, "Fill regional orders"],
          ),
        },
      },
      {
        story: "Make the court a place both sides can trust.",
        options: {
          oaths: home("Publish the agreements", { wood: 70, stone: 100 }, [
            "pacts",
            2,
            "Sign distinct pacts",
          ]),
          hosts: home("Train independent judges", { food: 125, wood: 90 }, [
            "masters",
            4,
            "Develop companions",
          ]),
        },
      },
    ],
  },
};

const regional = (
  name: string,
  opening: string,
  test: Step,
  ending: string,
  costs: [Goods, Goods],
): Work => ({
  name,
  region: true,
  effect: "A lit watchfire lets you trade with this friend from any post.",
  steps: [
    {
      story: opening,
      options: {
        pledge: {
          where: "camp",
          label: "Raise the watch together",
          cost: costs[0],
          test: ["localTrust", 3, "Earn all three marks here"],
        },
        crew: {
          where: "camp",
          label: "Lend a skilled crew",
          cost: costs[1],
          test: ["crew", 4, "Train workers"],
        },
      },
    },
    test,
    {
      story:
        "Choose a relay site in the hills. Extend an existing roadside post or stand on clear ground to build one. Camps need their own space.",
      options: {
        lookout: {
          where: "watch",
          label:
            "Raise a lookout · expeditions from here survey three extra tiles",
          cost: { wood: 125, stone: 86, food: 42 },
          test: ["surveyKit", 1, "Equip your explorer"],
        },
        stall: {
          where: "watch",
          label: "Build a caravan stop · fill friendly orders from here",
          cost: { wood: 85, stone: 98, food: 70 },
          test: ["friends", 2, "Befriend two communities"],
        },
      },
    },
    {
      story: ending,
      options: {
        iron: {
          where: "camp",
          label: "Hang a forged fire basket",
          cost: { iron: 42, wood: 85, food: 50 },
        },
        brick: {
          where: "camp",
          label: "Raise a sheltered hearth",
          cost: { brick: 56, stone: 75, food: 50 },
        },
      },
    },
  ],
});
Object.assign(works, {
  crags: regional(
    "The high brazier",
    "The pass narrows to a ledge. The quarry families offer to cut a stair.",
    {
      story:
        "A seam in the cliff has split. Test fresh fittings or recruit stonecutters who know this slope.",
      options: {
        lodge: {
          where: "camp",
          label: "Set up a stonecutters’ shelter",
          cost: { stone: 58, wood: 38 },
          shelter: ["masonry", "slate"],
          test: ["localTrust", 3, "Earn all three marks here"],
        },
        braces: newWork(
          "workshop",
          "Test braces under load",
          { iron: 24, wood: 46 },
          ["forgings", 8, "Finish iron batches"],
        ),
        stone: newWork("field", "Mark safe stone", { stone: 120, food: 45 }, [
          "wildHarvest",
          48,
          "Gather regional staples in their own districts",
        ]),
        crew: newWork(
          "home",
          "Set the stair by hand",
          { stone: 180, wood: 100 },
          ["service", 220, "Receive goods from workers"],
        ),
      },
    },
    "Light a fire above the pass so the last cart can find its way home.",
    [
      { wood: 90, food: 66 },
      { wood: 120, stone: 74 },
    ],
  ),
  fen: regional(
    "A light over the reeds",
    "Every spring the river takes the markers. The boat families have saved a raft for a floating light.",
    {
      story:
        "The raft drifts in the current. Chart its course or hold it fast to the bank.",
      options: {
        store: {
          where: "camp",
          label: "Keep spare ropes dry by the water",
          cost: { wood: 46, food: 36 },
          shelter: ["chest", "roof"],
          test: ["localTrust", 3, "Earn all three marks here"],
        },
        pilots: newWork("field", "Mark deep channels", { food: 85, wood: 55 }, [
          "survey",
          7,
          "Return from expeditions",
        ]),
        anchors: newWork(
          "workshop",
          "Fire anchor weights",
          { brick: 36, wood: 65 },
          ["firings", 9, "Finish brick batches"],
        ),
        barges: newWork(
          "friend",
          "Borrow merchant barges",
          { food: 88, stone: 55 },
          ["orders", 3, "Fill regional orders"],
        ),
      },
    },
    "The first boat waits in the shallows. Give it a light to steer by.",
    [
      { stone: 85, food: 64 },
      { stone: 126, wood: 72 },
    ],
  ),
  weald: regional(
    "The crown of leaves",
    "The keepers will lend the oldest oak if the flame can be kept clear of its branches.",
    {
      story: "Choose a safe line through the canopy.",
      options: {
        shelter: {
          where: "camp",
          label: "Build a meeting place for the keepers",
          cost: { wood: 60, stone: 38 },
          shelter: ["bench", "window", "roof"],
          test: ["localTrust", 3, "Earn all three marks here"],
        },
        trail: newWork(
          "field",
          "Walk the woodland paths",
          { wood: 88, food: 45 },
          ["resolve", 4, "Resolve surveyed sites"],
        ),
        poles: newWork(
          "home",
          "Rig a freestanding mast",
          { wood: 168, stone: 84 },
          ["service", 240, "Receive goods from workers"],
        ),
        pact: newWork(
          "friend",
          "Pool the foresters’ knowledge",
          { food: 78, wood: 70 },
          ["orders", 4, "Fill regional orders"],
        ),
      },
    },
    "Raise the flame above the treetops. Even the far bank will see it.",
    [
      { food: 96, stone: 52 },
      { food: 120, wood: 84 },
    ],
  ),
} satisfies Registry<Work>);

export type Chronicle = {
  steps: string[];
  baseline: Record<string, number>;
};
export const emptyChronicle = () => ({
  works: {} as Record<string, Chronicle>,
  mandate: "",
  deputy: "",
  relay: [] as string[],
  bearers: [] as string[],
  legacy: "",
  wildHarvest: 0,
  watches: {} as Record<string, { site: string; kind: string }>,
});
export const vows: Registry<{ name: string; tale: string; trial: Trial }> = {
  hearth: {
    name: "A hearth for every traveller",
    tale: "No stranger need sleep beyond a barred gate. The first guest to arrive takes your oldest chair.",
    trial: home("Keep the hall open", { food: 190, wood: 140 }, [
      "crew",
      5,
      "Train workers",
    ]),
  },
  craft: {
    name: "A craft freely taught",
    tale: "Every guild sends an apprentice to the next valley. Your mark travels farther than any banner.",
    trial: home("Open the guild schools", { iron: 36, brick: 48 }, [
      "trainedArtisans",
      2,
      "Train production workers",
    ]),
  },
  paths: {
    name: "A road without borders",
    tale: "The toll chains come down. By dawn a string of carts winds all the way to your farmhouse.",
    trial: home("Welcome the caravans", { stone: 150, food: 150 }, [
      "linked",
      2,
      "Connect friendly camps",
    ]),
  },
};
export const bearers: Registry<Trial> = {
  company: {
    where: "camp",
    label: "Take the company through the pass",
    cost: { food: 65 },
    test: ["masters", 2, "Develop companions"],
  },
  wardens: {
    where: "relay",
    label: "Have the wardens signal from your relay",
    cost: { wood: 54, food: 45 },
    test: ["outfitted", 2, "Equip trained workers"],
  },
  pilgrim: {
    where: "camp",
    label: "Carry the flame yourself",
    cost: { wood: 80, stone: 45 },
    test: ["kit", 12, "Improve personal equipment"],
  },
  guild: {
    where: "relay",
    label: "Signal from your relay with guild mirrors",
    cost: { wood: 50, stone: 60 },
    test: ["industry", 2, "Establish both production chains"],
  },
};
export const finished = (s: ReturnType<typeof emptyChronicle>, id: string) =>
  !!works[id] && s.works[id]?.steps.length === works[id].steps.length;
export const activeMandate = (
  s: ReturnType<typeof emptyChronicle>,
  id: string,
) => (s.mandate === id || (!!s.legacy && s.deputy === id)) && finished(s, id);
