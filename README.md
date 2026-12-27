# Project Fantasy Camp

Aetheria's Phase 01A prototype runs locally in a browser. Explore Silverhaven with **WASD**, **arrow keys**, or a drag on the bottom-left joystick. Release to stop. Landscape gives the widest view. Reloading returns the adventurer to the town square.

The approved [design](DESIGN.md), [roadmap](ROADMAP.md) and [Phase 01A task](FIRST_TASK.md) are at the repository root. This milestone covers movement, collision, a following camera and mobile layout. Buildings and stalls are scenery.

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
- `src/view/` draws the town and adventurer once into reusable Phaser textures and follows the player. A footprint at the feet determines collision. Tall objects fade when the player walks behind them.
- `src/controls.ts` unifies hardware keys and pointer input. The joystick takes priority during a drag.
- `index.html`, `src/main.ts` and `src/style.css` provide the Thai interface and safe-area layout.
- All pixel shapes, sprite patterns, the castle badge and crystal icon were created for this prototype in code. It uses system fonts and no external game art, sound or music. Phaser 3 is the only runtime dependency.
