# Phase 02B · Manual skills and combos

The approved v0.0.4 rollback is `df213a22504bac3728138995b47b391df4a6df0b`. Beginner can try all three level 1 skills in Greenleaf Meadow. Skills do not grant progression or change class. The Beginner attacks use physical, single-target melee damage.

## Controls and balance

Select a monster, then press one of the three buttons to the left of **โจมตี** or use keys **1**, **2** and **3**. A blue outline indicates a pending command. The yellow outline recommends a follow-up. Cooldowns display seconds rounded up to a tenth. The Thai hint explains rejected inputs. Each skill also works independently.

| Key | ID | Skill | ATK | SP | Cooldown | Windup to impact | Recovery | Slime hit / critical |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | quick_slash | ฟันฉับไว · Quick Slash | 120% | 5 | 2 s | 120 ms | 180 ms | 34 / 51 |
| 2 | cross_blade | ดาบกากบาท · Cross Blade | 180% | 8 | 4 s | 180 ms | 220 ms | 51 / 77 |
| 3 | rising_strike | ดาบทะยาน · Rising Strike | 250% | 12 | 6 s | 220 ms | 350 ms | 71 / 107 |

## Execution contract

- Commands enter `src/simulation/combat.ts`. Request validation checks the active encounter, life, target, hostility, action, skill ID, SP and cooldown. The existing boolean command API exposes the latest structured rejection code through `fight.rejection`.
- The walker approaches along its existing collision-safe route. The stop point leaves a small margin for wandering. The attack uses the same 36 world pixel reach and unobstructed segment as a normal strike. At windup the engine faces the enemy, spends SP once and starts exactly one cooldown. A canceled approach is free. Interrupting a windup keeps the cost and cooldown.
- The existing 60 Hz simulation resolves on the first tick at or after impact. It rechecks the same living hostile, range, and line of sight. A miss spends the committed cost. Recovery prevents overlapping attacks even when the player moves after impact. Visuals cannot cause damage.
- A normal swing already in flight resolves before a queued skill. One pending skill may wait up to 400 ms for the swing or recovery to finish. Additional buffered requests are rejected. It is validated again before execution. An accepted approach can take longer than the buffer. A previous normal attack intent resumes after recovery on the same valid target only.
- Joystick input, keyboard movement, ground orders, cancel, retargeting, map departure, interruption and death clear pending actions. Tap another enemy to select it manually. No action chooses the next monster.
- Damage is `max(1, round(ATK × multiplier × 100 / (100 + DEF) × critical))`. Each player impact independently rolls the derived critical chance (5% at LUK 1) for 1.5× damage. A basic hit uses multiplier 1. Monsters do not roll. Tests inject a random source. Both blue slashes of Cross Blade share a single damage event.

## Combo rules

A successful opener starts a chain on that monster instance. The recommended skill must **begin windup** within three seconds of the previous impact. Reaching the deadline while still approaching or buffered is too late. Starting at the deadline reserves the continuation until impact, even if it lands later. Normal attacks neither advance nor extend a chain. Combo stages have no damage bonus.

An expired window, incompatible execution, target change, death, interruption, missed continuation or zone change ends the chain. A lethal finisher records stage three before target cleanup. Enemies that respawn have new IDs. For a reliable three-stage demonstration use a Horn Rabbit without basic attacks in between. A slime can die before the third stage if the first two hits are both critical.

## Session lifetime

A shared `Session` owns the player, combat clock, recovery lock and cooldowns. HP, SP, normal attack readiness and skill deadlines survive ordinary travel. This supersedes 02A's per-visit player reset. Each meadow visit still creates its own monsters and action state. SP starts at the derived maximum. Regeneration is 1 per second for five seconds after a hostile action or damage, then 3 per second. Both rates use the WIS multiplier. Time in town also counts. The HUD displays whole available points. Defeat starts a fresh full-health, full-SP session in Silverhaven.

Hidden pages do not advance the clock. The first resumed frame is discarded. Loading overlays suspend simulation. Version 7 saves retain committed attributes, progression, class and skill ranks. Reloading the page begins a new combat session. This prototype has no permanent economy or server authority.

## Extending and testing

- `skills.ts` contains schema version 1, localized content, asset keys, timing in seconds and data validation. Class and gear requirements, skill prerequisites, passive and magical outcomes, projectiles, summons, effects and area targets are reserved types. Unsupported definitions are rejected at runtime. Extend the handlers and tests before enabling them.
- Add a validated physical profile with a unique ID and matching icon, stroke and effect. Assign a chain ID, contiguous stage numbers from 1 and per-stage windows. `combo.ts` derives the order and length. Changing a class loadout does not require a combat switch by class.
- `skillHud.ts` owns the original SVG icons, localized feedback and keyboard bindings. `pose.ts` animates the existing hand and blade sockets. `effects.ts` generates three small original transparent textures once and reuses four effect sprites. No external art or runtime dependency was added.
- Run `npm run typecheck`, `npm test` and `npm run build`. Check the chain at 80%, 100% and 200% zoom, with and without normal attacks. Repeat after a portal trip, interruption and defeat. Confirm the next button, timer, SP, displayed critical damage and final combo text on actual iPhone and iPad Safari.

