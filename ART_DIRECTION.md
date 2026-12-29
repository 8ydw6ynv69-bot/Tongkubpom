# Fantasy Camp · 07A visual foundation

Static audit of main at `cf1de15`. The production plan below is proposed for owner review. No art, renderer, simulation or save changes ship in 07A. The design and roadmap live at the repository root. Keep the [existing export and inspection guide](docs/CHARACTERS.md) for reproducing Rowan.

## What survives the migration

| Current evidence | Reuse | Gap to close before volume production |
| --- | --- | --- |
| `art/novice.mjs`, `src/character/atlas.json` | Original vector masters, trimmed transparent parts, 24 frames in one 1024 × 820 PNG | One male Beginner. No second base or interchangeable costume library. |
| `src/character/manifest.ts`, `renderer.ts` | Validated frames, local pivots, cached Phaser images, directional draw stacks, optional omissions and fallback hero | One texture per manifest. Parts accept one or five views. Mirroring can reverse highlights and insignia. Independent asymmetric views and multiple pages need support. |
| `pose.ts`, `src/view/TownScene.ts` | Shared clock, retained facing, articulated limbs, chest and hand sockets. Basic attacks and skill strokes overlay idle/walk using combat time. | Right-hand sword motion cannot express a two-hand draw, paired strikes or casting grips. No dedicated hit, down or get-up clips. Check foot slide. |
| `src/simulation/equipment.ts`, `renderer.ts` | Loadout IDs, visual scale hints, appearance visibility and frame replacement, south-facing bag portrait | Equip scales sword and coat parts. A starter bow can still look like a sword. Default shield and feathers are cosmetic. World and portrait need the same item-to-art lookup and coverage rules. |
| `src/view/ground.ts`, `pixels.ts`, `props.ts`, `monsters.ts`, `src/simulation/maps.ts` | Generated ground, reusable scenery, foot sorting, proximity fade, field layouts and tints | Painted placeholders and shared field motifs need distinct landmarks. Per-area cached canvases can accumulate across travel. |
| `src/view/BattleView.ts`, `effects.ts` | Combat events, ten floating numbers and four pooled stroke images | Shared strokes lack weapon-specific release points and clear heal, guard and projectile silhouettes. |

## HD 2D anime chibi production plan

**Readability first.** Use the fixed angled overhead camera. Aim for 2.5 heads tall, large expressive eyes, compact hands and broad boots. Keep Rowan's amber hair, blue coat and red scarf as the color reference. Use a dark colored contour, two cel-shaded values and a small upper-left highlight. Reserve the brightest accents for faces, weapon tips and impacts. Judge silhouettes at minimum gameplay zoom before adding embroidery. Keep terrain lower contrast than actors and Thai labels.

### Character delivery contract

1. Draw male and female Beginner turnarounds on the same 256 × 256 logical grid. Pin both feet references to root (128, 228), Y down, scale 0.218. Preserve the 12 × 8 world footprint. Vary face, hair and tailoring while sharing shoulder, hip, wrist and wing attachment positions. Supply fit overrides only where the shared garment clips.
2. Review 16 views per outfit, two bases × S, SE, E, NE, N, NW, W, SW. Author S through N in that order for symmetric parts. Reflect NE/E/SE for NW/W/SW. Keep anatomical hands fixed. Flag one-sided marks, hair and weapon details for explicit west art before accepting them. Never flip the entire actor.
3. Deliver layered editable masters plus sRGB transparent PNG at 2 pixels per logical unit. Keep a two-unit gutter, linear filtering and a 2048 px maximum page edge. Export physical-pixel rectangles and local pivots as `[x,y,w,h,anchorX,anchorY]`. Version filename and texture key together. Track stable part ID, view, joint, layer, fit, coverage, creator, source and license per asset. Use original or properly licensed work only.
4. Validate every stack and anchor in the development `?character=1` preview. Inspect turns, paused contacts and isolated layers against light and dark backgrounds. Reject clipped tips, visible seams, drifting grips or reversed handedness. Retain the previous atlas and manifest as a rollback pair.

### Motion and equipment batches

| Batch | Deliverable and acceptance check |
| --- | --- |
| Locomotion | Keep six idle keys at 270 ms and eight walk keys at 88 ms. Check planted feet, stop facing and continuous phase on diagonal turns for both bases. |
| Action | Author anticipation, contact or release, and recovery poses per grip. Fit them to existing windup, impact and recovery events. Test basic, slash, cross, rising strike, throw, draw, fire, cast and guard. Cancel cleanly on interruption. Never trigger damage from animation. |
| Reaction | Plan two-key hit recoil, three-key fall with held down pose and three-key rise. Bind only to confirmed state changes. Recoil must preserve attack timing and ground position. |
| Wardrobe | Start with one helmet, chest, glove pair, boot pair and buckler. Hide covered hair, sleeves and shoes. Keep necklace and rings portrait/inventory-only initially. Check bare, mixed and full sets after swap and reload. |
| Wings | Split left/right feathers at chest sockets. Test folded idle and walking lift with cape and long hair. Behind torso south, nearer viewer north, roots hidden by head. Allow static wings at low quality. Check empty slot separately from cosmetic defaults. |

