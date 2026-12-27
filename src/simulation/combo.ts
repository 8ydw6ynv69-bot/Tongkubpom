import { epsilon } from './session.ts'
import type { SkillDefinition } from './skills.ts'

interface ChainState {
  target:string
  stage:number
  next:SkillDefinition
  until:number
  reserved:boolean
}

// The deadline gates entry into windup. A reserved follow-up can land after it.
export class Combo {
  current?: ChainState
  private next = new Map<string,SkillDefinition>()

  constructor(book: ReadonlyMap<string,SkillDefinition>) {
    for (const skill of book.values()) {
      const c = skill.combo
      if (!c) continue
      for (const candidate of book.values()) {
        if (candidate.combo?.chain===c.chain && candidate.combo.stage===c.stage+1)
          this.next.set(skill.id,candidate)
      }
    }
  }

  reset() { this.current = undefined }

  expire(now:number) {
    if (this.current && !this.current.reserved && now>this.current.until+epsilon) this.reset()
  }

  begin(skill:SkillDefinition, target:string, now:number) {
    this.expire(now)
    const c = this.current
    if (c && c.target===target && c.next.id===skill.id) c.reserved = true
    else this.reset()
  }

  impact(skill:SkillDefinition, target:string, now:number) {
    const c = this.current
    this.reset()
    const data = skill.combo
    if (!data || (data.stage!==1 &&
        (!c?.reserved || c.target!==target || c.next.id!==skill.id))) return 0
    const next = this.next.get(skill.id)
    if (next) this.current = {target,stage:data.stage,next,until:now+data.window,reserved:false}
    return data.stage
  }
}
