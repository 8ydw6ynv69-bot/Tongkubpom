# Mounts · 07D.3

Open กระเป๋า → พาหนะ. Exchange ten unlocked Slime Jelly from Greenleaf Slimes for กระต่ายเพลิงอรุณ (Ember Hare). GM builds also offer GM · รับพาหนะ here. Acquisition selects the new mount. All careers can summon at Base Lv.1. Dismiss in the same window. The mount uses no gear or pet slot.

## Rules

- Definitions in src/simulation/mounts.ts set the permanent ID, name, level, speed percentage and exchange cost. The current art supports one species.
- Optional v7 mounts data contains version 1, unique known owned IDs, one owned selection and an Auto Farm preference. Old saves start empty. Reload, defeat, portal travel and GM warps leave the rider on foot.
- Walking speed changes from 88 to 118.8 world units/s. One factor applies after the time cap to joystick, keyboard and planned movement. The feet, planner, collision steps and combat stats stay unchanged.
- Approaches may ride. Skill commitment, basic swings, incoming swings and impacts dismount. The usual combat lock blocks summoning.
- Auto Farm is opt-in here. A destination at least 180 units away qualifies outside combat. Dismissal suppresses another summon until AUTO stops or remaining distance falls below 100 units (including no destination). Short trips can finish on foot. No automatic dismissal merely for reaching a waypoint.

## Art handoff

The original procedural hare in src/view/MountView.ts mirrors for westward travel, hops and shares the player shadow. The intact idle rider stands 16 units above ground. This temporary side view has no seated legs, reins or front occlusion. Long accessories may intersect ears. The follower keeps its independent position.

Future HD packs should use the stable mount ID, a versioned JSON manifest and transparent trimmed PNG atlas. Specify source scale, untrimmed frame size, trim offsets and frame durations in ms. Supply idle and ground travel loops for S, SE, E, NE, N, NW, W and SW. Name frames by ID/direction/action/layer/index. For each frame give pixel coordinates from untrimmed top left for ground center and saddle, plus optional rein contacts. Place rear layer, intact rider with its own equipment anchors, then front layer around that saddle. Keep shadow separate and collision at ground center. Provide a seated rider pose per supported rig before replacing idle. Check loops, seams, hidden accessories, pets and large wings at both zoom limits. Load only the selected pack and record author and license. No HD art ships in this phase.
