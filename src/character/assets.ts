import type { Actor } from '../simulation/entities.ts'
import { gear, type Loadout } from '../simulation/equipment.ts'
import type { Facing, State } from './manifest.ts'

export const attacks = {
  sword:'slash', dagger:'slash', dual_daggers:'paired', hammer:'heavy', pan:'heavy',
  staff:'cast', wand:'cast', cards:'throw', throwing:'throw', bow:'draw', gun:'fire',
} as const

type Motion = State | 'skill' | 'punch' | typeof attacks[keyof typeof attacks]
export interface Grip {
  x:number
  y:number
  angle:number
  depth:'front'|'back'
}
export interface Attachment extends Grip {
  sheet:string
  frame:string
  pivot:readonly number[]
  mirror?:boolean
}
export interface Cell {
  sheet:string
  frame:string
  grip?:Grip
  sword?:Attachment
  shield?:Attachment
  flip?:boolean
}
export interface BodyPack {
  foot:readonly [number,number]
  clips:Partial<Record<Motion,Partial<Record<Facing,readonly Cell[]>>>>
}

// Explicit rows win. Reflect the entire socket transform about the foot once at setup.
export function mirror(row:readonly Cell[],footX:number):Cell[] {
  const reflect=(part:Attachment)=>({...part,x:2*footX-part.x,angle:-part.angle,mirror:!part.mirror})
  return row.map(({grip,flip,...cell})=>({...cell,flip:!flip,
    ...(cell.sword && {sword:reflect(cell.sword)}),
    ...(cell.shield && {shield:reflect(cell.shield)}),
    grip:grip && {...grip,x:2*footX-grip.x,angle:-grip.angle}}))
}

export function weaponFor(worn:Loadout) {
  const item=worn.mainHand && gear[worn.mainHand.id]
  if(!item)return {motion:'punch' as const}
  const family=item.weapon as keyof typeof attacks
  return {
    motion:attacks[family],
    visual:item.visual,
  }
}

export type Action = 'locomotion'|'idle'|'skill'|0|1|2|3
export function bodyCell(pack:BodyPack, facing:Facing, state:State, frame:number,
  action:Action, attack:Motion|undefined, available:(cell:Cell)=>boolean) {
  const motion=typeof action==='number'?attack:action==='locomotion'?state:action
  const index=typeof action==='number'?action:motion==='walk'?Math.floor(frame/2):0
  const requested=motion && pack.clips[motion]?.[facing]?.[index]
  if(requested && available(requested))return requested
  const idle=pack.clips.idle?.[facing]?.[0]
  if(idle && available(idle))return idle
  const south=pack.clips.idle?.S?.[0]
  if(south && available(south))return south
  // Keep a same-body stance even if the entire locomotion page failed.
  for(const motion of ['punch','walk','slash'] as const){
    const stance=pack.clips[motion]?.[facing]?.[0]
    if(stance && available(stance))return stance
  }
}

// Both manual and AUTO set the same impact and next-swing deadlines (seconds).
export function hdAction(player:Actor|undefined, now:number, skill:boolean):Action {
  if (!player) return 'locomotion'
  if (!player.alive) return 'idle'
  if (skill) return 'skill'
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