## Release checks

All 71 Node tests, strict type checking and the Vite build passed. The minified JavaScript is 343.94 KB gzipped compared with 338.75 KB in Phase 02A. The existing Vite chunk warning remains. The project has no lint script.

Chromium and WebKit completed the chain using emulated touch at 844 × 390. An early WebKit run timed out waiting for stage two. Two later runs reached completion, including the release build. The final WebKit check found no overlap among the controls, location and resource panels at 568 × 320, 667 × 375, 844 × 390, 1024 × 768 and 1366 × 1024. A Chromium keyboard test used Rising Strike and immediately traveled to Silverhaven and back. The return HUD showed 92 SP and 1.5 seconds remaining. A focus interruption canceled a subsequent approach. These checks used headless Linux browsers. Physical Safari frame pacing, thermal behavior and touch comfort require owner verification.

A release smoke trace exposed a possible initial 3.1 s reading from floating-point rounding. The display now uses the same tenth-second rounding for cooldowns and the combo clock. Two early production smoke attempts timed out on the first strike. A trace completed all three stages. The movement allowance now includes the start tick and rounds windup to a full simulation tick, while impact still checks the 36 pixel range. A separate simulation run with critical hits disabled completed 120 of 120 chains with varying slime wander start times. Unrelated obstacles, a late input or an enemy out of reach can still interrupt a chain.

## First jobs

Confirm one permanent choice at the Silverhaven Job Hall at Base Lv.10. The first active starts at rank 1 for free. Active skills unlock at Job levels 1, 3 and 5 in order, each requiring the preceding skill at rank 1. Passives unlock at 2 and 4. Job EXP, point costs, combat locks and resets follow the Warrior rules below.

| Job | Weapon and reach (px) | Active skills in hotbar order | Passive gains per rank |
| --- | --- | --- | --- |
| Knight | Sword 40 | Shield Bash, Iron Wall, Royal Sweep | HP 4%, DEF 6% |
| Warrior | Sword 36 | Quick Slash, Cross Blade, Rising Strike | ATK 3%, ASPD 2% |
| Mage | Staff 156 | Ember, Frost Burst, Meteor | MATK 4%, SP 5% |
| Priest | Wand 128 | Smite, Mend, Halo | MATK 3%, SP regen 6% |
| Clown | Knives or cards 120 | Trick Shot, Encore, Fan Throw | ASPD 3%, HP 3% |
| Craftsman | Hammer 38 | Hammer Drop, Forge Heat, Quake | ATK 4%, DEF 5% |
| Hunter | Slingshot 180 | Aimed Shot, Volley, Pierce | ATK 3%, ASPD 3% |
| Cook | Pan 36 | Pan Slap, Hot Soup, Flambe | HP 4%, ATK 3% |

Hunter's Aimed Shot, Volley and Pierce use physical pellets with the slingshot. First-job skill access still works unarmed. Archer requires a bow for its advanced attacks and Gunner requires a gun. Manual and AUTO commands use the same equipment checks and combat deadlines. See [weapon compatibility](COMBAT.md#equipment).

A compatible sword stays equipped. Otherwise advancement equips a starter and moves displaced gear to the bag or recovery queue. Clown starts with knives and gets cards in the bag or queue. Staff, wand and cards use MATK for basic and skill damage. Other weapons use ATK. Both use the current monster DEF. Class requirements apply when equipping gear. Skills remain available when unarmed. Projectiles use placeholder impact effects.

AUTO → ทักษะ offers a class preset that replaces skill order, rules and strategy while keeping named profiles, supplies, loot and travel settings. Reapply it after learning new skills. Warrior and Beginner retain optional combo priority. Other presets favor healing or buffs, then area hits against two or more eligible enemies within 72 px of the target, then single attacks. Priest heals at 70% HP, Cook at 60%. The low HP stop takes precedence. Custom rules can use either player-centered or target-centered counts.

## Warrior

The Silverhaven trainer accepts Beginners at Base Lv.10. Confirming permanently replaces the three temporary attacks with the Warrior tree. Changing jobs preserves current resources and status allocation. Both swords are optional. Equipping a sword is not required for advancement or skill use.

