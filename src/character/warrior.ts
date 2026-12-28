import data from './warrior.json' with { type:'json' }
import { directions, type Facing } from './manifest.ts'
import type { BodyPack, Cell } from './assets.ts'

const key=(page:string)=>'warrior-v1-'+page
export const warriorSheets=Object.entries(data).map(([page,rows])=>{
  const size={w:0,h:0}
  const frames=Object.fromEntries(rows.map(({name,rect})=>{
    const [x,y,w,h]=rect as [number,number,number,number]
    size.w=Math.max(size.w,x+w)
    size.h=Math.max(size.h,y+h)
    return [name,{frame:{x,y,w,h}}]
  }))
  return [key(page),{frames,meta:{image:'warrior-v1/'+page+'.png',size}}] as const
})

const point=(xy:number[])=>({x:xy[0]!,y:xy[1]!})
// Frozen poses with hidden hands or compressed/reversed projections.
// Clockwise from vertical. Keep the northern blade visible past the hair.
const corrections:Record<string,number>={
  idle_SW_00:-55,idle_SE_00:55,idle_W_00:-40,idle_E_00:40,
  idle_NW_00:-36,idle_NE_00:36,
  attack_N_00:55,attack_N_01:-12,attack_N_03:-54,
  attack_W_00:-8,attack_E_00:8,
}
function clip(facing:Facing,motion:'idle'|'walk'|'attack'):Cell[]{
  const page=/E$/.test(facing)?`derived_${motion}` as const:motion
  return data[page].filter(r=>r.name.startsWith(motion+'_'+facing+'_')).map(row=>{
    const {primary,support,name}=row
    const rear=facing.startsWith('N')
    const fixed=corrections[name]
    const pivot=point(primary??[128,145])
    const aim=primary && support && fixed===undefined &&
      Math.hypot(support[0]!-pivot.x,support[1]!-pivot.y)>=13
    const view=rear && motion!=='attack'?'edge':facing.length===2?'oblique':'face'
    const blade=data.equipment.find(p=>p.name==='greatsword_'+view)!
    return {sheet:key(page),frame:name,weapon:{
      profile:'greatsword',sheet:key('equipment'),frame:blade.name,
      pivot:blade.primary,supportPivot:point(blade.support),...pivot,
      secondary:aim?point(support):undefined,
      angle:(fixed??(facing==='NE'?39:-39))*Math.PI/180,
      depth:rear?'back':'front',
    }}
  })
}

export const warrior:BodyPack={foot:[128,244],weapons:{sword:'greatsword'},clips:{idle:{},walk:{},slash:{}}}
for(const facing of directions){
  warrior.clips.idle![facing]=clip(facing,'idle')
  warrior.clips.walk![facing]=clip(facing,'walk')
  warrior.clips.slash![facing]=clip(facing,'attack')
}
