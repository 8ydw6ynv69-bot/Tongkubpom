## ART-021G · Silverhaven HD (unreleased)

Integrated the supplied ART-021F atlas, plaza, buildings and four closed gates. Scenery sorts at its base and fades over the player. Tap routes and manual movement share the new collision shapes. Existing saves that land inside new scenery return to town spawn with their character data and zoom intact. The Greenleaf crystal and service NPCs retain their coordinates.

## 07F.1 · Original game audio

Added [touch audio settings](docs/AUDIO.md), synthesized combat and progression cues, regional music sketches, boss transitions and optional ambience. Character saves and combat rules remain unchanged.

## 07E.1 · Shared HD monster rendering

Added a [monster atlas and animation foundation](docs/MONSTER_ASSETS.md) with shared map textures and procedural fallback. Existing monsters retain their current appearance while ART-019 is in production.

## GM job controls

Added เปลี่ยนอาชีพ and a reload confirmation. GM characters can switch jobs at any Base level on any map. Level controls now ignore pending job selections.

## 07C.8 · Final male first jobs

Clown and Cook now have eight-direction HD outfits, attacks and portraits. Hunter fires slingshot pellets. Older Hunter starter bows convert in place with upgrades intact. Archer keeps the bow and Gunner keeps the gun. All nine male starter and first-job characters now use HD packs.

## 07D.4 · Card & Crafting Review

At Base Lv.5, craft a Refinement Stone at Blacksmith with five Slime Jelly, three Rabbit Horn and 180 Gold. Craftsman, Artisan and Demolitionist pay 162 Gold. Preview unlocked materials and confirm before payment. Existing cards and drop rates are unchanged.

## 07D.3 · Mount System Foundation

Exchange ten Slime Jelly in กระเป๋า → พาหนะ for the Ember Hare. Ride 35% faster between fights and optionally let Auto Farm summon for long trips. Ownership and selection survive reload.

## 07D.2 · Accessory System Part 1

Quartz Bats, Sun Jackals and Rime Wolves can drop Night Bat Wings, Spirit Fox Tail and Shadow Ninja Necklace respectively. All classes share one Accessory slot. Compare, equip and refine them like other gear. In กระเป๋า → สวมอยู่ use ซ่อนเครื่องประดับ to hide the art and keep the bonuses.

## 07D.1 · Pet System Part 1

Open **กระเป๋า → สัตว์เลี้ยง** to hatch two Mist eggs, switch companions, feed them and preview branching evolutions. Active companions earn combat EXP and grant a small bonus while fed. Auto Farm can feed from unlocked materials above a reserve and report consumption. Earlier saves receive the same eggs as new characters.

## 07C.7 · Craftsman and Hunter HD

Craftsman now swings a separate hammer and Hunter draws a bow in eight directions. Arrows launch from the equipped bow. Both jobs have a portrait and live equipment preview. Manual combat and Auto Farm share the same poses. Existing saves, stats, skills and progression are unchanged.

## 07C.6 · Priest HD

Priest now walks and casts in eight directions with a separate holy wand and a portrait in the equipment panel. Smite and Halo show white and gold impacts. Mend shows the HP restored in green. Shared shield and buff effects follow their recipients. Manual and Auto Farm use the same presentation. Skill behavior, stats and saves are unchanged.

## 07C.5 · Mage HD

Mage now walks and casts in eight directions. The Apprentice Staff follows the glove, and magical charge and projectiles follow the orb. The equipment panel shows the supplied portrait and current gear. Manual play and Auto Farm share the same poses and confirmed impact feedback. Combat, gear stats, skill definitions and saves are unchanged.

## 07C.4 · Warrior HD

Warrior now has eight HD facings, an equipment portrait and a separate two-handed sword for walking, attacks and all three blade skills. Manual play and Auto Farm share the existing combat effects. Gear rules, stats, skill timing and saves are unchanged.

## 07C.3 · Shared combat visual effects

Added directional slashes, punch, heavy and critical impacts, casting, healing, buffs, defensive cues and five projectile styles. Heroes and monsters flash and recoil on damage. Reduced quality skips dust, particles and recoil. Combat timing, damage, equipment and saves are unchanged.

