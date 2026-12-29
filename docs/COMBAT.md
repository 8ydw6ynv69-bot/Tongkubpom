# Phase 02A · Greenleaf Meadow

> Historical v0.0.4 reference. [Phase 02B](SKILLS.md) adds manual skills, critical hits and session resources carried across portals.

The approved Phase 01C rollback point is `1923796d5e4f4eea5316866bd9b1d34f082002d1`. See [the checkpoint log](../PROGRESS.md) for recovery. The design baseline remains [DESIGN.md](../DESIGN.md). All balancing below is provisional.

## Play a round

1. From the Silverhaven fountain, walk east or tap the blue crystal labelled **ทุ่งกรีนลีฟ**. A brief overlay covers travel. Arrival is west of the pair of sanctuary stones.
2. Tap a creature. The gold ring and arrow identify the selected monster. The panel shows its Thai name, level and remaining HP. Tapping a different creature replaces the selection.
3. Press **โจมตี**, press Space, or tap the same monster again. Rowan approaches and swings repeatedly at that enemy only. A kill ends the sequence.
4. Use **×**, Escape, the joystick, movement keys or a ground tap to stop attacking. An enemy already in pursuit may still hit you. Retreat toward the entrance to break aggro.
5. The west portal returns to town. If defeated, Rowan returns to the fountain automatically after two seconds. Enter again at full health. Base and Job progression, class, committed attributes and learned ranks survive defeat.

## Map and save contract

`src/simulation/maps.ts` holds map IDs, names, props, collision, bounds, portal centers, destinations and landing points. Both areas use the existing 12 × 8 player footprint. Positions are in world pixels relative to map center, positive Y south. Silverhaven retains its approved obstacles. The town portal is at (144, 12), the meadow portal at (−407, 14). Landing points (−320, 14) and (78, 12) are outside the opposite trigger. Enter a 17 pixel radius to travel. An initially overlapping save must leave the circle or explicitly tap the portal before activation.

The scene owns a single input binding and camera. Each visit creates a fresh walker. Transitions lock input, flush destination state, discard combat and its views, remove old scenery and tweens, then set new camera bounds. Static textures stay cached. Meadow creatures cannot enter the sanctuary at X ≤ −252. The path planner accounts for the footprint at this boundary.

IndexedDB still uses database `fantasy-camp`, store `settings`, key `silverhaven`. Existing version 1 records load as town coordinates. New version 2 records require `map`, a walkable `position` on that map, and `zoom` in [0.8, 2]. Invalid data starts in town. The database version is unchanged. Version 1 clients will safely reset an unfamiliar record on rollback. Health and encounters are per visit. Reloading a field save starts a fresh population at full health and can put the player near aggressive wolves.

## Simulation

`entities.ts` separates instance identity and current state from reusable species profiles. `combat.ts` accepts select, attack, walk and cancel commands. UI and AI share the same pursuit, strike, and hit checks. Rendering consumes swing, impact and death events. The scene owns map lifecycle and the Thai HUD. For future authoritative play, validate and advance commands on the server and send snapshots and events to the renderer. Current data is local and untrusted.

| Actor | Level | HP / SP | ATK / DEF | ASPD | Reach | Speed | Impact | Respawn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Rowan | 1 | 300 / 100 | 30 / 10 | 1.2 | 36 | 88 | 250 ms | Town |
| Greenleaf Slime | 3 | 120 / 0 | 8 / 5 | 0.8 | 24 | 24 | 350 ms | 5 s |
| Horn Rabbit | 5 | 200 / 0 | 15 / 8 | 1.0 | 29 | 61 | 280 ms | 8 s |
| Meadow Wolf | 8 | 350 / 0 | 25 / 15 | 1.1 | 32 | 72 | 310 ms | 12 s |

ASPD is attacks per second. Speed is world pixels per second. Reach is measured foot center to foot center. Rowan's 36 pixels allow room for the sword and two silhouettes. Both actors must be alive and hostile with a clear segment in range at impact. The windup is consumed once even on a miss. A canceled or replaced attack retains its original cooldown. Damage is `max(1, round(ATK × 100 / (100 + DEF)))`. A slime takes 29 per hit and falls on the fifth. Basic attacks spend no SP.

The meadow advances in fixed 1/60 second steps with up to 0.5 seconds of catch-up per update. Timing rounds up to the next simulation tick. Hidden pages suspend gameplay. Movement, gestures and input reset on interruption. Character poses are visual only.

## Spawns and performance

Six zones in `spawns.ts` provide five passive slimes, four retaliatory rabbits and four aggressive wolves. Each zone defines a count, center and radius. Spawn slots use a bounded search, skip blocked positions, and retry crowded respawns. A new life has a new ID. Wolves acquire within 124 pixels. Leash distances are 212 pixels for wolves and 168 for rabbits, measured from each home. Returning enemies reset at home. Slimes wander without attacking.

