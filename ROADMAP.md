# Roadmap
00 Design; 01 foundation; 02 combat; 03 RPG/save; 04 loot/equipment/refine; 05 auto farm; 06 world/NPC/quest/boss/classes; 07 pet/wings/mount/cards/crafting; 08 server/accounts/database; 09 multiplayer/social/market; 10 alpha/balance; 11 public release. No deadline. Each phase requires build/tests and user approval before next phase.

## Phase 01 — First Steps v0.0.1
One small original town test map and one placeholder adventurer. 8-direction movement, idle/walk, joystick, tap-to-move with obstacle handling, camera follow/zoom, collision, landscape responsive layout, position save. No combat, economy, login, multiplayer or advanced auto. Use lightweight placeholders first; prove art pipeline separately before producing many assets. Gate: URL preview (after hosting setup), iPhone/iPad manual testing, movement and collision, reload restores valid position, no serious errors, build/typecheck/tests pass. Do not mark manual tests passed without evidence.

## Phase 01 subdivisions
01A bootstrap and playable test map, keyboard/touch movement, collision, camera. 01B tap pathfinding, zoom, save, responsive polish. 01C one layered sprite experiment and device performance verification. Do not start next subdivision without review.

## Phase 03 — RPG and saves

- 03A approved. Base EXP and levels through Lv.10.
- 03B introduces Beginner attributes STR, AGI, INT, VIT, WIS and LUK. Three points per Base Level gained, free reset and v4 saves. No advancement in this phase.
- 03C introduces Warrior as the first playable advancement at Lv.10, following Beginner Lv.1–9. The [approved class paths](DESIGN.md#combat-and-classes) cover Knight, Warrior, Mage, Priest, Clown, Craftsman, Hunter and Cook, with advanced paths at Lv.50. Pets remain available to every class.

## Phase 04 — Items

04A covers independent drops, timed pickups, a 40-slot inventory, wallet, manual potions and Auto Loot reporting. Equipment effects and further item systems remain outside this phase.

04B adds ten equipment positions, comparison, transactional swaps and equipment stats for the four existing drops. Equipment upgrades, affixes and new content remain outside this phase.

## Phase 07B.4 — Shared character and asset foundation

07B.3 passed owner playtesting. Beginner remains a temporary Lv.1–10 class. The [shared pack and weapon workflow](docs/CHARACTERS.md) targets the eight first jobs and sixteen advanced paths. Review HD fallback, grip alignment, bag parity and sustained Auto Farm on mobile before authorizing further production. Stop at 07B.4.

## Phase 07C.1 — Knight HD vertical slice

Integrated [ART-002 Knight](docs/CHARACTERS.md) as the first HD job after Beginner. Validate grip overlap, walking loops, memory and sustained Auto Farm on physical iPhone and iPad. Stop here for owner review. No additional HD jobs are authorized in this slice.

## Phase 07C.2 — Shared visuals and equipment

Added [ground shadows, HD weapon profiles and development guides](docs/CHARACTERS.md). Active-job texture cleanup handles late loads. Review alignment and sustained Auto Farm memory on physical iPhone and iPad. Two-handed placement still needs compatible artwork for visual acceptance. Stop at 07C.2.

## Phase 07C.3 — Shared combat visual effects

Added [shared combat profiles and reduced quality](docs/CHARACTERS.md#combat-effects) for current and future jobs. Review impact readability, recoil and sustained Auto Farm performance on physical iPhone and iPad. Block and miss feedback await explicit combat outcomes. Stop at 07C.3 for owner review.

## Phase 07C.4 — Warrior HD integration

Integrated [ART-010 Warrior](docs/CHARACTERS.md#warrior-male-lv10--art-010) as the third HD character. Review reflected armor, hand overlap, movement and sustained Auto Farm on physical iPhone and iPad. Stop at 07C.4 for owner review.

## Phase 07C.5 — Mage HD integration

[Mage ART-011](docs/CHARACTERS.md#mage-male-lv10--art-011) is the fourth HD pack. Review staff overlap, mirrored accessories, spell visibility and sustained Auto Farm on iPhone and iPad. Stop at 07C.5 for owner review.

## Phase 07C.6 — Priest HD integration

[Priest ART-012](docs/CHARACTERS.md#priest-male-lv10--art-012) is the fifth HD pack. Review hand changes, wand visibility, healing feedback and sustained Auto Farm on physical iPhone and iPad. Stop at 07C.6 for owner review.

## Phase 07C.7 — Craftsman and Hunter HD

[Craftsman ART-013 and Hunter ART-014](docs/CHARACTERS.md#craftsman-and-hunter-male-lv10--07c7) bring the total to seven HD packs including Beginner. Review hammer overlap, bow draw, mirrored accessories, frame pacing and sustained Auto Farm on physical iPhone and iPad Safari. Stop at 07C.7.

## Phase 07C.8 — Final male first jobs

[Clown, Cook and revised Hunter](docs/CHARACTERS.md#final-male-first-jobs--07c8) complete nine HD registrations. Hunter uses a slingshot, Archer a bow and Gunner a gun. Physical iPhone and iPad review of grips, rear occlusion and sustained Auto Farm remains open. Stop at 07C.8.

## Phase 07D.1 — Pet System Part 1

[Pet foundation](docs/PETS.md) covers eggs, active care, combat EXP, branching growth, Status bonuses, a temporary follower and Auto Feeding. Physical iPhone and iPad Safari review remains pending. Stop at 07D.1.

## Phase 07D.2 — Accessory System Part 1

[Shared Accessory slot and Art Studio specification](docs/ACCESSORIES.md) cover three drops, reusable anchors, temporary motion and visual hiding. Five further designs remain planned only. Physical iOS review is pending. Stop at 07D.2.

## Phase 07D.3 — Mount System Foundation

[Ember Hare and HD handoff](docs/MOUNTS.md) cover collection, ground travel, combat dismounts and optional Auto Farm travel. Temporary standing pose. Physical iOS review pending. Stop at 07D.3.

## Phase 07D.4 — Card & Crafting Review

[Cards and Blacksmith crafting](docs/CARDS_CRAFTING.md) covers existing sockets and one all-career stone recipe with a Craftsman family discount. Physical Safari checks and economy review remain pending. Stop at 07D.4.

## Phase 07E.1 — Shared HD monster rendering

[Monster registry, map lifecycle and ART-019 handoff](docs/MONSTER_ASSETS.md) prepared for 30 non-boss IDs and six regional bosses. Hold artwork integration for actual packages and confirm unmatched IDs before registration. Physical Safari performance review remains pending.

## Phase 07F.1 · Audio foundation

[Original Web Audio voices and regional loops](docs/AUDIO.md) implemented. Physical Safari listening and performance checks remain open. Hold at 07F.1.

## 07F.2 · World preview

[Greenleaf and studio specification](docs/WORLD_ASSETS.md) ready for visual review. Hold all other map conversions until Game Owner approval.

## 07F.3 · World atmosphere

Regional ambient motion implemented on existing maps. Keep the 07F.2 art review open. Physical iPhone and iPad checks pending. Stop at 07F.3.

## ART-021G · Silverhaven HD integration

[Silverhaven HD](docs/WORLD_ASSETS.md#art-021g--silverhaven-hd) is ready for GM review. The four new approaches remain closed pending destination maps and explicit connections. Greenleaf Meadow retains its existing crystal. Verify sustained travel, touch controls, foreground visibility and memory on physical iPad and iPhone Safari. Hold production for owner approval.
