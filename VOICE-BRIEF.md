# Brief for Codex: record villager lines and wire up stage dialogue

Repository: moonstone-chronicles. Follow AGENTS.md.

## How recordings are paired (do not break this)

- `vite.config.js` maps `web/voices/lines.json` by position: entry *i* of an actor's array plays `web/voices/<Actor>-<i+1, two digits>.mp3`.
- Never delete or reorder entries. Editing text in place is fine; then re-record that one file under the same name.
- `Traveler-NN.mp3` is the Heroine voice and `Hero-NN.mp3` is the Hero voice. Both read the same `Traveler` caption, so record each Traveler line twice.
- Match the existing files: MP3, 24 kHz, mono, about 80 kbps. Use each character's existing voice and listen to their current files for tone and pace.
- Read the caption in `lines.json` exactly as written. Playback looks the text up by exact match, including curly apostrophes (’) and ellipses (…).

## Part 1: re-record lines whose text already changed

These captions were rewritten in place. The game already shows the new text, but the old recording still plays. Re-record each file from its current caption in `lines.json`:

Traveler-04, Traveler-05, Traveler-06 (and Hero-04, Hero-05, Hero-06), Lio-05, Lio-06, Lio-12, Lio-16, Pip-09, Fern-03, Fern-13, Mira-01, Mira-05, Nell-06, Nell-07, Nell-09, Bram-02, Bram-04, Poppy-02.

## Part 2: record and append new stage lines

Append these to the end of each actor's array in `lines.json`, in this order, and record them under the numbers shown. Add the caption and the MP3 in the same change, because `npm test` fails if a caption has no recording.

**Traveler** (`Traveler-27` and `Hero-27`)
27. Any advice for the road?

**Lio** (`Lio-19…24`)
19. Three sunstones! I’ll ink a little sun on the temple doors.
20. Watch the gems above the stairs. Light all three and the way opens.
21. The crypt was empty? Then whoever took it kept walking east. I’ve never mapped past the Delta.
22. In the Wilds, your father marked two ruins with a little orchid. One southwest, one northeast.
23. Three notes. Your father would be humming them right now.
24. Cloudspire has a ridge on each side of the path. Light a beacon on both and the temple will know you’re coming.

**Pip** (`Pip-12…17`)
12. All three! I knew it. I’ve put a loaf in to celebrate.
13. The temple’s at the top of the lane, under the copper dome. Take a snack. Fighting is hungry work.
14. Fern says the lanterns in the crypt hummed. My starter’s been bubbling in threes ever since.
15. Toto barked at the west window all morning. I think he knows where you’re going next.
16. You smell like rain, and Toto smells like a wet rug. Come in and warm up.
17. The pass gets icy. Take the left bridge first. Lio told me, and Lio’s never wrong about a road.

**Bram** (`Bram-12…17`)
12. An apple for each sunstone! Well, one. Toto ate the other two.
13. In Gloamwood, things drop from the sky. Watch for shadows and keep moving.
14. Pip says you came back from the forest without a scratch. Toto, maybe one.
15. I traded through the Delta once. Stand on the pink seed beds, both of them, and the lily pads will grow you a bridge.
16. I packed you chestnuts for the mountain. Wrap them up, they cool fast.
17. The Embers up there throw fire. Run sideways, never straight back.

**Fern** (`Fern-16…18`)
16. Going into the temple? I’d rather sell you a potion than patch you up.
17. Mind the Splashers in the Wilds. They spray, but they don’t chase. Just step aside.
18. It’s cold enough up there to freeze a potion. Keep one in an inside pocket.

**Mira** (`Mira-07…09`)
7. Marsh mud on the hem already! Bring it by and I’ll brush it out.
8. Someone came in last week wanting a hooded cloak in a hurry. Paid with coins I’d never seen.
9. Cloudspire? You’ll want wool. That cape is lovely, but it’s mostly lace.

## Part 3: wire the stage lines in

Stages, worked out from existing state (`g.count`, `g.done`, `g.reaches.bosses[i].hp`, `g.reaches.won`):

| Stage | Condition |
| --- | --- |
| 0 Start | fewer than 3 sunstones |
| 1 Temple open | 3 sunstones, Sunplume not defeated |
| 2 After Sunplume | `bosses[0].hp` is 0 |
| 3 After Nightglass | `bosses[1].hp` is 0 |
| 4 After Mossfang | `bosses[2].hp` is 0, Moonstone not yet won |
| Won | existing favor logic, unchanged |

In `web/gameplay/neighbors.js`, give Pip, Lio, Bram, Fern and Mira a `stages` array of `[greeting, answer]` and have `conversation()` choose by stage. At stage 0 the existing per-villager question stays. From stage 1 on, the traveler asks **“Any advice for the road?”** (in `web/main.js` `talk()`), so the answer always matches the question. Fern and Mira only use the greeting, because asking them opens the shop or the fitting.

| | 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- |
| Pip | Pip-01 / Pip-02 | Pip-12 / Pip-13 | Pip-03 / Pip-04 | Pip-14 / Pip-15 | Pip-16 / Pip-17 |
| Lio | Lio-06 / Lio-07 | Lio-19 / Lio-20 | Lio-08 / Lio-09 | Lio-21 / Lio-22 | Lio-23 / Lio-24 |
| Bram | Bram-02 / Bram-01 | Bram-12 / Bram-04 | Bram-03 / Bram-13 | Bram-14 / Bram-15 | Bram-16 / Bram-17 |
| Fern | Fern-01 | Fern-16 | Fern-03 | Fern-17 | Fern-18 |
| Mira | Mira-01 | Mira-01 | Mira-07 | Mira-08 | Mira-09 |

## Part 4: tests and checks

- `test/delivery.test.js` checks that every `conversation()` line has a recording. Extend its prop list to cover each stage, for example `{count:3}` and `{done:true,reaches:{bosses:[{hp:0},{hp:1},{hp:1}]}}`.
- In `test/game.test.js`, assert that Pip, Lio, Bram, Fern and Mira return different lines at each stage.
- Run `npm run build`, then `npm test`. Then play in a WebGL 2 browser: talk to each villager at stages 0–4 (use `?region=` and the victory preview links in README.md) and confirm caption and voice match.
- Report the branch, commit, push status, checks and any lines that couldn’t be recorded.
