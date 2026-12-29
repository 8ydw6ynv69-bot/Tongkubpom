import { gmBuild } from '../gmBuild.ts'
import { profiles,type Species } from './bestiary.ts'
import type { MapId } from './maps.ts'
import { activeIds,title,prototypeSkills } from './skills.ts'

import { classes, paths, careers, firstJob,type CareerId } from './classes.ts'
export { classes }
export const jobHall={x:-127,y:15}
import { advancedCurve, jobCurve } from './curves.ts'
export const jobCosts=jobCurve
export const jobCap=jobCosts.length+1
export const jobMaximum=jobCosts.reduce((a,b)=>a+b,0)
export const advancedMaximum=advancedCurve.reduce((a,b)=>a+b,0)
const rewards:Partial<Record<Species,number>>={greenleaf_slime:15,horn_rabbit:25,meadow_wolf:45}
export const maxRank=5
export type Ranks=Record<string,number>
type Passive='atk'|'matk'|'def'|'maxHp'|'regen'|'aspd'|'maxSp'
type Bonus=[string,Passive,number]
const passives:Record<Exclude<CareerId,'beginner'>,[Bonus,Bonus]>={
  defender:[['steel_wall','def',7],['endurance','maxHp',6]],
  renegade:[['outlaw_grit','atk',5],['restless','aspd',3]],
  swordmaster:[['blade_flow','aspd',4],['keen_edge','atk',4]],
  berserker:[['rage','atk',6],['thick_hide','maxHp',4]],
  fire_wizard:[['combustion','matk',6],['kindling','maxSp',4]],
  ice_wizard:[['permafrost','def',6],['cold_focus','matk',4]],
  apostle:[['grace','regen',8],['devotion','maxSp',6]],
  templar:[['holy_armor','def',6],['zeal','maxHp',5]],
  assassin:[['sleight','aspd',5],['lethality','atk',4]],
  gambler:[['card_sharp','matk',5],['fast_deal','aspd',4]],
  artisan:[['steel_frame','def',5],['fine_tools','atk',4]],
  demolitionist:[['explosives','atk',5],['deep_pockets','maxSp',6]],
  archer:[['bowcraft','atk',4],['rapid_draw','aspd',4]],
  gunner:[['ballistics','atk',6],['reload','aspd',2]],
  chef:[['balanced_diet','maxHp',5],['refreshment','regen',7]],
  food_fighter:[['big_appetite','maxHp',6],['pan_mastery','atk',4]],
  warrior:[['sword_mastery','atk',3],['battle_focus','aspd',2]],
  knight:[['fortitude','maxHp',4],['plate_training','def',6]],
  mage:[['arcana','matk',4],['mana_pool','maxSp',5]],
  priest:[['faith','matk',3],['meditation','regen',6]],
  clown:[['juggling','aspd',3],['tumbling','maxHp',3]],
  craftsman:[['anvil_training','atk',4],['iron_skin','def',5]],
  hunter:[['steady_hand','atk',3],['quick_draw','aspd',3]],
  cook:[['nutrition','maxHp',4],['knife_work','atk',3]],
}
type Rule={name:string,level:number,step:number,requires?:string,stat?:Passive}
export const tree:Record<string,Rule>={}
function build(id:keyof typeof passives){
  const active=activeIds(id)
  active.forEach((key,i)=>{
    const skill=prototypeSkills.get(key)!
    tree[key]={name:skill.name.en,level:skill.level,step:skill.boost?4:15+i*5,requires:id==='assassin' && i===2?active[0]:active[i-1]}
  })
  passives[id].forEach(([key,stat,step],i)=>tree[key]={name:title(key),level:2+i*2,step,stat})
  const ids=[...active,...passives[id].map(([key])=>key)]
  const free=Object.freeze(Object.fromEntries(ids.map((key,i)=>[key,i?0:1])))
  return {ids,free,active,cap:paths.some(p=>p.id===id)?advancedCurve.length+1:jobCap}
}
const kits=new Map(careers.map(c=>[c.id,build(c.id==='beginner'?'warrior':c.id)]))
const warrior=kits.get('warrior')!
export const {ids,free}=warrior
export function points(level:number,ranks:Ranks,kit=warrior) {
  return level-1-kit.ids.reduce((sum,id)=>sum+ranks[id]!-kit.free[id]!,0)
}
export function validRanks(level:number,ranks:Ranks,kit=warrior) {
  if(!ranks || typeof ranks!=='object' || Object.keys(ranks).length!==kit.ids.length ||
     !Number.isInteger(level) || level<1 || level>kit.cap)return false
  return kit.ids.every(id=>{
    const rank=ranks[id]!, rule=tree[id]!
    return Object.hasOwn(ranks,id) && Number.isInteger(rank) && rank>=kit.free[id]! && rank<=maxRank &&
      (!rank || (level>=rule.level && (!rule.requires || ranks[rule.requires]!>=1)))
  }) && points(level,ranks,kit)>=0
}
export function effect(id:string,rank:number) {
  const base=prototypeSkills.get(id)
  return base ? Math.round(base.multiplier*100)+(rank-1)*tree[id]!.step : rank*tree[id]!.step
}

