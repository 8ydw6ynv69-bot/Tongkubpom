import {ranges,type Affixes} from './affixes.ts'
import {gradeBonus,isGrade,type Grade} from './equipment.ts'
import {integer} from './farm.ts'
import {capacity,items,type Inventory,type ItemId} from './items.ts'
import {rarities,isRarity,type Rarity} from './rarity.ts'
import {stock} from './shop.ts'

export const categories={material:'วัตถุดิบ',card:'การ์ด',equipment:'อุปกรณ์',consumable:'ของใช้'}
export const supplyDefaults={
  categories:Object.keys(categories) as (keyof typeof categories)[],rarity:'Common' as Rarity,
  grade:'Normal' as Grade,refine:0,affix:'',lock:false,
  full:false,low:false,threshold:1,hpStock:10,spStock:5,budget:1000,sell:false,store:false,
}
export type Supply=typeof supplyDefaults
export function validSupply(s:Supply){
  return !!s && Array.isArray(s.categories) && s.categories.length<=4 &&
    s.categories.every(k=>Object.hasOwn(categories,k)) && isRarity(s.rarity) && isGrade(s.grade) &&
    integer(s.refine,15) && (s.affix==='' || Object.hasOwn(ranges,s.affix)) &&
    [s.lock,s.full,s.low,s.sell,s.store].every(v=>typeof v==='boolean') &&
    integer(s.threshold,998) && integer(s.hpStock,999) && integer(s.spStock,999) && integer(s.budget,9999999)
}
export interface Drop {id:ItemId,rarity?:Rarity,socketCount?:number,affixes?:Affixes,grade?:Grade,refinement?:number}
export function accepts(s:Supply,d:Drop){
  const item=items[d.id]
  return s.categories.includes(item.category) && rarities.indexOf(d.rarity??item.rarity)>=rarities.indexOf(s.rarity)
    && (item.category!=='equipment' || (gradeBonus[d.grade??'Normal']>=gradeBonus[s.grade] &&
      (d.refinement??0)>=s.refine && (!s.affix || Object.hasOwn(d.affixes??{},s.affix))))
}
const potions=['small_hp','small_sp'] as const
const count=(bag:Inventory,id:ItemId)=>bag.slots.reduce((n,i)=>n+(i.id===id&&!i.locked?i.quantity:0),0)
const desired=(s:Supply,id:typeof potions[number])=>id==='small_hp'?s.hpStock:s.spStock
export function needsTown(bag:Inventory,s:Supply){
  return (s.full && bag.slots.length>=capacity) ||
    (s.low && potions.some(id=>desired(s,id)>0 && count(bag,id)<=s.threshold))
}

export function townPlan(bag:Inventory,s:Supply,spent:number,map:string){
  if(map!=='silverhaven'||!validSupply(s)||!integer(spent,s.budget))return 'budget'
  const stage=bag.stage()
  const draft=stage.draft
  if(s.sell)for(const slot of draft.slots.slice()){
    if(slot.locked || !['slime_jelly','rabbit_horn','wolf_fang'].includes(slot.id))continue
    if(draft.sell(slot,slot.quantity,map)!=='ok')return 'trade'
  }
  if(s.store){
    for(;;){
      const slot=draft.slots.find(i=>!i.locked && !items[i.id].recovery)
      if(!slot)break
      const transfer=draft.planTransfer(slot,slot.quantity,false,map)
      if(typeof transfer==='string'||!transfer.commit())return 'storage'
    }
  }
  let cost=0
  for(const id of potions){
    const n=desired(s,id)-count(draft,id)
    if(n<=0)continue
    cost+=n*stock[id]
    if(cost+spent>s.budget)return 'budget'
    if(draft.buy(id,n,map,true)!=='ok')return 'trade'
  }
  if(needsTown(draft,s))return 'supplies'
  return {data:draft.snapshot(),commit:stage.commit,cost,net:draft.gold-bag.gold}
}
