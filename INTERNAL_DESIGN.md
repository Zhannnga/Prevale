# Kingdom Ascension · Internal systems design and progression roadmap

Private development reference. Keep this document out of the player build. Keep discoveries, their conditions and future plans out of player-facing reports. GAME_DESIGN.md describes the player experience. This document tracks decisions, dependencies and remaining work. The content registries own the live numbers. Update the relevant sections and evidence when a rule changes.

## Direction and scope

Start with a tangible improvement to one person's daily work. Grow into a settlement where choosing what to do, where to go and whom to support matters more than repeating that work. The long-term target is roughly 10–20 hours of authored play with an enduring sandbox. Time bands describe the intended change in decisions. Never gate progression on elapsed time.

| Approximate hours | Decision and dependency | State and exit test |
| --- | --- | --- |
| 0–0.5 | Spend on a tool, pack, skill or household. A faster tool increases trips and pressure on nearby supply. | Playable. An early improvement leaves other desirable purchases. A collector can precede the explorer. |
| 0.5–2 | Invest earnings in people, capacity or expeditions. Turn discoveries into supplies now or persistent services. | Playable. A trained economy supports projects, multiple paths reach the charter and manual action remains useful. |
| 2–3 | Use guided travel, hospitality, local production and field logistics to grow a company. Choose one adviser according to the present bottleneck. | Playable in the current slice. Verify from earned goods, including changing priorities and revisiting a deferred site. |
| 3–5 | Choose how to use land and where to support travel. Compare compact production with dispersed sites, useful paths and optional housing. | First slice playable. Construction starts much earlier. The time band and sustained frontier use need human testing. |
| 5–8 | Connect distinct regional conditions, creatures and authored people to preparation and the use of local routes. | Planned. Every threat has a readable way out. Resolve some goals through knowledge or cooperation. Avoid constant combat. |
| 8–12 | Introduce contact with other societies through repeatable, bounded exchanges and mutually exclusive commitments. | Planned. Domestic production and relationships must both have a role. No single exchange can produce unlimited wealth. |
| 12–16+ | Bring civic, exploration and diplomatic accomplishments together in a founding objective. Let at least two combinations of accomplishments support a final undertaking. | Planned. Validate recovery from poor earlier choices. Leave the same world playable without a compulsory reset or upkeep spiral. |

Schedule work by dependencies. First test settlement layout and adviser tradeoffs, then build one regional challenge end to end, then validate sustained contact and exchanges. Reserve the final undertaking until these loops support independent play. Extra hours should come from contrasting approaches and optional undertakings.

## Live dependencies and design decisions

| System | Inputs and opportunity costs | Consequences and safeguards |
| --- | --- | --- |
| Gathering and practice | Accessible sources, time, shared supply and bag space. Optional strikes spend earned focus. | Training and equipment have separate benefits. A fresh source pays promptly. Keep continuous play viable. Count distinct worked locations up to the highest relevant goal. |
| Equipment and skills | Spend stored goods on a visible successor or permanent skill. | Measure time per delivered load, including walking. Preserve caps and avoid multiplicative output loops. Tools also qualify for field options. |
| Construction and employment | Land, beds, workstation access, local resources, training and storage compete with gear. | A household can provide early help. Larger crews depend on accessible sources, physical trips, rest and actual deliveries. Retain a way to gather without staff. |
| Building by hand | Use surveyed clear tiles and stored goods. Foundation and wall costs compete with early tools. A shed unlocks stone walls and limited chest storage. A hall enables slate. | No objective requires custom building. Furniture occupies one slot and remains passable. No worker beds or extra job slots from hand-built rooms. |
| Hospitality and travel | After a hall and trail project, compare an inn with an additional workplace. Place it near several crew bases or close to a frontier departure. | Offers hosting as an alternative to home, beds and a shorter break within range. Actual deliveries qualify an upgrade, widening coverage and accelerating trips launched there. Bonuses from overlapping inns never stack. |
| Settlement and journal | Earned facts, multiple routes and deliberately paid projects. | Metrics credit existing work. Separate the first visible hint from eligibility. Menus read the same action guards and adjusted prices as the simulation. Opening a page grants nothing. |
| Expedition and geography | Pay once for a route from the current position to a known border. The player commits supplies before seeing the terrain. | Only arrivals reveal adjoining tiles. Persist both legs. Distinct survey methods trade cost for direction, coverage or likelihood of a useful find. An all-water trip maps terrain without advancing land practice. |
| Discoveries and preparation | Spend time visiting the site, then resolve one option or leave. Look at the cost of returning as well as the cost of acting now. | Pay atomically, persist unresolved sites, record irreversible choices once. Make routes around danger possible. A blocker can occupy only a survey leaf. |
| Company | An introduction permits a contract. A local welcome consumes more food and uses a different observable accomplishment. | No worker slots, gift grind, daily decay or free production. The two contracts are alternatives. Neither bypasses the personal meeting. |
| Development and trust | Practice and investment teach a field technique. Useful outcomes after recruitment build non-decaying trust, even before mastery. | A developed, trusted companion can advise when supporting infrastructure is present. Only one seat is active. Changing it at home costs provisions and requires the explorer to be idle. Base field skills stay available. |