## 07C.2 · Shared visuals and equipment

Players, town NPCs and monsters now have soft ground shadows that stay underfoot during attacks. HD packs can specify two hand contacts, grip offsets, rotation, scale and layer order. Added local alignment guides and cleanup for late class textures. No new art, gameplay changes or save migration.

## 07C.1 · Knight HD vertical slice

Knight now uses ART-002 for eight-direction idle, walking and basic sword attacks in manual and Auto Farm combat. Equipped swords and a cosmetic shield share their placement with the bag portrait. Active-job loading and same-body fallbacks preserve the Beginner sheets and gameplay rules.

## 07B.4 · Shared character and asset foundation

Beginner keeps the HD body with gear and unsupported actions. Wooden and iron swords reuse independent art in the world and bag. Missing weapon art stays hidden. Added shared motion selection, mirrored grip metadata, per-frame depth, skill windup and defeat fades. No new art, gameplay content or save changes.

## 07B.3 · Beginner HD unarmed combat

Added four punch frames per facing for manual and Auto Farm attacks. Bare HD Beginners retain directional HD idle for unsupported combat poses and missing punch frames.

## 07B.2 · Beginner Male HD

Integrated the supplied eight-direction atlas for bare Beginner locomotion and bag preview. Retained articulated equipment and action poses. Empty hand slots no longer display default gear.

# Changelog

## Phase 07A · Visual foundation preparation

- Added the [renderer audit and HD asset production plan](ART_DIRECTION.md), proposed mobile budgets and pending device checks. Documentation only.

## Phase 06G · Advanced classes

