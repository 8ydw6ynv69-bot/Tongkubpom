# Phase 02A · v0.0.4

Development branch `phase-02a`. Approved v0.0.3 rollback `1923796d5e4f4eea5316866bd9b1d34f082002d1` matched origin/main and the live HTML, JS, CSS, icon and character atlas before work. Each entry records a tested implementation commit. The following log commit preserves its exact SHA on the branch. Resume from the latest entry with its log and run npm test and npm run typecheck.

## 1 · Combat actors and balance data

Verified checkpoint d21eb68e6ab63731969e412cc3751f01a0e31c60. Strict type check and all 29 tests passed. Added player and three monster profiles, shared directions and physical damage.

- Remaining work includes map transitions, spawning, AI, attacks, recovery, feedback, integration and deployment.
- Known issues and limits — No playable combat yet.

## 2 · Greenleaf Meadow and two-way travel

Verified checkpoint d8b85ced62d54d4ce2b0c29b7a51380e8a604616. Strict type check and 31 tests passed. Chromium touch emulation entered the meadow, reloaded there and returned to town. Adjusted the portal anchor and trail after visual review.

- Remaining work includes spawning, AI, attacks, recovery, feedback, integration and deployment.
- Known issues and limits — Original placeholder terrain. No monsters rendered yet.

## 3 · Spawn zones and monster navigation

Verified checkpoint 8f181a8f9e2f89053d7d86edfa59d82ac3f5a57d. 33 tests and type check passed. Spawn tests also passed after adding blocked respawn retries. Six zones supply five slimes, four rabbits and four wolves with a shared planner and 200 ms decisions.

- Remaining work includes combat commands, attack impacts, death, HUD, integration and release.
- Known issues and limits — Simulation only. Retaliation needs hit events in the combat checkpoint.

## 4 · Target commands and fixed-step attack scheduling

Verified checkpoint b809ff1ab557f0c63248daf39a4dddbed0d9b59c. 36 tests and type check passed. Identical swing and impact times at 10, 30, 60 and 120 FPS. Manual and ground commands cancel without resetting cooldowns.

- Remaining work includes damage resolution, respawn, feedback, integration and deployment.
- Known issues and limits — Impact events have no health effects until checkpoint 5.

## 5 · Impact damage, retaliation and defeat

Verified checkpoint 743f5065654a33a68be6e9964ef732485f92ee88. 39 tests passed including one damage application per impact, missed hits, defeat, cooldowns, retaliation, respawn timing and target clearing.

- Remaining work includes rendering, HUD, travel after defeat, end-to-end regression and release.
- Known issues and limits — Player death currently stops the simulation. Scene integration follows.

## 6 · Playable combat HUD and visual feedback

Verified checkpoint 276f8e3f4debabe8cdb4d170c6471decb54c1758. Strict type check, 39 tests and Vite build passed. Chromium at 844 × 390 verified portal entry, manual selection, attack, first hit for 29 damage, defeat and respawn. Added Thai HUD, original temporary art, blade motion, health bars and pooled impact text.

- Remaining work includes browser regression on both engines, tuning, documentation, release verification and deployment.
- Known issues and limits — Headless testing only. Owner device checks pending. Existing Vite chunk warning.

## 7 · Verify v0.0.4 combat integration and recovery

Verified checkpoint df3d114c3b82e60922aa61192663baecf58e7221. Strict type check, 45 tests and Vite build passed. Chromium and WebKit completed selection, interruption, kill, wolf damage, defeat, return and re-entry. Verified saved map restoration and old movement controls. Held input now resets across portals.

- Remaining work includes production deployment and live HTTP verification, then Game Owner device review.
- Known issues and limits — WebKit timed out at startup once and passed on rerun. Low headless WebKit FPS and occasional actor overlap warrant device checks. No lint script. Existing Vite bundle warning.

## 8 · Production deployment

