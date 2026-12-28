# Cards and Blacksmith crafting

In Greenleaf Meadow, independent rolls give Greenleaf Slime a 0.5% Slime Card drop, Horn Rabbit a 0.3% Rabbit Card drop and Meadow Wolf a 0.2% Wolf Card drop. These are the shipped rates in items.ts. The 0.05% Slime example in DESIGN is provisional. Manual pickup and Auto Loot use the same inventory.

In กระเป๋า select unlocked bag or worn equipment with an empty socket, then confirm an unlocked card. Any of the three cards fits any open socket, including rings and accessories. Gear has zero to three sockets. Each paid socket counts once per equipped instance. Repeated cards stack.

| Card | Effect |
| --- | --- |
| Slime | +5% MaxHP after flat bonuses |
| Rabbit | +5% ASPD alongside speed affixes |
| Wolf | +5 percentage points CRIT |

Comparisons include socket effects. In Silverhaven, Blacksmith returns a selected card for 5,000 Gold if it fits. Unlock the gear first. Storage transfers preserve sockets. The v7 loader ignores duplicate instance IDs across containers. Older gear without sockets gets no retroactive rolls.

## Craft a Refinement Stone

At Base Lv.5 or higher, open Blacksmith in Silverhaven. Check available and required quantities, then confirm one stone for five Slime Jelly, three Rabbit Horn and 180 Gold. Craftsman, Artisan and Demolitionist pay 162 Gold. This discount leaves shop prices, grade costs, refinement and combat skills unchanged. All careers retain shop and drop access.

Recipes in src/simulation/crafting.ts use the output item ID as the key. Only unlocked bag materials count. The staged inventory consumes inputs, allows pending recovery to fill empty cells, then tries an unlocked stack or free cell. Insufficient space cancels the whole operation. The game freezes simulation during the character write and publishes the draft once on success. No new save fields.

Existing armor tiers and accessories retain rarity, affixes, +0 through +15 refinement and Normal/G/DG/XG grades. There is no separate equipped-set bonus calculation in this version.

## Device checks

On iPhone and iPad Safari in landscape, scroll the smith with multiple sockets, cancel then confirm, tap rapidly, background during a write and reload. Check exact balances, full bags, locked materials, warehouse transfers and sustained Auto Farm pickup.
