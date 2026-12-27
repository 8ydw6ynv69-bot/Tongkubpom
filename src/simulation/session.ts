import { actor } from './entities.ts'
import { maps } from './maps.ts'

export const resourceRules = { fighting:1, resting:3, delay:5 }
export const criticalRules = { chance:.05, multiplier:1.5 }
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

  hostile() { this.lastHostile = this.time }

  advance(dt:number) {
    if (!Number.isFinite(dt) || dt<=0 || !this.player.alive) return
    const fighting = Math.min(dt,Math.max(0,this.lastHostile+resourceRules.delay-this.time))
    this.time += dt
    const p = this.player
    const gain = fighting*resourceRules.fighting + (dt-fighting)*resourceRules.resting
    p.sp = Math.min(p.stats.maxSp, Math.max(0,p.sp+gain))
  }
}
