import { directions, type Facing } from './manifest.ts'
import type { BodyPack, Cell } from './assets.ts'

type Motion='idle'|'walk'|'cast'
type Pose=Frame & {angle:number,view:string,depth:string}
type Transform=(facing:Facing,motion:Motion,row:Pose)=>{degrees:number,scale:number}

type Frame={name:string,rect:number[],grip:number[]}
type Pages=Record<Motion|`derived_${Motion}`,Pose[]> & {
  equipment:(Frame & {tip?:number[],orb?:number[]})[]
}
export function casterPack(id:string,profile:'staff'|'wand',data:Pages,transform:Transform){
  const key=(page:string)=>id+'-'+page
  const sheets=Object.entries(data).map(([page,rows])=>{
    const size={w:0,h:0}
    const frames=Object.fromEntries(rows.map(({name,rect})=>{
      const [x,y,w,h]=rect as [number,number,number,number]
      size.w=Math.max(size.w,x+w)
      size.h=Math.max(size.h,y+h)
      return [name,{frame:{x,y,w,h}}]
    }))
    return [key(page),{frames,meta:{image:id+'/'+page+'.png',size}}] as const
  })

  function clip(facing:Facing,motion:Motion):Cell[]{
    const east=facing.endsWith('E')
    const page=east?`derived_${motion}` as const:motion
    return data[page].filter(r=>r.name.startsWith(motion+'_'+facing+'_')).map(row=>{
      const piece=data.equipment.find(p=>p.name===profile+'_'+row.view)!
      const {degrees,scale}=transform(facing,motion,row)
      return {sheet:key(page),frame:row.name,weapon:{
        profile,sheet:key('equipment'),frame:piece.name,
        pivot:piece.grip,tip:piece.tip,orb:piece.orb,
        x:row.grip[0]!,y:row.grip[1]!,angle:degrees*Math.PI/180,
        scale,depth:row.depth==='front'?'front':'back',
      }}
    })
  }

  const pack:BodyPack={foot:[128,244],clips:{idle:{},walk:{},cast:{}}}
  for(const facing of directions){
    for(const motion of ['idle','walk','cast'] as const)pack.clips[motion]![facing]=clip(facing,motion)
  }
  return {pack,sheets}
}
