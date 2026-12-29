# Shared character assets · 07C.8

## Combat effects

Use `src/view/vfx.ts` to map a weapon, skill delivery or support result to a shared profile. Colors are RGB, duration is in seconds, direction adds clockwise radians to the source-to-target angle, and scale and opacity are multipliers. Feet and caster origins use ground coordinates. Body and launch use approximate offsets of 17 and 22 world pixels above the feet. These are presentation anchors. Mage and Priest use the transformed staff orb or wand sun when available.

`effects.ts` draws four reusable sword strokes and a single Phaser Graphics layer. At most 16 additional effects each draw up to six particles. The oldest slots are overwritten on overflow. A density downgrade, reduced-motion preference at field entry or `?vfx=low` limits this to six slots and skips particles, dust and recoil. Reactions reuse one record per spawn slot and one for the hero. The camera follows the ground shadow so a 0.16 s hit reaction moves only the artwork. Leaving the field destroys all five VFX objects. Generated stroke textures remain cached.

A swing uses the existing windup and impact deadlines. Arrows, bullets, knives, cards and magic bolts follow the original target. An interrupted shot may finish its short visual flight without a hit. Only confirmed impact events show damage, critical or support results. Guard is a defensive buff. Combat has no separate block or miss event. Zero damage is insufficient to infer either outcome.

## Ground and memory

The world uses one 96 × 32 radial gradient (12 KiB RGBA) for player, NPC and monster shadows. The scene draws a separate image at the ground position below targeting rings. Rank sets monster shadow size once. Offscreen and dead monsters hide their shadows and map changes destroy the corresponding images. Body bob, hit flash and lunges never move the shadow. The scene disables Rowan's shade layer and removes the old monster oval. The isolated Rowan preview and bag can still use the original shade.

The audit found that 07C.1 already queued HD images by active job. The renderer now limits frame lookup to the active pages too. On a job change it detaches all three HD sprites before removing inactive textures. Loader completion checks the current job again to discard late arrivals. This assumes one active world player. Add ownership tracking before sharing these pages with concurrent actors. Browser caches and decoder lifetime remain browser-controlled.

Decoded pixel estimates are 18 MiB for Beginner, 20 MiB for Knight or Hunter, 19 MiB for Clown and 18.75 MiB for Warrior, Mage, Priest, Craftsman or Cook, plus 3.20 MiB for the shared 1024 × 820 Rowan parts atlas. They exclude canvas buffers, GPU copies and temporary decode allocations. Rowan stays available for the Beginner sword and transitions to jobs without HD art. No future class images are preloaded.

## HD weapon setup

- The existing Knight right-hand blade and left-hand cosmetic shield keep their explicit per-cell pivots, angles and depth. Beginner keeps its approximate grip. Both paths use the same layout in the world and bag.
- For a new pack, give a cell a `weapon` attachment with a matching `profile`, sheet, frame, local primary pivot, x/y, clockwise angle in radians and front/back depth. Register the sheet in the outfit. The profile defaults to the equipped weapon family. Warrior sets `weapons: {sword:'greatsword'}` without changing the one-handed item rules.
- Supply anatomical `hands.right` and `hands.left` in body cell pixels, or use attachment x/y and optional `secondary` directly. Hand coordinates take precedence. Use `supportPivot` for the second contact in local weapon pixels. Greatsword and gun aim from the right hand toward the left when both contacts are available. Bow keeps the authored angle with the left hand on the grip and right hand drawing. Explicit hand rows are safest for asymmetric poses.
- Configure `profiles` in assets.ts. Offset is in cell pixels, rotation adds radians, scale multiplies the item visual scale, depth overrides the cell. Mirroring reverses horizontal offsets and rotation while retaining hand names. Missing or coincident support points retain the authored angle. A mismatch in spacing stays visible. The renderer never stretches a body or weapon to close it.
- In local Vite gameplay open `?anchors=1`. Cyan marks the foot and expected shadow bounds, yellow the primary pivot, pink the shield or support hand, and a white ring the projected second weapon contact when supplied. Compare the ring with the hand during movement and attacks. Rowan shows the two hand joints. The overlay is excluded from both builds.

## Final male first jobs · 07C.8

