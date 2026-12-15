# Kingdom Ascension

Read GAME_DESIGN.md before changing gameplay. Stay within Phase 2C unless explicitly directed. Preserve saved worlds and any original prototype. Never list undiscovered content in UI, release notes or development summaries.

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
