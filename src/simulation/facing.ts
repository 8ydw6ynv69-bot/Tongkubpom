export const directions = ['S','SE','E','NE','N','NW','W','SW'] as const
export type Facing = typeof directions[number]

export function facingFor(dx: number, dy: number, previous: Facing): Facing {
  if (!dx && !dy) return previous
  return directions[(Math.round(Math.atan2(dx,dy) * 4 / Math.PI) + 8) % 8]!
}
