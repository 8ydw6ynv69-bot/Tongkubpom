# Monster assets · Phase 07E.1

No ART-019 files have shipped. The production registry is empty. Current visuals are the original procedural miniatures from `src/view/monsters.ts`. The automated tests use synthetic rectangle metadata. Local browser checks temporarily sampled an existing character PNG in memory.

## Identity audit

The six fields contain **36 distinct IDs including six bosses**. Each field has three normals, one elite, one rare and one boss. Silverhaven has none. The proposed 36 plus six delivery would exceed this roster by six if each asset represented a different species. Hold any unmatched art for owner mapping. Never derive IDs from filenames, display names, shapes, spawn serials or roster indices. Keep elite and rare identities separate even when their placeholder silhouettes match.

The table uses `simulation/bestiary.ts` for membership and `simulation/entities.ts` for effective stats, including the level 3 slime override. All attacks currently use physical ATK against DEF. Range is in world pixels and impact is in seconds after swing. Passive units never retaliate. Aggressive units acquire nearby players. Retaliatory units engage when hit. Preserve the boss warning circle during windup.

### ART-019A · Greenleaf Meadow · `greenleaf_meadow`

| Species ID | Lv | Rank | Behavior | Range | Impact | Current shape | Cell px |
|---|---:|---|---|---:|---:|---|---:|
| `greenleaf_slime` | 3 | normal | passive | 24 | 0.35 | greenleaf_slime | 256 |
| `horn_rabbit` | 5 | normal | retaliatory | 29 | 0.28 | horn_rabbit | 256 |
| `meadow_wolf` | 8 | normal | aggressive | 32 | 0.31 | meadow_wolf | 256 |
| `elite_meadow_wolf` | 9 | elite | retaliatory | 32 | 0.32 | meadow_wolf | 256 |
| `rare_horn_rabbit` | 7 | rare | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `briar_king` | 10 | boss | retaliatory | 68 | 1.25 | meadow_wolf | 512 |

### ART-019B · Whisperwood Forest · `whisperwood_forest`

| Species ID | Lv | Rank | Behavior | Range | Impact | Current shape | Cell px |
|---|---:|---|---|---:|---:|---|---:|
| `moss_blob` | 12 | normal | retaliatory | 32 | 0.32 | greenleaf_slime | 256 |
| `fern_hare` | 15 | normal | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `thorn_fox` | 18 | normal | aggressive | 32 | 0.32 | meadow_wolf | 256 |
| `elite_thorn_fox` | 19 | elite | retaliatory | 32 | 0.32 | meadow_wolf | 256 |
| `rare_fern_hare` | 17 | rare | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `elder_treant` | 20 | boss | retaliatory | 68 | 1.25 | meadow_wolf | 512 |

### ART-019C · Crystal Cavern · `crystal_cavern`

| Species ID | Lv | Rank | Behavior | Range | Impact | Current shape | Cell px |
|---|---:|---|---|---:|---:|---|---:|
| `opal_ooze` | 22 | normal | retaliatory | 32 | 0.32 | greenleaf_slime | 256 |
| `quartz_bat` | 25 | normal | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `shard_hound` | 28 | normal | aggressive | 32 | 0.32 | meadow_wolf | 256 |
| `elite_shard_hound` | 29 | elite | retaliatory | 32 | 0.32 | meadow_wolf | 256 |
| `rare_quartz_bat` | 27 | rare | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `prism_guardian` | 30 | boss | retaliatory | 68 | 1.25 | meadow_wolf | 512 |

### ART-019D · Sunscar Desert · `sunscar_desert`

| Species ID | Lv | Rank | Behavior | Range | Impact | Current shape | Cell px |
|---|---:|---|---|---:|---:|---|---:|
| `sand_mote` | 32 | normal | retaliatory | 32 | 0.32 | greenleaf_slime | 256 |
| `dune_rat` | 35 | normal | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `sun_jackal` | 38 | normal | aggressive | 32 | 0.32 | meadow_wolf | 256 |
| `elite_sun_jackal` | 39 | elite | retaliatory | 32 | 0.32 | meadow_wolf | 256 |
| `rare_dune_rat` | 37 | rare | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `scarab_queen` | 40 | boss | retaliatory | 68 | 1.25 | meadow_wolf | 512 |

### ART-019E · Frostpeak Mountains · `frostpeak_mountains`

| Species ID | Lv | Rank | Behavior | Range | Impact | Current shape | Cell px |
|---|---:|---|---|---:|---:|---|---:|
| `snow_wisp` | 42 | normal | retaliatory | 32 | 0.32 | greenleaf_slime | 256 |
| `ice_hare` | 45 | normal | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `rime_wolf` | 48 | normal | aggressive | 32 | 0.32 | meadow_wolf | 256 |
| `elite_rime_wolf` | 49 | elite | retaliatory | 32 | 0.32 | meadow_wolf | 256 |
| `rare_ice_hare` | 47 | rare | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `glacier_titan` | 50 | boss | retaliatory | 68 | 1.25 | meadow_wolf | 512 |

### ART-019F · Dragon's Abyss · `dragons_abyss`

