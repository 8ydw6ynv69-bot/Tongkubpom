# Classic HD world delivery · 07F.2

Greenleaf was the first visual pilot. Its seeded Canvas brushes in src/view/greenleaf.ts are original project work. Silverhaven uses the dedicated ART-021F delivery below. Hold other conversions for owner approval.

## Coordinates and painting

Paint orthographic, looking down 45°, north up, with soft upper-left sunlight. Do not rotate the grid or foreshorten the entire canvas. The walkable rectangle spans (-456,-276) through (456,308), before obstacles. Ground canvas is 1320 × 960 with world (0,0) at (660,480). At 100% zoom one logical unit is one CSS pixel. Check at gameplay scale against the existing HD hero, roughly one body height below the crown. Keep value contrast low behind names and combat. Use broad brush shapes, rounded silhouettes, bright natural greens and warm paths. No baked actors, loot, labels, portal effects or dark cast shadows.

## Delivery without TypeScript edits

Place an original sRGB RGBA PNG under public/world/ and register the map ID in src/view/world.json. Rebuild with Vite. Use lowercase snake_case and versioned filenames, e.g. greenleaf_meadow_v01.png. Record artist, license and revision in the delivery notes. One page per active map, up to 2048 × 2048 (16 MiB decoded maximum). Maps may reference the same page. No rotation, trimming or premultiplied exports. Leave 2 px extruded gutters outside each rectangle and transparent padding inside silhouettes. Check edge colors over light and dark backgrounds.

Example placement contract for a 2048 square sheet, not a shipped pack

```json
{
  "greenleaf_meadow": {
    "file": "greenleaf_meadow_v01.png",
    "tile": [4,4],
    "overlay": [4,268],
    "props": {"tree":[268,4]},
    "details": [
      {"rect":[440,4,64,48],"at":[-286,-100],"layer":"feet"},
      {"rect":[520,4,96,48],"at":[360,200],"layer":"back","count":4}
    ]
  }
}
```

- All source pairs are top-left PNG pixels. Fields after file are optional. Missing pages retain procedural art. Test a missing file and rapid travel before release.
- Tile is a seamless 256 × 256 sample repeated at 128 × 128 world units from canvas top left. Check a 3 × 3 repeat on both axes. Use for grass, dirt, stone, sand, snow or lava. Supply a 1320 × 960 overlay at 1× for all roads, transitions and perimeter forest. It composites over the tile or existing ground. A full opaque overlay can replace both. A tile covers all previous paint, so restore landmarks and sanctuary markers in the overlay. Feather edges over 4–8 world units with irregular tufts, pebbles or cracks. No hard seams at intersections.
- Props replace every matching kind in place. Export at 2×. Ground origin is horizontally centered at the listed Y from the top. Preserve footprint, existing base depth and silhouette clearance. Leave shadow space clear. Greenleaf uses runtime soft shadows. For other maps replacing opaque ground, include only subtle contact shading where existing ground paint is covered.
- Details use [left,top,width,height] at 2× and world [x,y] at bottom center. Use 32 × 24 for flowers, 64 × 48 for rocks/bushes, 96 × 48 for ripples. Optional count 1–8 selects a contiguous horizontal strip at 5 fps, identical frame boxes with padding inside. Low density, low VFX or reduced motion at entry selects frame one. Keep animated details sparse.
- Ground depth −1000, back −900 (water, paths, petals), shadow −700, feet at world Y (actors and props), front 350 (outer border only). Keep front clear of all playable space. Details never create collision. Do not imply blocked routes, cover portal landings or move gameplay objects. Compare against src/simulation/maps.ts and town.ts.

## Prop export table

| Kind | PNG frame px | Anchor Y px |
|---|---:|---:|
| tree | 160 × 196 | 172 |
| inn, guild | 304 × 292 each | 224 |
| fountain | 196 × 212 | 156 |
| stall | 172 × 140 | 104 |
| banner | 64 × 136 | 120 |
| lamp | 44 × 136 | 120 |
| crate | 48 × 48 | 28 |
| flowers | 96 × 52 | 36 |
| fence | 120 × 56 | 40 |

## Inventory by map

**Greenleaf Meadow** — one grass repeat, one dirt overlay with east–west trail through (±407,14), winding north–south branch, stone markers at (-252,-42) and (-252,62), forest fringe and soft transitions. One rounded tree shared by 27 bases. Deliver two small shrubs, two rock clusters, white and pink flower clusters and grass tufts as details. Keep entrance (-320,14) and open farming lanes clear. Match the existing bends in greenleaf.ts.

### ART-021G · Silverhaven HD

The owner supplied `ART-021F_Silverhaven_Integration.zip` for this integration. The archive provides no separate artist or license credit. Verified its SHA256SUMS. The original town.webp ships unchanged as `public/world/silverhaven_021f.webp` (SHA-256 `08704c741ad4b0ea26f67ecfbc4af9a7dfd0b61412d6a81c169a8003055af15c`). Layout, collision and frame data live in `src/silverhaven/`. The individual PNG alternatives are excluded.

Silverhaven replaces the earlier prop table and town dimensions. Subtract (640,503) from source coordinates to center the fountain collision at (0,−60). Spawn (0,14), the Greenleaf crystal (144,12), return landing (78,12) and NPC positions stay fixed. Camera follow and zoom use the existing settings within the painted bounds. All four signed roads end at the supplied movement limits. Only the crystal triggers travel.

The simulation tests feet directly against the two permitted regions, inclusive rectangles and fountain ellipse. The visibility graph checks continuous segments and uses the supplied grid for regression tests. The view caches roads and shadows on one 1280 × 880 canvas (4.3 MiB raw RGBA) and shares one 2048 × 907 atlas (7.1 MiB decoded) among culled sprites. Both are released on departure. Procedural props and flat road fills remain available if decoding fails. Check the blue canopy edge wear and foreground fades during device review.

### Remaining fields

| Future region | Base and transition overlay | Tree slot and detail inventory |
|---|---|---|
| Whisperwood Forest | moss, shaded loam trail | broadleaf, ferns, mushrooms, fallen leaves |
| Crystal Cavern | stone, gravel seams | crystal spire, shards, pool ripples |
| Sunscar Desert | sand, packed trail | palm, sandstone, dune grass |
| Frostpeak Mountains | snow, exposed rock | snow pine, drifts, ice chips |
| Dragon's Abyss | basalt, lava fissures | charred trunk, slag, ember strip |

For these five fields, paint the final color into the replacement tile/overlay with the existing field tint in mind. Test every shared tree base, including paired bases, before approval. Verify zoom, silhouettes behind crowns, mount clearance and sustained travel on physical iPhone and iPad.

## ART-022E · Greenleaf HD (supersedes pilot)

Owner-supplied ART-022 Greenleaf Meadow source package, approved concept A.
Run python art/022e/pack.py /path/to/source with Pillow. B supplies grass
and sand, D supplies water, crossings, flora and landmarks. C duplicates
these motifs. The packer remaps alpha, isolates silhouettes and checks both
mirrored tile axes. Phaser Canvas uses two transparent pixels inside sprite
frames and two outside instead of extrusion because tiles are sampled from
the interior and sprites use alpha. Only the active field retains the 1536×818
WebP page and a 1960×1208 ground canvas (about 13.8 MiB raw combined before
browser overhead). The ground is painted once per decode. Scenery is culled
per camera and sorted at its base. Mobile Safari memory still needs device QA.
