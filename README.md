# Moonstone Chronicles

A traveler and Toto arrive in Sunvale for one night. By morning, the Moonstone has vanished and the creatures along the road have turned hostile. Lio recognizes your father’s journal and hands you an unfinished map. Follow the three notes in its pages across four regions, free their temples and find your way home.

![The traveler and Toto on the road to the Temple of Dawn in Sunvale](Previews/Village.png)

[Play online](https://moonstone-chronicles.web.app/) · [Getting started](#getting-started) · [Opening cinematic](#opening-cinematic) · [Controls](#controls) · [Regions](#the-four-regions) · [Sunvale](#life-in-sunvale) · [Dragon](#dragon-preview) · [Temples](#the-four-temples) · [After the Moonstone](#after-the-moonstone) · [Studio](#character-studio) · [Screenshots](#screenshots) · [Development](#development)

**First visit?** Start with the [controls](#controls) and press **J** in the village for your next clue. The [sunstone locations](#finding-the-sunstones), [temple guide](#the-four-temples) and [story outline](STORY.md) contain spoilers.

## Getting started

[Play Moonstone Chronicles](https://moonstone-chronicles.web.app/) in a WebGL 2 browser. The hosted game keeps its own browser save, separate from local and offline copies.

**Play offline** by opening `index.html` in a browser with WebGL 2. The page includes the engine, art, music and recorded dialogue. Keep `revision.js` beside it to reload an open local file after a new build.

**For development with Vite**, use Node.js 22.12 or later and npm. Run these commands from the `moonstone-chronicles` folder.

```sh
npm ci
npm start
```

The server opens [the game](http://127.0.0.1:5173/) in your browser. If port 5173 is busy, use the address printed in the terminal. To use a preview link on another port, append its query string, such as `?studio=wisp`, to that address. Stop the server with **Ctrl+C**.

### Customize the traveler and Toto

Choose **Customize character** before **Begin story**, open [the character creator](http://127.0.0.1:5173/?creator) directly, or press **Esc → Customize character** during play. Drag the preview to turn the pair.

- **Traveler** offers a Heroine and a Hero, each with three hairstyles, five outfit designs and a voice for the opening story and replies to villagers.
- **Colors** sets hair, eyes and skin. **Outfit** sets the cut and main color.
- **Gear** offers silk, leather or armored gloves. **Match outfit** keeps the sword grip, sheath, boots and cuffs in sync with outfit changes, including fittings at Mira’s. Choose a swatch to give them a separate color.
- **Toto** lets you choose a dog or cat, a one-tone or two-tone coat and a collar color. Pick the main color and, for two-tone coats, the markings. Each pet remembers its own coat when you save.

**Reset to default** keeps Hero or Heroine selected and restores the original colors, clothes and companion. **Save character** remembers your choices in this browser’s local storage.

### Saving an adventure

Select **Save** beside **Controls** or press **Esc → Save / Load**. Choose one of three slots for a point you can return to. Each shows the location, time and sunstone count. Loading a slot in the regular game makes it your new autosave. **R** starts over after confirmation and keeps the manual slots.

The regular game autosaves every 15 seconds during play, at major milestones and when you leave the page. It keeps your explored paths, sunstones, crate stacks, puzzle progress, enemy health, purchases and cottage layout. Saves made indoors in Sunvale, on a porch chair or in midair resume from a safe spot. Clearing site data removes your saves.

**Preview links** open a separate session with autosave off. Save a preview to a manual slot, reopen the regular game without query parameters and load that slot to continue.

## Opening cinematic

https://github.com/user-attachments/assets/455841ae-86b9-4a6e-be33-f3f223dc1e2d

[Replay the introduction on the local server](http://127.0.0.1:5173/?intro) or choose **Begin story** on your first visit. Press **Space** to advance or **Esc** to skip.

[Read the story and open questions](STORY.md) or [download the introductory video](Previews/intro-web.mp4). The video is a recorded playthrough. The in-game introduction uses your saved traveler and companion.

## Controls

| Control | Action |
| --- | --- |
| W / S or ↑ / ↓ | Walk forward or backward |
| A / D | Step sideways |
| Shift / Space | Run / jump outdoors |
| Drag or use ← / → | Look around or turn. Release near a quarter turn to line up with a village street. |
| C or hold right click | Close-up outdoors |
| E | Talk to a villager, shop, open a chest or get in and out of bed |
| **F** | Tap to strike the nearest visible enemy ahead within 10 m. Hold to spin repeatedly and hit enemies within 2.25 m on all sides. The sword grants three seconds of protection once every five seconds. |
| **B** | Use a Star Bomb to hit visible enemies within five metres. Recharges in eight seconds. |
| H | Drink a purchased red potion |
| **V**, J | World map, journal |
| **Y** | Local sky, moon phase and lighting previews |
| **I** | Open the furniture inventory after the feast |
| Esc, ?, M | Pause or close a panel, show controls, toggle sound |
| **R** | Restart the adventure and keep manual save slots |

### Touch, accessibility and sound

Drag on the left to walk and on the right to look. Tap **Run** to toggle sprinting. Open **Controls** and select **Show movement buttons** to turn and walk by tapping or holding buttons. Running and jumping have no stamina cost.

Tap **Sword** to slash, hold it to spin, or tap **Star Bomb**. Tap the red potion count to heal. You can’t use items while sleeping. Use **Tab** and **Shift+Tab** to navigate menus and **Esc** to return to play.

The introduction and conversations have captions. Combat warnings and the Moth Choir sequence also appear as text. The game uses your device’s reduced motion preference for cutscenes. Click or press a key to enable sound. Open **Esc → Music player** to [hear the five tracks](http://127.0.0.1:5173/?music) and set music volume separately from sound effects.

## The four regions

Walk from each region into the next crossing. The first three guardians open a trail gate when defeated. The compass points toward the trail once you leave the temple. Use the pictures below to recognize each arrival.

| Arrival | Where to go |
| --- | --- |
| [![The traveler and Toto on Sunvale’s cobbled street between the bakery and fruit trees](Previews/Sunvale.png)](Previews/Sunvale.png) | **Sunvale** · Region 1<br>Find three sunstones outdoors in Sunvale to open the Temple of Dawn. When the bell rings, take the west trail. |
| [![Fireflies over the wooden footbridges of Firefly Marsh](Previews/FireflyMarsh.png)](Previews/FireflyMarsh.png) | **Firefly Marsh** · Crossing<br>At the first fork, go left for the spring or right to cross the marsh toward Gloamwood. |
| [![A purple path between glowing mushrooms at the entrance to Gloamwood](Previews/Gloamwood.png)](Previews/Gloamwood.png) | **Gloamwood** · Region 2<br>Light the flower with one spark first, then the ones with two and three. After the Lantern Crypt, take the east trail. |
| [![Giant lily pads branching across Lotus Delta](Previews/LotusDelta.png)](Previews/LotusDelta.png) | **Lotus Delta** · Crossing<br>Explore both branches of the lily pad trail. Step on both pink seed beds to grow the last bridge to Orchid Wilds. |
| [![Rain falling on the fork in the trail through Orchid Wilds](Previews/OrchidWilds.png)](Previews/OrchidWilds.png) | **Orchid Wilds** · Region 3<br>Defeat the Orchid Wisps in the southwest and northeast ruins to open the Rain Temple. Take the west trail into the mountains. |
| [![Snow falling over the icy stone bridges at Frostwind Pass](Previews/FrostwindPass.png)](Previews/FrostwindPass.png) | **Frostwind Pass** · Crossing<br>Take the left bridge first. Follow the icy bridges back to the middle, then head north toward Cloudspire. |
| [![The traveler and Toto arriving among the snowy pines and blue crystals of Cloudspire](Previews/Cloudspire.png)](Previews/Cloudspire.png) | **Cloudspire** · Region 4<br>Light the beacons on both ridges and climb to the Sky Temple. Listen for a familiar tune as you explore. |

Press **V** to pause and open the [world map](http://127.0.0.1:5173/?map). All four regions and three crossings form one continuous route from Sunvale to Cloudspire. North points right in landscape and up in portrait. The arrow shows your position and heading. Unexplored ground stays grey.

Press **+** or **Find me** to see nearby shops, gates and landmarks. Tap a visited area to inspect it, tap a landmark to zoom closer, and drag or use the arrow keys to pan. The wheel and **−** / **+** buttons change scale. **Fit** restores the overview. Inside a temple, choose **Temple room** to see doors and puzzle clues. Monsters stay off the map.

Choose **Travel here** under another visited region’s name in the overview to reach its outdoor starting point with Toto. The map stays open while scenery loads. Press **Esc** to cancel the trip. Press **V** or **Esc** to resume.

### Between temples

![Mistwing, Bramblecap, Orchid Wisp, Splasher and Ember](Previews/Roaming.png)

Watch for bomb-throwing [Mistwings](http://127.0.0.1:5173/?studio=mistwing) and tumbling [Bramblecaps](http://127.0.0.1:5173/?studio=bramblecap) in Gloamwood. In Orchid Wilds, sidestep the [Splasher’s spray](http://127.0.0.1:5173/?studio=splasher). In Cloudspire, watch for the [Ember’s fireballs](http://127.0.0.1:5173/?studio=ember). Move away to break pursuit.

Meet the Orchid Wisps at the [southwest ruin](http://127.0.0.1:5173/?region=3&wisp) and [northeast ruin](http://127.0.0.1:5173/?region=3&wisp=2), or inspect their idle, attack and hit animations in the [studio](http://127.0.0.1:5173/?studio=wisp).

With the [local server](#getting-started) running, preview [Sunvale](http://127.0.0.1:5173/?region=1), [Gloamwood](http://127.0.0.1:5173/?region=2), [Orchid Wilds](http://127.0.0.1:5173/?region=3) or [Cloudspire](http://127.0.0.1:5173/?region=4). The links below start you on each crossing.

Walk north across the water to enter the next region or south to backtrack. Mist hides distant paths, but explored ground stays on the world map until restart. Visit the spring on each crossing once for full health.

- [**Firefly Marsh**](http://127.0.0.1:5173/?crossing=1) connects Sunvale and Gloamwood by wooden footbridges.
- [**Lotus Delta**](http://127.0.0.1:5173/?crossing=2) connects Gloamwood and Orchid Wilds by giant lily pads. Step on both pink seed beds to grow the final bridge.
- [**Frostwind Pass**](http://127.0.0.1:5173/?crossing=3) connects Orchid Wilds and Cloudspire by icy stone bridges.

## Local sky

All four regions and the three crossings follow your device’s clock. The game estimates sunrise, sunset and moonrise from your time zone. Press **Y** or choose **Sky & location** from the pause menu to see today’s times. Where supported, **Use device location** refines the estimate for this visit. The game rounds the coordinates and keeps them in this tab.

Try [sunrise in Sunvale](http://127.0.0.1:5173/?region=1&sky=sunrise), [night in Gloamwood](http://127.0.0.1:5173/?region=2&sky=night), [sunset in Orchid Wilds](http://127.0.0.1:5173/?region=3&sky=sunset) or [moonrise in Cloudspire](http://127.0.0.1:5173/?region=4&sky=moonrise). Sunrise, sunset and moonrise take 24 seconds and hold the final lighting. Move or drag to leave the lookout. Choose **Live sky** to return to local time. The clocktower and both living-room clocks follow your local time during sky previews. Add `&day` or `&night` to a house preview to start at noon or 10 PM instead.

## Life in Sunvale

At the south end of the shop lane is the [bell tower](http://127.0.0.1:5173/?lane=south). Follow the cobblestones north to the red dome of the Temple of Dawn. Walk through open shop doors with Toto and press **E** near the person you want to speak to.

### Finding the sunstones

All three chests are outdoors, so you can finish the search after closing time. Press **E** once to open a chest. The sunstone rises and spins into your collection.

<details>
<summary>Reveal the three locations and the crate puzzle</summary>

- Look among the flowers in the [northwest grove](http://127.0.0.1:5173/?treasure=grove&day).
- Face the [sun obelisk](http://127.0.0.1:5173/?treasure=obelisk&day) east of the [bell tower](http://127.0.0.1:5173/?lane=tower&day). Press **E** to slide it back, then walk down the steps to the chest.
- Find the three crates behind [the Weaver](http://127.0.0.1:5173/?treasure=roof&day). Lift a crate from any clear side with **E**. Carry it with **WASD** or the **arrow keys**, rotate with **Space** or **↻**, and set it down with **E**.
- Put one crate by the striped awning. Bring a second up to it and press **E** when **Stack crate** appears. Set the third alongside. Jump from the single crate onto the stack, then the awning and the [roof](http://127.0.0.1:5173/?treasure=deck&day). Toto waits below. You can jump straight off the roof when you’re done.

</details>

The third sunstone opens the temple. Defeat Sunplume to ring the bell automatically and open the west gate to Firefly Marsh.

### Shops and villagers

Shops and neighboring cottages open at **7 AM** and close at **9 PM** local time. Amberlight Lodge stays open around the clock. [June](http://127.0.0.1:5173/?night&meet=june) takes over for Nell at night. Look for each shop’s sign, round emblem and rooftop ornament.

| Shop | Who to look for |
| --- | --- |
| [Bakery](http://127.0.0.1:5173/?shop=1&outside&day) | Ask [Pip](http://127.0.0.1:5173/?meet=pip&work) what Toto found. Watch her mix, roll and score dough, bake the loaf and [carry it to the rack](http://127.0.0.1:5173/?delivery). |
| [Apothecary](http://127.0.0.1:5173/?shop=2&outside&day) | Find [Fern](http://127.0.0.1:5173/?meet=fern&work) in her garden or shop. A [red potion](http://127.0.0.1:5173/?brew=41&buy) costs three coins and restores 2¼ hearts. |
| [Mapmaker](http://127.0.0.1:5173/?shop=3&outside&day) | Ask [Lio](http://127.0.0.1:5173/?meet=lio&work) how to read the map. Check back after the bell rings for a tip about the marsh. |
| [Weaver](http://127.0.0.1:5173/?shop=4&outside&day) | [Mira](http://127.0.0.1:5173/?meet=mira) offers free fittings. Turn off **Match Toto** to [choose a separate cape](http://127.0.0.1:5173/?meet=mira&fit=1&toto=2) or leave just the collar. Press **E** to wear your choices or **Esc** to cancel. |
| [Lodge](http://127.0.0.1:5173/?shop=5&outside&day) | [Check in with Nell](http://127.0.0.1:5173/?meet=nell) or June for a room key and a bed for each of you. |
| [Grocery](http://127.0.0.1:5173/?shop=6&outside&day) | [Bram](http://127.0.0.1:5173/?harvest) picks apples, oranges and pears south of the bakery and sorts the deliveries inside. |
| [Furniture](http://127.0.0.1:5173/?shop=7&outside&day) | Meet [Rowan](http://127.0.0.1:5173/?shop=7) across from the bakery. You can buy furniture [after the feast](#after-the-moonstone). |

Watch Fern [gather wildmint](http://127.0.0.1:5173/?brew=24), [grind herbs](http://127.0.0.1:5173/?brew=41), [brew a potion](http://127.0.0.1:5173/?brew=41&cauldron) and [stock the rotating cabinet](http://127.0.0.1:5173/?brew=50&shelf). Before closing she [brings the watering can inside](http://127.0.0.1:5173/?brew=70&closing).

You start with six coins and no potions. Walk over loose coins to collect them. Each adventure scatters five in Sunvale and four each in Gloamwood, Orchid Wilds and Cloudspire. They stay collected when you travel away and return.

The six shops with upstairs rooms use **E** at the first step to change floors. Try `?shop=1` through `?shop=6` with `&upstairs` to visit a loft. At the lodge, using the stairs without a key starts check-in.

In [your room](http://127.0.0.1:5173/?shop=5&upstairs), press **E** by the bed to [lie down with Toto](http://127.0.0.1:5173/?shop=5&upstairs&sleep). During the quest, resting restores one heart every four seconds. Time keeps passing normally. Move or press **E** to wake up. Your room key stays with your save, and you can [stay after moving in](http://127.0.0.1:5173/?home&shop=5).

### The residential lanes

Behind the shops, visit [Ivy and Kit on the east lane](http://127.0.0.1:5173/?house=ivy&room=living) or [Otis on the west lane](http://127.0.0.1:5173/?house=otis&room=living). Each single-story cottage has a backyard, a sitting area, a kitchen, a bathroom and a laundry room. Ivy and Kit each have a bedroom. Otis uses his spare room as a study. After the welcome feast, look for [Poppy](http://127.0.0.1:5173/?meet=poppy) visiting her grandpa Otis on the west lane.

Press **E** beside a [porch rocker](http://127.0.0.1:5173/?home&room=porch&day) to [sit with Toto](http://127.0.0.1:5173/?home&sit=1&day). Toto takes the second chair. Drag or hold **←** or **→** for a full turn. Near the wall, the camera switches to the nearer rider’s view. Move or press **E** to stand.

Stand still outdoors and Toto will follow a scent and sniff the flowers. He waits 3.45 seconds at the start to greet you and about two seconds after later stops. Walking or jumping calls him back immediately. He stays with you inside cottages and when the dragon threatens.

## Dragon preview

[![The pink dragon breathes fire over Sunvale’s lantern-lit shop lane with the traveler and Toto standing clear](Previews/DragonSunvale.png)](Previews/DragonSunvale.png)

[Watch the daytime flyover](http://127.0.0.1:5173/?dragon&day), [see the village at night](http://127.0.0.1:5173/?dragon&night) or [start four seconds before landing](http://127.0.0.1:5173/?dragon=landing&day). The patrol is optional and stays off in the regular adventure. Use [`?dragon`](http://127.0.0.1:5173/?dragon) for the local sky.

From the starting view, look north over the shops. The dragon rolls, loops over the west roofs and lands on the grass to the right of the Temple of Dawn, inside the wall. He rests from **25.5 to 28.5 seconds** of each 34-second circuit.

The first pass is peaceful. On his return, step inside a shop or take cover behind a building to break his line of sight. If the warning ring appears, dodge out of it, duck behind cover or press **F** to drive him back. Defeating Sunplume ends the attacks. Use the [dragon studio](http://127.0.0.1:5173/?studio=dragon) to pause the flight or inspect [four expressions](Previews/DragonExpressions.png).

## The four temples

![The temple rivals and guardians, from Sunvale to Cloudspire](Previews/TempleCast.png)

[See the rivals and guardians](Previews/TempleCast.png) or preview a temple by appending `?temple=1` through `?temple=4` to the game URL. Add `&opening` to watch the doors swing open or `&inside` to start in its first chamber. These previews unlock the selected entrance for the current run.

Each temple has seven rooms. You can start with the entrance puzzle or either wing. The entrance puzzle lights the middle gem. Each pair of wing puzzles lights a side gem. All three gems open the stairs to the rival fight, followed by the guardian.

### Puzzles and sentries

In the west wing the first room is quiet. In the east wing you meet a sentry right away. **The puzzle opens the door.** You can defeat the sentry before you start, fight while solving, or slip past without attacking. A short cutscene shows the door unlocking. Use **Esc** or **Skip** to resume immediately.

| Temple | West wing | East wing |
| --- | --- | --- |
| Dawn | [Sunlit Path](http://127.0.0.1:5173/?temple=1&inside&wing=1) · Step on each disc once.<br>[Sun Catcher](http://127.0.0.1:5173/?temple=1&inside&duel=1) · Catch the sun in the glowing ring three times as it narrows. A miss starts over. | [Buried Key](http://127.0.0.1:5173/?temple=1&inside&duel=2) · Bomb the cracked rock, take the key and use it on the north door.<br>[Orrery](http://127.0.0.1:5173/?temple=1&inside&wing=2) · Point each arrow at its gold gem. Gears drag each wheel’s eastern neighbour along with it. |
| Lantern Crypt | [Moth Choir](http://127.0.0.1:5173/?temple=2&inside&wing=1) · Repeat the six-bell melody.<br>[Moth Haven](http://127.0.0.1:5173/?temple=2&inside&duel=1) · Call the moth and guide it to the pink flower. | [Waxing Moon](http://127.0.0.1:5173/?temple=2&inside&duel=2) · Swap neighbouring moons until they wax from crescent to full.<br>[Moonlit Pairs](http://127.0.0.1:5173/?temple=2&inside&wing=2) · Match hidden symbols. |
| Rain | [Riverbed](http://127.0.0.1:5173/?temple=3&inside&wing=1) · Connect nine channels.<br>[Briar Knot](http://127.0.0.1:5173/?temple=3&inside&duel=1) · Trace the vine that feeds the flower. A wrong cut regrows the briar and heals the sentry. | [Lily Leap](http://127.0.0.1:5173/?temple=3&inside&duel=2) · Jump frogs over each other until one remains.<br>[Orchard Scales](http://127.0.0.1:5173/?temple=3&inside&wing=2) · Balance the baskets. |
| Sky | [Glacier Lock](http://127.0.0.1:5173/?temple=4&inside&wing=1) · Slide a crystal onto the star.<br>[Snow Spire](http://127.0.0.1:5173/?temple=4&inside&duel=1) · Move all four rings to the starred post. | [Aurora Prism](http://127.0.0.1:5173/?temple=4&inside&duel=2) · Mix the lamps until the crystal glows magenta.<br>[Wind Tunnel](http://127.0.0.1:5173/?temple=4&inside&wing=2) · Cross between gusts. |

### Required battles

In the rival and guardian rooms, the gate closes behind you and reopens only after every enemy falls. Guardians fight in three phases. A shield blocks damage at each phase change. Dodge the next attack, then strike when the shield drops. [Try the Aurora Lynx’s final phase](http://127.0.0.1:5173/?temple=4&inside&boss&phase=3).

| Region | Before the temple | First room | Rival | Guardian |
| --- | --- | --- | --- | --- |
| Sunvale | Find three sunstones outdoors in Sunvale. | Step on seals in spark order. | Flick & Flare pursue you together. | Watch for Sunplume’s circles, diagonal strikes and blooms. The bell rings on victory. |
| Gloamwood | Light the grove flowers with **E**, from one spark to three. | **E** flips a lamp and its neighbours. Light all three. | Wickmask relocates after a hit. | Nightglass adds diagonal attacks and starbursts. |
| Orchid Wilds | Hunt the Orchid Wisps at two jungle ruins. Get a clear line of sight. | Use **E** to draw fresh water for each dry orchid and water it. | Dewbell casts pollen rings from her roots. | Dodge Mossfang’s crossing lanes diagonally. |
| Cloudspire | Find both ridge beacons and light them with **E**. | Jump with **Space** and land on each chime pad. | Rimeclad alternates crossing lanes and rings. | The Aurora Lynx combines rings, lanes, blooms and starbursts. Check the altar after the battle. |

Contact with a hostile creature costs half a heart. After a hit you have 0.9 seconds to move clear. Leave red markings, jump as they fill or time a sword strike for protection. The center of a ring is safe.

Winning keeps your remaining hearts. Losing the last one triggers [Toto’s rescue](http://127.0.0.1:5173/?temple=1&inside&rescue). You wake at the current room or region entrance with full hearts. You keep your sunstones and solved puzzles. A guardian who defeated you also starts again at full strength.

### Leaving a temple

Preview the last hit against [Sunplume](http://127.0.0.1:5173/?bell), [Nightglass](http://127.0.0.1:5173/?victory=2) or [Mossfang](http://127.0.0.1:5173/?victory=3). Press **F** to defeat the guardian and watch the next trail gate swing open. In Sunvale, the bell tolls three times first. Press **Esc** or select **Skip** to return to the chamber early. The gate stays open.

After victory, [step into the gold light](http://127.0.0.1:5173/?temple=1&return). Choose **Yes** to [return to the entrance](http://127.0.0.1:5173/?temple=1&return&ride). In the Sky Temple the light [collects the Moonstone before you rise](http://127.0.0.1:5173/?temple=4&return&ride). **No** lets you take the Moonstone at the altar with **E**, explore or walk back through the south arch. Step away and return to ask again.

[Revisit a cleared temple](http://127.0.0.1:5173/?temple=2&inside&restored) to explore all seven rooms with the puzzles solved. Try [the open stairs](http://127.0.0.1:5173/?temple=1&inside&stairs), [a guardian doorway](http://127.0.0.1:5173/?temple=3&inside&stairs&guardian) or [the exit to Gloamwood](http://127.0.0.1:5173/?temple=2&inside&exit).

## After the Moonstone

Claim the Moonstone to hear brighter versions of the regional music and meet the [friendly creatures](http://127.0.0.1:5173/?region=2&restored&bramble). Hearts, healing pickups and combat controls disappear. You can still run and jump. The sheathed Frostblade stays at your hip until your cottage is ready.

Walk back or choose Sunvale on the world map. At the [welcome feast](http://127.0.0.1:5173/?homecoming), you return the completed map to Lio and accept the village’s invitation to stay. Press **E** to advance a line or **Esc** to skip.

Rowan starts [building on the west lane](http://127.0.0.1:5173/?building) after the feast. The cottage is ready at **7 AM the following morning**. You can close the game while you wait. [Sleeping at Amberlight Lodge](http://127.0.0.1:5173/?building&shop=5&upstairs&sleep) leaves the move-in date unchanged. [Your new home](http://127.0.0.1:5173/?home&inside) starts empty except for the Frostblade and its scabbard on the living-room wall. They stay on display.

### Furnishing your cottage

Speak to [Rowan](http://127.0.0.1:5173/?shop=7&home) to open [the showroom](http://127.0.0.1:5173/?shop=7&restored). Four pieces arrive at **7 AM local time** each day. The ten furniture types rotate through Sunpetal, Starlight and Harbor designs in Rose, Sage, Bluebell and Honey. Purchases go into your inventory, including while the cottage is under construction.

1. Press **I** or tap **Furniture**. Inside your cottage, select a piece to see its footprint on the floor plan.
2. Tap or drag to move the piece. Use the arrow keys to nudge it, **Shift** with an arrow for finer steps and **Q** to rotate.
3. Look for **Fits here**. Press **E** to place it or **Esc** to cancel. Select a placed piece to move it or choose **Pack away** to return it to storage.

[Try decorating with all ten furniture types](http://127.0.0.1:5173/?home&inside&inventory) or [visit a furnished cottage](http://127.0.0.1:5173/?home&furnished&room=kitchen). Preview links leave your regular save untouched.

### Favors and gardening

After moving in, press **J** to see the current favor. Find a friendly creature in the named region and press **E** to request a gift. Deliver it to the villager for four coins. The first six deliveries add porch lanterns, window boxes, a rug, tarts, a fruit tree and a cushion for Toto.

Press **E** at the garden bed to plant moonflowers, then again to water them. Harvest after 35 seconds for two coins.

## Character studio

Open the [studio](http://127.0.0.1:5173/?studio) to preview the game models on a plain background. Pick a character and press a number key to loop one of their clips. In **Monsters** and **Villagers**, use the name menu or left and right arrows to change characters.

Choose **Traveler & Companion** to compare the [Heroine](http://127.0.0.1:5173/?studio=heroine) and [Hero](http://127.0.0.1:5173/?studio=hero) on the same paused frame. The five tabs offer the same choices as **Customize character**. Open **Toto** for companion clips and colors. **Customize** hides or reopens the panel. Only **Save character** changes your saved look.

| Character | Try this |
| --- | --- |
| Traveler | Pause [Ouch!](http://127.0.0.1:5173/?studio=ouch) at 0.82 seconds to see the traveler wince. Try [Ward](http://127.0.0.1:5173/?studio=draw) at half speed or [inspect the hairstyle from behind](http://127.0.0.1:5173/?studio=back). |
| [Toto](http://127.0.0.1:5173/?studio=toto) · **T** | Watch [Sniff](http://127.0.0.1:5173/?studio=sniff) or switch between Stand, Sit and Woof or Meow. |
| [Dragon](http://127.0.0.1:5173/?studio=dragon) · **D** | Choose Smile, Angry, Sad, Laugh, Roll, Loop or Land. Press **9** for [Fire Breath](http://127.0.0.1:5173/?studio=fire). In Flight, **Fly back** skips to the return pass. |
| [Monsters](http://127.0.0.1:5173/?studio=monsters) · **B** | Inspect roaming monsters, [temple rivals](http://127.0.0.1:5173/?studio=flick-flare) and [guardians](http://127.0.0.1:5173/?studio=sunplume). Scrub an attack to see its windup. |
| [Villagers](http://127.0.0.1:5173/?studio=villagers) · **S** | Watch [Pip](http://127.0.0.1:5173/?studio=pip) roll dough, [Fern](http://127.0.0.1:5173/?studio=fern) fill a bottle or [Bram](http://127.0.0.1:5173/?studio=bram) pick apples. |

- Meet [Ivy](http://127.0.0.1:5173/?studio=ivy), [Kit](http://127.0.0.1:5173/?studio=kit), [Otis](http://127.0.0.1:5173/?studio=otis), [Poppy](http://127.0.0.1:5173/?studio=poppy), [Rowan](http://127.0.0.1:5173/?studio=rowan) and [June](http://127.0.0.1:5173/?studio=june). Use **1** for Idle or **2** for Greeting. Under **Innkeeper**, choose Nell or June and press **3** for Check in.
- Press **Space** to pause or resume. Drag the timeline to inspect a pose. Click the speed button for half or quarter speed.
- Drag to rotate and scroll to zoom. **Reset view** or **R** restores the clip’s angle and zoom. For the traveler and villagers, use **Camera** or **C** to switch between **Face** and **Full body**. The traveler’s **Camera** menu also offers **Gear details** and **Show both**.
- Press **M** to enable studio sound or **H** to hide the controls. The studio remembers your view and playback position across live reloads in the same tab.

In **Fire Breath**, the dragon winds up for 1.75 seconds, breathes fire for 1.8 seconds, then relaxes. Pause at **2.3 seconds** to inspect the flames. **Angry** shows the expression alone.

## Screenshots

Select any screenshot to open it at full resolution. These pictures come from the game’s Three.js scenes and character studio. The `Previews/` folder is for documentation only. You can play, build and test without it.

| Explore | Screenshots |
| --- | --- |
| Story | [The Moonstone, the journal, Lio’s map and the bell](Previews/Story.png) |
| Sunvale | [Village square](Previews/Village.png) · [Running with Toto](Previews/run.png) · [Pip at Honeycomb Bakery](Previews/inside.png) |
| The traveler and Toto | [Celebration](Previews/close.png) · [A glance at Toto](Previews/HeroineGlance.png) · [Facial expressions](Previews/HeroinePortrait.png) |
| Creatures | [Roaming monsters](Previews/Roaming.png) · [Dragon over Sunvale](Previews/DragonSunvale.png) · [Dragon expressions](Previews/DragonExpressions.png) |
| Across the regions | [All seven arrivals](#the-four-regions) · [Crossings and the marsh map](Previews/Crossings.png) · [Temple puzzles](Previews/TemplePuzzles.png) |
| Temple encounters | [Rivals](Previews/TempleRivals.png) · [Guardian battles](Previews/FourTemples.png) · [Full temple cast](Previews/TempleCast.png) |

## Development

| Command | Purpose |
| --- | --- |
| `npm start` | Start Vite and open the game in your browser. |
| `npm run dev` | Start Vite without opening a tab. |
| `npm run lan` | Build the game and serve `dist/` on your trusted home network. Use the printed network address. Run again after edits. |
| `npm run build` | Write the hosted game to `dist/` and regenerate `index.html` and `revision.js` together. |
| `npm run preview` | Serve the most recent `dist/` build locally. |
| `npm run typecheck` | Check typed scene, content and interface modules without writing files. |
| `npm test` | Type-check and run every suite in `test/`. Build first so the delivery checks read the current page. |

Vite updates CSS and compatible React components in place. The regular game saves before a full Vite reload. Save preview runs to a manual slot before editing. Run `npm run build` to refresh the hosted and offline copies before testing or sharing them.

### Publishing and profiling

To update the [live game](https://moonstone-chronicles.web.app/), run `npm run build` and `npm test` first. Sign in to the Firebase CLI with project access and run `firebase deploy --only hosting --project moonstone-chronicles` from the repository root. The Hosting predeploy hook rebuilds `dist/` before upload. Check the title screen and [try the porch camera](https://moonstone-chronicles.web.app/?home&sit=1&day) after publishing.

For web hosting, publish the contents of `dist/` together. The hosted page requests numbered MP3s as characters speak. For offline play, share the self-contained `index.html` in the project root. Both builds use the same game and dialogue.

Open [Orchid Wilds with performance counters](http://127.0.0.1:5173/?region=3&perf) or add `&perf` to a preview link. The overlay measures frame times, draw calls, triangles, textures and geometry buffers. Geometry totals exclude textures, browser memory and GPU copies. Compare the same camera position and window size before and after a change.

Add test suites as `test/*.test.js`. Run an individual suite from the project root with a command such as `node --experimental-strip-types --test test/hud.test.js`.

### Source guide

- `web/index.html` is the Vite entry point. It holds the canvas, loading artwork and React mount points. `web/main.js` connects input, audio and the frame loop. The root `index.html` is generated.
- `game.js` owns movement, collisions and interactions. In `web/gameplay/`, edit `regions.ts` for the roster, `reaches.js` for progression and combat, `sites.js` and `crossings.js` for layout, and `saves.js` for stored adventures.
- `web/gameplay/temples.js` connects the seven rooms. `wingChallenges.js` defines the puzzles shared with sentries. `duels.js` defines sentries and guardian phases. Pair them with `web/scenes/puzzleRoom.js`, `challengeRoom.js` and `web/story/doors.js`.
- `web/gameplay/stock.js` manages the daily selection. `furniture.js` checks placement. Keep item IDs stable across saves. `web/scenes/sunvale/workshop.js` builds the showroom.
- `web/scenes/stage.js` assembles the world. Use `scenes/sunvale/` for the village, `islands.js` and `wilderness.js` for regions and trails, `dungeon.js` and `doorway.js` for temples, and `encounters.js` for enemy placement and attack effects.
- `web/rendering/` handles cameras, lighting, the local sky and mesh batching. `streaming.ts` prepares nearby scenes and releases distant geometry. Use `scenery.ts` for repeated static props. Keep animated joints separate.
- `web/gameplay/patrol.js` shares the dragon’s path and attack timing with the game, studio and audio. `web/characters/dragon/flight.js` poses the rig and renders fire.
- `web/characters/` contains the traveler, companions and shared character models and poses. The `dragon/`, `villagers/` and `monsters/` subfolders contain their models and animations.
- `web/rigs/` defines joints. The traveler, companion and dragon each have a single rig. Create a fresh rig for each villager or monster so multiple characters can animate independently.
- `web/ui/` holds the menus, character editor, maps and React components. `hud.js` sends health and other state changes to React. Keep continuous animation in the game loop. Reuse `Choice` from `shared.tsx` for swatches. Link styles from `web/styles/` after `base.css` in the Vite entry page. Images live in `web/images/`.
- `web/story/` scripts cutscenes. `web/audio/` handles music, voice playback and the dragon roar. `sound.js` connects game events to audio.
- `web/studio/` runs the [character studio](http://127.0.0.1:5173/?studio) and sets up preview links. Check poses in the [shopkeeper](http://127.0.0.1:5173/?studio=shopkeepers) and [monster](http://127.0.0.1:5173/?studio=monsters) views.
- `vite.config.js` configures React and maps captions to hosted voice clips. `build.js` runs Vite and embeds the resulting scripts, styles, images and recordings in the offline page. Dialogue was generated locally with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx). Keep each caption in `web/voices/lines.json` paired with its speaker’s numbered MP3, starting at 01. The Traveler captions serve both `Traveler-NN.mp3` (Heroine) and `Hero-NN.mp3` (Hero). Record both versions when adding a line. The Hero uses a Kokoro v1.0 blend of 68% `am_puck` and 32% `am_fenrir`.

See [the contributor guide](AGENTS.md) for project conventions and verification steps.
