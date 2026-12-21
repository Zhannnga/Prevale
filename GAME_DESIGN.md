# Kingdom Ascension · Phase 2C

A single-player medieval fantasy exploration and progression game in one continuous world. The player begins at a modest farmhouse with basic tools and scarce goods. Growth should feel personal. Keep management light and avoid combat systems, late-game expansion and additional civilizations in this phase.

## Play loop

Walk with WASD or click land. Click a resource or press E nearby to work continuously until the pack fills. Walk to interrupt. A gathering order never sends the protagonist home or back to the resource. Freeze all work when the game loses focus or becomes hidden. Resume without catch-up and keep manual pause in effect. A fresh source gives a quick first return. Continuous work earns an optional extra strike with E or another click. Keep that opportunity available until used, including between sources. Vary local supply, recovery and focus through visible traits. Carry goods to buildings, invest in tools and carrying capacity, construct freely on clear discovered land and improve the settlement. Right drag or arrows pan, wheel zooms, F follows the protagonist, Esc cancels or pauses.

Automation is earned. Make a first paid helper practical before exploration while keeping larger workforce investments dependent on settlement development. Tune through playtesting. Use work milestones, choices and physical deliveries. Avoid clock gates, timed rewards, repetitive clicks, exponential inflation and offline income. Each hand assists one task. Capacity, travel and training matter without scheduling or transport networks.

## Building by hand

Let players build for pleasure from the start. Snap pieces to surveyed ground and show their cost, placement and salvage before purchase. Give each upper room a route to stairs. Keep doors open to travellers and allow changes without losing access to a room or stranding an expedition. Reveal further materials as the settlement grows.

Keep jobs, housing for workers and civic upgrades in dedicated settlement buildings. A hand-built shelter is optional. Paths can shorten trips and furnishings can offer bounded practical benefits. Retain every existing route to advancement for players who prefer simple buildings.

## Exploration and presentation

Use seeded chunks, varied landscapes and persistent fog. Ordinary movement stays on surveyed land. Only a deliberate, provisioned expedition may reveal a small contiguous patch of frontier. Use the journal for current objectives, surveyed sites, discovered buildings, their functions, capacities, improvements and qualitative environmental relationships. Show physical placement validity only. Leave strategic optimization to experimentation.

Fill the viewport with a sunny orthographic low-poly world. Layer green pines, yellow grasses, timber frames, red and blue roofs, pale stone and clear blue water. Keep overlays compact. Avoid grim, muddy, neon or futuristic styling.

## Sessions

Maintain three independent versioned browser worlds with saved difficulty, confirmed deletion, settings, automatic saves and manual saves. Target an Apple M3 with 16 GB RAM, adjustable graphics and a 30 FPS option. Retain the lightweight web stack and defer further phases.

## Exploration and ecology

Discover eligibility through progression, then recruit a dedicated explorer separately. Dispatch one expedition at a time to fog bordering reachable land. The explorer walks out, surveys and returns. Upgrades modestly extend coverage. Keep eligibility and unseen geography hidden. Camera motion and workers never reveal land.

The protagonist and workers draw from the same finite sources. Workers seek another nearby supply or bring partial loads home. Local recovery is staggered, visible and tied to active play. Reserve a renewable supply of every basic resource in the starting region so spending all stores cannot block recovery. Saves preserve quantities, recovery and expeditions in progress.

## Personal and economic progression

Offer frequent small decisions between larger milestones. Aim for useful skills in the opening 5–10 minutes, first equipment within several minutes and larger construction choices over 10–30 minutes, and an early choice between independent assistance and further personal upgrades. These are playtest targets. Eligibility follows gameplay achievements, and the player still pays for recruitment.

Keep several spending paths viable. Use fixed difficulty-adjusted prices, diminishing skill gains, bounded personal output and complementary infrastructure. Preserve the value of earlier investments. Additional capabilities can depend on actual deliveries and completed exploration. Only show discovered choices and their effects.

Professions develop separately. Rooms, workstations, trip size, work rate and nearby resources limit output. Improve workers through voluntary purchases without scheduling or upkeep chores. Test varied play styles and recovery from poor purchases before making claims about total playtime.

## Early equipment and production

Keep crafting separate from permanent skills. Each resource uses its own tool line. Backpacks improve independently. Show the equipped item and only its accessible successor with effective stats and material costs. Early crafts should change play within minutes. Retain continuous gathering and synchronize tool actions and feedback with actual harvests.

Compare worker deliveries against equipped personal output over equal play windows including travel, unloading, recovery and rest. Aim for roughly 30–50% for one new specialist. Storehouses expand automatic stock limits. Manual deliveries remain possible at the limit. Keep further economic growth tied to settlement and exploration milestones.

## Early settlement pacing

Target one to two hours of varied early play. Let active objectives overlap with gathering, construction, exploration and personal development. Show progress and costs as choices become available. Keep later branches hidden. Favor useful changes to what the player can do, with local opportunities for reinvestment and tradeoffs between immediate supplies and persistent benefits.

Compare multiple starting strategies in half-hour windows. Track the share of time spent gathering, the variety of decisions, shortages and the shift toward independent production. Scripted play is a pacing check. Validate enjoyment separately with human playtests.

## Unified progression

Design for roughly 10–20 hours of eventual authored play with an open sandbox afterward. The current objectives cover the early game. Keep the larger roadmap private. Later development should add decisions and interactions that use previously earned capabilities. Repeating purchases at higher prices does not extend the intended playtime.

Use permanent world facts as the source of credit. Define counters in `src/development.ts` and milestones, development stages and project benefits in `src/chapter.ts`. Milestones recognize prior actions automatically. Each stage can accept a subset of its goals. Reaching a stage can satisfy a requirement or adjust capacity. Projects have a separate, deliberate cost paid once. Keep the game playable after the last available stage.

Use the shared requirements evaluator for both availability and simulation enforcement. All conditions apply together. Any one route can satisfy a set of alternatives. Gate journal visibility separately where even naming a goal would give away undiscovered content. When extending the game, add independently testable actions with stable IDs, measurable outcomes and at least one use in another system. Preserve earlier routes for existing worlds where possible.

The journal reads the same world facts and prices as the simulation. Store acknowledgement keys per world. Opening or refreshing a panel must never spend resources, grant rewards or reveal land. Check new branches with fresh starts, older worlds and alternate play styles.

## Living world

Let players learn a region by working there. Terrain, gathering and tools should suggest where to send the next expedition. Preserve the starting economy and keep settlement growth possible without a particular discovery. Only ordered surveys introduce new neighbours and hazards.

Give each community a reason to visit, a need that can change, and several ways to earn trust. Let the player leave a blocked trail, prepare or go around. Long-term cooperation should change how the player uses familiar buildings, workers and routes. Explain commitments before payment. Keep allegiances reversible and preserve established relationships when changing partners.

## Settlement management

Let a player reclaim surveyed resource tiles through an explicit permanent clearing confirmation. Do not award extra goods for clearing. Protect a reachable renewable starter source of each basic material. Deliberate planting can restore a cleared tile where an existing ability permits it.

Allow functional buildings to move on clear surveyed land for a modest transport fee while preserving their level, paid materials and assignments. Keep the farmhouse as a stable anchor. Demolish vacant buildings for partial salvage, preserving housing, earned development and saved goods. A trained worker may move to another compatible workplace with a free position and a reachable door, keeping their training, equipment and carried goods. Workers prefer productive round trips and share finite supplies. A nearby storehouse can shorten a delivery without replacing the worker’s assigned workplace. Stairs are a brief physical journey between the existing two levels.