AI decisions use 200 ms intervals. Enemies share a cached visibility graph. Pursuit reuses routes until targets move materially. Monster art consists of three original temporary Canvas illustrations generated once per game with no extra downloads. Offscreen enemies skip drawing. Combat uses a recycled pool of ten damage labels. The development character preview and fallback remain available. The hero's sword follows a procedural windup. Monster lunge and hit reactions are simple placeholders. Actors can overlap each other. Solid scenery still blocks navigation and attacks.

## Device checks

On iPhone and iPad Safari in landscape, test both portals repeatedly, pinch zoom and safe areas, restore a meadow position, switch targets, interrupt an attack, evade a wolf and confirm a defeat returns to the fountain. Try backgrounding during a swing and rotating with the joystick held. Check readability with multiple attackers, thermal behavior and frame stability over a longer session. Use `?debug=1` for FPS and coordinates. Browser automation alone cannot establish sustained device performance.

## v0.0.4 release checks

Strict TypeScript, Vite production build and all 45 Node tests passed. No lint script is configured. The JavaScript bundle is 338.75 KB gzipped, up from 332.14 KB. Vite reports the existing large-chunk warning.

Headless Chromium and WebKit exercised the production build at 844 × 390 and 1024 × 768. Both entered the meadow, selected and cleared targets, canceled pursuit, killed a slime, loaded a saved location near wolves, took damage, returned to Silverhaven after defeat and re-entered with 300 HP. The debug counter at sampled checkpoints ranged from 43–50 FPS in the final Chromium run and 13–47 FPS in WebKit. These are spot readings under variable cloud load, not averages or physical Safari results. WebKit's first combat run timed out during startup. The rerun passed. Verify frame pacing, input latency and readability on actual devices before approving the prototype.

## Auto combat

Leave the protected entrance in Greenleaf Meadow. Tap the gear to configure AUTO, then tap AUTO to start at your current position. A manual start resets the report. The report counts active simulation seconds, confirmed kills, credited Base and Job EXP and hourly rates, potion usage, loot, deaths and Gold after sales and purchases. It survives map changes until restart or reload. Use the report tab to save up to 12 named profiles. Saving the same name updates it. Tap a name to load its settings.

- **Combat** checks safety before recovery. The HP stop defaults to 30%. Set the HP potion threshold higher than the stop. HP has priority over SP. Only unlocked potions are used and the three-second cooldown is shared with manual use.
- **Area** defaults to a 15 m circle (5–50 m, 12 pixels per meter). Stationary stays in place. Add up to 12 current positions for waypoint patrol, which scans within the configured radius of each point. Full map searches the meadow. Exclusions override included species. Choose nearest, lowest HP, attackers first or highest level. A gather count above one attracts nearby aggressive wolves for up to three seconds above 60% HP. Normal aggro and leash rules still apply.
- **Skills** in Smart mode use enabled skills in order with optional combo priority. Adding IF–THEN rules replaces that order. The first matching, enabled, available skill wins. The buff timer tracks the existing combo window in seconds. Count includes live enemies within 6 m. The SP floor defaults to 20%. Basic attacks continue if no skill qualifies.
- **Loot** always takes available Gold when enabled. Category and minimum rarity apply to all items. Grade, refinement and required affix apply to gear. Natural gear starts at Normal +0. Filtered drops remain available manually. Optional Rare+ locking also locks the receiving stack for stackable items.
- **Town** waits until safe after combat. Enable returns on a full bag or low unlocked potion counts. Zero disables a potion type. Set stock targets above the low threshold. Sales default off and only apply to unlocked Slime Jelly, Rabbit Horn and Wolf Fang. Deposits move other unlocked non-potions. Spending is capped across all trips in a session. A failed batch stops in town. A successful uninterrupted trip returns to the saved field position with the same anchor, patrol and report.
- AUTO checks decisions every 250 ms. Targets time out at 18 seconds. Stalled movement retries after two seconds. Failed targets are skipped for six seconds and three failures without a kill stop AUTO. Stopping cancels movement and actions but incoming hits can still land.
- Tap AUTO again, move, issue a combat command or change settings to stop. Manual travel, defeat, focus loss, resizing and hiding the page also stop AUTO. Only preferences and profiles persist in the v7 character save. Reload always starts with AUTO off.

## Base EXP

Start at Lv.1 with zero EXP. Each successive level costs 100, 130, 160, 200, 240, 290, 340, 400 and 450 EXP. Overflow carries forward until Lv.10 (2,310 total). Kills at MAX LEVEL still count toward kills/hour. Only accepted EXP contributes to totals and EXP/hour.

Slimes give 25, rabbits 45 and wolves 80 base EXP. Subtract the player's pre-kill level from the monster level. The six modifier bands in DESIGN.md apply before rounding to the nearest integer with a minimum of one. Manual and auto attacks share the lethal-hit reward path. There is no level-based stat change, refill or death penalty.

Version 7 retains the version 3 progression fields for level, current EXP and total credited EXP together on each gain. Legacy saves start at Lv.1 and migrate on the next save. A fresh encounter starts on map entry or reload. Death events are never persisted or replayed.

