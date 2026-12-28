import type { Species } from './entities.ts'
import type { MapId } from './maps.ts'
import { prototypeSkills } from './skills.ts'

import { classes, firstJob } from './classes.ts'
export { classes }
export const jobHall={x:-127,y:15}
export const jobCosts=[60,80,100,130,160,200,240,280,320]
export const jobCap=jobCosts.length+1
export const jobMaximum=jobCosts.reduce((a,b)=>a+b,0)
const rewards:Record<Species,number>={greenleaf_slime:15,horn_rabbit:25,meadow_wolf:45}
export const maxRank=5
export const free=Object.freeze({quick_slash:1,cross_blade:0,rising_strike:0,sword_mastery:0,battle_focus:0})
export type SkillId=keyof typeof free
export type Ranks=Record<SkillId,number>
export const ids=Object.keys(free) as SkillId[]
export const tree:Record<SkillId,{name:string,level:number,step:number,requires?:SkillId,stat?:'atk'|'aspd'}>={
  quick_slash:{name:'Quick Slash',level:1,step:15},
  cross_blade:{name:'Cross Blade',level:3,step:20,requires:'quick_slash'},
  rising_strike:{name:'Rising Strike',level:5,step:25,requires:'cross_blade'},
  sword_mastery:{name:'Sword Mastery',level:2,step:3,stat:'atk'},
  battle_focus:{name:'Battle Focus',level:4,step:2,stat:'aspd'},
}
export function points(level:number,ranks:Ranks) {
  return level-1-ids.reduce((sum,id)=>sum+ranks[id]-free[id],0)
}
export function validRanks(level:number,ranks:Ranks) {
  if(!ranks || typeof ranks!=='object' || Object.keys(ranks).length!==ids.length ||
     !Number.isInteger(level) || level<1 || level>jobCap)return false
  return ids.every(id=>{
    const rank=ranks[id], rule=tree[id]
    return Object.hasOwn(ranks,id) && Number.isInteger(rank) && rank>=free[id] && rank<=maxRank &&
      (!rank || (level>=rule.level && (!rule.requires || ranks[rule.requires]>=1)))
  }) && points(level,ranks)>=0
}
export function effect(id:SkillId,rank:number) {
  const base=prototypeSkills.get(id)
  return base ? Math.round(base.multiplier*100)+(rank-1)*tree[id].step : rank*tree[id].step
}

export interface JobSave {
  classId:string
  total:number
  ranks:Ranks
}

export class Job {
  private current=0
  private earned=0
  private learned:Ranks=free
  get level(){return this.current}
  get total(){return this.earned}
  get required(){return jobCosts[this.level-1] ?? 0}
  get exp(){return this.total-jobCosts.slice(0,Math.max(0,this.level-1)).reduce((a,b)=>a+b,0)}
  private selected:typeof classes[number]=classes[0]
  get profile(){return this.selected}
  get warrior(){return this.profile.id==='warrior'}
  get advanced(){return this.level>0}
  get ranks():Readonly<Ranks>{return this.learned}
  get available(){return this.advanced ? points(this.level,this.learned) : 0}

  snapshot():JobSave {
    return {classId:this.profile.id,total:this.total,ranks:{...this.learned}}
  }

  static restore(base:number,data?:JobSave) {
    const job=new Job()
    // Missing or legacy Novice records retain Beginner access.
    if(base!==10 || !data)return job
    const profile=firstJob(data.classId)
    if(!profile)return job
    job.selected=profile
    job.current=1
    if(Number.isSafeInteger(data.total) && data.total>=0 && data.total<=jobMaximum){
      job.earned=data.total
      job.updateLevel()
      if(validRanks(job.level,data.ranks))job.learned=Object.freeze({...data.ranks})
    }
    return job
  }

  advance(base:number,map:MapId,id:string,confirmed:boolean,stopAuto:()=>void) {
    const profile=firstJob(id)
    if(this.advanced || base!==10 || map!=='silverhaven' || confirmed!==true ||
       !profile)return false
    stopAuto()
    this.selected=profile
    this.current=1
    return true
  }

  credit(type:Species) {
    if(!this.advanced || !this.required)return
    this.earned=Math.min(jobMaximum,this.earned+rewards[type])
    this.updateLevel()
  }

  private updateLevel() {
    while(this.required && this.exp>=this.required)this.current++
  }

  train(draft:Ranks|null,busy:boolean) {
    if(!this.advanced || busy)return false
    if(draft===null)this.learned=free
    else {
      if(!validRanks(this.level,draft) || ids.some(k=>draft[k]<this.learned[k]))return false
      this.learned=Object.freeze({...draft})
    }
    return true
  }

  unlocked(id:string) {
    return !this.advanced || (prototypeSkills.has(id) && this.learned[id as SkillId]>0)
  }

  multiplier(id:string,base:number){
    if(!this.advanced)return base
    const key=id as SkillId
    return this.unlocked(id) ? effect(key,this.learned[key])/100 : 0
  }
}