### Construction and access

- Keep part IDs, prices, material gates and benefits in `src/content.ts`. A tile holds separate floor, furnishing, roof and four edge slots per storey. Shared edges have one owner. Doors, windows and walls replace each other. Solid edges stop passage and local interactions in either direction. Reuse that query for future threats. No defensive rewards yet.
- Build from ground level. An upper floor needs its own foundation and a walkable connection to a stair landing. Protect supports and the last return path during replacement and removal. Keep a route around ground barriers, preserve workers’ returns and both legs of paid expeditions. Workers use ground paths. The hero changes floors explicitly. Local routes remain bounded.
- Previews and commits share the same plan. Rotating within a slot preserves the original payment. Replacement credits partial salvage before charging the new cost in one transaction. Round salvage down per good. A capacity decrease pauses further automatic deliveries at the limit and preserves all inventory. A path affects time spent walking on it, without rerouting for the fastest surface.
- Schema 10 adds the frame table, paid materials, hero storey and optional departure benefit. Older worlds start with no hand-built pieces. Validate layers and access at load. Replace the frame table on edits to invalidate storage and worker routes. Batch geometry with terrain and rebuild affected chunks. The editor and indoor view cut away layers across the map.

### Current relationships

- Linn connects directed exploration, investigation and mapmaking. Credit guided sites upon resolution. Retain their provenance across a save. The survey kit gives a trusted adviser a recurring use on ordinary trips. Coverage, navigability and the need to order each trip remain constraints.
- Oswin connects restored or planted food and timber to worker placement. Both personal and worker harvests build trust from goods actually taken. Recovery applies only to managed plots, excluding starter supplies. Placement is finite, and recovery continues on active simulation time.
- Bren connects deliveries and field posts to trade. Goods carried to a post earn trust. Remote pack transfers and empty visits earn none. With the market in operation, the appointment improves exchange terms and access while preserving delivery-backed limits.
- The investigation chain accepts workforce or company preparation, then checks practical exploration or specialist assistance and ultimately settlement maturity. A restored network has a separate civic use. Re-evaluate whether travel savings justify the investment on compact maps.

### Content distribution and readiness

Keep stable IDs and independent seeded streams. On a successful survey compare clear new cells using the surveyed natural terrain next to each cell. Planted resources must never manipulate geographical suitability. Use regional variation, preferred terrain, spacing and individual rarity to vary introductions. Prefer separated sites. Count missed eligible surveys and give overdue opportunities priority even in an unsuitable region. A blocked prerequisite, an all-water order or a cooldown never consumes the fallback budget. Resolve ties deterministically. Avoid a compulsory direction or a requirement for a single rare biome.