Resolve visuals from equipped item IDs first. Use [class data](docs/SKILLS.md) to group production, since advanced jobs can retain compatible gear. Provide a grip pivot, tip or muzzle marker and optional support-hand point for each family. Hide incompatible cosmetic offhands visually without touching inventory.

| Family | First production set and advanced reuse |
| --- | --- |
| Beginner, Knight, Warrior | Sword and buckler, guard and sweep. Reuse for Defender, Renegade, Swordmaster and Berserker with distinct trails. |
| Mage, Priest | Tall staff for Fire and Ice Wizards, short wand for Apostle and Templar. Separate spell origin from grip. |
| Clown | Throwing knives and card fan, paired daggers for Assassin, dagger and card release for Gambler. Test both Assassin loadouts. |
| Craftsman, Cook | Hammer for Artisan and Demolitionist, pan for Chef and Food Fighter. Keep heavy head and pan bowl readable in profile. |
| Hunter | Slingshot with elastic and pouch for Hunter, bow with string and arrow for Archer, gun with muzzle for Gunner. Check both hands through release. |

### Environment and effects

Start with a Silverhaven fountain, roof and tree beside the existing path, then a Greenleaf Meadow grass patch, portal, tree and slime. Paint seamless 256-world-unit ground patches at 2× with edge bleed. Export props separately at the same density with base-center pivots and explicit canopy fade bounds. Match existing paths, obstacle bases and portal centers against the collision overlay or coordinate data. Keep monster feet and HP bars aligned. Give each later field a landmark and foliage silhouette identifiable in grayscale.

Pack transparent 128 × 128 impact cells and 256 × 128 trails at physical resolution, four to six frames per burst. Use a tapered slash, directional projectile, expanding heal ring and angular guard crest. Align tips to sockets and impacts to target events. Preserve damage text and target markers above bursts. Drop secondary sparks first when the pool fills.

## Mobile acceptance budgets

These are proposed gates, not device measurements. `src/main.ts` starts at 2× backing resolution. TownScene samples at least 1.2 seconds and steps down once below 48 FPS to 1×. This preserves zoom but does not free atlas memory. Pose sampling defaults to 30 Hz with aura off.

- Target 60 FPS. Require p95 frame interval ≤ 33.3 ms after warm-up during five minutes of crowded AUTO combat. Record density changes, worst stall and device temperature symptoms. Keep input and impact cues responsive at 1×.
- Target ≤ 48 MiB resident decoded art including cached map pages, with ≤ 16 MiB for the active hero and gear and ≤ 4 MiB for effects. Count width × height × 4 per RGBA surface. Rowan costs about 3.2 MiB, each 1320 × 960 ground 4.8 MiB and a full 2048² page 16 MiB. Track canvas copies, GPU uploads and backing buffers separately. Measure travel peaks before adopting HD ground everywhere.
- Aim for ≤ 4 MiB compressed first-scene art. Load later sets by area or outfit, release unused pages after transitions and verify memory plateaus over ten round trips. Keep four concurrent strokes and ten numbers initially. Profile before increasing pools. Reduce wing motion and decorative layers before reducing pose frequency to 20 Hz.

## Future migration gates and pending playtests

1. **Baseline and approval.** Capture current preview, town and Meadow at zoom extremes. Record cold load, texture inventory and frame intervals on physical iPhone and iPad Safari. Get owner approval for both silhouettes before multiplying outfits.
2. **Vertical slice.** Compare both bases, one outfit, wings, sword and bow in eight directions. Require matching bag and world art, clean occlusion near houses and trees, and safe fallback with a blocked PNG or missing optional piece. Keep Rowan selectable for rollback.
3. **Class coverage.** Expand by grip family after the slice passes. Verify every job, advanced weapon swap, full bag, reload, both skill bars, interrupted attacks, ranged pursuit and chain timing under manual and AUTO control. Compare impact times and saved state with baseline.
4. **World rollout.** Replace one area at a time. Repeat portal travel, crowded fights, landscape safe-area and joystick checks, background/resume saves and thermal tests. Record OS, device, zoom, density, timings and screenshots. Revert the affected pack on regression.

All physical checks remain open. The 06G Chromium emulation in [PROGRESS.md](PROGRESS.md) does not establish Safari performance. Solo survival, SP economy and EXP/hour comparisons also remain pending. Stop at 07A. No 07B implementation is authorized here.

## 07F.2 · Classic HD Hybrid

Greenleaf alone previews an original cheerful 45° farming field with broad open lanes, warm trails, soft shadows and rounded crowns. Follow the [world production guide](docs/WORLD_ASSETS.md). Check readability behind foliage at gameplay zoom. Await Game Owner review before extending the treatment.
