import { bonuses,type Loadout } from './equipment.ts'
import { effect, type Job } from './jobs.ts'
export const keys = ['STR','AGI','INT','VIT','WIS','LUK'] as const
export type Attributes = Record<typeof keys[number],number>
export const initial = Object.freeze({STR:1,AGI:1,INT:1,VIT:1,WIS:1,LUK:1})
export const pointsPerLevel = 3

export function remaining(level:number, values:Attributes) {
  return (level-1)*pointsPerLevel-keys.reduce((sum,key)=>sum+values[key]-1,0)
}

export function validAllocation(level:number, values:unknown):values is Attributes {
  if(!Number.isSafeInteger(level) || level<1 || !values || typeof values!=='object' ||
     Array.isArray(values) || Object.keys(values).length!==keys.length)return false
  const a=values as Attributes
  return keys.every(k=>Object.hasOwn(a,k) && Number.isSafeInteger(a[k]) && a[k]>=1)
    && remaining(level,a)>=0
}

// Each row specifies the governing attribute, starting value and gain per point.
export const formulas = {
  atk:['STR',30,3], matk:['INT',20,3], aspd:['AGI',1.2,.025], hit:['AGI',100,2],
  maxHp:['VIT',300,25], def:['VIT',10,1], maxSp:['WIS',100,8], mdef:['WIS',10,1],
  regen:['WIS',1,.02], crit:['LUK',.05,.003], flee:['LUK',0,2],
} as const satisfies Record<string,readonly [keyof Attributes,number,number]>
export type Derived = Record<keyof typeof formulas,number>

export function derive(a:Attributes,job?:Job,worn:Loadout={}):Derived {
  const {attributes,flat,speed,hpPercent}=bonuses(worn)
  const result={} as Derived
  for(const key of Object.keys(formulas) as (keyof Derived)[]) {
    const [attribute,base,step]=formulas[key]
    result[key]=Math.round((base+(a[attribute]+(attributes[attribute]??0)-1)*step+(flat[key]??0))*1000)/1000
  }
  if(job?.warrior) {
    result.atk=result.atk*(100+effect('sword_mastery',job.ranks.sword_mastery))/100
    result.aspd=Math.round(result.aspd*1000)*(100+effect('battle_focus',job.ranks.battle_focus))/100000
  }
  if(hpPercent)result.maxHp=Math.floor(result.maxHp*(100+hpPercent)/100)
  if(speed)result.aspd=result.aspd*(100+speed)/100
  return result
}
