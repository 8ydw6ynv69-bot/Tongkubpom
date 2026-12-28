# Accessories · 07D.2 · Part 1

## Player guide

Open กระเป๋า → อุปกรณ์ to compare and equip. In สวมอยู่ tap Accessory to inspect or remove, and ซ่อนเครื่องประดับ to toggle the world and bag visuals. All classes share one position. Stop AUTO and leave combat to change gear. Hiding never changes the loadout or pet.

| Item | Base Lv. | Normal +0 flat bonuses | Independent 1% drop |
|---|---:|---|---|
| Night Bat Wings | 20 | ASPD +0.04 attacks/s | Quartz Bat · Crystal Cavern |
| Spirit Fox Tail | 30 | FLEE +6, CRIT +1 percentage point | Sun Jackal · Sunscar Desert |
| Shadow Ninja Necklace | 40 | ATK +4, MATK +4, ASPD +0.02 attacks/s | Rime Wolf · Frostpeak Mountains |

FLEE is informational under the existing combat rules. MATK benefits actions using magic power. No flight, movement, pet, combat formula or currency changes.

## Implementation and QA

Before this phase, wings and necklace were empty equipment positions. The older Rowan model had decorative wing and scarf layers. The game now labels the existing v7 `wings` key Accessory. No gear targets `necklace`. Its grid cell controls visibility. Optional inventory boolean `hideAccessory` defaults to false and only true is serialized. Old decorative layers yield to equipped accessories. All ownership, swap, recovery, warehouse and pet checks remain in the shared pipeline.

Tune `gear` in src/simulation/equipment.ts and `accessoryDrops` in items.ts. Each instance uses the existing rarity roll, ring affix pool, sockets and forge costs. Each grade adds 0/10/20/35% to eligible base stats (ASPD, FLEE, ATK and MATK here). Refinement +0…+15 adds the existing 0…150% to the primary stat only, respectively ASPD, FLEE and ATK. Flat CRIT and rolled options stay independent. The smith previews the primary stat. Use GM TEST on the isolated GM build, set Base Lv.40, grant the kit (12 free cells) or select the individual item and choose rarity, grade, refinement and sockets. No GM panel in production.

## Art Studio handoff

Part 1 uses original temporary paths in src/character/accessories.ts. No external art or HD textures were added. Each style uses one cached 256 × 160 canvas with a local pivot at (128,80). The portrait shares the same geometry and S placement. The world uses the pose update rate and wingMotion factor. One independent layer follows the actor during idle, stride, attack, cast and AUTO. A missing HD sheet uses the existing fallback with conservative back placement.

For future authored packs, deliver transparent sRGB RGBA PNGs on a consistent 256 × 256 character guide, one lossless frame per view or a packed atlas with frame rectangles, original sizes, trim offsets and untrimmed pivot coordinates. No body, weapon, shadow, background, matte or baked glow. Leave transparent padding at the motion extremes. Supply a contact sheet, source/license record, stable style ID and anchor. Use the character foot as origin, +x right and +y down. Start from upperBack (0,-113), rearHip (0,-68) or neck (0,-126) in unscaled units. Register per-view x/y offsets, scale, angle in radians, visibility, local flip and depth. Check each body pack against its foot pivot.

| Type | Minimum source art | Pivot and motion |
|---|---|---|
| Wings | One neutral paired silhouette or two separable halves per source view | Upper back at spine or inner roots. Allow ±24% vertical stretch over 1.2 s. Keep tips clear of the face. |
| Tail | One complete silhouette per source view | Root at rear hip. Allow ±0.14 rad over 2 s. Keep the base fixed. |
| Necklace | One chain and pendant per visible source view | Midpoint of clasp. Static. Supply S, SE, E and explicit hidden NE/N entries for a front-only design. |

Supply S, SE, E, NE, N for wings and tails. Validate all eight runtime views including NW, W, SW. Mirror only symmetric designs around their own pivot and reverse x offsets and rotation. Supply explicit opposing views for lettering, directional light, handed ornaments, asymmetrical clasps or silhouette conflicts. Never flip the actor or weapon to reflect an accessory. A single neutral frame suffices for procedural motion. For animated replacements include an idle key, frame timing, loop period and stable roots across keys.

Draw rear accessories behind the body for front and side views. In rear views a surface layer can follow the body, with large shapes moved behind the stack when a rear weapon or shield needs priority. Pendants sit over the torso below the face and behind foreground equipment. Hide the pendant toward the rear. Inspect weapon grips, shields, casts and attacks in all views. For flattened HD cells, anchors approximate the torso. Physical iPhone and iPad Safari review is pending.

## Planned only

Lv.10 Mystic Feather, Lv.30 Feather Wings, Lv.40 Flame Tail, Lv.50 Celestial Wings and Lv.60 Ancient Dragon Wings have no item definitions, drops or assets in Part 1.
