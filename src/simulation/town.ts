import { canStand, type Rect, type World } from './movement.ts'

// Coordinates are relative to the town square. Each prop is anchored at ground level.
const sizes = {
  inn: [126, 50], guild: [126, 50], fountain: [82, 36],
  tree: [24, 18], fence: [56, 8], lamp: [10, 10], stall: [74, 30],
  crate: [20, 16], flowers: [38, 12], banner: [10, 10],
} as const
export type Kind = keyof typeof sizes
interface Prop { id: string; kind: Kind; x: number; y: number; base: Rect }
const props: Prop[] = []

function put(kind: Kind, x: number, y: number) {
  const [width, height] = sizes[kind]
  const base = { x: x - width / 2, y: y - height / 2, width, height }
  props.push({ id: `${kind}:${x},${y}`, kind, x, y, base })
}

put('fountain', 0, -60)
put('inn', -181, -72)
put('guild', 181, -72)
put('stall', 176, 112)
put('crate', 224, 117)
put('crate', 238, 103)
put('stall', -344, 105)
put('crate', -390, 116)

for (const side of [-1, 1]) {
  put('flowers', side * 222, -39)
  put('flowers', side * 138, -39)
  put('lamp', side * 105, -37)
  put('lamp', side * 104, 80)
  put('banner', side * 60, 136)
  put('banner', side * 62, -161)
  put('fence', side * 92, 138)
  put('fence', side * 151, 61)
  put('fence', side * 207, 61)
  put('fence', side * 120, -187)
  put('inn', side * 364, -112)
  put('guild', side * 173, 252)
  for (const [x, y] of [
    [82,-129], [111,-162], [194,-212], [267,-127], [291,-92], [275,-42],
    [344,-202], [408,-182], [413,86], [288,85], [304,125], [256,178],
    [92,199], [360,210], [406,233], [81,-236], [101,257], [335,254],
  ] as const) put('tree', side * x, y)
}
put('tree', -202, 113)
put('tree', -157, 129)
put('tree', -235, 152)
put('flowers', -151, 73)
put('flowers', 152, 74)

export const spawn = { x: 0, y: 14 }
export const town = {
  bounds: { x: -456, y: -276, width: 912, height: 584 },
  props,
  obstacles: props.map(p => p.base),
} satisfies World & { props: Prop[] }

const b = town.bounds
if (!canStand(spawn, town) || new Set(props.map(p => p.id)).size !== props.length ||
  props.some(({ base: r }) => !(r.x >= b.x && r.y >= b.y &&
    r.x + r.width <= b.x + b.width && r.y + r.height <= b.y + b.height))) {
  throw new Error('Invalid Silverhaven layout')
}