| Species ID | Lv | Rank | Behavior | Range | Impact | Current shape | Cell px |
|---|---:|---|---|---:|---:|---|---:|
| `ash_spirit` | 52 | normal | retaliatory | 32 | 0.32 | greenleaf_slime | 256 |
| `ember_imp` | 55 | normal | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `lava_drake` | 58 | normal | aggressive | 32 | 0.32 | meadow_wolf | 256 |
| `elite_lava_drake` | 59 | elite | retaliatory | 32 | 0.32 | meadow_wolf | 256 |
| `rare_ember_imp` | 57 | rare | retaliatory | 32 | 0.32 | horn_rabbit | 256 |
| `abyss_dragon` | 60 | boss | retaliatory | 68 | 1.25 | meadow_wolf | 512 |

## ART-019 handoff

1. Supply the regional batch, exact species mapping, revision, provenance, source archive checksum, transparent sRGB PNG pages and Phaser JSON Hash per page. Keep pages at or below 2048² where possible. Use 1× untrimmed, unrotated square cells with transparent padding. The table gives default sides. Large creatures can use 512 px. Bosses require 512 px. Keep shadows separate and provide distinct rank cues in HD art.
2. Include a shared ground point in cell pixels measured from top left, Y down. Specify world pixels per source pixel, shadow width in world pixels and optional positive lift above ground. Check apparent size against the hero, target ring, original touch area and surrounding trees. Large cells need their own scale review.
3. Provide idle, move, attack and death frame lists and FPS. Author S, SE, E, NE, N. SW, W, NW reflect the opposite row around the foot. Include explicit asymmetric rows wherever needed. Death can reuse a row by mapping each missing facing to an authored or mirrored direction in one step. Explicit rows always win.
4. Supply a zero-based attack contact index valid in every row and optional per-row projectile release point in cell pixels. The windup fits the existing impact interval. Recovery advances at attack FPS from contact. The exported `releasePoint` converts the socket using the rendered image position, scale and reflection. No current monster fires a projectile. No projectile gameplay is added.

## Registration after receipt

Use the exported `MonsterPack` type in `src/view/monsterAssets.ts`. Import compact atlas JSON into the registration module. Serve versioned PNGs from public paths and bump the revision and URLs together. Each page pairs `png` with `atlas.frames`, a dictionary of unique names across the pack. Each entry has a `frame` rectangle with integer x, y, w, h. Use the same species ID for the pack and its roster entry. Texture keys are scoped by ID, revision and page index.

- Set `size`, `foot` as [x,y], `scale`, `shadow`, optional `lift`, and `motion` as walk, bounce, fly, hover or crawl. Crawling relies on authored movement. Low quality suppresses extra oscillation and recoil while preserving lift and hit flashes.
- Each clip has `fps` and `rows` keyed by facing. Each row has ordered `frames` names and optional `release` as [x,y]. Add `attack.contact` and optional `death.reuse`. See the isolated fixture in `tests/monsterAssets.test.mjs` for the exact structure.
- Validate with strict `registry(packs)` in tests, check decoded rectangles against originals, then add approved packs to the registered list. Runtime skips invalid metadata and keeps procedural visuals until every page for that species succeeds. Failed loads retry on the next map visit.
- Battle slots request each species once, including later GM spawns. Identical instances share textures and precomputed rows. The loader decodes one page at a time. Travel destroys images before removing owned textures, aborts requests and ignores late decodes. The shared shadow and character pages remain independent. The renderer sorts by ground Y and samples combat time. Death starts only on a death event, so re-entering a field during a cooldown cannot replay it.

## Mobile acceptance

Budget decoded RGBA as width × height × 4 bytes per page. A full 2048² page costs 16 MiB before extra browser copies. Sum all six packs, active player pages and scene buffers on each field. Prefer tightly packed pages and reviewed death reuse. Measure on physical iPhone and iPad Safari with normal and reduced effects, rapid travel and backgrounding, repeated boss kills, Auto Farm, accessories, pet and mount changes. Check directional contact, feet, release sockets, shadows, HP labels, memory after return, heat and sustained frame pacing. No real ART-019 budget has been measured.

## ART-024A · Pipiyo and Monster Scale Standard v1.0

The six natural rosters contain 36 unique species and no chicken. Summon
pipiyo from GM TEST in a field. It uses the tier-zero first profile and
generic field drops for testing, outside natural spawns and default Auto
Farm targets. The existing IDs, quests and drop tables are unchanged.

Source supplied by owner, ART-024A_Pipiyo_Prototype.zip SHA-256
7f1919944ea80ef5b6c4715274dae87ef11d0fc1eabc559f24d46485747318db.
Run python art/024a/clean.py PATH_TO_EXTRACTED_ZIP with Pillow, NumPy and
SciPy. The 24 untrimmed cells share one 1536×1024 PNG (6 MiB decoded).
One three-quarter family approximates N and S. West facings mirror east.
Attack contact uses the low peck at frame 3. Chirps use original Web Audio
sweeps with a shared 450 ms budget. Feather count is capped at 16.

Use the 224 px idle beginner at 0.218 as the reference. The three common
slots are small (40%), normal (60%) and large (82%). Rare uses 90% and
elite 115%. Regional bosses use mini boss (155%) except the final Abyss
Dragon, assigned world boss (235%). These are visual roles only. Runtime
selection retains a minimum touch radius. New packs should measure the
opaque idle body and divide monsterHeight(id) by that source height.
