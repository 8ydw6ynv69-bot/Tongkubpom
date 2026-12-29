import { directions, type Facing } from './manifest.ts'
import type { BodyPack, Cell } from './assets.ts'

type Frame={name:string,rect:number[],release?:number[]|null}
type Motion='idle'|'walk'|'cast'|'attack'
type Pages<M extends Motion,P,E>=Record<M|`derived_${M}`,P[]> & {equipment:E[]}

// The east pages already contain reflected poses and reflected hand coordinates.
export function directionalPack<M extends 'cast'|'attack',P extends Frame,E extends Frame>(
  id:string,action:M,clip:'cast'|'heavy'|'draw'|'throw',data:Pages<'idle'|'walk'|M,P,E>,
  attach:(facing:Facing,motion:'idle'|'walk'|M,row:P)=>Omit<NonNullable<Cell['weapon']>,'sheet'>|undefined){
  const key=(page:string)=>id+'-'+page
  const sheets=Object.entries<Frame[]>(data).map(([page,rows])=>{
    const size={w:0,h:0}
    const frames=Object.fromEntries(rows.map(({name,rect})=>{
      const [x,y,w,h]=rect as [number,number,number,number]
      size.w=Math.max(size.w,x+w)
      size.h=Math.max(size.h,y+h)
      return [name,{frame:{x,y,w,h}}]
    }))
    return [key(page),{frames,meta:{image:id+'/'+page+'.png',size}}] as const
  })
  const pack:BodyPack={foot:[128,244],clips:{}}
  for(const motion of ['idle','walk',action] as const){
    const poses:Partial<Record<Facing,Cell[]>>={}
    pack.clips[motion==='idle'||motion==='walk'?motion:clip]=poses
    for(const facing of directions){
      const page=facing.endsWith('E')?`derived_${motion}` as const:motion
      const rows:P[]=data[page]
      poses[facing]=rows.filter(r=>r.name.startsWith(motion+'_'+facing+'_')).map(row=>{
        const part=attach(facing,motion,row)
        return {sheet:key(page),frame:row.name,release:row.release??undefined,
          weapon:part?{sheet:key('equipment'),...part}:undefined}
      })
    }
  }
  return {pack,sheets}
}
