import { castingProfile } from '../character/casting.ts'
import type { SkillDefinition } from '../simulation/skills.ts'

type Shape = 'charge'|'burst'|'ring'|'shield'|'dust'|'pellet'|'arrow'|'bullet'|'knife'|'card'|'bolt'|'arc'
export interface Profile {
  shape:Shape
  color:number
  scale:number
  duration:number
  direction:number // radians relative to the attack axis
  opacity:number
  origin:'feet'|'body'|'caster'|'launch'
  particles:number
}
function profile(shape:Shape,color:number,duration:number,scale=1,
  origin:Profile['origin']='body',particles=0,direction=0,opacity=.95):Profile {
  return {shape,color,duration,scale,origin,particles,direction,opacity}
}

export const vfx = {
  punch:profile('burst',0xffcd73,.16,.8,'body',3),
  slash:profile('arc',0xff8f0b,.22,1,'body',0,.14),
  cross:profile('arc',0x3280ff,.24,1,'body',0,-.46),
  rise:profile('arc',0xfa4c0c,.37,1,'body',0,-.85),
  heavy:profile('burst',0xff8538,.29,1.35,'body',6),
  critical:profile('burst',0xffdf47,.28,1.5,'body',6,.72),
  cast:profile('ring',0x91efff,.18,.85,'caster',4,0,.8),
  magic:profile('burst',0x9b99ff,.25,1,'body',5),
  heal:profile('ring',0x72ffab,.48,1,'feet',6),
  buff:profile('ring',0xffd56a,.42,1,'feet',5),
  guard:profile('shield',0x71dfff,.45,1,'body',4),
  dust:profile('dust',0xffefcc,.23,1,'feet',0,0,.38),
  pellet:profile('pellet',0xb0bac3,.2,1,'launch'),
  arrow:profile('arrow',0xffdf9c,.2,1,'launch'),
  bullet:profile('bullet',0xffae40,.12,1,'launch'),
  knife:profile('knife',0xacfaff,.2,1,'launch'),
  card:profile('card',0xba2549,.2,1,'launch'),
  charge:profile('charge',0x91efff,.12,1,'caster'),
  bolt:profile('bolt',0x79caff,.2,1,'launch'),
}
// Version 1 accepts no elemental tags. Never infer them from translated names.
const elements=new Map(Object.entries({fire:0xff7636,ice:0x85ecff,water:0x5eaaff,
  wind:0x78ffd3,earth:0xce985f,light:0xffed91,dark:0xb678ff}).map(([name,color])=>
  [name,{cast:vfx.cast,bolt:{...vfx.bolt,color},magic:{...vfx.magic,color},charge:{...vfx.charge,color}}]))
const holy={
  cast:{...vfx.cast,color:0xffecac},
  charge:{...vfx.charge,color:0xffdf78},
  bolt:{...vfx.bolt,color:0xffdb63},
  magic:{...vfx.magic,color:0xffdd73},
}
export function magicEffects(skill?:SkillDefinition,job?:string){
  if(job==='priest')return holy
  return elements.get(skill?.element??'')??vfx
}
const shots:Partial<Record<string,Profile>> = {
  slingshot:vfx.pellet, bow:vfx.arrow, gun:vfx.bullet, throwing:vfx.knife, cards:vfx.card, staff:vfx.bolt, wand:vfx.bolt,
}
export function projectile(job:string,weapon?:string,skill?:SkillDefinition) {
  if(skill && skill.delivery!=='projectile')return
  if(castingProfile(job) && (skill?.damageType==='magical'||weapon==='wand'))return magicEffects(skill,job).bolt
  if(job==='gambler')return vfx.card
  return weapon ? shots[weapon] : undefined
}
export function contact(weapon?:string,skill?:SkillDefinition,support?:string,job?:string) {
  if(support)return support==='HP'?vfx.heal:support==='Guard'?vfx.guard:vfx.buff
  if(weapon==='hammer'||weapon==='pan')return vfx.heavy
  if(weapon==='cards'||weapon==='staff'||weapon==='wand'||skill?.damageType==='magical')return magicEffects(skill,job).magic
  if(skill?.delivery==='projectile')return vfx.punch
  if(skill?.effect==='azure_cross')return vfx.cross
  if(skill?.effect==='rising_flare')return vfx.rise
  return skill || weapon==='sword'||weapon==='dual_daggers' ? vfx.slash : vfx.punch
}
