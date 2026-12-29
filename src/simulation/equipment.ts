import { gmBuild } from '../gmBuild.ts'
import {careers,type CareerId} from './classes.ts'
import { cards } from './cards.ts'
import type { ItemId, Slot } from './items.ts'
import type { Attributes, Derived } from './status.ts'

export const positions={
  head:'Head', chest:'Chest', gloves:'Gloves', boots:'Boots',
  mainHand:'Main Hand', offHand:'Off Hand', necklace:'Necklace',
  ring1:'Ring 1', ring2:'Ring 2', wings:'Accessory',
}
export type Position=keyof typeof positions
export const places=Object.keys(positions) as Position[]
export type Loadout=Partial<Record<Position,Readonly<Slot>>>
export interface Gear {
  slots:readonly Position[]
  level:number
  classes?:readonly string[]
  weapon?:string
  hands?:1|2
  requires?:Partial<Attributes>
  attributes?:Partial<Attributes>
  attachment?:'bat'|'fox'|'ninja'
  refine?:'atk'|'matk'|'def'|'aspd'|'flee'
  flat?:Partial<Derived>
  visual?:{part:string, scale:number}
}
const sword={refine:'atk',slots:['mainHand'],classes:['beginner','warrior','knight'],weapon:'sword',hands:1} as const
function starter(job:CareerId,weapon:string,refine:'atk'|'matk'='atk'):Gear {
  return {level:gmBuild?1:10,slots:['mainHand'],weapon,classes:[job],hands:weapon==='bow'||weapon==='slingshot'?2:1,
    refine,flat:refine==='atk'?{atk:10}:{matk:20}}
}
function mail(level:number):Gear{
  return {refine:'def',slots:['chest'],level,flat:{def:level,maxHp:level*10},visual:{part:'coat',scale:1.08}}
}
export const gear:Partial<Record<ItemId,Gear>>={
  starter_dual_daggers:{...starter('assassin','dual_daggers'),level:gmBuild?1:50,hands:2,flat:{atk:24}},
  starter_dagger:{...starter('gambler','dagger','matk'),level:gmBuild?1:50,flat:{matk:30}},
  starter_gun:{...starter('gunner','gun'),level:gmBuild?1:50,hands:2,flat:{atk:24}},
  starter_staff:starter('mage','staff', 'matk'),
  starter_wand:starter('priest','wand', 'matk'),
  starter_throwing:starter('clown','throwing'),
  starter_cards:starter('clown','cards', 'matk'),
  starter_hammer:starter('craftsman','hammer'),
  starter_slingshot:starter('hunter','slingshot'),
  starter_bow:{...starter('archer','bow'),level:gmBuild?1:50},
  starter_pan:starter('cook','pan'),
  wooden_sword:{...sword,level:1,flat:{atk:5},visual:{part:'sword',scale:.88}},
  iron_sword:{...sword,level:5,flat:{atk:15},visual:{part:'sword',scale:1.1}},
  bark_mail:mail(10),
  quartz_mail:mail(20),
  sun_mail:mail(30),
  frost_mail:mail(40),
  dragon_mail:mail(50),
  leather_armor:{refine:'def',slots:['chest'],level:3,flat:{def:5,maxHp:30},visual:{part:'coat',scale:1.06}},
  night_bat_wings:{slots:['wings'],level:20,attachment:'bat',refine:'aspd',flat:{aspd:.04}},
  spirit_fox_tail:{slots:['wings'],level:30,attachment:'fox',refine:'flee',flat:{flee:6,crit:.01}},
  shadow_ninja_necklace:{slots:['wings'],level:40,attachment:'ninja',refine:'atk',flat:{atk:4,matk:4,aspd:.02}},
  silver_ring:{slots:['ring1','ring2'],level:1,attributes:{LUK:2}},
}
export const gradeBonus={Normal:0,G:10,DG:20,XG:35} as const
export type Grade=keyof typeof gradeBonus
export function isGrade(value:unknown):value is Grade {
  return typeof value==='string' && Object.hasOwn(gradeBonus,value)
}

const upgrades={
  Normal:{target:'G',stones:10,gold:10000},
  G:{target:'DG',stones:25,gold:30000},
  DG:{target:'XG',stones:50,gold:100000},
} as const

export function gradePlan(item:Slot){
  const grade=item.grade??'Normal'
  const key=gear[item.id]?.refine
  if(!key || !isGrade(grade) || grade==='XG')return
  const step=upgrades[grade]
  return {...step,grade,key,before:baseStats(item)[key],after:baseStats({...item,grade:step.target})[key]}
}

const rates=[100,100,100,90,80,70,60,50,40,30,25,20,15,10,5]
const percentages=[0,3,6,9,13,18,24,31,39,48,60,73,87,102,120,150]
export const maxRefinement=rates.length
export function validRefinement(n:unknown):n is number {
  return typeof n==='number' && Number.isInteger(n) && n>=0 && n<=maxRefinement
}

