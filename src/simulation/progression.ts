import { Job, type JobSave } from './jobs.ts'
import { monsters, type Actor, type Species } from './entities.ts'

export {baseCurve as requirements} from './curves.ts'
import {baseCurve as requirements} from './curves.ts'
export const levelCap = requirements.length+1
export const maxTotal = requirements.reduce((sum,n)=>sum+n,0)
export const rewards:Partial<Record<Species,number>> = {
  greenleaf_slime:25, horn_rabbit:45, meadow_wolf:80,
}

export function adjustedExp(base:number, difference:number) {
  const percent = difference<=-20 ? 10 : difference<=-11 ? 40 : difference<=-6 ? 75
    : difference<=5 ? 100 : difference<=10 ? 110 : 120
  return Math.max(1,Math.round(base*percent/100))
}

export class Progression {
  private career = new Job()
  get job(){return this.career}
  private base = 1
  private current = 0
  private credited = 0
  // A respawn creates a fresh actor. Old lives can be garbage collected.
  private rewarded = new WeakSet<Actor>()

  get level() { return this.base }
  get exp() { return this.current }
  get total() { return this.credited }
  get required() { return requirements[this.base-1] ?? 0 }

  snapshot() {
    return {level:this.level,exp:this.exp,total:this.total}
  }

  static restore(data?:{level:number,exp:number,total:number},job?:JobSave) {
    const p=new Progression()
    if(!data || !Number.isSafeInteger(data.total) || data.total<0 || data.total>maxTotal)return p
    p.grant(data.total)
    if(p.level!==data.level || p.exp!==data.exp)return new Progression()
    p.career=Job.restore(p.level,job)
    return p
  }

  grant(amount:number) {
    if(!Number.isSafeInteger(amount) || amount<=0)return 0
    const accepted = Math.min(amount,maxTotal-this.credited)
    this.credited+=accepted
    this.current+=accepted
    while(this.base<levelCap && this.current>=this.required) {
      this.current-=this.required
      this.base++
    }
    return accepted
  }

  reward(source:Actor, victim:Actor, onKill?:(victim:Actor)=>void) {
    if(source.type!=='player' || victim.type==='player' || victim.alive ||
       source.faction===victim.faction || this.rewarded.has(victim))return 0
    this.rewarded.add(victim)
    onKill?.(victim)
    this.job.credit(victim.type)
    return this.grant(adjustedExp(rewards[victim.type]??monsters[victim.type].exp,monsters[victim.type].level-this.level))
  }
}