Verified release checkpoint df213a22504bac3728138995b47b391df4a6df0b is on main. Its tree matches the tested branch checkpoint d01ae11b4635f6df902179a17907927b2d05784e. All 45 tests passed again after merging. [Vercel deployment](https://vercel.com/for-fun-e23c/project-fantasy-camp/DpT9VT6ps2q3hTmqp2LTUBUAUFaY) succeeded for [production](https://project-fantasy-camp.vercel.app/). The root, CSS, JS, icon and character PNG returned HTTP 200 and matched the build byte for byte. Chromium loaded production files fetched via HTTPS with curl, entered the meadow and defeated a slime. The smoke script was corrected to wait for the visible health bar rather than the zero-height outer section.

- Remaining work includes Game Owner review on iPhone and iPad. Stop at Phase 02A.
- Known limits include prototype art, overlapping monsters, no physical device measurements and the headless WebKit slowdown. The supplied brief stopped after the section 13 damage formula. Reconcile any additional requirements with the owner.
- This final log entry lives on the development branch so the production SHA remains the exact verified release.

# Phase 02B · v0.0.5

Branch `phase-02b`. Approved rollback `df213a22504bac3728138995b47b391df4a6df0b` matched main and production HTML, JavaScript, CSS, icon and atlas before work. Phase 02A physical tests were approved by the owner. The prior release entry above was carried from the Phase 02A development log.

## Architecture decision before implementation

The 02A per-visit player reset conflicts with the specified 02B portal rules. Move the player, simulation clock and cooldowns into a session shared by the two areas. Keep monsters, pending actions, combos, presentation and listeners scoped to their existing scene or encounter lifetime. Defeat restores both resources. Retain the existing position and zoom save format. Skills remain temporary and available to the prototype without class progression.

## 1 · Skill schema and shared commands

Verified checkpoint 5da4aeb0c98e5c41ad31f96c61bcb87398bfbf7e. Validated active melee definitions and structured command rejections. All 47 tests passed.

- Remaining work includes execution, three skills, combos, HUD, animation, regression and release.
- Known issues and limits — No skills registered yet. Supplied brief ends during section 15.

## 2 · Session resources, skill timing and critical hits

Verified checkpoint 2a1b15ce382b9f5a0335a004247af9295c5043ee. Strict type checking and 51 tests passed. Added cost at windup, a 400 ms single buffer, timed impacts, recovery, independent cooldowns, injected critical rolls and shared player state across portals.

- Remaining work includes skill profiles, combo state, HUD, effects, regression and deployment.
- Known issues and limits — Execution tested with a fixture. UI feedback follows later.

## 3 · Three Novice melee skills

Verified checkpoint e8e209fc0e51a89d9f194b84b7d06ad10660db1a. Registered Quick Slash, Cross Blade and Rising Strike at 36 world pixels. Ten skill tests passed, including exact normal and critical amounts and one damage event per skill.

- Remaining work includes combo timing, HUD, effects, regression and deployment.
- Known issues and limits — Core skills are ready for UI binding.

## 4 · Same-target impact chains and reserved continuations

Verified checkpoint 5647a4c2a6d555ee7160e612e0ee5d191c949468. All 60 tests passed. On-deadline casts, late starts, incompatible skills, interruption and lethal finishers verified. Normal swings never advance the combo.

- Remaining work includes mobile controls, feedback, animation, performance and release.
- Known issues and limits — No combo bonus damage. HUD follows.

## 5 · Mobile skill bar, cooldown feedback and input

Verified checkpoint f4bd1198f526cf4f1e916d53b291b8c7ee23c7a8. Sixteen skill tests passed. The browser touch run completed three hits and showed cooldowns, SP, target and combo feedback. The approach now leaves a small margin for moving targets. Actual impact reach stays at 36 pixels.

- Remaining work includes sword animation, effects, mobile regression, performance and deployment.
- Known issues and limits — Only Chromium has exercised the new HUD so far. The source brief cuts off in section 15.

## 6 · Directional sword motion and pooled impact effects

Verified checkpoint d4ca0136a4f916e519dce4e8841f0a99a76e2a71. Strict type check, build and all 62 tests passed. Each stroke preserves right-hand attachment in eight directions. Chromium touch play verified Cross Blade dealt 51 in one event, and a lethal 71 displayed 3 HIT COMBO.

- Remaining work includes final WebKit and viewport regression, release documentation and deployment.
- Known issues and limits — Stylized procedural animations. No physical device results yet.

## 7 · Release candidate v0.0.5 and mobile regression

Verified checkpoint 609617f0585c86caf426d7cfcf89f6bf8fa5d8cd. All 69 tests, TypeScript and Vite production build passed. Both browser engines completed the chain. WebKit viewport checks passed at five landscape sizes. Chromium verified skill input, SP and cooldowns across portals and interruption. Documented controls and versioned the release.

- Remaining work includes deployment and live verification, then owner review.
- Known issues and limits — No lint script. Existing Vite chunk warning. First WebKit combo attempt timed out, two reruns passed. Physical Safari remains untested for this phase.

## 7.1 · Correct timer rounding and movement allowance at impact

Verified checkpoint 9455f77ea92dfae06be30c60884f71170474204c. The first production smoke run exposed a transient timer display issue. Two attempts timed out, traced runs succeeded. On the revised build 71 tests, strict type checking, Vite build, three consecutive Chromium touch combos and 120 simulation chains passed.

- Remaining work includes verification of the corrected production bundle and owner review.
- Known issues and limits — A target outside the true reach at impact can still dodge a strike. No device tests.

## 8 · Verified v0.0.5 production deployment

Release checkpoint 7c7064e6c954eace46ae86d784a7592b8661a88b matches GitHub main and the tested development tree. All 71 tests passed again on main. [Vercel deployment](https://vercel.com/for-fun-e23c/project-fantasy-camp/B8RSe9C23Gmc8PHRRCMreRJ77DBs) succeeded. The [production root](https://project-fantasy-camp.vercel.app/), bundle, stylesheet, icon and atlas returned 200 and matched the build byte for byte. Headless Chromium loaded production files over verified HTTPS through curl. Touch input completed all three stages, the timer read 3.0 seconds after each of the first two impacts, and the last hit cleared the target.

- Remaining work includes owner review and physical Safari checks. Stop at Phase 02B.
- Known limits include prototype animations and session-only resources. The uploaded brief ended mid-list in section 15. No further criteria were available to verify.
- The final deployment log is on phase-02b. The production SHA remains the verified release. Roll back to df213a22504bac3728138995b47b391df4a6df0b for approved v0.0.4.

# Phase 02C · v0.0.6

Approved rollback 7c7064e6c954eace46ae86d784a7592b8661a88b matched origin/main and the live bundle. Owner approved Phase 02B.

A · Added bounded targeting, timed exclusions, return, manual takeover and lifecycle stops through existing commands. Four focused tests passed.

B · Smart skill selection reuses cast validation. Thai controls, v2 preferences and session reports added. Seven focused tests passed with deterministic monster positions.

C · v0.0.6 release candidate. All 81 tests passed including ten auto combat tests. Strict typecheck and production build passed with the Vite chunk size warning. No lint script is configured. Chromium touch emulation at 844×390 and 1024×768 covered smart casting, positive kill count, keyboard and joystick takeover, saved mode and disabled state on reload. The browser check waits for tap handling and accepts any positive count because kills vary. Physical iPhone and iPad checks remain with the owner. Deployment verification follows merge. Stop here for approval.

# Phase 03A · v0.0.7

Owner approved Phase 02C. Rollback 648d0d85f6d7c2a5811d8fb2449cfddad45ae703 matched origin/main.

A · Four focused tests passed for level thresholds, overflow, cap, modifiers, attribution and shared manual/auto rewards. Only the lethal hit credits a monster life.

B · v0.0.7 HUD, auto report and v3 persistence integrated. All 89 tests passed including eight progression tests. Strict type checking and production build passed with the existing Vite chunk warning. No lint script configured. Chromium touch emulation at 844×390 and 1024×768 verified legacy save migration, 25 EXP after a kill and reload, level-up feedback, a five-point final credit, farm report and MAX LEVEL after reload. Physical device approval pending.

# Phase 03B · v0.0.8

Owner approved Phase 03A. Rollback 493828114ee5f133b47ac3074be0ae17e307e19d matched origin/main.

A · Derived stats, level-based budgets, validation, resource clamping, combat lock and shared manual/auto combat integration. All 52 focused status, skills, combat and auto tests passed.

B · v0.0.8 mobile preview, apply, cancel, confirmed reset, v4 saves and revised class roadmap integrated. All 97 regression tests, strict typecheck and production build passed. No lint script configured. Vite retains its large chunk warning. Chromium touch emulation at 844×390 and 1024×768 covered v3 migration, preview/cancel, resource preservation, reload, AUTO lock and confirmed reset. Adjusted the short landscape layout, rebuilt and verified LUK and footer access. Physical iPhone/iPad approval pending. No advancement implemented.

# Phase 03C · v0.0.9

Owner approved Phase 03B. Rollback c47608b3792b3654bac9ea4dafedc92dc7b84103 matched origin/main.

A · Added class registry, confirmed Warrior transition, independent Job rewards on the existing kill path, validated ranks, passives and shared skill gating. All 56 focused tests passed.

B · v0.0.9 Job Hall, mobile tree, v5 migration, auto skill filtering and Job farm report integrated. All 105 tests passed including eight new Job tests. Strict type checking and production build passed with the existing Vite chunk warning. No lint script configured. Chromium touch emulation at 844×390 and 1024×768 verified low-level rejection, Warrior confirmation, reload, locked skills, skill purchases, AUTO lock, 15 Job EXP at Base cap and confirmed reset. Physical iPhone and iPad checks pending. Sword is future metadata only.

# Phase 04A · v0.0.10

Owner approved Phase 03C. Rollback 59041195e7c2d8afc61a849bd6809dacb1695104 matched origin/main.

A · Independent drop tables, confirmed-kill hook, transient ground piles, manual approach and collection, wallet, stacks and equipment instances. All 33 focused tests passed, including capped kills and repeated partial pickups.

B · v0.0.10 inventory HUD, potions, v6 atomic character snapshots, optional Auto Loot and farm receipts. All 117 tests passed including 12 new loot tests. Strict typecheck and production build passed with the existing Vite chunk warning. No lint script configured. Chromium touch emulation at 844×390 and 1024×768 checked manual collection, wallet reload, a seeded potion inventory, sorting, filtering, locking and Auto Loot reports. After a wandering slime moved beyond a fixed test tap, the final check tapped the displayed chest and passed. Physical iPhone/iPad checks pending.

# Phase 04B · v0.0.11

Owner approved Phase 04A. Rollback bcfbeb5f0910a293790cfb8954398d334f8f532a matched origin/main.

A · Added ten positions, four item profiles, requirements, transactional swaps, ring identity checks and derived bonuses before passives. All 44 focused equipment, loot, status, job and auto tests passed.

B · v0.0.11 comparison, ten-slot mobile preview, existing layered visuals and v7 save recovery integrated. All 126 tests passed including nine new equipment tests. Strict type checking and production build passed with the existing Vite chunk warning. No lint script configured. Chromium touch emulation at 844×390 and 1024×768 checked level rejection, a locked sword swap, both rings, armor HP, reload, removal and AUTO lock. Default outfit remains cosmetic. Sword and coat reuse scaled atlas layers. Physical iPhone and iPad checks pending.

# Phase 04B.1 · GM testing tools

Owner approved Phase 04B. Rollback f8b8624853027684618bfa06245b4ac6199f6e25 matched origin/main.

A · Explicit build gate and separate test database, validated progression edits, equipment grants, bounded meadow spawns and switchable damage protection. All 25 focused GM, equipment and combat tests passed. Strict type check passed.

B · Mobile test panel, committed reloads for validated edits, travel, refill, spawn rendering and confirmed clear/reset. All 132 tests passed including six GM tests. Strict type check and normal and GM builds passed with the existing chunk warning. No lint script configured. Normal assets exclude the GM panel and database name. Chromium touch emulation at 844×390 and 1024×768 checked grants, level changes, teleport, spawn, fill, clear and reset. A seeded normal save survived switching both builds on the same origin. Physical device checks pending.

# Phase 04C.1 · Item rarity

Rollback fdf0d227f1ab81f9af2f2a6d9a842e9409d42f8a matched origin/main. A · Weighted equipment generation, retained pile tiers, Rare+ receipts and backward-compatible v7 slot validation. All 24 focused tests and strict type checking passed.

B · Colored ground labels, inventory and equipped details, GM Random or fixed tier selector. All 135 tests, strict type check and production and protected preview builds passed with existing chunk warning. No lint script. Chromium touch emulation at 844×390 confirmed a GM Divine Silver Ring retained its tier and LUK +2 after reload. Normal assets exclude GM controls and test database. Physical testing pending.

# Phase 04C.2 · Random options

Rollback 4cf72fe2c2d73ba9aade65af418f21a9859596cf matched origin/main and passed 135 baseline tests.

A · 0f6905de846fcf2dafa92cfa35b7fb7d9bfa0f5b added slot pools, per-instance generation, v7 validation and centralized stats. Strict type checking and 34 focused tests passed. Legacy gear remains unchanged.

B · Inventory, worn details and replacement comparisons show options. All 139 tests, strict type check and both builds passed with the existing chunk size warning. No lint script. Production assets exclude GM controls and the test database name. Chromium touch emulation at 844×390 and 1024×768 verified protected-build Divine ring grants, six options, comparison and equipped reload. Physical device checks pending. Stopped before 04D.1.

# Phase 04D.1 · Refinement

Rollback 9660b41e30412f19fca0b43d2c562bc09d6dee67 matched origin/main and passed 139 baseline tests.

A · a2bd881988a276eaa3a5d2c190acc4577dc40159 added validated v7 refinement, atomic payment, injectable rolls and base-only ATK/DEF scaling. Existing gear defaults to +0. Independent Refinement Stone chances in the drop tables start at 3% slime, 5% rabbit and 8% wolf.

B · Tap Blacksmith below Job Hall to refine bagged or worn swords and armor. Locked gear retains its lock. Locked stones are excluded. GM grants support +0 through +15. All 144 tests, strict type checking and production and protected preview builds passed with the existing chunk size warning. No lint script. Production assets exclude GM controls and test database. Chromium touch emulation at 844×390 and 1024×768 verified GM grants, a Divine Wooden Sword +2 → +3, payment, options and reload.

Pending physical iPhone and iPad Safari playtests · Check touch targets and safe areas, collect stones manually and with Auto Loot, refine worn gear, verify both failure outcomes and reload after backgrounding. Stop before 04D.2.

# Phase 04D.2 · Protection & Pity

Rollback 31a443f11576e67b14418c013a57793ea555bcab matched origin/main and passed 144 baseline tests.

A · Registered Protection Scrolls and atomic payment. Missing or invalid pity loads as zero in v7. Eight refinement tests passed.

B · Checkpoint A 1c3086d. Blacksmith displays base, pity and final chance. Protection resets after each attempt or selection change. All 147 tests, strict type checking and both builds passed with the existing chunk size warning. No lint script. Production JS excludes GM controls and database name. Chromium touch component checks at 844×390 and 1024×768 verified a two-scroll GM grant, protected failure, one scroll spent, toggle reset and 50% → 52% preview.

Pending physical iPhone and iPad Safari playtests · Check landscape safe areas and touch, protected success and failure, unprotected downgrade, worn and bagged item pity after backgrounding and reload. Stop before 04E.1.

# Phase 04E.1 · NPC Shop

Rollback cd911638b41945125fbd8d650c9bb21039273a52 matched origin/main and passed 147 baseline tests.

A · Checkpoint 68a65c8. Four shop tests passed. Inventory validates whole orders and credits only owned, unlocked bag items. Shop data sets stack resale, gear bases, rarity multipliers and 25 Gold per refinement level.

B · Tap Shop southeast of the fountain. HP and SP potions cost 50 and 80 Gold, Refinement Stones 300 and Protection Scrolls 5000. All 151 tests, strict type checking and production and GM builds passed with the existing chunk size warning. No lint script. Production JS excludes the GM database name and God Mode marker. Chromium touch emulation at 844×390 and 1024×768 verified purchases, rare sale cancellation and confirmation, partial stack sale and IndexedDB reload.

Pending physical iPhone and iPad Safari playtests · Check landscape safe areas, numeric keyboard and item selection, full bag and low funds feedback, locked and worn exclusions, refined sale confirmation and background/reload after trades. Stop before 04E.2.

# Phase 04E.2 · Warehouse

Rollback c4157f619c07caf641e260a5cf393ac87522fbfb matched origin/main and passed 151 baseline tests.

A · Checkpoint 99adfc1. Four warehouse tests passed. Optional v7 warehouse slots share gear identity validation with bag, worn and recovery items. Transfers stage both containers, merge matching locks and reject partial fits.

B · Tap Warehouse east of the fountain. The dialog waits for one character transaction before publishing the move. All 155 tests, strict type checking and production and GM builds passed with the existing chunk size warning. No lint script. Production JS excludes the GM database name and God Mode marker. Chromium touch checks at 844×390 and 1024×768 verified partial locked stack transfers, aborted writes and IndexedDB reload.

Pending physical iPhone and iPad Safari playtests · Verify landscape safe areas, touch selection and numeric keyboard, full containers, worn exclusion, locked gear rolls, refinement and pity after backgrounding and reload. Stop before 04F.1.

# Phase 04F.1 · Equipment grades

Rollback 62c7fce24960c2aad34f56c13b74a2752a0701ec matched origin/main and passed 155 baseline tests.

A · Checkpoint 4b27e81. Six grade and warehouse tests passed. Optional v7 grade defaults to Normal across all gear containers. Grade and refinement percentages add before affixes.

B · Item details and GM grants support Normal/G/DG/XG. All 157 tests, strict type checking and production and GM builds passed with the existing chunk size warning. No lint script. Production JS excludes the GM database and God Mode markers. Chromium touch emulation at 844×390 and 1024×768 verified a Rare XG Iron Sword +5 grant, reload and 22.95 base ATK.

Pending physical iPhone and iPad Safari playtests · Check landscape grade selection and label fit, worn comparisons, blacksmith previews and locked warehouse round trips with affixes and pity after backgrounding and reload. Stop at 04F.1.

# Phase 04F.3A · Cards and sockets

Rollback bd0190f9a8af3ff2d8990ffcf46576c581c1f621 matched origin/main and passed 157 baseline tests.

A · Checkpoint f4489c7. Three card tests passed. Optional v7 sockets retain ordered card IDs or empty slots. Repeated cards stack additively. MaxHP uses the total after flat bonuses, rounded down. Rabbit adds to ASPD affixes. Wolf adds percentage points. Refresh clamps HP without healing.

B · Confirm permanent insertion from unlocked bag or worn gear. One IndexedDB character write precedes consumption and stat refresh. GM grants allow cards and 0–3 sockets. No natural drops of cards or socketed gear, removal or new art. All 160 tests, strict type checking and both builds passed with the existing chunk size warning. Production JS excludes the GM database and God Mode markers. Chromium touch emulation at 844×390 and 1024×768 verified XG grants, aborted insertion, retry, bag and worn insertion, consumption and reload.

Pending physical iPhone and iPad Safari playtests · Check landscape scrolling and confirmations, rapid taps and backgrounding during writes, duplicate cards, HP after gear swaps, locked warehouse transfers and refinement with pity after reload. Stop before 04F.3B.

# Phase 04F.3B · Card drops and sockets

Rollback fe60a2a865c3ef1e564b12f652085f65992571df matched origin/main and passed 160 tests.

A · Checkpoint 6e3df11. Independent monster card rolls, one socket roll per new equipment instance, stable pickup retries and staged removal. Existing saves and explicit GM counts preserved.

B · Checkpoint 5df5b0d. Blacksmith removal from unlocked bag or worn gear saves the returned card, socket and 5,000 Gold together. All 163 tests, typecheck and production and GM builds passed with the existing chunk warning. God Mode marker absent in production. Isolated Chromium touch checks at 844×390 and 1024×768 exercised ring removal with simulated write failure and retry.

Pending physical iPhone and iPad Safari playtests · Check monster card pickup and full-bag retries, landscape smith scrolling, duplicate sockets, worn HP clamp, rapid taps, backgrounding during IndexedDB writes and reload with grade, affixes, locks, refinement and pity. Stop before 04F.4.

# Phase 04F.4 · Grade crafting

Rollback ff9a5caada99575bbd618daed17a843da80bc50f matched origin/main and passed 163 baseline tests.

A · Checkpoint e1635e6. Grade Stone uses the shared GM registry and independent monster rolls. Staged upgrades consume unlocked stacks and Gold together and retain gear identity, sockets, cards, affixes, rarity, refinement and pity.

B · Checkpoint 533076d. Blacksmith confirms one guaranteed grade step for unlocked bag or worn weapons and armor. Existing v7 save and stat calculations retained. All 165 tests, strict typecheck and production and GM builds passed with the existing chunk warning. Production excludes GM markers. Isolated Chromium touch emulation at 844×390 and 1024×768 checked simulated write failure, retry, each grade, final balances, XG cap and horizontal fit.

Pending physical iPhone and iPad Safari playtests · Verify landscape scrolling, GM grants and monster pickups, locked stacks, worn stats, rapid taps and backgrounding during IndexedDB writes, reload and warehouse round trips with cards and pity. Stop before 05A.

# Phase 05 · Advanced Auto Farm

05A–B · From main 733ecd3 (165 baseline tests). Added potion thresholds with shared cooldown, bounded wolf gathering, four movement modes, exclusions and priority, and ordered skill conditions using the active combo timer. Typecheck and 13 targeted tests passed. Physical iPhone/iPad checks pending for route capture, attack interruption and potion timing.

05C–D · Combat checkpoint 9830cfd. AUTO filters rolled drops before pickup. Town service waits for safety and stages sales of unlocked jelly, horns and fangs only (off by default), deposits and potion orders in one character write. Spending cap spans the session. Typecheck, 36 targeted and 171 total tests passed. Physical Safari checks pending for storage errors, interruption during travel, low supplies and full bags.

05E–F · Loot and town checkpoint 3b0387e. Added named profiles, six Thai touch tabs, session rates, deaths, potion counts, net Gold, explicit controller states and stalled movement recovery. See docs/COMBAT.md. Strict typecheck, 175 tests and production and GM builds passed with the existing chunk warning. Production JS excludes GM database and God Mode markers.

Chromium touch emulation at 844×390 and 1024×768 verified tab fit, profile save/load, 900 Gold restock, meadow return and AUTO off on reload. Simulated IndexedDB abort and blur during travel both left the original wallet in town.

Pending physical iPhone and iPad Safari playtests · Check landscape tabs and keyboard, waypoint capture, stationary range, gathering near obstacles, low HP and death, locked and full storage, repeated trips at the budget limit, interrupted writes, reload and sustained performance. Stop before Phase 06.

# Phase 06A · Advanced Status V2

From main fde438e (175 baseline tests). Checkpoint 8a262f2 adds class rates and future main-hand overrides, preserves primary gains and exercises mixed builds, equipment, passive stacking and resource clamps. See DESIGN.md for provisional balance. Healing remains display-only. Save v7 is unchanged.

Checkpoint d186661 adds touch tooltips and fractional previews. All 178 tests, strict typecheck, production and GM preview builds passed with the existing Vite chunk warning. Production JS excludes GM database and God Mode markers. Chromium touch component checks at 667×375, 844×390 and 1024×768 covered AGI help, all six increases, apply and confirmed reset without HP or SP refill.

Pending physical iPhone and iPad Safari playtests · Check Thai label fit and scrolling with safe areas, Beginner and Warrior build balance, item comparisons, passive resets, AUTO lock, repeated gear swaps at low HP/SP and save reload after backgrounding. Stop before 06B.

# Phase 06BC · First jobs

1 · From main dce0115. Eight confirmed Hall choices at Base 10, v7 restoration, class rates, weapon eligibility and basic attack scaling. Provisional reach in pixels · Knight 40, Warrior 36, Mage 156, Priest 128, Clown 120, Craftsman 38, Hunter 180, Cook 36. Rates in status.ts. Strict typecheck and 29 targeted tests passed. Pending device checks for Hall scrolling and ranged pursuit.

2 · After 3a42ea2. Added 21 active and 14 passive skills alongside Warrior's five. Same free opening rank and Job gates 1/3/5 and 2/4. Provisional area radius 72 px at 145%, healing 200% of 25 + MATK + healing, Guard 30% and Power 20% for six seconds. Existing icons and effects reused. Typecheck and 48 targeted tests passed after correcting Warrior level gates. Pending touch checks for self casts, cooldown feedback and group kills.

3 · After 73360f5. Added starter equipment and recovery, class presets and learned skill filters, target-centered AUTO counts, healing and secondary kill accounting, and isolated GM job selection. Provisional starter bonuses +10 ATK or +20 MATK for new weapons. Priest/Cook recovery thresholds 70/60%, Guard 80%, area threshold two targets. See docs/SKILLS.md for all provisional passive rates and ranges. V7 retained. No new artwork.

Strict typecheck and all 188 tests passed, including a solo kill per class, full-bag metadata recovery, buffs, Clown scaling and AUTO. Production and GM builds passed with the existing large chunk warning. GM markers absent in production. Isolated Chromium touch emulation at 844×390 checked GM Mage selection, reload, job training, Meadow hotbar and preset rules.

Pending physical iPhone and iPad Safari playtests · Verify Hall confirmation, hotbar labels, rapid taps, full bags and background reload. Compare sustained solo wolf survival, SP use, ranged pursuit near obstacles, group pulls, healing thresholds and Job EXP per hour across all eight classes. Stop before 06DE.

# Phase 06DEF · World and adventure

1 · From main 023af42. Added five linked fields using the Meadow collision template and tinted original placeholders. West returns, east advances. Level bands are recommendations. AUTO resupply returns to the originating field. Provisional Base/Job costs after Lv.10 rise by 100/70 per level to caps 60/40. Legacy totals unchanged. Strict typecheck and 43 targeted tests passed after updating cap fixtures. Pending device portal taps, resupply travel and leveling pace.

2 · After 85be6c2. Six field rosters with three common species, one Elite, one Rare and one retaliatory boss each. Existing vector miniatures reused with scale and color cues. AUTO excludes bosses unless selected, including splash. GM menus use the same catalog. Provisional special respawns 45/90/240 seconds in the active field, boss warning 1.25 seconds within 68 px. New chest tiers every ten levels, normal/elite/rare/boss rates 4/20/40/100% outside Meadow. Typecheck and 49 targeted tests passed, including dodge and targeting. Pending phone readability, route density, gear economy and class survival tests.

3 · After 099295b. Silverhaven Guild south of the fountain. Thirteen one-time quests with Base gates, field-specific kills, unlocked material hand-ins and EXP, gold and items. Optional journal v1 in v7 saves. Staged claim and journal saved in one IndexedDB write before applying locally. Typecheck and nine quest/persistence tests passed. Provisional hunt counts 3/4/1 and two Rabbit Horns for surveys. Pending touch, backgrounding, reward pacing and inventory pressure checks.

Final regression after 099295b and 494d578 · Isolated loose loot by field, kept special respawn timers through portal travel in the same session, corrected cap and card table fixtures. Strict typecheck, 200 tests, production and isolated GM builds passed. Existing large chunk warning. GM markers absent in production. Headless Chromium touch 844×390 verified Guild acceptance, seeded completed objective, reload, claim and IndexedDB rewards. Tapped Silverhaven to Meadow and all five onward portals from seeded approaches. No physical Safari tests. Check iPhone/iPad safe areas, repeated taps, background saves, portal landing aggro, boss evasion, AUTO whitelist and resupply, long-run EXP and loot across all eight jobs. Special timers reset with session replacement. Stop before 06G.

# Phase 06G · Advanced classes

1 · From main cdacdd5. Confirmed Silverhaven advancement for 16 paths at Base 50. Gambler supersedes Jester per 06G. Optional second record in v7 preserves the first tree, EXP and points. Provisional advanced curve extends the original costs by 70 per level through 50. Strict typecheck and 24 targeted tests passed. Pending combat kits, equipment, AUTO, GM and touch checks.

2 · After 5a55666. All 48 actives and 32 passives, weapon checks, class rates, dual daggers, dagger and gun definitions, existing effects and optional Swordmaster/Gambler chains. Provisional 110/115/120% of template attack or heal, 115% of template buffs. Assassin STR/AGI ATK rates 3.2/2.4 throwing and 4.1/1.5 dual. Gambler INT/AGI MATK 4/1.6. Strict typecheck and 62 targeted tests passed with seeded equipment rolls. Pending sustained combat, combo timing and weapon swap playtests.

3 · After 513ac3f. Integrated the two skill bars, inherited skill selection, equipment recovery, AUTO presets and isolated GM path and level controls. All 47 targeted tests and 208 regression tests passed, including a solo AUTO kill for every path, v7 round trips, malformed ranks, full bags and weapon checks. Strict typecheck and both Vite builds passed with the existing large chunk warning. GM markers absent in production. Headless Chromium touch emulation at 844×390 tested GM Base 50, Clown Lv.12, Hall cancellation, Gambler confirmation at Lv.1, reload and both Meadow skill bars.

Provisional balance includes 10/15% magical/physical AUTO reserves, 80/75% Apostle/Chef heal thresholds and 90% Defender guard. See docs/SKILLS.md for roles and remaining points. Pending physical iPhone/iPad Safari touch, safe areas, background saves, full-bag swaps, solo field survival, SP economy, ranged pursuit, chain timing and EXP/hour comparisons. Stop before Phase 07.

# 07B.2 · Beginner Male HD integration

From main 3d0e739. User-supplied beginner_male_prototype.zip, unchanged beginner.png and beginner.json. The prototype pins feet at (128,244) at existing 0.218 scale. Linear filtering, one breathing idle pose and four walking cells per facing on the shared clock. The baked outfit cannot show layered gear, so hand or chest equipment retains Rowan, as do combat actions, other jobs and missing HD art. Empty hand slots hide cosmetic weapons and shield. Bag portrait follows the same outfit rule.

Strict typecheck, 210 tests, production and GM builds passed with existing chunk warnings. Headless Chromium at 844×390 checked all 40 frames, pivot, linear mode, unarmed fallback and sword equip. Pending physical iPhone/iPad Safari checks for gait and edge halos, scale and foot slide through diagonal turns at zoom extremes, combat transitions, gear swaps and portrait after reload, camera and touch movement, background saves and sustained AUTO performance. Stop before 07B.3.

# 07B.3 · Beginner HD unarmed combat

From main 43f2da6. Integrated unchanged beginner_punch.png and beginner_punch.json from the user-supplied beginner_punch_pack (1).zip. All 32 cells use the existing 0.218 scale and (128,244) foot anchor. NE/E/SE are mirrored in the sheet. Manual and AUTO use the same basic attack deadlines. Skills, unsupported actions and unavailable punch frames retain directional HD idle. Existing hand/chest eligibility and other jobs are unchanged.

Strict typecheck, 213 tests and both production and GM builds passed with existing chunk warnings. Checked mirrored pixels and manual/AUTO frame sequences. Pending physical iPhone/iPad Safari checks for contact timing, foot slide through diagonal turns, idle and walk transitions, alpha edges and sustained AUTO performance. Stop at 07B.3.

# 07B.4 · Shared character and asset foundation

From main e936c59 after owner approval of 07B.3. Audited the flattened Beginner sheets, articulated Rowan, equipment hints, bag and combat clock. Added shared motion and cell selection, mirrored sockets and front/back weapon order. Beginner stays HD through gear swaps. Unsupported weapon art is hidden. Reused the damage flash and skill pool, added a cast ring and defeat fade. See docs/CHARACTERS.md for production batches and limits. No changes to combat rules, saves or artwork.

Strict typecheck, 215 tests including manual and Auto Farm attacks, equipment and save regressions, production and GM builds passed with existing chunk warnings. Headless Chromium at 844×390 checked world frame selection, north/south sword depth, gear changes and nonblank portraits with each atlas blocked separately and both HD pages blocked together. With neither HD page the town pixel placeholder remains. No physical Safari tests. Check approximate grips, foot slide, fade timing and sustained Auto Farm on iPhone/iPad. Armed HD attacks currently hold idle. Stop at 07B.4.

# 07C.1 · Knight HD vertical slice

Started from main 725fbb4. Integrated the approved ART-002 atlases, adapted the supplied metadata and estimated five occluded walking grips. Manual attacks and Auto Farm use the same four-phase slash. Wooden and iron swords carry a cosmetic shield layer because no shield item exists. World and bag share equipment placement and HD fallback. Only active-job HD textures load and old pages are released on advancement. Beginner art, simulation, progression, combat deadlines and saves are unchanged.

Decoded 97 PNGs and compared all 80 cells with the atlases. Strict typecheck, 219 tests and production and GM builds passed with the existing bundle size warning. Local headless Chromium at 844 × 390 checked Job Hall advancement without reloading, texture release, all 72 poses, walking, gear removal and re-equipping, bag portrait, reload, manual attacks and Auto Farm. Blocked each Knight page separately and all together. Portrait remained nonblank. See docs/CHARACTERS.md for grip, occlusion and gait limits. Physical iPhone and iPad Safari checks remain pending, especially sustained AUTO and memory. Stop at 07C.1.

# 07C.2 · Shared visuals and equipment

Started from main c6ae64f. Audited Knight's 72 poses and shared layout implementation, cosmetic guard, active-job queue, fallback and memory estimates. Replaced embedded monster shadows and the in-world Rowan shade with one cached gradient shared by actors. Added HD attachment profiles, anatomical hand selection, rigid support aiming and local ?anchors=1 guides. Restricted sheet lookup to the active job and handled stale loader completions. No new artwork, simulation or save changes.

Strict typecheck, 225 tests and production and GM builds passed with the existing chunk warning. Headless Chromium at 844 × 390 used scene commands and keyboard input to check Beginner and Knight movement, manual and AUTO poses, equipment swaps, bag portraits, shadows and IndexedDB reload. Tested interrupted Knight loading into Rowan and blocked each Knight page separately and all together. Both local bundles started at 1180 × 820 with only Beginner and shared Rowan images and the GM button confined to GM. See docs/CHARACTERS.md for memory estimates, synthetic two-hand limits and future art review. Physical Safari, sustained AUTO and device memory remain unverified. Stop at 07C.2.

# 07C.3 · Shared combat visual effects

Verified main 9e291d6 before editing. All 225 baseline tests, typecheck, production and GM builds and a manual Chromium attack passed. Added procedural combat profiles, bounded presentation pools, weapon and skill routing, short hit reactions and reduced quality. No simulation, save, art or Warrior asset changes. See docs/CHARACTERS.md for limits and unsupported block/miss outcomes.

All 231 tests, strict TypeScript and both builds passed with the existing chunk size warning. Local Chromium at 844 × 390 exercised manual attacks, a forced critical Quick Slash, Knight sword and shield, Mage, blocked character PNGs and travel. Smart Auto Farm stopped on low HP in the normal run. A separate accelerated 600-second run replenished HP in the browser harness, processed 1,033 impacts including 134 skill impacts and peaked at five Phaser VFX objects. Field → town → field → town counts were 5 → 0 → 5 → 0. This checks object bounds only. Both local bundles rendered at 1180 × 820 with GM controls only in GM. Physical iPhone/iPad Safari frame pacing, heat, memory and touch play remain pending. Stop at 07C.3.

# 07C.4 · Warrior HD integration

Started from main 219f67f. Verified the 07C.2 attachment, shadow and active texture paths and 07C.3 confirmed impact and pooled effects paths. All 231 baseline tests passed. Integrated seven ART-010 atlases, reviewed 72 assembled poses and used the same HD layout in the bag. Warrior sword skills follow the existing execution clock. No simulation, equipment rule or save changes. See docs/CHARACTERS.md for provenance, mirrored armor and grip limitations.

Strict TypeScript, all 237 tests and production and GM builds passed with the existing large chunk warning. Headless Chromium at 844 × 390 exercised eight keyboard directions, shadow and camera follow, Beginner → Knight with sword and shield → Warrior, wooden sword removal, iron sword equip, bag portrait and IndexedDB reload. The local harness raised target HP and forced critical chance to check three chained skills, directional arcs and normal and critical labels. Smart Auto Farm used HD attacks. Forced defeat returned to town with opacity restored and five combat VFX objects reduced to zero. Changing back to Beginner released all Warrior pages. At 1180 × 820 both local builds loaded only Beginner and shared Rowan character images at startup, with GM controls confined to GM. Physical iPhone and iPad Safari touch, frame pacing, memory and sustained Auto Farm remain pending. Stop at 07C.4.

# 07C.5 · Mage HD integration

Verified main 8fd9fb751cb8f6e0d54e8e54f18bc99cff8acd6a with 237 tests, strict TypeScript and both builds. Added the seven ART-011 atlases and on-demand portrait. Reviewed all 72 assembled cells with orb guides, corrected carry and return angles after seeing diagonal face overlap, and preserved visual recovery when a killing blow clears execution. See docs/CHARACTERS.md and docs/SKILLS.md for approximations and the neutral palette. No simulation, equipment stats or save changes.

All 246 tests, typecheck and both builds passed with the existing chunk warning. Chromium at 844 × 390 exercised keyboard movement in eight directions, shadow, GM class changes across the four HD jobs, Mage reload, worn portrait, staff removal and re-equipping, manual casts and Smart Auto Farm. A local harness adjusted target HP and critical chance to check normal and critical labels, area hits and all four poses for Ember, Frost Burst and Meteor. A separate accelerated 600-second simulation with HP/SP replenishment and battle effect updates counted 809 player impacts (486 skill), at most five VFX objects and seven active Mage pages. Town travel cleared all five effects. Switching the renderer to Beginner removed all Mage pages. This measures object bounds only. Both local builds at 1180 × 820 loaded only Beginner and shared Rowan character images at startup and only GM exposed its panel. Physical iPhone/iPad Safari touch, heat, frame pacing, memory and sustained Auto Farm remain pending. Stop at 07C.5.

# 07C.6 · Priest HD integration

Started from verified main 1695e90df0eb4e1d64fbf892f6617fd3b8ccc34c with 246 passing tests, strict TypeScript and production and GM builds. Added ART-012 as the fifth HD pack, shared the caster atlas reader with Mage and reviewed all 72 assembled poses before and after adjusting carry angles. See docs/CHARACTERS.md for provenance and prototype hand, depth and mirror limitations. Priest has no active buff. See docs/SKILLS.md for supported events. No simulation, balance, inventory or save changes.

All 254 tests, typecheck and both builds passed with the existing chunk warning. At 844 × 390 Chromium exercised GM changes across five HD jobs, Mage and Priest portraits, Priest reload, camera following the shadow, eight keyboard directions, wand removal and re-equipping, manual Smite, Halo and Mend, and Smart Auto Farm. The local harness raised target HP and set critical chance to check damage, critical and green healing labels. Automated fixtures checked all four skill poses, Guard and Power results, interruption and particle limits at both qualities. A 600-second accelerated combat and VFX run with replenished resources recorded 797 player impacts including 82 heals and seven Priest pages. Town travel removed five effect objects and ten labels. A renderer switch to Beginner released the Priest pages. These checks measure object lifetime only. Both local builds at 1180 × 820 loaded only Beginner and shared Rowan images at startup, with GM controls only in GM. Physical iPhone and iPad Safari touch, frame pacing, memory, heat and sustained Auto Farm remain pending. Stop at 07C.6.

# 07C.7 · Craftsman and Hunter HD integration

Started from main dde5fd6131f16dbced2dcb69dd3fc4e1f5b013a6. Registered ART-013 and ART-014 in the same phase. Shared the directional atlas reader with Mage and Priest. Kept hammer and bow transforms separate, reused active-job texture cleanup, shadow, portrait, attachment and attack clocks and aligned Hunter arrows to release. Reviewed assembled poses in Chromium and adjusted hammer ready and north contact angles and bow carry. See docs/CHARACTERS.md for archive hashes, pixel checks and remaining draw, grip and reflection limitations. No changes to simulation, save schema, progression or gear rules.

All 267 tests, strict TypeScript and production and GM builds passed with the existing chunk size warning. Automated checks cover all poses, six skill clocks, manual and AUTO swings, HD fallback and interrupted arrows. Chromium at 844 × 390 used a local harness to grant Base Lv.10 EXP, advance at Job Hall, walk in eight keyboard directions, inspect the worn portrait, remove and re-equip the starter, reload, then exercise manual attacks and Smart Auto Farm with a test target in Greenleaf Meadow for each new job. Also checked Knight, Warrior, Mage and Priest advancement, walking, equipment and reload. At 1180 × 820 both local builds started with only Beginner and shared Rowan character images and only GM loaded its controls. Physical iPhone and iPad Safari touch, grip readability, frame pacing, memory, heat and extended Auto Farm remain pending. Stop at 07C.7.

# 07D.1 · Pet System Part 1

The 07C.7 main baseline described pets in DESIGN and ROADMAP. No pet runtime, inventory or save record existed. The new [Mist family](docs/PETS.md) uses two starter eggs per character, existing unlocked materials, three stages and two final branches. Optional v1 pet data travels with v7 character and inventory writes, including GM snapshots. Original code-drawn companions share ground shadows. No HD files changed.

All 272 tests passed, including five pet tests for switching, hunger, bonus removal, both evolutions, AUTO reports and reserves, migration and defeat recovery. Strict TypeScript and production and GM builds passed with the existing chunk size warning. Local Chromium touch checks at 844 × 390 (production) and 1180 × 820 (GM) covered hatching, switching, movement, settings and reload. GM also covered feeding and warping to Greenleaf. A seeded local browser save verified cancelling evolution, confirming both stages toward หมอกจันทร์ and reloading material counts. Physical iPhone and iPad Safari playtests, sustained Auto Farm, memory, heat and touch ergonomics remain pending. Stop at 07D.1.

# 07D.2 · Accessory System Part 1

Started from main e89bb9b. The unused wings position now holds one all-class accessory. The old necklace cell toggles visuals. [Three field drops](docs/ACCESSORIES.md) reuse equipment, smith, affixes, GM grants and v7 inventory validation. The optional hide flag leaves stats and companions intact. Temporary procedural art shares the pose clock and bag placement. FLEE remains informational.

277 tests passed, including five accessory tests covering drops, all careers, forge, swap, stats, reload, manual combat, AUTO with a pet and directional motion. Strict TypeScript and both builds passed with the existing chunk warning. Local Chromium touch checks covered production at 1180 × 820 and GM at 844 × 390, including GM grants, equip, switching, walking, hide, reload and removal. A local renderer harness checked eight directions, layer indices, motion and hiding in idle and walk for seven HD packs and layered Assassin. Physical iPhone and iPad Safari touch, combat overlap, heat, memory and sustained Auto Farm remain pending. Stop at 07D.2.

# 07D.3 · Mount System Foundation

Audited main a6f9700. DESIGN reserved travel mounts and the existing mount identifiers referred to HUD setup or accessory placement. No owned rides or speed modifiers for rides existed. [Ember Hare](docs/MOUNTS.md) uses unlocked materials, the shared walker, combat events, an optional v7 collection and a procedural placeholder.

285 tests passed including eight mount cases. Strict TypeScript and production and GM builds passed with the existing chunk warning. Local touch Chromium checked production at 1180 × 820 with a seeded Lv.20 exchange, Night Bat Wings and Mist pet visible together, and GM at 844 × 390 with grant, summon, walking, reload and dismissal. Physical iPhone and iPad Safari touch, sustained Auto Farm, heat, memory and clipping across careers remain pending. Stop at 07D.3.

# 07D.4 · Card & Crafting Review

Audited main a538cc3. Kept monster rolls, additive paid sockets, comparison, 5,000 Gold extraction, grade crafting and v7 storage. Added [one Blacksmith recipe](docs/CARDS_CRAFTING.md) using the existing inventory draft, unlocked turn-ins and character write. Base Lv.5 and 180 Gold are provisional. Craftsman and its paths pay 162 Gold. No new combat or set effects.

290 tests passed including five new cases for careers, validation, capacity, stale transactions and a socketed +15 XG accessory. Strict TypeScript and production and GM builds passed with the existing chunk warning. Chromium touch emulation found that opening the smith could trigger the removal confirmation underneath the tap. Guarded the opening click. Local production 844 × 390 and GM 1180 × 820 checks cover horizontal fit, cancellation, aborted IndexedDB write, retry, reload, paid extraction and reload again.

Pending physical iPhone and iPad Safari landscape scrolling, rapid taps, background writes, thermal and memory behavior during sustained Auto Farm, and recipe economy playtesting. Stop at 07D.4.

# 07C.8 · Final male first job HD integration

Started from main b7c18cf, retaining 07D.4. Checked all 229 original cells against the three supplied packs and verified the enclosed ART-014 hash. Added Clown and Cook and replaced Hunter's active bow pages with the slingshot. See [character notes](docs/CHARACTERS.md#final-male-first-jobs--07c8) and [v7 compatibility](docs/COMBAT.md#equipment). The shop, loot, recipes, advanced requirements and AUTO audit found no other bow sources to replace.

308 tests, strict TypeScript, production and GM builds passed with the existing chunk warning. Local Chromium touch emulation checked active pack requests, movement and Auto Farm for nine jobs at 844 × 390. Checked the three changed portraits, equipment and reloads there and in GM at 1180 × 820, including an older Hunter save. Adjusted carry angles after inspecting face overlap.

Physical iPhone and iPad Safari tests remain for eight-direction hand alignment, accessories, pets, mounted transitions, long Auto Farm, memory, heat and frame pacing. Stop at 07C.8.

# 07E.1 · Shared HD monster rendering foundation

Started from clean main 4aeaf6f. Audited [36 existing IDs including six bosses](docs/MONSTER_ASSETS.md). Added map-scoped atlas loading, directional animation and runtime placement to BattleView. The registry stays empty until ART-019 arrives. No gameplay, save, player pack or GM job changes.

314 tests passed including six new cases. Strict TypeScript and production and GM builds passed with the existing chunk warning. Local Vite Chromium touch emulation at 844 × 390 and GM mode at 1180 × 820 checked Beginner HD, a kill, Auto Farm targeting, Elder Treant windup and damage, travel, shared atlas and missing PNG fallback using an isolated fixture. Confirmed texture removal in town. Real pack alignment and physical iPhone and iPad Safari memory, heat and sustained Auto Farm remain pending. Stop at 07E.1.

# 07F.1 · Original audio system

Confirmed 07E.1 on main 2300bed. Added a [Web Audio mixer and synthesized profiles](docs/AUDIO.md), touch settings and combat, progression, regional and boss playback. No existing audio assets were found. No gameplay, save schema, art, roster or GM switching changes.

318 tests passed including four audio cases. Strict TypeScript and production build passed with the existing size warning. Local Chromium touch emulation at 844 × 390 and GM mode at 1180 × 820 checked unlock, settings persistence, burst limits, travel, Auto Farm hits and missing Web Audio. A simulated Briar King attack checked override and regional restoration. Physical iPhone and iPad Safari listening, interruption recovery, heat and extended farming remain pending. Stop at 07F.1.

# 07F.2 · Greenleaf Classic HD preview

Based on main 40afc04. Reused Phaser Canvas, seeded ground painting, prop anchors, culling, shadow and image decode utilities. Added optional [world atlas contract](docs/WORLD_ASSETS.md) and active-map disposal. Gameplay and save data unchanged.

318 tests, strict TypeScript and production build passed with the existing chunk warning. Local touch Chromium 844 × 390 and GM 1180 × 820 checked movement out of safety, 100 to 120% zoom, Auto Farm kill and hero Y depth. Scene travel harness visited all seven areas. Isolated GM fixture checked tree scale, an extra detail, atlas disposal/reload and missing-page fallback. Pet, mount and collision coverage via simulation tests. Physical Safari, sustained heat, mounted visual review and final studio art remain open. Stop for Game Owner review.

# 07F.3 · World atmosphere

Confirmed 07F.2 on main 10c7762. Added original view-only motion using one reusable Phaser Graphics layer per map and existing prop anchors. Reused the combat triangle brush independently of combat slots. Greenleaf adds moving grass and blossoms near trees, leaving baked paint intact. Silverhaven ripples use the existing fountain. No terrain, gameplay, data or dependency changes.

Local touch Chromium at 844 × 390 visited all seven areas and returned to Greenleaf via scene travel. Checked active drawing commands, destruction of the prior layer, foliage rotation and reduced-motion suppression on re-entry. Added regression coverage for snow budget, culling and update throttling. TypeScript and production and GM builds passed with the existing chunk warning. Physical Safari performance, heat and extended play remain unverified. Stop at 07F.3.
