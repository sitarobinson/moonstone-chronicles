# Brief for Codex: bring the temples up to Sunvale's standard

Repository: moonstone-chronicles. Follow AGENTS.md: batch static meshes with `bake`, keep animated pivots separate, use simulation time for animation, keep offline play working, verify in a WebGL 2 browser.

## Goal

Sunvale looks rich and believable. The temples look like a step down. Make the temples match Sunvale's level of detail, lighting and depth.

"Realistic" here means as convincing as Sunvale: real light and shadow, worn and irregular materials, believable spaces. Keep the game's stylised shapes and proportions. No photographic textures, so the chibi characters still belong in the scene.

## Why Sunvale looks better (fix these)

1. **Lighting.** Sunvale has a sun with shadows, sky light and haze. Temples reuse a single coloured directional "sun" (`web/rendering/light.js`, the `if(temple||studio)` branch), so rooms are lit evenly from outside. The lamps and stained glass only glow; they don't light anything.
2. **Surfaces.** Sunvale's paths are irregular stones, each with its own shape and tint (see the path code in `web/scenes/sunvale/village.js`). The temple floor in `floor()` in `web/scenes/dungeon.js` is a uniform 12×12 grid of square tiles.
3. **Density.** Sunvale layers flowers, props, buildings and distant scenery. Temple rooms are mostly empty floor.
4. **Repetition.** Every wall in every room is the same module (`column()` and `windowBay()` in `buildChamber()`).
5. **What's overhead.** Above the temple walls is a dark void with stars.

## Phase 1: pilot the Temple of Dawn only

Do these in the entrance gallery, one puzzle room and the guardian room. Then **stop and send screenshots for review** before touching other rooms or temples.

1. **Interior lighting (the biggest win).** In temples, replace the outdoor-style sun with interior light: low ambient and hemisphere fill, then 3–5 warm point or spot lights placed at actual lamps and window bays. One key light casts shadows. Let the floor show pools of light and darker corners. Add soft light shafts from the windows using additive transparent planes. Keep frame rate acceptable on a laptop.
2. **Floor.** Replace the square-tile grid with irregular flagstones, like Sunvale's paths: varied shapes, per-stone tint, worn edges, a few cracks, and a runner or inlaid path leading to the north gate. **The centre of the floor must stay calm and low-contrast, so red attack telegraphs remain easy to read.** Put most detail near the walls.
3. **Walls.** Break the repetition: alternate bay designs, vary stone block tints, add wear (chipped edges, darker grime near the floor, a damaged section or two). Give the Dawn temple sun motifs: sun discs instead of diamond banners, gold and sandstone.
4. **Overhead.** The camera looks down from high above, so **do not add a full ceiling**; it would block the view. Instead, top the walls with heavy cornices, add roof beams or arches spanning the far wall, let chains and lanterns hang into view, and replace the stars with a dark vaulted gradient.
5. **Fill the room.** Add props at about Sunvale's density: braziers, urns, offering tables, a fallen column, sun statues in niches, rugs. **Keep walking lanes, doorways and every puzzle footprint clear.** Props must not change collision unless you also update `web/gameplay/reaches.js` and its tests.
6. **Atmosphere.** Dust motes drifting in the light shafts, plus slight distance haze.

## Phase 2 (after the pilot is approved)

Apply the same approach to the other rooms and temples, each with its own identity:

| Temple | Identity |
| --- | --- |
| Dawn (Sunvale) | Sandstone and gold, sun discs, warm light shafts. |
| Lantern Crypt (Gloamwood) | The darkest temple. Candles and hanging lanterns as the only light, moth carvings, low mist. |
| Rain Temple (Orchid Wilds) | Water channels and puddles near the walls, moss and vines, rain falling through a broken section overhead. |
| Sky Temple (Cloudspire) | Pale stone and ice, crystal columns, cold blue light, drifting snow. |

Also give each room one recognisable feature (for example a floor inlay matching its puzzle), and make temples look revived after their guardian falls (`r.cleared`, the `restored` preview).

## Don't change
- Floor height. Movement and jumping assume a flat temple floor, so no raised daises or sunken areas.
- Puzzle positions and sizes. Collision and tests depend on them.
- The four-wall structure of `buildChamber()`. Previews hide the wall facing the camera.
- `buildChamber()` as a generator that yields between pieces, so loading stays smooth.

## Where things live
- `web/scenes/dungeon.js`: `finishes`, `floor()`, `column()`, `windowBay()`, `passage()`, `grille()`, `buildChamber()`.
- `web/rendering/light.js`: temple lighting branch. `web/scenes/stage.js`: rendering.
- `web/scenes/puzzleRoom.js`, `challengeRoom.js`, `wingGames.js`: puzzle props.
- `web/scenes/materials.js`: shared materials.
- `web/scenes/sunvale/village.js`: reference for Sunvale's stone paths and detail.

## Screenshots at every step
Before changing anything, take screenshots from these links. Retake them after each step and include both sets in your report:
- `?temple=1&opening` (doors)
- `?temple=1&inside` (entrance gallery)
- `?temple=1&inside&wing=2` (Orrery)
- `?temple=1&inside&boss` (guardian room, check the attack telegraphs stay readable)

## Checks
- Run `npm run build`, then `npm test`.
- Check frame rate in the guardian room during an attack.
- Report the branch, commit, push status, checks, screenshots, preview URLs and the time they were taken.