Job levels 1–10 are independent of capped Base EXP. Confirmed player kills give 15 Job EXP for slimes, 25 for rabbits and 45 for wolves. Costs are 60, 80, 100, 130, 160, 200, 240, 280 and 320. The report credits only accepted Job EXP, including the last partial award. Each Job level gained adds one point. Every paid rank costs one point, up to rank 5.

| Skill | Job Lv. | Prerequisite | Effect |
| --- | --- | --- | --- |
| Quick Slash | 1 | Free rank 1 | 120% ATK, then +15 percentage points per rank |
| Sword Mastery | 2 | — | +3% physical ATK per rank |
| Cross Blade | 3 | Quick Slash 1 | 180% ATK, then +20 percentage points per rank |
| Battle Focus | 4 | — | +2% ASPD per rank |
| Rising Strike | 5 | Cross Blade 1 | 250% ATK, then +25 percentage points per rank |

Apply and reset use the status combat lock. Confirming a free reset restores Quick Slash 1 and all earned points. Locked attacks leave the AUTO list. Re-enable learned attacks in settings. Saves store total Job EXP and validated ranks, deriving level and remaining points on load. Legacy Novice saves retain Beginner access and existing character IDs.

## Phase 06G · Advanced jobs

At Base Lv.50, visit Silverhaven Job Hall, choose one of your two paths and confirm. Your first Job EXP, ranks, passives and unspent points stay on that tree. Future Job EXP goes to the advanced tree starting at Lv.1, capped at 50. Each level gained grants one point. Free reset affects only the advanced tree. With five ranks per starter skill and one free rank, 25 points remain unused at cap after mastering the starter tree.

Use the class button above the combat bar to swap between skill sets. Keys 1–3 follow the visible bar. AUTO can include either set. Reapply the class preset after training to prioritize learned advanced skills. Weapon checks also apply to AUTO. Level gates remain 1/3/5 for attacks and support, 2/4 for passives. Each active requires its predecessor at rank 1, except that both Assassin specializations branch from Shadow Edge.

| First job | Advanced roles and weapons |
| --- | --- |
| Knight | Defender guards and heals. Renegade sweeps groups and boosts damage. Both use swords. |
| Warrior | Swordmaster chains three sword strikes. Berserker powers up a heavy sword sweep. |
| Mage | Fire Wizard specializes in staff burst damage. Ice Wizard trades burst for range and guard. |
| Priest | Apostle combines healing and guard. Templar scales with VIT for close-range area attacks. Both use wands. |
| Clown | Assassin throws knives at 145 px or uses paired daggers at 36 px. Gambler holds a dagger and deals magical card damage at 165 px. |
| Craftsman | Artisan guards and strikes one foe. Demolitionist uses two hammer blasts against groups. |
| Hunter | Archer favors long-range bow volleys. Gunner trades reach for single-target musket damage. |
| Cook | Chef heals and boosts damage. Food Fighter spins into groups and recovers HP. Both use pans. |

Compatible equipment stays equipped. Displaced weapons and spare Assassin daggers enter inventory or wait in recovery if full. Assassin's Knife Rain requires throwing knives and Twin Fang requires dual daggers. Gambler's three-card chain is optional, with a three-second window after each hit. The GM build allows path selection in town at Base 50 and edits only the active Job tier. All coefficients, thresholds and timings remain provisional.

## Mage presentation · 07C.5

Ember, Frost Burst and Meteor retain their existing magical projectile definitions, resource costs, targets and deadlines. The shared cast profile uses a fraction of the time to impact for preparation and flight. Frost Burst emits a contact effect at each confirmed victim. Only simulation events generate damage labels and critical overlays. The visual bolt cannot select victims, trigger damage or extend recovery.

The v1 skill validator rejects explicit element values. All three spells therefore use the neutral magic palette. The renderer reads optional element tags for color when available and never assigns an element from a skill name, inherited blade effect or class. No elemental multipliers were added.

## Priest presentation · 07C.6

Priest uses the shared four-pose cast clock for wand attacks, Smite, Mend and Halo in manual play and Auto Farm. White and gold indicate the visual profile only. Smite targets one enemy. Halo launches at the primary and displays a burst for each confirmed hit within the existing area attack. The projectile cannot select victims or apply damage.

Mend targets the caster. Its preparation follows the wand and has no projectile. A confirmed HP result draws the green ring and rising lights at the recipient and shows the actual HP delta in green, including +0 at full HP. Neither a canceled cast nor a damage event triggers healing. Priest has no active Guard or Power skill. The existing support events still select a shield or gold ring and text on the recipient. Passive Faith and Meditation do not emit activation events. Future caster packs can reuse these profiles without adding a new combat path.
