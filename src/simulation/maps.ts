import { spawn, town } from './town.ts'
import { canStand, type Point } from './movement.ts'
import { distance } from './entities.ts'

const grove = [
  [-413,-90],[-379,-109],[-354,112],[-325,128],[-388,201],[-264,-167],
  [-228,202],[-198,216],[-170,-82],[-135,-103],[-96,94],[-70,117],
  [-44,-231],[-17,-210],[7,-231],[55,-64],[80,-82],[136,138],[167,150],
  [194,245],[247,55],[276,77],[327,-118],[350,-95],[410,-214],[409,182],[370,193],
] as const
const props = grove.map(([x,y])=>({
  kind: 'tree' as const, id: `tree:${x},${y}`, x,y,
  base: {x:x-12,y:y-9,width:24,height:18},
}))
export const safeEdge = -252
export type MapId = 'silverhaven' | 'greenleaf_meadow'
interface Area extends Omit<typeof town,'props'> {
  props: readonly (typeof town.props)[number][]
  id: MapId
  title: string
  label: string
  spawn: Point
  portal: { at: Point; to: MapId; landing: Point }
}
const entrance = {x:-320,y:14}
export const maps: Record<MapId, Area> = {
  silverhaven: {
    ...town, id:'silverhaven', title:'ซิลเวอร์เฮเวน', label:'SILVERHAVEN', spawn,
    portal: {at:{x:144,y:12}, to:'greenleaf_meadow', landing:entrance},
  },
  greenleaf_meadow: {
    bounds: {...town.bounds}, props, obstacles: props.map(p=>p.base),
    id:'greenleaf_meadow', title:'ทุ่งกรีนลีฟ', label:'GREENLEAF · 1–10', spawn:entrance,
    portal: {at:{x:-407,y:14}, to:'silverhaven', landing:{x:78,y:12}},
  },
}
export function isMap(id: unknown): id is MapId {
  return typeof id === 'string' && Object.hasOwn(maps,id)
}
export const inPortal = (id: MapId, p: Point) => distance(maps[id].portal.at,p) <= 17
for (const area of Object.values(maps)) {
  const {to, landing, at} = area.portal
  if (!canStand(area.spawn,area) || !canStand(at,area) || !canStand(landing,maps[to]) ||
      inPortal(to,landing)) throw new Error('Unsafe portal in '+area.id)
}
