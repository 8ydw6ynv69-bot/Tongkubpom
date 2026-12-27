// The runtime admits only the supported subset. Future definitions can add
// delivery and outcome handlers without branching on an actor's class.
export interface SkillDefinition {
  version: 1
  id: string
  level: number
  name: { th: string; en: string }
  description: { th: string; en: string }
  icon: string
  category: 'active' | 'passive'
  delivery: 'melee' | 'projectile' | 'instant'
  damageType: 'physical' | 'magical' | 'healing' | 'buff' | 'debuff' | 'summon'
  target: 'hostile' | 'ally' | 'self' | 'area'
  element?: string
  requirements?: {
    classes?: readonly string[]
    equipment?: readonly string[]
    prerequisites?: readonly {id:string; level:number}[]
  }
  multiplier: number
  cost: number
  cooldown: number
  range: number
  windup: number
  impact: number
  recovery: number
  animation: string
  effect: string
  interruptible: boolean
  combo?: {chain:string; stage:number; window:number}
}

export type Rejection = 'invalid' | 'dead' | 'map' | 'target' | 'hostility' | 'unreachable'
  | 'unknownSkill' | 'sp' | 'cooldown' | 'busy' | 'expired'
export type Command =
  | { kind:'select'; id:string }
  | { kind:'attack' | 'cancel' }
  | { kind:'walk'; point:import('./movement.ts').Point }
  | { kind:'cast'; skill:string }

const id = (v:unknown) => typeof v === 'string' && /^[a-z][a-z0-9_]*$/.test(v)
const positive = (n:number) => Number.isFinite(n) && n > 0
const localized = (t:SkillDefinition['name']) => t && typeof t.en==='string' && t.en.trim() &&
  typeof t.th==='string' && t.th.trim()

export function skillBook(definitions: readonly SkillDefinition[]) {
  const book = new Map<string,SkillDefinition>()
  for (const s of definitions) {
    const c = s?.combo
    if (!s || s.version!==1 || !id(s.id) || book.has(s.id) || !localized(s.name) ||
        !localized(s.description) || !id(s.icon) || !id(s.animation) || !id(s.effect) ||
        s.category!=='active' || s.delivery!=='melee' || s.damageType!=='physical' ||
        s.target!=='hostile' || s.element!==undefined || s.requirements!==undefined ||
        !Number.isInteger(s.level) || s.level<1 || !Number.isInteger(s.cost) || s.cost<0 ||
        ![s.multiplier,s.range,s.cooldown,s.windup,s.impact,s.recovery].every(positive) ||
        s.impact<s.windup || s.interruptible!==true ||
        (c!==undefined && (!c || !id(c.chain) || !Number.isInteger(c.stage) || c.stage<1 || !positive(c.window)))) {
      throw new Error('Invalid or unsupported skill definition: '+s?.id)
    }
    book.set(s.id,s)
  }
  return book as ReadonlyMap<string,SkillDefinition>
}
