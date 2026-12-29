# Classic HD world delivery · 07F.2

Greenleaf is the only visual pilot. Its seeded Canvas brushes in src/view/greenleaf.ts are original project work. No external textures ship. Hold all further map art until Game Owner approval.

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

**Silverhaven** — one grass repeat, one cobble plaza and lane overlay including perimeter planting. Deliver one of every prop in the table. Center fountain at (0,-60), red inn at (-181,-72), blue guild at (181,-72), market stalls at (176,112) and (-344,105). Reuse building kinds at satellite locations. Keep spawn (0,14), east gate (144,12), NPCs and signage clear. Check the existing fountain glint before adding a four-frame back-layer water strip.

| Future region | Base and transition overlay | Tree slot and detail inventory |
|---|---|---|
| Whisperwood Forest | moss, shaded loam trail | broadleaf, ferns, mushrooms, fallen leaves |
| Crystal Cavern | stone, gravel seams | crystal spire, shards, pool ripples |
| Sunscar Desert | sand, packed trail | palm, sandstone, dune grass |
| Frostpeak Mountains | snow, exposed rock | snow pine, drifts, ice chips |
| Dragon's Abyss | basalt, lava fissures | charred trunk, slag, ember strip |

For these five fields, paint the final color into the replacement tile/overlay with the existing field tint in mind. Test every shared tree base, including paired bases, before approval. Verify zoom, silhouettes behind crowns, mount clearance and sustained travel on physical iPhone and iPad.
