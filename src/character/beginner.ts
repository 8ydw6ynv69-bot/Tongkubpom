import type { Actor } from '../simulation/entities.ts'
export { default as punch } from './beginner_punch.json' with { type: 'json' }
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

export function hdFrame(facing:Facing,state:State,frame:number,action:HDAction='locomotion') {
  if (typeof action==='number') return 'punch_'+facing+'_'+action
  if (action!=='locomotion') return facing+'_idle'
  // Share the eight-key pose clock so turning never restarts the stride.
  return state==='idle' ? facing+'_idle' : facing+'_walk_'+Math.floor(frame/2)
}

export const punchKey = 'beginner-male-punch'
export type HDAction = 'locomotion' | 'idle' | 0 | 1 | 2 | 3

// Both manual and AUTO set the same impact and next-swing deadlines (seconds).
export function hdAction(player:Actor|undefined, now:number, skill:boolean):HDAction {
  if (!player) return 'locomotion'
  if (skill || !player.alive) return 'idle'
  const {impactAt,readyAt,stats} = player
  if (impactAt !== null) {
    const remaining = (impactAt-now)/stats.impact
    return remaining > .6 ? 0 : remaining > .2 ? 1 : 2
  }
  const sinceImpact = now - (readyAt - 1/stats.aspd + stats.impact)
  if (readyAt > 0 && sinceImpact >= -1e-6 && now < readyAt) {
    if (sinceImpact < .05) return 2
    if (sinceImpact < .15) return 3
  }
  return player.state==='attack' ? 'idle' : 'locomotion'
}