## Loot and inventory

Each confirmed player kill creates one pile at the monster's feet, including at both level caps. Gold is guaranteed. Each item rolls separately for one unit.

| Monster | Gold | Material | HP / SP potion | Sword | Leather Armor | Silver Ring |
| --- | --- | --- | --- | --- | --- | --- |
| Slime | 5–10 | Slime Jelly 65% | 12% / 8% | Wooden 5% | 2% | 0.5% |
| Rabbit | 10–20 | Rabbit Horn 60% | 15% / 10% | Iron 3% | 3% | 0.8% |
| Wolf | 20–35 | Wolf Fang 55% | 20% / 12% | Iron 5% | 4% | 1% |

Tap a pile to approach within 22 world pixels on a clear path. Gold goes to the wallet even with a full bag. Remaining items stay in a teal pile until collected or expired. Colored labels show equipment names and tiers. Piles expire after 60 active seconds, including time in town, and disappear on reload. AUTO settings offer optional Auto Loot, off by default. It uses the existing radius and safety stops and yields to incoming threats. The report records collected quantities and the latest 20 equipment pickups of Rare tier or higher.

Open กระเป๋า to inspect 40 slots. Materials and potions stack to 999 per slot. Each equipment piece has a unique instance ID. A diamond marks locked items. Locked potions must be unlocked before use. Small HP Potions restore up to 100 HP and Small SP Potions restore up to 30 SP. Both share a three-second cooldown. Use is manual only.

Version 7 stores wallet, inventory and equipment slots, locks and potion deadline with character data in one IndexedDB record. Earlier saves start with an empty bag and wallet.

## Equipment

Hunter starts with a two-handed Hunter Slingshot at Base 10. Archer takes an Archer Short Bow and Gunner takes a Field Musket at Base 50. The slingshot and bow each retain +10 ATK, ATK refinement and a 30 Gold base resale value. Class changes move displaced items to the bag or recovery queue. These starters are absent from merchant stock, monster drops and crafting recipes.

On loading an older v7 Hunter, the validator maps `starter_bow` to `starter_slingshot` before checking eligibility in every container. Instance, lock, grade, refinement, pity, sockets, rarity and affixes use the same validation rules. The next normal write records `hunterWeapon: 2` for that Hunter. Existing Archer and Gunner saves keep their items. A bow acquired later remains a bow.


| Item | Base Lv. | Slot | Bonus |
| --- | --- | --- | --- |
| Wooden Sword | 1 | Main Hand | ATK +5 |
| Iron Sword | 5 | Main Hand | ATK +15 |
| Leather Armor | 3 | Chest | DEF +5, MaxHP +30 |
| Silver Ring | 1 | Ring 1 or Ring 2 | LUK +2 each |

Both swords are one-handed and available to Beginner and Warrior. Armor and rings have no class restriction. The remaining positions are reserved. Two-handed profiles require an empty off hand. Requirements check allocated attributes before gear bonuses.

Use กระเป๋า → อุปกรณ์ to compare an item with each valid slot. The change shown includes passives. Use สวมอยู่ to inspect a slot and ถอด to remove its item. Swaps reuse the incoming item's bag cell. Removing gear needs a free cell. Locks follow the item and protect it from disposal. The same safety lock as status allocation applies during combat, AUTO and the five-second recovery period.

Gear attributes add to allocated values without spending points. Flat bonuses follow attribute formulas and precede passive multipliers. Increasing a maximum never heals the player. Decreasing it clamps the current resource. The preview uses the existing default outfit and scales sword and coat layers. Rings have no dedicated art.

Version 7 records worn instances in the same atomic save as the bag. Earlier saves start with empty positions. A duplicate instance is retained once, favoring bag ownership. Misplaced or ineligible equipment returns to the bag. If it is full, รอคืน shows how many recovered items wait for an empty cell.

### Phase 04C.1 · Rarity

Equipment rolls once after the drop checks. Common 50%, Uncommon 28%, Rare 14%, Epic 5%, Legendary 2%, Mythic 0.9%, Divine 0.1%. Each v7 equipment slot keeps its tier through pickup, swaps and reloads. Missing or invalid tiers become Common. Rarity determines the number of random options on new gear. The isolated GM item grant offers Random or a fixed tier for equipment.

### Random options

When a pickup or GM grant creates an inventory instance, it rolls unique options from the sword, armor or ring pool. In tier order the counts are 0–1, 1–2, 2–3, 3–4, 4–5, 5–6 and 6. Both counts are equally likely where applicable. Options persist with the instance in v7. Missing or invalid sets grant no bonus and never roll on load.

Attributes add 1–5, ATK 1–8, DEF 1–5, HP 10–50 and SP 5–20. ASPD percentages (1–5% each) sum before scaling attack speed. CRIT adds 1–3 percentage points. Swapping changes maximum resources without refilling current values.