The active male HD packs are Beginner, Knight, Warrior, Mage, Priest, Clown, Craftsman, Hunter and Cook. Each of the three updated packs uses seven pages, a lazy 512 × 512 portrait, a shared foot at (128,244), world scale 0.218 and the existing shadow. All 229 supplied RGBA cells matched their atlas rectangles before processing. Each pack has 8 idle, 32 walk and 32 attack cells. East facings use the supplied reflected bodies and hand coordinates. Equipment mirrors separately and compensates for the painted angle.

- **Clown, ART-015.** Throwing Knives use three views. Hide the knife during release and recovery. Frame 2 supplies a body-space release point even with an empty hand. Trick Shot and Fan Throw use the existing knife effect. Encore stays a self buff. The magic card remains on the equipment page for future Gambler work. Existing Trick Cards retain their MATK rules and card effect without a new held card animation.
- **Cook, ART-016.** The pan uses the supplied 101 px height at 1× and tilts outward by 58° while carried. The heavy action uses authored attack angles. Basic contact, Pan Slap and Flambe reach frame 2 at impact. Hot Soup retains its healing event.
- **Hunter, ART-017.** Idle, walk and portrait match ART-014 byte for byte. The new attack uses aim, draw, release and recovery. The offline importer fits the supplied drawn bands and pouch to the second glove in five poses. The three reflected poses share those textures. Relaxed views return on release. This is frame animation with no runtime elastic simulation. The shared graphics pool draws a round pellet because no projectile sprite was supplied.

Clown and Hunter use the existing 26% windup and 58% release thresholds relative to impact. The release socket follows the body and recoil once, then the projectile tracks the original target. All jobs retain simulation timings. Missing motion cells use same-job HD fallback. Occluded hands with no annotated grip hide the weapon. Rear depth can obscure part of a weapon. Reflected outfits swap asymmetric details, including Hunter's retained quiver. Clown and Cook NW poses can change the visible hand. Review these transitions on physical devices.

### Owner-supplied archives and reproducibility

Run `node art/firstJobs.mjs <ART-015 directory> <ART-016 directory> <ART-017 directory>` from the repository root with ImageMagick convert installed. Extract both ART-017 parts together. The enclosed ART-014 archive matches the SHA-256 below. SHA-256 values for the four input ZIPs follow.

- ART-015 `8324a36b3fb5a00cff4ad94ccf80c22e7e7fd6af754ef8ae97579717a8ad3fd6`
- ART-016 `a96f52a9e3e1ef146af968672a4bf8366038ed3940b9bf9162e4a1e77f9fc6d2`
- ART-017 Part 1 `af6df7f9d18804cc9576fb8d5ad8702122d610fb182057de67dceea7f06bf8b3`
- ART-017 Part 2 `0cf66b01ac04f126820997650fd51d2eac05dc03060e3e3f8cca5e04e3c8521f`

## Craftsman and Hunter Male Lv.10 · 07C.7

The owner supplied both prototype packages. SHA-256 values for the original archives follow.

- ART-013_Craftsman_Male_Lv10_Asset_Package.zip `ddccd6097be51bce8679f465c694481605688f6d8d3caecbdeeaf136f36a2c84`
- ART-014_Hunter_Male_Lv10_Asset_Package.zip `0fb2efc0429f5eb0e41d77c4c9881c338dc9112348b3a87415d5e13da435ab35`

Decoded all PNGs and compared the 155 transparent RGBA exports byte for byte with their decoded atlas rectangles. Each pack has 8 idle, 32 walk and 32 attack cells. All 144 body cells end at y=244. The shared foot (128,244), 0.218 scale, idle breath and ground shadow match the earlier HD jobs. S, SW, W, NW and N use the original pages. SE, E and NE use the supplied reflected pages once. This reverses asymmetrical bags, quivers and hand roles. Some walking steps look similar.

Only the seven unchanged runtime atlas PNGs per job, a lazy 512² portrait and compact metadata from metadata/frames.json ship. The shared directionalPack reader indexes these and the existing caster packs. Missing equipment hides the weapon. Unarmed actions use HD idle. A missing stance can use another available pose of the same job. Each pack uses the existing active-job texture cleanup. The portrait adds 1 MiB decoded while displayed. Browser caches and GPU copies are extra.

### Craftsman · ART-013

craftsman.ts maps the starter hammer to face, oblique and edge views at 1.15×. Carry angles lean away from the head. Ready angles in craftsman.json clear the face and the north strike angles left toward the visible fist. The primary pivot slides up the shaft with projected grip spacing, capped at 34 local pixels. The head keeps its proportions. Some gloves are hidden or do not meet the rigid handle, especially overhead. A single rear layer for N, NW and NE can hide part of the weapon. Other directions draw in front.

