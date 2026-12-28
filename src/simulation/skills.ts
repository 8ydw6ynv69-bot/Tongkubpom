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
  | 'locked' | 'unknownSkill' | 'sp' | 'cooldown' | 'busy' | 'expired'
export type Command =
  | { kind:'pickup'; id:number }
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
        s.target!=='hostile' || s.element!==undefined || (s.requirements!==undefined &&
          (!s.requirements || Object.keys(s.requirements).some(k=>k!=='equipment') ||
           !Array.isArray(s.requirements.equipment) || !s.requirements.equipment.length ||
           !s.requirements.equipment.every(id))) ||
        !Number.isInteger(s.level) || s.level<1 || !Number.isInteger(s.cost) || s.cost<0 ||
        ![s.multiplier,s.range,s.cooldown,s.windup,s.impact,s.recovery].every(positive) ||
        s.impact<s.windup || s.interruptible!==true ||
        (c!==undefined && (!c || !id(c.chain) || !Number.isInteger(c.stage) || c.stage<1 || !positive(c.window)))) {
      throw new Error('Invalid or unsupported skill definition: '+s?.id)
    }
    book.set(s.id,s)
  }
  const chains = new Map<string,Set<number>>()
  for (const {combo:c} of book.values()) {
    if (!c) continue
    const stages = chains.get(c.chain) ?? new Set<number>()
    if (stages.has(c.stage)) throw new Error('Duplicate combo stage')
    stages.add(c.stage)
    chains.set(c.chain,stages)
  }
  for (const stages of chains.values()) {
    for (let n=1;n<=stages.size;n++) if (!stages.has(n)) throw new Error('Missing combo stage')
  }
  return book as ReadonlyMap<string,SkillDefinition>
}

const melee = {
  version:1, level:1, category:'active', delivery:'melee', damageType:'physical', target:'hostile',
  range:36, interruptible:true,
} as const
const chain = 'novice_blade'
export const prototypeSkills = skillBook([
  {
    ...melee, id:'quick_slash', name:{th:'ฟันฉับไว',en:'Quick Slash'},
    description:{th:'ฟันศัตรูอย่างรวดเร็ว',en:'Strike one foe with a quick cut.'},
    icon:'gold_arc', animation:'sweep', effect:'gold_arc',
    multiplier:1.2, cost:5, cooldown:2, windup:.12, impact:.12, recovery:.18,
    combo:{chain,stage:1,window:3},
  },
  {
    ...melee, id:'cross_blade', name:{th:'ดาบกากบาท',en:'Cross Blade'},
    description:{th:'ฟันไขว้ สร้างความเสียหายหนึ่งครั้ง',en:'Cross two blades for a single hit.'},
    icon:'azure_cross', animation:'cross', effect:'azure_cross',
    multiplier:1.8, cost:8, cooldown:4, windup:.18, impact:.18, recovery:.22,
    combo:{chain,stage:2,window:3},
  },
  {
    ...melee, id:'rising_strike', name:{th:'ดาบทะยาน',en:'Rising Strike'},
    description:{th:'ตวัดดาบขึ้นอย่างรุนแรง',en:'Deliver a powerful upward slash.'},
    icon:'rising_flare', animation:'rise', effect:'rising_flare',
    multiplier:2.5, cost:12, cooldown:6, windup:.22, impact:.22, recovery:.35,
    combo:{chain,stage:3,window:3},
  },
])
