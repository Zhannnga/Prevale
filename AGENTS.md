# Kingdom Ascension

Read GAME_DESIGN.md and INTERNAL_DESIGN.md before changing gameplay. Stay within the current milestone. Preserve saved worlds and any original prototype. Never list undiscovered content in UI, release notes or development summaries.

- Use TypeScript, Vite and Three.js. Run `npm ci` and `npm run dev -- --host 127.0.0.1`. Keep each feature group runnable.
- Keep simulation independent of Three.js and the DOM. World generation is deterministic. Only ordered explorer expeditions extend the starting map. Camera motion must never mutate discovery.
- Extend the registries in src/content.ts and src/chapter.ts with stable IDs and reusable effects. Keep prices, presets and tuning there. Spend stored goods atomically. Guard actions in the simulation even if UI controls are hidden.
- Migrate schema and ID changes in src/persistence.ts. Keep unknown versions intact. Never advance time on load.
- Preserve chunk disposal and batching. Test the 30 FPS setting and suspend inactive work. No desktop packaging yet.
- Run `npm test` and `npm run build`. With Chrome installed and the dev server on 127.0.0.1 port 5173 run `node tests/browser.mjs` in another shell. Use accelerated simulation for long progression checks. Keep test shortcuts out of the player build.
- Reject fog in movement, routes and resource queries. Keep expedition eligibility hidden. Validate orders and charge supplies once, then persist the outbound and return paths.
- Use the shared ecology ledger for every harvest. Keep recovery on simulation time and refresh affected chunks. Preserve renewable starting supplies, legacy placements and discovered land across migrations.
- Keep early skill purchases accessible and major milestones earned. Define requirements, effects, production rates, equipment and prices in content registries. Enforce prerequisites in the simulation and hide unmet branches from menus.
- Check several spending patterns with accelerated play, including inefficient decisions. Preserve purchased abilities, worker development and active expeditions when migrating saves.

## Permanent design responsibility

Act as the game's systems designer and engineer. Treat requests as desired experiences and major features. Identify, implement and test the supporting rules needed for a coherent playable whole without waiting for an exhaustive specification. Use familiar genre patterns as design references, preserve the medieval light-fantasy setting and justify additions by the current milestone. Keep management light and defer unrelated scope.

Read INTERNAL_DESIGN.md alongside GAME_DESIGN.md before gameplay work. Maintain that internal roadmap with each systemic change. Record current dependencies, intended choices, unverified assumptions, gaps and the next validation work. Keep its undiscovered details out of player assets, release notes and reports.

- Trace each change from discovery and readiness through payment, use, feedback, recovery and lasting value. Consider alternative routes, difficulty, geographic fit, rarity, opportunity costs, exploits and softlocks wherever relevant. Avoid adding subsystems without a meaningful decision.
- Put content and tuning in registries, including src/frontier.ts. Keep stable simulation rules and a single source of truth for journal, interface and action checks. Protect hidden content, earned progress and procedural consistency.
- Verify interacting systems on multiple seeds and investment paths, including poor preparation, scarce resources and save/resume. Distinguish automated balance evidence from human playtesting.

## Milestone delivery

After completing and testing every development milestone, commit all relevant changes and push them to the current GitHub development branch. Include the latest commit hash in the completion report. Review staged files before committing and always exclude local saves, credentials and secrets. Keep completion reports spoiler-free.

## Resource-efficient development

- Use targeted searches for structure and relevant symbols before opening large files. Read only the sections necessary for the current milestone.
- Use deterministic Python, Node or shell scripts for repetitive transformations, bulk extraction, asset processing, simulation summaries and log filtering. Keep raw datasets, full logs and unrelated source out of model context.
- Reuse registries, components, assets and established architecture. Avoid unrelated refactoring, duplicate documentation and repeated whole-project audits.
- Run focused tests while developing and one full regression suite before the final commit. Summarize passing output and inspect detailed failures. Use a few representative browser screenshots to validate layout and interaction.
- Keep updates and handovers concise and spoiler-free. Maintain confidential design notes separately from player-facing material. Efficiency must preserve saves, gameplay correctness and meaningful verification.
