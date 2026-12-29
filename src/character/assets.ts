import { castFrame } from './casting.ts'
import type { Actor } from '../simulation/entities.ts'
import { gear, type Loadout } from '../simulation/equipment.ts'
import type { Facing, State } from './manifest.ts'

export const attacks = {
  sword:'slash', dagger:'slash', dual_daggers:'paired', hammer:'heavy', pan:'heavy',
  staff:'cast', wand:'cast', cards:'throw', throwing:'throw', slingshot:'draw', bow:'draw', gun:'fire',
} as const

type Motion = State | 'skill' | 'punch' | typeof attacks[keyof typeof attacks]
type Point = {x:number,y:number}
type Family = keyof typeof attacks
export interface Profile {
  primary:'right'|'left'
  support?:'right'|'left'
  aimAtSupport?:boolean
  scale?:number
  offset?:readonly [number,number]
  rotation?:number
  depth?:Grip['depth']
}

// A pack may choose greatsword for a sword without changing the item's rules.
const right = {primary:'right'} as const
const both = {primary:'right',support:'left',aimAtSupport:true} as const
export const profiles:Record<Family|'greatsword',Profile>={
  sword:right, greatsword:both, dagger:right, dual_daggers:right,
  hammer:right, pan:right, staff:right, wand:right, throwing:right, cards:right,
  slingshot:{primary:'left',support:'right'}, bow:{primary:'left',support:'right'}, gun:both,
}

export interface Grip {
  secondary?:Point // support hand on the body, in cell pixels
  x:number
  y:number
  angle:number
  depth:'front'|'back'
}
export interface Attachment extends Grip {
  sheet:string
  frame:string
  pivot:readonly number[]
  supportPivot?:Point // second contact in unmirrored weapon pixels
  scale?:number
  tip?:readonly number[]
  orb?:readonly number[]
  mirror?:boolean
}
export interface Cell {
  sheet:string
  frame:string
  release?:readonly number[]
  grip?:Grip
  weapon?:Attachment & {profile:keyof typeof profiles}
  hands?:Partial<Record<'left'|'right',Point>>
  sword?:Attachment
  shield?:Attachment
  flip?:boolean
}
export interface BodyPack {
  foot:readonly [number,number]
  weapons?:Partial<Record<Family,keyof typeof profiles>>
  clips:Partial<Record<Motion,Partial<Record<Facing,readonly Cell[]>>>>
}

// Explicit rows win. Reflect the entire socket transform about the foot once at setup.
export function mirror(row:readonly Cell[],footX:number):Cell[] {
  const socket=(g:Grip)=>({...g,x:2*footX-g.x,angle:-g.angle,
    ...(g.secondary && {secondary:{x:2*footX-g.secondary.x,y:g.secondary.y}})})
  const reflect=<T extends Attachment>(part:T)=>({...part,...socket(part),mirror:!part.mirror})
  return row.map(({grip,flip,...cell})=>({...cell,flip:!flip,
    ...(cell.hands && {hands:Object.fromEntries(Object.entries(cell.hands).map(([hand,p])=>
      [hand,{x:2*footX-p.x,y:p.y}]))}),
    ...(cell.weapon && {weapon:reflect(cell.weapon)}),
    ...(cell.sword && {sword:reflect(cell.sword)}),
    ...(cell.shield && {shield:reflect(cell.shield)}),
    grip:grip && socket(grip)}))
}

export function packWeapon(pack:BodyPack,cell:Cell,held:ReturnType<typeof weaponFor>){
  if(!held.family || !cell.weapon)return
  const key=pack.weapons?.[held.family]??held.family
  if(cell.weapon.profile!==key)return
  const profile=profiles[key]
  const primary=cell.hands?.[profile.primary]
  const secondary=profile.support && cell.hands?.[profile.support]
  return placement({...cell.weapon,...primary,secondary:secondary??cell.weapon.secondary},
    profile,held.visual?.scale)
}

// Keep the primary pivot fixed. Mismatched support contacts are an art review issue.
export function placement(part:Attachment,profile:Profile,itemScale=1) {
  const sign=part.mirror?-1:1
  const [dx,dy]=profile.offset??[0,0]
  const x=part.x+sign*dx,y=part.y+dy
  let angle=part.angle
  const target=part.secondary,local=part.supportPivot
  if(profile.aimAtSupport && target && local){
    const u=sign*(local.x-part.pivot[0]!),v=local.y-part.pivot[1]!
    if((u || v) && (target.x!==x || target.y!==y)){
      angle=Math.atan2(target.y-y,target.x-x)-Math.atan2(v,u)
    }
  }
  return {...part,x,y,angle:angle+sign*(profile.rotation??0),depth:profile.depth??part.depth,
    scale:(part.scale??1)*itemScale*(profile.scale??1)}
}

export function supportContact(layer:ReturnType<typeof placement>){
  return attachmentPoint(layer,layer.supportPivot)
}

export function spellOrigin(layer:ReturnType<typeof placement>){
  const xy=layer.orb && Number.isFinite(layer.orb[0]) && Number.isFinite(layer.orb[1])?layer.orb:layer.tip
  if(!xy || !Number.isFinite(xy[0]) || !Number.isFinite(xy[1]))return
  return attachmentPoint(layer,{x:xy[0]!,y:xy[1]!})
}

function attachmentPoint(layer:ReturnType<typeof placement>,p?:Point){
  if(!p)return
  const dx=(p.x-layer.pivot[0]!)*layer.scale*(layer.mirror?-1:1)
  const dy=(p.y-layer.pivot[1]!)*layer.scale
  const c=Math.cos(layer.angle),s=Math.sin(layer.angle)
  return {x:layer.x+c*dx-s*dy,y:layer.y+s*dx+c*dy}
}

export function weaponFor(worn:Loadout) {
  const item=worn.mainHand && gear[worn.mainHand.id]
  if(!item)return {motion:'punch' as const}
  const family=item.weapon as keyof typeof attacks
  return {
    family, motion:attacks[family],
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
  for(const motion of ['punch','walk','slash','cast','heavy','draw','throw'] as const){
    const stance=pack.clips[motion]?.[facing]?.[0]
    if(stance && available(stance))return stance
  }
  // Even if a whole side failed, prefer another facing of this HD body.
  for(const clip of Object.values(pack.clips)){
    for(const cells of Object.values(clip)){
      const valid=cells.find(available)
      if(valid)return valid
    }
  }
}

// Both manual and AUTO set the same impact and next-swing deadlines (seconds).
export function hdAction(player:Actor|undefined, now:number, skill:boolean, execution?:{start:number,impact:number,end:number}, casting=false,meleeImpact=false):Action {
  if (!player) return 'locomotion'
  if (!player.alive) return 'idle'
  if (skill && execution) {
    const {start,impact,end}=execution
    if(casting)return castFrame(now-start,impact-start,end-impact)
    if(now<impact)return now-start < (impact-start)*.45 ? 0 : 1
    return now-impact < (end-impact)*.35 ? 2 : 3
  }
  if (skill) return 'skill'
  const {impactAt,readyAt,stats} = player
  if (impactAt !== null) {
    if(casting)return castFrame(stats.impact+now-impactAt,stats.impact,.15)
    if(meleeImpact)return stats.impact+now-impactAt < stats.impact*.45 ? 0 : 1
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
