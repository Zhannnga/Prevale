# Prevale interface guide

## Visual language

Keep the animated valley visible behind the centered wordmark and separate translucent buttons. Choose a save on a separate screen. Keep play centered on the world. Use the top rail for stores and pack capacity, the bottom rail for orders, and a single right drawer for detail. Put tool and skill comparisons side by side. Short windows scroll inside a drawer. Preserve access to the pause button and navigation.

Use the shared CSS tokens in `src/style.css`. Warm neutral panels use translucent linen (#f4f0e7) with charcoal ink (#302d28), fine neutral rules and a subtle angular corner. Controls and HUD actions use semitransparent charcoal (#282723). Reserve amber (#a9652e) and pale gold for selection, focused actions and restrained details. Keep green for semantic success states. Use the same simple geometries and shallow shadows across the menu, pause overlay and drawers. Avoid heavy frames, decorative surface noise and stacked cards. Panels become slightly more opaque on narrow windows to keep text and icons readable. Favor simple alpha compositing so the visible world stays responsive.

Reserve Berkshire Swash for the wordmark. Use Alegreya for headings and names and Alegreya Sans for functional text. Latin WOFF2 files from Fontsource ship locally under the SIL Open Font Licenses in public/licenses. Keep body text at 14–15 px, small descriptions at 12–13 px and section headings at 17–28 px. Use 4 px increments, 8 px between related controls and 12–24 px of panel inset. Keep borders crisp, corners shallow and shadows short.

## Components and states

- Use `emblem` for 32-unit, dark-outlined SVG silhouettes and `bill` for compact, difficulty-adjusted material requirements. Use resource names in accessible labels. Pair icons with a short label or amount. Use the existing item illustrations and material palettes when extending the workshop.
- Use `button`, `message`, the drawer and the shared entry renderer for subsequent panels. Keep data-id values stable for input, journal links and automated tests. Preserve keyboard focus, open disclosures and scroll during live updates.
- Show only discovered companions in the gallery. Render portraits from the same costume and model as the settlement, caching each appearance once. Open a single profile from a portrait or a journal action. Keep recruitment, practice, advice and field actions tied to the existing simulation checks.
- Present journal objectives, active projects and completed accomplishments in separate readable sections. Show real progress and use the inventory for personal pack capacity, shared stock and automation targets. The handbook explains current mechanics and known professions. Use deterministic place names in player text and keep coordinates in internal action IDs.
- Use a named action when affordable, words for shortages, checks for completed items and a dashed anonymous seal for a concealed successor. Only draw real prerequisite edges. Never include undiscovered names in titles, accessibility text or hidden DOM. Determine eligibility from the simulation. Purchases must still be checked there.
- Keep tooltips supplemental. Use visible focus outlines, text alongside color, and a pressed state for navigation. Give acquisition feedback once on successful payment. Keep hover motion near 150 ms and reward motion below 600 ms. Respect reduced motion. The menu camera only drifts at high quality, independently of gameplay.
- Test at 1366 × 820 and 480 × 620 with `node tests/interface.mjs`. Check caption wrapping, unaffordable purchases, conditional branches, keyboard activation, cancellation and deletion. Run camera, browser and production subpath checks after layout changes.

## Reference notes

The [Pagonia player guide](https://cdn.steamstatic.com/steam/apps/2155180/manuals/Player_Guide.pdf?t=1696238204) and [Foundation settlement guide](https://wiki.polymorph.games/foundation/Starting_a_New_Game) informed the division of world actions and detail panels. The [Civilization VI manual](https://downloads.2kgames.com/civilization/vi/manuals/eu/CIV_VI_25TH_ONLINE_MANUAL_ENG.pdf#page=35) and [Forager skill guide](https://www.neoseeker.com/forager/faq/Skills) informed the prerequisite layout. Keep all art original.
