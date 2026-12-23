# Moonstone Chronicles

Travel with Toto across four regions to recover the stolen Moonstone. When Lio recognizes your father’s journal, he hands you an unfinished map. Chart the paths as you go and listen for the three notes in the journal.

![The traveler and Toto on the road to the Temple of Dawn in Sunvale](Previews/Village.png)

[Play online](https://moonstone-chronicles.web.app/) · [Getting started](#getting-started) · [Intro](#opening-cinematic) · [Full story and open questions (spoilers)](STORY.md) · [Regions](#the-four-regions) · [Controls](#controls) · [Screenshots](#screenshots) · [Temples](#the-four-temples) · [Character studio](#character-studio) · [Development](#development)

## Getting started

[Play Moonstone Chronicles](https://moonstone-chronicles.web.app/) in a WebGL 2 browser. The hosted game keeps its own browser save, separate from local and offline copies.

**Play offline** by opening `index.html` in a browser with WebGL 2. The page includes the engine, art, music and recorded dialogue. Keep `revision.js` beside it to reload an open local file after a new build.

**For development with Vite**, use Node.js 22.12 or later and npm. Run these commands from the `moonstone-chronicles` folder.

```sh
npm ci
npm start
```

The server opens [the game](http://127.0.0.1:5173/) in your browser. If port 5173 is busy, use the address printed in the terminal. To use a preview link on another port, append its query string, such as `?studio=wisp`, to that address. Stop the server with **Ctrl+C**.

Choose **Customize character** before **Begin story**, or open [the character creator](http://127.0.0.1:5173/?creator) directly. Each traveler has three hairstyles and five outfits. Pick hair, eye, skin and outfit colors, then choose a dog or cat for Toto and a collar color. Drag the preview to turn the models.

In **Gear**, choose silk, leather or armored gloves. **Match outfit** keeps the sword grip, sheath, boots and cuffs in sync with your outfit, including changes at Mira’s shop. Pick a swatch to give the gear its own color.

**Reset to default** keeps Hero or Heroine selected and restores the original colors, clothes and companion. **Save character** remembers your choices in this browser’s local storage. Use **Esc → Customize character** to edit them during play.

### Saving an adventure

Select **Save** beside **Controls** or press **Esc → Save / Load**. Choose one of three slots for a point you can return to. Each shows the location, time and sunstone count. Loading a slot in the regular game makes it your new autosave. **R** starts over after confirmation and keeps the manual slots.

The regular game saves when you collect a sunstone, solve a room, defeat a guardian or leave the page. It also saves every 15 seconds during play. Reopen the same address in the same browser profile to resume. Saves stay on this device. Clearing site data removes them. A save made inside a shop or during a jump resumes at a safe starting point.

Preview links have autosave turned off. To keep a preview adventure, save it to a slot, open the regular game without the preview parameters and load that slot.

Open **Esc → Music player** to [listen to all five tracks](http://127.0.0.1:5173/?music) and adjust music separately from sound effects. The game synthesizes the score locally. The introduction and Sunvale conversations have captions and offline voices.

## Opening cinematic



https://github.com/user-attachments/assets/455841ae-86b9-4a6e-be33-f3f223dc1e2d



[Replay the introduction on the local server](http://127.0.0.1:5173/?intro) or choose **Begin story** on your first visit. Press **Space** to advance or **Esc** to skip.

## The four regions

Follow the traveler and Toto from Sunvale to Cloudspire. Defeating each of the first three [temple guardians](#the-four-temples) opens the next crossing. Step into the gold light or retrace your steps to the exit, then follow the compass to the trail along the northern boundary.

| Arrival | Where to go |
| --- | --- |
| [![The traveler and Toto on Sunvale’s cobbled street between the bakery and fruit trees](Previews/Sunvale.png)](Previews/Sunvale.png) | **Sunvale** · Region 1<br>Find three sunstones outdoors in Sunvale to open the Temple of Dawn. When the bell rings, take the west trail. |
| [![Fireflies over the wooden footbridges of Firefly Marsh](Previews/FireflyMarsh.png)](Previews/FireflyMarsh.png) | **Firefly Marsh** · Crossing<br>At the first fork, go left for the spring or right to cross the marsh toward Gloamwood. |
| [![A purple path between glowing mushrooms at the entrance to Gloamwood](Previews/Gloamwood.png)](Previews/Gloamwood.png) | **Gloamwood** · Region 2<br>Light the flower with one spark first, then the ones with two and three. After the Lantern Crypt, take the east trail. |
| [![Giant lily pads branching across Lotus Delta](Previews/LotusDelta.png)](Previews/LotusDelta.png) | **Lotus Delta** · Crossing<br>Explore both branches of the lily pad trail. Step on both pink seed beds to grow the last bridge to Orchid Wilds. |
| [![Rain falling on the fork in the trail through Orchid Wilds](Previews/OrchidWilds.png)](Previews/OrchidWilds.png) | **Orchid Wilds** · Region 3<br>Defeat the Orchid Wisps in the southwest and northeast ruins to open the Rain Temple. Take the west trail into the mountains. |
| [![Snow falling over the icy stone bridges at Frostwind Pass](Previews/FrostwindPass.png)](Previews/FrostwindPass.png) | **Frostwind Pass** · Crossing<br>Take the left bridge first. Follow the icy bridges back to the middle, then head north toward Cloudspire. |
| [![The traveler and Toto arriving among the snowy pines and blue crystals of Cloudspire](Previews/Cloudspire.png)](Previews/Cloudspire.png) | **Cloudspire** · Region 4<br>Light the beacons on both ridges and climb to the Sky Temple. Listen for a familiar tune as you explore. |

Press **V** and choose another region you’ve visited to travel straight to its entrance with Toto.

## Screenshots

Select any screenshot to open it at full resolution. These pictures come from the game’s Three.js scenes and character studio. The `Previews/` folder is for documentation only. You can play, build and test without it.

| Explore | Screenshots |
| --- | --- |
| Story | [The Moonstone, the journal, Lio’s map and the bell](Previews/Story.png) |
| Sunvale | [Village square](Previews/Village.png) · [Running with Toto](Previews/run.png) · [Pip at Honeycomb Bakery](Previews/inside.png) |
| The traveler and Toto | [Celebration](Previews/close.png) · [A glance at Toto](Previews/HeroineGlance.png) · [Facial expressions](Previews/HeroinePortrait.png) |
| Creatures | [Roaming monsters](Previews/Roaming.png) · [Dragon expressions](Previews/DragonExpressions.png) |
| Across the regions | [All seven arrivals](#the-four-regions) · [Crossings and the marsh map](Previews/Crossings.png) · [Temple puzzles](Previews/TemplePuzzles.png) |
| Temple encounters | [Rivals](Previews/TempleRivals.png) · [Guardian battles](Previews/FourTemples.png) · [Full temple cast](Previews/TempleCast.png) |

## Controls

All three sunstones are outdoors, even after the shops close at 9 PM.

- Look among the flowers in the [northwest grove](http://127.0.0.1:5173/?treasure=grove&day).
- Press **E** at the [well east of the bell tower](http://127.0.0.1:5173/?treasure=well&night) to crank the chest up.
- Behind [the Weaver](http://127.0.0.1:5173/?treasure=roof&day), approach a crate from any clear side. Press **E** to lift or set it down. Use **WASD** or the **arrow keys** to carry it across open ground in Sunvale, including the sloped streets. Press **Space** or tap **↻** for a quarter turn. Set one crate by the striped awning. Walk a second crate straight up to it and press **E** when **Stack crate** appears. You can lift the top crate back off with **E**. Place the third beside the stack. Jump from the single crate to the stack, then onto the awning and across to the [roof tiles](http://127.0.0.1:5173/?treasure=deck&day). Toto waits below.

Press **E** to open a chest, then **E** again to take the sunstone inside. The compass points to the northern gatehouse once you have all three. Defeating Sunplume automatically rings the Sunvale Bell and ends the village attacks. Leave the temple and follow the compass west to the Firefly Marsh trail. Shop doors open as you approach during business hours. Walk inside with Toto to explore in first person. Click or press a key to enable browser sound.

| Control | Action |
| --- | --- |
| W / S or ↑ / ↓ | Walk forward or backward |
| A / D | Step sideways |
| Shift / Space | Run / jump outdoors |
| Drag or use ← / → | Look around or turn. Release near a quarter turn to line up with a village street. |
| C or hold right click | Close-up outdoors |
| E | Talk to a villager, shop, open a chest or get in and out of bed |
| **F** | Tap for a forward slash. Hold to follow with repeated spins that strike enemies within 2.25 metres. The sword grants three seconds of protection once every five seconds. |
| **B** | Use a Star Bomb to hit visible enemies within five metres. Recharges in eight seconds. |
| H | Drink a purchased red potion |
| **V**, J | World and local maps, journal |
| **Y** | Local sky, moon phase and lighting previews |
| Esc, ?, M | Pause or close a panel, show controls, toggle sound |
| **R** | Restart the adventure and keep manual save slots |

## Local sky

All four regions and the three crossings follow your device’s clock. The game estimates sunrise, sunset and moonrise from your time zone. Press **Y** or choose **Sky & location** from the pause menu to see today’s times. Where supported, **Use device location** refines the estimate for this visit. The game rounds the coordinates and keeps them in this tab.

Try [sunrise in Sunvale](http://127.0.0.1:5173/?region=1&sky=sunrise), [night in Gloamwood](http://127.0.0.1:5173/?region=2&sky=night), [sunset in Orchid Wilds](http://127.0.0.1:5173/?region=3&sky=sunset) or [moonrise in Cloudspire](http://127.0.0.1:5173/?region=4&sky=moonrise). Sunrise, sunset and moonrise take 24 seconds and hold the final lighting. Move or drag to leave the lookout. Choose **Live sky** to return to local time. The clocktower and both living-room clocks follow your local time during sky previews. Add `&day` or `&night` to a house preview to start at noon or 10 PM instead.

## Life in Sunvale

Behind the shops, visit [Ivy and Kit on the east lane](http://127.0.0.1:5173/?house=ivy&room=living) or [Otis on the west lane](http://127.0.0.1:5173/?house=otis&room=living). Each cottage has a [covered porch with two rocking chairs](http://127.0.0.1:5173/?home&room=porch&day). Approach either chair and press **E** to [sit with Toto](http://127.0.0.1:5173/?home&sit=1&day). Toto jumps onto the other chair. Drag or hold **←** or **→** for a full turn. At the cottage wall the camera switches to the nearer rider’s view. Start in the other direction to see through the other rider’s eyes. Keep turning to see both chairs again. Press **E** again or move to get up. Their single-story homes have furnished kitchens, sitting areas, bathrooms and laundry rooms. Ivy and Kit each have a bedroom. Otis uses his spare room as a study. The neighbors welcome visitors from 7 AM to 9 PM.

Sunvale Grocery and its orchard are just south of Honeycomb Bakery. [Rowan’s furniture shop](http://127.0.0.1:5173/?shop=7) is across the street from the bakery.

Compare the shop emblems and rooftop ornaments from the street. Open [Bakery](http://127.0.0.1:5173/?shop=1&outside&day), [Apothecary](http://127.0.0.1:5173/?shop=2&outside&day), [Mapmaker](http://127.0.0.1:5173/?shop=3&outside&day), [Weaver](http://127.0.0.1:5173/?shop=4&outside&day), [Lodge](http://127.0.0.1:5173/?shop=5&outside&day), [Grocery](http://127.0.0.1:5173/?shop=6&outside&day) or [Furniture](http://127.0.0.1:5173/?shop=7&outside&day). Move or turn to return to walking view.

Shops close at **9 PM** and reopen at **7 AM**. Amberlight Lodge stays open. [June](http://127.0.0.1:5173/?night&meet=june) takes over for Nell at night. In regular play the village follows your device’s local time. Press **E** by the upstairs bed to lie down and **E** again to get up. Resting gradually restores hearts during the adventure and keeps the clock running normally.

Meet [Pip in the bakery](http://127.0.0.1:5173/?meet=pip&work), [Lio in the Mapmaker’s cottage](http://127.0.0.1:5173/?meet=lio&work) and [Fern in the apothecary garden](http://127.0.0.1:5173/?meet=fern&work). Press **E** near them to talk, ask a question and say “See you later.” Pip scores the dough between 20 and 23 seconds, then carries the baked loaf to the bread shelves. [Watch the delivery](http://127.0.0.1:5173/?delivery) starting at 40 seconds. A new batch starts every 58 seconds. The [bell tower](http://127.0.0.1:5173/?lane=south) stands at the south end of the shopping street, opposite the Temple of Dawn.

[Mira the weaver](http://127.0.0.1:5173/?meet=mira) offers free fittings. Choose **Try on outfits**, use the arrow keys or swatches to preview dresses, and select **Back** to inspect the curls. Turn off **Match Toto** to [pick his cape separately](http://127.0.0.1:5173/?meet=mira&fit=1&toto=2). Use ← and → for the dress and ↑ and ↓ for Toto. Choose **Collar** to leave off the cape. Press **E** to wear the outfit for this adventure or **Esc** to cancel.

[Check in with Nell](http://127.0.0.1:5173/?meet=nell) at Amberlight Lodge. Without a key, using the stairs opens the same conversation. Accept to go up to [your room](http://127.0.0.1:5173/?shop=5&upstairs). Press **E** by the bed to [lie down with Toto](http://127.0.0.1:5173/?shop=5&upstairs&sleep) and recover one heart every four seconds. Press **E** again to get up or walk to wake both of you. You can still [stay at the lodge after moving in](http://127.0.0.1:5173/?home&shop=5). Your room key stays with your saved adventure.

[Watch Bram](http://127.0.0.1:5173/?harvest) pick apples, oranges and pears on separate trips. He turns toward each new tree and cleans and sorts each delivery inside Sunvale Grocery. Once the trees are picked, he keeps working inside until you leave the area.

Fern [gathers wildmint](http://127.0.0.1:5173/?brew=24) after watering, then [grinds herbs and bottles a potion](http://127.0.0.1:5173/?brew=41). Watch the [simmering cauldron](http://127.0.0.1:5173/?brew=41&cauldron) or [Fern stocking the rotating shelf](http://127.0.0.1:5173/?brew=50&shelf). Press **E** to talk to Fern in the shop or garden, then choose to buy [red potions](http://127.0.0.1:5173/?brew=41&buy) for three coins each. Each restores 2¼ hearts. You start with six coins and no potions. Before the shop closes at 9 PM, [Fern carries her watering can inside](http://127.0.0.1:5173/?brew=70&closing) and sets it beside the workbench.

Walk over loose coins to collect them. Each adventure scatters five in Sunvale and four each in Gloamwood, Orchid Wilds and Cloudspire. They stay collected when you travel away and return.

The original six businesses each have a furnished loft. Approach the first step and press **E** or tap the prompt to change floors with Toto. The bakery and lodge have stairs at the back right, the apothecary and weaver at the back left, and the mapmaker and grocery at the front right, relative to the entrance. Use `?shop=1` through `?shop=6` to preview the shops or add `&upstairs` to see a loft.

The dragon patrol is off by default. [Enable the dragon](http://127.0.0.1:5173/?dragon) for a session and it circles back every 34 seconds. When the fire warning appears, leave the ring or press **F** to drive it back. The heroine draws her sword automatically and returns it to the sheath at her side when the danger passes.

Stand still outdoors and Toto will follow a scent and sniff the flowers. He waits 3.45 seconds at the start to greet you and about two seconds after later stops. Walking or jumping calls him back immediately. He stays with you inside cottages and when the dragon threatens.

The [world map](http://127.0.0.1:5173/?map) pauses play and shows all four regions and their crossings. Select another visited region to travel to its outdoor starting point with Toto. Grey regions unlock on your first visit. If a destination needs loading, the map stays open while its scenery is prepared. Press **Esc** to cancel the trip. Choose **Local map** to see your heading and nearby landmarks. Tap a marker to zoom in, drag to pan and use the wheel or zoom buttons to change scale. **Fit** restores the whole local area. Press **V** or **Esc** to resume.

On a touchscreen, drag on the left to walk and on the right to look. Tap Sword to slash, hold to spin or tap Star Bomb. Tap the red potion count to heal. You cannot use items while sleeping.

### After the Moonstone

Claim the Moonstone in the Sky Temple to hear brighter arrangements of the regional music and meet the [friendly creatures](http://127.0.0.1:5173/?region=2&restored&bramble). Return to Sunvale for the [welcome feast](http://127.0.0.1:5173/?homecoming). Press **E** to advance a line or **Esc** to skip. Once the Moonstone is safe, hearts, healing pickups and combat controls disappear. You can still sprint and jump. You wear the sheathed Frostblade until your cottage is ready.

Rowan starts [building on the west lane](http://127.0.0.1:5173/?building) after the feast. The cottage is ready at **7 AM the following morning**. You can close the game while you wait. [Sleeping at Amberlight Lodge](http://127.0.0.1:5173/?building&shop=5&upstairs&sleep) leaves the move-in date unchanged. [Your new home](http://127.0.0.1:5173/?home&inside) starts empty except for the Frostblade and its scabbard on the living-room wall. They stay on display.

- Buy furniture from Rowan during construction or after moving in. Press **I** or tap **Furniture** to see what you own. Inside your cottage, select a piece and tap or drag it on the floor plan. Use the arrow keys for small adjustments, **Q** to rotate and **E** to place. **Esc** cancels a move. Select a placed piece to move it again or **Pack away** to return it to storage.
- [Try decorating with all ten pieces](http://127.0.0.1:5173/?home&inside&inventory) or [visit a furnished cottage](http://127.0.0.1:5173/?home&furnished&room=kitchen). Preview links leave your regular save untouched.
- Press **J** for a favor. Visit a friendly creature in the named region, press **E** nearby and bring the gift back to the villager. Each delivery earns four coins. The first six also add decorations.
- Visit [Rowan’s showroom](http://127.0.0.1:5173/?shop=7&restored) during the day to furnish the cottage.
- Press **E** at the garden bed to plant moonflowers, then again to water them. Harvest after 35 seconds for two coins.

## The four temples

![The temple rivals and guardians, from Sunvale to Cloudspire](Previews/TempleCast.png)

[See the rivals and guardians](Previews/TempleCast.png) or preview a temple by appending `?temple=1` through `?temple=4` to the game URL. Add `&opening` to watch the doors swing open or `&inside` to start in its first chamber. These previews unlock the selected entrance for the current run.

Each temple has five rooms. Solve the entrance hall and the two side wings in any order. Each puzzle lights a gem above the north door. All three open the stairs to the rival. Defeat the rival to reach the guardian.

| Temple | West wing | East wing |
| --- | --- | --- |
| Dawn | [Sunlit Path](http://127.0.0.1:5173/?temple=1&inside&wing=1) · Cross every tile once. | [Orrery](http://127.0.0.1:5173/?temple=1&inside&wing=2) · Align linked wheels. |
| Lantern Crypt | [Moth Choir](http://127.0.0.1:5173/?temple=2&inside&wing=1) · Repeat a melody. | [Moonlit Pairs](http://127.0.0.1:5173/?temple=2&inside&wing=2) · Match hidden symbols. |
| Rain | [Riverbed](http://127.0.0.1:5173/?temple=3&inside&wing=1) · Route water through nine channels. | [Orchard Scales](http://127.0.0.1:5173/?temple=3&inside&wing=2) · Balance the fruit baskets. |
| Sky | [Glacier Lock](http://127.0.0.1:5173/?temple=4&inside&wing=1) · Slide a crystal onto a star. | [Wind Tunnel](http://127.0.0.1:5173/?temple=4&inside&wing=2) · Time a crossing between gusts. |

After victory, [step into the gold light](http://127.0.0.1:5173/?temple=1&return) and choose **Yes** to [travel outside](http://127.0.0.1:5173/?temple=1&return&ride) with Toto. **No** lets you keep exploring. Step away and return to ask again. In the Sky Temple, **Yes** [collects the Moonstone before you rise](http://127.0.0.1:5173/?temple=4&return&ride). Choose **No** to stay and collect it at the altar with **E**. The south arch leads back one room and exits from the first chamber. [Revisit a cleared temple](http://127.0.0.1:5173/?temple=2&inside&restored) to walk all five rooms with solved puzzles and defeated enemies. Try [the open stairs](http://127.0.0.1:5173/?temple=1&inside&stairs), [a guardian doorway](http://127.0.0.1:5173/?temple=3&inside&stairs&guardian) or [the exit to Gloamwood](http://127.0.0.1:5173/?temple=2&inside&exit).

Preview the last hit against [Sunplume](http://127.0.0.1:5173/?bell), [Nightglass](http://127.0.0.1:5173/?victory=2) or [Mossfang](http://127.0.0.1:5173/?victory=3). Press **F** to defeat the guardian and watch the next trail gate swing open. In Sunvale, the bell tolls three times first. Press **Esc** or select **Skip** to return to the chamber early. The gate stays open.

Each temple stays locked until you explore its region. Use **V** to scout routes and **J** for clues. Beyond Sunvale, the local map fills in as you walk. The compass can point to the entrance once you have discovered it and finished the regional task. In the three regions beyond Sunvale a shortcut also opens through the central barrier. Each region hides an optional gold star that restores health.

| Region | Before the temple | First room | Miniboss | Guardian |
| --- | --- | --- | --- | --- |
| Sunvale | Find three sunstones outdoors in Sunvale. | Step on seals in spark order. | Flick & Flare pursue you together. | Dodge Sunplume’s circles. The bell rings on victory. |
| Gloamwood | Light the grove flowers with **E**, from one spark to three. | **E** flips a lamp and its neighbours. Light all three. | Wickmask relocates after a hit. | Nightglass alternates rings and circles. |
| Orchid Wilds | Hunt the Orchid Wisps at two jungle ruins. Get a clear line of sight. | Use **E** to draw fresh water for each dry orchid and water it. | Dewbell casts pollen rings from her roots. | Dodge Mossfang’s crossing lanes diagonally. |
| Cloudspire | Find both ridge beacons and light them with **E**. | Jump with **Space** and land on each chime pad. | Rimeclad alternates crossing lanes and rings. | The Aurora Lynx uses all three patterns. Check the altar after the battle. |

Touching a living monster costs half a heart. You have 0.9 seconds after a hit to move clear before you can take damage again. Walk through open doorways to change rooms. **F** targets the nearest visible enemy in front of you within 10 metres. Move off red markings, jump as they fill or use the sword for temporary protection. The centre of a ring is safe. Winning a temple battle preserves your remaining hearts. Losing your last heart triggers [Toto’s rescue](http://127.0.0.1:5173/?temple=1&inside&rescue). You recover at the current room or region entrance with your sunstones and solved puzzles intact. A defeated traveler faces a fresh guardian on the next attempt.

## Between temples

![Mistwing, Bramblecap, Orchid Wisp, Splasher and Ember](Previews/Roaming.png)

Meet the Orchid Wisps at the [southwest ruin](http://127.0.0.1:5173/?region=3&wisp) and [northeast ruin](http://127.0.0.1:5173/?region=3&wisp=2), or inspect their idle, attack and hit animations in the [studio](http://127.0.0.1:5173/?studio=wisp).

With the [local server](#getting-started) running, preview [Sunvale](http://127.0.0.1:5173/?region=1), [Gloamwood](http://127.0.0.1:5173/?region=2), [Orchid Wilds](http://127.0.0.1:5173/?region=3) or [Cloudspire](http://127.0.0.1:5173/?region=4). The links below start you on each crossing.

Walk north across the water to enter the next region or south to backtrack. Mist hides distant paths, but explored ground stays on the local map until restart. Visit the spring on each crossing once for full health and stamina.

- [**Firefly Marsh**](http://127.0.0.1:5173/?crossing=1) connects Sunvale and Gloamwood by wooden footbridges.
- [**Lotus Delta**](http://127.0.0.1:5173/?crossing=2) connects Gloamwood and Orchid Wilds by giant lily pads. Step on both pink seed beds to grow the final bridge.
- [**Frostwind Pass**](http://127.0.0.1:5173/?crossing=3) connects Orchid Wilds and Cloudspire by icy stone bridges.

Temples stay open for revisits. Choose Sunvale on the world map to go straight home.

## Character studio

Open the [studio](http://127.0.0.1:5173/?studio) to preview the game models on a plain background. Pick a character and press a number key to loop one of their clips. In **Monsters** and **Villagers**, use the name menu or left and right arrows to change characters.

| Character | Try this |
| --- | --- |
| Traveler | Pause [Ouch!](http://127.0.0.1:5173/?studio=ouch) at 0.82 seconds to see her wince. Try [Ward](http://127.0.0.1:5173/?studio=draw) at half speed or [inspect the hairstyle from behind](http://127.0.0.1:5173/?studio=back). |
| [Toto](http://127.0.0.1:5173/?studio=toto) · **T** | Watch [Sniff](http://127.0.0.1:5173/?studio=sniff) or switch between Stand, Sit and Woof or Meow. |
| [Dragon](http://127.0.0.1:5173/?studio=dragon) · **D** | Select Roll, Loop or Land. In Flight, **Fly back** skips to the return pass. |
| [Monsters](http://127.0.0.1:5173/?studio=monsters) · **B** | Inspect roaming monsters, [temple rivals](http://127.0.0.1:5173/?studio=flick-flare) and [guardians](http://127.0.0.1:5173/?studio=sunplume). Scrub an attack to see its windup. |
| [Villagers](http://127.0.0.1:5173/?studio=villagers) · **S** | Watch [Pip](http://127.0.0.1:5173/?studio=pip) roll dough, [Fern](http://127.0.0.1:5173/?studio=fern) fill a bottle or [Bram](http://127.0.0.1:5173/?studio=bram) pick apples. |

- Meet [Ivy](http://127.0.0.1:5173/?studio=ivy), [Kit](http://127.0.0.1:5173/?studio=kit), [Otis](http://127.0.0.1:5173/?studio=otis), [Rowan](http://127.0.0.1:5173/?studio=rowan) and [June](http://127.0.0.1:5173/?studio=june). Use **1** for Idle or **2** for Greeting.
- Press **Space** to pause or resume. Drag the timeline to inspect a pose. Click the speed button for half or quarter speed.
- Drag to rotate and scroll to zoom. **Reset view** or **R** restores the clip’s angle and zoom. For the traveler and villagers, use **Camera** or **C** to switch between **Face** and **Full body**.
- Press **M** to enable studio sound or **H** to hide the controls. The studio remembers your view and playback position across live reloads in the same tab.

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
- `game.js` owns movement, collision and interactions. In `web/gameplay/`, edit `regions.ts` for names, clues and encounters, `reaches.js` for progression and combat, `temples.js` for rooms and puzzles, `saves.js` for adventure storage, and `sites.js` and `crossings.js` for shared layout data.
- `web/scenes/stage.js` assembles the world. Use `scenes/sunvale/` for the village, `islands.js` and `wilderness.js` for regions and trails, `dungeon.js` and `doorway.js` for temples, and `encounters.js` for enemy placement and attack effects.
- `web/rendering/` handles cameras, lighting, the local sky and mesh batching. `streaming.ts` prepares nearby scenes and releases distant geometry. Use `scenery.ts` for repeated static props. Keep animated joints separate.
- `web/characters/` contains the traveler, companions and shared character models and poses. The `dragon/`, `villagers/` and `monsters/` subfolders contain their models and animations.
- `web/rigs/` defines joints. The traveler, companion and dragon each have a single rig. Create a fresh rig for each villager or monster so multiple characters can animate independently.
- `web/ui/` holds the menus, character editor, maps and React components. `hud.js` sends health and other state changes to React. Keep continuous animation in the game loop. Reuse `Choice` from `shared.tsx` for swatches. Link styles from `web/styles/` after `base.css` in the Vite entry page. Images live in `web/images/`.
- `web/story/` scripts cutscenes. `web/audio/` handles music, voice playback and the dragon roar. `sound.js` connects game events to audio.
- `web/studio/` runs the [character studio](http://127.0.0.1:5173/?studio) and sets up preview links. Check poses in the [shopkeeper](http://127.0.0.1:5173/?studio=shopkeepers) and [monster](http://127.0.0.1:5173/?studio=monsters) views.
- `vite.config.js` configures React and maps captions to hosted voice clips. `build.js` runs Vite and embeds the resulting scripts, styles, images and recordings in the offline page. Dialogue was generated locally with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx). Keep each caption in `web/voices/lines.json` paired with its speaker’s numbered MP3, starting at 01.

See [the contributor guide](AGENTS.md) for project conventions and verification steps.
