# 07D.1 · Pet System Part 1

Open **กระเป๋า → สัตว์เลี้ยง**. Every character gets two Mist eggs on first use, including characters from earlier saves. Hatching selects the new companion. Tap another companion to switch or ถอด to travel alone. The two eggs are the complete supply for this demonstration.

## Care and growth

An active companion earns 5 EXP per monster killed by the player, including AUTO and kills at the owner's level cap. Each level costs 20 × current pet level through level 20. Only the current companion loses one fullness point every 30 simulated seconds. At 10% or less, its bonus pauses. Feeding above 10% restores the bonus. No pet can die. Offline time and time spent unequipped cost nothing.

Each meal consumes one unlocked bag material and adds one growth point up to 100. Slime Jelly, Rabbit Horn and Wolf Fang restore 25 fullness, or 40 for a favorite. A full pet refuses food. The ♥ marks the favorite. The material count excludes locked and stored stacks.

| Form | Requirements | Favorite | Flat bonus |
| --- | --- | --- | --- |
| ตูมหมอก | Hatch a Mist egg | Slime Jelly | DEF +1 |
| ยอดหมอก | Lv.2, growth 1, 2 Slime Jelly | Rabbit Horn | DEF +2 |
| หมอกอรุณ | From ยอดหมอก at Lv.4, growth 3, 3 Rabbit Horn | Rabbit Horn | DEF +2 and ATK +2 |
| หมอกจันทร์ | From ยอดหมอก at Lv.4, growth 3, 3 Wolf Fang | Wolf Fang | DEF +2 and MATK +2 |

Confirm a branch after checking the preview. Each pet keeps its name, ID, level, EXP, growth and fullness. The final branch is permanent.

Auto Feeding starts disabled. During Auto Farm it checks the selected material at or below the configured fullness threshold (default 30%). It preserves the specified unlocked reserve (default 2). It retries at most once per second while low and never substitutes another material. The report counts successful feeds and totals by item. Manual feeding is independent of this reserve.

## Implementation and checks

- Tune species, paths and progression in `src/simulation/pets.ts`. Egg IDs are unique within the character save. The species key defines stage, rarity and available transitions. Keep existing keys stable when adding forms.
- The optional version 1 pet record sits inside v7 alongside inventory in the same IndexedDB write. Missing legacy records initialize on session creation. A restored pet takes precedence over a duplicate egg. Feeding and evolution use Inventory.turnIn after validating requirements. The usual local storage limitations apply if IndexedDB is unavailable.
- Session supplies one flat bonus before passives. Equipment and attribute previews use the same calculation. Only player kills in combat trigger EXP. Auto Farm reports remain session-local.
- Original temporary graphics drawn in PetView.ts reuse the shared ground shadow. One noninteractive Phaser graphic follows the owner, snaps after warps and hides during defeat. No new HD assets or external media.
- Run `node --test tests/pets.test.mjs`. On iPhone and iPad Safari, verify touch scrolling and number entry, hunger recovery, both branches, portal and defeat recovery, reload and long Auto Farm sessions. Check frame pacing, memory, heat and companion readability over HD equipment.
