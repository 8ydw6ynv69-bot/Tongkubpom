import { canStand, feet, move, speed, type Point, type World } from './movement.ts'

function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

// Sweep the entire footprint along the segment. Intersect the time intervals
// inside each expanded rectangle on both axes, including diagonal grazes.
// Touching a wall at an endpoint or walking parallel to it is allowed.
export function clearSegment(a: Point, b: Point, world: World): boolean {
  return canStand(a, world) && canStand(b, world) && visible(a, b, world)
}

// The planner has already validated its endpoints.
function visible(a: Point, b: Point, world: World): boolean {
  if (world.geometry) return world.geometry.visible(a,b)
  const dx = b.x - a.x, dy = b.y - a.y
  for (const r of world.obstacles) {
    const left = r.x - feet.x, right = r.x + r.width + feet.x
    const top = r.y - feet.y, bottom = r.y + r.height + feet.y
    if ((a.x <= left && b.x <= left) || (a.x >= right && b.x >= right) ||
        (a.y <= top && b.y <= top) || (a.y >= bottom && b.y >= bottom)) continue
    if (!dx || !dy) return false
    const enterX = ((dx > 0 ? left : right) - a.x) / dx
    const exitX = ((dx > 0 ? right : left) - a.x) / dx
    const enterY = ((dy > 0 ? top : bottom) - a.y) / dy
    const exitY = ((dy > 0 ? bottom : top) - a.y) / dy
    if (Math.max(enterX, enterY) <= Math.min(exitX, exitY)) return false
  }
  return true
}

// Visibility-graph A* for the static, axis-aligned town. Direct sight lines
// also provide waypoint smoothing. Only start/goal links change between taps.
export function createPlanner(world: World) {
  const corners: Point[] = world.geometry?.corners ?? []
  if (!world.geometry) for (const r of world.obstacles) {
    for (const x of [r.x - feet.x - 0.5, r.x + r.width + feet.x + 0.5]) {
      for (const y of [r.y - feet.y - 0.5, r.y + r.height + feet.y + 0.5]) {
        if (canStand({ x, y }, world)) corners.push({ x, y })
      }
    }
  }

  const count = corners.length
  const edges = new Int8Array(count * count)
  const costs = new Float64Array(count)
  const scores = new Float64Array(count)
  const previous = new Int32Array(count)
  const closed = new Uint8Array(count)

  return function plan(start: Point, goal: Point): Point[] | null {
    if (!canStand(start, world) || !canStand(goal, world)) return null
    if (visible(start, goal, world)) return [goal]

    closed.fill(0)
    previous.fill(-1)
    for (let i = 0; i < count; i++) {
      const p = corners[i]!
      costs[i] = visible(start, p, world) ? distance(start, p) : Infinity
      scores[i] = costs[i]! + distance(p, goal)
    }

    // A linear minimum over the town's few hundred corners avoids queue churn.
    for (let step = 0; step < count; step++) {
      let best = Infinity, current = -1
      for (let i = 0; i < count; i++) {
        if (!closed[i] && scores[i]! < best) {
          current = i
          best = scores[i]!
        }
      }
      if (current === -1) break
      const from = corners[current]!
      if (visible(from, goal, world)) {
        const path = [goal]
        for (let i = current; i !== -1; i = previous[i]!) path.push(corners[i]!)
        return path.reverse()
      }
      closed[current] = 1
      for (let i = 0; i < count; i++) {
        if (closed[i]) continue
        const to = corners[i]!
        const cost = costs[current]! + distance(from, to)
        if (cost >= costs[i]!) continue
        const index = current * count + i
        if (!edges[index]) {
          edges[index] = edges[i * count + current] = visible(from, to, world) ? 1 : -1
        }
        if (edges[index] === -1) continue
        costs[i] = cost
        scores[i] = cost + distance(to, goal)
        previous[i] = current
      }
    }
    return null
  }
}

export function createWalker(world: World, start: Point, pace = speed, plan = createPlanner(world)) {
  let allowed: ((point:Point)=>boolean) | undefined
  let position = start
  let route: Point[] | null = null
  let index = 0

  function cancel() {
    route = null
    index = 0
  }

  let multiplier=1
  function update(input: Point, seconds: number) {
    if (input.x || input.y) {
      cancel()
      position = move(position, input, seconds, world,multiplier)
      return
    }
    if (!route || !Number.isFinite(seconds)) return
    // Spend leftover distance on the next segment, even at low frame rates.
    let budget = Math.min(seconds, 0.1) * pace * multiplier
    while (route && budget > 0) {
      const target = route[index]!
      const length = distance(position, target)
      const next = length <= budget ? target : {
        x: position.x + (target.x - position.x) * budget / length,
        y: position.y + (target.y - position.y) * budget / length,
      }
      if (!clearSegment(position, next, world) || (length > budget && !distance(position, next))) {
        cancel()
        return
      }
      position = next
      budget -= length
      if (next === target && ++index === route.length) cancel()
    }
  }

  return {
    limit(check?: (point:Point)=>boolean) { allowed=check },
    get position() { return position },
    get destination() { return route?.[route.length - 1] },
    select(goal: Point) {
      cancel()
      route = plan(position, goal)
      if (allowed && route && !route.every(allowed)) cancel()
      return route !== null
    },
    setMultiplier(value:number){multiplier=Number.isFinite(value)&&value>0?value:1},
    cancel, update,
  }
}
