import layout from '../silverhaven/layout.json' with { type: 'json' }
import collision from '../silverhaven/collision.json' with { type: 'json' }
import type { Point, World } from './movement.ts'

// Preserve the existing fountain center and keep all gameplay in world pixels.
export const origin = { x: 640, y: 503 }
export const spawn = { x: 0, y: 14 }
export const worldPoint = (x: number, y: number) => ({ x: x-origin.x, y: y-origin.y })
export type Kind = 'inn'|'guild'|'fountain'|'tree'|'fence'|'lamp'|'stall'|'crate'|'flowers'|'banner'
const fallback: Record<string, Kind> = {
  inn:'inn', guild:'guild', weapon_shop:'inn', potion_shop:'guild', fountain_grand:'fountain',
  stall_blue:'stall', arch_variant_1:'banner', pillar_short:'banner', wall_straight:'fence',
  lamp_banner:'lamp', tree_green_1:'tree', tree_blossom_pink:'tree', bush_pink:'flowers',
  flowers_daisy:'flowers', flowers_lavender:'flowers',
}
const props = layout.objects.map(({key,x,y,w}) => ({
  ...worldPoint(x,y), id:key+':'+x+','+y, kind:fallback[key]!, key, w,
}))

function rect([left,top,right,bottom]: number[]) {
  return {...worldPoint(left!,top!), width:right!-left!, height:bottom!-top!}
}
const plaza = rect(collision.allowedUnion[0]!)
const lane = rect(collision.allowedUnion[1]!)
const obstacles = collision.blockedRects.map(rect)
const {center, radii} = collision.blockedEllipse
const fountain = worldPoint(center[0]!,center[1]!)
const rx = radii[0]!, ry = radii[1]!
const bounds = {x:lane.x, y:plaza.y, width:lane.width, height:plaza.height}

// ART-021F boxes already include clearance. A segment must stay in the union
// of plaza and lane, including where it crosses either side of the plaza.
function clear(ax:number, ay:number, bx=ax, by=ay) {
  const dx=bx-ax, dy=by-ay
  if (dx) {
    const left=Math.min(ax,bx), right=Math.max(ax,bx)
    const crossesOutside=(edge:number)=>{
      const y=ay+dy*(edge-ax)/dx
      return y<lane.y || y>lane.y+lane.height
    }
    const east=plaza.x+plaza.width
    if (left<plaza.x && right>=plaza.x && crossesOutside(plaza.x)) return false
    if (right>east && left<=east && crossesOutside(east)) return false
  }
  const x=(ax-fountain.x)/rx, y=(ay-fountain.y)/ry
  const u=dx/rx, v=dy/ry
  const t=dx||dy ? Math.min(1,Math.max(0,-(x*u+y*v)/(u*u+v*v))) : 0
  if ((x+t*u)**2+(y+t*v)**2<=1) return false
  for (const r of obstacles) {
    const right=r.x+r.width, bottom=r.y+r.height
    if (Math.max(ax,bx)<r.x || Math.min(ax,bx)>right ||
        Math.max(ay,by)<r.y || Math.min(ay,by)>bottom) continue
    if (!dx || !dy) return false
    const enterX=((dx>0?r.x:right)-ax)/dx, exitX=((dx>0?right:r.x)-ax)/dx
    const enterY=((dy>0?r.y:bottom)-ay)/dy, exitY=((dy>0?bottom:r.y)-ay)/dy
    if (Math.max(enterX,enterY)<=Math.min(exitX,exitY)) return false
  }
  return true
}
function stand(x:number,y:number) {
  const inside = (x>=plaza.x && x<=plaza.x+plaza.width && y>=plaza.y && y<=plaza.y+plaza.height) ||
    (x>=lane.x && x<=lane.x+lane.width && y>=lane.y && y<=lane.y+lane.height)
  return inside && clear(x,y)
}

// Keep the game's direct taps and visibility graph. Circumscribe the ellipse
// so adjacent waypoints have clear sight lines even at its narrow ends.
const corners: Point[] = []
for (const r of obstacles) {
  for (const x of [r.x-.5,r.x+r.width+.5]) for (const y of [r.y-.5,r.y+r.height+.5]) {
    if (stand(x,y)) corners.push({x,y})
  }
}
for (const x of [plaza.x,plaza.x+plaza.width]) {
  for (const y of [lane.y,lane.y+lane.height]) corners.push({x,y})
}
for (let i=0;i<32;i++) {
  const angle=i*Math.PI/16
  corners.push({x:fountain.x+rx*1.01*Math.cos(angle),y:fountain.y+ry*1.01*Math.sin(angle)})
}
export const town = {
  bounds, props, obstacles,
  geometry: { stand, corners, visible:(a:Point,b:Point)=>clear(a.x,a.y,b.x,b.y) },
} satisfies World & {props: typeof props}