Basic swings follow the shared melee clock. Hammer Drop, Forge Heat and Quake reuse the heavy poses with the existing skill impact and recovery deadlines. Forge Heat keeps its self buff. No separate buff pose is supplied.

### Archived Hunter · ART-014

ART-017 supersedes the old Hunter bow. The original attack pages, equipment with arrows and compact metadata are in `art/legacy-archer/` for future Archer work. The locomotion pages and portrait remain in hunter-v1. No Archer HD pack is registered.

## Priest Male Lv.10 · ART-012

- Supplied ART-012 Priest Male Lv.10 prototype based on ART-005. Runtime uses only the seven atlas PNGs, the 512² portrait on demand in the worn tab and compact rows from metadata/frames.json. No required image is missing. Verified all 75 individual exports against decoded atlas rectangles. No source sheets, separate duplicates or concept art ship.
- The shared caster pack reads S, SW, W, NW and N and the already mirrored SE, E and NE rows. No additional flip. Feet stay at (128,244) with the existing 0.218 world scale, idle breathing and four-cell walk. Casting follows the existing Mage clock and HD fallback order. The art's suggested millisecond timings do not override combat deadlines.
- The starter wand uses face, oblique and edge cells at scale 1, retaining the enlarged 77–78 px artwork. Grip (128,150) maps to each estimated hand. Carry, ready and recovery tilt 19° away from center to clear the face. Gather and release retain exported clockwise angles. Northern back_or_split uses back depth. There is no split hand mask. The sun center (128,108) precedes tip (128 or 129,90), then chest height if neither socket is usable or the wand is removed.
- Visible hands change in some walk and casting frames, including E/W strides and S/SW gathering. The wand can jump sides. Mirroring reverses the bag and handedness. Northern walk phases look similar and the robe or hair can partially hide the wand. Check these approximations on physical devices before art sign-off.

## Mage Male Lv.10 · ART-011

