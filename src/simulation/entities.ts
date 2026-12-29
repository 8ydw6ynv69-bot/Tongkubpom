import { derive, initial } from './status.ts'
import { speed, type Point } from './movement.ts'
import type { Facing } from './facing.ts'

// Distances in world pixels, time in seconds, ASPD in attacks per second.
const base=derive(initial)
export const noviceStats = {
  level: 1, maxHp:base.maxHp, maxSp:base.maxSp, atk:base.atk, def:base.def, aspd:base.aspd,
  range: 36, speed, impact: 0.25,
}
import { profiles,type Species } from './bestiary.ts'
export type { Species }
export const monsters = {
  ...profiles,
  greenleaf_slime: { ...profiles.greenleaf_slime,
    name: 'สไลม์กรีนลีฟ', level: 3, maxHp: 120, maxSp: 0, atk: 8, def: 5, aspd: 0.8,
    range: 24, speed: 24, impact: 0.35, behavior: 'passive', respawn: 5, aggro: 0, leash: 90,
  },
  horn_rabbit: { ...profiles.horn_rabbit,
    name: 'กระต่ายเขาเดี่ยว', level: 5, maxHp: 200, maxSp: 0, atk: 15, def: 8, aspd: 1,
    range: 29, speed: 61, impact: 0.28, behavior: 'retaliatory', respawn: 8, aggro: 0, leash: 168,
  },
  meadow_wolf: { ...profiles.meadow_wolf,
    name: 'หมาป่าทุ่งหญ้า', level: 8, maxHp: 350, maxSp: 0, atk: 25, def: 15, aspd: 1.1,
    range: 32, speed: 72, impact: 0.31, behavior: 'aggressive', respawn: 12, aggro: 124, leash: 212,
  },
} as const

export type State = 'idle' | 'wander' | 'chase' | 'attack' | 'return' | 'dead'
export interface Actor {
  field?: import('./maps.ts').Field
  id: string
  type: Species | 'player'
  faction: 'adventurer' | 'wild'
  position: Point
  facing: Facing
  state: State
  stats: Readonly<typeof noviceStats>
  hp: number
  sp: number
  readonly alive: boolean
  target: string | null
  readyAt: number
  impactAt: number | null
}
export function actor(id: string, type: Actor['type'], position: Point): Actor {
  const stats = type === 'player' ? noviceStats : monsters[type]
  return {
    id, type, faction: type === 'player' ? 'adventurer' : 'wild',
    position, facing: 'S', state: 'idle', stats, hp: stats.maxHp, sp: stats.maxSp,
    get alive() { return this.hp > 0 },
    target: null, readyAt: 0, impactAt: null,
  }
}
function stat(value:number, fallback=0) {
  return Number.isFinite(value) ? Math.max(0,Math.min(value,1_000_000)) : fallback
}

export function damage(atk:number, def:number, multiplier=1, critical=1) {
  const hit = stat(atk)*stat(multiplier,1)*100/(100+stat(def))*stat(critical,1)
  return Math.min(Number.MAX_SAFE_INTEGER,Math.max(1,Math.round(hit)))
}
export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
