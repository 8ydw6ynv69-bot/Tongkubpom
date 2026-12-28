import type { Position } from './equipment.ts'
import type { Rarity } from './rarity.ts'

export const counts:Record<Rarity,readonly [number,number]>={
  Common:[0,1],Uncommon:[1,2],Rare:[2,3],Epic:[3,4],Legendary:[4,5],Mythic:[5,6],Divine:[6,6],
}
export const ranges={
  STR:[1,5],AGI:[1,5],INT:[1,5],VIT:[1,5],WIS:[1,5],LUK:[1,5],
  ATK:[1,8],DEF:[1,5],HP:[10,50],SP:[5,20],ASPD:[1,5],CRIT:[1,3],
} as const
type Kind=keyof typeof ranges
export type Affixes=Readonly<Partial<Record<Kind,number>>>
const ring:readonly Kind[]=['STR','AGI','INT','VIT','WIS','LUK','HP','SP','ASPD','CRIT']
const pools:Partial<Record<Position,readonly Kind[]>>={
  mainHand:['STR','AGI','INT','LUK','ATK','ASPD','CRIT'],
  chest:['STR','AGI','INT','VIT','WIS','DEF','HP','SP'],
  wings:ring,ring1:ring,ring2:ring,
}

export function rollAffixes(slot:Position,rarity:Rarity,random=Math.random):Affixes {
  const pool=[...pools[slot]!]
  const roll=([lo,hi]:readonly [number,number])=>lo+Math.floor(random()*(hi-lo+1))
  const n=roll(counts[rarity])
  const result:Partial<Record<Kind,number>>={}
  for(let i=0;i<n;i++){
    const kind=pool.splice(roll([0,pool.length-1]),1)[0]!
    result[kind]=roll(ranges[kind])
  }
  return Object.freeze(result)
}

// Missing or malformed options never trigger generation during load.
export function readAffixes(slot:Position,rarity:Rarity,data:unknown):Affixes|undefined {
  if(!data || typeof data!=='object' || Array.isArray(data))return
  const keys=Object.keys(data) as Kind[]
  const [min,max]=counts[rarity]
  if(keys.length<min || keys.length>max)return
  for(const key of keys){
    if(!pools[slot]?.includes(key))return
    const [lo,hi]=ranges[key],value=(data as Affixes)[key]
    if(typeof value!=='number' || !Number.isInteger(value) || value<lo || value>hi)return
  }
  return Object.freeze({...data})
}
