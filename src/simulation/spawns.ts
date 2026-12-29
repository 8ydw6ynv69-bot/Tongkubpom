import { actor, distance, monsters, type Actor, type Species } from './entities.ts'
import { canStand, type Point, type World } from './movement.ts'
import { clearSegment, createPlanner, createWalker } from './navigation.ts'
import { facingFor } from './facing.ts'
import { roster } from './bestiary.ts'
import { maps, safeEdge,type Field } from './maps.ts'

export const zones = [
  { type:'greenleaf_slime', x:-166, y:22, radius:68, count:3 },
  { type:'greenleaf_slime', x:-102, y:-173, radius:44, count:2 },
  { type:'horn_rabbit', x:20, y:109, radius:66, count:2 },
  { type:'horn_rabbit', x:122, y:-150, radius:56, count:2 },
  { type:'meadow_wolf', x:248, y:-22, radius:47, count:2 },
  { type:'meadow_wolf', x:310, y:182, radius:46, count:2 },
] satisfies Zone[]
interface Zone extends Point { type: Species; radius: number; count: number }
export const aiInterval = 0.2
const idle = { x:0, y:0 }
// The protected entrance is outside the monster navigation graph.
function habitatFor({bounds,obstacles}:World):World {
  return {
    bounds: {...bounds,x:safeEdge,width:bounds.x+bounds.width-safeEdge},
    obstacles,
  }
}
export const habitat=habitatFor(maps.greenleaf_meadow)

export interface Fighter {
  unit: Actor
  walker: ReturnType<typeof createWalker>
  planAt: number
}
export interface Slot extends Fighter {
  zone: Zone
  home: Point
  thinkAt: number
  wanderAt: number
  respawnAt: number
}

export function stop(f: Fighter, state: Actor['state']='idle') {
  f.walker.cancel()
  f.unit.state = state
  f.unit.target = null
  f.unit.impactAt = null
  f.planAt = 0
}

export function step(f: Fighter, seconds: number, input = idle) {
  const {unit,walker} = f
  const before = unit.position
  walker.update(input,seconds)
  unit.position = walker.position
  unit.facing = facingFor(unit.position.x-before.x,unit.position.y-before.y,unit.facing)
}

export function reachable(a: Actor,b: Actor,range=a.stats.range) {
  return a.alive && b.alive && a.faction !== b.faction &&
    a.position.x > safeEdge && b.position.x > safeEdge &&
    distance(a.position,b.position) <= range && clearSegment(a.position,b.position,maps[a.field??b.field??'greenleaf_meadow'])
}

// Both factions follow a snapshot of a moving goal. Only refresh a stale route.
export function pursue(f: Fighter, target: Actor, now: number, range=f.unit.stats.range) {
  const {unit,walker} = f
  if (reachable(unit,target,range)) {
    walker.cancel()
    unit.facing = facingFor(target.position.x-unit.position.x,target.position.y-unit.position.y,unit.facing)
    unit.state = 'attack'
    return true
  }
  unit.state = 'chase'
  if (unit.impactAt !== null || now < f.planAt) return true
  const goal = walker.destination
  f.planAt = now + aiInterval
  if (goal && distance(goal,target.position)<6) return true
  return walker.select(target.position)
}

let generation = 0
export function createSpawns(start=0,field:Field='greenleaf_meadow') {
  const prefix = ++generation
  const slots: Slot[] = []
  const habitat=habitatFor(maps[field])
  const plan = createPlanner(habitat)
  let serial = 0
  function spawn(zone: Zone, index: number, now: number, avoid?:Point): Slot | undefined {
    // Even initial spacing, with a bounded spiral search around blocked points.
    for (let i=0;i<64;i++) {
      const angle = Math.PI/2 + 2*Math.PI*index/zone.count + i*2.4
      const r = zone.radius * (i === 0 ? .72 : Math.sqrt(i/64))
      const home = { x:zone.x+r*Math.cos(angle), y:zone.y+r*Math.sin(angle) }
      if (avoid && distance(home,avoid)<24) continue
      if (!canStand(home,habitat) || slots.some(s=>s.unit.alive && distance(s.unit.position,home)<24)) continue
      const unit = actor(`mob-${prefix}-${++serial}`,zone.type,home)
      unit.field=field
      return { unit, zone, home, walker:createWalker(habitat,home,unit.stats.speed,plan),
        thinkAt:now, wanderAt:now+2+serial%5, respawnAt:0, planAt:0 }
    }
  }
  const ids=roster[field]
  const local:Zone[]=zones.map((z,i)=>({...z,type:ids[Math.floor(i/2)]!}))
  local.push(
    {type:ids[3],x:70,y:210,radius:32,count:1},
    {type:ids[4],x:-110,y:220,radius:32,count:1},
    {type:ids[5],x:260,y:-195,radius:30,count:1},
  )
  if(field==='greenleaf_meadow'){
    Object.assign(local[5]!,{x:740,y:64})
    Object.assign(local[6]!,{x:970,y:263})
    Object.assign(local[8]!,{x:873,y:-234})
  }
  for (const zone of local) for (let i=0;i<zone.count;i++) {
    const slot = spawn(zone,i,start)
    if (slot) slots.push(slot)
  }

  function homeward(s: Slot) {
    stop(s,'return')
    if (!s.walker.select(s.home)) {
      s.walker = createWalker(habitat,s.home,s.unit.stats.speed,plan)
      s.unit.position = s.home
    }
  }

  function think(s: Slot, player: Actor, now: number) {
    const {unit,zone,walker} = s
    const data = monsters[zone.type]
    if (unit.state === 'return') {
      if (!walker.destination) {
        unit.state = 'idle'
        unit.hp = data.maxHp
        s.wanderAt = now+2
      }
      return
    }
    const available = player.alive && canStand(player.position,habitat) &&
      distance(player.position,s.home) <= data.leash
    if (unit.target && (!available || distance(unit.position,s.home) > data.leash)) return homeward(s)
    if (available && data.behavior === 'aggressive' && distance(unit.position,player.position) <= data.aggro)
      unit.target = player.id
    if (unit.target) return
    if (!walker.destination) unit.state = 'idle'
    if (now < s.wanderAt) return
    s.wanderAt = now + 3 + Math.random()*3
    const theta = Math.random()*2*Math.PI
    const p = {x:s.home.x+Math.cos(theta)*17,y:s.home.y+Math.sin(theta)*17}
    if (distance(zone,p)<=zone.radius && clearSegment(unit.position,p,habitat) && walker.select(p))
      unit.state = 'wander'
  }

  function update(player: Actor, now: number, seconds: number) {
    for (const s of slots) {
      const u = s.unit
      if (!u.alive) {
        if (now+1e-9 >= s.respawnAt) {
          const next = spawn(s.zone,0,now)
          if (next) Object.assign(s,next)
          else s.respawnAt = now+1
        }
        continue
      }
      if (now >= s.thinkAt) {
        s.thinkAt = now + aiInterval
        think(s,player,now)
      }
      if (u.target && (!player.alive || player.position.x <= safeEdge ||
          !pursue(s,player,now))) homeward(s)
      if (s.walker.destination && u.impactAt === null) step(s,seconds)
    }
  }
  return { slots, update, spawn }
}
