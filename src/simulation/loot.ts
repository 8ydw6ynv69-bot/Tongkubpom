import { rollRarity,type Rarity } from './rarity.ts'
import { distance, type Actor } from './entities.ts'
import { Inventory,items,rollSockets,rollDrops,type ItemId } from './items.ts'
import { maps } from './maps.ts'
import { canStand,type Point } from './movement.ts'
import { clearSegment } from './navigation.ts'

export const pickupRange=22, lifetime=60
export interface Pile {
  id:number
  position:Point
  gold:number
  drops:{id:ItemId,rarity?:Rarity,socketCount?:number}[]
  expires:number
}
export interface Receipt {gold:number,items:ItemId[],rare?:ItemId[],full:boolean}

export class Ground {
  readonly piles=new Map<number,Pile>()
  private clock=0
  private serial=0
  private nextExpiry=Infinity
  readonly bag:Inventory
  constructor(bag=new Inventory()){this.bag=bag}

  drop(victim:Actor,random:()=>number) {
    if(victim.alive || victim.type==='player' || !canStand(victim.position,maps.greenleaf_meadow))return
    const expires=this.clock+lifetime
    const id=++this.serial
    const result=rollDrops(victim.type,random)
    const drops=result.drops.map(id=>items[id].category==='equipment'
      ? {id,rarity:rollRarity(random),socketCount:rollSockets(random)} : {id})
    this.piles.set(id,{id,position:{...victim.position},expires,gold:result.gold,drops})
    this.nextExpiry=Math.min(this.nextExpiry,expires)
  }

  advance(seconds:number) {
    if(!Number.isFinite(seconds) || seconds<=0)return
    this.clock+=seconds
    if(this.clock+1e-9<this.nextExpiry)return
    this.nextExpiry=Infinity
    for(const pile of this.piles.values()) {
      if(pile.expires>this.clock+1e-9){this.nextExpiry=pile.expires;break}
      this.piles.delete(pile.id)
    }
  }

  near(point:Point,radius:number) {
    let closest:Pile|undefined
    for(const pile of this.piles.values()) {
      const d=distance(pile.position,point)
      if(d<radius || (d===radius && pile.gold && !closest?.gold)){closest=pile;radius=d}
    }
    return closest
  }

  reachable(p:Pile,hero:Actor) {
    return hero.alive && distance(hero.position,p.position)<=pickupRange &&
      clearSegment(hero.position,p.position,maps.greenleaf_meadow)
  }

  collect(p:Pile,hero:Actor):Receipt|undefined {
    if(this.piles.get(p.id)!==p || !this.reachable(p,hero))return
    const receipt:Receipt={gold:0,items:[],full:false}
    if(p.gold && this.bag.deposit(p.gold)){
      receipt.gold=p.gold
      p.gold=0
    }
    p.drops=p.drops.filter(({id,rarity,socketCount})=>{
      if(!this.bag.add(id,1,rarity,0,"Normal",socketCount))return true
      if(rarity && rarity!=='Common' && rarity!=='Uncommon')(receipt.rare??=[]).push(id)
      receipt.items.push(id)
      return false
    })
    if(!p.gold && !p.drops.length)this.piles.delete(p.id)
    else receipt.full=true
    return receipt
  }
}
