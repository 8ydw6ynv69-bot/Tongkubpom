# Silverhaven character pipeline · v0.0.3

## Scope and provenance

Rowan is one original male Beginner prototype for art review. His amber hair, red scarf, star crest, blue coat, sword, buckler and feather wings were drawn for this release in `art/novice.mjs`. The source uses original SVG paths, gradients and shapes. No third-party game art, upscaled sprites or external art service is involved. These are prototype proportions and colors. Final art direction and device acceptance belong to the Game Owner.

Phase 01C keeps the Phase 01B map, movement simulation, 12 × 8 world-unit footprint, navigation and IndexedDB version unchanged. No visual slot carries gameplay stats. The rollback commit is `cadeba640536a5acd37dbf147309e60372049e16`.

## Authoring and export

1. Edit the vector masters in `art/novice.mjs`. Use `part(name, width, height, anchorX, anchorY, svgContent)` with a stable camelCase name. Draw relative to the anchor. Size the box to include the outline. A two-unit transparent gutter separates parts.
2. Run `node art/novice.mjs` at the project root with Inkscape 1.4 on PATH. It shelf-packs the parts and writes both `public/characters/novice-v1.png` and `src/character/atlas.json`. Commit both together. A normal Vite build needs neither Inkscape nor a regeneration step.
3. Inspect the transparent atlas for clipped outlines. Check both sides of the silhouette and all eight views in the preview below. Run `npm run typecheck`, `npm test` and `npm run build`.
4. For another atlas revision, change the filename and cache key together in the exporter and manifest. Keep the schema version independent of the artwork revision. Document the creator and licensing of new artwork here.

The reference pose uses a 256 × 256 design space with the foot at (128, 228). Atlas v1 stores trimmed parts at two pixels per design unit. Each descriptor is `[x, y, width, height, anchorX, anchorY]` in physical PNG pixels with part-local anchors. The 1024 × 820 RGBA atlas has 24 frames. The manifest caps either dimension at 2048. Use separate class atlases or smaller density variants as the art library grows. Keep the pivot and logical size the same at every density.

## Runtime contract

- `src/character/manifest.ts` defines the schema, stable ID `silverhaven.novice`, required base, optional layers, sockets, frame names, draw orders, scale and fallback. The logical scale is 0.218 world units per design unit. Origin and foot coincide. Positive Y points down.
- Each part binds a logical layer to a joint. Supply one frame for all views or five frames in S, SE, E, NE, N order. West-facing views reuse the complementary art locally. Optional per-part offsets are in actor space. A missing frame can name a compatible fallback. An absent optional piece is skipped. Invalid core metadata, an unavailable texture or a dimension mismatch selects the original Phase 01B hero.
- `src/character/pose.ts` reads actual movement deltas. Halting retains facing. The same phase drives all transforms. Idle uses six keys of 270 ms each. Walk uses eight keys of 88 ms each. Keys interpolate stride, vertical bob and wing motion with a short transition between states. The 30 Hz pose sampler is independent of simulation time. Turns keep the current phase.
- Shoulders, elbows, hips, knees and head share the same root. Hand and weapon sockets are solved together. The blade belongs to the right hand, the shield to the left. Cape and wing sockets follow the chest. The shadow stays at ground level. Directional foreshortening and layering give the impression of depth in the fixed overhead view.
- `src/character/renderer.ts` loads one atlas through Phaser, registers reusable frames and places all pieces in a single container. Its world depth is the foot Y. Scenery in front still fades near the player. A change of facing, stack or appearance refreshes the required frames and order. Quality hooks control pose frequency, wing motion, shadow visibility and the reserved aura slot. No particles or aura art are included.
- Each clip has a back-to-front stack per facing. Idle and walk currently reuse the same stacks. Facing south puts wings behind the coat and both hands in front. North brings wings forward. East puts the sword arm nearer the viewer and west brings the shield forward. Diagonals tuck the far arm behind the torso. The head occludes the wing roots. The supplied profile and three-quarter hair, coat and boots reuse reflected art, including decorative highlights. Limbs and equipment stay anatomically assigned. Stride is articulated with simulated foreshortening, without foot locking or individually painted frames.

