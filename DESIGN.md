# Design baseline v1.0
All balance values are provisional. Thai-first UI, English localization keys. Original HD 2D anime chibi, angled overhead camera, 8 directions, layered body/hair/armor/weapon/wings, synchronized frames and directional depth. Start with 256px frame experiments; use atlases and original/licensed art. Silverhaven hub: fountain, guild, job hall, blacksmith, shops, pet sanctuary, warehouse, training, teleport. Maps: Greenleaf Meadow 1–10, Whisperwood Forest 10–20, Crystal Cavern 20–30, Sunscar Desert 30–40, Frostpeak Mountains 40–50, Dragon's Abyss 50–60. Connected zones, normal/elite/rare/boss monsters.

## Combat and classes
Real-time tap target, approach, normal attack by ASPD, manual skills, dodge telegraphs, auto modes. Damage baseline = ATK or MATK × skill multiplier × 100/(100+DEF or MDEF) × element × crit (1.5 default). Quick Slash 120%, Cross Blade 180%, Rising Strike 250% chain. Fire > earth > wind > water > fire; light/dark mutually strong; 125/100/75%. Status effects and boss resistance later. STR melee, AGI speed/evasion, VIT HP/defense, INT magic/SP, DEX accuracy/ranged/cast, LUK crit. Novice 1–9; job change at 10; advanced at 50. Base and job levels separate; active/passive/buff skills, prerequisites, reset.
- Swordsman: Knight/Berserker; STR/VIT/AGI.
- Mage: Wizard/Elementalist; INT/DEX/VIT.
- Archer: Sniper/Ranger; DEX/AGI/LUK.
- Acolyte: Priest/Monk; INT/VIT/DEX.
- Thief: Assassin/Rogue; AGI/STR/LUK.
- Craftsman: Blacksmith/Artificer; STR/VIT/DEX.
- Jester: Trickster/Phantom; throwing knives AGI/DEX physical; throwing cards AGI/INT magical normal attacks and skills. Advanced branch mapping not finalized.
- Tamer: Beastmaster/Summoner; INT/DEX/VIT.
All classes solo viable. Prototype Novice/Swordsman only.

## Progression
Prototype cap 10, alpha 30, beta 60, release target 100; expansions 150/200. Basic job cap 40, advanced 50. Status cost 1 at current 1–19, 2 at 20–39, increasing every 20. CP informational, not combat authority. EXP multiplier by monster level difference: -20 or less 10%, -19..-11 40%, -10..-6 75%, -5..5 100%, 6..10 110%, 11+ 120%. No level-based reduction to base loot rate. Death: no EXP penalty through 10, then 1% of level requirement, no level loss or equipment drop. Exact EXP curve and point grants require balancing.

## Items
Common, Uncommon, Rare, Epic, Legendary, Mythic, Divine; random affix counts 0–1,1–2,2–3,3–4,4–5,5–6,6. Equipment slots head, armor, gloves, boots, weapon, offhand, necklace, two rings, wings; separate costume, pet, mount, title. Refine target +1..15 success rates: 100,100,100,90,80,70,60,50,40,30,25,20,15,10,5 percent. Failure through +7 retains level; +8 onward loses one unless protected; never destroys item. Pity and protection planned; exact economy pending. Normal/G/DG/XG preserve affixes/refine on upgrade. Cards 0–3 sockets, sets, element enchant, crafting, reroll, lock, storage, presets. Pet hatch/feed/evolve/breed; mounts travel; wings progression; costumes cosmetic-first. Independent drop rolls; sample slime card 0.05%, egg 0.01%. Lock overrides automatic disposal.

## Auto farm
Manual, auto attack, smart presets, advanced rules, future offline server mode. Stationary/radius/waypoint/full map; whitelist/blacklist, target priority, level/element filters, anti-KS, timeout, retaliation. Skill priority rules check cooldown, SP, range, buffs, HP, target HP and mob count; gather mobs with safety limits. Potion thresholds, loot filters by item/rarity/affix, auto lock rares, return town to deposit/sell/buy then resume, budgets and failure stops. Manual override. Farm reports kills, EXP, net gold, rare loot, potions, deaths. Offline proposed 80% efficiency, 12h cap; server required. No VIP gate for basic or advanced auto. V1 basic target/radius/skills/potions/loot; V2 rules/gathering/town/waypoints; V3 party/offline.

## UI and architecture
Dark translucent fantasy gold, landscape, touch joystick and tap movement, mouse/keyboard, HUD HP/SP/CP, minimap, quest, EXP, chat later, configurable hotbar (target 3 pages × 6), inventory, character, skill, blacksmith, auto settings. Safe areas, UI scale, zoom, reduced effects, 30/60 FPS targets; 120 optional. Phaser 3 + TS + Vite; HTML/CSS overlays; pure simulation core, JSON data schemas, IndexedDB versioned saves and export/import, local settings. Future Node/Colyseus/PostgreSQL authoritative server; local saves cannot enter live economy. GitHub source of truth, Vercel preview, no secrets. Initial load target <=20MB, 60 minute device test. These are targets, not verified results.