- Supplied ART-011 Mage Male Lv.10 prototype based on ART-004. Runtime contains only seven original atlas PNGs, the 512² portrait (1 MiB decoded on demand in the worn tab) and compact records from metadata/frames.json. Verified every one of the 75 rectangles against the decoded individual PNG, with all grips on visible pixels. No missing frames. The existing ground shadow follows the feet at (128,244) and body scale stays 0.218.
- Five original facings plus explicit SE/E/NE pages give eight idle, 32 walk and 32 cast cells. Never flip these again. Mirrored books, pouches and hands change sides. Northern source corrections are baked in. W/NW/N steps can look alike and rear costume details vary.
- Apprentice Staff uses the staff family and face, oblique or edge art. Preserve measured glove positions. Carry and return angles move the orb clear of the face, especially for SW/SE. Axial release scales to 82%. North-facing views draw behind the body, including back_or_split. Grip, handedness, occlusion and foreshortening are approximate with a single rigid layer. A missing equipment page or empty hand removes the staff. Missing actions prefer same-pack idle. Complete load failure can show the generic placeholder.
- Register compatible jobs in character/casting.ts only when their packs are ready. The four poses use ready, preparation at 26% and release at 58% of time to impact, then return after 35% of skill recovery. These fractions fit even Ember's 120 ms deadline. Slow frames can skip poses. A killing blow can clear execution, so the battle view retains the confirmed recovery deadline. No skill timing depends on the pose.
- Charge follows the equipped orb, then the bolt samples the rendered release socket once, including pivot, angle, scale and recoil. Fallback order is orb, wood tip, then 22 world pixels above the player. The cyan guide in development with ?anchors marks the launch socket. Reduced quality omits orbiting sparks. The same bounded pool handles charge, bolt and confirmed impacts. See [Mage skill presentation](SKILLS.md#mage-presentation--07c5) for element limitations.

## Warrior Male Lv.10 · ART-010

The supplied `ART-010_Warrior_Male_Lv10_Asset_Package.zip` has SHA-256 `071f069ea880ffaa782b95353f91cd28c6aba46a911d339f552a6c653cc81df5`. Only the seven unchanged atlas PNGs are in `public/characters/warrior-v1/`. All 75 decoded rectangles matched the individual exports. The compact `warrior.json` retains the names, rectangles and visual grip pairs from frames.json. Each page is at most 1280 pixels per side.

- `warrior.ts` indexes one idle, four walking and four attack poses per direction. S, SW, W, NW and N use 45 original cells. SE, E and NE use 27 pre-reflected cells directly. Their asymmetric shoulder armor and anatomical handedness switch sides. Do not flip these sprites or their grip coordinates again. The south idle pose doubles as the bag portrait.
- The greatsword uses face and oblique views for attacks and adds the narrow edge view for rear locomotion. Draw behind for N, NE and NW and in front otherwise. Anchor the guard at the visual primary grip and aim the 19 px grip axis toward the support hand. Wooden and iron swords retain scales 0.88 and 1.10 and their original one-handed gameplay rules. Unequipping hides the sword.
- For hidden north grips use (128,145). Below 13 px separation the projected hand vector is too short for reliable aiming. Use a fixed angle for those poses and the listed idle and wind-up corrections, including the obscured northern extension. Keep the body rigid. The hilt may overlap gloves, the second hand can miss the handle and rear blades may be partly obscured. Similar S/W/NW steps, silhouette shifts and occasional foot slide remain visible despite the common (128,244) anchor.
- Basic attacks use the shared clock. Quick Slash, Cross Blade and Rising Strike split wind-up at 45% and switch from contact to return after 35% of recovery. Only the existing combat events drive damage numbers and effects. Unarmed and unsupported motions hold HD idle. A missing weapon page hides the sword. The generic loading placeholder remains possible before usable body pages arrive or if loading fails.

## Knight Male Lv.10 · ART-002

The Game Director approved the supplied `ART-002_Knight_Male_Lv10_Asset_Package.zip` for prototype integration. Archive SHA-256 `42740722b43538f016b200adab099cb8e5ff9237f63100522406111fa74891fd`. The four PNGs under `public/characters/knight-v1/` are unchanged atlas exports. Keep the original package for source and reference material. No new artwork was produced.

- Decoded all 97 PNGs including 11 source images and two references. Verified 80 individual RGBA exports against their atlas rectangles byte for byte after decoding. All have transparent borders and opaque content. The 72 bodies end at Y=244 with nominal anchor (128,244). All supplied non-null hand and equipment pivots lie on visible pixels. No unusable body frames were found.
- `knight.json` retains names, rectangles, hand coordinates and pivots from `metadata/frames.json` in atlas order. Idle and equipment each use 2048 × 256. Walk and attack each use 2048 × 1024. `knight.ts` adapts all eight explicit facings, including the four attack poses per direction, to the shared clock. Directions, depth and shield views follow the package hints. Only the SW shield is mirrored. Blade rotation compensates for the diagonal exports. The edge-on sword remains available in the atlas.
- Occluded walking grips use estimated positions for E 01/03 and NE 03 (left), W 01/03 (right). Adjusted blade angles on E 00, W 02 and SW 02, and moved the shield outward on S contact. The flattened art has no finger masks. Some hands overlap hilts and the far blade may be mostly hidden, particularly when stepping west. NE/NW passing poses repeat similar silhouettes. Expect some foot slide, proportions changing between poses and abrupt wrist changes.
- Both wooden and iron swords use their current visual scales. No shield item exists. An independent cosmetic guard accompanies a compatible sword on Knight only. Removing the sword hides both. This adds no offhand slot contents, stats or save fields. The bag uses the same layer transforms and order at south idle.
- Unarmed attacks and skills hold directional HD idle. A missing idle page can use the first walking or attack pose. Missing equipment hides attachments. If every body page fails, world and portrait use the existing pixel hero, including when restoring outside town.
- Only the active job's HD images are queued. Changing job releases the previous HD textures. Knight requires 20 MiB decoded before GPU copies, in addition to the shared Rowan atlas. During a live promotion the pixel hero can appear until loading completes. Check memory, gait, attachment overlap and sustained AUTO on physical iPhone and iPad before wider production.


## What the renderer can reuse

The owner-supplied Beginner PNG/JSON pairs remain unchanged. The 40 idle/walk cells and 32 punch cells include hair, hands and clothing. Use them as complete bodies. Their timing, foot convention and contact phases can guide other jobs. Recoloring a flattened coat cannot reveal a covered hand or replace armor. Stop Beginner production here.

Rowan's original atlas still supplies articulated placeholders for jobs without HD packs, the development inspector and an independent sword with a grip pivot. The old starter definitions scaled that sword even for bows and staves. Only wooden and iron swords currently have compatible art. The bag and world use the same item lookup. Unsupported weapons and baked costume changes stay invisible on HD bodies. Stats and saves remain in the simulation.

## Pack contract

- Register a stable job ID in `bodies`, select pages in `outfit` and include versioned texture keys plus JSON in `sheets` in `src/character/renderer.ts`. Compatible jobs can reference one pack. Keep `BodyPack`, `Cell` and `Grip` in `assets.ts` as the source of truth. `beginner.ts` adapts the existing frame names once.
- Export untrimmed transparent 256 × 256 sRGB cells at 1×, Y down, feet (128,244), world scale 0.218, with Phaser frame rectangles and matching meta size/image. Keep pages at most 2048². The older articulated atlas below uses its own foot and 2× density.
- Index clips by motion, then S, SE, E, NE, N, NW, W, SW, then zero-based cell. Each cell names its sheet and frame. Idle uses one breathing pose, walk uses four cells across eight clock keys. Basic actions use four cells for preparation, extension, contact and recovery. Manual and Auto Farm share impact deadlines. Warrior uses the slash sequence for sword skills. Mage uses cast. Other HD skill poses hold idle. Damage never depends on playback.
- Optional grip coordinates are absolute cell pixels. Angle is clockwise radians from the weapon's exported orientation. Choose front or back per cell. For symmetric poses call `mirror(row, footX)` once for the opposite row. This flips the image and weapon, reflects X and negates angle. Supply explicit rows for asymmetric gear, writing or handedness. Beginner already contains all eight rows.
- Store an independent weapon in the parts atlas with a physical-pixel rectangle and local grip pivot. Set the item's `visual.part` and positive scale in `gear`. The existing weapon family selects the motion. Missing socket or art hides the layer. Missing motion uses facing idle, then south idle, then a same-facing punch stance. Loss of both HD pages uses the existing generic town pixel placeholder. Beginner never selects Rowan.
- Shared reactions use the combat effects above and retain the defeat fade during return travel. No separate reaction sheets, timers for combat, or new textures are required.

## Production batches

Minimum per distinct HD silhouette is eight idle cells, 32 walking cells and matching grip data. Five safe source directions reduce this to 25 painted cells. Add one four-cell attack per direction per incompatible grip for combat approval. A compatible advanced class can reuse all of this with zero additional body cells. Share timing and socket tracks only where hand positions match. A new flattened outfit needs its own painted poses.

| Motion | Weapon artwork to supply | Reuse |
| --- | --- | --- |
| punch | Empty hands, existing contacts | Beginner |
| slash | Separate sword or single dagger, grip and tip | Knight, Warrior and sword paths, Gambler dagger |
| heavy | Hammer head or pan bowl with handle and contact point | Craftsman, Cook and their paths |
| cast | Staff and wand with distinct lengths and spell origins | Mage, Priest and their paths |
| throw | Throwing blade or card fan, separate released piece | Clown, throwing Assassin, card Gambler |
| paired | Two dagger layers and independent grips | Dual dagger Assassin |
| draw | Slingshot, elastic and pellet for Hunter, bow and arrow for Archer | Hunter, Archer |
| fire | Gun, muzzle and support hand | Gunner |

1. Review one first-job silhouette and its most demanding grip at gameplay zoom. Keep editable body, back arm, front hand, hair, armor, offhand, wings and weapon layers. Export only the body composite and independent weapon needed now.
2. Mark feet, grips, occlusion and contacts on a common timeline. Test one sibling job and one advanced swap before multiplying costumes. Keep source, creator, license, versioned PNG and JSON together.
3. Check bounds and pivots, all turns, contact frames, portrait, missing pages, interrupted skills, reload and sustained Auto Farm. Run tests, strict typecheck and both builds. Verify on iPhone and iPad before bulk export.

Beginner limits include approximate grips, possible hand overlap, one rigid weapon with two depth positions and one shared parts page. Art for support hands, animated weapon pieces, tip-driven projectiles, armor coverage and distinct armed HD attacks still need production work. Unregistered jobs retain Rowan's existing strokes. The two Beginner HD pages cost 18 MiB decoded together before Rowan or GPU copies. Load by active outfit and release unused pages before adding volume. Do not preload every class.

---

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
