import { bonuses,gear,type Loadout } from './equipment.ts'
import { tree,effect, type Job } from './jobs.ts'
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

// Rates apply to points above 1. CRIT is a probability, regen a multiplier.
const base = {
  atk:30, matk:20, aspd:1.2, hit:100, maxHp:300, def:10, maxSp:100,
  mdef:10, regen:1, crit:.05, flee:0, healing:0,
}
export type Derived = typeof base
type Rates = Record<keyof Attributes,Readonly<Partial<Derived>>>
const beginner:Rates = {
  STR:{atk:3,maxHp:2},
  AGI:{aspd:.025,hit:2,atk:.3,crit:.0005,flee:.5},
  INT:{matk:3,healing:1,maxSp:1},
  VIT:{maxHp:25,def:1,mdef:.2},
  WIS:{maxSp:8,regen:.02,mdef:1,matk:.3},
  LUK:{crit:.003,flee:2,atk:.1,matk:.1},
}
const classes = {
  beginner,
  defender:{...beginner,VIT:{...beginner.VIT,maxHp:36,def:1.6}},
  renegade:{...beginner,STR:{atk:3.6,maxHp:4}},
  swordmaster:{...beginner,AGI:{...beginner.AGI,atk:1.6,aspd:.032}},
  berserker:{...beginner,STR:{atk:4.2,maxHp:3}},
  fire_wizard:{...beginner,INT:{...beginner.INT,matk:4.3,maxSp:2}},
  ice_wizard:{...beginner,INT:{...beginner.INT,matk:3.8,def:.4,maxSp:3}},
  apostle:{...beginner,WIS:{...beginner.WIS,matk:1.4,healing:2,regen:.04}},
  templar:{...beginner,VIT:{...beginner.VIT,matk:1,maxHp:32}},
  assassin:{...beginner,AGI:{...beginner.AGI,aspd:.034}},
  gambler:{...beginner,INT:{...beginner.INT,matk:4},AGI:{...beginner.AGI,matk:1.6,aspd:.032}},
  artisan:{...beginner,STR:{atk:3.7,maxHp:5,def:.4}},
  demolitionist:{...beginner,STR:{atk:4,maxHp:2},INT:{...beginner.INT,atk:1}},
  archer:{...beginner,AGI:{...beginner.AGI,atk:2.5,hit:3}},
  gunner:{...beginner,STR:{atk:3.9,maxHp:2},AGI:{...beginner.AGI,atk:1.5}},
  chef:{...beginner,VIT:{...beginner.VIT,atk:1,healing:1,maxHp:30}},
  food_fighter:{...beginner,VIT:{...beginner.VIT,atk:1.7,maxHp:32}},
  knight:{...beginner,VIT:{...beginner.VIT,maxHp:30,def:1.3}},
  mage:{...beginner,INT:{...beginner.INT,matk:3.6,maxSp:2}},
  priest:{...beginner,WIS:{...beginner.WIS,matk:1,regen:.03},INT:{...beginner.INT,healing:2}},
  clown:{...beginner,AGI:{...beginner.AGI,atk:1,aspd:.03}},
  craftsman:{...beginner,STR:{atk:3.4,maxHp:3}},
  hunter:{...beginner,AGI:{...beginner.AGI,atk:1.8}},
  cook:{...beginner,VIT:{...beginner.VIT,atk:.7,maxHp:28}},
  warrior:{...beginner,AGI:{...beginner.AGI,atk:.4}},
}

// Weapon overrides replace individual rates. No extra application per hand.
type WeaponProfile = {attack:'atk'|'matk', rates:Partial<Rates>}
const weapons:Readonly<Record<string,WeaponProfile>> = {
  throwing:{attack:'atk',rates:{AGI:{atk:1}}},
  dual_daggers:{attack:'atk',rates:{AGI:{atk:1.5}}},
  cards:{attack:'matk',rates:{AGI:{matk:1}}},
}

export function attackProfile(worn:Loadout):WeaponProfile|undefined {
  const weapon=worn.mainHand && gear[worn.mainHand.id]?.weapon
  return weapon && Object.hasOwn(weapons,weapon) ? weapons[weapon] : undefined
}

export function scaling(job?:Job,worn:Loadout={}) {
  const id=job?.profile.id??'beginner'
  const rates:Rates={...classes[id]}
  if(id==='assassin'){
    const dual=worn.mainHand && gear[worn.mainHand.id]?.weapon==='dual_daggers'
    rates.STR={...rates.STR,atk:dual?4.1:3.2}
    rates.AGI={...rates.AGI,atk:dual?1.5:2.4}
    return {id,rates}
  }
  const profile=attackProfile(worn)
  if(profile)for(const key of keys) {
    if(profile.rates[key])rates[key]={...rates[key],...profile.rates[key]}
  }
  return {id,rates}
}

export function derive(a:Attributes,job?:Job,worn:Loadout={},pet:Partial<Derived>={}):Derived {
  const {attributes,flat,speed,hpPercent}=bonuses(worn)
  const {rates}=scaling(job,worn)
  const result={...base}
  for(const key of Object.keys(base) as (keyof Derived)[]) {
    let value=base[key]+(flat[key]??0)+(pet[key]??0)
    for(const k of keys)value+=(a[k]-1+(attributes[k]??0))*(rates[k][key]??0)
    result[key]=Math.round(value*10000)/10000
  }
  for(const tier of [job?.first,job])if(tier?.advanced)for(const id of tier.kit.ids){
    const stat=tree[id]!.stat
    if(!stat)continue
    const percent=100+effect(id,tier.ranks[id]!)
    result[stat]=stat==='aspd' ? Math.round(result.aspd*1000)*percent/100000 : result[stat]*percent/100
    if(stat==='maxHp'||stat==='maxSp')result[stat]=Math.floor(result[stat])
  }
  if(hpPercent)result.maxHp=Math.floor(result.maxHp*(100+hpPercent)/100)
  if(speed)result.aspd=result.aspd*(100+speed)/100
  return result
}
