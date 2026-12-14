# Kingdom Ascension

Read GAME_DESIGN.md before changing gameplay. Stay within Phase 1 unless explicitly directed. Preserve saved worlds and any original prototype. Never list undiscovered content in UI, release notes or development summaries.

- Use TypeScript, Vite and Three.js. Run `npm ci` and `npm run dev -- --host 127.0.0.1`. Keep each feature group runnable.
- Keep simulation independent of Three.js and the DOM. World generation is deterministic. Exploration belongs to characters. Camera motion must never mutate discovery.
- Extend the registries in src/content.ts with stable IDs and reusable effects. Keep prices, presets and tuning there. Spend stored goods atomically. Guard actions in the simulation even if UI controls are hidden.
- Migrate schema and ID changes in src/persistence.ts. Keep unknown versions intact. Never advance time on load.
- Preserve chunk disposal and batching. Test the 30 FPS setting and suspend inactive work. No desktop packaging yet.
- Run `npm test` and `npm run build`. With Chrome installed and the dev server on 127.0.0.1 port 5173 run `node tests/browser.mjs` in another shell. Use accelerated simulation for long progression checks. Keep test shortcuts out of the player build.