export interface JobSave {
  second?:Omit<JobSave,"second">
  classId:string
  total:number
  ranks:Ranks
}

export class Job {
  private current=0
  private earned=0
  private learned:Ranks=free
  private previous?:Job
  get first():Job|undefined{return this.previous}
  get costs(){return this.previous?advancedCurve:jobCosts}
  get maximum(){return this.previous?advancedMaximum:jobMaximum}
  get level(){return this.current}
  get total(){return this.earned}
  get required(){return this.costs[this.level-1] ?? 0}
  get exp(){return this.total-this.costs.slice(0,Math.max(0,this.level-1)).reduce((a,b)=>a+b,0)}
  private selected:typeof careers[number]=classes[0]
  get kit(){
    return kits.get(this.selected.id)!
  }
  get profile(){return this.selected}
  get active(){return [...this.kit.active,...(this.previous?.kit.active??[])]}
  get combo(){return this.active.some(id=>prototypeSkills.get(id)?.combo)}
  get warrior(){return this.profile.id==='warrior'}
  get advanced(){return this.level>0}
  get ranks():Readonly<Ranks>{return this.learned}
  get available(){return this.advanced ? points(this.level,this.learned,this.kit) : 0}

  snapshot():JobSave {
    const record={classId:this.profile.id,total:this.total,ranks:{...this.learned}}
    return this.previous ? {...this.previous.snapshot(),second:record} : record
  }

  static restore(base:number,data?:JobSave) {
    const job=new Job()
    // Missing or legacy Novice records retain Beginner access.
    if(!Number.isInteger(base) || base<(gmBuild?1:10) || !data)return job
    const profile=firstJob(data.classId)
    if(!profile)return job
    job.selected=profile
    job.learned=job.kit.free
    job.current=1
    if(Number.isSafeInteger(data.total) && data.total>=0 && data.total<=jobMaximum){
      job.earned=data.total
      job.updateLevel()
      if(validRanks(job.level,data.ranks,job.kit))job.learned=Object.freeze({...data.ranks})
    }
    const second=data.second
    if(second && job.advance(gmBuild?50:base,'silverhaven',second.classId,true,()=>{})){
      if(Number.isSafeInteger(second.total) && second.total>=0 && second.total<=job.maximum){
        job.earned=second.total
        job.updateLevel()
        if(validRanks(job.level,second.ranks,job.kit))job.learned=Object.freeze({...second.ranks})
      }
    }
    return job
  }

  advance(base:number,map:MapId,id:string,confirmed:boolean,stopAuto:()=>void) {
    const profile=this.advanced ? paths.find(p=>p.parent===this.profile.id && p.id===id) : firstJob(id)
    if(this.previous || !Number.isInteger(base) || base<(this.advanced?50:10) || map!=='silverhaven' || confirmed!==true ||
       !profile)return false
    stopAuto()
    if(this.advanced)this.previous=Job.restore(base,this.snapshot())
    this.earned=0
    this.selected=profile
    this.learned=this.kit.free
    this.current=1
    return true
  }

  credit(type:Species) {
    if(!this.advanced || !this.required)return
    this.earned=Math.min(this.maximum,this.earned+(rewards[type]??profiles[type].jobExp))
    this.updateLevel()
  }

  private updateLevel() {
    while(this.required && this.exp>=this.required)this.current++
  }

  train(draft:Ranks|null,busy:boolean) {
    if(!this.advanced || busy)return false
    if(draft===null)this.learned=this.kit.free
    else {
      if(!validRanks(this.level,draft,this.kit) || this.kit.ids.some(k=>draft[k]!<this.learned[k]!))return false
      this.learned=Object.freeze({...draft})
    }
    return true
  }

  unlocked(id:string):boolean {
    if(this.previous?.unlocked(id))return true
    if(!this.advanced)return this.kit.active.includes(id)
    return this.kit.active.includes(id) && this.learned[id]!>0
  }

  multiplier(id:string,base:number):number{
    if(this.previous?.unlocked(id))return this.previous.multiplier(id,base)
    if(!this.advanced)return base
    return this.unlocked(id) ? effect(id,this.learned[id]!)/100 : 0
  }
}
