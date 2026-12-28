import {Mounts,type MountSave} from "./mounts.ts"
import { Pets,type PetSave,type FeedReport } from "./pets.ts"
import { gear,checkLoadout,wearer,type Position } from './equipment.ts'
import type { Inventory,Slot } from './items.ts'
import type { Job, Ranks } from './jobs.ts'
import { derive, initial, keys, validAllocation, type Attributes } from './status.ts'
import { actor } from './entities.ts'
import { maps } from './maps.ts'

export const resourceRules = { fighting:1, resting:3, delay:5 }
export const criticalRules = { multiplier:1.5 }
export const epsilon = 1e-9

export function criticalHit(chance:number, random:()=>number) {
  const roll = random()
  return Number.isFinite(chance) && roll>=0 && roll<Math.min(1,Math.max(0,chance))
}

export class Cooldowns {
  private ends = new Map<string,number>()
  start(id:string, now:number, duration:number) {
    this.ends.set(id,now+duration)
  }
  remaining(id:string, now:number) {
    const seconds = (this.ends.get(id) ?? 0)-now
    return seconds>epsilon ? seconds : 0
  }
}

// Survives portal travel. A defeat replaces the session at the town fountain.
export class Session {
  readonly player = actor('player','player',maps.silverhaven.spawn)
  readonly cooldowns = new Cooldowns()
  time = 0
  unlockAt = 0
  private lastHostile = -Infinity

  private job?:Job
  private bag?:Inventory
  private allocation:Attributes=initial
  private derived=derive(initial)

  readonly mounts:Mounts
  readonly pets:Pets
  constructor(level=1, attributes:Attributes=initial, bag?:Inventory,saved?:PetSave,mounts?:MountSave) {
    this.mounts=new Mounts(mounts)
    this.pets=new Pets(saved,()=>this.install(this.attributes))
    this.bag=bag
    if(validAllocation(level,attributes))this.install(attributes)
    this.restoreResources()
  }

  restoreResources(){
    if(!this.player.alive)return
    this.player.hp=this.player.stats.maxHp
    this.player.sp=this.player.stats.maxSp
  }

  get attributes():Readonly<Attributes> { return this.allocation }
  get stats() { return this.derived }
  get inCombat() {
    return !this.player.alive || this.time<this.lastHostile+resourceRules.delay ||
      this.time<this.unlockAt || this.player.impactAt!==null
  }

  // Only a full reset may decrease a committed attribute.
  allocate(level:number, draft:Attributes|null, busy:boolean) {
    if(busy || this.inCombat)return false
    const next=draft===null ? initial : draft
    if(!validAllocation(level,next) || (draft!==null && keys.some(k=>next[k]<this.allocation[k])))return false
    if(checkLoadout(this.equipped,wearer(level,this.job?.profile.id??'beginner',next)))return false
    this.install(next)
    return true
  }

  get equipped(){return this.bag?.equipped ?? {}}

  planInsertion(item:Slot,index:number,card:Slot,busy:boolean){
    if(busy || this.inCombat)return
    return this.gearPlan(this.bag?.planInsertion(item,index,card))
  }

  planGrade(item:Slot,map:string,busy:boolean){
    if(map!=='silverhaven' || busy || this.inCombat)return
    return this.gearPlan(this.bag?.planGrade(item))
  }

  planRemoval(item:Slot,index:number,map:string,busy:boolean){
    if(map!=='silverhaven' || busy || this.inCombat)return
    return this.gearPlan(this.bag?.planRemoval(item,index))
  }

  private gearPlan(plan:ReturnType<Inventory['planInsertion']>){
    if(!plan)return
    return {data:plan.data,commit:()=>{
      if(!plan.commit())return false
      this.install(this.attributes)
      return true
    }}
  }

  refine(item:Slot,map:string,busy:boolean,random?:()=>number,protect=false) {
    if(map!=='silverhaven' || busy || this.inCombat)return
    const result=this.bag?.refine(item,random,protect)
    if(result)this.install(this.attributes)
    return result
  }

  equipment(level:number,place:Position,item:Slot|null,busy:boolean,commit=false) {
    if(!this.bag)return 'invalid' as const
    const who=wearer(level,this.job?.profile.id??'beginner',this.attributes)
    const result=this.bag.change(place,item,who,busy || this.inCombat,commit)
    if(commit && typeof result!=='string')this.install(this.attributes)
    return result
  }

  bindJob(job:Job) {
    this.job=job
    this.install(this.attributes)
  }

  train(ranks:Ranks|null,busy:boolean) {
    if(!this.job?.train(ranks,busy || this.inCombat))return false
    this.install(this.attributes)
    return true
  }

  private install(values:Attributes) {
    this.allocation=Object.freeze({...values})
    this.derived=derive(values,this.job,this.equipped,this.pets.bonus)
    const p=this.player
    const hand=this.equipped.mainHand
    const range=hand && gear[hand.id]?.weapon==='dual_daggers'?36:this.job?.profile.range??36
    p.stats={...p.stats,...this.derived,range}
    p.hp=Math.min(p.hp,p.stats.maxHp)
    p.sp=Math.min(p.sp,p.stats.maxSp)
  }

  hostile() { this.mounts.dismiss(); this.lastHostile = this.time }

  advance(dt:number,report?:FeedReport) {
    if (!Number.isFinite(dt) || dt<=0 || !this.player.alive) return
    const fighting = Math.min(dt,Math.max(0,this.lastHostile+resourceRules.delay-this.time))
    this.time += dt
    this.pets.advance(dt,this.bag,report)
    const p = this.player
    const gain = fighting*resourceRules.fighting + (dt-fighting)*resourceRules.resting
    p.sp = Math.min(p.stats.maxSp, Math.max(0,p.sp+gain*this.derived.regen))
  }
}
