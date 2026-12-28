import { checkLoadout, positions, type Loadout,type Position,type Wearer,type GearError } from './equipment.ts'
import type { Actor,Species } from './entities.ts'

interface Definition {
  name:string
  category:'material'|'consumable'|'equipment'
  rarity:'Common'|'Uncommon'|'Rare'
  recovery?:{resource:'hp'|'sp',amount:number}
}
export type ItemId = 'slime_jelly'|'rabbit_horn'|'wolf_fang'|'small_hp'|'small_sp'|
  'wooden_sword'|'iron_sword'|'leather_armor'|'silver_ring'
export const items:Record<ItemId,Definition>={
  slime_jelly:{name:'Slime Jelly',category:'material',rarity:'Common'},
  rabbit_horn:{name:'Rabbit Horn',category:'material',rarity:'Common'},
  wolf_fang:{name:'Wolf Fang',category:'material',rarity:'Common'},
  small_hp:{name:'Small HP Potion',category:'consumable',rarity:'Common',recovery:{resource:'hp',amount:100}},
  small_sp:{name:'Small SP Potion',category:'consumable',rarity:'Common',recovery:{resource:'sp',amount:30}},
  wooden_sword:{name:'Wooden Sword',category:'equipment',rarity:'Common'},
  iron_sword:{name:'Iron Sword',category:'equipment',rarity:'Uncommon'},
  leather_armor:{name:'Leather Armor',category:'equipment',rarity:'Uncommon'},
  silver_ring:{name:'Silver Ring',category:'equipment',rarity:'Rare'},
}

type Table={gold:[number,number],rolls:[ItemId,number][]}
export const tables:Record<Species,Table>={
  greenleaf_slime:{gold:[5,10],rolls:[['slime_jelly',.65],['small_hp',.12],['small_sp',.08],
    ['wooden_sword',.05],['leather_armor',.02],['silver_ring',.005]]},
  horn_rabbit:{gold:[10,20],rolls:[['rabbit_horn',.60],['small_hp',.15],['small_sp',.10],
    ['iron_sword',.03],['leather_armor',.03],['silver_ring',.008]]},
  meadow_wolf:{gold:[20,35],rolls:[['wolf_fang',.55],['small_hp',.20],['small_sp',.12],
    ['iron_sword',.05],['leather_armor',.04],['silver_ring',.01]]},
}
export function rollDrops(type:Species,random:()=>number) {
  const {gold:[min,max],rolls}=tables[type]
  const gold=min+Math.floor(random()*(max-min+1))
  const drops:ItemId[]=[]
  for(const [id,chance] of rolls)if(random()<chance)drops.push(id)
  return {gold,drops}
}

export const capacity=40, stackLimit=999
export interface Slot { id:ItemId, quantity:number, locked:boolean, instance?:string }
export class Inventory {
  private content:Slot[]=[]
  private worn:Loadout=Object.freeze({})
  get equipped():Readonly<Loadout>{return this.worn}

  // Validate the whole candidate before moving either item. A swap reuses the incoming bag cell.
  change(place:Position,item:Slot|null,who:Wearer,busy:boolean,commit=false):GearError|Loadout {
    if(busy)return 'busy'
    if(!Object.hasOwn(positions,place))return 'slot'
    const previous=this.worn[place]
    const index=item ? this.content.indexOf(item) : -1
    if(item ? index<0 || !item.instance : item!==null || !previous)return 'invalid'
    if(!item && this.content.length>=capacity)return 'full'
    const next={...this.worn}
    if(item)next[place]=item
    else delete next[place]
    const error=checkLoadout(next,who)
    if(error)return error
    if(commit){
      if(previous && item)this.content[index]=previous
      else if(previous)this.content.push(previous)
      else this.content.splice(index,1)
      this.worn=Object.freeze(next)
      this.revision++
    }
    return next
  }
  private wallet=0
  revision=0
  private readyAt=0
  cooldown(now:number){return Math.max(0,this.readyAt-now)}

