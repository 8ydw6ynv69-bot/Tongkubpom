import { meadowBounds, landmarks, river } from './meadow.ts'
import { spawn, town, type Kind } from './town.ts'
import { canStand, type World, type Rect, type Point } from './movement.ts'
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
const meadowProps = [
  ...props,
  ...[[624,-329],[656,-354],[1040,-276],[1009,-259],[882,-122],[640,111],[663,128],
    [862,184],[954,366],[993,381],[402,354],[-94,357],[-65,373],[-413,-316],[339,-360]]
    .map(([x=0,y=0])=>({kind:'tree' as const,id:'oak:'+x+','+y,x,y,base:{x:x-12,y:y-9,width:24,height:18}})),
  ...landmarks,
]
export const safeEdge = -252
export const fields=['greenleaf_meadow','whisperwood_forest','crystal_cavern','sunscar_desert','frostpeak_mountains','dragons_abyss'] as const
export type Field=typeof fields[number]
export type MapId='silverhaven'|Field
interface Portal { at:Point; to:MapId; landing:Point }
interface Area extends World {
  props: readonly (Point & {kind:Kind; id:string; base?:Rect})[]
  id: MapId
  title: string
  label: string
  spawn: Point
  portal: Portal
  onward?: Portal
  tint?: number
}
const entrance = {x:-320,y:14}
// Shared collision template for navigation, drops and patrols.
function field(id:Field,title:string,label:string,tint?:number):Area{
  const index=fields.indexOf(id), next=fields[index+1]
  return {
    bounds: { x:-456, y:-276, width:912, height:584 }, props, obstacles: props.map(p=>p.base),
    id,title,label,tint,spawn:entrance,
    portal:{at:{x:-407,y:14},to:fields[index-1]??'silverhaven',landing:{x:index===1?1010:index?349:78,y:12}},
    onward:next?{at:{x:index===0?1070:407,y:14},to:next,landing:entrance}:undefined,
  }
}
export const maps: Record<MapId, Area> = {
  silverhaven: {
    ...town, id:'silverhaven', title:'ซิลเวอร์เฮเวน', label:'SILVERHAVEN', spawn,
    portal: {at:{x:144,y:12}, to:'greenleaf_meadow', landing:entrance},
  },
  greenleaf_meadow:{...field(fields[0],'ทุ่งกรีนลีฟ','GREENLEAF · 1–10 HD'),bounds:meadowBounds,props:meadowProps,obstacles:[...river,...meadowProps.map(p=>p.base)]},
  whisperwood_forest:field(fields[1],'ป่ากระซิบ','Whisperwood Forest · 10–20',0x83caa2),
  crystal_cavern:field(fields[2],'ถ้ำผลึก','Crystal Cavern · 20–30',0xb293fa),
  sunscar_desert:field(fields[3],'ทะเลทรายสุริยัน','Sunscar Desert · 30–40',0xffbc77),
  frostpeak_mountains:field(fields[4],'ยอดเขาเหมันต์','Frostpeak Mountains · 40–50',0x97daff),
  dragons_abyss:field(fields[5],'เหวมังกร',"Dragon's Abyss · 50–60",0xe17688),
}
export function isMap(id: unknown): id is MapId {
  return typeof id === 'string' && Object.hasOwn(maps,id)
}
export function portals(id:MapId){
  const {portal,onward}=maps[id]
  return onward?[portal,onward]:[portal]
}
export const portalAt=(id:MapId,p:Point)=>portals(id).find(({at})=>distance(at,p)<=17)
export const inPortal=(id:MapId,p:Point)=>!!portalAt(id,p)
for(const area of Object.values(maps))for(const {at,to,landing} of portals(area.id)){
  if(!canStand(area.spawn,area)||!canStand(at,area)||!canStand(landing,maps[to])||
    inPortal(to,landing)||!portals(to).some(p=>p.to===area.id))throw Error('Unsafe portal in '+area.id)
}
