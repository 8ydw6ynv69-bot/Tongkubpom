import atlas from './beginner.json' with { type: 'json' }
import type { Facing, State } from './manifest.ts'
import type { Loadout } from '../simulation/equipment.ts'

export const hdKey = 'beginner-male-07b2'
export const hdFoot = [128,244] as const
export { atlas }

// The prototype bakes in the outfit. Keep articulated gear on the layered renderer.
export function bareOutfit(worn:Loadout) {
  return !worn.mainHand && !worn.offHand && !worn.chest
}

export function hdFrame(facing:Facing,state:State,frame:number) {
  // Share the eight-key pose clock so turning never restarts the stride.
  return state==='idle' ? facing+'_idle' : facing+'_walk_'+Math.floor(frame/2)
}
