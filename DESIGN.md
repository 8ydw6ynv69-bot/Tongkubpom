# Design baseline v1.0
All balance values are provisional. Thai-first UI, English localization keys. Original HD 2D anime chibi, angled overhead camera, 8 directions, layered body/hair/armor/weapon/wings, synchronized frames and directional depth. Start with 256px frame experiments; use atlases and original/licensed art. Silverhaven hub: fountain, guild, job hall, blacksmith, shops, pet sanctuary, warehouse, training, teleport. Maps: Greenleaf Meadow 1–10, Whisperwood Forest 10–20, Crystal Cavern 20–30, Sunscar Desert 30–40, Frostpeak Mountains 40–50, Dragon's Abyss 50–60. Connected zones, normal/elite/rare/boss monsters.

## Combat and classes
Real-time tap target, approach, normal attack by ASPD, manual skills, dodge telegraphs, auto modes. Damage baseline = ATK or MATK × skill multiplier × 100/(100+DEF or MDEF) × element × crit (1.5 default). Quick Slash 120%, Cross Blade 180%, Rising Strike 250% chain. Fire > earth > wind > water > fire; light/dark mutually strong; 125/100/75%. Status effects and boss resistance later.

Beginner covers Lv.1–9. First advancement unlocks at Base Lv.10 and advanced classes at Base Lv.50. Base and job levels are separate. All classes can play solo and use pets. Warrior is the only playable advancement in Phase 03C. Beginner and Warrior can equip one-handed swords. Advancement and skill access are independent of equipment.

| First advancement | Advanced paths |
| --- | --- |
| Knight | Defender / Renegade |
| Warrior | Swordmaster / Berserker |
| Mage | Fire Wizard / Ice Wizard |
| Priest | Apostle / Templar |
| Clown | Assassin / Gambler |
| Craftsman | Artisan / Demolitionist |
| Hunter | Archer / Gunner |
| Cook | Chef / Food Fighter |

Clown throwing knives use STR + AGI for physical damage. Throwing cards use INT + AGI for magical damage, including magic-based normal attacks.

## Status

STR, AGI, INT, VIT, WIS and LUK each start at 1. Every Base Level gained grants three points. Each increase costs one point and a full reset is free. For each formula below, n is the attribute value minus one.

Phase 06A uses the following gains per point above 1, including equipment attributes. Each derived value starts at its base once. The coefficients live in `src/simulation/status.ts`.

| Attribute | Primary formula | Additional gain per point |
| --- | --- | --- |
| STR | ATK = 30 + 3n | 2 HP |
| AGI | ASPD = 1.2 + 0.025n attacks/sec, HIT = 100 + 2n | 0.3 ATK (Warrior 0.4), 0.05 percentage points CRIT, 0.5 FLEE |
| INT | MATK = 20 + 3n, healing power = n | 1 SP |
| VIT | MaxHP = 300 + 25n, DEF = 10 + n | 0.2 MDEF |
| WIS | MaxSP = 100 + 8n, MDEF = 10 + n, SP regeneration multiplier = 1 + 0.02n | 0.3 MATK |
| LUK | CRIT = 5% + 0.3n percentage points, FLEE = 2n | 0.1 ATK, 0.1 MATK |

Equipment flat bonuses precede passives and percentage bonuses. Recalculation clamps current HP and SP to the new limits. Healing power is informational and does not affect potions. HIT, MDEF, FLEE and MATK remain informational for current weapons.

Future main-hand profiles replace specific rates once. Throwing weapons and dual daggers use 1 and 1.5 ATK per AGI respectively. Cards add 1 MATK per AGI and use MATK for normal attacks. Monsters currently have a single defense value. No new weapons are available.

## Progression
Prototype cap 10, alpha 30, beta 60, release target 100; expansions 150/200. Basic job cap 40, advanced 50. CP informational, not combat authority. EXP multiplier by monster level difference: -20 or less 10%, -19..-11 40%, -10..-6 75%, -5..5 100%, 6..10 110%, 11+ 120%. No level-based reduction to base loot rate. Death: no EXP penalty through 10, then 1% of level requirement, no level loss or equipment drop. The prototype EXP curve is documented in docs/COMBAT.md.

## Items
Common, Uncommon, Rare, Epic, Legendary, Mythic, Divine; random affix counts 0–1,1–2,2–3,3–4,4–5,5–6,6. Equipment slots head, chest, gloves, boots, main hand, off hand, necklace, two rings, wings; separate costume, pet, mount, title. Refine target +1..15 success rates: 100,100,100,90,80,70,60,50,40,30,25,20,15,10,5 percent. Failure through +7 retains level; +8 onward loses one unless protected; never destroys item. Pity and protection planned; exact economy pending. Normal/G/DG/XG preserve affixes/refine on upgrade. Cards 0–3 sockets, sets, element enchant, crafting, reroll, lock, storage, presets. Pet hatch/feed/evolve/breed; mounts travel; wings progression; costumes cosmetic-first. Independent drop rolls; sample slime card 0.05%, egg 0.01%. Lock overrides automatic disposal.

## Auto farm
Manual, auto attack, smart presets, advanced rules, future offline server mode. Stationary/radius/waypoint/full map; whitelist/blacklist, target priority, level/element filters, anti-KS, timeout, retaliation. Skill priority rules check cooldown, SP, range, buffs, HP, target HP and mob count; gather mobs with safety limits. Potion thresholds, loot filters by item/rarity/affix, auto lock rares, return town to deposit/sell/buy then resume, budgets and failure stops. Manual override. Farm reports kills, EXP, net gold, rare loot, potions, deaths. Offline proposed 80% efficiency, 12h cap; server required. No VIP gate for basic or advanced auto. V1 basic target/radius/skills/potions/loot; V2 rules/gathering/town/waypoints; V3 party/offline.

## UI and architecture
Dark translucent fantasy gold, landscape, touch joystick and tap movement, mouse/keyboard, HUD HP/SP/CP, minimap, quest, EXP, chat later, configurable hotbar (target 3 pages × 6), inventory, character, skill, blacksmith, auto settings. Safe areas, UI scale, zoom, reduced effects, 30/60 FPS targets; 120 optional. Phaser 3 + TS + Vite; HTML/CSS overlays; pure simulation core, JSON data schemas, IndexedDB versioned saves and export/import, local settings. Future Node/Colyseus/PostgreSQL authoritative server; local saves cannot enter live economy. GitHub source of truth, Vercel preview, no secrets. Initial load target <=20MB, 60 minute device test. These are targets, not verified results.