Give ordinary sites short repeat protection and terrain weights. Keep unique sites in history after resolution. Preserve older coordinates exactly. Treat a previously resolved location with no saved coordinate as unknown. Never invent its position. Keep the same seed and action history reproducible across reloads. Different routes may yield different worlds. The camera, menu and worker loops cannot reveal tiles.

Give each character a recognizable medieval silhouette, motivation, individual terms, an action and a continuing civic use. Introduce people via evidence in the world. Keep the name, portrait and abilities out of previews. A challenge should show its stakes before commitment. The current wildlife encounter permits withdrawal, provisioned diversion or a prepared response. No surprise damage or required combat. Keep threats occasional and avoid making every problem a stat check.

## Economy and difficulty

- Compare choices by time to deliver goods, storage headroom, depletion, access to the next action and what else the same stock could buy. Tune prices, availability and effort together. A manual tool must not replace exploration, housing or workforce investment.
- Use the existing difficulty multipliers and rounding once per payment. The gentlest setting must still lose goods on a round trip through the best available exchange. Limit trades by delivered goods. Keep voluntary appointment changes affordable but meaningful.
- Increase complexity through preparation and competing commitments. Start with a reversible choice, then a deferred opportunity, then a task that benefits from another system. Preserve at least one route that requires no specific undiscovered person.
- Keep renewable starting supplies, uncapped manual deliveries and basic movement available after spending mistakes. Preserve optional strikes and the early worker target around 30–50% of effective player production. Recheck it when changing travel, yield or recovery.
- Prefer the familiar gathering-game rhythm of short feedback and visible purchases, the settlement-game tension of location versus throughput, and the adventure-game practice of returning with knowledge. Adopt a pattern only when it changes a decision here.

## Evidence, gaps and next validation

The current automated suite compares 18 two-hour runs across three seeds, three investment priorities and two input styles. Six settlement continuations use earned stock, exercise both recruitment approaches and reach an advisory appointment in roughly 160–174 simulated minutes. A separate placement sample uses 48 seeds, prepared settlements and two exploration directions. This isolates distribution from affordability. The sample found different introduction orders and no stranded approaches. Human playtime still requires direct observation.

Automated construction checks cover partial salvage on all difficulties, unsupported edits, doorway and worker routing, hosting, travel, storage, and resuming upstairs. In paired runs on seeds 12, 52 and 99, adding a small shelter, replacement window, chest and path moved paid recruitment from about 40 to 41 simulated minutes. A footprint trial with a shed and hall found a clear starting inn lot on 88 of 100 seeds at radius 1.25 versus 27 at 1.5. The actual unlock follows exploration. The Chrome stress fixture drew 45 frames in 1.5 seconds at the 30 FPS setting with 1,000 synthetic lots and roofs visible. This measures steady rendering, not placement latency or long saves.

1. Human tests should compare hospitality and regular recruitment before and after automation. Check whether the collection explains trust and the cost of changing advisers without extra instruction.
2. Measure which advisers players keep on compact and extended maps. Hand-built pieces can be dismantled. Functional sites and field placements remain permanent. Evaluate relocation with preserved depletion, active routes and worker assignments. Test dense builds for layer-switch stalls, long detours, save size and the readability of walls around the hero.
3. Add long-distance travel and irregular terrain stress cases before regional expansion. Local pathfinding is bounded. Existing maps retain legacy sites, and only new surveys use current placement weights.
4. Difficulty currently varies purchasing power. Compare surplus, shortages and recovery after mistakes at each setting before adding difficulty-specific encounter behavior. Keep withdrawal free.
5. Extensive relationship narratives, autonomous hostile actors, inter-society gameplay and the conclusion remain outside this milestone. Require play evidence for the next dependency before expanding the catalogue.

Use simulation-only fixtures in tests. Test fresh, migrated, partly depleted, travelling and completed states, including stale UI commands and interrupted sessions. Run the full regression suite, production build, browser gameplay and camera checks. Record changed assumptions and any unresolved failures here.
