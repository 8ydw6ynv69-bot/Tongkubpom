# Project Fantasy Camp

[Play Silverhaven](https://project-fantasy-camp.vercel.app) · **v0.0.11 · Phase 04B**

Open **กระเป๋า → อุปกรณ์** to compare gear and equip or swap it. Choose **สวมอยู่** to preview your character and inspect or remove worn items. [Equipment rules](docs/COMBAT.md#equipment)

Tap a gold pile in Greenleaf Meadow to approach and collect it. Open **กระเป๋า** to inspect items, sort, lock or use potions. Enable **Auto Loot** in AUTO settings for optional pickup. [Loot and inventory rules](docs/COMBAT.md#loot-and-inventory)

In Silverhaven, tap the **Job Hall** trainer to the left of the fountain. At Base Lv.10, choose one of [eight first jobs](docs/SKILLS.md#first-jobs) and confirm the permanent change. Beginner keeps all three temporary attacks until then. Warrior starts with Quick Slash only. Tap **Job** to view Job EXP, spend points or reset for free. Enable newly learned attacks individually or reapply your class preset in AUTO → ทักษะ. [Warrior rules](docs/SKILLS.md#warrior)

Tap **สถานะ** to preview attribute changes. Use **ใช้แต้ม** to apply, **ยกเลิก** to cancel or **รีเซ็ต** then **ยืนยันรีเซ็ต** to return all points for free. Combat continues while the panel is open. Wait until AUTO is off, pursuit and attacks end and five seconds have elapsed since the last hostile action before applying or resetting. [Status formulas and class roadmap](DESIGN.md#status)

Earn Base EXP from manual and automatic kills in Greenleaf Meadow. The HUD shows your progress to Lv.10. Open the gear panel for credited EXP and levels gained in the current auto session. [Level rules](docs/COMBAT.md#base-exp)

In Greenleaf Meadow, walk beyond the protected entrance and tap **AUTO OFF** to start from your current position. Tap the gear to configure targeting, skills and safety limits or check the session report. [Auto combat guide](docs/COMBAT.md#auto-combat)
In landscape, tap the blue crystal east of the fountain to visit **Greenleaf Meadow**. Tap a monster to select it, then press **โจมตี** or **Space**, or tap the same target again. Move, press **Esc** or tap **×** to cancel. The west portal returns to Silverhaven. See [combat controls, stats and device checks](docs/COMBAT.md) and [checkpoint history](PROGRESS.md).

As a Beginner or a Warrior with all three attacks learned, select a Horn Rabbit and tap **ฟันฉับไว → ดาบกากบาท → ดาบทะยาน** or use **1 → 2 → 3**. Follow the gold highlight within three seconds of each impact. Each skill also works alone. See [skills, combos and SP](docs/SKILLS.md).

Explore Silverhaven in landscape. Tap or click the ground to walk there. A ring marks the destination. A new tap replaces the route, and a brief × means the destination is blocked or unreachable. Buildings and stalls are scenery.

- Move manually with **WASD**, the **arrow keys** or the bottom-left joystick. Manual input cancels the route. Releasing the controls stops the adventurer.
- Pinch, scroll the mouse wheel or use **−** and **+** to zoom between 80% and 200%. Tap the percentage to reset to 100%. The fullscreen button appears when the browser supports it.
- The game restores the current map, position and zoom on this device and origin using IndexedDB. It checkpoints movement every 1.5 seconds and flushes on stop or interruption. A missing or invalid save starts at the town square at 100%. If storage is unavailable, play continues without saving.
- Add `?debug=1` to the URL to display FPS and world coordinates. The overlay is off by default.

The approved [design](DESIGN.md) and [roadmap](ROADMAP.md) are at the repository root. The approved Phase 01A rollback commit is `76455f802ae4364a92935727f8c20bcd1d959322`.

## Character prototype

Rowan is an original layered Beginner with eight facings, idle and walking animation, a sword, a shield and wings. The default outfit is cosmetic. Only equipped instances grant bonuses. The previous sprite remains a fallback. See the [art workflow, renderer and measurements](docs/CHARACTERS.md). For local inspection run `npm run dev` and open `/?character=1` on the development server. This inspector is excluded from production.

The approved Phase 01B rollback commit is `cadeba640536a5acd37dbf147309e60372049e16`.

## Run

Use Node.js 22.18+ or 24 LTS and npm. The tests use Node's built-in TypeScript support.

```sh
npm ci
npm run dev
```

For a phone on the same trusted network, run `npm run dev -- --host 0.0.0.0` and open the Network address printed by Vite in Safari.

## Check and build

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

The production output is in `dist/`. For production on Vercel, set the production branch for `project-fantasy-camp` to `main`, choose Vite, select Node 24, and use `npm ci`, `npm run build` and output directory `dist`. No backend or environment variables are required.

## Structure and credits

- `src/simulation/` contains the map data, obstacle footprints and movement rules. The simulation uses world pixels and seconds and has no Phaser or DOM imports.
- `src/simulation/navigation.ts` uses A* over the visible corners of static obstacles expanded by the player's footprint. The planner caches links and checks each step against the current collision bounds. Recreate the planner if the map changes.
- `src/persistence.ts` reads legacy v1–v6 saves and writes v7 records with map, position, zoom, auto preferences, progression, committed attributes, class, Job EXP, learned ranks, inventory, equipment and wallet in the `fantasy-camp` database, store `settings`, key `silverhaven`.
- `src/view/` draws the town into reusable Phaser textures and follows the player. `src/character/` poses cached sprites from one transparent atlas. A footprint at the feet determines collision. Tall objects fade when the player walks behind them.
- `src/controls.ts` unifies hardware keys and pointer input. The joystick takes priority during a drag.
- `index.html`, `src/main.ts` and `src/style.css` provide the Thai interface and safe-area layout.
- All pixel shapes, sprite patterns, the castle badge and crystal icon were created for this prototype in code. It uses system fonts and no external game art, sound or music. Phaser 3 is the only runtime dependency.

### Phase 04B.1 · GM test build

Run `npm run dev -- --mode gm` locally. On Vercel only the protected **gm-test** preview branch uses `npm run build -- --mode gm` via its own vercel.json. Keep that override off main. Update the preview by merging main into gm-test. Ordinary builds omit the panel. Query parameters cannot activate it. Never promote the GM artifact to production.

Tap **GM TEST** to stop AUTO and pause the game. Use the shared amount for EXP or Gold, or select an item ID and quantity. The equipment kit requires four free cells. Clear removes bag and recovery contents including locked items, keeping Gold and worn gear. Reset starts a fresh test character. Only the **fantasy-camp-gm** IndexedDB database is used in this build.

Select a job (including Beginner) and tap **เปลี่ยนอาชีพ**. The GM preview allows switching anywhere at any Base level and waives the level requirement for starter weapons. The panel reopens after saving and checks the restored job. Base and Job level buttons ignore the dropdown. Beginner has no Job level. Level edits set progress to the start of the selected level. The save validator resets incompatible allocations and recovers displaced gear. Progression edits, clear and reset reload after saving, ending temporary effects including God Mode. Monster creation uses the Meadow only, outside the safe zone, up to 32 total spawns. Extra spawns last until map exit or reload.