  use(slot:Slot,player:Actor,now:number) {
    if(!this.content.includes(slot) || slot.locked || !player.alive || player.type!=='player' ||
       !Number.isFinite(now) || now<this.readyAt)return false
    const recovery=items[slot.id].recovery
    if(!recovery)return false
    const {resource,amount}=recovery
    const max=resource==='hp' ? player.stats.maxHp : player.stats.maxSp
    if(player[resource]>=max)return false
    player[resource]=Math.min(max,player[resource]+amount)
    if(--slot.quantity===0)this.content.splice(this.content.indexOf(slot),1)
    this.readyAt=now+3000
    this.revision++
    return true
  }

  snapshot(){
    return {gold:this.wallet,slots:this.content.map(s=>({...s})),readyAt:this.readyAt}
  }

  static restore(data?:ReturnType<Inventory['snapshot']>,now=Date.now()){
    const bag=new Inventory()
    if(!data)return bag
    if(Number.isSafeInteger(data.gold) && data.gold>=0)bag.wallet=data.gold
    if(Number.isFinite(data.readyAt) && data.readyAt>now)bag.readyAt=Math.min(now+3000,data.readyAt)
    if(!Array.isArray(data.slots))return bag
    const seen=new Set<string>()
    for(const s of data.slots.slice(0,capacity)){
      if(!s || typeof s.id!=='string' || !Object.hasOwn(items,s.id) || !Number.isInteger(s.quantity) ||
         s.quantity<1 || s.quantity>stackLimit || typeof s.locked!=='boolean')continue
      const entry:Slot={id:s.id,quantity:s.quantity,locked:s.locked}
      if(items[s.id].category==='equipment'){
        if(s.quantity!==1 || typeof s.instance!=='string' || !/^\d{1,10}(-\d{1,10}){3}$/.test(s.instance) || seen.has(s.instance))continue
        seen.add(s.instance)
        entry.instance=s.instance
      } else if(s.instance!==undefined)continue
      bag.content.push(entry)
    }
    return bag
  }
  get gold(){return this.wallet}
  get slots():readonly Readonly<Slot>[] {return this.content}

  deposit(amount:number) {
    if(!Number.isSafeInteger(amount) || amount<=0 || !Number.isSafeInteger(this.wallet+amount))return false
    this.wallet+=amount
    this.revision++
    return true
  }

  fits(id:ItemId) {
    return this.content.length<capacity || (items[id].category!=='equipment' &&
      this.content.some(s=>s.id===id && s.quantity<stackLimit))
  }

  // Return the quantity actually accepted, leaving any remainder with the caller.
  add(id:ItemId,amount=1) {
    if(!Object.hasOwn(items,id) || !Number.isSafeInteger(amount) || amount<=0)return 0
    const equip=items[id].category==='equipment'
    let left=amount
    if(!equip)for(const slot of this.content) {
      if(slot.id!==id || slot.quantity===stackLimit)continue
      const n=Math.min(left,stackLimit-slot.quantity)
      slot.quantity+=n
      left-=n
      if(!left)break
    }
    while(left && this.content.length<capacity) {
      const quantity= equip ? 1 : Math.min(left,stackLimit)
      const slot:Slot={id,quantity,locked:false}
      if(equip)slot.instance=crypto.getRandomValues(new Uint32Array(4)).join('-')
      this.content.push(slot)
      left-=quantity
    }
    if(left!==amount)this.revision++
    return amount-left
  }

  toggle(slot:Slot) {
    if(!this.content.includes(slot))return
    slot.locked=!slot.locked
    this.revision++
  }

  sort() {
    this.content.sort((a,b)=>items[a.id].category.localeCompare(items[b.id].category)
      || a.id.localeCompare(b.id) || b.quantity-a.quantity)
    this.revision++
  }
}
