# Repository Guidelines

## Moonstone Chronicles

This single-player Three.js adventure follows a traveler and Toto across four regions. Keep exploration available after each guardian falls. The Sunvale bell rings automatically after Sunplume. The optional dragon patrol runs with `?dragon`. See [README.md](README.md) for controls and previews.

## Project structure

- `game.js` owns movement, collisions and interactions. `web/reaches.js` controls region progression, combat and temple locks. Keep visual gates and movement bounds aligned.
- `main.js` handles input, audio and the HUD. `game.html` contains the page template and styles.
- `web/stage.js` coordinates rendering. `web/islands.js`, `web/dungeon.js` and `web/doorway.js` build regions and temple interiors.
- `web/heroes.js`, `web/cast.js` and `web/acting.js` share character models and poses with `web/studio.js`. Keep animated pivots separate when batching static meshes.
- Keep captions in `web/voices/lines.json` paired with their numbered recordings. `Previews/` contains documentation images.

## Development

Use Node.js 22.12 or later. Run `npm ci` after dependency changes. Use `npm start` to open the game or `npm run dev` to start the watcher alone. Save changes in the sources. Rebuild with `npm run build` to regenerate `index.html` and `revision.js` together. Keep offline play working.

Follow the surrounding JavaScript style with ES modules, single quotes, one space per indentation level and camelCase names. Use simulation time for animation so studio clips can seek backward.

## Verification and handoff

Run `npm run build` then `npm test`. Extend `test.js` for simulation and scene behavior or `test-live.js` for delivery and refresh. Verify rendering separately in a WebGL 2 browser. Walk past the lamps, enter and leave a cottage with Toto, toggle the map with **V** and restart with **R**. Include a preview URL and time for visual changes.

When using Git, inspect the branch and configured remotes before syncing. Preserve local changes. Fetch before integrating and fast-forward a clean branch when possible. Include regenerated outputs with their sources. Report the branch, commit, push status, checks and outstanding work.
