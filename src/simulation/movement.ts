export interface Point { x: number; y: number }
export interface Rect extends Point { width: number; height: number }
export interface World {
  bounds: Rect
  obstacles: readonly Rect[]
  geometry?: {
    stand(x:number,y:number):boolean
    visible(a:Point,b:Point):boolean
    corners:Point[]
  }
}

export const speed = 88
// The position represents the middle of the footprint, independent of sprite height.
export const feet = { x: 6, y: 4 }

export function direction(input: Point): Point {
  if (!Number.isFinite(input.x) || !Number.isFinite(input.y) || (!input.x && !input.y)) {
    return { x: 0, y: 0 }
  }
  const angle = Math.round(Math.atan2(input.y, input.x) / (Math.PI / 4))
  const x = Math.round(Math.cos(angle * Math.PI / 4)) || 0
  const y = Math.round(Math.sin(angle * Math.PI / 4)) || 0
  const scale = x && y ? Math.SQRT1_2 : 1
  return { x: x * scale, y: y * scale }
}

export function canStand({ x, y }: Point, world: World): boolean {
  return canStandAt(x, y, world)
}

function canStandAt(x: number, y: number, {bounds, obstacles, geometry}: World) {
  if (geometry) return geometry.stand(x,y)
  const left = x - feet.x, right = x + feet.x
  const top = y - feet.y, bottom = y + feet.y
  if (!(left >= bounds.x && right <= bounds.x + bounds.width &&
        top >= bounds.y && bottom <= bounds.y + bounds.height)) return false
  for (const r of obstacles) {
    if (left < r.x + r.width && right > r.x && top < r.y + r.height && bottom > r.y) return false
  }
  return true
}

export function move(start: Point, input: Point, seconds: number, world: World, multiplier=1): Point {
  if (!Number.isFinite(seconds) || seconds <= 0) return start
  const d = direction(input)
  if (!d.x && !d.y) return start
  // Limit resumed frames, then walk at most one pixel per step to prevent tunneling.
  const distance = speed * multiplier * Math.min(seconds, 0.1)
  const steps = Math.ceil(distance)
  const dx = d.x * distance / steps, dy = d.y * distance / steps
  let { x, y } = start
  for (let i = 0; i < steps; i++) {
    if (dx && canStandAt(x + dx, y, world)) x += dx
    if (dy && canStandAt(x, y + dy, world)) y += dy
  }
  return { x, y }
}
