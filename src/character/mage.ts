import data from './mage.json' with { type:'json' }
import { directions, type Facing } from './manifest.ts'
import type { BodyPack, Cell } from './assets.ts'

const key=(page:string)=>'mage-v1-'+page
export const mageSheets=Object.entries(data).map(([page,rows])=>{
  const size={w:0,h:0}
  const frames=Object.fromEntries(rows.map(({name,rect})=>{
    const [x,y,w,h]=rect as [number,number,number,number]
    size.w=Math.max(size.w,x+w)
    size.h=Math.max(size.h,y+h)
    return [name,{frame:{x,y,w,h}}]
  }))
  return [key(page),{frames,meta:{image:'mage-v1/'+page+'.png',size}}] as const
})

// Lean away from the face in profile and expose the orb behind northern poses.
function clip(facing:Facing,motion:'idle'|'walk'|'cast'):Cell[]{
  const east=facing.endsWith('E')
  const page=east?`derived_${motion}` as const:motion
  return data[page].filter(r=>r.name.startsWith(motion+'_'+facing+'_')).map(row=>{
    const staff=data.equipment.find(p=>p.name==='staff_'+row.view)!
    const release=motion==='cast' && row.name.endsWith('_02')
    const axial=facing==='N'||facing==='S'
    const carry=motion!=='cast' || row.name.endsWith('_00') || row.name.endsWith('_03')
    const sign=east?1:-1
    const lean=facing.startsWith('N')?22*sign:facing.startsWith('S')?
      (axial?24:-34*sign):50*sign
    const degrees=carry?lean:row.angle || lean
    return {sheet:key(page),frame:row.name,weapon:{
      profile:'staff',sheet:key('equipment'),frame:staff.name,
      pivot:staff.grip,tip:staff.tip,orb:staff.orb,
      x:row.grip[0]!,y:row.grip[1]!,angle:degrees*Math.PI/180,
      scale:release && axial ? .82 : 1,depth:row.depth==='front'?'front':'back',
    }}
  })
}

export const mage:BodyPack={foot:[128,244],clips:{idle:{},walk:{},cast:{}}}
for(const facing of directions){
  for(const motion of ['idle','walk','cast'] as const)mage.clips[motion]![facing]=clip(facing,motion)
}