## Adding a visual piece

Draw a replacement with the same attachment anchor and add its atlas frame to the export. Change the visual part's `frames` list to bind the new art in all relevant directions. For a new piece, add a part, select its joint and logical layer, then insert its ID once in every draw stack. Headgear and aura are reserved layers. Do not add stats to this manifest. For a single-view alternative already in the atlas, call `character.appearance.replace('sword', frameId)` and omit the second argument to restore the default. Invalid substitutions preserve the last valid art. Use `appearance.visible('offhand', false)` to hide a layer without reloading textures or changing the clock.

## Developer inspection

Run `npm run dev` and append `?character=1` to the local Vite URL. The preview is excluded from production. Choose a facing or **All views**, switch idle/walk and pause at a pose. Check **Anchors** to show the joints, toggle layer checkboxes and adjust scale in single-view mode. The back-to-front readout follows the selected facing. Wing layers toggle independently. A hidden body intentionally exposes the isolated costume. Inspect both with and without equipment, then verify overlap near the fountain, houses and trees in the game.

In normal gameplay append `?debug=1` for FPS and coordinates. Block `/characters/novice-v1.png` in browser developer tools and reload to exercise the original hero fallback. Restore access and reload to return to the HD prototype.

## Performance observations

These are short **headless Linux** browser measurements on the Cloud computer. No iPhone or iPad was measured for Phase 01C. The two engines have different headless rendering costs. Time to first draw includes local serving and game setup. Do not infer a real user's network delay, sustainable frame rate or battery impact from these samples.

The test served separate production builds from localhost, starting each with clean browser storage, 844 × 390 CSS pixels, device scale factor 2, touch emulation and 100% game zoom. After 3.9 seconds of warmup, a script held D for two seconds then A for two seconds. It counted requestAnimationFrame intervals, instrumented Canvas 2D drawImage calls to the game canvas and recorded source image identities. Each row is one run. The 01C renderer was measured before a final correction to the save-on-stop flag. That correction does not change any drawing code.

| Engine and build | FPS | Mean interval | Over 25 ms | Draws/frame | First draw | Backing width |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium 01B | 50.8 | 19.7 ms | 11/204 | 76.8 | 3.74 s | 693 |
| Chromium 01C | 54.8 | 18.3 ms | 17/220 | 74.5 | 2.31 s | 1386 |
| WebKit 01B | 12.5 | 80.3 ms | 50/50 | 76.7 | 1.42 s | 693 |
| WebKit 01C | 10.4 | 96.5 ms | 42/42 | 74.3 | 2.03 s | 693 |

- Observed distinct image sources fell from 15 to 13. Summing width × height × 4 per observed source gave 5.16 MiB before and 8.33 MiB after. These figures exclude the framebuffer, decoder overhead and unused textures. They are estimates, not GPU instrumentation. Canvas draws are not hardware draw calls.
- The original hero used generated textures and required zero image downloads. The new atlas adds 210,513 bytes (3.20 MiB decoded). The production JS bundle is about 332 KB gzipped versus 328 KB in 01B. One atlas is shared across all layers. Neither poses nor equipment switches trigger new downloads.
- Initially a fixed 2× backing canvas achieved only 3.6 FPS on headless WebKit. The current renderer skips offscreen props and starts at 2×, stepping down once to the original 1× resolution if a 1.2-second window averages below 48 FPS. It keeps the same logical zoom, saved settings and collision dimensions. A page reload retries high resolution. A step down reduces detail. The atlas stays resident at full size.
- This improved the WebKit sample but it remained roughly 17% slower than 01B. Chromium also had more long frames. Under extreme load the existing simulation's 100 ms frame cap can slow travel. Stable 60 FPS has not been established. Profile the same path on real Safari with Web Inspector before scaling to multiple actors. If necessary, measure a smaller atlas variant and cache repeated idle poses before expanding content.