export function baseStats(item:Slot,level=item.refinement??0) {
  const rule=gear[item.id]!
  const flat={...rule.flat}
  const grade=isGrade(item.grade)?gradeBonus[item.grade]:0
  for(const key of ['atk','matk','def','aspd','flee'] as const){
    const refine=rule.refine===key && validRefinement(level)?percentages[level]!:0
    if(flat[key]!==undefined)flat[key]=Number((flat[key]*(100+grade+refine)/100).toFixed(6))
  }
  return flat
}

export const maxPity=30
export function pityBonus(value:unknown){
  return typeof value==='number' && Number.isInteger(value) && value>=0 && value<=maxPity && value%2===0 ? value : 0
}

export function refinementPlan(item:Slot) {
  const key=gear[item.id]?.refine, level=item.refinement??0
  if(!key || !validRefinement(level) || level===maxRefinement)return
  const target=level+1,base=rates[level]!,pity=pityBonus(item.pity)
  return {key,level,target,base,pity,chance:Math.min(100,base+pity),failure:target>=8?level-1:level,
    gold:target*1000,stones:1+Math.floor(level/3),
    before:baseStats(item)[key]!,after:baseStats(item,target)[key]!}
}

export interface Wearer {
  level:number
  classId:string
  attributes:Attributes
  weapons:readonly string[]
}
export function wearer(level:number,job:boolean|CareerId,attributes:Attributes):Wearer {
  const classId=typeof job==='boolean' ? (job?'warrior':'beginner') : job
  return {level,classId,attributes,weapons:careers.find(c=>c.id===classId)?.weapons??[]}
}
export const rejection={
  busy:'หยุด AUTO และออกจากการต่อสู้ก่อน',full:'กระเป๋าเต็ม',invalid:'ไม่พบอุปกรณ์',
  slot:'ช่องไม่ตรงกับอุปกรณ์',level:'เลเวลไม่ถึง',job:'อาชีพไม่ตรง',weapon:'ประเภทอาวุธไม่ตรง',
  hands:'อาวุธสองมือต้องใช้มือรองว่าง',stats:'ค่าสถานะพื้นฐานไม่พอ',duplicate:'อุปกรณ์ซ้ำ',
}
export type GearError=keyof typeof rejection

// Requirements use allocated points so items cannot satisfy their own requirements.
export function checkGear(rule:Gear,place:Position,who:Wearer):GearError|undefined {
  if(!rule.slots.includes(place))return 'slot'
  if(!Number.isInteger(who.level) || who.level<rule.level)return 'level'
  const profile=careers.find(c=>c.id===who.classId)
  if(rule.classes && !rule.classes.includes(who.classId) && !(profile && 'parent' in profile && rule.classes.includes(profile.parent)))return 'job'
  if(rule.weapon && !who.weapons.includes(rule.weapon))return 'weapon'
  if(rule.hands===2 && place!=='mainHand')return 'hands'
  for(const [key,n] of Object.entries(rule.requires??{}))
    if(!(who.attributes[key as keyof Attributes]>=n))return 'stats'
}

export function checkLoadout(loadout:Loadout,who:Wearer):GearError|undefined {
  const seen=new Set<string>()
  for(const place of places){
    const s=loadout[place]
    if(!s)continue
    const rule=gear[s.id]
    if(!rule || !s.instance || s.quantity!==1)return 'invalid'
    if(seen.has(s.instance))return 'duplicate'
    seen.add(s.instance)
    const error=checkGear(rule,place,who)
    if(error)return error
    if(rule.hands===2 && loadout.offHand)return 'hands'
  }
}

export function bonuses(loadout:Loadout) {
  const attributes:Partial<Attributes>={}, flat:Partial<Derived>={}
  const totals={ASPD:0,MaxHP:0,CRIT:0}
  const seen=new Set<string>()
  for(const place of places) {
    const item=loadout[place]
    if(!item?.instance || seen.has(item.instance))continue
    seen.add(item.instance)
    const rule=gear[item.id]!
    for(const k of Object.keys(rule.attributes??{}) as (keyof Attributes)[])
      attributes[k]=(attributes[k]??0)+rule.attributes![k]!
    const base=baseStats(item)
    for(const k of Object.keys(base) as (keyof Derived)[])
      flat[k]=(flat[k]??0)+base[k]!
    for(const id of item.sockets??[]){
      if(!id)continue
      const {stat,amount}=cards[id]
      totals[stat]+=amount
    }
    const options=item.affixes
    if(!options)continue
    for(const key of ['STR','AGI','INT','VIT','WIS','LUK'] as const)
      if(options[key])attributes[key]=(attributes[key]??0)+options[key]
    flat.atk=(flat.atk??0)+(options.ATK??0)
    flat.def=(flat.def??0)+(options.DEF??0)
    flat.maxHp=(flat.maxHp??0)+(options.HP??0)
    flat.maxSp=(flat.maxSp??0)+(options.SP??0)
    flat.crit=(flat.crit??0)+(options.CRIT??0)/100
    totals.ASPD+=options.ASPD??0
  }
  if(totals.CRIT)flat.crit=(flat.crit??0)+totals.CRIT/100
  return {attributes,flat,speed:totals.ASPD,hpPercent:totals.MaxHP}
}