- Confirm a permanent second job at Silverhaven Job Hall from Base Lv.50. All 16 paths retain first-job skills and use a separate Lv.1–50 tree in v7 saves.
- Added 48 actives, 32 passives, switchable skill bars, weapon requirements, AUTO presets and isolated GM testing. See [advanced jobs](docs/SKILLS.md#phase-06g--advanced-jobs).

## Phase 06BC · Class and skill expansion

- Choose any of eight first jobs at Base Lv.10. Each has three active skills and two passives. Existing Warrior ranks and saves carry over.
- Added starter weapons, ranged and magical attacks, healing, area damage, buffs, Guard and learned-skill presets under AUTO → ทักษะ.
- The isolated GM preview can switch jobs in Silverhaven at Base Lv.10.

## Phase 06A · Advanced Status V2

- Tap an attribute name in สถานะ to see class-specific gains per point. The preview includes secondary bonuses and healing power. Existing allocations, equipment, passives and saves carry over.
- Added scaling profiles for future throwing weapons, dual daggers and magical cards.

## Phase 04F.4 · Grade crafting

- Upgrade unlocked weapons and armor at the Blacksmith with 100% success. Normal → G costs 10 Grade Stones and 10,000 Gold, G → DG costs 25 and 30,000, and DG → XG costs 50 and 100,000. Payment and the grade save together.
- Slime, Rabbit and Wolf independently drop Grade Stones at 1%, 2% and 3%. GM grants use `grade_stone`.

## Phase 04F.3B · Card drops and Blacksmith removal

- Slime, Rabbit and Wolf independently drop their cards at 0.5%, 0.3% and 0.2%. New gear rolls 0–3 sockets at 50%, 35%, 12% and 3% independently of rarity. Existing gear keeps its sockets.
- The Blacksmith returns one selected card from unlocked bag or worn equipment for 5,000 Gold. Payment and return save together.

## Phase 04F.3A · Cards and sockets

- Select bag or worn gear to fill its first empty socket permanently with an unlocked card. Slime adds 5% MaxHP, Rabbit adds 5% ASPD and Wolf adds 5 percentage points of CRIT. Only worn gear applies bonuses.
- GM grants include cards and 0–3 sockets. Existing equipment and normal drops have zero sockets.

## Phase 04F.1 · Equipment grades

- Normal, G, DG and XG add 0%, 10%, 20% and 35% to base ATK and DEF alongside refinement. Affixes stay unchanged. Existing gear defaults to Normal. Inspect grades in item details or choose one in GM item grants.

## Phase 04E.2 · Warehouse

- Tap Warehouse east of Silverhaven’s fountain to deposit or withdraw quantities. The 100 slots retain gear details and locks. Matching stacks merge up to 999. Worn items stay equipped.

## Phase 04E.1 · NPC Shop

- Tap Shop southeast of Silverhaven’s fountain to buy potions, stones and scrolls or sell a bag stack or individual gear. Locked and worn items are excluded. Rare or higher and refined equipment require confirmation.

## Phase 04D.2 · Protection & Pity

- Each failure adds 2 percentage points to that item’s next chance, up to 30. Success resets the bonus. The Blacksmith shows the final chance capped at 100%.
- Select one Protection Scroll per attempt to prevent a downgrade. The scroll is spent even on success. Available through isolated GM grants.

## Phase 04D.1 · Refinement

- Silverhaven’s Blacksmith refines swords and armor up to +15 using Gold and Refinement Stones from meadow monsters. Preview base stats and failure risks before spending. Failed attempts never destroy equipment.
- Bag and worn details show refinement. The isolated GM build supports fixed refinement levels.

## Phase 04C.2 · Random options

- New equipment rolls up to six persistent bonuses by rarity and slot. Details and comparisons include options. Existing equipment keeps its previous stats.

## Phase 04C.1 · Equipment rarity

- Added seven persistent equipment tiers, colored inventory and ground labels, Rare+ pickup history and a protected GM grant selector. Existing gear defaults to Common. Drop chances and stats are unchanged.

## Phase 04B.1 · GM testing tools

- Added a separate GM preview and save database with mobile controls for progression, grants, recovery, God Mode, travel, spawns and confirmed reset. Production stays on v0.0.11 without the panel.

## v0.0.11 — Phase 04B · Equipment

- Added ten positions, requirements, comparison, equip, swap and unequip with combat locks. Flat item bonuses apply before Warrior passives.
- Added a layered preview and v7 saves with duplicate checks and recovery of displaced equipment. Existing item IDs and drop tables are unchanged.

## v0.0.10 — Phase 04A · Item drops and inventory

- Added independent monster drops, timed ground loot, manual pickup, optional Auto Loot and collection reports.
- Added 40 slots, stack merging, equipment IDs, wallet, sorting, locks, manual HP/SP potions and v6 saves. Equipment has no combat effects.

## v0.0.9 — Phase 03C · Warrior

- Added the Silverhaven Job Hall trainer, one-time Warrior advancement and independent Job levels through 10.
- Added five ranked skills, passive stat bonuses, confirmed free reset, locked-skill checks, Job farm statistics and v5 save migration.

## v0.0.8 — Phase 03B · Beginner status

- Added six attributes with three points per Base Level gained, previews, combat locks and free confirmed resets. Manual and auto combat use the same derived stats.
- Added v4 saves and retroactive point budgets. Updated the approved class roadmap. Advancement remains planned.

## v0.0.7 — Phase 03A · Base level and EXP

- Added level-adjusted EXP for confirmed player kills, overflow through Lv.10, HUD feedback and auto session EXP statistics.
- Added version 3 saves with legacy migration. Level-ups leave combat stats, HP and SP unchanged. Death preserves progression.

## v0.0.6 — Phase 02C · Auto combat foundation

- Added optional basic and smart combat in Greenleaf Meadow, bounded by a session anchor, monster selection, HP cutoff and SP reserve.
- Added mobile settings, ordered skill toggles and a session kill report. Settings survive reloads. Manual input and interruptions stop automation.

## v0.0.5 — Phase 02B · Skills and combos

- Added three manual melee skills with Thai controls, number keys, independent cooldowns, SP costs and regeneration.
- Added independent player critical rolls and a three-stage, same-target combo with a three-second continuation window. A lethal finisher still displays completion.
- Shared the player and cooldown clock across portals. Added one pending skill slot, revalidation and normal attack resumption.
- Added original skill icons, directional sword poses, pooled slash effects and distinct critical feedback.
- Expanded tests for damage, interruptions, buffering, timing, chain expiry, resource safety and portal transitions.

## v0.0.4 — Phase 02A · Basic combat

- Connected Silverhaven and Greenleaf Meadow with two portals, safe landings and map-aware saves compatible with existing town records.
- Added 13 monsters across six zones, three distinct behaviors, obstacle-aware pursuit, leashing, defeat and timed respawns.
- Added manual target selection, single-target melee continuation, impact timing, Thai combat controls, player HP/SP, enemy health and damage feedback. Defeat returns the player to town.
- Reused the layered adventurer and generated three original temporary monster textures. No new dependencies.
- Added map, save, AI, targeting, timing, damage, defeat and respawn regressions.

## v0.0.3 — Phase 01C · HD 2D character prototype

- Added one original Novice, Rowan, with a versioned PNG atlas, vector source, attachment rig, directional depth and synchronized idle and walk cycles.
- Added a development-only turntable, layer toggles, joint guides and scale inspection. The previous character handles failed atlas loads.
- Preserved the town, movement rules, collision size, zoom range and Phase 01B saves. Added offscreen scenery culling and adaptive canvas resolution.
- Added renderer data and animation regression tests and documented the art workflow and automated performance comparison.

## v0.0.2 — Phase 01B · Movement & Mobile Polish

- Added tap and click navigation with a destination ring, blocked-target feedback and A* routing around Silverhaven's obstacles.
- Preserved normalized manual movement and added immediate route cancellation for joystick and keyboard input.
- Added smooth camera follow, pinch and wheel zoom, zoom controls and browser-supported fullscreen.
- Added versioned IndexedDB position and zoom restoration, interruption handling and an optional FPS overlay.
- Added automated tests for route safety, frame-rate independence, input priority and persistence.

## Phase 01A — Playable Foundation

- Added a Vite, strict TypeScript and Phaser 3 browser prototype of Silverhaven with original placeholder scenery and one adventurer.
- Added normalized eight-direction movement, keyboard and virtual joystick controls, obstacle and boundary collision, and a following camera.
- Added a responsive Thai landscape interface with safe-area offsets and input reset on interruption.
- Added independent movement tests, local run instructions and Vercel setup notes.

## Design v1.0
- Initial design starter pack; no game implementation yet.

## Phase 05
- Added AUTO recovery, routes, targeting and conditional skills.
- Added filtered loot, optional rare locking and budgeted Silverhaven trips.
- Added named AUTO profiles, mobile tabs, extended reports, stop reasons and stalled route recovery.

## 06DEF
- Five connected fields and configurable Base 60 / Job 40 curves.
- Added six field populations, boss warnings, AUTO filters, GM spawns and five armor tiers.
- Added Adventurer Guild quests with persistent objectives and transactional rewards.

## 07F.2 · Greenleaf Meadow

Added original procedural meadow and canopy art, soft tree shadows, monster canopy fading, optional world atlas data and active-map cleanup. No gameplay or save changes.

## 07F.3 · World atmosphere

Added fountain ripples, foliage movement, meadow butterflies, forest leaves, crystal motes, drifting sand, snow and embers. Ambient effects respect low graphics and reduced motion at map entry.

### ART-022E · GM preview
Greenleaf HD adds three crossings, connected farming loops, cliffs, ruins,
cave, camp and a boss grove. Whisperwood travel now uses the far east road.
Blocked Greenleaf saves return to the entrance with progression preserved.
Field-specific pathing, line of sight and loot checks isolate other maps.

### ART-024A · GM preview
Add GM-summoned Pipiyo with five animated clips, mirrored directions,
visual hit reactions, feathers and rate-limited chirps. Apply Monster Scale
Standard v1.0 to all field rosters, bars, shadows and pointer targets.

### Greenleaf GM density trial
Pipiyo HD replaces the slime visual on greenleaf_slime. Retire the separate
prototype and migrate saved farm filters. Greenleaf now has 33 common mobs
and three special ranks. Common deaths roll separate 3–8 second timers.
Stagger sight and assistance by 850 ms with three active attackers as the
join threshold. Preserve direct retaliation and special respawn schedules.
