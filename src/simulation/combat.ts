import { actor, type Actor } from './entities.ts'
import type { Point } from './movement.ts'
import { createWalker } from './navigation.ts'
import { createSpawns, pursue, reachable, step, stop, type Fighter } from './spawns.ts'

export type Command =
  | { kind:'select'; id:string }
  | { kind:'attack' | 'cancel' }
  | { kind:'walk'; point:Point }

export type CombatEvent = {
  kind:'swing' | 'impact'
  source: string
  target: string
  time: number
}
const tick = 1/60
const idle = { x:0, y:0 }

// One meadow visit owns a roster, an independent simulation clock and its pending attacks.
export function createCombat(walker: ReturnType<typeof createWalker>) {
  const spawns = createSpawns()
  const player = actor('player','player',walker.position)
  const hero: Fighter = {unit:player,walker,planAt:0}
  const events: CombatEvent[] = []
  let now = 0, remainder = 0, continuing = false

  function selected() {
    if (!player.target) return
    for (const s of spawns.slots) if (s.unit.id === player.target && s.unit.alive) return s
  }

  function cancel() {
    continuing = false
    stop(hero,player.alive?'idle':'dead')
  }

  function command(c: Command): boolean {
    if (!player.alive) return false
    switch (c.kind) {
      case 'cancel': cancel(); return true
      case 'walk':
        cancel()
        return walker.select(c.point)
      case 'select': {
        if (player.target === c.id && selected()) return true
        cancel()
        if (!spawns.slots.some(s=>s.unit.alive && s.unit.id===c.id)) return false
        player.target = c.id
        return true
      }
      case 'attack':
        if (!selected()) return false
        continuing = true
        return true
    }
  }

  // Padded screen hit areas never enter the combat range calculation.
  function pick(point: Point, radius: number) {
    let best: Actor | undefined
    for (const {unit} of spawns.slots) {
      if (!unit.alive) continue
      const d = Math.hypot(point.x-unit.position.x,point.y-unit.position.y+14)
      if (d <= radius) {
        best = unit
        radius = d
      }
    }
    return best
  }

  function attack(a: Actor, b: Actor) {
    if (!a.alive || !b.alive || a.target !== b.id) return
    if (a.impactAt !== null) {
      if (now+1e-9 < a.impactAt) return
      a.impactAt = null
      if (reachable(a,b)) events.push({kind:'impact',source:a.id,target:b.id,time:now})
    }
    if (now+1e-9 < a.readyAt || !reachable(a,b)) return
    a.impactAt = now+a.stats.impact
    a.readyAt = now+1/a.stats.aspd
    events.push({kind:'swing',source:a.id,target:b.id,time:now})
  }

  function simulate(input: Point) {
    now += tick
    const target = selected()
    if (player.target && !target) cancel()
    if (continuing && target && !pursue(hero,target.unit,now)) cancel()
    if (player.alive && player.impactAt === null) step(hero,tick,input)
    spawns.update(player,now,tick)
    if (continuing && target) attack(player,target.unit)
    for (const s of spawns.slots) if (s.unit.target) attack(s.unit,player)
  }

  function update(seconds: number, input = idle) {
    if (!Number.isFinite(seconds) || seconds <= 0) return
    if (input.x || input.y) cancel()
    // Discard suspended time instead of simulating an unseen barrage after resuming.
    remainder += Math.min(seconds,0.5)
    while (remainder+1e-9 >= tick) {
      simulate(input)
      remainder -= tick
    }
  }

  return { player, slots:spawns.slots, command, update, selected, pick, events,
    get time() { return now }, get attacking() { return continuing } }
}

export type Combat = ReturnType<typeof createCombat>
